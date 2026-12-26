/* 帰り道を、真上から。色はポスターのもの: ぶどう酒色の夜、生クリーム、いちご、鈴の金。1cm が1。 */
import { WIDE, lightOf } from './logic.js';
export const WINE = '#5b1730';
export const DEEP = '#3c0f22';
export const CREAM = '#fff3df';
export const RED = '#e2333f';
export const GOLD = '#ffc23d';
const COAT = ['#d9a441', '#7f9f8f', '#c9b8a5', '#b9543f', '#8d86b8', '#e7dccb', '#6f8fb0'];
const HAIR = ['#2b1a1c', '#4b2d22', '#251c2b', '#7a5a43'];
const TAU = Math.PI * 2;
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
function oval(c, x, y, rx, ry, f, a = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU); c.fill(); }
function box(c, x, y, w, h, r, f) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

/* 道の両がわ。晩ごとに、ちがう町 */
const SIDE = {
  shoten: { road: '#74304a', joint: '#682840', glow: '#ffb65c' },
  kosaten: { road: '#653049', joint: '#592740', glow: '#ffd08a' },
  yokocho: { road: '#7b2c3e', joint: '#6d2334', glow: '#ff7a4a' },
  dote: { road: '#7a5160', joint: '#704757', glow: '#ffd9a0' },
  saka: { road: '#846477', joint: '#77586b', glow: '#ffd9a0' },
};
const sideOf = (ev) => SIDE[ev.id] ?? Object.values(SIDE)[(ev.no ?? 0) % 5];

