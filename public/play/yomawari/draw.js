/*
 * 「夜回り」の絵。ポスターと同じ、4色の版画。
 * 町は2枚ある。外は白い雪の町、いま打てば届く輪の中は、紺に裏返った町。
 */
import { H, ROUTE, SLOTS, W } from './logic.js';

export const PAPER = '#f3f5f9';
export const NAVY = '#14204a';
export const BLUE = '#3a4f96';
export const PALE = '#a9b6d6';
export const WOOD = '#df9c4c';
export const WOOD2 = '#8f4f1f';
export const RED = '#f4502a';
export const CREAM = '#fbe3b4';
const GREEN = '#2c7a58';
export const SANS = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic UI",Meiryo,sans-serif';
/** 外（雪）と、輪の中（音）。 */
const OUT = { ground: PAPER, road: '#dfe5f1', dash: '#b9c4de', wall: NAVY, line: NAVY, roof: PAPER, win: '#31437f', bar: PAPER, ink: NAVY };
const IN = { ground: NAVY, road: '#24346d', dash: '#4a5fa8', wall: '#dfe5f1', line: NAVY, roof: PAPER, win: '#6d80bd', bar: NAVY, ink: PAPER };
export const modes = [OUT, IN];

/** 画面の上の位置。横長の画面では、町を寝かせる（家は立ったまま）。 */
export const at = (v, x, y) => (v.sw ? [v.ox + y * v.s, v.oy + x * v.s] : [v.ox + x * v.s, v.oy + y * v.s]);
export function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
/** 決まった並びの、ばらつき。 */
const wob = (i, k = 1) => (((i * 127.1 + k * 311.7) % 97) / 97) * 2 - 1;

function poly(c, pts) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
/** 彫刻刀のひと彫り（両はしの細い線）。 */
export function cut(c, x, y, a, len, wide) {
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + (ux * len) / 2 - uy * wide, y + (uy * len) / 2 + ux * wide, x + ux * len, y + uy * len);
  c.quadraticCurveTo(x + (ux * len) / 2 + uy * wide, y + (uy * len) / 2 - ux * wide, x, y);
  c.fill();
}

/* ---- 動かない町（大きさが変わるときだけ、かき直す） ---- */
export function town(c, v, m) {
  c.fillStyle = m.ground;
  c.fillRect(0, 0, v.w, v.h);
  // 地面の彫りあと
  c.fillStyle = m.dash;
  const step = 17 * v.s;
  let n = 0;
  for (let y = step / 2; y < v.h; y += step)
    for (let x = step / 2; x < v.w; x += step) {
      n++;
      if (n % 3 === 0) continue;
      cut(c, x + wob(n) * step * 0.45, y + wob(n, 2) * step * 0.45, -1.15, (3 + wob(n, 3)) * v.s, 0.5 * v.s);
    }
  // 道
  const pts = ROUTE.map((p) => at(v, p.x, p.y));
  c.lineJoin = 'round';
  c.strokeStyle = m.road;
  c.lineWidth = 25 * v.s;
  poly(c, pts);
  c.stroke();
  // 町の外へ出る道
  c.lineCap = 'butt';
  for (const [a, b] of [[ROUTE[0], [75, 900]], [ROUTE[3], [225, 900]], [ROUTE[1], [75, -500]], [ROUTE[2], [225, -500]]]) {
    c.beginPath();
    c.moveTo(...at(v, a.x, a.y));
    c.lineTo(...at(v, ...b));
    c.stroke();
  }
  // 道ばたの雪の彫りあと
  c.fillStyle = m.ground;
  for (const a of [75, 225])
    for (const q of [-1, 1])
      for (let y = -480, k = 0; y < 880; y += 9, k++) {
        const [X, Y] = at(v, a + q * 12.5, y);
        cut(c, X, Y, (v.sw ? 0 : 1.57) + wob(k + a) * 0.16, 11 * v.s, (0.9 + wob(k, 4) * 0.7) * v.s);
      }
  // 木
  const trees = [[150, 159], [150, 241], [4, 77], [296, 159], [2, 241], [298, 323], [150, 36], [150, 364]];
  trees.forEach(([x, y], i) => {
    const [X, Y] = at(v, x, y);
    pine(c, X, Y + 8 * v.s, v.s * (0.85 + wob(i) * 0.15), m);
  });
}
function pine(c, x, y, s, m) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = m === OUT ? NAVY : '#dfe5f1';
  c.fillRect(-1.6, -4, 3.2, 6);
  for (const [w, top, bot] of [[11, -16, -3], [8.5, -24, -11], [6, -31, -19]]) poly(c, [[-w, bot], [0, top], [w, bot]]), c.fill();
  c.fillStyle = m === OUT ? PAPER : NAVY;
  cut(c, -6, -7, -0.9, 7, 0.9);
  cut(c, 1, -6, -1.2, 8, 0.8);
  cut(c, -2, -15, -1.0, 7, 0.8);
  c.restore();
}

