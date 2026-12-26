/* 絵。指揮台から見た合唱団: 18人が、こちらの手を目で追っている。色はポスターと同じ、むらさきの会館と、ろうそくの光。 */
import { COLS, PEOPLE, sings } from './logic.js';

export const C = { wall: '#4a2350', wall2: '#5c2f63', dark: '#2b1230', ink: '#26112b', cream: '#ffecc2', hot: '#ff8a5c', part: ['#f27d72', '#f6b73c', '#4fb0a5'], floor: ['#a9653c', '#94532f', '#7f4427'] };
const SKIN = ['#ffd9b3', '#f6c79b', '#e9b083', '#fbe0c4'];
const HAIR = ['#2b1a24', '#6b3f2a', '#8b8791', '#f1ece4', '#3b2b55', '#b06a35'];
const partOf = (col) => Math.floor(col / 2);

/** 画面の大きさから、置く場所を決める */
export function layout(W, H) {
  const tall = W < H;
  const u = tall ? Math.min(W / COLS, H * 0.105) : Math.min(W / 8.4, H * 0.168);
  const gap = u * (tall ? 1.45 : 1.18);
  const top = (tall ? Math.max(52, H * 0.075) : H * 0.05) + u * 0.62;
  const x0 = W / 2 - (u * COLS) / 2;
  const seat = (who) => {
    const [col, row] = [who % COLS, Math.floor(who / COLS)];
    return { x: x0 + u * (col + 0.5), y: top + gap * (2 - row), r: u * (0.33 - (2 - row) * 0.012) };
  };
  const foot = top + gap * 2 + u * 1.2;
  // 手を振る所のまん中。たての画面では、歌の言葉と説明の下
  const swing = tall ? Math.min(H - u * 0.9, foot + u * 2.9) : foot + u * 0.4;
  return { W, H, tall, u, gap, top, x0, seat, foot, swing, words: tall ? foot + 12 : foot + Math.min(66, (H - foot) * 0.36) };
}
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

export function hall(g, L, candle, tatami) {
  const { W, H, u, gap, top, foot } = L;
  g.fillStyle = candle ? '#22102a' : C.wall;
  g.fillRect(0, 0, W, H);
  // うしろの壁の、たての板
  g.fillStyle = candle ? '#2c1634' : C.wall2;
  for (let x = W / 2 - Math.ceil(W / u) * u; x < W; x += u) g.fillRect(x + u * 0.06, 0, u * 0.44, foot);
  if (tatami) {
    // 金びょうぶ: 6枚に折れて、まんなかの2枚に松のかわりの桜が1本
    const [w, high] = [u * 1.24, top + gap * 2];
    for (let i = 0; i < 6; i++) {
      const x = W / 2 + (i - 3) * w;
      const [a, b] = i % 2 ? [0, u * 0.14] : [u * 0.14, 0];
      g.fillStyle = i % 2 ? '#c89b3c' : '#ddb452';
      g.beginPath(); g.moveTo(x, a); g.lineTo(x + w, b); g.lineTo(x + w, high); g.lineTo(x, high); g.fill();
    }
    g.strokeStyle = '#5a3326'; g.lineCap = 'round';
    for (const [wide, pts] of [[0.3, [-3.9, 3.2, -3.3, 1.9, -2.2, 1.0]], [0.16, [-3.3, 1.9, -1.4, 1.5, 0.4, 0.7]], [0.12, [-2.2, 1.0, -0.8, 0.3, 0.9, 0.2]], [0.14, [-3.3, 1.9, -3.5, 0.9, -2.9, 0.2]]]) {
      g.lineWidth = u * wide; g.beginPath(); g.moveTo(W / 2 + pts[0] * u, pts[1] * u); g.quadraticCurveTo(W / 2 + pts[2] * u, pts[3] * u, W / 2 + pts[4] * u, pts[5] * u); g.stroke();
    }
    for (let i = 0; i < 46; i++) dot(g, W / 2 + (((i * 0.618) % 1) * 5.6 - 3.7) * u, (0.12 + ((i * 0.414) % 1) * 1.5) * u, u * (0.07 + (i % 4) * 0.025), i % 3 ? '#fbe3e4' : '#f3b9c0');
    // 曲の名前の後ろ
    g.fillStyle = C.dark; g.fillRect(0, 0, W, 48);
  }
  // 3段の台
  for (let row = 2; row >= 0; row--) {
    const y = top + gap * (2 - row) + u * 0.86;
    g.fillStyle = candle ? ['#4a2c33', '#3f242d', '#351c27'][2 - row] : tatami ? ['#a8a862', '#94954f', '#7f8142'][2 - row] : C.floor[2 - row];
    g.fillRect(0, y, W, H - y);
    g.fillStyle = candle ? '#5b3a3c' : tatami ? '#26402f' : '#c98a55';
    g.fillRect(0, y, W, Math.max(2, u * 0.045));
  }
  g.fillStyle = candle ? '#1b0b22' : C.dark;
  g.fillRect(0, foot, W, H - foot);
}

