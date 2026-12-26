/* 絵。庭、うす、もち、手、きね、つく人。座標は、もちの まん中（G.cx, G.cy）と 半径 G.R から決める。 */
import { HIT, SMOOTH, beyond, flip } from './logic.js';

export const INK = '#1d2b33';
export const RED = '#d63a24';
const WOOD = ['#d9a05b', '#b97a3a', '#8b5526', '#f0c17f'];
/** 朝から夕方まで。空・遠くの屋根・地面・字の色 */
const HOURS = [
  ['#f7c9a4', '#dc9f83', '#ead9c4'], ['#a9d9e6', '#7fb6c8', '#dfeae3'], ['#93cfe4', '#6caec6', '#dbe9df'], ['#86c9e3', '#5fa6c2', '#e2eada'],
  ['#9bd0d6', '#74abb2', '#e0e6d3'], ['#c9d9b5', '#9cb288', '#ebe4c6'], ['#f3c97f', '#d79a5a', '#eed9b2'], ['#ee9f75', '#c56f56', '#e6bf9c'],
];
export const hourOf = (i) => HOURS[i % HOURS.length];

export function place(W, H, foot = 0) {
  const tall = H > W * 0.95;
  const R = tall ? Math.min(W * 0.375, (H - foot) * 0.185) : Math.min(W * 0.2, (H - foot) * 0.198);
  return { W, H, R, cx: W / 2, cy: H - foot - R * (tall ? 1.72 : 1.45), sq: 0.74 };
}
export const px = (G, x, y) => [G.cx + x * G.R, G.cy + y * G.R * G.sq];
export const un = (G, X, Y) => [(X - G.cx) / G.R, (Y - G.cy) / (G.R * G.sq)];

const oval = (c, x, y, a, b, r = 0) => (c.beginPath(), c.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), r, 0, 7));
function line(c, pts, w, col) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

/* ---- うごかないもの ---- */
export function yard(c, G, hour) {
  const [sky, far, land] = hourOf(hour);
  const { W, H, R, cy } = G;
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  const floor = cy - R * 0.95;
  // となりの屋根と、松
  c.fillStyle = far;
  const roof = (x, y, w, h) => {
    c.beginPath();
    c.moveTo(x - w * 0.62, y);
    c.quadraticCurveTo(x - w * 0.4, y - h * 0.3, x - w * 0.32, y - h);
    c.lineTo(x + w * 0.32, y - h);
    c.quadraticCurveTo(x + w * 0.4, y - h * 0.3, x + w * 0.62, y);
    c.fill();
    c.fillRect(x - w * 0.46, y - 1, w * 0.92, floor - y + 2);
  };
  c.globalAlpha = 0.55;
  roof(W * 0.5 + R * 2.5, floor - R * 1.05, R * 2.6, R * 0.8);
  roof(W * 0.5 - R * 3.4, floor - R * 0.9, R * 2.4, R * 0.7);
  c.globalAlpha = 0.9;
  roof(W * 0.5 - R * 1.75, floor - R * 0.62, R * 2.2, R * 0.72);
  c.fillRect(0, floor - R * 0.3, W, R * 0.32);
  c.globalAlpha = 1;
  c.fillStyle = land;
  c.fillRect(0, floor, W, H - floor);
  c.fillStyle = 'rgba(40,60,60,.13)';
  oval(c, G.cx + R * 0.35, cy + R * 1.35, R * 2.05, R * 0.5);
  c.fill();
}
export function mortar(c, G) {
  const { cx, cy, R, sq, H } = G;
  const a = R * 1.25;
  const b = a * sq;
  c.fillStyle = WOOD[1];
  c.beginPath();
  c.moveTo(cx - a, cy);
  c.bezierCurveTo(cx - a * 1.01, cy + R * 0.9, cx - a * 0.86, cy + R * 1.4, cx - a * 0.9, H + 20);
  c.lineTo(cx + a * 0.9, H + 20);
  c.bezierCurveTo(cx + a * 0.86, cy + R * 1.4, cx + a * 1.01, cy + R * 0.9, cx + a, cy);
  c.closePath();
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = 'rgba(90,48,16,.3)';
  c.beginPath();
  c.moveTo(cx + a * 0.45, cy);
  c.quadraticCurveTo(cx + a * 0.6, cy + R, cx + a * 0.42, H + 20);
  c.lineTo(cx + a * 2, H + 20);
  c.lineTo(cx + a * 2, cy);
  c.fill();
  for (let i = -5; i <= 5; i++) line(c, [[cx + i * a * 0.19 + 4, cy + b * 0.7], [cx + i * a * 0.175, H + 20]], 1.6, 'rgba(90,48,16,.28)');
  c.restore();
  c.fillStyle = WOOD[3];
  oval(c, cx, cy, a, b);
  c.fill();
  c.strokeStyle = 'rgba(150,92,40,.45)';
  c.lineWidth = 1.5;
  for (const k of [0.965, 0.925]) {
    oval(c, cx, cy, a * k, b * k);
    c.stroke();
  }
  c.fillStyle = WOOD[2];
  oval(c, cx, cy, R * 1.09, R * 1.09 * sq);
  c.fill();
  c.fillStyle = '#6f421c';
  oval(c, cx, cy + R * 0.05, R * 1.05, R * 1.02 * sq);
  c.fill();
}

