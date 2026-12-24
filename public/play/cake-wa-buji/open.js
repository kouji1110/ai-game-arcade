/* 箱をあけた所。箱の中の物は、logic.js の計算のとおりの場所にある。長さは cm */
import { HALF } from './logic.js';
import { CREAM, DEEP, GOLD, RED } from './draw.js';
const TAU = Math.PI * 2;
const WALL = 11.5;
const SIN = 0.77;
const COS = 0.638;
const FAR = 78;
const mix = (a, b, k) => a + (b - a) * k;
let c = null;
let V = { x: 0, y: 0, f: 1 };
/** 箱の中の1点が、画面のどこか。z は高さ、返す s は 1cm の画素 */
function P(x, y, z = 0) {
  const d = FAR - y * COS - z * SIN;
  const s = V.f / d;
  return { x: V.x + x * s, y: V.y + (y * SIN - z * COS) * s, s };
}
function poly(pts, f, line) {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.closePath();
  if (f) { c.fillStyle = f; c.fill(); }
  if (line) { c.strokeStyle = line; c.stroke(); }
}
function oval(x, y, rx, ry, f, a = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU); c.fill(); }
const hash = (n) => { const s = Math.sin(n * 91.3 + 4.1) * 43758.5453; return s - Math.floor(s); };