/* ---- 家と、住んでいる人 ---- */
function windowBox(c, x, y, w, h, fill, bar) {
  c.fillStyle = bar;
  c.fillRect(x - 1.6, y - 1.6, w + 3.2, h + 3.2);
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}
function roof(c, m, wide, top, low, i) {
  // 雪をかぶった屋根
  poly(c, [[-wide - 1, low], [-wide + 9, top], [wide - 9, top], [wide + 1, low]]);
  c.fillStyle = m.line;
  c.fill();
  c.beginPath();
  c.moveTo(-wide + 1, low - 3);
  c.quadraticCurveTo(-wide + 4, top + 1, -wide + 11, top - 3);
  c.quadraticCurveTo(0, top - 5.5, wide - 11, top - 3);
  c.quadraticCurveTo(wide - 4, top + 1, wide - 1, low - 3);
  c.quadraticCurveTo(wide * 0.55, low - 5.5 + wob(i), wide * 0.2, low - 2.6);
  c.quadraticCurveTo(-wide * 0.25, low - 6 + wob(i, 2), -wide * 0.55, low - 2.8);
  c.quadraticCurveTo(-wide * 0.8, low - 1.5, -wide + 1, low - 3);
  c.fillStyle = m.roof;
  c.fill();
  c.strokeStyle = m.line;
  c.lineWidth = 1.5;
  c.stroke();
}
/** 三角の屋根（妻入り）。 */
function gable(c, m, wide, i) {
  poly(c, [[-wide - 2, -4], [0, -31], [wide + 2, -4], [wide - 5, -4], [0, -22], [-wide + 5, -4]]);
  c.fillStyle = m.line;
  c.fill();
  c.beginPath();
  c.moveTo(-wide - 1, -5.5);
  c.quadraticCurveTo(-wide * 0.45, -24 + wob(i), 0, -33.5);
  c.quadraticCurveTo(wide * 0.45, -24 + wob(i, 2), wide + 1, -5.5);
  c.quadraticCurveTo(wide * 0.62, -10, wide * 0.45, -14);
  c.quadraticCurveTo(wide * 0.16, -21, 0, -25);
  c.quadraticCurveTo(-wide * 0.2, -20, -wide * 0.45, -14);
  c.quadraticCurveTo(-wide * 0.7, -9, -wide - 1, -5.5);
  c.fillStyle = m.roof;
  c.fill();
  c.strokeStyle = m.line;
  c.lineWidth = 1.5;
  c.stroke();
}
const SHAPE = [0, 1, 2, 0, 3, 2, 0, 1, 3, 0, 0, 3, 1, 0, 2, 1, 0, 2, 0, 1];
/** 家。i で形が変わる。窓の中は look がかく。 */
function house(c, m, i, wall, look) {
  const shape = SHAPE[i % 20]; // 0 ふつう、1 三角の屋根、2 二階だて、3 えんとつ
  const wide = 25 + (i % 3);
  const w = m === OUT ? wall : wall === NAVY ? IN.wall : wall;
  c.fillStyle = w;
  if (shape === 1) {
    poly(c, [[-wide + 4, 19], [-wide + 4, -7], [0, -28], [wide - 4, -7], [wide - 4, 19]]);
    c.fill();
  } else c.fillRect(-wide + 4, -10, wide * 2 - 8, 29);
  if (shape === 3) {
    c.fillStyle = m === OUT ? NAVY : '#dfe5f1';
    c.fillRect(11, -34, 6.5, 12);
    c.fillStyle = m.roof;
    c.strokeStyle = m.line;
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(14.2, -34.6, 4.6, 2.2, 0, 0, 7);
    c.fill();
    c.stroke();
  }
  // 壁の板目
  c.fillStyle = m === OUT ? 'rgba(243,245,249,0.26)' : 'rgba(20,32,74,0.24)';
  for (const q of [-1, 1]) for (let k = 0; k < 2; k++) cut(c, q * (wide - 6.6 - k * 2.6), -4 + wob(i, k) * 3, 1.57, 17, 0.6);
  if (shape === 2) {
    c.fillStyle = w;
    c.fillRect(-wide + 9, -24, wide * 2 - 18, 15);
    roof(c, m, wide - 3, -37, -23, i);
    c.fillStyle = m.bar;
    c.fillRect(-10, -20, 7.6, 7);
    c.fillRect(2.4, -20, 7.6, 7);
    c.fillStyle = m.win;
    c.fillRect(-9, -19, 5.6, 5);
    c.fillRect(3.4, -19, 5.6, 5);
    // 下の屋根
    c.beginPath();
    c.moveTo(-wide - 1, -6);
    c.quadraticCurveTo(-wide + 4, -13, -wide + 10, -13);
    c.lineTo(wide - 10, -13);
    c.quadraticCurveTo(wide - 4, -13, wide + 1, -6);
    c.quadraticCurveTo(0, -10, -wide - 1, -6);
    c.fillStyle = m.roof;
    c.fill();
    c.strokeStyle = m.line;
    c.lineWidth = 1.5;
    c.stroke();
  } else if (shape === 1) gable(c, m, wide, i);
  else roof(c, m, wide, shape === 3 ? -25 : -24, -8, i);
  // 雪のたまった足もと
  c.fillStyle = m === OUT ? PAPER : '#dfe5f1';
  c.beginPath();
  c.ellipse(0, 20, wide + 1, 3.2, 0, 0, 7);
  c.fill();
  look(c, wide);
}
function flame(c, x, y, s, t, seed = 0) {
  const f = Math.sin(t * 11 + seed) * 0.1;
  c.save();
  c.translate(x, y);
  c.scale(s * (1 - f * 0.4), s * (1 + f));
  c.beginPath();
  c.moveTo(0, 6);
  c.bezierCurveTo(-7.5, 6, -7.5, -2, -3.6, -6);
  c.bezierCurveTo(-3.4, -3.4, -2, -3, -1.6, -4);
  c.bezierCurveTo(-1.4, -8, 0.6, -10.5, 2.2, -13);
  c.bezierCurveTo(2.2, -8, 7.4, -5, 6.6, 1);
  c.bezierCurveTo(6.2, 4.4, 3.4, 6, 0, 6);
  c.fillStyle = RED;
  c.fill();
  c.beginPath();
  c.moveTo(0, 5);
  c.bezierCurveTo(-4, 5, -3.6, 0.6, -1.4, -1.6);
  c.bezierCurveTo(-1, 0, 0.4, -1.4, 0.8, -4);
  c.bezierCurveTo(2.6, -2, 4, 0, 3.4, 2.4);
  c.bezierCurveTo(3, 4.2, 1.8, 5, 0, 5);
  c.fillStyle = CREAM;
  c.fill();
  c.restore();
}
function smoke(c, m, t, big, i) {
  c.strokeStyle = m === OUT ? '#6b7aa8' : PALE;
  c.lineWidth = 1.7;
  c.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.5 + k / 3 + i * 0.13) % 1;
    const x = 13 + Math.sin(u * 6 + k) * 3 + u * 6;
    const y = -26 - u * (12 + big * 8);
    c.globalAlpha = (1 - u) * 0.9;
    c.beginPath();
    c.arc(x, y, 1.5 + u * 3.6, 0.6 + k, 5.4 + k);
    c.stroke();
  }
  c.globalAlpha = 1;
}
const face = (c, x, y, r, skin = CREAM) => {
  c.fillStyle = skin;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const line = (c, pts, w, color) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.beginPath();
  pts.forEach((p, i) => (i ? (p.length === 4 ? c.quadraticCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p)));
  c.stroke();
};
export function baby(c, x, y, s, st, t) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const cry = st === 'cry';
  const near = st === 'near';
  c.fillStyle = cry ? '#ffd65a' : BLUE;
  c.fillRect(-13, -9, 26, 17);
  c.save();
  c.beginPath();
  c.rect(-13, -9, 26, 17);
  c.clip();
  if (cry) c.translate(Math.sin(t * 40) * 0.7, 0);
  const by = cry ? -0.6 : Math.sin(t * 1.8) * 0.4;
  // ふとん
  c.fillStyle = PAPER;
  c.beginPath();
  c.ellipse(0, 10.5 - by, 14, 6, 0, 0, 7);
  c.fill();
  face(c, 0, by, 7.6);
  face(c, -7.4, by + 0.6, 1.7);
  face(c, 7.4, by + 0.6, 1.7);
  line(c, [[0, by - 7.4], [3.4, by - 7.6, 2.6, by - 5.2], [1, by - 4.6, 1.4, by - 6]], 1.1, NAVY); // くるんとした毛
  if (cry) {
    line(c, [[-5, by - 2.4], [-2.4, by - 1]], 1.1, NAVY);
    line(c, [[5, by - 2.4], [2.4, by - 1]], 1.1, NAVY);
    c.fillStyle = RED;
    c.beginPath();
    c.ellipse(0, by + 3, 3.1, 2.7 + Math.sin(t * 22) * 0.4, 0, 0, 7);
    c.fill();
    c.fillStyle = '#6fa8e8';
    for (const q of [-1, 1]) cut(c, q * 4.6, by, 1.57 - q * 0.7, 7, 1.4);
  } else {
    if (near) {
      // 起きそう: 目がぱっちり
      for (const q of [-1, 1]) {
        face(c, q * 3.2, by - 0.6, 2.1, PAPER);
        face(c, q * 3.2, by - 0.4, 1.3, NAVY);
        line(c, [[q * 5, by - 3.6], [q * 2.2, by - 4.6]], 1, NAVY);
      }
    } else for (const q of [-1, 1]) line(c, [[q * 4.8, by - 0.4], [q * 3.3, by + 1, q * 1.8, by - 0.4]], 1.1, NAVY);
    face(c, -4.8, by + 2.6, 1.3, '#f3a98a');
    face(c, 4.8, by + 2.6, 1.3, '#f3a98a');
    face(c, 0, by + 3.2, 1.7, RED); // おしゃぶり
    face(c, 0, by + 3.2, 0.7, PAPER);
  }
  c.restore();
  c.restore();
}
export function grandpa(c, x, y, s, heard, t) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#ffd65a';
  c.fillRect(-13, -9, 26, 17);
  c.beginPath();
  c.rect(-13, -9, 26, 17);
  c.clip();
  const by = Math.sin(t * 1.4) * 0.3 + 0.6;
  c.fillStyle = BLUE;
  c.beginPath();
  c.ellipse(-1, 11, 9, 5, 0, 0, 7);
  c.fill();
  face(c, -1, by, 7);
  face(c, -8, by + 0.4, 2.6, PAPER); // しらが
  face(c, 6, by + 0.4, 2.2, PAPER);
  line(c, [[-4.6, by - 0.6], [-2.4, by - 0.6]], 1.2, NAVY);
  line(c, [[0.8, by - 0.6], [3, by - 0.6]], 1.2, NAVY);
  line(c, [[-5, by - 3], [-3.6, by - 4, -2, by - 3]], 1.5, PAPER);
  line(c, [[0.6, by - 3], [2, by - 4, 3.6, by - 3]], 1.5, PAPER);
  if (heard) face(c, -0.8, by + 3.2, 1.5, NAVY);
  else line(c, [[-2.4, by + 3.4], [0.8, by + 3.4]], 1.1, NAVY);
  // 耳にあてた手
  face(c, 9, by + 0.4, 3, CREAM);
  line(c, [[8, by - 2.6], [11.6, by - 1.6, 11, by + 2.6]], 1.2, WOOD2);
  c.restore();
}
export function dog(c, x, y, s, st, t) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const bark = st === 'bark';
  if (bark) c.translate(0, -Math.abs(Math.sin(t * 16)) * 1.8);
  face(c, 0, 0, 6.8, WOOD);
  for (const q of [-1, 1]) {
    c.fillStyle = WOOD2;
    poly(c, [[q * 2.4, -5.6], [q * 7.6, -9.4], [q * 6.8, -2]]);
    c.fill();
  }
  c.fillStyle = CREAM;
  c.beginPath();
  c.ellipse(0, 2.6, 4.1, 3.2, 0, 0, 7);
  c.fill();
  face(c, 0, 1, 1.5, NAVY);
  if (st === 'tired') {
    line(c, [[-4.4, -1.6], [-1.9, -1.6]], 1.1, NAVY);
    line(c, [[4.4, -1.6], [1.9, -1.6]], 1.1, NAVY);
  } else {
    face(c, -3, -1.8, 1.1, NAVY);
    face(c, 3, -1.8, 1.1, NAVY);
  }
  if (bark) {
    c.fillStyle = RED;
    c.beginPath();
    c.ellipse(0, 4.4, 2.4, 2, 0, 0, 7);
    c.fill();
  }
  c.restore();
}
/** ねこ（こども向けの窓に出てくる）。 */
function cat(c, x, y, s, t) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  for (const q of [-1, 1]) {
    c.fillStyle = NAVY;
    poly(c, [[q * 1.6, -5], [q * 6.8, -10], [q * 7, -1]]);
    c.fill();
  }
  face(c, 0, 0, 7, NAVY);
  for (const q of [-1, 1]) {
    c.fillStyle = '#ffd65a';
    c.beginPath();
    c.ellipse(q * 2.9, -0.8, 1.7, Math.sin(t * 1.3) > 0.95 ? 0.3 : 2, 0, 0, 7);
    c.fill();
    face(c, q * 2.9, -0.6, 0.8, NAVY);
    line(c, [[q * 4, 2.4], [q * 9, 1.6]], 0.8, PAPER);
    line(c, [[q * 4, 3.6], [q * 8.6, 4.6]], 0.8, PAPER);
  }
  face(c, 0, 2, 1, RED);
  c.restore();
}
/** こども向け: 灯りがつくと、窓からだれかが顔を出す。 */
function guest(c, i, up, t) {
  c.fillStyle = '#ffd65a';
  c.fillRect(-13, -5, 26, 17);
  c.save();
  c.beginPath();
  c.rect(-13, -22, 26, 34);
  c.clip();
  const hop = up > 0 ? -Math.abs(Math.sin(t * 9)) * 2.4 : 0;
  const y = 4.6 + hop;
  if (i % 5 === 0) cat(c, 0, y, 1.05, t + i);
  else if (i % 5 === 1) dog(c, 0, y + 0.4, 1.1, up > 0 ? 'bark' : 'sit', t);
  else if (i % 5 === 2) tanuki(c, 0, y + 3.4, 0.98, up > 0 ? 'wait' : 'sit', t);
  else if (i % 5 === 3) {
    face(c, 0, y, 7.4);
    face(c, -7.4, y + 0.4, 2.2, PAPER);
    face(c, 7.4, y + 0.4, 2.2, PAPER);
    for (const q of [-1, 1]) line(c, [[q * 4.6, y - 1], [q * 3, y - 2.6, q * 1.4, y - 1]], 1.2, NAVY);
    line(c, [[-3, y + 2.4], [0, y + 5.4, 3, y + 2.4]], 1.4, RED);
  } else {
    face(c, 0, y, 7.6);
    for (const q of [-1, 1]) {
      face(c, q * 3, y - 0.6, 1.2, NAVY);
      face(c, q * 5, y + 2, 1.3, '#f3a98a');
    }
    line(c, [[-2.4, y + 2.6], [0, y + 5, 2.4, y + 2.6]], 1.4, RED);
    line(c, [[0, y - 7.4], [3.4, y - 7.6, 2.6, y - 5.2], [1, y - 4.6, 1.4, y - 6]], 1.1, NAVY);
  }
  c.restore();
}
export function tanuki(c, x, y, s, st, t) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const up = st === 'wait';
  c.fillStyle = WOOD2;
  c.beginPath();
  c.ellipse(0, 7, 8, 8.6, 0, 0, 7);
  c.fill();
  c.fillStyle = CREAM;
  c.beginPath();
  c.ellipse(0, 8.4, 5, 6, 0, 0, 7);
  c.fill();
  face(c, 0, -4, 7, WOOD2);
  face(c, -5, -9.6, 2.3, WOOD2);
  face(c, 5, -9.6, 2.3, WOOD2);
  c.fillStyle = NAVY;
  for (const q of [-1, 1]) {
    c.beginPath();
    c.ellipse(q * 3, -4.2, 2.6, 1.9, q * 0.5, 0, 7);
    c.fill();
    face(c, q * 2.8, -4.3, 0.8, PAPER);
  }
  face(c, 0, -1.6, 2.5, CREAM);
  face(c, 0, -2.4, 1, NAVY);
  // 頭の葉
  c.fillStyle = GREEN;
  cut(c, -4, -11.6, -0.25, 9, 2.8);
  // 拍子木
  const gap = up ? 6 + Math.sin(t * 9) : st === 'hit' ? 1.4 : 4;
  for (const q of [-1, 1]) {
    c.save();
    c.translate(q * gap, 2);
    c.rotate(q * 0.35);
    c.fillStyle = WOOD;
    c.fillRect(-1.6, -8, 3.2, 10);
    c.strokeStyle = NAVY;
    c.lineWidth = 0.8;
    c.strokeRect(-1.6, -8, 3.2, 10);
    c.restore();
  }
  c.restore();
}
export function thief(c, x, y, s, flip, run, t) {
  c.save();
  c.translate(x, y);
  c.scale(flip ? -s : s, s);
  const k = Math.sin(t * (run ? 26 : 8));
  c.translate(0, -Math.abs(k) * (run ? 3 : 1.6));
  // 背中のふろしき
  face(c, -7, -4, 6.6, GREEN);
  c.strokeStyle = PAPER;
  c.lineWidth = 0.9;
  for (const [a, b] of [[-9, -6], [-5.4, -2.6], [-10, -1.4]]) {
    c.beginPath();
    c.arc(a, b, 1.6, 0.4, 5.2);
    c.stroke();
  }
  // 体
  c.fillStyle = BLUE;
  c.beginPath();
  c.ellipse(0, 2, 5, 7, 0.25, 0, 7);
  c.fill();
  c.strokeStyle = PAPER;
  c.lineWidth = 0.8;
  c.stroke();
  line(c, [[-1, 7], [-4 - k * 3, 13]], 2.8, NAVY);
  line(c, [[1.6, 7], [4 + k * 3, 13]], 2.8, NAVY);
  // 手ぬぐいのほっかむり
  face(c, 2, -8, 6, PAPER);
  c.strokeStyle = NAVY;
  c.lineWidth = 0.9;
  c.stroke();
  c.fillStyle = CREAM;
  c.beginPath();
  c.ellipse(3.6, -7.4, 3.9, 4, 0, 0, 7);
  c.fill();
  face(c, 2.6, -8, run ? 1.2 : 0.8, NAVY);
  face(c, 5.8, -8, run ? 1.2 : 0.8, NAVY);
  if (run) face(c, 4.2, -5, 1.5, RED);
  else line(c, [[2.6, -5], [5.4, -5]], 1, NAVY);
  for (const [a, b] of [[-1.6, -11], [1.4, -12.6], [-2.6, -7]]) face(c, a, b, 0.8, BLUE);
  c.restore();
}

