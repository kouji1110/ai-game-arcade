/* 絵。昼の色でかいて、その時刻の光をかける。影は、光の地図に ぬる。 */
import { GAP, GLOW, LAMP, RAIL, lit, shadowsOf, trainAt, bellAt } from './logic.js';

export const FLAT = 0.8; // 地面のおくゆき
export const TALL = 0.62; // 物の高さの見え方
const INK = '#23202f';
const TAU = Math.PI * 2;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const css = (a) => `rgb(${a.map((v) => Math.round(v)).join(' ')})`;
const times = (hex, l) => css(rgb(hex).map((v, i) => Math.min(255, (v * l[i]) / 255)));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** その時刻の、日なたの色と日かげの色。alt は太陽の高さ。 */
function daylight(alt) {
  const steps = [
    [0, '#f0705a', '#54437e'],
    [2.5, '#ff9a5e', '#665596'],
    [7, '#ffc777', '#7f78b4'],
    [14, '#ffe9bd', '#8c93c6'],
    [22, '#fff8e6', '#97a3cf'],
  ];
  const i = clamp(steps.findIndex((s) => s[0] > alt), 1, steps.length - 1);
  const a = steps[i - 1];
  const b = steps[i];
  const k = clamp((alt - a[0]) / (b[0] - a[0]));
  return { sun: mix(rgb(a[1]), rgb(b[1]), k), air: mix(rgb(a[2]), rgb(b[2]), k) };
}
const NIGHT = rgb('#39427a');
const BULB = rgb('#ffdf9c');

/** 画面のどこに、何倍でかくか。 */
export function frameOf(day, W, H, top, foot) {
  const deep = day.h + (day.sky ?? 0);
  const s = Math.min((W - 14) / day.w, (H - top - foot) / (deep * FLAT));
  return { W, H, s, ox: (W - day.w * s) / 2, oy: top + (H - top - foot + deep * FLAT * s) / 2 };
}
export const at = (v, x, y, z = 0) => [v.ox + x * v.s, v.oy - y * v.s * FLAT - z * v.s * TALL];
/** 画面での向きを、地面での向きに。 */
export const push = (dx, dy) => ({ x: dx, y: -dy / FLAT });