/** `v`: { w, h, s（1cm の画素）, cx, cy, y0（人のいる道のり） } */
export function street(c, g, v, t) {
  const sd = sideOf(g.ev);
  const kind = SIDE[g.ev.id] ? g.ev.id : Object.keys(SIDE)[(g.ev.no ?? 0) % 5];
  const top = v.y0 + v.cy / v.s + 60;
  const low = v.y0 - (v.h - v.cy) / v.s - 60;
  const wide = v.w / v.s;
  c.fillStyle = DEEP;
  c.fillRect(0, 0, v.w, v.h);
  c.save();
  c.translate(v.cx, v.cy + v.y0 * v.s);
  c.scale(v.s, v.s);
  const Y = (y) => -y;
  const half = WIDE / 2;
  // 道
  c.fillStyle = sd.road;
  c.fillRect(-half, Y(top), WIDE, top - low);
  c.strokeStyle = sd.joint;
  c.lineWidth = 2;
  if (kind === 'dote') {
    for (let i = Math.floor(low / 46); i < top / 46; i++) oval(c, (hash(i) - 0.5) * 260, Y(i * 46), 5 + hash(i + 9) * 9, 3, sd.joint);
  } else {
    for (let i = Math.floor(low / 50); i < top / 50; i++) {
      c.beginPath(); c.moveTo(-half, Y(i * 50)); c.lineTo(half, Y(i * 50));
      for (let x = -half + (i % 2 ? 37 : 0); x < half; x += 75) { c.moveTo(x, Y(i * 50)); c.lineTo(x, Y(i * 50 + 50)); }
      c.stroke();
    }
  }
  // はしに寄せた雪
  for (const s of [-1, 1]) {
    c.fillStyle = CREAM;
    c.beginPath();
    c.moveTo(s * (half + 40), Y(low));
    for (let y = Math.floor(low / 24) * 24; y <= top + 24; y += 24) c.lineTo(s * (half - 6 - hash(y * 0.7 + s) * 15), Y(y));
    c.lineTo(s * (half + 40), Y(top));
    c.fill();
  }
  // 店の明かりが、道にのびる
  for (let i = Math.floor(low / 210) - 1; i < top / 210 + 1; i++) for (const s of [-1, 1]) {
    if (hash(i * 3 + s) < 0.32) continue;
    const y = i * 210 + 105;
    const f = c.createRadialGradient(s * half, Y(y), 8, s * half, Y(y), 135);
    f.addColorStop(0, `${sd.glow}88`); f.addColorStop(1, `${sd.glow}00`);
    c.fillStyle = f;
    c.fillRect(s > 0 ? half - 140 : -half - 10, Y(y + 140), 150, 280);
  }
  for (const i of g.ice) {
    oval(c, i.x, Y(i.y), i.rx, i.ry, '#b9a5c0');
    oval(c, i.x - 3, Y(i.y) - 3, i.rx * 0.9, i.ry * 0.88, '#d5c6da');
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round';
    for (const [a, b, l] of [[-0.4, -0.35, 0.34], [-0.22, -0.12, 0.2], [0.16, 0.3, 0.3]]) { c.beginPath(); c.moveTo(i.x + a * i.rx, Y(i.y) + (b + l / 2) * i.ry); c.lineTo(i.x + (a + l) * i.rx, Y(i.y) + (b - l / 2) * i.ry); c.stroke(); }
  }
  // 横切る車道と、信号の線
  for (const b of g.bands) {
    if (b.y > top + 60 || b.y + b.h < low) continue;
    c.fillStyle = '#3f1a2c';
    c.fillRect(-wide, Y(b.y + b.h), wide * 2, b.h);
    c.fillStyle = CREAM;
    for (let x = -half + 12; x < half - 20; x += 46) c.fillRect(x, Y(b.y + b.h - 16), 25, b.h - 32);
    const l = lightOf(b, g.t);
    const n = Math.ceil(l.left);
    const f = l.red ? '#ff4a4a' : '#6fe0a8';
    const y = b.y - 12;
    c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = DEEP;
    c.beginPath(); c.moveTo(-half + 14, Y(y)); c.lineTo(half - 14, Y(y)); c.stroke();
    // 線の長さが、のこりの秒
    const len = (half - 14) * (l.left / 7.5);
    c.strokeStyle = f; c.beginPath(); c.moveTo(-len, Y(y)); c.lineTo(len, Y(y)); c.stroke();
    if (l.red) cars(c, b, t, wide, Y);
    for (const s of [-1, 1]) lamp(c, s * (half + 2), Y(y + 6), l.red, n);
  }
  if (g.ev.len < top + 60) door(c, g, Y);
  shop(c, Y, low);
  const seen = (o) => o.y > low && o.y < Math.min(top, g.ev.len + 20); // nobody walks behind the door
  c.lineCap = 'round';
  for (const o of g.things) if (seen(o)) recoil(c, o, Y(o.y), g.t, 5, () => thing(c, o, Y(o.y)));
  for (const o of [...g.people].filter(seen).sort((a, b) => b.y - a.y)) recoil(c, o, Y(o.y), g.t, 15, () => (o.k === 'dog' ? dog(c, o, Y(o.y), t) : o.k === 'sway' ? drunk(c, o, Y, g.t) : person(c, o, Y(o.y), t)));
  for (let i = Math.floor(low / 190) - 1; i < top / 190 + 1; i++) for (const s of [-1, 1]) {
    const y = i * 190 + 95;
    if (!g.bands.some((b) => y > b.y - 95 && y < b.y + b.h + 95)) house(c, kind, s, i, half, Y(y));
  }
  c.restore();
}
/** ぶつかられた相手は、はじかれて、よろける（絵だけ。居場所は 変わらない） */
function recoil(c, o, y, t, far, draw) {
  const a = t - (o.hit ?? -9);
  if (!o.hn || a < 0 || a > 0.7) { draw(); return; }
  const k = Math.sin(Math.min(1, a / 0.7) * Math.PI) * (1 - a * 0.6);
  c.save();
  c.translate(o.x + o.hn[0] * far * k, y - o.hn[1] * far * k);
  c.rotate(Math.sin(a * 30) * 0.28 * (1 - a / 0.7));
  c.translate(-o.x, -y);
  draw();
  c.restore();
  // おどろいた しるし
  c.strokeStyle = CREAM; c.lineWidth = 4; c.lineCap = 'round';
  const x = o.x + o.hn[0] * far * k;
  const top = y - o.hn[1] * far * k - (o.r ?? 20) - 6;
  for (const s of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + s * 9, top - (s ? 0 : 3)); c.lineTo(x + s * 16, top - 12 - (s ? 0 : 6)); c.stroke(); }
}
function lamp(c, x, y, red, n) {
  box(c, x - 15, y - 30, 30, 54, 7, DEEP);
  oval(c, x, y - 16, 9, 9, red ? '#ff4a4a' : '#6b2a3c');
  oval(c, x, y + 8, 9, 9, red ? '#2f4a40' : '#6fe0a8');
  c.fillStyle = DEEP; c.font = '700 13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(n, x, y + (red ? -15 : 9));
}
function cars(c, b, t, wide, Y) {
  for (let i = 0; i < 2; i++) {
    const dir = i ? 1 : -1;
    const span = wide + 700;
    const x = dir * (((t * 560 + i * 420) % span) - span / 2);
    const y = Y(b.y + b.h * (i ? 0.27 : 0.73));
    c.save(); c.translate(x, y); c.scale(dir, 1);
    const f = c.createLinearGradient(90, 0, 330, 0); f.addColorStop(0, '#ffe7a999'); f.addColorStop(1, '#ffe7a900');
    c.fillStyle = f; c.beginPath(); c.moveTo(95, -28); c.lineTo(330, -66); c.lineTo(330, 66); c.lineTo(95, 28); c.fill();
    box(c, -105, -45, 205, 90, 24, i ? '#e7dccb' : '#c98b2e');
    box(c, -62, -36, 112, 72, 14, '#2b0f1c'); box(c, -40, -33, 62, 66, 8, i ? '#fff3df' : '#dba047');
    c.restore();
  }
}
function house(c, kind, s, i, half, y) {
  const r = hash(i * 5 + s * 2);
  c.save();
  c.translate(s * (half + 14), y);
  c.scale(s, 1);
  const roof = ['#8f3a4c', '#a5523f', '#6e4560', '#93684a'][Math.floor(r * 4)];
  if (kind === 'dote') {
    // 土手の木
    if (r < 0.75) { oval(c, 62, 14, 58, 54, '#2a0b18'); oval(c, 60, 0, 54, 50, '#54705f'); for (let k = 0; k < 6; k++) oval(c, 60 + Math.cos(k * 1.05 + r * 6) * 27, Math.sin(k * 1.05 + r * 6) * 25 - 3, 17, 15, CREAM); }
    c.restore(); return;
  }
  if (kind === 'saka') {
    for (let k = -2; k < 3; k++) box(c, 2, k * 38 - 17, 32, 34, 8, k % 2 ? '#7b5468' : '#8b6377');
    box(c, 38, -92, 400, 184, 10, '#4e2336'); box(c, 60, -80, 380, 160, 8, CREAM); box(c, 60, -4, 380, 8, 0, '#e6d2c2');
    c.restore(); return;
  }
  box(c, 4, -92, 420, 184, 6, '#2a0b18');
  box(c, 30, -92, 400, 176, 6, roof);
  box(c, 74, -84, 360, 158, 10, CREAM);
  // 屋根のみね、天窓、えんとつ
  box(c, 74, -5, 360, 7, 0, '#e6d2c2');
  if (r > 0.35) { box(c, 128 + r * 60, -62, 46, 34, 4, '#8a4a3c'); box(c, 132 + r * 60, -58, 38, 26, 2, '#ffd27a'); }
  if (r < 0.7) { box(c, 236 - r * 60, 24, 30, 30, 3, '#8f3a4c'); box(c, 242 - r * 60, 30, 18, 18, 2, '#2a0b18'); }
  if (kind === 'yokocho') {
    box(c, 4, -70, 26, 134, 3, '#24344f');
    c.fillStyle = CREAM; for (let k = 0; k < 4; k++) c.fillRect(4, -40 + k * 33, 26, 3);
    oval(c, -4, -82, 17, 13, '#7d1420'); oval(c, -4, -84, 15, 12, '#ff5a3d'); oval(c, -4, -85, 7, 6, '#ffd27a');
  } else {
    const a = ['#e2333f', '#3f7f6d', '#e39a2d'][Math.floor(r * 3)];
    for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? CREAM : a; c.fillRect(-10, -78 + k * 19.5, 42, 19.5); oval(c, -10, -68.2 + k * 19.5, 7, 9.7, k % 2 ? CREAM : a); }
  }
  c.restore();
}
function door(c, g, Y) {
  const y = Y(g.ev.len + 60);
  c.fillStyle = '#2a0b18'; c.fillRect(-WIDE, y - 900, WIDE * 2, 900);
  box(c, -WIDE / 2, y - 60, WIDE, 60, 0, CREAM);
  const f = c.createRadialGradient(0, y, 20, 0, y, 210);
  f.addColorStop(0, '#ffd88cee'); f.addColorStop(1, '#ffd88c00'); c.fillStyle = f; c.fillRect(-210, y - 40, 420, 260);
  box(c, -58, y - 14, 116, 22, 3, '#a5523f'); box(c, -44, y + 14, 88, 40, 6, '#d9a441'); box(c, -38, y + 20, 76, 28, 4, '#8b6a24');
  // 戸のわ
  c.strokeStyle = '#4f7a5c'; c.lineWidth = 12; c.beginPath(); c.arc(0, y - 16, 20, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) oval(c, Math.cos(i * 1.05) * 20, y - 16 + Math.sin(i * 1.05) * 20, 3.4, 3.4, RED);
}
function shop(c, Y, low) {
  if (low > 0) return;
  const y = Y(-46);
  c.fillStyle = '#2a0b18'; c.fillRect(-WIDE, y, WIDE * 2, 900);
  for (let k = 0; k < 12; k++) { c.fillStyle = k % 2 ? CREAM : RED; c.fillRect(-WIDE / 2 + k * 25, y - 8, 25, 52); oval(c, -WIDE / 2 + 12.5 + k * 25, y - 8, 12.5, 9, k % 2 ? CREAM : RED); }
}
function thing(c, o, y) {
  c.save(); c.translate(o.x, y);
  oval(c, 4, 7, 25, 22, '#2a0b1866');
  if (o.k === 'kanban') { c.rotate(-0.2); box(c, -21, -17, 42, 34, 3, '#7a4a2a'); box(c, -17, -13, 34, 11, 2, CREAM); box(c, -17, 2, 34, 11, 2, CREAM); }
  else if (o.k === 'bike') { c.rotate(0.35); c.strokeStyle = '#1f0a14'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -36); c.lineTo(0, 36); c.stroke(); c.strokeStyle = '#7fb0a0'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, 20); c.moveTo(-17, -17); c.lineTo(17, -17); c.stroke(); box(c, -11, -36, 22, 16, 3, '#d8c3a8'); box(c, -6, 9, 12, 15, 6, '#1f0a14'); }
  else if (o.k === 'yuki') { oval(c, 0, 0, 27, 24, '#e6d2c2'); oval(c, -3, -4, 21, 18, CREAM); oval(c, -4, -8, 13, 11, '#fff'); oval(c, -9, -11, 2, 2, DEEP); oval(c, 0, -13, 2, 2, DEEP); c.fillStyle = '#ef8a3c'; c.beginPath(); c.moveTo(-6, -8); c.lineTo(-2, -8); c.lineTo(-5, 0); c.fill(); }
  else { box(c, -23, -23, 46, 46, 8, '#a5523f'); oval(c, 0, 0, 24, 24, '#4d7059'); for (let i = 0; i < 7; i++) oval(c, Math.cos(i * 0.9) * 13, Math.sin(i * 0.9) * 13, 7, 7, i % 2 ? '#76997c' : '#64896c'); for (let i = 0; i < 5; i++) oval(c, Math.cos(i * 1.26 + 0.5) * 11, Math.sin(i * 1.26 + 0.5) * 11, 3, 3, GOLD); }
  c.restore();
}
/** 上から見た人。行く向きが頭の前 */
function person(c, o, y, t) {
  const kid = o.k === 'kid';
  const v = Math.hypot(o.vx, o.vy);
  const a = v > 6 ? Math.atan2(o.vx, o.vy) : o.k === 'kid' ? (o.x < 0 ? 1.57 : -1.57) : 3.14;
  c.save(); c.translate(o.x, y);
  oval(c, 5, 8, o.r * 1.15, o.r * 0.95, '#2a0b1866');
  c.rotate(a);
  const z = o.r / 21;
  c.scale(z, z);
  const st = Math.sin(t * (kid ? 15 : 7.5) + o.ph) * Math.min(1, v / 40);
  const coat = COAT[o.coat % COAT.length];
  box(c, -12, -9 - st * 13, 9, 17, 4, '#22101a'); box(c, 3, -9 + st * 13, 9, 17, 4, '#22101a');
  if (o.k === 'owner') { c.strokeStyle = coat; c.lineWidth = 8; c.beginPath(); c.moveTo(14, 0); c.lineTo(18, -16); c.stroke(); }
  oval(c, 0, 0, 23, 13, coat); oval(c, -18, 2 - st * 6, 7, 9, coat); oval(c, 18, 2 + st * 6, 7, 9, coat);
  box(c, -11, -11, 22, 15, 7, kid ? GOLD : o.coat % 2 ? '#f0d9c0' : '#a3283a');
  oval(c, 0, -2, 11, 12, HAIR[o.coat % 4]);
  if (o.coat % 3 === 0 || kid) { oval(c, 0, -1, 12, 12, kid ? '#e2333f' : '#f0e2cf'); oval(c, 0, 0, 5, 5, kid ? '#fff3df' : '#c9b8a5'); }
  else { c.strokeStyle = '#ffffff22'; c.lineWidth = 3; c.beginPath(); c.arc(-2, -4, 6, 3.4, 5); c.stroke(); }
  c.restore();
}
/**
 * よっぱらい。頭に まいた ネクタイ、手に ぶらさげた すしの 折りづめ、うしろに 千鳥足の 足あと。
 * 体は、これから 行くほうへ 先に かたむく（動きは logic.js と同じ式を、すこし先の時刻で読むだけ）。
 */