/** 1軒をかく。in: 輪の中か（いま打てば届く）。 */
export function home(c, v, m, w, h, t) {
  const [X, Y] = at(v, h.x, h.y);
  c.save();
  c.translate(X, Y);
  c.scale(v.s, v.s);
  const inside = m === IN;
  if (h.kind === 'inu') {
    // 犬小屋
    poly(c, [[-19, -4], [0, -23], [19, -4], [15, -4], [15, 19], [-15, 19], [-15, -4]]);
    c.fillStyle = m === OUT ? RED : RED;
    c.fill();
    c.fillStyle = PAPER;
    poly(c, [[-21, -3], [0, -25.5], [21, -3], [15.6, -4.6], [0, -19.6], [-15, -5]]);
    c.fill();
    c.strokeStyle = m.line;
    c.lineWidth = 1.4;
    c.stroke();
    c.fillStyle = NAVY;
    c.beginPath();
    c.arc(0, 4, 10, Math.PI, 0);
    c.lineTo(10, 19);
    c.lineTo(-10, 19);
    c.fill();
    dog(c, 0, 8.5, 1.15, h.tired > 3.4 ? 'bark' : h.tired > 0 ? 'tired' : 'sit', t);
    c.fillStyle = m === OUT ? PAPER : '#dfe5f1';
    c.beginPath();
    c.ellipse(0, 20, 21, 2.8, 0, 0, 7);
    c.fill();
  } else {
    const crisis = h.fire && h.fire.left < 5;
    if (crisis) c.translate(Math.sin(t * 38 + h.i) * 0.9, 0);
    house(c, m, h.i, h.kind === 'aka' ? WOOD : NAVY, (k) => {
      const bar = h.kind === 'aka' ? PAPER : m === OUT ? PAPER : NAVY;
      if (h.kind === 'aka') {
        windowBox(k, -13, -5, 26, 17, BLUE, bar);
        baby(k, 0, 4, 1, h.awake > 0 ? 'cry' : inside && !w.lull ? 'near' : 'sleep', t + h.i);
      } else if (w.kids && h.lit) {
        windowBox(k, -13, -5, 26, 17, '#ffd65a', bar);
        guest(k, h.i, h.awake, t);
      } else if (h.fire?.mimi) {
        windowBox(k, -13, -5, 26, 17, '#ffd65a', bar);
        grandpa(k, 0, 4, 1, h.fire.heard, t);
      } else {
        const lit = h.awake > 0 || h.lit;
        const col = h.fire ? '#ffb14a' : h.burnt > 0 ? '#59607a' : lit ? '#ffd65a' : m.win;
        windowBox(k, -13, -4, 26, 14, col, bar);
        k.fillStyle = bar;
        k.fillRect(-0.8, -4, 1.6, 14);
        if (!h.fire) k.fillRect(-13, 2.2, 26, 1.4);
        if (h.awake > 0) {
          // 起きてきた人
          face(k, -6, 5.6, 4.6, NAVY);
          k.fillRect(-11, 8, 10, 2);
          line(k, [[-2.6, 6], [1.4 + Math.sin(t * 14) * 1.2, 0]], 2, NAVY);
        }
      }
    });
    if (h.fire) {
      const u = 1 - h.fire.left / h.fire.life;
      smoke(c, m, t, u, h.i);
      const s = 0.85 + u * 1.0 + (crisis ? Math.sin(t * 16) * 0.12 : 0);
      if (SHAPE[h.i % 20] === 2) c.translate(0, -9);
      if (SHAPE[h.i % 20] === 1) c.translate(0, -5);
      if (h.fire.mimi) {
        flame(c, -13, -27, s * 0.95, t, h.i);
        // あと何回、聞かせるか
        c.fillStyle = m === OUT ? NAVY : PAPER;
        c.beginPath();
        c.roundRect(-4, -38, 31, 14, 7);
        c.fill();
        c.fillStyle = m === OUT ? PAPER : NAVY;
        c.font = `900 11px ${SANS}`;
        c.textAlign = 'center';
        c.fillText(h.fire.heard ? 'あと1' : 'あと2', 11.5, -27);
      } else flame(c, 0, -26, s, t, h.i);
    }
    if (h.burnt > 0) smoke(c, m, t, 1.6, h.i);
    if (h.kind === 'aka' && h.awake <= 0) {
      c.fillStyle = m.ink;
      c.font = `900 ${w.lull ? 15 : 12}px ${SANS}`;
      c.textAlign = 'center';
      const u = (t * 0.35 + h.i * 0.17) % 1;
      if (!inside || w.lull) {
        c.globalAlpha = 1 - u * 0.8;
        c.fillText('z', 19 + u * 4, -27 - u * 9);
        c.globalAlpha = 1;
      } else {
        c.fillStyle = RED;
        c.font = `900 16px ${SANS}`;
        c.fillText('！', 0, -27 + Math.sin(t * 12) * 1.4);
      }
    }
  }
  if (w.tanu && !w.kids && w.tanu.i === h.i && !(w.tanu.move > 0 && w.tanu.move < 1.6)) tanuki(c, 13, -28, 0.95, w.tanu.wait ? 'wait' : w.tanu.move ? 'hit' : 'sit', t);
  c.restore();
}