const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
/** 冬の草はら。1回だけ ぬる。 */
export function field(day, v, px, seed) {
  const cv = sheet(v.W * px, v.H * px);
  const c = cv.getContext('2d');
  c.scale(px, px);
  let q = seed * 97 + 13;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#a9a25c';
  c.fillRect(0, 0, v.W, v.H);
  const tuft = (x, y, l, col) => {
    c.strokeStyle = col;
    c.lineWidth = 1.5;
    c.beginPath();
    for (const a of [-0.4, 0, 0.45]) {
      c.moveTo(x, y);
      c.lineTo(x + a * l, y - l);
    }
    c.stroke();
  };
  for (let i = 0; i < (v.W * v.H) / 420; i++) tuft(r() * v.W, r() * v.H, 4 + r() * 6, ['#8f8a49', '#bdb56c', '#7d7c40'][i % 3]);
  // みんなで ふみかためた 広場
  const blob = (grow, col) => {
    c.fillStyle = col;
    c.beginPath();
    const n = 44;
    for (let i = 0; i <= n; i++) {
      const a = (i % n) / n;
      const p = a * 4;
      const e = [[p, 0], [1, p - 1], [3 - p, 1], [0, 4 - p]][Math.min(3, Math.floor(p))];
      const w = grow + Math.sin(i * 2.7 + seed) * 0.13;
      const X = e[0] * day.w + (e[0] - 0.5) * 2 * w;
      const Y = e[1] * day.h + (e[1] - 0.5) * 2 * w;
      const [x, y] = at(v, X, Y);
      c.lineTo(x, y);
    }
    c.fill();
  };
  blob(0.35, '#c9b577');
  blob(0.05, '#ead9a6');
  for (let i = 0; i < 26; i++) {
    const [x, y] = at(v, r() * day.w, r() * day.h);
    c.fillStyle = i % 2 ? '#e2cf98' : '#f1e3b6';
    c.beginPath();
    c.ellipse(x, y, (0.5 + r() * 1.3) * v.s, (0.2 + r() * 0.5) * v.s, r() * 0.4 - 0.2, 0, TAU);
    c.fill();
  }
  for (let i = 0; i < 40; i++) {
    const [x, y] = at(v, r() * day.w, r() * day.h);
    if (i % 4 === 0) tuft(x, y, 0.22 * v.s, '#a89c55');
    else {
      c.fillStyle = '#c4ae74';
      c.beginPath();
      c.ellipse(x, y, 0.06 * v.s, 0.04 * v.s, 0, 0, TAU);
      c.fill();
    }
  }
  // けんけんぱの あと
  c.strokeStyle = '#fff6d8';
  c.lineWidth = 0.07 * v.s;
  for (let i = 0; i < 5; i++) for (const dx of i % 2 ? [-0.42, 0.42] : [0]) {
    const [x, y] = at(v, day.w * 0.62 + dx, day.h * 0.3 + i * 0.75);
    c.beginPath();
    c.ellipse(x, y, 0.36 * v.s, 0.29 * v.s, 0, 0, TAU);
    c.stroke();
  }
  if (day.panes) flats(c, v, day);
  if (day.rail) track(c, v, day);
  return cv;
}
/** 団地。南向きの壁に、窓が3段。 */
function flats(c, v, day) {
  const y = day.h + GAP;
  const [x0, base] = at(v, 0, y);
  const S = v.s;
  const top = base - 9.6 * S * TALL;
  c.fillStyle = '#e4ddd0';
  c.fillRect(x0 - S * 0.1, top, (day.w + 0.2) * S, base - top);
  c.fillStyle = '#c3b9a9';
  for (let f = 0; f < 3; f++) c.fillRect(x0 - S * 0.1, base - (0.85 + f * 3) * S * TALL, (day.w + 0.2) * S, S * 0.12);
  c.fillStyle = '#b7ab99';
  c.fillRect(x0 - S * 0.1, base - S * 0.12, (day.w + 0.2) * S, S * 0.12);
  for (let f = 0; f < 3; f++) for (let n = 0; n < 4; n++) {
    const x = x0 + (0.04 + n * 0.25) * day.w * S;
    const w = 0.17 * day.w * S;
    const h = 1.5 * S * TALL;
    const yy = base - (2.6 + f * 3) * S * TALL;
    c.fillStyle = '#6d7a86';
    c.fillRect(x, yy, w, h);
    // カーテンの しまった窓は、はねかえさない
    if ((n + f * 2) % 4 === 3) {
      c.fillStyle = ['#c98b7a', '#8fa877', '#7f93b5'][f];
      c.fillRect(x, yy, w, h);
      c.fillStyle = 'rgba(0,0,0,.14)';
      for (let k = 1; k < 8; k += 2) c.fillRect(x + (w / 8) * k, yy, w / 16, h);
    }
  }
}
/** 線路と、柵。 */
function track(c, v, day) {
  const S = v.s;
  const [, y] = at(v, 0, day.h + RAIL.y);
  c.fillStyle = '#9c9186';
  c.fillRect(0, y - S * 0.75, v.W, S * 1.1);
  c.fillStyle = '#6b5a4c';
  for (let x = S * 0.2; x < v.W; x += S * 0.62) c.fillRect(x, y - S * 0.62, S * 0.24, S * 0.85);
  c.fillStyle = '#d9d6d2';
  c.fillRect(0, y - S * 0.5, v.W, S * 0.09);
  c.fillRect(0, y + S * 0.02, v.W, S * 0.09);
}
const signs = (c, v, day, on, t) => {
  const S = v.s;
  const [x, y] = at(v, day.w - 0.7, day.h + 0.45);
  c.fillStyle = '#2a2a36';
  c.fillRect(x - S * 0.07, y - S * 1.7, S * 0.14, S * 1.7);
  c.lineWidth = S * 0.17;
  for (const [col, w] of [['#2a2a36', 0.24], ['#f6cf2c', 0.15]]) {
    c.strokeStyle = col;
    c.lineWidth = S * w;
    c.beginPath();
    c.moveTo(x - S * 0.42, y - S * 1.95);
    c.lineTo(x + S * 0.42, y - S * 1.45);
    c.moveTo(x + S * 0.42, y - S * 1.95);
    c.lineTo(x - S * 0.42, y - S * 1.45);
    c.stroke();
  }
  for (const k of [-1, 1]) {
    const lit = on && Math.sin(t * 9) * k > 0;
    c.fillStyle = lit ? '#ff3b22' : '#5a2430';
    c.beginPath();
    c.arc(x + k * S * 0.34, y - S * 0.95, S * 0.22, 0, TAU);
    c.fill();
  }
};
function train(c, v, day, q) {
  const S = v.s;
  const [x, y] = at(v, q.x, day.h + RAIL.y);
  const w = RAIL.long * S;
  const h = 2.5 * S * TALL;
  const car = (w - S * 0.3) / 2;
  for (const a of [x - w / 2, x + S * 0.15]) {
    c.fillStyle = '#23263a';
    c.fillRect(a + S * 0.3, y - S * 0.2, car - S * 0.6, S * 0.25);
    c.fillStyle = '#d9d2c2';
    c.beginPath();
    c.roundRect(a, y - h - S * 0.15, car, h, S * 0.16);
    c.fill();
    c.fillStyle = '#c8402f';
    c.fillRect(a, y - S * 0.62, car, S * 0.22);
    c.fillStyle = '#fff3bf';
    for (let i = 0; i < 5; i++) c.fillRect(a + car * (0.05 + i * 0.19), y - h + S * 0.12, car * 0.14, h * 0.42);
  }
  // 立っている人、すわっている人
  c.fillStyle = '#4b4a63';
  for (const [k, d] of [[-0.42, 0.1], [-0.3, 0.22], [-0.13, 0.08], [0.11, 0.2], [0.3, 0.1], [0.39, 0.22]]) {
    c.beginPath();
    c.arc(x + k * w, y - h + S * (0.35 + d), S * 0.15, 0, TAU);
    c.fill();
  }
}