/* ---- もち ---- */
const SIDE = '#c9b68c';
const BODY = '#fffaf0';
function lump(c, G, ps, dy, grow, col) {
  const { cx, cy, R, sq } = G;
  const r = R * 0.108 * grow;
  c.fillStyle = col;
  c.beginPath();
  for (const q of ps) {
    const x = cx + q.x * R;
    const y = cy + q.y * R * sq + dy;
    c.moveTo(x + r, y);
    c.ellipse(x, y, r, r * 0.86, 0, 0, 6.2832);
  }
  c.fill();
}
function grains(c, G, ps) {
  const { cx, cy, R, sq } = G;
  const l = R * 0.043;
  // つぶつぶの所は、すこし茶色く
  for (const [lo, col] of [[SMOOTH, 'rgba(226,207,160,.5)'], [0.45, 'rgba(206,180,122,.5)'], [0.75, 'rgba(186,156,96,.42)']]) {
    c.fillStyle = col;
    c.beginPath();
    for (const q of ps) {
      if (q.g < lo) continue;
      const x = cx + q.x * R;
      const y = cy + q.y * R * sq;
      c.moveTo(x + R * 0.062, y);
      c.ellipse(x, y, R * 0.062, R * 0.05, 0, 0, 6.2832);
    }
    c.fill();
  }
  c.lineWidth = Math.max(0.8, R * 0.0085);
  for (const q of ps) {
    if (q.g < SMOOTH) continue;
    const x = cx + q.x * R;
    const y = cy + q.y * R * sq;
    const k = 0.55 + 0.45 * q.g;
    c.beginPath();
    c.ellipse(x, y, l * k, l * 0.52 * k, q.a, 0, 6.2832);
    c.fillStyle = '#fffdf6';
    c.fill();
    c.strokeStyle = `rgba(140,104,48,${(0.25 + 0.55 * q.g).toFixed(2)})`;
    c.stroke();
  }
}
export function dough(c, G, g, f, dent = 0) {
  const rest = f ? g.p.filter((q) => !beyond(f, q)) : g.p;
  lump(c, G, rest, G.R * 0.055, 1.08, SIDE);
  lump(c, G, rest, 0, 1, BODY);
  grains(c, G, rest);
  if (dent > 0) {
    const [x, y] = px(G, ...g.spot);
    c.strokeStyle = `rgba(150,120,70,${(0.45 * dent).toFixed(2)})`;
    c.lineWidth = G.R * 0.03;
    oval(c, x, y, G.R * HIT * 0.92, G.R * HIT * 0.92 * G.sq);
    c.stroke();
  }
  // なめらかな所の、つや
  c.fillStyle = 'rgba(255,255,255,.75)';
  const smooth = rest.filter((q) => q.g < SMOOTH && q.k < 0.14);
  c.beginPath();
  for (const q of smooth) {
    const [x, y] = px(G, q.x, q.y);
    c.moveTo(x, y);
    c.ellipse(x, y - 1, G.R * 0.05, G.R * 0.013, -0.2, 0, 6.2832);
  }
  c.fill();
  if (!f) return;
  const flap = g.p.filter((q) => beyond(f, q)).map((q) => ({ ...q, ...flip(f, q) }));
  lump(c, G, flap, G.R * 0.12, 1.12, 'rgba(110,80,30,.28)');
  lump(c, G, flap, G.R * 0.04, 1.08, SIDE);
  lump(c, G, flap, -G.R * 0.02, 1.04, BODY);
  c.save();
  c.translate(0, -G.R * 0.02);
  grains(c, G, flap);
  c.restore();
}
/** つぎに、きねの落ちる所。k = 近さ。 */
export function mark(c, G, spot, k, turn = 0) {
  const [x, y] = px(G, ...spot);
  const r = G.R * HIT * (1.25 - 0.25 * k);
  if (k > 0) {
    c.fillStyle = `rgba(29,43,51,${(0.05 + 0.3 * k).toFixed(2)})`;
    oval(c, x, y, r, r * G.sq);
    c.fill();
  }
  c.strokeStyle = RED;
  c.lineWidth = Math.max(2.4, G.R * 0.02);
  c.setLineDash([G.R * 0.045, G.R * 0.06]);
  oval(c, x, y, G.R * HIT, G.R * HIT * G.sq);
  c.stroke();
  c.setLineDash([]);
  // もちを見たまま、きねの来るときが分かる: 線が上からひとまわりして、つながると落ちる
  if (!turn) return;
  c.lineCap = 'round';
  c.lineWidth = Math.max(3.4, G.R * (k > 0 ? 0.05 : 0.032));
  c.beginPath();
  c.ellipse(x, y, G.R * HIT, G.R * HIT * G.sq, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, turn));
  c.stroke();
  c.lineCap = 'butt';
}

