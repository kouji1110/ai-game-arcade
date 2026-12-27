/* 雪の町の絵。昼の色で描き、時刻の光を上からかけて、そのあとで明かりをともす */
import { mulberry } from './logic.js';

const TAU = Math.PI * 2;
const SNOW = '#f3f7fd';
const SHADE = '#c3d0e8';
const ROAD = '#4b5268';
const INK = '#23283d';
const WALLS = ['#d9674f', '#e9b44c', '#5f9e8f', '#7c86c6', '#c98a6a', '#8fb35c', '#d98aa6', '#6fa3c9'];
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`;
};
/** 光: 0 は夜中、1 は日の出 */
const LIGHT = [[0, '#5f70cc'], [0.5, '#7f8ad8'], [0.85, '#e3abbd'], [1, '#fff5ea']];
export const lightAt = (k) => {
  let i = 1;
  while (i < LIGHT.length - 1 && LIGHT[i][0] < k) i++;
  const [a, b] = [LIGHT[i - 1], LIGHT[i]];
  return mix(a[1], b[1], Math.max(0, Math.min(1, (k - a[0]) / (b[0] - a[0]))));
};

/** 町を、箱の大きさに合わせて置く。横に長い画面では、町ごと90度回す（左は左のまま） */
export function layout(p, W, H) {
  const { w, h } = p.q;
  const fit = (cw, ch) => Math.min((W - 8) / (cw - 1 + 0.98), (H - 8) / (ch - 1 + 1.02), 230);
  const turn = fit(h, w) > fit(w, h) * 1.05;
  const [cw, ch] = turn ? [h, w] : [w, h];
  const c = fit(cw, ch);
  const ox = (W - (cw - 1) * c) / 2;
  const oy = (H - (ch - 1) * c) / 2 + c * 0.03;
  const node = (n) => {
    const x = n % w;
    const y = Math.floor(n / w);
    return turn ? { x: ox + (h - 1 - y) * c, y: oy + x * c } : { x: ox + x * c, y: oy + y * c };
  };
  return { W, H, c, node, turn, rw: c * 0.25 };
}
/** a から b へ走るときの、前と左 */
export function dirOf(g, a, b) {
  const [p, q] = [g.node(a), g.node(b)];
  const d = Math.hypot(q.x - p.x, q.y - p.y);
  const f = { x: (q.x - p.x) / d, y: (q.y - p.y) / d };
  return { f, l: { x: f.y, y: -f.x }, p, q, d };
}

function blob(g, x, y, r, seed, n = 9) {
  const rnd = mulberry(seed);
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const k = r * (0.88 + rnd() * 0.24);
    const [px, py] = [x + Math.cos(a) * k, y + Math.sin(a) * k];
    i ? g.quadraticCurveTo(x + Math.cos(a - Math.PI / n) * r * 1.12, y + Math.sin(a - Math.PI / n) * r * 1.12, px, py) : g.moveTo(px, py);
  }
  g.closePath();
}
/** 雪を右へ置いているあいだの、同じ走り */
export const laid = (way, flip) => (flip ? { ...way, l: { x: -way.l.x, y: -way.l.y } } : way);
/** 置かれた雪の山。k は、できあがった分 */
function bank(g, geo, way, k = 1, seed = 1) {
  const { p, f, l, d } = way;
  const rnd = mulberry(seed * 77 + 5);
  const off = geo.rw * 0.5 + geo.c * 0.075;
  const lumps = [];
  for (let t = 0.17; t <= 0.84; t += 0.075) {
    const r = geo.c * (0.062 + rnd() * 0.035);
    if (t <= 0.17 + 0.68 * k) lumps.push([p.x + f.x * d * t + l.x * (off + rnd() * geo.c * 0.03), p.y + f.y * d * t + l.y * (off + rnd() * geo.c * 0.03), r]);
  }
  g.fillStyle = '#a3b4d6';
  for (const [x, y, r] of lumps) g.beginPath(), g.ellipse(x + r * 0.15, y + r * 0.42, r * 1.12, r * 0.95, 0, 0, TAU), g.fill();
  g.fillStyle = '#ffffff';
  for (const [x, y, r] of lumps) g.beginPath(), g.arc(x, y, r, 0, TAU), g.fill();
  g.fillStyle = '#dfe8f6';
  for (const [x, y, r] of lumps) g.beginPath(), g.ellipse(x + r * 0.2, y + r * 0.45, r * 0.62, r * 0.32, 0, 0, TAU), g.fill();
}
function tree(g, x, y, s) {
  g.fillStyle = 'rgba(80,100,150,.28)';
  g.beginPath();
  g.ellipse(x + s * 0.2, y + s * 0.06, s * 0.55, s * 0.16, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#5b4436';
  g.fillRect(x - s * 0.06, y - s * 0.2, s * 0.12, s * 0.24);
  for (const [dy, w] of [[-0.12, 0.5], [-0.45, 0.4], [-0.75, 0.28]]) {
    g.fillStyle = '#2f6b57';
    g.beginPath();
    g.moveTo(x - s * w, y + s * dy);
    g.lineTo(x, y + s * (dy - 0.55));
    g.lineTo(x + s * w, y + s * dy);
    g.fill();
    g.fillStyle = SNOW;
    g.beginPath();
    g.moveTo(x - s * w * 0.62, y + s * (dy - 0.21));
    g.lineTo(x, y + s * (dy - 0.56));
    g.lineTo(x + s * w * 0.62, y + s * (dy - 0.21));
    g.quadraticCurveTo(x + s * w * 0.3, y + s * (dy - 0.12), x + s * 0.05, y + s * (dy - 0.24));
    g.quadraticCurveTo(x - s * w * 0.3, y + s * (dy - 0.1), x - s * w * 0.62, y + s * (dy - 0.21));
    g.fill();
  }
}

/** 家のある場所。道のまん中から見て、家のある側へ */
export function homesOf(p, geo) {
  const list = [];
  p.edges.forEach((e, i) => {
    const w = dirOf(geo, e.a, e.b);
    const m = { x: (w.p.x + w.q.x) / 2, y: (w.p.y + w.q.y) / 2 };
    for (const [bit, k] of [[1, 1], [2, -1], [4, -1], [8, 1], [16, -1]]) {
      if (!(e.home & bit)) continue;
      const v = { x: w.l.x * k, y: w.l.y * k };
      const s = geo.c * 0.3;
      const flat = Math.abs(v.y) > 0.5; // 上か下
      const reach = geo.rw / 2 + (flat ? s * (v.y < 0 ? 0.2 : 1.12) : s * 0.66);
      list.push({ id: `${i}:${bit}`, e: i, own: bit === 4, kid: bit >= 8, v, s, x: m.x + v.x * reach, y: m.y + v.y * reach + (flat ? 0 : s * 0.3), door: { x: m.x + v.x * geo.rw * 0.62, y: m.y + v.y * geo.rw * 0.62 }, wall: WALLS[(i * 5 + (bit === 4 ? 3 : 0)) % WALLS.length], seed: i, foot: { x: m.x + v.x * (geo.rw * 0.62 + geo.c * 0.05) - (v.y > 0.5 ? s * 0.72 : 0), y: m.y + v.y * (geo.rw * 0.62 + geo.c * 0.05) } });
    }
  });
  return list.sort((a, b) => a.y - b.y);
}
/** 雪がほしい子のうち: 小さいかまくら。雪がとどくと大きくなって、明かりがともる */
function hut(g, { x, y, s, got }) {
  const k = got ? 1.12 : 0.62;
  g.fillStyle = 'rgba(80,100,150,.3)';
  g.beginPath();
  g.ellipse(x + s * 0.06, y + s * 0.02, s * 0.7 * k, s * 0.13, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#a3b4d6';
  g.beginPath();
  g.ellipse(x, y, s * 0.64 * k, s * 0.92 * k, 0, Math.PI, TAU);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(x - s * 0.03, y - s * 0.03, s * 0.58 * k, s * 0.85 * k, 0, Math.PI, TAU);
  g.fill();
  g.strokeStyle = '#c3d0e8';
  g.lineWidth = Math.max(1, s * 0.03);
  for (const [r, a, b] of [[0.3, 1.1, 1.32], [0.3, 1.68, 1.9], [0.58, 1.2, 1.42], [0.58, 1.56, 1.8]]) g.beginPath(), g.ellipse(x - s * 0.03, y - s * 0.03, s * (0.9 - r) * k, s * (1.15 - r) * k, 0, Math.PI * a, Math.PI * b), g.stroke();
  g.fillStyle = got ? '#ffd25e' : '#39415f';
  g.beginPath();
  g.ellipse(x, y, s * 0.24 * k, s * 0.44 * k, 0, Math.PI, TAU);
  g.fill();
}
/** 車庫: 交差点が、まわる台になっている。山形は、これから雪が行く側 */
export function depot(g, geo, n) {
  const { x, y } = geo.node(n);
  const r = geo.rw * 0.74;
  g.fillStyle = '#23283d';
  g.beginPath();
  g.arc(x, y, r * 1.14, 0, TAU);
  g.fill();
  g.fillStyle = '#ffc02e';
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.strokeStyle = g.fillStyle = '#23283d';
  g.lineWidth = r * 0.17;
  g.lineCap = 'butt';
  for (const a of [0, Math.PI]) {
    g.beginPath();
    g.arc(x, y, r * 0.62, a + 0.35, a + 2.35);
    g.stroke();
    g.save();
    g.translate(x + Math.cos(a + 2.4) * r * 0.62, y + Math.sin(a + 2.4) * r * 0.62);
    g.rotate(a + 2.4 + Math.PI / 2);
    g.beginPath();
    g.moveTo(r * 0.36, 0);
    g.lineTo(-r * 0.08, -r * 0.27);
    g.lineTo(-r * 0.08, r * 0.27);
    g.fill();
    g.restore();
  }
}
/** 家は正面から。(x, y) は、戸口の足もと */
function house(g, h, lit) {
  const { x, y, s } = h;
  if (h.kid) return hut(g, h);
  g.fillStyle = 'rgba(80,100,150,.3)';
  g.beginPath();
  g.ellipse(x + s * 0.12, y + s * 0.02, s * 0.66, s * 0.13, 0, 0, TAU);
  g.fill();
  g.fillStyle = h.own ? '#8d93ad' : h.wall;
  g.fillRect(x - s * 0.46, y - s * 0.62, s * 0.92, s * 0.64);
  g.fillStyle = 'rgba(35,40,61,.16)';
  g.fillRect(x - s * 0.46, y - s * 0.62, s * 0.92, s * 0.12);
  // 戸
  g.fillStyle = h.own ? '#5e657f' : '#7b3f2c';
  g.fillRect(x - s * 0.33, y - s * 0.42, s * 0.28, s * 0.44);
  g.fillStyle = '#ffe9b0';
  g.beginPath();
  g.arc(x - s * 0.11, y - s * 0.18, s * 0.025, 0, TAU);
  g.fill();
  // 窓
  g.fillStyle = lit ? '#ffe28a' : '#39415f';
  g.fillRect(x + s * 0.07, y - s * 0.4, s * 0.28, s * 0.22);
  g.strokeStyle = SNOW;
  g.lineWidth = Math.max(1, s * 0.03);
  g.strokeRect(x + s * 0.07, y - s * 0.4, s * 0.28, s * 0.22);
  g.beginPath();
  g.moveTo(x + s * 0.21, y - s * 0.4);
  g.lineTo(x + s * 0.21, y - s * 0.18);
  g.stroke();
  // 屋根の雪
  g.fillStyle = SHADE;
  g.beginPath();
  g.moveTo(x - s * 0.62, y - s * 0.56);
  g.lineTo(x, y - s * 1.1);
  g.lineTo(x + s * 0.62, y - s * 0.56);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(x - s * 0.64, y - s * 0.6);
  g.quadraticCurveTo(x - s * 0.12, y - s * 1.18, x, y - s * 1.16);
  g.quadraticCurveTo(x + s * 0.12, y - s * 1.18, x + s * 0.64, y - s * 0.6);
  g.quadraticCurveTo(x + s * 0.44, y - s * 0.54, x + s * 0.3, y - s * 0.66);
  g.quadraticCurveTo(x + s * 0.1, y - s * 0.6, x - s * 0.08, y - s * 0.68);
  g.quadraticCurveTo(x - s * 0.3, y - s * 0.56, x - s * 0.64, y - s * 0.6);
  g.fill();
}
/** 戸口に立つ人。up は、投げ上げたスコップ */
export function person(g, x, y, s, seed, up = 0, wave = false) {
  const coat = ['#c8385a', '#2e6fb0', '#e07b1f', '#4d8a4b', '#7a4fa3'][seed % 5];
  g.fillStyle = INK;
  g.fillRect(x - s * 0.13, y - s * 0.2, s * 0.1, s * 0.2);
  g.fillRect(x + s * 0.03, y - s * 0.2, s * 0.1, s * 0.2);
  g.fillStyle = coat;
  g.beginPath();
  g.roundRect(x - s * 0.2, y - s * 0.66, s * 0.4, s * 0.5, s * 0.12);
  g.fill();
  g.fillStyle = '#f2c9a4';
  g.beginPath();
  g.arc(x, y - s * 0.8, s * 0.17, 0, TAU);
  g.fill();
  g.fillStyle = seed % 3 ? '#ffffff' : '#3b2b2b';
  g.beginPath();
  g.arc(x, y - s * 0.85, s * 0.18, Math.PI, TAU);
  g.fill();
  g.strokeStyle = coat;
  g.lineCap = 'round';
  g.lineWidth = s * 0.11;
  const a = wave ? -1.1 + Math.sin(up * 9) * 0.35 : lerp(0.5, -1.2, up);
  const hx = x + Math.cos(a) * s * 0.38;
  const hy = y - s * 0.52 + Math.sin(a) * s * 0.38;
  g.beginPath();
  g.moveTo(x + s * 0.12, y - s * 0.54);
  g.lineTo(hx, hy);
  g.stroke();
  if (wave) return;
  g.strokeStyle = '#8a5a34';
  g.lineWidth = s * 0.06;
  const [ex, ey] = [hx + Math.cos(a) * s * 0.42, hy + Math.sin(a) * s * 0.42];
  g.beginPath();
  g.moveTo(hx - Math.cos(a) * s * 0.25, hy - Math.sin(a) * s * 0.25);
  g.lineTo(ex, ey);
  g.stroke();
  g.fillStyle = '#d43b2a';
  g.beginPath();
  g.arc(ex, ey, s * 0.13, 0, TAU);
  g.fill();
}

function flake(g, a, b, w) {
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.lineWidth = w;
  g.stroke();
}

/** 動かないもの: 地面、道、山、家 */
export function town(g, p, geo, s, view) {
  const { c, rw } = geo;
  const rnd = mulberry(p.edges.length * 131 + p.start * 7 + p.q.T);
  g.fillStyle = SNOW;
  g.fillRect(0, 0, geo.W, geo.H);
  // 雪のうねり
  g.fillStyle = '#e4ecf8';
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    g.ellipse(rnd() * geo.W, rnd() * geo.H, c * (0.1 + rnd() * 0.25), c * (0.02 + rnd() * 0.03), 0, 0, TAU);
    g.fill();
  }
  const homes = view.homes;
  // 玄関までの、ふみかためた道
  for (const h of homes) {
    g.strokeStyle = '#8fa3cc';
    g.lineCap = 'round';
    const from = { x: h.x - (Math.abs(h.v.y) > 0.5 ? h.s * 0.19 : 0), y: h.y - (h.v.y > 0.5 ? h.s * 0.5 : 0) };
    flake(g, from, { x: h.door.x - (Math.abs(h.v.y) > 0.5 ? h.s * 0.19 : 0) - h.v.x * rw * 0.2, y: h.door.y - h.v.y * rw * 0.2 }, c * 0.1);
  }
  // 雪の道
  g.lineCap = 'round';
  const seg = (e) => [geo.node(e.a), geo.node(e.b)];
  for (const pass of [0, 1]) {
    p.edges.forEach((e, i) => {
      if (s.mask & (1 << i)) return;
      const [a, b] = seg(e);
      g.strokeStyle = pass ? '#bccbe6' : '#8fa3cc';
      flake(g, a, b, rw + (pass ? 0 : 4));
    });
  }
  p.edges.forEach((e, i) => {
    if (s.mask & (1 << i)) return;
    const w = dirOf(geo, e.a, e.b);
    // だれも通っていない雪は、ふくらんでいる
    const r = mulberry(i * 91 + 3);
    for (let t = 0.12; t < 0.92; t += 0.1) {
      const o = (r() - 0.5) * rw * 0.5;
      const [x, y] = [w.p.x + w.f.x * w.d * t + w.l.x * o, w.p.y + w.f.y * w.d * t + w.l.y * o];
      g.fillStyle = '#ffffff';
      blob(g, x, y, rw * (0.2 + r() * 0.12), i * 31 + Math.round(t * 100));
      g.fill();
      g.fillStyle = '#d3dff2';
      g.beginPath();
      g.ellipse(x + rw * 0.04, y + rw * 0.13, rw * 0.15, rw * 0.05, 0, 0, TAU);
      g.fill();
    }
    if (e.hill) {
      // 坂: 下りの向きへ、大きな山形が3つ
      const k = e.hill;
      g.strokeStyle = '#2f63c9';
      g.lineWidth = Math.max(3, rw * 0.14);
      g.lineJoin = 'round';
      for (const t of [0.34, 0.5, 0.66]) {
        const m = { x: w.p.x + w.f.x * w.d * t, y: w.p.y + w.f.y * w.d * t };
        g.beginPath();
        g.moveTo(m.x + w.l.x * rw * 0.34 - w.f.x * k * rw * 0.2, m.y + w.l.y * rw * 0.34 - w.f.y * k * rw * 0.2);
        g.lineTo(m.x + w.f.x * k * rw * 0.16, m.y + w.f.y * k * rw * 0.16);
        g.lineTo(m.x - w.l.x * rw * 0.34 - w.f.x * k * rw * 0.2, m.y - w.l.y * rw * 0.34 - w.f.y * k * rw * 0.2);
        g.stroke();
      }
    }
  });
  // あいた道
  p.edges.forEach((e, i) => {
    if (!(s.mask & (1 << i)) || view.busy === i) return;
    openRoad(g, geo, ...seg(e));
  });
  view.sides.forEach((side, i) => {
    if (side === undefined || !(s.mask & (1 << i)) || view.busy === i) return;
    const e = p.edges[i];
    bank(g, geo, laid(side & 1 ? dirOf(geo, e.b, e.a) : dirOf(geo, e.a, e.b), side & 2), 1, i + 1);
  });
  // 空き地の木
  for (const t of view.trees) tree(g, t.x, t.y, t.s);
  for (const h of homes) {
    house(g, h, view.lit(h));
    if (h.kid && !h.got) person(g, h.x + h.s * 0.42, h.y + h.s * 0.12, h.s * 0.62, h.seed, 0.4, true);
  }
}
export function openRoad(g, geo, a, b) {
  g.lineCap = 'round';
  g.strokeStyle = '#8f9cba';
  flake(g, a, b, geo.rw + 3);
  g.strokeStyle = ROAD;
  flake(g, a, b, geo.rw);
  g.setLineDash([geo.c * 0.07, geo.c * 0.07]);
  g.lineCap = 'butt';
  g.strokeStyle = 'rgba(255,255,255,.75)';
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const f = { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
  const m = geo.rw * 0.62;
  flake(g, { x: a.x + f.x * m, y: a.y + f.y * m }, { x: b.x - f.x * m, y: b.y - f.y * m }, Math.max(1.5, geo.rw * 0.05));
  g.setLineDash([]);
}
export { bank };

/** 木: 道と家のない所にだけ */
export function treesOf(p, geo, homes) {
  const rnd = mulberry(p.q.T * 17 + p.edges.length * 3 + p.start);
  const out = [];
  const far = (x, y) => {
    for (const e of p.edges) {
      const [a, b] = [geo.node(e.a), geo.node(e.b)];
      const d2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
      const t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / d2));
      if (Math.hypot(a.x + (b.x - a.x) * t - x, a.y + (b.y - a.y) * t - y) < geo.rw * 0.5 + geo.c * 0.24) return false;
    }
    return homes.every((h) => Math.hypot(h.x - x, h.y - h.s * 0.4 - y) > geo.c * 0.36) && out.every((o) => Math.hypot(o.x - x, o.y - y) > geo.c * 0.2);
  };
  for (let i = 0; i < 260 && out.length < 22; i++) {
    const x = rnd() * geo.W;
    const y = geo.c * 0.2 + rnd() * (geo.H - geo.c * 0.2);
    if (far(x, y)) out.push({ x, y: y + geo.c * 0.06, s: geo.c * (0.13 + rnd() * 0.08) });
  }
  return out.sort((a, b) => a.y - b.y);
}

/** 除雪車。上から見た形。f は向き。blade: 0 上げている、1 おろしている */
export function plow(g, x, y, f, r, t, still, flip = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(Math.atan2(f.y, f.x));
  g.scale(r, flip ? -r : r);
  g.fillStyle = 'rgba(35,40,61,.3)';
  g.beginPath();
  g.roundRect(-0.62, -0.32, 1.25, 0.74, 0.14);
  g.fill();
  g.fillStyle = INK;
  for (const [a, b] of [[-0.46, -0.4], [0.16, -0.4], [-0.46, 0.27], [0.16, 0.27]]) g.beginPath(), g.roundRect(a, b, 0.3, 0.13, 0.05), g.fill();
  g.fillStyle = '#ffb400';
  g.beginPath();
  g.roundRect(-0.6, -0.31, 1.08, 0.62, 0.12);
  g.fill();
  g.fillStyle = '#e08a00';
  g.fillRect(-0.52, -0.22, 0.4, 0.44);
  g.fillStyle = '#243055';
  g.beginPath();
  g.roundRect(0.02, -0.24, 0.32, 0.48, 0.07);
  g.fill();
  g.fillStyle = '#9fc4ff';
  g.fillRect(0.23, -0.19, 0.07, 0.38);
  // 前の板: 右の前から左のうしろへ、ななめ。雪は左へ流れる
  g.strokeStyle = '#d43b2a';
  g.lineWidth = 0.15;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0.92, 0.42);
  g.quadraticCurveTo(0.66, 0, 0.56, -0.52);
  g.stroke();
  g.strokeStyle = '#fff';
  g.lineWidth = 0.04;
  g.beginPath();
  g.moveTo(0.96, 0.4);
  g.quadraticCurveTo(0.71, 0, 0.61, -0.5);
  g.stroke();
  // 回る明かり
  const a = still ? 0.6 : t * 5;
  g.fillStyle = '#ffe14d';
  g.beginPath();
  g.arc(-0.2, 0, 0.12, 0, TAU);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 0.05;
  g.beginPath();
  g.arc(-0.2, 0, 0.12, a, a + 1.4);
  g.stroke();
  g.restore();
}
export function bus(g, x, y, f, r, milk = false) {
  g.save();
  g.translate(x, y);
  g.rotate(Math.atan2(f.y, f.x));
  g.scale(r, r);
  g.fillStyle = 'rgba(35,40,61,.3)';
  g.beginPath();
  g.roundRect(-0.78, -0.26, 1.6, 0.66, 0.12);
  g.fill();
  g.fillStyle = milk ? '#ffffff' : '#d8344a';
  g.beginPath();
  g.roundRect(-0.8, -0.3, 1.6, 0.6, 0.12);
  g.fill();
  g.fillStyle = milk ? '#3f7fe0' : '#fff6e6';
  if (milk) for (const x of [-0.62, -0.3, 0.02]) for (const y of [-0.14, 0.14]) g.beginPath(), g.arc(x + 0.1, y, 0.1, 0, TAU), g.fill();
  else g.fillRect(-0.7, -0.13, 1.3, 0.26);
  g.fillStyle = '#243055';
  g.fillRect(0.6, -0.23, 0.11, 0.46);
  g.fillStyle = '#ffe28a';
  g.fillRect(0.76, -0.24, 0.05, 0.12);
  g.fillRect(0.76, 0.12, 0.05, 0.12);
  g.restore();
}
const dark = document.createElement('canvas');
/** 時刻の光に、窓と除雪車の明かりを足した1枚を作り、町に掛ける。k は夜明けまでの分 */
export function light(g, geo, k, view, at, t, still) {
  const q = 0.35;
  const W = Math.ceil(geo.W * q);
  const H = Math.ceil(geo.H * q);
  if (dark.width !== W || dark.height !== H) (dark.width = W), (dark.height = H);
  const d = dark.getContext('2d');
  const night = 1 - k;
  d.setTransform(1, 0, 0, 1, 0, 0);
  d.globalCompositeOperation = 'source-over';
  d.fillStyle = lightAt(k);
  d.fillRect(0, 0, W, H);
  if (night > 0.03) {
    d.scale(q, q);
    d.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a, from = 0, to = TAU) => {
      const s = d.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, `rgba(255,205,10,${a * night})`);
      s.addColorStop(0.4, `rgba(255,180,0,${a * night * 0.45})`);
      s.addColorStop(1, 'rgba(255,170,0,0)');
      d.fillStyle = s;
      d.beginPath();
      d.moveTo(x, y);
      d.arc(x, y, r, from, to);
      d.fill();
    };
    for (const h of view.homes) if (view.lit(h)) glow(h.x + h.s * 0.2, h.y - h.s * 0.1, h.s * 1.5, 0.85);
    glow(at.x, at.y, geo.c * 0.85, 0.9);
    const a = still ? 0.6 : t * 2.2;
    for (const b of [a, a + Math.PI]) for (const w of [0.5, 0.36, 0.22]) glow(at.x, at.y, geo.c * 1.35, 0.26, b - w, b + w);
  }
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.imageSmoothingEnabled = true;
  g.drawImage(dark, 0, 0, geo.W, geo.H);
  g.restore();
  if (view.depot >= 0) depot(g, geo, view.depot);
  // 玄関の前: 道のふちに、ひとすじの明かり。夜でも、家がどの道を向いているかが分かる。投げ返しているあいだだけ赤。その道があいたら、消える
  for (const h of view.homes) {
    if (h.own || view.mask & (1 << h.e)) continue;
    const r = geo.rw * 0.5 + 1;
    const [x, y] = [h.door.x - h.v.x * (geo.rw * 0.62 - r), h.door.y - h.v.y * (geo.rw * 0.62 - r)];
    const l = geo.c * 0.17;
    g.lineCap = 'round';
    for (const [color, wide] of [['#23283d', 7], [view.angry === h ? '#ff4b33' : h.kid ? '#7fd0ff' : '#ffc02e', 4]]) {
      g.strokeStyle = color;
      flake(g, { x: x - h.v.y * l, y: y - h.v.x * l }, { x: x + h.v.y * l, y: y + h.v.x * l }, wide);
    }
  }
  if (night < 0.05) return;
  for (const h of view.homes) {
    if (!view.lit(h) || h.kid) continue;
    g.fillStyle = `rgba(255,226,138,${0.95 * night})`;
    g.fillRect(h.x + h.s * 0.07, h.y - h.s * 0.4, h.s * 0.13, h.s * 0.22);
    g.fillRect(h.x + h.s * 0.22, h.y - h.s * 0.4, h.s * 0.13, h.s * 0.22);
  }
}
/** 吹き出し */
export function say(g, geo, text, x, y, o = {}) {
  const size = o.size ?? 15;
  g.font = `${o.weight ?? 900} ${size}px ${o.font ?? "'Dela', 'Hiragino Sans', sans-serif"}`;
  const w = g.measureText(text).width + size * 1.1;
  const h = size * 1.75;
  const px = Math.max(4, Math.min(geo.W - w - 4, x - w / 2));
  const py = Math.max(4, Math.min(geo.H - h - 4, y - h));
  g.fillStyle = o.back ?? '#ffffff';
  g.beginPath();
  g.roundRect(px, py, w, h, h * 0.42);
  g.fill();
  if (!o.flat && py + h <= y + 1) {
    g.beginPath();
    g.moveTo(x - 6, py + h - 1);
    g.lineTo(x + 6, py + h - 1);
    g.lineTo(x, py + h + 7);
    g.fill();
  }
  g.fillStyle = o.ink ?? INK;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillText(text, px + w / 2, py + h * 0.53);
}
