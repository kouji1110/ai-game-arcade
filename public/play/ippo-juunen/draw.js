/* 金の雲のあいだから見おろす、むかしの絵図。家も橋も道も、その年の姿で描く */
import { BUILD, FOREST, GOAL, GRASS, ROCK, WATER, isBridge, isHouse } from './logic.js';

const INK = '#2b2118';
const GOLD = '#e0b04a';
const GOLD_LOW = '#c8922f';
const TAU = Math.PI * 2;
/** その年の町の姿。0 わらの家 … 8 これから先 */
export const eraOf = (y) => [1000, 1300, 1640, 1870, 1930, 1965, 1998, 2100].filter((e) => y >= e).length;

export function layout(p, W, H) {
  const wide = W > H;
  const cols = wide ? p.q.h : p.q.w;
  const rows = wide ? p.q.w : p.q.h;
  const c = Math.min((W - 20) / (cols + 0.35), (H - 14) / (rows * 0.86 + 0.75), 170);
  const r = Math.min(c * 1.04, (H - 14 - c * 0.75) / rows);
  const ox = (W - cols * c) / 2;
  const oy = (H - rows * r) / 2 + c * 0.16;
  const cell = (i) => {
    const x = i % p.q.w;
    const y = (i - x) / p.q.w;
    return wide ? { col: p.q.h - 1 - y, row: x } : { col: x, row: y };
  };
  const at = (i) => {
    const { col, row } = cell(i);
    return { x: ox + (col + 0.5) * c, y: oy + (row + 0.5) * r };
  };
  const pick = (x, y) => {
    const col = Math.floor((x - ox) / c);
    const row = Math.floor((y - oy) / r);
    if (col < 0 || row < 0 || col >= cols || row >= rows) return -1;
    return wide ? (p.q.h - 1 - col) * p.q.w + row : row * p.q.w + col;
  };
  return { W, H, c, r, ox, oy, cols, rows, wide, at, cell, pick };
}
const rand = (i, k = 0) => {
  const v = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453;
  return v - Math.floor(v);
};