/* ---- 人。足もとが (0,0)、背が1 ---- */
const cap = (p, x1, y1, x2, y2, w) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  p.moveTo(x1 + Math.cos(a + Math.PI / 2) * w, y1 + Math.sin(a + Math.PI / 2) * w);
  p.arc(x1, y1, w, a + Math.PI / 2, a - Math.PI / 2);
  p.arc(x2, y2, w, a - Math.PI / 2, a + Math.PI / 2);
  p.closePath();
};
const lookOf = (p) => p.look ?? p.id;
function parts(p, oni) {
  const st = lookOf(p) === 'kame' ? 0 : p.step * 3.6;
  const go = clamp(Math.hypot(p.vx, p.vy) / 2.4);
  const sw = Math.sin(st) * 0.17 * go;
  const up = Math.abs(Math.cos(st)) * 0.045 * go;
  const o = { legs: new Path2D(), arms: new Path2D(), coat: new Path2D(), head: new Path2D(), hat: new Path2D(), horns: new Path2D() };
  if (lookOf(p) === 'kame') {
    for (const x of [-0.75, 0.75]) cap(o.legs, x, -0.14, x * 1.1, -0.1, 0.17);
    o.coat.ellipse(0, -0.42, 1.12, 0.58, 0, Math.PI, 0);
    o.coat.ellipse(0, -0.42, 1.12, 0.2, 0, 0, Math.PI);
    o.head.ellipse(1.34, -0.56, 0.31, 0.27, 0, 0, TAU);
    if (oni) for (const s of [1.2, 1.46]) (o.horns.moveTo(s - 0.09, -0.76), o.horns.lineTo(s + 0.02, -1.14), o.horns.lineTo(s + 0.11, -0.76));
    return o;
  }
  cap(o.legs, -0.07, -0.3 - up, -0.08 + sw, -0.05 - Math.max(0, -Math.cos(st)) * 0.1 * go, 0.052);
  cap(o.legs, 0.07, -0.3 - up, 0.08 - sw, -0.05 - Math.max(0, Math.cos(st)) * 0.1 * go, 0.052);
  const wide = p.id === 'gen' ? 1.3 : p.id === 'nozomi' ? 0.86 : 1;
  const flare = p.id === 'mio' ? 1.3 : 1;
  o.coat.moveTo(-0.12 * wide, -0.64 - up);
  o.coat.quadraticCurveTo(0, -0.7 - up, 0.12 * wide, -0.64 - up);
  o.coat.lineTo(0.18 * wide * flare, -0.27 - up);
  o.coat.quadraticCurveTo(0, -0.22 - up, -0.18 * wide * flare, -0.27 - up);
  o.coat.closePath();
  const lift = oni && !p.count ? 0.3 : 0;
  cap(o.arms, -0.14 * wide, -0.59 - up, -0.24 * wide - lift * 0.25, -0.4 - up - lift + sw * 0.8, 0.042);
  cap(o.arms, 0.14 * wide, -0.59 - up, 0.24 * wide + lift * 0.25, -0.4 - up - lift - sw * 0.8, 0.042);
  const y = -0.81 - up;
  const r = p.id === 'chibi' ? 0.205 : 0.17;
  o.y = y;
  o.r = r;
  o.head.arc(0, y, r, 0, TAU);
  if (p.id === 'you') {
    o.hat.arc(0, y, r * 1.2, Math.PI * 0.92, Math.PI * 0.08);
    o.hat.closePath();
    o.hat.moveTo(-r * 0.3, y - r * 1.1);
    o.hat.lineTo(0, y - r * 1.75);
    o.hat.lineTo(r * 0.3, y - r * 1.1);
  } else if (p.id === 'haru') {
    o.hat.arc(0, y - r * 0.15, r * 1.08, Math.PI, 0);
    o.hat.rect(0, y - r * 0.42, r * 1.7, r * 0.27);
  } else if (p.id === 'mio') {
    o.hat.arc(0, y, r * 1.1, Math.PI, 0);
    cap(o.hat, -r * 1.2, y, -r * 1.4, y + r * 1.0, r * 0.3);
    cap(o.hat, r * 1.2, y, r * 1.4, y + r * 1.0, r * 0.3);
  } else if (p.id === 'gen') {
    o.hat.arc(0, y - r * 0.1, r * 1.05, Math.PI, 0);
  } else if (p.id === 'nozomi') {
    o.hat.arc(0, y, r * 1.12, Math.PI, 0);
    cap(o.hat, r * 0.9, y - r * 0.9, r * 1.75, y - r * 0.2, r * 0.28);
  } else {
    o.hat.arc(0, y - r * 0.05, r * 1.1, Math.PI, 0);
    o.hat.moveTo(r * 0.36, y - r * 1.3);
    o.hat.arc(0, y - r * 1.3, r * 0.36, 0, TAU);
  }
  if (oni) for (const s of [-1, 1]) (o.horns.moveTo(s * r * 0.95, y - r * 0.72), o.horns.quadraticCurveTo(s * r * 1.05, y - r * 1.5, s * r * 0.72, y - r * 2.05), o.horns.quadraticCurveTo(s * r * 0.5, y - r * 1.4, s * r * 0.3, y - r * 0.95));
  return o;
}
const LOOK = {
  you: { coat: '#ffe100', legs: '#2f4f9e', hat: '#ffe100', skin: '#f6c49b' },
  haru: { coat: '#e2402f', legs: '#39405e', hat: '#f4f0e4', skin: '#eab084' },
  mio: { coat: '#2f8fc4', legs: '#f2e9dc', hat: '#3a2430', skin: '#f8cfae' },
  gen: { coat: '#3f9158', legs: '#6b4a34', hat: '#22202a', skin: '#dfa276' },
  nozomi: { coat: '#8a5bb5', legs: '#2b2a3c', hat: '#6e3a22', skin: '#f3c39c' },
  chibi: { coat: '#f08aa8', legs: '#7a3d5c', hat: '#ffffff', skin: '#f8cfae' },
  kame: { coat: '#7c7a3c', legs: '#93a35c', hat: '#000000', skin: '#a3b46a' },
};
export const COLOUR = Object.fromEntries(Object.entries(LOOK).map(([k, v]) => [k, v.coat]));
export function person(c, p, oni, light = [255, 255, 255], t = 0) {
  const L = p.id === 'you' && p.look ? { ...LOOK[p.look], coat: '#ffe100' } : LOOK[p.id];
  const o = parts(p, oni);
  const f = (path, col) => {
    c.fillStyle = times(col, light);
    c.fill(path);
  };
  const left = p.vx < -0.3 ? -1 : 1;
  c.save();
  c.scale(left, 1);
  f(o.legs, L.legs);
  f(o.arms, L.coat);
  f(o.coat, L.coat);
  if (lookOf(p) === 'kame') {
    f(o.head, L.skin);
    c.strokeStyle = times('#5a5a2c', light);
    c.lineWidth = 0.07;
    c.beginPath();
    c.moveTo(-0.45, -0.92);
    c.lineTo(-0.25, -0.42);
    c.moveTo(0.35, -0.95);
    c.lineTo(0.3, -0.42);
    c.moveTo(-1, -0.6);
    c.quadraticCurveTo(0, -0.72, 1, -0.6);
    c.stroke();
    f(o.horns, '#e2402f');
    c.fillStyle = INK;
    c.beginPath();
    c.arc(1.44, -0.6, 0.05, 0, TAU);
    c.fill();
    return c.restore();
  }
  const { y, r } = o;
  if (p.id === 'you') f(o.hat, L.hat);
  f(o.head, L.skin);
  if (p.id !== 'you') f(o.hat, L.hat);
  // 長ぐつと、えりまき
  if (p.id === 'gen' || p.id === 'haru') {
    c.fillStyle = times(p.id === 'gen' ? '#f3c53d' : '#f4f0e4', light);
    c.fillRect(-0.12, -0.67, 0.24, 0.055);
  }
  c.fillStyle = INK;
  const blink = Math.sin(t * 1.3 + p.tall * 40) > 0.985 ? 0.15 : 1;
  for (const s of [-0.12, 0.62]) {
    c.beginPath();
    c.ellipse(r * s, y + r * 0.12, r * 0.13, r * 0.17 * blink, 0, 0, TAU);
    c.fill();
  }
  c.strokeStyle = INK;
  c.lineWidth = r * 0.12;
  c.lineCap = 'round';
  c.beginPath();
  if (oni) c.arc(r * 0.25, y + r * 0.48, r * 0.2, 0.1, Math.PI - 0.1);
  else c.arc(r * 0.25, y + r * 0.42, r * 0.16, 0.3, Math.PI - 0.3);
  c.stroke();
  if (oni) {
    f(o.horns, '#e2402f');
    c.strokeStyle = times('#e2402f', light);
    c.lineWidth = r * 0.3;
    c.beginPath();
    c.arc(0, y, r * 1.02, Math.PI * 1.12, Math.PI * 1.88);
    c.stroke();
  }
  c.restore();
}
/** 地面にのびる影の形（画面の座標で）。 */
function silhouette(v, p, s, oni) {
  const o = parts(p, oni);
  const left = p.vx < -0.3 ? -1 : 1;
  const [x, y] = at(v, p.x, p.y);
  const k = p.tall * v.s * 1.24;
  const m = new DOMMatrix([left * s.dy * k, left * s.dx * k * FLAT, -s.dx * s.full * v.s, s.dy * s.full * v.s * FLAT, x, y]);
  const out = new Path2D();
  for (const q of [o.legs, o.arms, o.coat, o.head, o.hat, o.horns]) out.addPath(q, m);
  return out;
}
const poly = (v, list) => {
  const p = new Path2D();
  list.forEach(([x, y]) => p.lineTo(...at(v, x, y)));
  p.closePath();
  return p;
};