/** おじさんと、提灯をもった子。lift: 構えたぐあい 0〜1、hit: 打ったばかり 1〜0 */
export function walkers(c, v, x, y, dir, lift, hit, t, moving) {
  const [X, Y] = at(v, x, y);
  c.save();
  c.translate(X, Y);
  c.scale(v.s * 1.22, v.s * 1.22);
  const step = moving ? Math.sin(t * 9) : 0;
  // 子
  c.save();
  c.translate(-12, 4 - Math.abs(step) * 0.9);
  line(c, [[-1.6, 6], [-1.8 - step * 1.6, 11]], 2.6, NAVY);
  line(c, [[1.6, 6], [1.8 + step * 1.6, 11]], 2.6, NAVY);
  c.fillStyle = BLUE;
  c.strokeStyle = PAPER;
  c.lineWidth = 2.2;
  poly(c, [[-4.4, -3], [4.4, -3], [5.6, 8], [-5.6, 8]]);
  c.stroke();
  c.fill();
  face(c, 0, -7, 6, PAPER);
  face(c, 0, -7, 5);
  c.fillStyle = RED;
  c.beginPath();
  c.arc(0, -8, 5.4, Math.PI, 0);
  c.fill();
  face(c, 0, -13.8, 1.8, PAPER);
  face(c, -1.8, -6, 0.8, NAVY);
  face(c, 1.8, -6, 0.8, NAVY);
  // 提灯
  line(c, [[-4, -1], [-9, -4]], 1.6, NAVY);
  c.fillStyle = RED;
  c.strokeStyle = PAPER;
  c.lineWidth = 1.4;
  c.beginPath();
  c.ellipse(-10, 2, 4, 5.4, 0, 0, 7);
  c.stroke();
  c.fill();
  c.fillStyle = '#ffd65a';
  c.beginPath();
  c.ellipse(-10, 2, 2.2, 3.4, 0, 0, 7);
  c.fill();
  c.restore();
  // おじさん
  c.translate(3, -Math.abs(step) * 1.1);
  line(c, [[-2.4, 8], [-2.6 + step * 2, 15]], 3.4, NAVY);
  line(c, [[2.4, 8], [2.6 - step * 2, 15]], 3.4, NAVY);
  c.fillStyle = NAVY;
  c.strokeStyle = PAPER;
  c.lineWidth = 2.6;
  poly(c, [[-6, -6], [6, -6], [7.6, 10], [-7.6, 10]]);
  c.stroke();
  c.fill();
  c.fillStyle = RED;
  c.fillRect(-6.6, 1.4, 13.2, 2.2);
  face(c, 0, -12, 7, PAPER);
  face(c, 0, -12, 5.9);
  c.fillStyle = NAVY;
  c.beginPath();
  c.arc(0, -13.4, 6.2, Math.PI, 0);
  c.fill();
  c.fillRect(-7.6, -14.2, 15.2, 1.8);
  face(c, -2.1, -10.8, 0.9, NAVY);
  face(c, 2.1, -10.8, 0.9, NAVY);
  if (hit > 0.4) face(c, 0, -8, 1.6, RED);
  else line(c, [[-1.6, -8.2], [0, -7.4, 1.6, -8.2]], 0.9, WOOD2);
  // 拍子木
  const gap = hit > 0.25 ? 1.8 : 4.4 + lift * 6;
  for (const q of [-1, 1]) {
    line(c, [[q * 6, -3], [q * (gap + 1.5), 0.6 - lift * 4]], 2.6, NAVY);
    c.save();
    c.translate(q * gap, -1 - lift * 5);
    c.rotate(q * (0.18 + lift * 0.35));
    c.fillStyle = WOOD;
    c.strokeStyle = WOOD2;
    c.lineWidth = 1;
    c.fillRect(-1.9, -9, 3.8, 12);
    c.strokeRect(-1.9, -9, 3.8, 12);
    c.restore();
  }
  c.restore();
}

