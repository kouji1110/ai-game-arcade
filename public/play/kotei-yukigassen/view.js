/*
 * 「校庭の雪合戦」の、奥行きのある校庭。自分の背中の、少し上から見る。
 * x は横、y は高さ、z は奥行き（自分が 0、相手は奥）。
 */
import { NAVY, WHITE, blob, burst, canvasOf, clock as drawClock, kid, LOOKS, lump, paintWall, rays, RED, school, wallLayer, HIGH } from './draw.js';
import { CELL, GAP, N, SPAN, depth, heightOf, rng, wallZ } from './logic.js';

const EYE = 100; // 目の高さ
const BACK = 100; // 目は自分のうしろ
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** 画面1枚ぶんの、見えかた。w・h は画素、px は1点の画素。 */
export function lens(w, h, px, foot = 0) {
  const high = h - foot; // foot: 下に文を置くすきま
  const f = Math.min(high * 0.6, w * 1.24);
  const land = Math.max(high * 0.2, Math.min(high * 0.27, high * 0.94 - f));
  const V = { w, h, px, f, land };
  V.at = (x, y, z) => {
    const s = f / Math.max(20, z + BACK);
    return { x: w / 2 + x * s, y: land + (EYE - y) * s, s };
  };
  return V;
}
/** 動かない絵: 空と集中線、校舎、さく、雪の地面。時計の場所を V.clock に。 */
export function backdrop(V) {
  const { w, h, px, land } = V;
  V.back = canvasOf(w, h);
  const c = V.back.getContext('2d');
  rays(c, w / 2, land + 30 * px, w, h, Math.max(0.5, h / px / 900) * px, 11, 190);
  const z = Math.min(w / 250, (land - 34 * px) / 96, 3.2 * px);
  // 校庭のさくと、木
  const base = land + 5 * px;
  c.strokeStyle = '#5b7ce0';
  c.lineWidth = 1.2 * px;
  c.beginPath();
  for (let i = 1; i < 4; i++) {
    c.moveTo(0, base - i * 7 * px);
    c.lineTo(w, base - i * 7 * px);
  }
  for (let x = (w / 2) % (9 * px); x < w; x += 9 * px) {
    c.moveTo(x, base);
    c.lineTo(x, base - 25 * px);
  }
  c.stroke();
  const r = rng(5);
  for (const q of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const x = w / 2 + q * (150 * z + i * 62 * px + r() * 20 * px);
      if (x < -60 * px || x > w + 60 * px) continue;
      bare(c, x, base, (0.85 + r() * 0.5) * Math.min(1.6 * px, z), r);
    }
  V.clock = school(c, w / 2, base, z);
  // 雪の地面
  const g = c.createLinearGradient(0, land, 0, h);
  g.addColorStop(0, '#8ea8ec');
  g.addColorStop(0.18, '#b3c5f6');
  g.addColorStop(0.5, '#cbd8fb');
  g.addColorStop(1, '#a9bdf4');
  c.fillStyle = g;
  c.fillRect(0, land + 2 * px, w, h);
  c.fillStyle = WHITE;
  c.beginPath();
  c.ellipse(w / 2, land + 3 * px, w * 0.62, 3.4 * px, 0, 0, 7);
  c.fill();
  // 地面の雪の粒と、足あと
  for (let i = 0; i < 900; i++) {
    const d = -40 + (r() ** 1.7) * 560;
    const p = V.at((r() - 0.5) * (w / V.f) * (d + BACK) * 1.1, 0, d);
    c.globalAlpha = 0.25 + r() * 0.5;
    c.fillStyle = r() < 0.6 ? WHITE : '#7f9aea';
    c.beginPath();
    c.ellipse(p.x, p.y, (0.3 + r() * 0.8) * p.s, (0.12 + r() * 0.25) * p.s, 0, 0, 7);
    c.fill();
  }
  c.globalAlpha = 0.55;
  c.fillStyle = '#6f8de4';
  for (const [x0, z0, x1, z1] of [[70, -30, 26, 70], [-90, 40, -70, 300], [100, 110, 30, 420], [-22, 90, 24, 110]])
    for (let i = 0, n = Math.hypot(x1 - x0, z1 - z0) / 13; i < n; i++) {
      const p = V.at(x0 + ((x1 - x0) * i) / n + (i % 2 ? 3 : -3), 0, z0 + ((z1 - z0) * i) / n);
      c.beginPath();
      c.ellipse(p.x, p.y, 1.9 * p.s, 1.3 * p.s, 0, 0, 7);
      c.fill();
    }
  c.globalAlpha = 1;
}
function bare(c, x, y, s, r) {
  c.strokeStyle = '#13297e';
  c.lineCap = 'round';
  const arm = (x0, y0, a, l, w) => {
    const [x1, y1] = [x0 + Math.cos(a) * l, y0 - Math.sin(a) * l];
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
    if (w < 1.1 * s) return;
    for (let i = 0; i < 3; i++) arm(x0 + (x1 - x0) * (0.55 + i * 0.22), y0 + (y1 - y0) * (0.55 + i * 0.22), a + (r() - 0.5) * 1.7, l * (0.5 + r() * 0.2), w * 0.52);
  };
  arm(x, y, 1.57 + (r() - 0.5) * 0.12, 42 * s, 5 * s);
}