/** `open` 0…1: ふたが上がり、前がたおれる */
export function table(k, g, view, open) {
  c = k;
  V = view;
  const p = g.parts;
  // 影と、箱の底
  poly([P(-HALF - 2.5, -HALF), P(HALF + 2.5, -HALF), P(HALF + 3.5, HALF + 3), P(-HALF - 3.5, HALF + 3)], '#2a0b1833');
  poly([P(-HALF, -HALF), P(HALF, -HALF), P(HALF, HALF), P(-HALF, HALF)], '#f7e6d0');
  // かべ: 奥と左右
  poly([P(-HALF, -HALF), P(HALF, -HALF), P(HALF, -HALF, WALL), P(-HALF, -HALF, WALL)], '#fff7ea');
  poly([P(-HALF, -HALF), P(-HALF, HALF), P(-HALF, HALF, WALL), P(-HALF, -HALF, WALL)], '#f3dfc7');
  poly([P(HALF, -HALF), P(HALF, HALF), P(HALF, HALF, WALL), P(HALF, -HALF, WALL)], '#ecd5bc');
  // 前のかべが、手前へたおれる。たおれきったら、中の物より下
  const a = (1 - Math.min(1, open * 1.4)) * (Math.PI / 2);
  const flap = () => { const fy = HALF + Math.cos(a) * WALL; const fz = Math.sin(a) * WALL; poly([P(-HALF, HALF), P(HALF, HALF), P(HALF, fy, fz), P(-HALF, fy, fz)], a > 0.7 ? '#fffaf0' : '#f7e8d3'); };
  if (a < 0.02) flap();
  if (open > 0.05) {
    // ぎんの台紙は、台といっしょには動かない
    c.save(); c.globalAlpha = 0.9; ring(0, 0, 9.6, 0, '#e8c987'); ring(0, 0, 9.2, 0, '#f6dfa8'); c.restore();
    if (g.warm > 0) for (let i = 0; i < 9; i++) ring(p[0].x + Math.cos(i * 0.7) * 3.4, p[0].y + Math.sin(i * 0.7) * 3.2, (4.4 + hash(i) * 1.6) * Math.min(1, g.warm * 1.3), 0, '#fff5e4');
    for (const s of g.smears) smear(s, g);
    const back = p.filter((q) => q !== p[0] && q.on < 0 && q.y < p[0].y).sort((a, b) => a.y - b.y);
    const front = p.filter((q) => q !== p[0] && q.on < 0 && q.y >= p[0].y).sort((a, b) => a.y - b.y);
    for (const q of back) part(g, q, 0);
    stack(g, 0, 0);
    for (const q of front) part(g, q, 0);
  }
  if (a >= 0.02) flap();
  if (open >= 1) for (const s of g.smears) if (s.c === 'y' && s.s > 0) flapSmear(s, g);
  if (open < 1) lid(open, a);
}
function lid(open, a) {
  const up = open * open * 34;
  c.save();
  c.globalAlpha = Math.max(0, 1 - open * open);
  const z = WALL + up;
  poly([P(-HALF, -HALF, z), P(HALF, -HALF, z), P(HALF, HALF, z), P(-HALF, HALF, z)], '#fffaf0');
  poly([P(-1.6, -HALF, z), P(1.6, -HALF, z), P(1.6, HALF, z), P(-1.6, HALF, z)], RED);
  poly([P(-HALF, -1.6, z), P(HALF, -1.6, z), P(HALF, 1.6, z), P(-HALF, 1.6, z)], RED);
  if (a > 1.5) poly([P(-1.6, HALF, 0), P(1.6, HALF, 0), P(1.6, HALF, z), P(-1.6, HALF, z)], '#c9202f');
  const m = P(0, 0, z);
  const s = m.s;
  oval(m.x - 3.4 * s, m.y - s, 3.7 * s, 1.9 * s, '#c21f2d', 0.4); oval(m.x + 3.4 * s, m.y - s, 3.7 * s, 1.9 * s, '#c21f2d', -0.4);
  oval(m.x, m.y - s * 0.6, 1.5 * s, 1.3 * s, RED); oval(m.x, m.y + s * 1.6, 1.5 * s, 1.5 * s, '#a8740f'); oval(m.x, m.y + s * 1.4, 1.4 * s, 1.4 * s, GOLD);
  c.restore();
}
function ring(x, y, r, z, f) { c.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; const q = P(x + Math.cos(a) * r, y + Math.sin(a) * r, z); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.closePath(); c.fillStyle = f; c.fill(); }
const creamOf = (g) => ({ log: '#6b3a26', chou: '#f4d58a', ice: '#a9dccf' })[g.ev.cake] ?? '#fffdf6';
function blob(pts, f) { c.fillStyle = f; c.beginPath(); const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i]; const b = pts[(i + 1) % n]; const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; i ? c.quadraticCurveTo(a.x, a.y, m.x, m.y) : c.moveTo(m.x, m.y); } const a = pts[0]; const b = pts[1]; c.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); c.closePath(); c.fill(); }
/** かべについたクリーム。ぶつかった強さで広がる */
function smear(s, g) {
  if (s.c === 'y' && s.s > 0) return;
  const w = 1.6 + s.size * 0.06 + (s.long ? 5 : 0);
  const h = Math.min(8.6, 3 + s.size * 0.09);
  const pts = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    const k = 0.88 + hash(i + s.at * 7) * 0.26;
    const u = Math.max(-HALF, Math.min(HALF, s.at + Math.cos(a) * w * k));
    const z = Math.max(0.1, 3.1 + Math.sin(a) * h * 0.55 * k);
    pts.push(s.c === 'y' ? P(u, -HALF, z) : P(s.s * HALF, u, z));
  }
  const f = creamOf(g);
  c.save(); c.globalAlpha = 0.25; c.translate(0, 3); blob(pts, '#5b1730'); c.restore();
  blob(pts, f === '#fffdf6' ? '#ffffff' : f);
}
function flapSmear(s, g) {
  const pts = [];
  const w = 1.6 + s.size * 0.05 + (s.long ? 5 : 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const k = 0.86 + hash(i + 3 + s.at) * 0.28; pts.push(P(Math.max(-HALF, Math.min(HALF, s.at + Math.cos(a) * w * k)), HALF + 3.6 + Math.sin(a) * 2.6 * k, 0)); }
  c.save(); c.globalAlpha = 0.22; c.translate(0, 3); blob(pts, '#5b1730'); c.restore();
  blob(pts, creamOf(g) === '#fffdf6' ? '#ffffff' : creamOf(g));
}
/** 台と、その上に立つ物を、下から・奥から */
function stack(g, i, z) {
  const b = g.parts[i];
  if (b.long) { log(g, b); return; }
  body(g, b, z);
  const top = z + b.h;
  if (b.k === 'cream' || b.k === 'ice') for (const q of g.parts) if (q.on === i && q.trail.length > 2) trail(b, q, top);
  const kids = g.parts.map((q, n) => [q, n]).filter(([q]) => q.on === i);
  const tier = kids.find(([q]) => q.k === 'cream' || q.k === 'puffs');
  const rest = kids.filter((e) => e !== tier).sort((a, d) => a[0].y - d[0].y);
  for (const [q] of rest) if (tier && q.y < tier[0].y) part(g, q, top);
  if (tier) stack(g, tier[1], top);
  for (const [q] of rest) if (!tier || q.y >= tier[0].y) part(g, q, top);
}
function trail(b, q, z) {
  c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath();
  q.trail.forEach(([x, y], i) => { const m = P(b.x + x, b.y + y, z); i ? c.lineTo(m.x, m.y) : c.moveTo(m.x, m.y); });
  c.strokeStyle = q.k === 'berry' ? '#f6b9bd' : '#ecdcc6'; c.lineWidth = q.r * 0.8 * P(0, 0, z).s; c.stroke(); c.restore();
}
/** まるい台。ぶつかった所は、へこんでいる */
function body(g, b, z) {
  if (b.k === 'puffs') { puffs(b, z); return; }
  const base = b === g.parts[0];
  const dent = (a) => (base ? g.dents[((Math.round((a / TAU) * 32) % 32) + 32) % 32] : 0);
  const N = 64;
  const droop = g.warm * 0.9;
  const at = (i, h, more = 0) => { const a = (i / N) * TAU; const r = b.r - dent(a) + more; return P(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, h); };
  const [side, shade, top, rim] = b.k === 'ice' ? ['#bfe7dc', '#8cc7b8', '#d9f4ec', '#fff'] : ['#fff6e6', '#ecd6bb', '#fffdf7', '#fff'];
  ring(b.x + 0.5, b.y + 0.7, b.r + 0.7 + droop, z + 0.01, '#5b173022');
  // 横
  c.beginPath();
  for (let i = 0; i <= N; i++) { const q = at(i, z, droop * 0.7); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }
  for (let i = N / 2; i >= 0; i--) { const q = at(i, z + b.h); c.lineTo(q.x, q.y); }
  const l = at(N / 2, z);
  const r = at(0, z);
  const f = c.createLinearGradient(l.x, 0, r.x, 0);
  f.addColorStop(0, shade); f.addColorStop(0.3, side); f.addColorStop(0.62, side); f.addColorStop(1, shade);
  const hull = new Path2D();
  for (let i = 0; i <= N / 2; i++) { const q = at(i, z, droop * 0.7); i ? hull.lineTo(q.x, q.y) : hull.moveTo(q.x, q.y); }
  for (let i = N / 2; i >= 0; i--) { const q = at(i, z + b.h); hull.lineTo(q.x, q.y); }
  hull.closePath();
  c.fillStyle = f; c.fill(hull);
  if (b.k === 'ice') { // ミントの下は、チョコ
    const low = new Path2D(); for (let i = 0; i <= N / 2; i++) { const q = at(i, z, droop * 0.7); i ? low.lineTo(q.x, q.y) : low.moveTo(q.x, q.y); } for (let i = N / 2; i >= 0; i--) { const q = at(i, z + b.h * (0.42 + Math.sin(i * 1.3) * 0.03)); low.lineTo(q.x, q.y); } low.closePath(); c.fillStyle = '#5a3324'; c.fill(low);
  }
  // 上
  blob(Array.from({ length: N }, (_, i) => at(i, z + b.h)), top);
  // ふちのしぼり
  const n = Math.round(b.r * 3);
  const s = P(b.x, b.y, z + b.h).s;
  const tilt = SIN;
  const dots = Array.from({ length: n }, (_, i) => (i / n) * TAU + 0.05).sort((a, d) => Math.sin(a) - Math.sin(d));
  if (b.k === 'cream') {
    for (const a of dots) if (Math.sin(a) > -0.15) { const q = P(b.x + Math.cos(a) * (b.r - dent(a) + 0.1), b.y + Math.sin(a) * (b.r - dent(a) + 0.1), z + 0.3); oval(q.x, q.y + 0.1 * s, 0.85 * s, 0.7 * s, '#ead2b4'); oval(q.x - 0.1 * s, q.y - 0.12 * s, 0.75 * s, 0.6 * s, rim); }
  }
  for (const a of dots) {
    const d = dent(a);
    const q = P(b.x + Math.cos(a) * (b.r - d - 0.75), b.y + Math.sin(a) * (b.r - d - 0.75), z + b.h);
    const w = (0.92 + d * 0.08) * s;
    const h = Math.max(0.5, 0.95 - d * 0.3) * s;
    oval(q.x, q.y - h * 0.25, w, h * tilt, '#e8d0b2'); oval(q.x, q.y - h * 0.5, w * 0.86, h * 0.66, rim); oval(q.x - w * 0.1, q.y - h * 0.86, w * 0.46, h * 0.4, '#fffdf8'); 
    c.strokeStyle = '#ecd9c0'; c.lineWidth = Math.max(1, s * 0.09); c.beginPath(); c.arc(q.x, q.y - h * 0.62, w * 0.42, 0.3, 2.6); c.stroke();
  }
  if (g.warm > 0.05) for (let i = 0; i < 9; i++) { const a = Math.PI * (0.14 + i * 0.09); const o = P(b.x + Math.cos(a) * (b.r + 0.1), b.y + Math.sin(a) * (b.r + 0.1), z + b.h - 0.2); const e = P(b.x + Math.cos(a) * (b.r + 0.3), b.y + Math.sin(a) * (b.r + 0.3), z + b.h * (1 - g.warm * (0.4 + hash(i) * 0.5))); c.strokeStyle = b.k === 'ice' ? '#d9f4ec' : '#fff'; c.lineCap = 'round'; c.lineWidth = s * 0.9; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(e.x, e.y); c.stroke(); }
}
function puff(x, y, z, r) {
  const q = P(x, y, z + r * 0.8);
  const R = r * q.s;
  oval(q.x + R * 0.1, q.y + R * 0.16, R * 1.02, R * 0.92, '#8a4a18');
  const f = c.createRadialGradient(q.x - R * 0.35, q.y - R * 0.45, R * 0.1, q.x, q.y, R * 1.05);
  f.addColorStop(0, '#f9cf83'); f.addColorStop(0.55, '#dd9440'); f.addColorStop(1, '#a95d20');
  c.fillStyle = f; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU; const k = 1 + Math.sin(a * 5 + x * 3) * 0.035; const px = q.x + Math.cos(a) * R * k; const py = q.y + Math.sin(a) * R * 0.92 * k; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.fill();
  c.strokeStyle = '#fff2'; c.lineWidth = R * 0.07;
  c.strokeStyle = '#ffe9bd'; c.beginPath(); c.arc(q.x - R * 0.08, q.y - R * 0.1, R * 0.6, 3.6, 4.8); c.stroke();
  // 粉ざとう
  for (let i = 0; i < 5; i++) oval(q.x + (hash(i + x) - 0.5) * R, q.y - R * 0.45 + (hash(i + y + 4) - 0.5) * R * 0.5, R * 0.07, R * 0.05, '#fff8');
}
function puffs(b, z) {
  const list = Array.from({ length: b.n }, (_, i) => { const a = (i / b.n) * TAU + b.r; const d = b.n === 1 ? 0 : b.r - 1.7; return [b.x + Math.cos(a) * d, b.y + Math.sin(a) * d]; });
  if (b.n > 4) list.push([b.x, b.y]);
  list.sort((a, d) => a[1] - d[1]);
  ring(b.x, b.y, b.r * 0.9, z + 0.3, '#8a4a18');
  for (const [x, y] of list) puff(x, y, z, 1.95);
}
function log(g, b) {
  const s = P(b.x, b.y, b.r).s;
  const R = b.r;
  const L = b.long - 0.6;
  const at = (x, a, r = R) => P(b.x + x, b.y + Math.sin(a) * r, R + Math.cos(a) * r);
  const lo = -1.05; // 見えるはしからはし
  const hi = 2.2;
  poly([P(b.x - L, b.y - R), P(b.x + L + 0.8, b.y - R), P(b.x + L + 0.8, b.y + R + 0.8), P(b.x - L, b.y + R + 0.8)], '#5b173030');
  const skin = (a0, a1, x0, x1, f) => { const pts = []; for (let i = 0; i <= 10; i++) pts.push(at(x0, mix(a0, a1, i / 10))); for (let i = 10; i >= 0; i--) pts.push(at(x1, mix(a0, a1, i / 10))); poly(pts, f); };
  const f = c.createLinearGradient(0, at(0, lo).y, 0, at(0, hi).y);
  f.addColorStop(0, '#8d5236'); f.addColorStop(0.35, '#7a4229'); f.addColorStop(1, '#4a2115');
  skin(lo, hi, -L, L, f);
  // 木の皮のすじは、丸太といっしょに回る
  c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    let a = (i / 26) * TAU + b.roll;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if (a < lo + 0.05 || a > hi - 0.05) continue;
    c.strokeStyle = i % 3 ? '#5a2c1b' : '#a5684a'; c.lineWidth = s * (0.16 + hash(i) * 0.16); c.beginPath();
    for (let k = 0; k <= 12; k++) { const x = mix(-L + 0.2 + hash(i) * 2, L - 0.2 - hash(i + 5) * 2, k / 12); const q = at(x, a + Math.sin(k * 1.1 + i) * 0.045, R + 0.03); k ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.stroke();
  }
  // 粉ざとうの雪は、店で上だった所に
  const m = Math.atan2(Math.sin(b.roll), Math.cos(b.roll));
  for (let i = 0; i < 90; i++) { const a = m + (hash(i) - 0.5) * 1.5; if (a < lo || a > hi) continue; const q = at((hash(i + 40) - 0.5) * L * 1.95, a, R + 0.05); oval(q.x, q.y, s * (0.08 + hash(i + 9) * 0.17), s * 0.1, '#fffaf0'); }
  // 切り口
  for (const x of [L]) { const pts = Array.from({ length: 30 }, (_, i) => at(x + 0.0, (i / 30) * TAU)); poly(pts, '#f3d49c'); }
  const end = (r, a) => at(L + 0.02, a, r);
  c.strokeStyle = '#8a4a2c'; c.lineWidth = s * 0.42; c.beginPath(); for (let i = 0; i < 60; i++) { const q = end(0.3 + i * 0.062, i * 0.28 + b.roll); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.stroke();
  for (const q of g.parts.filter((p) => p.on === 0).sort((p, d) => p.y - d.y)) { const a = q.ph + b.roll; part(g, q, R + Math.cos(a) * R - 0.2, a); }
}

/* ---- のっている物 ---- */
function part(g, q, z, turn = 0) {
  const m = P(q.x, q.y, z);
  const s = m.s;
  if (q.k === 'cream' || q.k === 'puffs') {
    // 落ちた段は、かたむいてころがっている
    c.save(); const o = P(q.x, q.y, 0); c.translate(o.x, o.y); c.rotate((Math.cos(q.tipped?.a ?? 0) >= 0 ? 1 : -1) * 0.42); c.translate(-o.x, -o.y); body(g, { ...q, dents: null }, 0.4); c.restore(); return;
  }
  oval(m.x + s * 0.2, m.y + s * 0.15, q.r * s * 1.05, q.r * s * 0.7, '#5b173026');
  c.save(); c.translate(m.x, m.y);
  if (q.k === 'berry') { if (q.flat) squash(s, '#d9242f', q); else berry(s, q); }
  else if (q.k === 'scoop') { if (q.flat) squash(s, '#f6b3bd', q); else scoop(s, q); }
  else if (q.k === 'mush') { if (q.fell) c.rotate(1.7); mush(s * (q.r / 1.2)); }
  else if (q.k === 'plate') sign(s, q);
  else doll(s, q, turn);
  c.restore();
}
function squash(s, f, q) {
  for (let i = 0; i < 6; i++) oval((hash(i + q.x) - 0.5) * 3.4 * s, (hash(i + 7 + q.y) - 0.5) * 1.7 * s, (0.5 + hash(i) * 0.5) * s, 0.42 * s, '#f28a90');
  oval(0, -0.15 * s, 1.5 * s, 0.85 * s, f); oval(-0.4 * s, -0.4 * s, 0.4 * s, 0.16 * s, '#fff9');
}
function berry(s, q) {
  if (q.fell) c.rotate(1.2 + q.x);
  const f = c.createLinearGradient(-1.2 * s, 0, 1.2 * s, 0); f.addColorStop(0, '#c3141f'); f.addColorStop(0.42, '#f04a4c'); f.addColorStop(1, '#b20f1c');
  c.fillStyle = f; c.beginPath(); c.moveTo(-1.25 * s, -0.5 * s); c.bezierCurveTo(-1.3 * s, 0.75 * s, 1.3 * s, 0.75 * s, 1.25 * s, -0.5 * s); c.bezierCurveTo(1.1 * s, -1.7 * s, 0.4 * s, -2.6 * s, 0, -2.6 * s); c.bezierCurveTo(-0.4 * s, -2.6 * s, -1.1 * s, -1.7 * s, -1.25 * s, -0.5 * s); c.fill();
  for (const [x, y] of [[-0.6, -0.4], [0, -0.1], [0.6, -0.45], [-0.35, -1.1], [0.35, -1.1], [0, -1.8], [-0.75, -1.1], [0.75, -1.15]]) oval(x * s, y * s, 0.075 * s, 0.13 * s, '#ffd36b');
  oval(-0.5 * s, -1.5 * s, 0.17 * s, 0.42 * s, '#fff8', 0.35);
}
function scoop(s, q) {
  const f = q.x0 * q.y0 > 0 ? ['#f4a7b4', '#ffd0d6'] : ['#f0ddb6', '#fff3da'];
  oval(0, -0.1 * s, 1.75 * s, 0.75 * s, f[0]); oval(0, -1.15 * s, 1.5 * s, 1.35 * s, f[0]); oval(-0.2 * s, -1.4 * s, 1.15 * s, 0.95 * s, f[1]); oval(0.1 * s, -2.5 * s, 0.34 * s, 0.34 * s, RED);
}
function mush(s) {
  c.fillStyle = '#fff3df'; c.beginPath(); c.roundRect(-0.55 * s, -1.4 * s, 1.1 * s, 1.5 * s, 0.4 * s); c.fill();
  c.fillStyle = '#e2333f'; c.beginPath(); c.ellipse(0, -1.4 * s, 1.55 * s, 1.35 * s, 0, Math.PI, TAU); c.closePath(); c.fill(); for (const [x, y] of [[-0.7, -1.8], [0.2, -2.3], [0.85, -1.75]]) oval(x * s, y * s, 0.24 * s, 0.2 * s, '#fff3df');
}
function sign(s, q) {
  if (q.fell) c.rotate(0.35);
  c.scale(1, 0.74); c.rotate((q.x - q.x0) * 0.08);
  c.fillStyle = '#3a1710'; c.beginPath(); c.roundRect(-2.7 * s, -1.35 * s, 5.4 * s, 2.8 * s, 0.7 * s); c.fill(); c.fillStyle = '#5a2a1b'; c.beginPath(); c.roundRect(-2.7 * s, -1.6 * s, 5.4 * s, 2.8 * s, 0.7 * s); c.fill();
  c.fillStyle = CREAM; c.font = `400 ${1.22 * s}px Kiwi, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('おつかれ', 0, -0.2 * s, 4.8 * s);
}
/** さとうの人形。たおれた向きへ、ねている */
function doll(s, q, turn) {
  let down = false;
  if (q.tipped) { const a = q.tipped.a; const x = Math.cos(a); c.translate(0, -0.7 * s); c.rotate(Math.abs(x) > 0.35 ? Math.sign(x) * 1.45 : 1.45); down = Math.sin(a) > 0.35; }
  else if (turn) c.rotate(turn * 0.2);
  const k = q.k;
  if (k === 'star') { c.translate(0, -1.9 * s); c.fillStyle = '#b9790f'; star(2.05 * s, 0.14 * s); c.fillStyle = GOLD; star(1.95 * s, 0); if (!down) { oval(-0.45 * s, -0.1 * s, 0.16 * s, 0.22 * s, DEEP); oval(0.45 * s, -0.1 * s, 0.16 * s, 0.22 * s, DEEP); c.strokeStyle = DEEP; c.lineWidth = 0.13 * s; c.beginPath(); c.arc(0, 0.2 * s, 0.32 * s, 0.2, 2.9); c.stroke(); } return; }
  if (k === 'penguin') {
    oval(-0.6 * s, 0, 0.6 * s, 0.26 * s, '#f2a02c'); oval(0.6 * s, 0, 0.6 * s, 0.26 * s, '#f2a02c');
    oval(0, -1.8 * s, 1.35 * s, 1.85 * s, '#2c2740'); oval(-1.3 * s, -1.6 * s, 0.32 * s, 0.95 * s, '#2c2740', 0.4); oval(1.3 * s, -1.6 * s, 0.32 * s, 0.95 * s, '#2c2740', -0.4);
    if (!down) { oval(0, -1.4 * s, 0.95 * s, 1.3 * s, '#fff8ec'); oval(-0.45 * s, -2.75 * s, 0.42 * s, 0.42 * s, '#fff8ec'); oval(0.45 * s, -2.75 * s, 0.42 * s, 0.42 * s, '#fff8ec'); oval(-0.38 * s, -2.72 * s, 0.15 * s, 0.19 * s, DEEP); oval(0.38 * s, -2.72 * s, 0.15 * s, 0.19 * s, DEEP); oval(0, -2.35 * s, 0.34 * s, 0.2 * s, '#f2a02c'); }
    c.fillStyle = RED; c.beginPath(); c.moveTo(-1 * s, -3.35 * s); c.quadraticCurveTo(-0.2 * s, -5 * s, 1.3 * s, -4.5 * s); c.lineTo(1 * s, -3.35 * s); c.fill(); oval(1.35 * s, -4.4 * s, 0.36 * s, 0.36 * s, '#fff'); oval(0, -3.35 * s, 1.15 * s, 0.32 * s, '#fff'); return;
  }
  c.fillStyle = '#d3222f'; c.beginPath(); c.moveTo(-1.55 * s, 0); c.quadraticCurveTo(-1.5 * s, -2.7 * s, 0, -2.8 * s); c.quadraticCurveTo(1.5 * s, -2.7 * s, 1.55 * s, 0); c.quadraticCurveTo(0, 0.5 * s, -1.55 * s, 0); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-1.6 * s, -0.35 * s, 3.2 * s, 0.6 * s, 0.3 * s); c.fill();
  oval(0, -3 * s, 1.15 * s, 1.1 * s, down ? '#fff' : '#f7c7a3');
  if (!down) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-1.18 * s, -3.1 * s); c.quadraticCurveTo(-1.1 * s, -1.3 * s, 0, -1.25 * s); c.quadraticCurveTo(1.1 * s, -1.3 * s, 1.18 * s, -3.1 * s); c.quadraticCurveTo(0, -2.35 * s, -1.18 * s, -3.1 * s); c.fill(); oval(-0.42 * s, -3.15 * s, 0.14 * s, 0.19 * s, DEEP); oval(0.42 * s, -3.15 * s, 0.14 * s, 0.19 * s, DEEP); oval(0, -2.78 * s, 0.24 * s, 0.2 * s, '#ef8f7a'); }
  else oval(0, -1.5 * s, 0.7 * s, 0.9 * s, '#8c5a32');
  c.fillStyle = '#d3222f'; c.beginPath(); c.moveTo(-1.15 * s, -3.6 * s); c.quadraticCurveTo(-0.3 * s, -5.7 * s, 1.5 * s, -4.9 * s); c.quadraticCurveTo(0.95 * s, -4.5 * s, 1.15 * s, -3.6 * s); c.fill(); oval(0, -3.62 * s, 1.35 * s, 0.38 * s, '#fff'); oval(1.55 * s, -4.75 * s, 0.42 * s, 0.42 * s, '#fff');
}
function star(r, dy) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const k = i % 2 ? 0.52 : 1; i ? c.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k + dy) : c.moveTo(Math.cos(a) * r * k, Math.sin(a) * r * k + dy); } c.closePath(); c.fill(); }

/* ---- 待っていた人 ---- テーブルの向こうから、のぞきこむ */
const WAIT = {
  home: [{ x: -0.24, z: 1, skin: '#f3c39d', hair: '#3a221f', coat: '#d9a441', k: 'mother' }, { x: 0.26, z: 0.82, skin: '#f7cda9', hair: '#4b2d22', coat: '#e7dccb', k: 'girl' }],
  oba: [{ x: 0, z: 1.05, skin: '#efc4a2', hair: '#e9e1da', coat: '#8d86b8', k: 'oba' }],
  office: [{ x: -0.33, z: 0.92, skin: '#efc09a', hair: '#251c2b', coat: '#8794a8', k: 'tie' }, { x: 0.02, z: 0.98, skin: '#f3c9a5', hair: '#7a4a2c', coat: '#c9b8a5', k: 'mother' }, { x: 0.35, z: 0.92, skin: '#e9b58c', hair: '#3b3436', coat: '#6f8fb0', k: 'tie' }],
  cat: [{ x: 0.1, z: 0.95, k: 'cat' }],
  kame: [{ x: 0, z: 1, k: 'kame' }],
};
/** `mood` 0（たいへん）…4（無事）。-1 は、まだ見ていない */
export function waiting(k, to, x, y, w, mood, t) {
  c = k;
  for (const p of WAIT[to]) {
    const R = w * (WAIT[to].length > 2 ? 0.115 : 0.135) * p.z;
    c.save(); c.translate(x + p.x * w, y + Math.sin(t * 1.6 + p.x * 9) * 1.5 - (mood >= 3 ? Math.abs(Math.sin(t * 5 + p.x * 7)) * R * 0.09 : 0));
    const look = mood < 0 ? 0 : R * 0.1;
    if (p.k === 'cat') cat(R, look, mood); else if (p.k === 'kame') kame(R, look); else human(R, p, look, mood);
    c.restore();
  }
}
function eyes(R, look, mood, gap, y, f = DEEP) {
  for (const s of [-1, 1]) {
    if (mood === 4 || mood === 3) { c.strokeStyle = f; c.lineWidth = R * 0.085; c.lineCap = 'round'; c.beginPath(); c.arc(s * gap, y + look + R * 0.05, R * 0.13, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else { const big = mood >= 0 && mood < 2; if (big) oval(s * gap, y + look, R * 0.2, R * 0.23, '#fff'); oval(s * gap, y + look * (big ? 1.4 : 1), R * 0.09, R * 0.12, f); }
  }
}
function mouth(R, y, mood) {
  c.strokeStyle = c.fillStyle = '#7d2230'; c.lineWidth = R * 0.075; c.lineCap = 'round'; c.beginPath();
  if (mood < 0) { c.moveTo(-R * 0.1, y); c.lineTo(R * 0.1, y); c.stroke(); } else if (mood >= 3) { c.arc(0, y - R * 0.06, R * 0.25, 0.1, Math.PI - 0.1); c.closePath(); c.fill(); } else if (mood === 2) { c.moveTo(-R * 0.18, y + R * 0.03); c.quadraticCurveTo(0, y - R * 0.05, R * 0.18, y + R * 0.03); c.stroke(); } else { c.ellipse(0, y + R * 0.04, R * 0.11, R * 0.16, 0, 0, TAU); c.fill(); }
}
function human(R, p, look, mood) {
  c.fillStyle = p.coat; c.beginPath(); c.ellipse(0, R * 1.95, R * 1.5, R * 1.15, 0, Math.PI, TAU); c.fill();
  if (p.k === 'girl') for (const s of [-1, 1]) { oval(s * R * 1.12, R * 0.1, R * 0.32, R * 0.5, p.hair, -s * 0.3); oval(s * R * 0.92, -R * 0.2, R * 0.13, R * 0.13, RED); }
  if (p.k === 'mother') oval(0, R * 0.2, R * 1.16, R * 1.2, p.hair);
  if (p.k === 'oba') oval(0, -R * 1.02, R * 0.42, R * 0.38, p.hair);
  oval(0, 0, R * 1.03, R * 1.06, p.hair); oval(0, R * 0.16, R * 0.88, R * 0.88, p.skin);
  c.fillStyle = p.hair; c.beginPath(); c.ellipse(0, -R * 0.3, R * 0.92, R * 0.58, 0, Math.PI, TAU); c.quadraticCurveTo(R * 0.3, -R * 0.55, -R * 0.1, -R * 0.34); c.quadraticCurveTo(-R * 0.55, -R * 0.42, -R * 0.92, -R * 0.3); c.fill();
  oval(-R * 0.52, R * 0.42 + look, R * 0.16, R * 0.1, '#ee927f88'); oval(R * 0.52, R * 0.42 + look, R * 0.16, R * 0.1, '#ee927f88');
  eyes(R, look, mood, R * 0.33, R * 0.12); mouth(R, R * 0.58 + look, mood);
  if (p.k === 'oba') { c.strokeStyle = '#7a4a2a'; c.lineWidth = R * 0.06; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * R * 0.33, R * 0.14 + look, R * 0.27, 0, TAU); c.stroke(); } }
  if (p.k === 'tie') { c.fillStyle = '#fff3df'; c.beginPath(); c.moveTo(-R * 0.3, R * 1.02); c.lineTo(R * 0.3, R * 1.02); c.lineTo(0, R * 1.7); c.fill(); c.fillStyle = RED; c.fillRect(-R * 0.08, R * 1.1, R * 0.16, R * 0.7); }
}
function cat(R, look, mood) {
  const f = '#efe1cc';
  c.fillStyle = f; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * R * 0.95, -R * 0.1); c.lineTo(s * R * 0.86, -R * 1.15); c.lineTo(s * R * 0.25, -R * 0.72); c.fill(); }
  oval(0, R * 1.9, R * 1.05, R * 1.2, f); oval(0, 0, R * 1.08, R * 0.9, f); oval(R * 0.5, -R * 0.4, R * 0.5, R * 0.42, '#c98945', 0.3); oval(-R * 0.75, R * 0.1, R * 0.28, R * 0.4, '#5a3a30', -0.2);
  if (mood >= 0 && mood < 2) for (const s of [-1, 1]) { oval(s * R * 0.4, R * 0.02 + look, R * 0.24, R * 0.24, '#f6cf52'); oval(s * R * 0.4, R * 0.06 + look, R * 0.15, R * 0.18, DEEP); } else eyes(R, look, mood, R * 0.4, 0);
  oval(0, R * 0.28 + look, R * 0.1, R * 0.07, '#d8747a'); c.strokeStyle = DEEP; c.lineWidth = R * 0.05; c.lineCap = 'round'; c.beginPath(); c.arc(-R * 0.12, R * 0.34 + look, R * 0.12, 0, Math.PI); c.stroke(); c.beginPath(); c.arc(R * 0.12, R * 0.34 + look, R * 0.12, 0, Math.PI); c.stroke();
  for (const s of [-1, 1]) for (const d of [-0.06, 0.1]) { c.beginPath(); c.moveTo(s * R * 0.72, R * (0.3 + d) + look); c.lineTo(s * R * 1.35, R * (0.24 + d * 2.4) + look); c.stroke(); }
}
/* 部長は、目だけ。人が見ているあいだは、うごかない */
function kame(R, look) {
  c.translate(0, R * 0.3);
  oval(0, R * 1.3, R * 1.9, R * 1.35, '#5c5a35'); oval(0, R * 1.15, R * 1.7, R * 1.15, '#7d7a48');
  c.strokeStyle = '#4d4b2b'; c.lineWidth = R * 0.09; c.beginPath(); c.moveTo(-R * 0.6, R * 0.1); c.lineTo(-R * 0.35, R * 0.75); c.lineTo(R * 0.35, R * 0.75); c.lineTo(R * 0.6, R * 0.1); c.moveTo(-R * 0.35, R * 0.75); c.lineTo(-R * 1.4, R * 1.05); c.moveTo(R * 0.35, R * 0.75); c.lineTo(R * 1.4, R * 1.05); c.stroke();
  oval(0, R * 0.55, R * 0.62, R * 0.7, '#8fa068'); oval(0, R * 0.12, R * 0.68, R * 0.6, '#a2b379');
  eyes(R, look * 0.6, -1, R * 0.36, R * 0.05); c.strokeStyle = '#55613a'; c.lineWidth = R * 0.06; c.beginPath(); c.moveTo(-R * 0.3, R * 0.42); c.quadraticCurveTo(0, R * 0.48, R * 0.3, R * 0.42); c.stroke();
}