/** 輪の中の、音の彫りあと。ポスターの丸と同じ。 */
export function dashes(c, x, y, r, s, t) {
  c.fillStyle = PALE;
  for (let k = 1; k * 11 * s < r - 2 * s; k++) {
    const q = k * 11 * s;
    const n = Math.max(5, Math.round((q / s) * 0.2));
    const turn = t * (k % 2 ? 0.1 : -0.07) + k * 1.7;
    c.globalAlpha = 0.5 + 0.35 * (q / r);
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283 + wob(k * 13 + i) * 0.09;
      cut(c, x + Math.cos(a) * q, y + Math.sin(a) * q, a + 1.62, (8 + wob(i, k) * 3) * s, 0.95 * s);
    }
  }
  c.globalAlpha = 1;
}
/** 輪のふち。はみだした彫りあと。jump: 打つ直前や、赤ちゃんを含んだとき。 */
export function edge(c, x, y, r, s, t, color = NAVY) {
  c.fillStyle = color;
  const n = Math.round((r / s) * 0.62);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + wob(i) * 0.03 + t * 0.05;
    const len = (5 + 4 * Math.abs(wob(i, 3)) + 1.6 * Math.sin(t * 5 + i * 1.7)) * s;
    cut(c, x + Math.cos(a) * (r - 1.5 * s), y + Math.sin(a) * (r - 1.5 * s), a, len, 1.3 * s);
  }
}
/** 広がる音。by で色が変わる。u: 0〜1（広がり） */
export function wave(c, x, y, r, max, s, by) {
  const col = by === 'inu' ? WOOD : by === 'aka' ? RED : by === 'tanu' ? WOOD2 : RED;
  const u = max ? r / max : 1;
  c.fillStyle = col;
  const n = Math.max(14, Math.round((max / s) * 0.5));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + wob(i, 5) * 0.05;
    const len = (by === 'aka' ? 7 : 15 + 10 * Math.abs(wob(i, 2))) * s * (1.1 - u * 0.5);
    cut(c, x + Math.cos(a) * Math.max(0, r - len), y + Math.sin(a) * Math.max(0, r - len), a, len, (i % 3 ? 1.4 : 2.3) * s);
    if (by === 'hyou' && i % 2) {
      c.fillStyle = CREAM;
      cut(c, x + Math.cos(a + 0.05) * Math.max(0, r - len * 0.8), y + Math.sin(a + 0.05) * Math.max(0, r - len * 0.8), a, len * 0.7, 1 * s);
      c.fillStyle = col;
    }
  }
}
/** ふちどりのある文字。 */
export function word(c, x, y, text, size, color, back, alpha = 1, tilt = 0) {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.rotate(tilt);
  c.font = `900 ${size}px ${SANS}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = back;
  c.lineWidth = size * 0.3;
  c.strokeText(text, 0, 0);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}

/** 今夜の音の地図。打った音を、ぜんぶ重ねて刷る（終わりの札と、送る絵）。 */
export function print(c, v, w, t = 0) {
  town(c, v, OUT);
  const big = Math.max(1, ...w.claps.map((q) => q.r));
  for (const q of w.claps) {
    const [x, y] = at(v, q.x, q.y);
    c.save();
    c.beginPath();
    c.arc(x, y, q.r * v.s, 0, 7);
    c.fillStyle = q.n > 1 ? 'rgba(244,80,42,0.10)' : 'rgba(20,32,74,0.07)';
    c.fill();
    c.restore();
  }
  for (const h of w.houses) home(c, v, OUT, { lull: 0, tanu: w.tanu }, { ...h, fire: null, awake: 0, burnt: 0, tired: 0 }, t);
  for (const q of w.claps) {
    const [x, y] = at(v, q.x, q.y);
    const s = v.s;
    const R = q.r * s;
    c.fillStyle = q.n > 1 ? RED : q.n ? BLUE : PALE;
    const n = Math.round(q.r * 0.8);
    c.globalAlpha = 0.35 + 0.65 * (q.r / big);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + wob(i, 4) * 0.04;
      cut(c, x + Math.cos(a) * R, y + Math.sin(a) * R, a, (3 + q.n * 2.4 + 2 * Math.abs(wob(i))) * s, (q.n > 1 ? 1.1 : 0.7) * s);
    }
    c.globalAlpha = 1;
  }
}
export { H, SLOTS, W };