/** 1人ぶんの、壁の絵の紙。 */
export const papers = (V, w) => new Map([w.me, ...w.foes].map((k) => [k, wallLayer(Math.min(V.at(0, 0, wallZ(k)).s, 5))]));
/** 壁。前の面と、上の面。 */
function wall(c, V, k, l, mine) {
  paintWall(l, k.snow, mine ? 0.45 : 0);
  const z = wallZ(k);
  const near = V.at(k.home, 0, z - 4);
  const far = V.at(k.home, 0, z + 5);
  c.fillStyle = 'rgba(28,59,166,.26)';
  c.beginPath();
  c.ellipse(near.x + 6 * near.s, near.y, SPAN * 0.98 * near.s, 5.5 * near.s, 0, 0, 7);
  c.fill();
  // 上の面: 手前のふちと、奥のふちのあいだ
  c.fillStyle = WHITE;
  c.beginPath();
  for (let i = 0; i <= N; i++) {
    const x = i * CELL - SPAN;
    c.lineTo(near.x + x * near.s, near.y - (depth(k.snow, x) + lump(x, depth(k.snow, x))) * near.s);
  }
  for (let i = N; i >= 0; i--) {
    const x = i * CELL - SPAN;
    c.lineTo(far.x + x * far.s, far.y - (depth(k.snow, x) + lump(x + 5, depth(k.snow, x))) * far.s);
  }
  c.fill();
  c.drawImage(l.cv, near.x - SPAN * near.s, near.y - HIGH * near.s, SPAN * 2 * near.s, HIGH * near.s);
}
/**
 * 自分の壁。高くなっても相手を見失わないように、相手と相手の壁がある所だけ、向こうが透ける。
 * 稜線は残す（壁がなくなったわけではない。雪の量も当たりも、そのまま）。
 */