/* ---- 置いてある物 ---- */
function lightAt(g, x, y, L) {
  if (!g.day.night) return lit(g, 0, x, y) ? L.sun : L.air;
  let out = [...NIGHT];
  g.lights.forEach((l, i) => {
    const d = Math.hypot(x - l.x, y - l.y);
    const far = l.glow ?? GLOW;
    if (d < far && lit(g, i, x, y)) out = out.map((q, n) => Math.min(255, q + BULB[n] * (1 - d / far) ** 0.7));
  });
  return out;
}
function thing(c, v, g, b, L) {
  const front = lightAt(g, b.x + b.w / 2, b.y - 0.15, L);
  const topL = g.day.night ? front.map((q) => q * 0.8) : L.sun;
  const S = v.s;
  const [x, y0] = at(v, b.x, b.y);
  const w = b.w * S;
  const h = (b.z1 - b.z0) * S * TALL;
  const d = b.d * S * FLAT;
  const y = y0 - b.z0 * S * TALL;
  const F = (col, k = 0.94) => times(col, front.map((q) => q * k));
  const T = (col) => times(col, topL);
  const rect = (col, a, e, i, j) => {
    c.fillStyle = col;
    c.fillRect(a, e, i, j);
  };
  if (b.kind === 'crown') {
    const [cx, cy] = [x + w / 2, y - h / 2 - d / 2];
    const leaf = (dx, dy, r, col) => {
      c.fillStyle = times(col, topL);
      c.beginPath();
      c.arc(cx + dx * w, cy + dy * w, r * w, 0, TAU);
      c.fill();
    };
    for (const [a, e, r] of [[-0.3, 0.24, 0.3], [0.3, 0.26, 0.29], [0, 0.36, 0.3], [0, -0.1, 0.46], [-0.26, -0.3, 0.3], [0.26, -0.26, 0.3], [0, -0.46, 0.27]]) leaf(a, e, r, '#3d6b46');
    for (const [a, e, r] of [[-0.22, 0.16, 0.2], [0.12, 0.2, 0.2], [-0.2, -0.24, 0.23], [0.1, -0.1, 0.22], [-0.05, -0.46, 0.17]]) leaf(a, e, r, '#5c8a52');
    for (const [a, e, r] of [[-0.3, 0.06, 0.09], [-0.28, -0.34, 0.1], [0, -0.52, 0.08], [0.03, 0.12, 0.08]]) leaf(a, e, r, '#86a95f');
    return;
  }
  if (b.kind === 'trunk') return rect(F('#7a5138'), x, y - h, w, h);
  if (b.kind === 'pole') {
    rect(F('#8d8a86'), x, y - h, w, h);
    rect(F('#6d6a69'), x + w * 0.66, y - h, w * 0.34, h);
    rect(F('#5c5a62'), x - w * 2.4, y - h * 0.93, w * 5.8, w * 0.5);
    rect(F('#5c5a62'), x - w * 1.8, y - h * 0.84, w * 4.6, w * 0.5);
    rect(F('#a7a6a4'), x + w, y - h * 0.8, w * 1.7, w * 3);
    rect(F('#f2c22e'), x, y - S * 0.9, w, S * 0.5);
    return;
  }
  if (b.kind === 'pipes') {
    const r = w / 6;
    for (const [a, e] of [[1, 0], [3, 0], [5, 0], [2, 1], [4, 1]]) {
      const [px, py] = [x + a * r, y - h * 0.29 - e * h * 0.44];
      // 土管の1本ずつの胴。奥へのびて、上に日が当たる
      c.fillStyle = T('#a59f94');
      c.beginPath();
      c.ellipse(px, py - d, r * 0.97, h * 0.29, 0, Math.PI, 0);
      c.lineTo(px + r * 0.97, py);
      c.lineTo(px - r * 0.97, py);
      c.fill();
      c.fillStyle = T('#d5d0c5');
      c.beginPath();
      c.ellipse(px, py - d, r * 0.5, h * 0.27, 0, Math.PI, 0);
      c.lineTo(px + r * 0.5, py);
      c.lineTo(px - r * 0.5, py);
      c.fill();
      c.fillStyle = F('#d9d3c6');
      c.beginPath();
      c.ellipse(px, py, r * 0.97, h * 0.29, 0, 0, TAU);
      c.fill();
      c.fillStyle = times('#4a4150', L.air ?? NIGHT);
      c.beginPath();
      c.ellipse(px, py, r * 0.68, h * 0.2, 0, 0, TAU);
      c.fill();
    }
    return;
  }
  if (b.kind === 'logs') {
    const n = Math.max(4, Math.round(b.w / 0.62));
    rect(T('#a97745'), x, y - h - d, w, d + 2);
    c.fillStyle = T('#8d5f36');
    for (let i = 1; i < n; i++) c.fillRect(x + (w / n) * i - 1, y - h - d, 2, d);
    rect(F('#6a452b'), x, y - h, w, h);
    const r = w / n / 2;
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) {
      const px = x + r + i * 2 * r;
      const py = y - (j + 0.5) * (h / 3);
      c.fillStyle = F(['#e0b179', '#d6a468', '#e8bd88'][(i * 2 + j) % 3], 1);
      c.beginPath();
      c.ellipse(px, py, r * 0.93, h / 6.3, 0, 0, TAU);
      c.fill();
      c.strokeStyle = F('#a97745');
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(px + 1, py, r * 0.45, h / 13, 0, 0, TAU);
      c.stroke();
    }
    return;
  }
  if (b.kind === 'shed') {
    rect(T('#4f6f86'), x - 4, y - h - d, w + 8, d + 4);
    for (let i = 0; i < 8; i++) rect(T('#5f8199'), x - 4 + (i * (w + 8)) / 8, y - h - d, (w + 8) / 16, d + 4);
    rect(F('#b98a5c'), x, y - h + 4, w, h - 4);
    for (let i = 1; i < 6; i++) rect(F('#a27548'), x + (w / 6) * i, y - h + 4, 1.6, h - 4);
    rect(F('#7e5536'), x + w * 0.56, y - h * 0.76, w * 0.32, h * 0.76);
    rect(F('#e9ddc0'), x + w * 0.12, y - h * 0.7, w * 0.28, h * 0.3);
    return;
  }
  if (b.kind === 'slide') {
    // 象のすべり台
    rect(T('#6fa7bd'), x, y - h - d, w, d);
    rect(T('#8cc0d3'), x + w * 0.2, y - h - d, w * 0.6, d);
    rect(F('#5f98b0'), x, y - h, w, h);
    c.fillStyle = F('#4c8199');
    c.beginPath();
    c.arc(x + w / 2, y, w * 0.24, Math.PI, 0);
    c.fill();
    c.fillStyle = INK;
    for (const e of [0.24, 0.76]) {
      c.beginPath();
      c.arc(x + w * e, y - h * 0.68, w * 0.05, 0, TAU);
      c.fill();
    }
    c.fillStyle = F('#7db4ca', 1);
    for (const e of [-0.1, 1.1]) {
      c.beginPath();
      c.ellipse(x + w * e, y - h * 0.72, w * 0.2, h * 0.24, 0, 0, TAU);
      c.fill();
    }
    return;
  }
  if (b.kind === 'bench') {
    for (const e of [0.08, 0.86]) rect(F('#5d5a60'), x + w * e, y - h, w * 0.06, h);
    for (let i = 0; i < 3; i++) rect(T(['#d3473a', '#c23f34', '#d3473a'][i]), x, y - h - d + (i * d) / 3, w, d / 3 - 1.5);
    return rect(F('#a83229'), x, y - h, w, 4);
  }
  // 木箱
  rect(T('#e3bf83'), x, y - h - d, w, d);
  rect(F('#c99a5a'), x, y - h, w, h);
  rect(F('#a97b42'), x, y - h, w, 3);
  rect(F('#a97b42'), x, y - 4, w, 4);
  rect(F('#a97b42'), x, y - h, 3.5, h);
  rect(F('#a97b42'), x + w - 3.5, y - h, 3.5, h);
}
/** 壁に当たった影は、壁をのぼる。 */
function climb(c, v, g, p, L) {
  for (const s of shadowsOf(g, p)) {
    const b = s.wall;
    if (!b || p.y > b.y || !lit(g, s.i, p.x + s.dx * (s.len - 0.1), p.y + s.dy * (s.len - 0.1))) continue;
    const X = p.x + s.dx * s.len;
    if (Math.abs(p.y + s.dy * s.len - b.y) > 0.02) continue;
    const z = p.tall * (1 - s.len / s.full);
    const [x, y] = at(v, X, b.y);
    const [x0] = at(v, b.x, b.y);
    const h = Math.min(z, b.z1) * v.s * TALL;
    const w = p.tall * 0.19 * v.s;
    c.save();
    c.beginPath();
    c.rect(x0, y - b.z1 * v.s * TALL, b.w * v.s, b.z1 * v.s * TALL);
    c.clip();
    c.globalAlpha = 0.62;
    c.fillStyle = css((g.day.night ? NIGHT : L.air).map((q) => q * 0.62));
    c.beginPath();
    c.roundRect(x - w, y - h, w * 2, h + 2, [w, w, 0, 0]);
    c.fill();
    c.restore();
  }
}