function shape(g, pts, fill, line = INK, w = 1) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (fill) (g.fillStyle = fill), g.fill();
  if (line) (g.strokeStyle = line), (g.lineWidth = w), (g.lineJoin = 'round'), g.stroke();
}
const line = (g, x1, y1, x2, y2) => (g.beginPath(), g.moveTo(x1, y1), g.lineTo(x2, y2), g.stroke());
function round(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/* ---- 地面・川・道 ---- */
const LAND = '#dfe0a6';
function river(g, p, geo) {
  const { c, at, cell, cols } = geo;
  const wet = p.ground.flatMap((k, i) => (k === WATER ? [i] : []));
  if (!wet.length) return;
  const path = new Path2D();
  const blocks = new Path2D();
  for (const i of wet) {
    const a = at(i);
    path.moveTo(a.x, a.y);
    path.lineTo(a.x + 0.1, a.y);
    for (const j of p.near[i]) if (j > i && p.ground[j] === WATER) path.moveTo(a.x, a.y), path.lineTo(at(j).x, at(j).y);
    const { col, row } = cell(i);
    const out = geo.wide ? (row === 0 ? [0, -1] : row === geo.rows - 1 ? [0, 1] : null) : col === 0 ? [-1, 0] : col === cols - 1 ? [1, 0] : null;
    if (out) path.moveTo(a.x, a.y), path.lineTo(a.x + out[0] * c * 2, a.y + out[1] * c * 2);
    const right = p.near[i].find((j) => j === i + 1 && p.ground[j] === WATER);
    const w = p.q.w;
    if (right && p.ground[i + w] === WATER && p.ground[i + w + 1] === WATER) {
      const b = at(i + w + 1);
      blocks.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    }
  }
  g.lineCap = g.lineJoin = 'round';
  for (const [col, w] of [['#b9a568', 0.86], ['#f4ead0', 0.82], ['#27589b', 0.74]]) {
    g.strokeStyle = g.fillStyle = col;
    g.lineWidth = c * w;
    g.stroke(path);
    g.fill(blocks);
  }
  // 波: 水の色を3段に
  g.save();
  g.lineCap = 'round';
  for (const i of wet) {
    const a = at(i);
    for (let k = 0; k < 4; k++) {
      const x = a.x + (rand(i, k) - 0.5) * c * 0.5;
      const y = a.y + (k - 1.5) * c * 0.155;
      const l = c * (0.12 + rand(i, k + 9) * 0.1);
      g.strokeStyle = k % 2 ? '#7fb0dd' : '#e8f1f6';
      g.lineWidth = Math.max(1, c * 0.018);
      g.beginPath();
      g.moveTo(x - l, y);
      g.quadraticCurveTo(x - l / 2, y - c * 0.05, x, y);
      g.quadraticCurveTo(x + l / 2, y + c * 0.05, x + l, y);
      g.stroke();
    }
  }
  g.restore();
}
/** edges: 歩いた区間 [a, b, …]。年によって、土、石、舗装 */
function roads(g, geo, s, edges, era) {
  const { c, at } = geo;
  const [edge, body, w] = [
    ['#b48a4c', '#f0d9a2', 0.3], ['#b48a4c', '#f0d9a2', 0.32], ['#a87f45', '#efd6a0', 0.36], ['#9c8152', '#ecdcb4', 0.4],
    ['#8d8571', '#d8d0bd', 0.42], ['#7c7768', '#c9c2b0', 0.44], ['#5d6066', '#80858d', 0.46], ['#44474e', '#5d626b', 0.48], ['#8fb7ae', '#eef6f1', 0.44],
  ][era];
  g.lineCap = g.lineJoin = 'round';
  const path = new Path2D();
  s.road.forEach((v, i) => v && (path.moveTo(at(i).x, at(i).y), path.lineTo(at(i).x + 0.1, at(i).y)));
  // 川の上は橋なので、道は岸まで
  const dry = edges.map(([a, b]) => [a, b].sort((i, j) => s.road[j] - s.road[i])).filter(([a]) => s.road[a]);
  const legs = dry.map(([a, b]) => {
    const [A, B] = [at(a), at(b)];
    return s.road[b] ? [A, B] : [A, { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }];
  });
  for (const [a, b] of legs) path.moveTo(a.x, a.y), path.lineTo(b.x, b.y);
  g.strokeStyle = edge;
  g.lineWidth = c * w + Math.max(2, c * 0.045);
  g.stroke(path);
  g.strokeStyle = body;
  g.lineWidth = c * w;
  g.stroke(path);
  if (era === 6 || era === 7) {
    g.strokeStyle = '#fff';
    g.lineWidth = Math.max(1.4, c * 0.022);
    g.setLineDash([c * 0.12, c * 0.1]);
    for (const [a, b] of legs) line(g, a.x, a.y, b.x, b.y);
    g.setLineDash([]);
  }
}

/* ---- 家 ---- */
/** ななめ上から見た箱と切妻の屋根。x, y は足もと、u は1マスの幅 */
function hut(g, x, y, u, o) {
  const { w = 0.56, h = 0.26, r = 0.2, d = 0.22, wall, side, roof, over = 0.05, lines = 0, thick = 0 } = o;
  const X = (v) => x + v * u;
  const Y = (v) => y + v * u;
  const L = -w / 2 - d / 4;
  const R = L + w;
  const dx = d;
  const dy = -d * 0.72;
  const lw = Math.max(1, u * 0.016);
  shape(g, [[X(R), Y(0)], [X(R + dx), Y(dy)], [X(R + dx), Y(dy - h)], [X(R + dx / 2), Y(dy / 2 - h - r)], [X(R), Y(-h)]], side, INK, lw);
  shape(g, [[X(L), Y(0)], [X(R), Y(0)], [X(R), Y(-h)], [X(L), Y(-h)]], wall, INK, lw);
  o.front?.(X, Y, L, R, h, lw);
  const a = [X(L - over), Y(-h + 0.05)];
  const b = [X(R + over), Y(-h + 0.05)];
  const c = [X(R + dx / 2 + over), Y(dy / 2 - h - r)];
  const e = [X(L + dx / 2 - over), Y(dy / 2 - h - r)];
  if (thick) shape(g, [a, b, [b[0], b[1] + thick * u], [a[0], a[1] + thick * u]], o.edge ?? roof, INK, lw);
  shape(g, [a, b, c, e], roof, INK, lw);
  shape(g, [b, [X(R + dx + over), Y(dy - h + 0.05)], c], null, INK, lw * 1.6);
  if (lines) {
    g.strokeStyle = o.stripe ?? 'rgba(43,33,24,.4)';
    g.lineWidth = lw * 0.9;
    for (let i = 1; i < lines; i++) {
      const k = i / lines;
      line(g, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, e[0] + (c[0] - e[0]) * k, e[1] + (c[1] - e[1]) * k);
    }
  }
  if (o.ridge) {
    g.strokeStyle = o.ridge;
    g.lineWidth = Math.max(2, u * 0.05);
    g.lineCap = 'round';
    line(g, e[0], e[1], c[0], c[1]);
  }
  return { a, b, c, e };
}
function tower(g, x, y, u, o) {
  const { w = 0.5, h = 0.8, d = 0.2, wall, side, top } = o;
  const lw = Math.max(1, u * 0.015);
  const L = x - (w / 2 + d / 4) * u;
  const R = L + w * u;
  const dx = d * u;
  const dy = -d * 0.7 * u;
  const T = y - h * u;
  shape(g, [[R, y], [R + dx, y + dy], [R + dx, T + dy], [R, T]], side, INK, lw);
  shape(g, [[L, y], [R, y], [R, T], [L, T]], wall, INK, lw);
  shape(g, [[L, T], [R, T], [R + dx, T + dy], [L + dx, T + dy]], top, INK, lw);
  return { L, R, T, dx, dy, lw };
}
function house(g, x, y, u, era, i) {
  const v = rand(i, 1);
  const flip = v < 0.35;
  g.save();
  if (flip) g.translate(2 * x, 0), g.scale(-1, 1);
  const win = (col, cols, h0, h1) => (X, Y, L, R) => {
    g.fillStyle = col;
    const w = (R - L) / (cols * 2 + 1);
    for (let k = 0; k < cols; k++) g.fillRect(X(L + w * (k * 2 + 1)), Y(-h1), w * u, (h1 - h0) * u);
  };
  if (era === 0) hut(g, x, y, u, { h: 0.1, r: 0.4, w: 0.5, d: 0.3, wall: '#8a6436', side: '#7a5830', roof: '#c79b52', lines: 7, over: 0.08, thick: 0.04, edge: '#a77d3c', ridge: '#8a6436', front: win('#2b2118', 1, 0, 0.1) });
  else if (era === 1) {
    const q = hut(g, x, y, u, { h: 0.25, r: 0.13, w: 0.54, d: 0.28, wall: '#caa26a', side: '#b48a55', roof: '#a08766', lines: 6, over: 0.06, front: win('#4a3520', 2, 0.02, 0.18) });
    g.fillStyle = '#e4dccb';
    for (let k = 0; k < 5; k++) {
      const a = (k + 0.5) / 5;
      g.beginPath();
      g.ellipse(q.a[0] + (q.b[0] - q.a[0]) * a + u * 0.05, q.a[1] - u * 0.09, u * 0.025, u * 0.018, 0, 0, TAU);
      g.fill();
    }
  } else if (era === 2) hut(g, x, y, u, { h: 0.2, r: 0.36, w: 0.5, d: 0.28, wall: '#f1e6cc', side: '#dccba6', roof: '#b99355', lines: 9, over: 0.09, thick: 0.05, edge: '#8f6c38', ridge: '#6d4f28', front: win('#5b4022', 2, 0, 0.15) });
  else if (era === 3) hut(g, x, y, u, { h: 0.36, r: 0.17, w: 0.54, d: 0.26, wall: '#f6f0e2', side: '#e2d8c2', roof: '#4d5b6b', lines: 8, over: 0.06, thick: 0.02, stripe: 'rgba(230,235,240,.55)', ridge: '#303b47',
    front: (X, Y, L, R) => {
      g.fillStyle = '#6b4526';
      g.fillRect(X(L), Y(-0.17), (R - L) * u, 0.17 * u);
      g.fillStyle = v < 0.65 ? '#c8402c' : '#27589b';
      for (let k = 0; k < 3; k++) g.fillRect(X(L + 0.1 + k * 0.12), Y(-0.17), 0.105 * u, 0.09 * u);
    } });
  else if (era === 4) hut(g, x, y, u, { h: 0.44, r: 0.15, w: 0.52, d: 0.26, wall: '#b4553a', side: '#93432d', roof: '#5f9184', lines: 6, over: 0.04, ridge: '#3f6b60',
    front: (X, Y, L, R) => {
      g.fillStyle = '#f3e6c6';
      for (const h of [-0.36, -0.17]) for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.roundRect(X(L + 0.065 + k * 0.145), Y(h), 0.085 * u, 0.12 * u, [0.04 * u, 0.04 * u, 0, 0]);
        g.fill();
      }
      g.fillRect(X(L), Y(-0.2), (R - L) * u, 0.02 * u);
    } });
  else if (era === 5) {
    const q = hut(g, x, y, u, { h: 0.32, r: 0.18, w: 0.52, d: 0.26, wall: '#eadcb8', side: '#cdbb90', roof: v < 0.6 ? '#3f6f9e' : '#b8563c', lines: 7, over: 0.06, ridge: '#2b2118', front: win('#8fb2b4', 2, 0.08, 0.22) });
    g.strokeStyle = INK;
    g.lineWidth = Math.max(1, u * 0.016);
    line(g, q.e[0] + u * 0.12, q.e[1], q.e[0] + u * 0.12, q.e[1] - u * 0.2);
    for (const k of [0.2, 0.15, 0.1]) line(g, q.e[0] + u * 0.04, q.e[1] - u * k, q.e[0] + u * 0.2, q.e[1] - u * k);
  } else if (era === 6 || era === 7) {
    const h = era === 6 ? 0.62 + v * 0.16 : 0.78 + v * 0.3;
    const [wall, side, top, glass] = era === 6 ? ['#efe6d2', '#cbbfa5', '#ddd2ba', '#6f97a8'] : [['#f3f1ea', '#d6d2c6', '#e6e2d6', '#4b83ad'], ['#9fc3d6', '#76a0b8', '#c8dfe9', '#f6fbfd']][v < 0.55 ? 0 : 1];
    const t = tower(g, x, y, u, { w: 0.5, h, d: 0.22, wall, side, top });
    const rows = Math.round(h / 0.16);
    const step = ((h - 0.2) * u) / rows;
    g.fillStyle = glass;
    for (let k = 0; k < rows; k++) for (let j = 0; j < 4; j++) g.fillRect(t.L + u * (0.045 + j * 0.112), t.T + u * 0.05 + k * step, u * 0.075, step * 0.58);
    if (era === 7) {
      g.fillStyle = v < 0.4 ? '#c8402c' : '#2f7d5b';
      g.fillRect(t.L, y - u * 0.17, u * 0.5, u * 0.055);
    }
    g.fillStyle = '#4b3b2a';
    g.fillRect(t.L + u * 0.2, y - u * 0.11, u * 0.1, u * 0.11);
  } else {
    const lw = Math.max(1, u * 0.016);
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.fillStyle = '#f7f6ef';
    g.beginPath();
    g.moveTo(x - u * 0.36, y);
    g.bezierCurveTo(x - u * 0.4, y - u * 0.66, x + u * 0.4, y - u * 0.66, x + u * 0.36, y);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#7fc0b4';
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.arc(x + u * (-0.18 + k * 0.18), y - u * (k === 1 ? 0.27 : 0.2), u * 0.055, 0, TAU);
      g.fill();
      g.stroke();
    }
    // 屋根の上の庭
    g.fillStyle = '#5c9a63';
    g.beginPath();
    g.ellipse(x, y - u * 0.47, u * 0.2, u * 0.05, 0, 0, TAU);
    g.fill();
    g.stroke();
  }
  g.restore();
}
/** 30年前: 杭となわ、10年前: 骨組み */
function works(g, x, y, u, n, era) {
  const wood = era >= 6 ? '#b8543a' : '#a9763c';
  g.strokeStyle = wood;
  g.lineCap = 'round';
  const L = x - u * 0.32;
  const R = x + u * 0.2;
  const dx = u * 0.16;
  const dy = -u * 0.14;
  if (n === 1) {
    g.lineWidth = Math.max(2, u * 0.045);
    const P = [[L, y], [R, y], [R + dx, y + dy * 1.5], [L + dx, y + dy * 1.5]];
    for (const [a, b] of P) line(g, a, b, a, b - u * 0.13);
    g.strokeStyle = '#fffaf0';
    g.lineWidth = Math.max(1.2, u * 0.022);
    g.beginPath();
    P.forEach(([a, b], k) => (k ? g.lineTo(a, b - u * 0.1) : g.moveTo(a, b - u * 0.1)));
    g.closePath();
    g.stroke();
    return;
  }
  const h = (era >= 6 ? 0.6 : 0.32) * u;
  g.lineWidth = Math.max(2.2, u * 0.05);
  for (const [ox, oy] of [[dx, dy], [0, 0]]) {
    for (const a of [L, (L + R) / 2, R]) line(g, a + ox, y + oy, a + ox, y + oy - h);
    line(g, L + ox, y + oy - h, R + ox, y + oy - h);
    if (era >= 6) line(g, L + ox, y + oy - h / 2, R + ox, y + oy - h / 2);
  }
  if (era < 6) {
    const m = u * 0.2;
    for (const a of [L, R]) {
      line(g, a, y - h, a + dx / 2, y + dy / 2 - h - m);
      line(g, a + dx, y + dy - h, a + dx / 2, y + dy / 2 - h - m);
    }
    line(g, L + dx / 2, y + dy / 2 - h - m, R + dx / 2, y + dy / 2 - h - m);
  }
}
/* ---- 橋 ---- */
function bridge(g, geo, i, dir, n, era) {
  const { c, r, at } = geo;
  const a = at(i);
  const [deck, rail] = [['#c79b5c', '#7d5a2e'], ['#c79b5c', '#7d5a2e'], ['#d8b27a', '#c8402c'], ['#e0c08c', '#c8402c'], ['#d3cbb8', '#8b8472'], ['#c9c2b0', '#4f7f73'], ['#80858d', '#e9e6dc'], ['#5d626b', '#e9b93e'], ['#eef6f1', '#7fc0b4']][era];
  g.save();
  g.translate(a.x, a.y);
  const along = dir ? r : c; // 0 横へ、1 たてへ
  const half = c * 0.2;
  const bend = dir ? 0 : -c * 0.1;
  const put = (t, s) => (dir ? [s, t] : [t, s + bend * (1 - (t / (along / 2)) ** 2)]);
  const run = n >= BUILD ? along * 0.52 : along * 0.5;
  // 橋げた
  g.strokeStyle = '#5b4022';
  g.lineWidth = Math.max(2.5, c * 0.06);
  g.lineCap = 'round';
  for (const t of [-0.24, 0.24]) for (const s of [-1, 1]) {
    const [x, y] = put(t * along, s * half * 0.9);
    line(g, x, y, x, y + c * 0.12);
  }
  if (n >= 2) {
    g.strokeStyle = rail;
    g.lineWidth = Math.max(2, c * 0.045);
    if (n < BUILD) for (const s of [-1, 1]) {
      g.beginPath();
      for (let k = -8; k <= 8; k++) g.lineTo(...put((k / 8) * run, s * half));
      g.stroke();
    }
  }
  if (n >= BUILD) {
    const pts = [];
    for (let k = -8; k <= 8; k++) pts.push(put((k / 8) * run, -half));
    for (let k = 8; k >= -8; k--) pts.push(put((k / 8) * run, half));
    shape(g, pts, deck, INK, Math.max(1, c * 0.016));
    g.strokeStyle = 'rgba(43,33,24,.28)';
    g.lineWidth = Math.max(1, c * 0.014);
    if (era < 6) for (let k = -7; k <= 7; k++) line(g, ...put((k / 8) * run, -half), ...put((k / 8) * run, half));
    g.strokeStyle = rail;
    g.lineWidth = Math.max(3, c * 0.055);
    for (const s of [-1, 1]) {
      g.beginPath();
      for (let k = -8; k <= 8; k++) {
        const [x, y] = put((k / 8) * run, s * half);
        g.lineTo(x, y - c * 0.07);
      }
      g.stroke();
      for (const k of [-1, -0.33, 0.33, 1]) {
        const [x, y] = put(k * run, s * half);
        line(g, x, y, x, y - c * 0.1);
      }
    }
  }
  g.restore();
}