function myWall(c, V, w, l) {
  const k = w.me;
  const holes = w.foes.filter((q) => !q.out).map((q) => hole(V, q.run ? { ...q, run: null, x: q.home, z: q.hz, up: 0 } : q));
  c.save();
  for (const h of holes) {
    c.beginPath();
    c.rect(0, 0, V.w, V.h);
    c.roundRect(...h);
    c.clip('evenodd');
  }
  wall(c, V, k, l, true);
  c.restore();
  if (!holes.length) return;
  c.save();
  c.beginPath();
  for (const h of holes) c.roundRect(...h);
  c.clip();
  c.globalAlpha = 0.24;
  wall(c, V, k, l, true);
  c.globalAlpha = 0.85;
  c.strokeStyle = '#2f4fb8';
  c.lineWidth = 1.6 * V.px;
  c.lineJoin = 'round';
  // 上の面の、手前のふちと奥のふち
  for (const [dz, wob] of [[-4, 0], [5, 5]]) {
    const o = V.at(k.home, 0, wallZ(k) + dz);
    c.beginPath();
    for (let i = 0; i <= N; i++) {
      const x = i * CELL - SPAN;
      const h = depth(k.snow, x);
      c.lineTo(o.x + x * o.s, o.y - (h + lump(x + wob, h)) * o.s);
    }
    c.stroke();
  }
  c.restore();
}
/** 相手1人ぶんの、透ける所 [x, y, 幅, 高さ, 角]。体と、その子の壁が入る大きさ。 */
function hole(V, k) {
  const wallAt = V.at(k.home, 0, wallZ(k));
  const me = V.at(k.x, heightOf(k) + 14, k.z);
  const left = Math.min(wallAt.x - SPAN * 0.9 * wallAt.s, me.x - 24 * me.s);
  const right = Math.max(wallAt.x + SPAN * 0.9 * wallAt.s, me.x + 24 * me.s);
  const top = Math.min(me.y, wallAt.y - (Math.max(...k.snow) + 8) * wallAt.s);
  return [left, top, right - left, wallAt.y + 8 * wallAt.s - top, 16 * wallAt.s];
}
function shade(c, V, x, z, r, a = 0.3) {
  const p = V.at(x, 0, z);
  c.fillStyle = `rgba(20,42,130,${a})`;
  c.beginPath();
  c.ellipse(p.x, p.y, r * p.s, r * 0.34 * p.s, 0, 0, 7);
  c.fill();
}
/** 校庭ぜんぶを、奥から順に。air: 飛んでいる玉もかく。pull: 自分の引きかた。 */
export function field(c, V, w, l, t, { air = true, pull = null, after = null } = {}) {
  c.drawImage(V.back, 0, 0);
  drawClock(c, V.clock, w.left / w.game.time, w.left);
  const list = [];
  for (const q of w.field) list.push([q.z, () => {
    const p = V.at(q.x, 0, q.z);
    const r = Math.sqrt(q.a / Math.PI) * p.s;
    shade(c, V, q.x + 1, q.z, 6, 0.22);
    c.save();
    c.beginPath();
    c.rect(p.x - r * 2, p.y - r * 3, r * 4, r * 3);
    c.clip();
    blob(c, p.x, p.y, r);
    c.restore();
  }]);
  for (const k of w.foes) {
    list.push([k.z, () => {
      const p = V.at(k.x, 0, k.z);
      shade(c, V, k.x + 3, k.z, 13);
      kid(c, p.x, p.y, p.s, k, LOOKS[k.name] ?? LOOKS['けんた'], t, { back: Boolean(k.run?.got && !k.out && !k.dizzy) });
    }]);
    list.push([wallZ(k), () => wall(c, V, k, l.get(k), false)]);
  }
  list.push([GAP, () => {
    myWall(c, V, w, l.get(w.me));
    after?.();
  }]);
  list.push([0, () => {
    const p = V.at(w.me.x, 0, 0);
    shade(c, V, 4, 0, 15);
    kid(c, p.x, p.y, p.s, w.me, LOOKS.me, t, { back: true, pull });
  }]);
  if (air) for (const b of w.balls) list.push([b.z, () => {
    shade(c, V, b.x, b.z, b.r * 0.9, 0.34);
    const p = V.at(b.x, b.y, b.z);
    trail(c, V, b, p);
    blob(c, p.x, p.y, b.r * p.s * 1.1);
  }]);
  for (const [, draw] of list.sort((a, b) => b[0] - a[0])) draw();
}
function trail(c, V, b, p) {
  const back = V.at(b.x - b.vx * 0.09, b.y - b.vy * 0.09, b.z - b.vz * 0.09);
  const d = Math.hypot(p.x - back.x, p.y - back.y);
  if (d < 2 || b.n < 3) return;
  const [ux, uy] = [(p.x - back.x) / d, (p.y - back.y) / d];
  const r = b.r * p.s;
  c.fillStyle = 'rgba(250,252,255,.8)';
  for (const [o, k] of [[-0.7, 0.75], [0, 1], [0.7, 0.62]]) {
    const [x, y] = [p.x - uy * o * r, p.y + ux * o * r];
    c.beginPath();
    c.moveTo(x - uy * r * 0.16, y + ux * r * 0.16);
    c.lineTo(x + (back.x - p.x) * k * 1.5, y + (back.y - p.y) * k * 1.5);
    c.lineTo(x + uy * r * 0.16, y - ux * r * 0.16);
    c.fill();
  }
}
/** 試合のあとの絵: 自分の投げた雪玉の道すじ。当たったのは赤、はずれたのは白い点。 */
export function arcs(c, V, w) {
  c.lineCap = c.lineJoin = 'round';
  const mine = w.arcs.filter((b) => b.by === w.me).sort((p, r) => (p.done === 'snow' ? 0 : 1) - (r.done === 'snow' ? 0 : 1));
  for (const b of mine) {
    const missed = !b.done || b.done === 'snow';
    const pts = b.path.map((q) => V.at(...q));
    if (missed) {
      c.fillStyle = 'rgba(250,252,255,.95)';
      for (let i = 1; i < pts.length; i++) {
        c.beginPath();
        c.arc(pts[i].x, pts[i].y, clamp(pts[i].s * 0.85, 1.2 * V.px, 3.4 * V.px), 0, 7);
        c.fill();
      }
    } else {
      // 手前が太く、奥が細い
      for (let i = 1; i < pts.length; i++) {
        c.strokeStyle = RED;
        c.lineWidth = clamp(pts[i].s * 1.5, 2.2 * V.px, 7 * V.px);
        c.beginPath();
        c.moveTo(pts[i - 1].x, pts[i - 1].y);
        c.lineTo(pts[i].x, pts[i].y);
        c.stroke();
      }
      const p = pts.at(-1);
      burst(c, p.x, p.y, 7 * p.s, 0.1, Math.floor(b.x * 3) + 31);
      blob(c, p.x, p.y, 4.6 * p.s);
    }
  }
}
export { NAVY };