/* ---- 手 ---- */
/** from（うでの出どころ）から、(X,Y) へのびる手。 */
export function hand(c, G, from, X, Y, skin, sleeve, grip = 1) {
  const R = G.R;
  const a = Math.atan2(Y - from[1], X - from[0]);
  const len = Math.hypot(X - from[0], Y - from[1]);
  c.save();
  c.translate(X, Y);
  c.rotate(a);
  line(c, [[-len, 0], [-R * 0.2, 0]], R * 0.2, skin);
  line(c, [[-len, 0], [-Math.max(R * 0.62, len * 0.55), 0]], R * 0.3, sleeve);
  c.fillStyle = skin;
  oval(c, -R * 0.13, 0, R * 0.17, R * 0.14);
  c.fill();
  for (let i = 0; i < 4; i++) {
    const y = (i - 1.5) * R * 0.068;
    line(c, [[-R * 0.08, y], [R * (0.075 - Math.abs(i - 1.4) * 0.018) * grip, y * 0.85]], R * 0.066, skin);
  }
  line(c, [[-R * 0.16, R * 0.1], [-R * 0.03, R * 0.17]], R * 0.07, skin);
  c.strokeStyle = 'rgba(90,40,20,.3)';
  c.lineWidth = 1.3;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(-R * 0.07, (i - 1) * R * 0.068);
    c.lineTo(R * 0.03, (i - 1) * R * 0.06);
    c.stroke();
  }
  c.restore();
}

/* ---- きね ---- */
/** 当たる面のまん中 M と、にぎる所 A。u = 1 で頭の上（面がこちらを向く）、0 で もちの上。 */
export function mallet(c, G, M, A, u) {
  const R = G.R;
  const r = R * HIT * (0.86 - 0.16 * u);
  const len = R * 0.98 * (1 - 0.68 * u);
  const ry = r * (0.5 + 0.48 * u);
  const [x, y] = M;
  const mid = [x, y - len * (0.62 - 0.1 * u)];
  const dx = A[0] - mid[0];
  const dy = A[1] - mid[1];
  const d = Math.hypot(dx, dy) || 1;
  line(c, [mid, [A[0] + (dx / d) * R * 0.2, A[1] + (dy / d) * R * 0.2]], R * 0.105, WOOD[2]);
  line(c, [[mid[0] - R * 0.012, mid[1]], [A[0] - R * 0.012 + (dx / d) * R * 0.19, A[1] + (dy / d) * R * 0.19]], R * 0.05, WOOD[0]);
  c.fillStyle = WOOD[1];
  c.beginPath();
  c.ellipse(x, y - len, r * 0.94, ry * 0.94, 0, Math.PI, 0);
  c.lineTo(x + r, y);
  c.ellipse(x, y, r, ry, 0, 0, Math.PI);
  c.closePath();
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = 'rgba(90,48,16,.3)';
  c.fillRect(x + r * 0.4, y - len - ry, r, len + ry * 2);
  c.fillStyle = 'rgba(255,225,170,.35)';
  c.fillRect(x - r * 0.72, y - len - ry, r * 0.24, len + ry * 2);
  c.restore();
  if (u < 0.45) {
    c.fillStyle = WOOD[3];
    oval(c, x, y - len, r * 0.94, ry * 0.94);
    c.fill();
    rings(c, x, y - len, r * 0.94, ry * 0.94);
  } else {
    c.fillStyle = WOOD[3];
    oval(c, x, y, r, ry);
    c.fill();
    rings(c, x, y, r, ry);
  }
}
function rings(c, x, y, a, b) {
  c.strokeStyle = 'rgba(150,92,40,.5)';
  c.lineWidth = 1.5;
  for (const k of [0.76, 0.5, 0.24]) {
    oval(c, x + a * 0.05, y, a * k, b * k);
    c.stroke();
  }
}
/** 手と、きねの頭の、いる所。lean = 左右どちらに立つか。 */
export function swing(G, u, spot, x0, tall) {
  const { R, cy } = G;
  const [tx, ty] = px(G, ...spot);
  const top = cy - R * (2.92 + tall);
  const e = u * u * (3 - 2 * u);
  const hands = [x0 + (tx - x0) * 0.25 * (1 - e), cy - R * (1.18 + 0.3 * Math.min(0, tall) * (1 - e) + (1.36 + tall) * e)];
  // 頭の上から、まえへ出て、おりる
  const out = Math.sin(u * Math.PI);
  return { hands, M: [tx + (x0 - tx) * e, ty + (top - ty) * e - out * R * 0.12] };
}