/* ---- 木・岩・みやげ ---- */
function pine(g, x, y, u, dark = '#2f6b4a', light = '#5c9a63') {
  g.strokeStyle = '#6b4526';
  g.lineWidth = Math.max(2, u * 0.09);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x - u * 0.09, y - u * 0.25, x + u * 0.03, y - u * 0.5);
  g.stroke();
  for (const [dx, dy, w] of [[-0.17, -0.36, 0.25], [0.17, -0.48, 0.25], [-0.03, -0.68, 0.27]]) {
    for (const [col, k, up] of [[dark, 1, 0], [light, 0.72, 0.05]]) {
      g.fillStyle = col;
      g.beginPath();
      const X = x + dx * u;
      const Y = y + (dy - up) * u;
      const W = w * u * k;
      g.moveTo(X - W, Y);
      g.arc(X - W * 0.55, Y - W * 0.1, W * 0.45, Math.PI, 0);
      g.arc(X, Y - W * 0.3, W * 0.5, Math.PI, 0);
      g.arc(X + W * 0.55, Y - W * 0.1, W * 0.45, Math.PI, 0);
      g.closePath();
      g.fill();
    }
  }
}
function forest(g, x, y, u, i, falling) {
  const P = [[-0.26, -0.17], [0.22, -0.2], [-0.02, 0.02], [-0.3, 0.16], [0.28, 0.14]];
  P.forEach(([dx, dy], k) => {
    const s = 0.52 + rand(i, k) * 0.16;
    if (falling && k % 2 === 0) {
      g.fillStyle = '#d8a867';
      g.strokeStyle = '#6b4526';
      g.lineWidth = Math.max(1.4, u * 0.03);
      g.beginPath();
      g.ellipse(x + dx * u, y + dy * u, u * 0.075, u * 0.05, 0, 0, TAU);
      g.fill();
      g.stroke();
      return;
    }
    pine(g, x + dx * u, y + dy * u + u * 0.06, u * s);
  });
  if (!falling) return;
  // おの
  g.save();
  g.translate(x + u * 0.02, y - u * 0.04);
  g.rotate(-0.6);
  g.strokeStyle = '#6b4526';
  g.lineWidth = Math.max(2.5, u * 0.06);
  line(g, 0, u * 0.14, 0, -u * 0.26);
  shape(g, [[-u * 0.03, -u * 0.28], [u * 0.17, -u * 0.32], [u * 0.17, -u * 0.12], [-u * 0.03, -u * 0.18]], '#dfe5ea', INK, Math.max(1, u * 0.02));
  g.restore();
}
function rock(g, x, y, u, i) {
  const f = rand(i) < 0.5 ? -1 : 1;
  const P = (a) => a.map(([dx, dy]) => [x + dx * u * f, y + dy * u]);
  const lw = Math.max(1.2, u * 0.022);
  shape(g, P([[-0.42, 0.26], [-0.38, -0.05], [-0.2, -0.36], [0.02, -0.5], [0.16, -0.28], [0.36, -0.12], [0.43, 0.26]]), '#4f8f86', INK, lw);
  shape(g, P([[-0.2, -0.36], [0.02, -0.5], [0.16, -0.28], [0.02, -0.12], [-0.08, -0.16]]), '#8cc0a4', INK, lw * 0.7);
  shape(g, P([[0.16, -0.28], [0.36, -0.12], [0.43, 0.26], [0.12, 0.26], [0.02, -0.12]]), '#2f6b74', INK, lw * 0.7);
}
export function peach(g, x, y, u) {
  g.lineWidth = Math.max(1, u * 0.03);
  g.strokeStyle = INK;
  g.fillStyle = '#4f8f4d';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(x + s * u * 0.26, y + u * 0.06, u * 0.24, u * 0.09, s * 0.5, 0, TAU);
    g.fill();
    g.stroke();
  }
  g.fillStyle = '#f29a8e';
  g.beginPath();
  g.moveTo(x, y - u * 0.42);
  g.bezierCurveTo(x + u * 0.5, y - u * 0.4, x + u * 0.34, y + u * 0.2, x, y + u * 0.18);
  g.bezierCurveTo(x - u * 0.34, y + u * 0.2, x - u * 0.5, y - u * 0.4, x, y - u * 0.42);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(x, y - u * 0.4);
  g.quadraticCurveTo(x + u * 0.13, y - u * 0.1, x, y + u * 0.1);
  g.stroke();
}
function mat(g, x, y, u) {
  shape(g, [[x - u * 0.4, y + u * 0.3], [x + u * 0.36, y + u * 0.3], [x + u * 0.46, y - u * 0.2], [x - u * 0.3, y - u * 0.2]], '#c8402c', INK, Math.max(1.2, u * 0.02));
}