/** カメの指揮者。うしろ姿。arm は、腕の高さ（1 = まっすぐ上、0 = 下）。 */
export function kame(g, x, y, s, arm, web = true) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = '#7c4a2c';
  g.beginPath(); g.roundRect(-46, -8, 92, 22, 4); g.fill();
  const green = '#7f9c4a';
  g.fillStyle = green;
  for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 22, -8, 13, 9, 0, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(0, -96, 15, 19, 0, 0, 7); g.fill();
  g.beginPath(); g.roundRect(-9, -84, 18, 24, 6); g.fill();
  // 左の手は、おろしたまま
  g.save(); g.translate(-32, -58); g.rotate(0.5); g.beginPath(); g.ellipse(0, 12, 8, 17, 0, 0, 7); g.fill(); g.restore();
  // 甲ら = えんび服
  g.fillStyle = '#17131c';
  g.beginPath(); g.ellipse(0, -42, 38, 38, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-26, -20); g.lineTo(-20, 4); g.lineTo(-2, -8); g.lineTo(2, -8); g.lineTo(20, 4); g.lineTo(26, -20); g.fill();
  g.strokeStyle = '#4d4358';
  g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(0, -78); g.lineTo(0, -8); g.moveTo(-15, -52); g.lineTo(0, -62); g.lineTo(15, -52); g.lineTo(15, -34); g.lineTo(0, -25); g.lineTo(-15, -34); g.closePath(); g.moveTo(15, -52); g.lineTo(32, -60); g.moveTo(-15, -52); g.lineTo(-32, -60); g.moveTo(15, -34); g.lineTo(33, -24); g.moveTo(-15, -34); g.lineTo(-33, -24); g.stroke();
  g.fillStyle = '#fff';
  g.beginPath(); g.roundRect(-10, -83, 20, 6, 3); g.fill();
  // 上げた手と、指揮棒
  const a = -0.35 - arm * 1.05;
  const [hx, hy] = [30 + Math.cos(a) * 26, -62 + Math.sin(a) * 26];
  g.strokeStyle = green; g.lineWidth = 14; g.lineCap = 'round';
  g.beginPath(); g.moveTo(28, -60); g.lineTo(hx, hy); g.stroke();
  const [tx, ty] = [hx + Math.cos(a - 0.35) * 46, hy + Math.sin(a - 0.35) * 46];
  g.strokeStyle = '#fff'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx, ty); g.stroke();
  if (web) {
    // くもの巣: 棒の先と、頭のあいだ
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1;
    for (const k of [0.45, 0.7, 0.98]) { g.beginPath(); g.moveTo(11, -104); g.quadraticCurveTo((11 + hx + (tx - hx) * k) / 2, (-104 + hy + (ty - hy) * k) / 2 + 9, hx + (tx - hx) * k, hy + (ty - hy) * k); g.stroke(); }
  }
  g.restore();
}