function drunk(c, o, Y, t) {
  const at = (s) => o.mid + Math.sin(s * o.w + o.ph) * o.wide; // 足が 向かう先
  // 足あと。歩いてきたほう（上）に、のこる
  const beat = 0.3;
  for (let i = Math.floor(t / beat) - 1, n = 0; n < 8; i--, n++) {
    const ago = t - i * beat;
    const side = i % 2 ? 1 : -1;
    c.globalAlpha = 0.75 * (1 - n / 9);
    oval(c, at(i * beat - 0.25) + side * 9, Y(o.y - o.vy * ago) + 6, 5, 8.5, CREAM, Math.cos((i * beat - 0.25) * o.w + o.ph) * -0.6 + side * 0.25);
  }
  c.globalAlpha = 1;
  const lean = Math.max(-1, Math.min(1, (at(t + 0.55) - o.x) / 38));
  const step = Math.sin(t * 6.5 + o.ph);
  c.save(); c.translate(o.x, Y(o.y));
  oval(c, 5 + lean * 8, 9, 27, 21, '#2a0b1866');
  // 足は こうさ する。体より おくれる
  box(c, -13 + step * 7, -2 + step * 9, 10, 17, 4, '#22101a'); box(c, 3 + step * 7, -2 - step * 9, 10, 17, 4, '#22101a');
  // 上半身は、大きく かたむく
  c.translate(lean * 15, Math.abs(lean) * 2);
  c.rotate(lean * 0.5);
  const suit = '#8794a8';
  oval(c, -23, 1 - lean * 7, 8, 11, suit, 0.5); oval(c, 23, 1 + lean * 7, 8, 11, suit, -0.5);
  oval(c, 0, 0, 25, 14, suit);
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-10, 4); c.lineTo(10, 4); c.lineTo(0, 15); c.fill();
  // まっかな顔が、下から のぞく
  oval(c, 0, 5, 12.5, 11, '#f7b49a');
  oval(c, -7, 10, 4, 3, '#ef4f55'); oval(c, 7, 10, 4, 3, '#ef4f55'); oval(c, 0, 13.5, 3.6, 3.2, '#d8303c');
  oval(c, 0, -2, 13, 11.5, HAIR[o.coat % 4]);
  // 頭の ネクタイ。はちまきに して、太い先と 細い先を たらす
  const flap = Math.sin(t * 9 + o.ph) * 0.16;
  c.strokeStyle = '#3f86e0'; c.lineWidth = 6; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(0, 5, 13, 0); c.stroke();
  const k = lean > 0 ? -1 : 1; // かたむいたのと 反対へ なびく
  for (const [a, len, wide] of [[0.15, 30, 6.5], [-0.55, 22, 3.5]]) {
    c.save(); c.translate(k * 12, 0); c.scale(k, 1); c.rotate(a + flap);
    c.fillStyle = '#3f86e0'; c.beginPath(); c.moveTo(0, -2.5); c.lineTo(len - 6, -wide); c.lineTo(len + 3, 0); c.lineTo(len - 6, wide); c.lineTo(0, 2.5); c.fill();
    c.strokeStyle = CREAM; c.lineWidth = 2; for (let x = 9; x < len - 4; x += 7) { c.beginPath(); c.moveTo(x, -wide * 0.65); c.lineTo(x + 3, wide * 0.65); c.stroke(); }
    c.restore();
  }
  oval(c, k * 12, 0, 4, 4, '#2f6fc4');
  c.restore();
  // すしの 折りづめ。手から ひもで ぶらさがり、体と 反対へ ふれる
  const hand = { x: o.x + lean * 15 - k * 25, y: Y(o.y) + 5 };
  const bx = hand.x - k * 8 - lean * 8 + Math.sin(t * 5 + o.ph) * 4;
  const by = hand.y + 22;
  c.strokeStyle = CREAM; c.lineWidth = 1.8; c.beginPath(); c.moveTo(bx - 9, by - 7); c.lineTo(hand.x, hand.y); c.lineTo(bx + 9, by - 7); c.stroke();
  oval(c, hand.x, hand.y, 4.5, 4.5, '#f7b49a');
  box(c, bx - 14, by - 7, 28, 17, 2, '#6b4222'); box(c, bx - 14, by - 10, 28, 17, 2, '#d9a466');
  c.strokeStyle = '#4a2c16'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx - 14, by - 6); c.lineTo(bx + 14, by + 3); c.moveTo(bx + 14, by - 6); c.lineTo(bx - 14, by + 3); c.stroke();
  oval(c, bx, by - 1.5, 5, 5, '#2f7d55');
}
function dog(c, o, y, t) {
  const oy = y + (o.y - o.of.y);
  c.strokeStyle = GOLD; c.lineWidth = 2.5; c.beginPath(); c.moveTo(o.of.x, oy + 14); c.quadraticCurveTo((o.of.x + o.x) / 2 + 8, (oy + y) / 2 + 12, o.x, y); c.stroke();
  const v = Math.hypot(o.vx, o.vy);
  if (v > 4) o.face = Math.atan2(o.vx, o.vy);
  c.save(); c.translate(o.x, y); oval(c, 3, 6, 13, 16, '#2a0b1866'); c.rotate(o.face ?? 3.14);
  const f = ['#f4e4cc', '#b9793f', '#4a2a22'][o.coat];
  c.strokeStyle = f; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(Math.sin(t * 16) * 9, 22, Math.sin(t * 16) * 13, 27); c.stroke();
  oval(c, 0, 4, 10, 16, f); oval(c, 0, -14, 9, 10, f); oval(c, -8, -12, 4, 7, '#7a4a2a', 0.4); oval(c, 8, -12, 4, 7, '#7a4a2a', -0.4); oval(c, 0, -23, 3, 2.4, '#22101a'); box(c, -8, -8, 16, 4, 2, RED);
  c.restore();
}
/** あなた。両手で箱を持つ。`shake` は鈴のゆれ、`slip` は箱の中の音 */
export function me(c, g, v, t, shake, sw = { x: 0, y: 0 }) {
  c.save();
  c.translate(v.cx + g.x * v.s, v.cy);
  c.scale(v.s, v.s);
  const sp = Math.hypot(g.vx, g.vy);
  const st = Math.sin(t * 8.5) * Math.min(1, sp / 50);
  const lean = Math.max(-0.3, Math.min(0.3, g.vx / 420));
  oval(c, 5, 4, 25, 42, '#2a0b1855');
  c.rotate(lean);
  box(c, -12, -8 - st * 14, 10, 19, 4, '#22101a'); box(c, 2, -8 + st * 14, 10, 19, 4, '#22101a');
  c.strokeStyle = '#2f5d52'; c.lineWidth = 11; c.lineCap = 'round';
  // 腕は、ゆれる箱に ついていく
  c.beginPath(); c.moveTo(-17, 0); c.lineTo(-20 + sw.x * 0.7, -22 + sw.y * 0.7); c.moveTo(17, 0); c.lineTo(20 + sw.x * 0.7, -22 + sw.y * 0.7); c.stroke();
  oval(c, 0, 1, 24, 14, '#2f5d52'); box(c, -12, -8, 24, 16, 8, '#f4e4cc'); oval(c, 0, 1, 11.5, 12, '#2b1a1c'); c.fillStyle = '#2b1a1c'; c.beginPath(); c.ellipse(0, 11, 4, 8, 0, 0, TAU); c.fill();
  // 箱
  // ゆれた先の 箱と、とり残される影
  const far = Math.hypot(sw.x, sw.y);
  if (far > 2) oval(c, 0, -35, 22, 22, '#2a0b1844');
  c.save(); c.translate(sw.x, -35 + sw.y); c.rotate(Math.max(-0.55, Math.min(0.55, sw.x / 22 + sw.y * (sw.x < 0 ? -1 : 1) * 0.006)));
  // リボンの はしは、おくれて なびく
  c.strokeStyle = RED; c.lineWidth = 3.4; c.lineCap = 'round';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(s * 14 - sw.x * 0.5, 10 - sw.y * 0.4, s * 17 - sw.x * 1.5, 20 - sw.y * 1.2); c.stroke(); }
  box(c, -20, -20, 40, 40, 3, '#e9d8c6'); box(c, -20, -21.5, 40, 38, 3, '#fffaf0');
  c.fillStyle = RED; c.fillRect(-3, -21.5, 6, 38); c.fillRect(-20, -5.5, 40, 6);
  oval(c, -7, -5, 7.5, 4.4, '#c21f2d', 0.45); oval(c, 7, -5, 7.5, 4.4, '#c21f2d', -0.45); oval(c, 0, -3, 3, 3, RED);
  const w = Math.sin(t * 42) * shake * 3.4;
  oval(c, w, 3.4, 4.8, 4.8, '#9d6a10'); oval(c, w, 2.8, 4.6, 4.6, GOLD); c.fillStyle = '#8a5a0c'; c.fillRect(w - 0.8, 3, 1.6, 4);
  oval(c, -20.5, 2, 4, 6, '#e8b795'); oval(c, 20.5, 2, 4, 6, '#e8b795');
  if (shake > 0.12) { c.strokeStyle = GOLD; c.lineWidth = 2.6; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(0, 2, 29 + i * 8, s > 0 ? -0.35 * shake - 0.12 : Math.PI - 0.35 * shake - 0.12, s > 0 ? 0.35 * shake + 0.12 : Math.PI + 0.35 * shake + 0.12); c.stroke(); } }
  c.restore();
  c.restore();
}
export function flakes(c, v, t, n = 46) {
  c.fillStyle = '#fff3dfcc';
  for (let i = 0; i < n; i++) {
    const z = 0.5 + hash(i) * 1;
    const x = (hash(i + 50) * v.w + Math.sin(t * 0.7 + i) * 16 + t * 9 * z) % v.w;
    const y = (hash(i + 90) * v.h + t * 46 * z + v.y0 * v.s * 0.0) % v.h;
    c.beginPath(); c.arc(x, y, 1.1 + z * 1.2, 0, TAU); c.fill();
  }
}