/* ---- カメ ---- */
/** o: walk 0–1（足のはこび）、flip 左を向く、shell 甲羅の色、gifts 背中の桃の数、happy */
export function tortoise(g, x, y, u, o = {}) {
  const { walk = 0, flip = false, shell = '#5f7f3c', rim = '#c9a24a', gifts = 0, happy = false, tag = '' } = o;
  const lw = Math.max(1.3, u * 0.026);
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.lineJoin = g.lineCap = 'round';
  const skin = '#d5b06a';
  g.fillStyle = 'rgba(43,33,24,.22)';
  g.beginPath();
  g.ellipse(0, u * 0.03, u * 0.5, u * 0.09, 0, 0, TAU);
  g.fill();
  const leg = (lx, ph) => {
    const k = Math.sin((walk + ph) * TAU);
    const lift = Math.max(0, k) * u * 0.09;
    g.fillStyle = skin;
    g.beginPath();
    g.roundRect(lx + Math.cos((walk + ph) * TAU) * (walk ? u * 0.05 : 0) - u * 0.08, -u * 0.2 - lift, u * 0.16, u * 0.22, u * 0.06);
    g.fill();
    g.stroke();
  };
  leg(-u * 0.2, 0.5);
  leg(u * 0.27, 0);
  // しっぽ
  shape(g, [[-u * 0.4, -u * 0.16], [-u * 0.55, -u * 0.06], [-u * 0.36, -u * 0.07]], skin, INK, lw);
  // 首と頭
  g.fillStyle = skin;
  g.beginPath();
  g.moveTo(u * 0.3, -u * 0.1);
  g.quadraticCurveTo(u * 0.52, -u * 0.12, u * 0.47, -u * 0.36);
  g.bezierCurveTo(u * 0.47, -u * 0.56, u * 0.76, -u * 0.56, u * 0.77, -u * 0.38);
  g.quadraticCurveTo(u * 0.78, -u * 0.28, u * 0.64, -u * 0.27);
  g.quadraticCurveTo(u * 0.62, -u * 0.02, u * 0.34, -u * 0.02);
  g.closePath();
  g.fill();
  g.stroke();
  // 目
  g.lineWidth = lw * 1.2;
  if (happy) {
    g.beginPath();
    g.arc(u * 0.62, -u * 0.4, u * 0.04, Math.PI, 0);
    g.stroke();
  } else {
    g.fillStyle = INK;
    g.beginPath();
    g.arc(u * 0.63, -u * 0.4, u * 0.032, 0, TAU);
    g.fill();
    line(g, u * 0.57, -u * 0.445, u * 0.69, -u * 0.44);
  }
  // 甲羅
  g.lineWidth = lw;
  g.fillStyle = shell;
  g.beginPath();
  g.moveTo(-u * 0.44, -u * 0.13);
  g.bezierCurveTo(-u * 0.42, -u * 0.68, u * 0.36, -u * 0.72, u * 0.42, -u * 0.13);
  g.closePath();
  g.fill();
  g.stroke();
  g.save();
  g.clip();
  g.strokeStyle = rim;
  g.lineWidth = lw * 1.15;
  for (const [cx, cy, s] of [[-0.02, -0.4, 0.15], [-0.28, -0.29, 0.13], [0.24, -0.29, 0.13]]) {
    for (const k of [1, 0.5]) {
      g.beginPath();
      for (let a = 0; a < 6; a++) g.lineTo((cx + Math.cos((a * TAU) / 6) * s * k) * u, (cy + Math.sin((a * TAU) / 6) * s * 0.85 * k) * u);
      g.closePath();
      g.stroke();
    }
  }
  g.restore();
  g.fillStyle = rim;
  g.beginPath();
  g.roundRect(-u * 0.47, -u * 0.17, u * 0.92, u * 0.075, u * 0.04);
  g.fill();
  g.stroke();
  leg(-u * 0.3, 0);
  leg(u * 0.16, 0.5);
  for (let k = 0; k < gifts; k++) peach(g, u * (-0.24 + k * 0.17), -u * (0.57 + k * 0.05), u * 0.27);
  g.restore();
  if (tag) {
    const s = Math.max(13, u * 0.2);
    g.font = `400 ${s}px Kaisei, serif`;
    const w = g.measureText(tag).width + s * 0.8;
    g.fillStyle = '#fffaf0';
    g.strokeStyle = INK;
    round(g, x - w / 2 - u * 0.04, y - u * 0.42, w, s * 1.45, 2);
    g.fill();
    g.stroke();
    g.fillStyle = INK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(tag, x - u * 0.04, y - u * 0.42 + s * 0.76);
  }
}