let layer = null;
let lamp = null;
let rim = null;
/** 1こま。opts: { t, mark（ふちの色）, rim（ふちをつける影の人。ふつうは自分）, px } */
export function paint(c, g, v, ground, { t = 0, mark = '#ffe100', rim: whose = 0, px = 1 } = {}) {
  const w = v.W * px;
  const h = v.H * px;
  if (!layer || layer.width !== Math.round(w) || layer.height !== Math.round(h)) {
    layer = sheet(w, h);
    lamp = sheet(w / 2, h / 2);
    rim = sheet(w, h);
  }
  const L = g.day.night ? { air: NIGHT } : daylight(g.lights[0].alt);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(ground, 0, 0);
  const l = layer.getContext('2d');
  l.setTransform(px, 0, 0, px, 0, 0);
  l.globalCompositeOperation = 'source-over';
  const shapes = g.all.map((p) => shadowsOf(g, p).map((s) => ({ s, path: silhouette(v, p, s, p === g.oni) })));
  if (!g.day.night) {
    l.fillStyle = css(g.day.panes ? L.sun.map((q) => q * 0.8) : L.sun);
    l.fillRect(0, 0, v.W, v.H);
    l.fillStyle = css(L.air);
    l.save();
    if (g.day.panes) {
      // 地面の影が、団地の壁の上まで ぬられないように
      const [, base] = at(v, 0, g.day.h + GAP);
      l.beginPath();
      l.rect(0, base, v.W, v.H);
      l.clip();
    }
    for (const s of g.shade[0]) l.fill(poly(v, s));
    for (const m of shapes) l.fill(m[0].path);
    l.restore();
    // 窓から はねかえった光は、その上に たす
    g.lights.slice(1).forEach((q, n) => {
      const m = lamp.getContext('2d');
      m.setTransform(px / 2, 0, 0, px / 2, 0, 0);
      m.globalCompositeOperation = 'source-over';
      m.clearRect(0, 0, v.W, v.H);
      m.fillStyle = css(L.sun.map((k) => k * 0.6));
      for (const s of q.panes) m.fill(poly(v, s));
      m.globalCompositeOperation = 'destination-out';
      for (const s of g.shade[n + 1]) m.fill(poly(v, s));
      for (const s of shapes) m.fill(s[n + 1].path);
      l.globalCompositeOperation = 'lighter';
      l.drawImage(lamp, 0, 0, v.W, v.H);
    });
  } else {
    l.fillStyle = css(NIGHT);
    l.fillRect(0, 0, v.W, v.H);
    const m = lamp.getContext('2d');
    l.globalCompositeOperation = 'lighter';
    g.lights.forEach((q, i) => {
      m.setTransform(px / 2, 0, 0, px / 2, 0, 0);
      m.globalCompositeOperation = 'source-over';
      m.clearRect(0, 0, v.W, v.H);
      const [x, y] = at(v, q.x, q.y);
      m.save();
      m.translate(x, y);
      m.scale(1, FLAT);
      const R = (q.glow ?? GLOW) * v.s;
      const f = m.createRadialGradient(0, 0, 0, 0, 0, R);
      const [a, b, d] = BULB;
      for (const [k, o] of g.day.lamps.length > 1 || q.glow ? [[0, 0.8], [0.35, 0.52], [0.7, 0.28], [0.96, 0.13], [1, 0]] : [[0, 1], [0.35, 0.74], [0.7, 0.42], [0.96, 0.2], [1, 0]]) f.addColorStop(k, `rgba(${a},${b},${d},${o})`);
      m.fillStyle = f;
      m.beginPath();
      m.arc(0, 0, R, 0, TAU);
      m.fill();
      m.restore();
      m.globalCompositeOperation = 'destination-out';
      m.fillStyle = '#000';
      for (const s of g.shade[i]) m.fill(poly(v, s));
      for (const s of shapes) m.fill(s[i].path);
      l.drawImage(lamp, 0, 0, v.W, v.H);
    });
  }
  c.globalCompositeOperation = 'multiply';
  c.drawImage(layer, 0, 0);
  c.globalCompositeOperation = 'source-over';
  // 自分の影だけ、ふちが黄色い
  const me = g.all[0];
  if (mark && g.all[whose] !== g.oni) {
    const r = rim.getContext('2d');
    r.setTransform(px, 0, 0, px, 0, 0);
    shapes[whose].forEach(({ path }, i) => {
      r.globalCompositeOperation = 'source-over';
      r.clearRect(0, 0, v.W, v.H);
      r.strokeStyle = mark;
      r.lineWidth = 5;
      r.lineJoin = 'round';
      r.stroke(path);
      r.globalCompositeOperation = 'destination-out';
      r.fill(path);
      for (const s of g.shade[i]) r.fill(poly(v, s));
      if (g.day.night) {
        const [x, y] = at(v, g.lights[i].x, g.lights[i].y);
        r.beginPath();
        r.rect(0, 0, v.W, v.H);
        const R = (g.lights[i].glow ?? GLOW) * v.s;
        r.ellipse(x, y, R, R * FLAT, 0, 0, TAU, true);
        r.fill();
      } else if (g.lights[i].panes) {
        const all = new Path2D();
        for (const s of g.lights[i].panes) all.addPath(poly(v, s));
        r.globalCompositeOperation = 'destination-in';
        r.fill(all);
      }
      c.drawImage(rim, 0, 0);
    });
  }
  c.setTransform(px, 0, 0, px, 0, 0);
  if (g.day.panes) {
    // 光っている窓
    c.fillStyle = css(mix(L.sun, [255, 250, 225], 0.55));
    for (let f = 0; f < 3; f++) for (let n = 0; n < 4; n++) if ((n + f * 2) % 4 !== 3) {
      const [x, y] = at(v, (0.04 + n * 0.25) * g.day.w, g.day.h + GAP, 2.6 + f * 3);
      c.fillRect(x, y, 0.17 * g.day.w * v.s, 1.5 * v.s * TALL);
    }
  }
  if (g.day.rail) {
    const q = trainAt(g.day, g.t);
    if (q) train(c, v, g.day, q);
    signs(c, v, g.day, bellAt(g.day, g.t), t);
  }
  const all = [
    ...g.day.things.map((b) => ({ y: b.kind === 'crown' ? b.y + b.d / 2 - 0.21 : b.y, go: () => thing(c, v, g, b, L) })),
    ...g.all.map((p) => ({ y: p.y, go: () => stand(c, v, g, p, L, t) })),
    ...(g.day.lamps ?? []).map(([x, y]) => ({ y, go: () => post(c, v, x, y) })),
  ].sort((a, b) => b.y - a.y);
  for (const q of all) q.go();
  // 物のうしろに入ると見えなくなるので、人だけ、すけて見える
  for (const p of g.all) {
    if (!g.day.things.some((b) => b.y < p.y && b.kind !== 'pole' && p.x > b.x - 0.4 && p.x < b.x + b.w + 0.4 && (p.y - b.y - b.d) * FLAT < b.z1 * TALL)) continue;
    c.globalAlpha = p === me ? 0.6 : 0.5;
    stand(c, v, g, p, L, t);
    c.globalAlpha = 1;
  }
}
export const headOf = (v, p) => at(v, p.x, p.y).map((q, i) => (i ? q - p.tall * v.s * 1.3 : q));
function stand(c, v, g, p, L, t) {
  climb(c, v, g, p, L);
  const [x, y] = at(v, p.x, p.y);
  // カメになったあなたは、見失わないように、体だけ大きめに
  const k = p.tall * v.s * 1.24 * (p.id === 'you' && p.look ? 1.6 : 1);
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  person(c, p, p === g.oni, lightAt(g, p.x, p.y, L).map((q) => q * 0.7 + 76), t);
  c.restore();
}
function post(c, v, x, y) {
  const [a, b] = at(v, x, y);
  const h = LAMP * v.s * TALL;
  const q = v.s;
  c.fillStyle = '#4a4f68';
  c.fillRect(a - q * 0.08, b - h, q * 0.16, h);
  c.fillRect(a - q * 0.18, b - q * 0.16, q * 0.36, q * 0.2);
  c.fillStyle = '#6a7090';
  c.beginPath();
  c.ellipse(a, b - h, q * 0.52, q * 0.2, 0, Math.PI, 0);
  c.fill();
  c.fillStyle = '#fff3c4';
  c.beginPath();
  c.ellipse(a, b - h, q * 0.38, q * 0.2, 0, 0, Math.PI);
  c.fill();
}