const MOUTH = { a: [0.3, 0.34], o: [0.2, 0.3], e: [0.3, 0.2], u: [0.13, 0.15], i: [0.34, 0.11], n: [0.22, 0.03] };

/** 1人。v: { look, vowel, loud, bob, air, t } */
export function person(g, p, seat, L, v, candle) {
  const { x: sx, y: sy, r } = seat;
  const i = p.i;
  const mine = C.part[partOf(p.col)];
  const singing = sings(p) && v.air > 0;
  if (p.is === 'gone') {
    // 席に、楽譜だけ
    g.fillStyle = C.ink;
    g.save(); g.translate(sx, sy + r * 2.2); g.rotate(((i % 3) - 1) * 0.12); g.fillRect(-r * 0.8, -r * 0.24, r * 1.6, r * 0.5); g.restore();
    return;
  }
  const away = p.is === 'away';
  const dir = p.col < 3 ? -1 : 1;
  const step = away ? Math.min(1, (p.n + v.sub) / 6) : 0;
  const x = sx + dir * step * r * 1.5;
  const y = sy + step * r * 0.5 + (away ? Math.sin(v.t * 9) * r * 0.06 : 0) - (singing ? v.bob * r * 0.14 : 0);
  const nap = p.is === 'asleep';
  g.save();
  const numb = p.is === 'numb';
  const fell = p.is === 'fell';
  g.translate(x + (numb ? Math.sin(v.t * 34 + i) * r * 0.05 : 0), y);
  if (fell) {
    // 横に、ころん。はじめの1拍でたおれる
    const k = Math.min(1, (p.n + v.sub) * 1.6);
    g.translate(dir * r * 0.3 * k, r * 1.1 * k);
    g.rotate(dir * 1.25 * k);
  }
  // 服
  const coat = p.is === 'coat' || away;
  g.fillStyle = coat ? ['#3e5570', '#7a5a3a', '#555b49'][i % 3] : mine;
  g.beginPath(); g.moveTo(-r * 0.55, r * 0.75); g.quadraticCurveTo(-r * 1.25, r * 0.95, -r * 1.3, r * 2.7); g.lineTo(r * 1.3, r * 2.7); g.quadraticCurveTo(r * 1.25, r * 0.95, r * 0.55, r * 0.75); g.fill();
  if (coat) {
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = r * 0.08; g.beginPath(); g.moveTo(0, r); g.lineTo(0, r * 2.7); g.stroke();
    for (const k of [1.55, 2.1]) dot(g, r * 0.16, r * k, r * 0.09, '#fff');
  } else {
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-r * 0.62, r * 0.78); g.lineTo(0, r * 1.4); g.lineTo(r * 0.62, r * 0.78); g.fill();
    if (!candle) {
      // 楽譜
      g.fillStyle = C.ink; g.save(); g.translate(0, r * 2.02); g.transform(1, 0.1, 0, 1, 0, 0); g.fillRect(-r * 0.82, -r * 0.42, r * 0.8, r * 0.95); g.transform(1, -0.2, 0, 1, 0, 0); g.fillRect(r * 0.02, -r * 0.42, r * 0.8, r * 0.95); g.restore();
    }
  }
  // 頭
  if (nap) g.rotate(dir * 0.24);
  if (p.me) g.translate(0, -r * 0.1);
  const skin = SKIN[(i * 5 + 1) % 4];
  const hair = HAIR[(i * 7 + (p.i > 11 ? 2 : 0)) % 6];
  const style = (i * 5 + 2) % 7;
  const back = away && !(p.me);
  if (style === 1 || style === 4) { g.fillStyle = hair; g.beginPath(); g.roundRect(-r * 1.1, -r * 0.8, r * 2.2, r * (style === 1 ? 2 : 1.65), r * 0.7); g.fill(); }
  if (style === 5) { dot(g, 0, -r * 1.2, r * 0.42, hair); }
  if (style === 6) { dot(g, -r, -r * 0.35, r * 0.4, hair); dot(g, r, -r * 0.35, r * 0.4, hair); }
  dot(g, -r * 0.98, r * 0.1, r * 0.2, skin); dot(g, r * 0.98, r * 0.1, r * 0.2, skin);
  const blush = Math.max(0, Math.min(1, (0.3 - v.air) / 0.3));
  dot(g, 0, 0, r, skin);
  if (blush > 0) { g.globalAlpha = blush * 0.75; dot(g, 0, 0, r, '#f0583f'); g.globalAlpha = 1; }
  g.fillStyle = hair;
  if (back) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }
  else if (style === 0 || style === 5 || style === 6) { g.beginPath(); g.arc(0, 0, r * 1.02, Math.PI * 1.04, Math.PI * 1.96); g.quadraticCurveTo(0, -r * 0.1, -r * 1.0, -r * 0.13); g.fill(); }
  else if (style === 1 || style === 4) { g.beginPath(); g.arc(0, 0, r * 1.04, Math.PI * 0.98, Math.PI * 2.02); g.quadraticCurveTo(r * 0.5, -r * 0.6, r * 0.05, -r * 0.5); g.quadraticCurveTo(-r * 0.7, -r * 0.45, -r * 1.04, 0.06 * r); g.fill(); }
  else if (style === 2) { for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * r * 0.94, -r * 0.2, r * 0.2, r * 0.45, 0, 0, 7); g.fill(); } }
  else if (style === 3) { g.beginPath(); g.arc(0, 0, r * 1.02, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); g.fill(); g.fillRect(-r * 0.75, -r * 1.12, r * 1.3, r * 0.35); }
  if (!back) face(g, p, r, v, singing, nap, i, style);
  g.restore();
  // 首まき
  if (coat) { g.fillStyle = ['#d8453a', '#f3e2b8', '#4fb0a5'][i % 3]; round(g, x - r * 0.72, y + r * 0.74, r * 1.44, r * 0.42, r * 0.2); g.fill(); g.fillRect(x + r * 0.22, y + r * 0.95, r * 0.34, r * 0.8); }
  if (numb) zap(g, x, y, r, v.t, i);
  if (p.is === 'doze' || nap) bubble(g, x, y, r, nap ? 1 : Math.min(1, (p.n + v.sub) / 5) * 0.8, v.t, nap);
}
/** しびれた足: ひざの両がわに、黄色いいなずま */
function zap(g, x, y, r, t, i) {
  const on = Math.floor(t * 7 + i) % 2;
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const [w, col] of [[0.36, C.ink], [0.19, '#ffe14a']]) {
    g.strokeStyle = col; g.lineWidth = r * w;
    for (const k of [-1, 1]) {
      const [bx, by] = [x + k * r * (1.22 + on * 0.1), y + r * 0.95];
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + k * r * 0.26, by + r * 0.42); g.lineTo(bx - k * r * 0.08, by + r * 0.55); g.lineTo(bx + k * r * 0.2, by + r * 1.05); g.stroke();
    }
  }
}
function face(g, p, r, v, singing, nap, i, style) {
  const ex = Math.max(-1, Math.min(1, v.lookX)) * r * 0.1;
  const ey = Math.max(-1, Math.min(1, v.lookY)) * r * 0.08;
  g.strokeStyle = C.ink; g.fillStyle = C.ink; g.lineCap = 'round'; g.lineWidth = r * 0.1;
  const half = p.is === 'doze';
  for (const k of [-1, 1]) {
    const x = k * r * 0.38;
    if (p.is === 'numb' || p.is === 'fell') {
      // ぎゅっとつぶった目
      g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(x + k * r * 0.17, -r * 0.2); g.lineTo(x - k * r * 0.12, -r * 0.04); g.lineTo(x + k * r * 0.17, r * 0.12); g.stroke();
      continue;
    }
    if (nap || (half && p.n < 2)) { g.beginPath(); g.moveTo(x - r * 0.17, 0); g.quadraticCurveTo(x, r * 0.13, x + r * 0.17, 0); g.stroke(); continue; }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, -r * 0.05, r * 0.2, r * (p.me ? 0.27 : 0.22), 0, 0, 7); g.fill();
    dot(g, x + (p.lost ? k * r * 0.1 : ex), -r * 0.05 + (p.lost ? 0 : ey), r * 0.115, C.ink);
    if (half) { g.fillStyle = SKIN[(i * 5 + 1) % 4]; g.fillRect(x - r * 0.24, -r * 0.32, r * 0.48, r * 0.27); g.beginPath(); g.moveTo(x - r * 0.2, -r * 0.05); g.lineTo(x + r * 0.2, -r * 0.05); g.stroke(); }
    if (p.me || p.lost) { g.beginPath(); g.moveTo(x - r * 0.18, -r * 0.42 - (k > 0 ? r * 0.08 : 0)); g.lineTo(x + r * 0.18, -r * 0.42 - (k < 0 ? r * 0.08 : 0)); g.stroke(); }
  }
  if (i % 5 === 3) { g.strokeStyle = '#5a3c46'; g.lineWidth = r * 0.07; for (const k of [-1, 1]) { g.beginPath(); g.arc(k * r * 0.39, -r * 0.03, r * 0.3, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-r * 0.09, -r * 0.05); g.lineTo(r * 0.09, -r * 0.05); g.stroke(); }
  dot(g, -r * 0.62, r * 0.32, r * 0.13, 'rgba(240,96,72,.38)'); dot(g, r * 0.62, r * 0.32, r * 0.13, 'rgba(240,96,72,.38)');
  if (style === 2 && i > 5) { g.fillStyle = HAIR[2]; g.beginPath(); g.ellipse(0, r * 0.34, r * 0.34, r * 0.1, 0, 0, 7); g.fill(); }
  g.fillStyle = '#7d1f2d';
  let [w, h] = [0.16, 0.035];
  if (half && p.n < 3) [w, h] = [0.3, 0.42 * Math.min(1, 0.4 + v.sub)];
  else if (singing && v.vowel) { [w, h] = MOUTH[v.vowel]; h *= 0.6 + v.loud * 0.6; }
  else if (p.is === 'fell') [w, h] = [0.26, 0.24];
  else if (p.me) [w, h] = [0.1, 0.1];
  g.beginPath(); g.ellipse(0, r * 0.52, r * w, r * h, 0, 0, 7); g.fill();
  if (h > 0.16) { g.fillStyle = '#f08a7d'; g.beginPath(); g.ellipse(0, r * (0.52 + h * 0.55), r * w * 0.6, r * h * 0.36, 0, 0, 7); g.fill(); }
}
function bubble(g, x, y, r, k, t, nap) {
  const s = r * (0.16 + k * 0.5) * (1 + (nap ? Math.sin(t * 2.4) * 0.14 : 0));
  g.fillStyle = 'rgba(190,232,255,.82)'; g.strokeStyle = '#fff'; g.lineWidth = r * 0.08;
  g.beginPath(); g.arc(x + r * 0.2 + s * 0.75, y + r * 0.22, s, 0, 7); g.fill(); g.stroke();
  if (nap) { g.fillStyle = '#fff'; g.font = `900 ${r * 0.8}px sans-serif`; g.textAlign = 'center'; g.fillText('z', x + r * 0.95, y - r * (0.75 + ((t * 0.5) % 1) * 0.3)); }
}
function light(g, p, x, y, r, v) {
  const [cx, cy] = [x, y + r * 1.75];
  g.fillStyle = '#fff6df'; round(g, cx - r * 0.13, cy, r * 0.26, r * 0.95, r * 0.05); g.fill();
  if (p.is === 'dark') {
    g.strokeStyle = 'rgba(220,214,230,.7)'; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(cx, cy - r * 0.05);
    for (let k = 1; k < 6; k++) g.lineTo(cx + Math.sin(v.t * 3 + k + p.i) * r * 0.15, cy - r * 0.2 * k); g.stroke();
    return;
  }
  const lean = (Math.sin(v.t * 7 + p.i * 2) * 0.05 + v.wind * (0.3 + 0.12 * Math.sin(v.t * 30 + p.i))) * r;
  g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(cx - r * 0.17, cy - r * 0.05); g.quadraticCurveTo(cx - r * 0.2 + lean * 0.4, cy - r * 0.4, cx + lean, cy - r * (0.72 - v.wind * 0.25)); g.quadraticCurveTo(cx + r * 0.22 + lean * 0.4, cy - r * 0.35, cx + r * 0.17, cy - r * 0.05); g.fill();
  dot(g, cx + lean * 0.2, cy - r * 0.16, r * 0.1, '#fff');
}
/** ろうそくの会の暗さ: 火のまわりだけ、色が見える。暗さは小さな紙にかいて、上からかける */
let shade = null;
export function gloom(g, L, s, v) {
  const k = 0.25;
  const [w, h] = [Math.ceil(L.W * k), Math.ceil(L.foot * k)];
  if (!shade || shade.width !== w || shade.height !== h) shade = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const q = shade.getContext('2d');
  q.globalCompositeOperation = 'source-over';
  q.fillStyle = '#4a3a68';
  q.fillRect(0, 0, w, h);
  q.globalCompositeOperation = 'lighter';
  const lit = s.who.filter((p) => p.is !== 'dark' && p.is !== 'gone');
  for (const p of lit) {
    const { x, y, r } = L.seat(p.i);
    const R = r * (2.7 + Math.sin(v.t * 6 + p.i) * 0.1) * k;
    const c = q.createRadialGradient(x * k, (y + r * 0.9) * k, 0, x * k, (y + r * 0.9) * k, R);
    c.addColorStop(0, 'rgb(190,150,80)'); c.addColorStop(0.55, 'rgb(120,84,34)'); c.addColorStop(1, 'rgb(0,0,0)');
    q.fillStyle = c;
    q.fillRect(x * k - R, (y + r * 0.9) * k - R, R * 2, R * 2);
  }
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.drawImage(shade, 0, 0, L.W, L.foot);
  g.restore();
  for (const p of s.who) if (p.is !== 'gone') { const { x, y, r } = L.seat(p.i); light(g, p, x, y, r, { ...v, wind: v.windAt(p.col) }); }
}
export const ORDER = Array.from({ length: PEOPLE }, (_, i) => PEOPLE - 1 - i);

/** 自分の指揮の図: 横は本当にかかった時間、たては18人。歌っていた所に色。 */
export function chart(g, x, y, w, h, s) {
  const total = s.gaps.reduce((a, b) => a + b, 0) || 1;
  const cell = h / PEOPLE;
  let at = x;
  g.fillStyle = '#1c0b21';
  g.fillRect(x, y, w, h);
  s.rows.forEach((row, k) => {
    const wide = (s.gaps[k] / total) * w;
    const held = k === s.rows.length - 1;
    for (let i = 0; i < PEOPLE; i++) {
      const v = held ? row[i] * Math.min(1, s.limit[i] / s.gaps[k]) : row[i];
      if (v <= 0) continue;
      const order = (i % COLS) * 3 + Math.floor(i / COLS);
      g.fillStyle = C.part[partOf(i % COLS)];
      g.fillRect(at, y + order * cell + cell * 0.1, Math.max(0.6, wide * v - (held ? 0 : Math.min(1.2, wide * 0.14))), cell * 0.8);
    }
    at += wide;
  });
}
