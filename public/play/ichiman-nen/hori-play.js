/*
 * 地面を掘る: 画面と、さわりかた。何が埋まっているかは hori.js、絵は hori-art.js。
 * 島の切り口ぜんぶ（all）→ 1つに寄って土をはらう（dig）→ 出てきた（told）→ 子孫がいるかの答え（answer）。
 */
import { colorAt, drawBones, drawEarth, drawGrass, drawLabels, drawPaper, drawRoot, layers, shapeOf } from './hori-art.js';
import { answer, place, summary, survey, tellFind } from './hori.js';
import { PAINT, skyOf } from './scene.js';
import { portrait } from './tree.js';
import { yearOf } from './words.js';

const N = 480; // 1つの穴の、絵の細かさ
const SIDE = 1.34; // 穴の絵は、骨の大きさの何倍か
const FULL = 0.86; // これだけ出たら、残りの土はひとりでにくずれる
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sheetOf = (w, h = w) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
const jig = (n) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** io: { $, fit, esc, tone, chime, calm, leave(), keep(dug) }。 */
export function createHori({ $, fit, esc, tone, chime, calm, leave, keep }) {
  let s = null; // survey の結果
  let lay = null;
  let finds = []; // { f, x, y, seed, shape, mask, look, dots, stage: 0 土の中・1 出た・2 答えも見た, root }
  let spots = []; // 上に立っている、いまの子
  let isle = null;
  let mode = 'all';
  let now = null; // 寄っているもの
  let size = 80;
  let base = null; // { W, H, top, bottom, wide }
  let cam = null;
  let grains = [];
  let rubbing = null;
  let told = 0;

  /* ---- 置く ---- */
  const free = () => {
    const [W, H] = [$('horiView').clientWidth, $('horiView').clientHeight];
    const note = $('horiNote');
    const wide = W >= H;
    return wide ? { x: 0, y: 0, w: note.offsetLeft - 8, h: H, wide, W, H } : { x: 0, y: 0, w: W, h: note.offsetTop + 14, wide, W, H };
  };
  function arrange() {
    const F = free();
    const { W, H, wide } = F;
    const n = s.living.length;
    const small = H < 460;
    const tall = clamp((W - 20) / n - 4, 24, small ? 44 : wide ? 84 : 58);
    const top = (small ? 44 : 54) + tall + 8;
    const left = wide ? 156 : 122;
    const right = F.w - (wide ? 24 : 16);
    const foot = F.h - (wide ? 0 : 14);
    size = clamp(Math.min((right - left) / 3, (foot - top) / (wide ? 4.4 : 4.9)), 54, 168);
    const bottom = foot - size * 0.62;
    base = { W, H, top, bottom, foot, wide, tall, left: wide ? 24 : 12 };
    const at = place(s.finds, s.gen, { x0: left, x1: right, top: top + 8, bottom }, size);
    finds.forEach((o, i) => Object.assign(o, at[i]));
    spots = s.living.map((l, i) => {
      const sprite = sheetOf(tall * 3);
      const c = sprite.getContext('2d');
      c.scale(3, 3);
      portrait(c, l.one, tall / 2, tall - 1, tall, 1, tall);
      return { x: 10 + ((W - 20) * (i + 0.5)) / n, sprite, kind: l.kind, hop: 0 };
    });
    seats();
  }
  /** 押せる所: まだなら、土から出ているはしの上。掘ったあとは、骨の上。 */
  function seats() {
    if (!base) return;
    const px = (size * SIDE) / N;
    $('horiSpots').querySelectorAll('button').forEach((b, i) => {
      const o = finds[i];
      const w = Math.max(48, size * (o.stage ? 0.94 : 0.62));
      const [x, y] = o.stage ? [o.x, o.y] : [o.x + (o.tip.x - N / 2) * px, o.y + (o.tip.y - N / 2) * px];
      Object.assign(b.style, { width: `${w}px`, height: `${w}px`, left: `${x - w / 2}px`, top: `${y - w / 2}px` });
    });
  }
  const Y = (gen) => base.bottom - (gen / s.gen) * (base.bottom - base.top);
  /** いま見せたい所を、空いている所に、いっぱいに。 */
  function aim() {
    const F = free();
    const bar = 48;
    if (mode === 'dig' || mode === 'told') {
      const k = Math.min(F.w * 0.94, (F.h - bar - 8) * 0.98) / (size * SIDE);
      return { x: now.x, y: now.y, k, sx: F.w / 2, sy: bar + (F.h - bar) / 2 };
    }
    // 答えのときは、その骨から島の上まで。それ以外は、ぜんぶ
    const y1 = mode === 'answer' ? Math.min(base.foot, now.y + size * 0.72) : base.foot;
    const k = Math.min(1, F.h / y1);
    return { x: base.wide ? 0 : base.W / 2, y: 0, k: base.wide ? 1 : k, sx: base.wide ? 0 : base.W / 2, sy: 0 };
  }
  const toWorld = (px, py) => [(px - cam.sx) / cam.k + cam.x, (py - cam.sy) / cam.k + cam.y];

  /* ---- 1つの穴 ---- */
  function bury(f, i) {
    const shape = shapeOf(f.one);
    const [w, h] = [shape.box.x1 - shape.box.x0, shape.box.y1 - shape.box.y0];
    const turn = f.first ? -0.07 : (jig(f.id + 3) - 0.5) * 1.1;
    const k = f.first ? Math.min((N * 0.46) / Math.max(w, 60), (N * 0.38) / Math.max(h, 60), 1.9) : Math.min((N * 0.64) / Math.max(w, h), 2.6);
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const put = (x, y) => [N / 2 + x * cos - y * sin, N / 2 + x * sin + y * cos];
    const dots = [];
    if (f.first) for (let x = -5; x <= 5; x++) for (let y = -4; y <= 4; y++) dots.push(put(x * N * 0.057, y * N * 0.057));
    else {
      const [cx, cy] = [(shape.box.x0 + shape.box.x1) / 2, (shape.box.y0 + shape.box.y1) / 2];
      for (const p of shape.parts) {
        let near = Infinity;
        p.pts.forEach((q, n) => {
          const from = n ? p.pts[n - 1] : q;
          const d = Math.hypot(q[0] - from[0], q[1] - from[1]) * k;
          const steps = Math.max(1, Math.ceil(d / 16));
          for (let j = 1; j <= steps; j++) {
            near += d / steps;
            if (near < 15) continue;
            near = 0;
            dots.push(put((from[0] + ((q[0] - from[0]) * j) / steps - cx) * k, (from[1] + ((q[1] - from[1]) * j) / steps - cy) * k));
          }
        });
        if (p.ring) dots.push(put((p.pts.reduce((a, q) => a + q[0], 0) / p.pts.length - cx) * k, (p.pts.reduce((a, q) => a + q[1], 0) / p.pts.length - cy) * k));
      }
    }
    const o = { f, i, shape, turn, k, dots: dots.map(([x, y]) => ({ x, y, out: false })), mask: sheetOf(N), look: null, stage: 0, root: 0, x: 0, y: 0, still: null };
    // はじめから出ている所: まん中からいちばん遠いはし
    const out = o.dots.slice().sort((a, b) => Math.hypot(b.x - N / 2, b.y - N / 2) - Math.hypot(a.x - N / 2, a.y - N / 2))[0];
    o.tip = out;
    brush(o, out.x, out.y, N * 0.12);
    return o;
  }
  /** 土をはらう。出た点の数を返す。 */
  function brush(o, x, y, r) {
    const c = o.mask.getContext('2d');
    c.save();
    // 穴は、これより広がらない（四角い絵のはしが見えないように）
    c.beginPath();
    for (let i = 0; i < 26; i++) c.lineTo(N / 2 + Math.cos((i / 26) * Math.PI * 2) * N * (0.455 + jig(i + o.i) * 0.035), N / 2 + Math.sin((i / 26) * Math.PI * 2) * N * (0.455 + jig(i + o.i) * 0.035));
    c.clip();
    c.fillStyle = '#000';
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const d = r * (0.94 + jig(i + x * 0.37 + y * 0.71) * 0.22);
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.fill();
    c.restore();
    o.look = null;
    let n = 0;
    for (const q of o.dots) if (!q.out && Math.hypot(q.x - x, q.y - y) < r * 0.92) {
      q.out = true;
      n++;
    }
    return n;
  }
  /** 骨のまわりを、ぜんぶ出す。 */
  function clean(o, again = false) {
    if (again) o.mask.getContext('2d').clearRect(0, 0, N, N);
    o.neat = again;
    for (const q of o.dots) brush(o, q.x, q.y, N * 0.1);
  }
  /** 穴の底の絵（土と、骨か紙）。いちど描いて、とっておく。 */
  function floorOf(o) {
    if (o.still) return o.still;
    o.still = sheetOf(N);
    const c = o.still.getContext('2d');
    c.fillStyle = shade(o, 0.5);
    c.fillRect(0, 0, N, N);
    c.fillStyle = shade(o, 0.36);
    for (let i = 0; i < 46; i++) {
      c.beginPath();
      c.ellipse(jig(i + o.f.id) * N, jig(i * 3 + 1) * N, 3 + jig(i) * 7, 3 + jig(i + 9) * 3, i, 0, 7);
      c.fill();
    }
    c.translate(N / 2, N / 2);
    c.rotate(o.turn);
    if (o.f.first) drawPaper(c, o.shape, N * 0.68, N * 0.56, o.k);
    else {
      const b = o.shape.box;
      c.scale(o.k, o.k);
      c.translate(-(b.x0 + b.x1) / 2, -(b.y0 + b.y1) / 2);
      drawBones(c, o.shape, o.k);
    }
    return o.still;
  }
  const work = sheetOf(N);
  const shade = (o, t) => {
    const hex = colorAt(lay, o.f.at);
    return `rgb(${[1, 3, 5].map((i, n) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + [29, 24, 32][n] * t)).join(' ')})`;
  };
  function lookOf(o) {
    if (o.look) return o.look;
    // こすっているあいだは毎コマ描きなおすので、紙は使いまわす
    const A = (o.sheet ??= sheetOf(N));
    const t = work.getContext('2d');
    t.globalCompositeOperation = 'copy';
    t.drawImage(floorOf(o), 0, 0);
    t.globalCompositeOperation = 'destination-in';
    t.drawImage(o.mask, 0, 9);
    const a = A.getContext('2d');
    a.globalCompositeOperation = 'source-over';
    a.fillStyle = shade(o, 0.78);
    a.fillRect(0, 0, N, N);
    a.drawImage(work, 0, 0);
    a.globalCompositeOperation = 'destination-in';
    a.drawImage(o.mask, 0, 0);
    return (o.look = A);
  }
  const share = (o) => o.dots.filter((q) => q.out).length / o.dots.length;
  function scatter(o, x, y, n) {
    if (calm.matches) return;
    const px = (size * SIDE) / N;
    for (let i = 0; i < n; i++) grains.push({ x: o.x + (x - N / 2) * px, y: o.y + (y - N / 2) * px, vx: (Math.random() - 0.5) * size * 1.7, vy: -Math.random() * size * 1.5, r: (0.7 + Math.random() * 1.6) * (size / 90), t: 0, color: Math.random() < 0.5 ? colorAt(lay, o.f.at) : shade(o, 0.3) });
  }
  let scraped = 0;
  function dig(x, y, r) {
    if (mode !== 'dig' || now.stage || now.fall) return;
    const got = brush(now, x, y, r);
    scatter(now, x, y, got ? 7 : 3);
    const t = performance.now();
    if (t - scraped > 70) {
      scraped = t;
      tone(95 + Math.random() * 60, 0, 0.07, 'triangle', got ? 0.09 : 0.05);
    }
    if (share(now) >= FULL) {
      now.fall = now.dots.filter((q) => !q.out);
    }
  }
  /** ボタン（キーボード）のとき: まだ出ていない所の、いちばん近くをはらう。 */
  function digNext() {
    if (mode !== 'dig' || now.stage) return;
    const [out, hid] = [now.dots.filter((q) => q.out), now.dots.filter((q) => !q.out)];
    if (!hid.length) return;
    const q = hid.map((p) => ({ p, d: Math.min(...out.map((o) => Math.hypot(o.x - p.x, o.y - p.y))) })).sort((a, b) => Math.abs(a.d - N * 0.09) - Math.abs(b.d - N * 0.09))[0].p;
    dig(q.x, q.y, N * 0.125);
  }

  /* ---- 画面の言葉 ---- */
  const next = () => finds.find((o) => o.stage < 2);
  /** 「名前」のとちゅうで、行がかわらないように。 */
  const words = (t) => esc(t).replace(/「[^」]*」/g, '<span class="nw">$&</span>');
  const button = (id, label) => `<button class="btn main" data-act="${id}">${label}</button>`;
  function note(say, acts, focus = true) {
    $('horiSay').innerHTML = say;
    $('horiActs').innerHTML = acts;
    if (focus) $('horiActs').querySelector('button')?.focus({ preventScroll: true });
  }
  function count() {
    seats();
    const n = finds.filter((o) => o.stage).length;
    $('horiCount').textContent = `${n} / ${finds.length}`;
    $('horiCount').setAttribute('aria-label', `${finds.length}つのうち${n}つ掘りました`);
    $('horiSpots').querySelectorAll('button').forEach((b, i) => {
      const { f, stage } = finds[i];
      b.setAttribute('aria-label', stage ? `${f.first ? 'はじめの絵' : '骨'}「${f.name}」を見る` : `${yearOf(f.at)}の深さを掘る`);
    });
  }
  function go(m, o = now) {
    mode = m;
    now = o;
    rubbing = null;
    $('hori').dataset.mode = m;
    // ひいて見るときは、広くはらった土をならして、骨のまわりだけの穴に（となりの骨と重ならないように）
    if (m === 'all' || m === 'answer') for (const q of finds) if (q.stage && !q.neat) clean(q, true);
    if (m === 'all') {
      const left = next();
      if (left) note(finds.some((q) => q.stage) ? '<p>つぎはどこを掘りますか？</p>' : '<p>土から何かが出ています。<br />押すと、そこを掘れます。</p>', button('next', finds.some((q) => q.stage) ? 'つぎを掘る' : '上から掘る'));
      else note(`<h2>ぜんぶ掘りました</h2><p>${summary(s).replace(/。/g, '。<br />')}黄色い線はいまの子へのつながりです。</p>`, button('leave', '記録にもどる'));
    } else if (m === 'dig') note(`<h2>${yearOf(o.f.at)}の土</h2><p>こするか押すと、土がとれます。</p>`, button('dig', '土をはらう'));
    else if (m === 'told') note(`<h2>${esc(o.f.first ? 'はじめのらくがき' : o.f.name)}</h2><p>${words(tellFind(o.f))}</p>`, button('ask', 'この子の子孫はいまもいる？'));
    else {
      const a = answer(o.f, s);
      const who = [{ one: o.f.one, name: o.f.name, when: o.f.first ? '0年' : `${yearOf(o.f.died)}まで`, home: o.f.home }, ...o.f.kin.slice(0, o.f.first ? 3 : 1).map((q) => ({ ...q, when: 'いま' }))];
      note(`<h2>${a.head}</h2><div class="pair">${who.map((q) => `<figure><canvas></canvas><figcaption>${q.when}<b>${esc(q.name)}</b></figcaption></figure>`).join('')}${o.f.n ? '' : '<figure class="none"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 10 30 30M30 10 10 30" /></svg><figcaption>いま<b>だれもいない</b></figcaption></figure>'}</div><p>${words(a.text)}</p>`,
        next() ? button('next', 'つぎを掘る') : button('all', 'ぜんぶ見る'));
      $('horiSay').querySelectorAll('canvas').forEach((el, i) => {
        const { c, w, h } = fit(el);
        c.fillStyle = who[i].home === 'umi' ? '#5fb4d6' : skyOf(isle);
        c.fillRect(0, 0, w, h);
        c.fillStyle = PAINT[who[i].home];
        c.fillRect(0, h - 13, w, 13);
        portrait(c, who[i].one, w / 2, h - 7, w - 8, 1, h - 12);
      });
    }
    count();
  }
  function open(o) {
    if (o.stage === 2) o.root = 0.001;
    go(o.stage === 2 ? 'answer' : o.stage ? 'told' : 'dig', o);
  }
  function uncovered(o) {
    o.stage = 1;
    o.fall = null;
    chime(o.f.first ? [0, 2, 4, 5, 7] : [2, 4, 6], 0.11);
    keep(memory());
    go('told', o);
  }
  function ask() {
    now.stage = 2;
    now.root = 0.001;
    told = 0;
    keep(memory());
    if (!now.f.n) [4, 2, 0].forEach((n, i) => tone([262, 294, 330, 392, 440][n] / 2, i * 0.17, 0.3, 'triangle', 0.09));
    go('answer', now);
  }
  const memory = () => Object.fromEntries(finds.filter((o) => o.stage).map((o) => [o.f.id, o.stage]));
  const ACT = { next: () => open(next()), dig: digNext, ask, all: () => go('all'), leave: () => leave() };
  $('horiActs').onclick = (e) => ACT[e.target.closest('[data-act]')?.dataset.act]?.();
  // 押したままの Enter で、つぎのボタンまで押してしまわないように
  $('horiActs').addEventListener('keydown', (e) => e.repeat && (e.key === 'Enter' || e.key === ' ') && e.preventDefault());
  $('horiBack').onclick = () => goBack();
  function goBack() {
    if (mode === 'all') leave();
    else {
      const from = now;
      go('all');
      $('horiSpots').children[from.i]?.focus({ preventScroll: true });
    }
  }

  /* ---- 指 ---- */
  const view = $('horiView');
  const local = (e) => {
    const b = view.getBoundingClientRect();
    const [x, y] = toWorld(((e.clientX - b.left) * view.clientWidth) / b.width, ((e.clientY - b.top) * view.clientHeight) / b.height);
    const px = N / (size * SIDE);
    return [(x - now.x) * px + N / 2, (y - now.y) * px + N / 2];
  };
  view.addEventListener('pointerdown', (e) => {
    if (mode !== 'dig') return;
    try {
      view.setPointerCapture(e.pointerId);
    } catch {
      /* 指が先に離れたとき */
    }
    rubbing = local(e);
    dig(...rubbing, N * 0.13);
  });
  // はやくこすったあとの、ブラウザの「すべり」を起こさない（すべっているあいだは、つぎの1押しが消える）
  view.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  view.addEventListener('pointermove', (e) => {
    if (!rubbing || mode !== 'dig') return;
    const to = local(e);
    const d = Math.hypot(to[0] - rubbing[0], to[1] - rubbing[1]);
    if (d < N * 0.03) return;
    const n = Math.min(12, Math.ceil(d / (N * 0.06)));
    for (let i = 1; i <= n; i++) dig(rubbing[0] + ((to[0] - rubbing[0]) * i) / n, rubbing[1] + ((to[1] - rubbing[1]) * i) / n, N * 0.08);
    rubbing = to;
  });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, () => (rubbing = null));

  /* ---- 毎コマ ---- */
  function step(dt) {
    const to = aim();
    if (!cam || calm.matches) cam = to;
    else {
      const t = 1 - Math.exp(-dt * 6.5);
      for (const key of ['x', 'y', 'sx', 'sy']) cam[key] += (to[key] - cam[key]) * t;
      cam.k *= (to.k / cam.k) ** t;
    }
    if (now?.fall && mode === 'dig') {
      const n = calm.matches ? now.fall.length : Math.max(1, Math.ceil(now.fall.length * dt * 5));
      for (const q of now.fall.splice(0, n)) {
        brush(now, q.x, q.y, N * 0.12);
        scatter(now, q.x, q.y, 2);
      }
      // 指をはなしてから（こすっている途中でボタンが変わって、押しまちがえないように）
      if (!now.fall.length && !rubbing) {
        clean(now);
        uncovered(now);
      }
    }
    for (const g of grains) {
      g.t += dt;
      g.vy += size * 7 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
    }
    grains = grains.filter((g) => g.t < 0.7);
    told += dt;
    for (const o of finds) if (o.root && o.root < 1 && (o !== now || told > 0.45 || calm.matches)) {
      const was = o.root;
      o.root = calm.matches ? 1 : Math.min(1, o.root + dt / 1.1);
      if (o === now && o.f.n && Math.floor(was * 6) < Math.floor(o.root * 6)) tone([262, 330, 392, 440, 523, 659][Math.floor(was * 6)], 0, 0.24, 'triangle', 0.08);
      if (o.root >= 1 && o === now) for (const p of spots) if (o.f.kin.some((q) => q.kind === p.kind)) p.hop = 1.5;
    }
    for (const p of spots) p.hop = Math.max(0, p.hop - dt);
  }
  const goals = (o) => {
    if (!o.f.n) return [{ x: o.x + (o.f.until ? size * 0.3 : 0), y: Math.max(base.top + 16, o.f.until ? Y(o.f.until.died) : o.y - size * 0.72), cut: true }];
    const kin = new Set(o.f.kin.map((q) => q.kind));
    return spots.filter((p) => kin.has(p.kind)).map((p) => ({ x: p.x, y: base.top - 4 }));
  };
  function paint(dt, time) {
    if (!s) return;
    step(dt);
    const { c, w, h } = fit(view);
    c.fillStyle = skyOf(isle);
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(cam.sx, cam.sy);
    c.scale(cam.k, cam.k);
    c.translate(-cam.x, -cam.y);
    const [[x0, y0], [x1, y1]] = [toWorld(0, 0), toWorld(w, h)];
    if (y0 < base.top) for (const p of spots) {
      const up = p.hop ? Math.abs(Math.sin(p.hop * 8.4)) * base.tall * 0.2 : 0;
      c.drawImage(p.sprite, p.x - base.tall / 2, base.top - 6 - base.tall - up, base.tall, base.tall);
    }
    drawGrass(c, s.living, spots, base.top, Math.min(0, x0), Math.max(w, x1));
    drawEarth(c, lay, (g) => (g === s.gen ? base.top + 8 : Y(g)), { x0, x1, y0, y1 });
    // つながった線は、骨の下を通る。答えを見ているときは、その1本だけ
    for (const o of finds) if (o.root && (mode !== 'answer' || o === now)) if (o.f.n) for (const g of goals(o)) drawRoot(c, o, g, o.root, false, Math.max(o.f.kin.length > 8 ? 1.7 : 1, cam.k * 0.7));
    const wide = size * SIDE;
    c.imageSmoothingQuality = 'high';
    for (const o of finds) {
      if (o.x + wide < x0 || o.x - wide > x1 || o.y + wide < y0 || o.y - wide > y1) continue;
      c.drawImage(lookOf(o), o.x - wide / 2, o.y - wide / 2, wide, wide);
    }
    for (const o of finds) if (o.root && !o.f.n && (mode !== 'answer' || o === now)) for (const g of goals(o)) drawRoot(c, { x: o.x, y: o.y - size * 0.5 }, g, o.root, true, Math.max(1, cam.k * 0.7));
    for (const g of grains) {
      c.fillStyle = g.color;
      c.beginPath();
      c.ellipse(g.x, g.y, g.r * 1.3, g.r, g.vx, 0, 7);
      c.fill();
    }
    if (mode === 'all') marks(c, time);
    c.restore();
    drawLabels(c, lay, (g) => (Y(g) - cam.y) * cam.k + cam.sy, { top: 46, bottom: free().h, small: cam.k > 1.4, left: base.left });
  }
  /** まだ掘っていない所の、目じるし: 骨の先のまわりで、土がときどきゆれる。 */
  function marks(c, time) {
    const px = (size * SIDE) / N;
    for (const o of finds) {
      if (o.stage) continue;
      const t = calm.matches ? 0.35 : (time * 0.5 + o.i * 0.29) % 1;
      if (t > 0.6) continue;
      const p = o.tip;
      const [x, y] = [o.x + (p.x - N / 2) * px, o.y + (p.y - N / 2) * px];
      c.strokeStyle = '#fff';
      c.lineWidth = 2.5;
      c.lineCap = 'round';
      const r = size * (0.17 + t * 0.12);
      for (let i = 0; i < 3; i++) {
        const a = Math.atan2(p.y - N / 2, p.x - N / 2) + (i - 1) * 0.7;
        c.beginPath();
        c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        c.lineTo(x + Math.cos(a) * (r + size * 0.08), y + Math.sin(a) * (r + size * 0.08));
        c.stroke();
      }
    }
  }

  return {
    /** 掘れるものがいくつあるか。0 なら、ボタンを出さない。 */
    many: (isl) => survey(isl).finds.length,
    start(isl, dug) {
      s = survey(isl);
      isle = isl.isle;
      lay = layers(s.gen, s.events);
      [grains, now, cam] = [[], null, null];
      finds = s.finds.map(bury);
      for (const o of finds) {
        const stage = dug?.[o.f.id];
        if (stage !== 1 && stage !== 2) continue;
        clean(o, true);
        Object.assign(o, { stage, root: stage === 2 ? 1 : 0 });
      }
      $('horiTitle').textContent = `「${isl.name}」の島の地面`;
      $('horiSpots').innerHTML = finds.map(() => '<button></button>').join('');
      $('horiSpots').querySelectorAll('button').forEach((b, i) => (b.onclick = () => open(finds[i])));
      go('all');
      arrange();
    },
    paint,
    back: goBack,
    resize() {
      if (!s) return;
      const was = [mode, now];
      go('all');
      arrange();
      if (was[0] !== 'all') go(...was);
      cam = aim();
    },
  };
}
