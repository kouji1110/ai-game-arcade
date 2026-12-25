/*
 * レンズ。物を1つずつ別の紙に描き、|u−ピント| に比例した大きさにぼかして、遠くから順に重ねる。
 * ブラウザのぼかし（ctx.filter）は Safari にないので、小さく縮めた写しを輪の形に8枚重ねて、自分でぼかす。
 * ピントが動かず、物も止まっているあいだは、前の結果をそのまま使う。
 */
import { drawThing } from './draw.js';
import { drawBack, propsOf } from './back.js';
import { H, W, onFilm, place, scaleOf } from './logic.js';

/** 目盛り1つぶん外れたときの、ぼけの半径（写真のピクセル） */
const BLUR = 42;
const M = 90;
const sheet = (w, h) => {
  const e = document.createElement('canvas');
  e.width = Math.max(1, Math.round(w));
  e.height = Math.max(1, Math.round(h));
  return e;
};

export function makeLens(canvas) {
  const out = canvas.getContext('2d');
  let k = 0.8;
  let layers = [];
  let stage = null;
  let lights = [];

  function layer(kind, u, paint) {
    const full = sheet((W + M * 2) * k, (H + M * 2) * k);
    return { kind, u, paint, full, mips: [full], drawn: null, done: null, soft: null, r: -1 };
  }
  function ink(l, state, i) {
    const c = l.full.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, l.full.width, l.full.height);
    c.setTransform(k, 0, 0, k, M * k, M * k);
    l.paint(c, state, i);
    l.mips.length = 1;
    l.r = -1;
  }
  function mip(l, n) {
    while (l.mips.length <= n) {
      const a = l.mips[l.mips.length - 1];
      const b = sheet(a.width / 2, a.height / 2);
      const c = b.getContext('2d');
      c.imageSmoothingEnabled = true;
      c.drawImage(a, 0, 0, b.width, b.height);
      l.mips.push(b);
    }
    return l.mips[n];
  }
  /** 半径 r（紙のピクセル）にぼかした紙 */
  function blurred(l, r) {
    if (Math.abs(l.r - r) < 0.25 && l.soft) return l.soft;
    const n = Math.max(0, Math.min(5, Math.floor(Math.log2(Math.max(1, r / 1.5)))));
    const src = mip(l, n);
    const m = Math.max(0, n - 1);
    const w = Math.round(l.full.width / 2 ** m);
    const h = Math.round(l.full.height / 2 ** m);
    if (!l.soft || l.soft.width !== w || l.soft.height !== h) l.soft = sheet(w, h);
    const c = l.soft.getContext('2d');
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.clearRect(0, 0, w, h);
    c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 1 / 8;
    const q = (r * 0.78) / 2 ** m;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const d = i % 2 ? q : q * 0.55;
      c.drawImage(src, Math.cos(a) * d, Math.sin(a) * d, w, h);
    }
    l.r = r;
    return l.soft;
  }

  return {
    get k() {
      return k;
    },
    /** 新しい写真にする。width は紙の幅 */
    open(st, width) {
      stage = st;
      k = width / W;
      canvas.width = Math.round(W * k);
      canvas.height = Math.round(H * k);
      layers = [];
      const back = layer('back', 1, (c) => {
        c.save();
        drawBack(c, st);
        c.restore();
        // ふちを外へのばす（ぼかしたとき、写真のはしが暗くならないように）
        c.setTransform(1, 0, 0, 1, 0, 0);
        const m = Math.round(M * k);
        const f = l0().full;
        c.drawImage(f, m, 0, 2, f.height, 0, 0, m + 1, f.height);
        c.drawImage(f, f.width - m - 3, 0, 2, f.height, f.width - m - 1, 0, m + 1, f.height);
        c.drawImage(f, 0, m, f.width, 2, 0, 0, f.width, m + 1);
        c.drawImage(f, 0, f.height - m - 3, f.width, 2, 0, f.height - m - 1, f.width, m + 1);
      });
      const l0 = () => back;
      layers.push(back);
      for (const [u, paint] of propsOf(st)) {
        layers.push(
          layer('prop', u, (c) => {
            const s = scaleOf(u);
            c.save();
            c.translate(W / 2, st.hor + st.eye * s);
            c.scale(s, s);
            paint(c);
            c.restore();
          }),
        );
      }
      st.things.forEach((th, i) =>
        layers.push(
          layer('thing', th.u, (c, state) => {
            const p = onFilm(st, th, state.t[i]);
            c.save();
            c.translate(p.x, p.y);
            c.scale(p.s, p.s);
            drawThing(c, th, state.t[i], p.at, st);
            c.restore();
          }),
        ),
      );
      layers.filter((l) => l.kind === 'thing').forEach((l, i) => (l.i = i));
      lights = [];
      if (st.back === 'yoru' || st.back === 'yuugata') {
        for (let i = 0; i < 15; i += 1) lights.push({ x: (i * 397) % 1000, y: (st.back === 'yoru' ? 952 : 922) + ((i * 53) % 24), c: ['#ffd98a', '#ffb06a', '#ffe9c0'][i % 3] });
      }
    },
    /** state のまま、ピント f・しぼり open（1 = 開けたまま、0 = しぼって全部くっきり）で写す */
    draw(state, open = 1) {
      if (!stage) return;
      const now = layers.map((l) => ({ l, u: l.kind === 'thing' ? place(stage.things[l.i], state.t[l.i]).u : l.u }));
      now.sort((a, b) => b.u - a.u || (a.l.kind === 'back' ? -1 : b.l.kind === 'back' ? 1 : 0));
      out.setTransform(1, 0, 0, 1, 0, 0);
      out.imageSmoothingEnabled = true;
      for (const { l, u } of now) {
        const key = l.kind === 'thing' ? state.t[l.i] : 0;
        if (l.drawn !== key) {
          ink(l, state);
          l.drawn = key;
        }
        const r = Math.max(0, Math.abs(u - state.f) - 0.035) * BLUR * open * k;
        const src = r < 0.7 ? l.full : blurred(l, r);
        out.drawImage(src, -M * k, -M * k, l.full.width, l.full.height);
        if (l.kind === 'back' && r > 3) {
          out.save();
          out.globalCompositeOperation = 'lighter';
          for (const g of lights) {
            out.globalAlpha = 0.3;
            out.fillStyle = g.c;
            out.beginPath();
            out.arc(g.x * k, g.y * k, r * 0.8, 0, Math.PI * 2);
            out.fill();
          }
          out.restore();
        }
      }
    },
  };
}