/* ---- 金の雲 ---- */
function cloud(g, x, y, w, h, dots = true) {
  g.fillStyle = GOLD;
  g.strokeStyle = GOLD_LOW;
  g.lineWidth = Math.max(1.4, h * 0.05);
  round(g, x, y, w, h, h / 2);
  g.fill();
  g.stroke();
  if (!dots) return;
  g.strokeStyle = 'rgba(255,240,190,.55)';
  g.lineWidth = Math.max(1, h * 0.035);
  round(g, x + h * 0.14, y + h * 0.14, w - h * 0.28, h * 0.72, h * 0.36);
  g.stroke();
}
/** まわりの雲。地図のふちを、不ぞろいな横長の雲でかくす */
export function clouds(g, geo, seed) {
  const { W, H, c, ox, oy, cols, rows, r } = geo;
  const x1 = ox + cols * c;
  const y1 = oy + rows * r;
  const h = c * 0.3;
  g.fillStyle = GOLD;
  g.fillRect(0, 0, W, Math.max(0, oy - c * 0.34));
  g.fillRect(0, y1 + c * 0.16, W, H);
  g.fillRect(0, 0, Math.max(0, ox - c * 0.1), H);
  g.fillRect(x1 + c * 0.1, 0, W, H);
  // 金箔の継ぎ目
  g.strokeStyle = 'rgba(160,105,25,.2)';
  g.lineWidth = 1;
  const leaf = c * 0.95;
  for (let x = ox % leaf; x < W; x += leaf) if (x < ox - c * 0.1 || x > x1 + c * 0.1) line(g, x, 0, x, H);
  for (let y = oy % leaf; y < H; y += leaf) {
    if (ox > c * 0.4) line(g, 0, y, ox - c * 0.1, y), line(g, x1 + c * 0.1, y, W, y);
  }
  // 左右は、長さも太さもまちまちの雲を、間をあけて
  for (const side of [0, 1]) {
    for (let k = 0, y = oy - c * 0.2; y < y1 - c * 0.1; k++) {
      const q = rand(seed + side * 31, k);
      const t = c * (0.22 + rand(seed + side * 17, k + 9) * 0.2);
      const l = c * (0.02 + q * 0.16);
      if (side) cloud(g, x1 + c * 0.1 - l, y, W - x1 + l + c, t, k % 2 === 0);
      else cloud(g, -c, y, ox - c * 0.1 + l + c, t, k % 2 === 0);
      y += t + c * (0.1 + rand(seed + side, k + 77) * 0.55);
    }
  }
  const n = Math.ceil(cols / 1.6);
  for (let k = 0; k < n; k++) {
    const w = (cols * c) / n;
    const x = ox + k * w - c * 0.2 + rand(seed, k + 40) * c * 0.3;
    cloud(g, x, oy - c * 0.56 + rand(seed, k + 50) * c * 0.05, w * (0.8 + rand(seed, k + 60) * 0.3), h);
    cloud(g, x + c * 0.2, y1 + c * (0.02 + rand(seed, k + 70) * 0.06), w * (0.8 + rand(seed, k + 80) * 0.3), h);
  }
}

/* ---- 会えた2ひき ---- */
/** まん中から、それぞれの座布団の中心まで（1マスの幅を 1 として） */
export const APART = 0.66;
const FRIEND = { shell: '#b8674a', rim: '#f0cf7a', flip: true };
/** 向かい合って、1ひきに1まい。まわりの家や岩にかくれないよう、いちばん手前に描く */
function together(g, c, v) {
  const { x, y } = v.meet;
  const feet = y + c * 0.2;
  const u = c * 0.86;
  for (const side of [-1, 1]) mat(g, x + side * APART * c - u * 0.03, feet - u * 0.06, u);
  tortoise(g, v.me.x, feet, c * 0.72, v.me);
  tortoise(g, x + APART * c, feet, c * 0.66, { ...FRIEND, ...v.friend });
}

/* ---- 1枚ぶん ---- */
/** v: { p, s, was, k（was から s への変わりぐあい 0–1）, year, edges, me: {x, y, …}, meet: 会えた場所, dots: 入れるマス, t } */
export function map(g, geo, v) {
  const { p, s, was, k = 1, year, edges } = v;
  const { c, r, at, W, H } = geo;
  const era = eraOf(year);
  g.fillStyle = LAND;
  g.fillRect(0, 0, W, H);
  // 草
  g.lineCap = 'round';
  p.ground.forEach((kind, i) => {
    if (kind === WATER || kind === ROCK) return;
    const a = at(i);
    g.fillStyle = (i + Math.floor(i / p.q.w)) % 2 ? 'rgba(120,150,80,.15)' : 'rgba(255,250,220,.16)';
    round(g, a.x - c * 0.47, a.y - r * 0.47, c * 0.94, r * 0.94, c * 0.12);
    g.fill();
    g.strokeStyle = '#8aa25c';
    g.lineWidth = Math.max(1.1, c * 0.02);
    for (let n = 0; n < 3; n++) {
      const x = a.x + (rand(i, n + 20) - 0.5) * c * 0.75;
      const y = a.y + (rand(i, n + 30) - 0.5) * r * 0.7;
      line(g, x, y, x - c * 0.03, y - c * 0.07);
      line(g, x + c * 0.02, y, x + c * 0.045, y - c * 0.08);
    }
  });
  river(g, p, geo);
  // 橋は、道の下
  const spans = [];
  p.ground.forEach((kind, i) => {
    if (kind !== WATER || !s.n[i]) return;
    const vert = (j) => (geo.cell(j).col === geo.cell(i).col ? 1 : 0);
    const used = edges.filter((e) => e.includes(i)).map(([a, b]) => vert(a === i ? b : a));
    const ways = used.length ? [...new Set(used)] : [vert(p.near[i].find((j) => s.road[j]) ?? p.near[i][0])];
    for (const d of ways) spans.push([i, d]);
  });
  const dry = { road: s.road.map((x, i) => x && p.ground[i] !== WATER) };
  roads(g, geo, dry, edges, era);
  for (const [i, d] of spans) bridge(g, geo, i, d, s.n[i], era);
  // 入れるマス
  if (v.dots) {
    for (const i of v.dots) {
      const a = at(i);
      const pulse = v.still ? 0.5 : 0.5 + Math.sin(v.t * 3.2) * 0.5;
      g.fillStyle = '#fffaf0';
      g.strokeStyle = '#c8402c';
      g.lineWidth = Math.max(2.5, c * 0.04);
      g.beginPath();
      g.arc(a.x, a.y + c * 0.03, c * (0.12 + pulse * 0.025), 0, TAU);
      g.fill();
      g.stroke();
    }
  }
  // 立っているものは、奥から
  const list = [];
  p.ground.forEach((_, i) => list.push({ y: at(i).y, i }));
  if (v.me && !v.meet) list.push({ y: v.me.y + 0.5, me: true });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) {
    if (o.me) {
      tortoise(g, v.me.x, v.me.y + c * 0.24, c * 0.72, v.me);
      continue;
    }
    const { i } = o;
    const a = at(i);
    const foot = a.y + c * 0.27;
    if (s.land[i] === ROCK) rock(g, a.x, a.y, c, i);
    else if (s.land[i] === FOREST) forest(g, a.x, a.y, c, i, p.near[i].some((j) => isHouse(s, j)));
    else if (s.land[i] === GOAL) {
      if (v.meet) continue;
      mat(g, a.x, a.y, c);
      tortoise(g, a.x, a.y + c * 0.2, c * 0.66, { ...FRIEND, ...v.friend });
    } else if (s.land[i] === GRASS && !s.road[i]) {
      const gift = p.gifts.indexOf(i);
      if (gift >= 0 && !s.got[gift] && !isHouse(s, i)) peach(g, a.x, a.y - c * 0.03, c * 0.62);
      if (isHouse(s, i)) {
        const pop = was && !isHouse(was, i) ? 1 - (1 - Math.min(1, k)) ** 3 : 1;
        g.save();
        g.translate(a.x, foot);
        g.scale(1 + (1 - pop) * 0.2, Math.max(0.02, pop + Math.sin(pop * Math.PI) * 0.12));
        house(g, 0, 0, c * 1.02, era, i);
        g.restore();
      } else if (s.n[i]) works(g, a.x, foot - c * 0.02, c, s.n[i], era);
    }
  }
  if (v.meet) together(g, c, v);
}
/** あと何歩で変わるか: 家と、森が切られるのは朱、橋は青。say: はじめの2つの土地では、数字だけでなく「あと2歩」と書く */
export function counts(g, p, geo, s, say) {
  const { c, at } = geo;
  const size = Math.max(13, c * 0.17);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 ${size}px Kaisei, serif`;
  p.ground.forEach((_, i) => {
    const cut = s.land[i] === FOREST && p.near[i].some((j) => isHouse(s, j));
    const soon = !s.road[i] && (s.land[i] === GRASS || s.land[i] === WATER) && s.n[i] > 0 && s.n[i] < BUILD;
    if (!cut && !soon) return;
    const a = at(i);
    const x = a.x + c * 0.33;
    const y = a.y - geo.r * 0.3;
    g.fillStyle = s.land[i] === WATER ? '#27589b' : cut ? '#2f6b4a' : '#c8402c';
    g.strokeStyle = '#fffaf0';
    g.lineWidth = 2;
    g.beginPath();
    const text = `${say ? 'あと' : ''}${cut ? 1 : BUILD - s.n[i]}${say ? '歩' : ''}`;
    const w = say ? g.measureText(text).width / 2 + size * 0.45 : size * 0.72;
    const mid = say ? a.x : x;
    g.roundRect(mid - w, y - size * 0.72, w * 2, size * 1.44, size * 0.72);
    g.fill();
    g.stroke();
    g.fillStyle = '#fffaf0';
    g.fillText(text, mid, y + size * 0.04);
  });
}
/** 10年ぶんの四季が、さっと通る */
export function seasons(g, geo, k) {
  const tint = ['255,170,190', '120,190,90', '230,130,40', '255,255,255'];
  const x = k * 4;
  const i = Math.min(3, Math.floor(x));
  const a = Math.sin((x - i) * Math.PI) * 0.4;
  g.fillStyle = `rgba(${tint[i]},${a})`;
  g.fillRect(0, 0, geo.W, geo.H);
}
/** 人の言葉 */
export function say(g, geo, text, x, y, o = {}) {
  const size = o.size ?? Math.max(14, Math.min(20, geo.c * 0.22));
  g.font = `700 ${size}px 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif`;
  const w = g.measureText(text).width + size * 1.3;
  const h = size * 1.9;
  const X = Math.max(6, Math.min(geo.W - w - 6, x - w / 2));
  const Y = Math.max(4, y - h - size * 0.5);
  g.fillStyle = '#fffaf0';
  g.strokeStyle = INK;
  g.lineWidth = 2;
  round(g, X, Y, w, h, size * 0.5);
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, X + w / 2, Y + h / 2 + 1);
}
export { isBridge };
