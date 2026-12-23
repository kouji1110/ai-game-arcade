/*
 * 「おやすみ団地」の絵。ポスターと同じ、ふとんで寝ている団地。
 * 色は、紺と、うすい青と、ふとんのだいだい。窓の色が、そのまま遊びになる:
 * 明るい窓 = 起きている、だいだいの窓 = ねむい、紺の窓 = ねた。
 */
import { HOUR, drowse, rng } from './logic.js';

export const NIGHT = '#0f1a45';
export const NAVY = '#14204f';
export const AMBER = '#ffb52e';
export const CREAM = '#f4f1e6';
const THREAD = '#ffe9b8';
const WALL = '#c9d0e6';
const BAND = '#9aa5ca';
const SLAB = '#e6eaf6';
const BED = '#7f8dbb';
const DARK = '#1b2757';
const DRAPE = '#2c3a74';
const LIT = '#fff0bd'; // 起きている
const DOZE = '#f28c1e'; // ねむい
const FLASH = '#fffaf0'; // あくび
export const DOT = '"DanchiDot","DotGothic16","Hiragino Kaku Gothic ProN","Noto Sans JP",monospace';

export function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
/** ポスターと同じ、紙のざらつき。 */
let speck = null;
export function grain(c, w, h, alpha = 1) {
  if (!speck) {
    speck = canvasOf(160, 160);
    const p = speck.getContext('2d');
    const im = p.createImageData(160, 160);
    const r = rng(6);
    for (let i = 0; i < 160 * 160; i++) {
      const v = r();
      const light = r() < 0.4;
      im.data[i * 4] = light ? 255 : 12;
      im.data[i * 4 + 1] = light ? 255 : 20;
      im.data[i * 4 + 2] = light ? 255 : 64;
      im.data[i * 4 + 3] = v > 0.52 ? (v - 0.52) * (light ? 60 : 118) : 0;
    }
    p.putImageData(im, 0, 0);
  }
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = c.createPattern(speck, 'repeat');
  c.fillRect(0, 0, w, h);
  c.restore();
}
function box(c, x, y, w, h, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function soft(c, blur, y, draw) {
  c.save();
  c.shadowColor = 'rgba(8,14,44,0.55)';
  c.shadowBlur = blur;
  c.shadowOffsetY = y;
  draw();
  c.restore();
}

/* ---- 動かないもの: 部屋、敷きぶとん、まくら、建物 ---- */
/** L: { vw, vh, bx, by, cw, ch, cols, rows, px } 。by は、いちばん上の階の上のはし */
export function backdrop(L) {
  const c0 = canvasOf(L.vw * L.px, L.vh * L.px);
  const c = c0.getContext('2d');
  c.scale(L.px, L.px);
  const { vw, vh, bx, by, cw, ch, cols, rows } = L;
  const bw = cw * cols;
  const bh = ch * rows;
  // 敷きぶとん
  const side = Math.min(74, Math.max(16, (vw - bw) / 2 - 6));
  const mx = bx - side;
  const mw = bw + side * 2;
  soft(c, 26, 8, () => box(c, mx, 8, mw, vh + 80, 30, BED));
  c.strokeStyle = '#96a3cd';
  c.lineWidth = 5;
  c.beginPath();
  c.roundRect(mx + 2.5, 10.5, mw - 5, vh + 80, 28);
  c.stroke();
  // まくら
  const px = bx - side * 0.62;
  const pw = bw + side * 1.24;
  const py = Math.max(16, by - 66);
  const ph = Math.min(bh * 0.7, 210) + 66;
  const pillow = () => {
    c.beginPath();
    c.moveTo(px + 6, py + 18);
    c.quadraticCurveTo(px - 8, py - 6, px + 20, py + 4);
    c.quadraticCurveTo(px + pw / 2, py - 10, px + pw - 20, py + 4);
    c.quadraticCurveTo(px + pw + 8, py - 6, px + pw - 6, py + 18);
    c.quadraticCurveTo(px + pw + 5, py + ph / 2, px + pw - 6, py + ph - 18);
    c.quadraticCurveTo(px + pw + 8, py + ph + 6, px + pw - 20, py + ph - 4);
    c.quadraticCurveTo(px + pw / 2, py + ph + 9, px + 20, py + ph - 4);
    c.quadraticCurveTo(px - 8, py + ph + 6, px + 6, py + ph - 18);
    c.quadraticCurveTo(px - 5, py + ph / 2, px + 6, py + 18);
    c.fill();
  };
  const g = c.createLinearGradient(0, py, 0, py + ph);
  g.addColorStop(0, '#dfe5f5');
  g.addColorStop(1, '#a7b3d6');
  c.fillStyle = g;
  soft(c, 20, 8, pillow);
  // 屋上のもの
  const roof = by - 12;
  const k = Math.min(1.1, cw / 84);
  c.fillStyle = '#4b5a92';
  box(c, bx + bw * 0.1, roof - 27 * k, 52 * k, 24 * k, 3, '#4b5a92');
  c.fillRect(bx + bw * 0.1 + 6 * k, roof - 6 * k, 5 * k, 7 * k);
  c.fillRect(bx + bw * 0.1 + 41 * k, roof - 6 * k, 5 * k, 7 * k);
  const ax = bx + bw * 0.86;
  c.fillRect(ax - 1.5, roof - 32 * k, 3, 33 * k);
  c.fillRect(ax - 13 * k, roof - 29 * k, 26 * k, 3);
  c.fillRect(ax - 9 * k, roof - 21 * k, 18 * k, 3);
  // 建物
  soft(c, 22, 4, () => {
    c.fillStyle = WALL;
    c.fillRect(bx, by - 8, bw, vh);
  });
  c.fillStyle = WALL;
  c.fillRect(bx, by - 8, bw, vh);
  c.fillStyle = SLAB;
  c.fillRect(bx - 7, by - 13, bw + 14, 11);
  c.fillStyle = 'rgba(20,32,79,0.13)';
  c.fillRect(bx, by - 2, bw, 4);
  for (let i = 0; i < cols * rows; i++) balcony(c, L, i);
  porch(c, L);
  c.globalCompositeOperation = 'source-atop';
  grain(c, vw, vh);
  return c0;
}
/** 1階の入口。ふとんとのあいだに、じゅうぶんな広さがあるときだけ。 */
function porch(c, L) {
  if (L.gap < 74 * Math.min(1.1, L.cw / 100)) return;
  const x = L.bx + (L.cw * L.cols) / 2;
  const y = L.by + L.ch * L.rows + 4;
  const k = Math.min(1.1, L.cw / 100);
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  box(c, -44, 8, 88, 9, 2, SLAB);
  c.fillStyle = BAND;
  c.fillRect(-36, 17, 72, 110);
  c.fillStyle = DARK;
  c.fillRect(-28, 30, 27, 100);
  c.fillRect(1, 30, 27, 100);
  c.fillStyle = DRAPE;
  c.fillRect(-24, 34, 19, 40);
  c.fillRect(5, 34, 19, 40);
  // 郵便受け
  c.fillStyle = '#7f8dbb';
  for (let i = 0; i < 6; i++) c.fillRect(-96 + (i % 3) * 14, 16 + Math.floor(i / 3) * 12, 12, 9.5);
  c.fillStyle = NAVY;
  c.font = `400 25px ${DOT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('3号棟', 92, 22);
  c.restore();
}
/** ふとんの外の、たたみ。 */
export function floor(vw, vh, px) {
  const q = canvasOf(vw * px, vh * px);
  const c = q.getContext('2d');
  c.scale(px, px);
  c.fillStyle = NIGHT;
  c.fillRect(0, 0, vw, vh);
  c.strokeStyle = '#1b2960';
  c.lineWidth = 2;
  c.beginPath();
  for (let y = 26; y < vh; y += 58) {
    c.moveTo(0, y);
    c.lineTo(vw, y);
  }
  c.stroke();
  grain(c, vw, vh);
  return q;
}
/** 部屋 i の窓。cell の中での位置。 */
export function windowOf(L, i) {
  const x = L.bx + (i % L.cols) * L.cw;
  const y = L.by + Math.floor(i / L.cols) * L.ch;
  const w = L.cw - Math.max(9, L.cw * 0.13);
  const h = L.ch * 0.72;
  return { x: x + (L.cw - w) / 2, y: y + L.ch * 0.07, w, h, cx: x + L.cw / 2, cy: y + L.ch * 0.07 + h / 2, s: Math.min(w / 100, h / 74) };
}
function balcony(c, L, i) {
  const q = windowOf(L, i);
  const x = L.bx + (i % L.cols) * L.cw;
  const y = q.y + q.h;
  const h = L.ch * 0.15;
  c.fillStyle = BAND;
  c.fillRect(x + 1.5, y, L.cw - 3, h);
  c.fillStyle = SLAB;
  c.fillRect(x + 1.5, y - 1.5, L.cw - 3, 3.5);
  c.fillStyle = 'rgba(20,32,79,0.16)';
  c.fillRect(x + 1.5, y + h, L.cw - 3, 2.5);
}

/* ---- 住んでいる人（100×74 の窓の中。足もとが下のはし） ---- */
/** mood: up / doze / yawn / gaman、u: その長さの中の進みぐあい、cut: 抜く色（窓の光の色） */
function person(c, who, mood, u, clock, look, cut) {
  const seed = (look % 100) / 100;
  const t = clock + seed * 9;
  let nod = 0;
  let tilt = 0;
  if (mood === 'doze') {
    // こっくり: ゆっくり落ちて、びくっと戻る
    const k = (t * 0.62) % 1;
    const d = k < 0.8 ? (k / 0.8) ** 1.6 : 1 - (k - 0.8) / 0.2;
    nod = d * 7;
    tilt = d * 0.3 * (look % 2 ? 1 : -1);
  } else if (mood === 'up') nod = Math.sin(t * 2.2) * 0.8;
  const open = mood === 'yawn' ? Math.sin(Math.min(1, u * 1.08) * Math.PI) : 0;
  if (mood === 'yawn') nod = -5 * open;
  c.fillStyle = NAVY;
  c.strokeStyle = NAVY;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (who === 'neko') return cat(c, mood, open, nod, tilt, t, cut);
  const small = who === 'kodomo' || who === 'baby';
  const r = who === 'baby' ? 13 : small ? 15 : 16;
  const hy = (who === 'baby' ? 50 : small ? 44 : 36) + nod;
  const sy = who === 'baby' ? 66 : small ? 62 : 55; // 肩
  // 腕
  if (mood === 'yawn' && who !== 'eiga') {
    c.lineWidth = small ? 7 : 8.5;
    const a = 6 * open;
    c.beginPath();
    c.moveTo(50 - r - 1, sy + 7);
    c.lineTo(50 - r - 15, sy - 6 - a);
    c.lineTo(50 - r - 9, sy - 23 - a);
    c.moveTo(50 + r + 1, sy + 7);
    c.lineTo(50 + r + 15, sy - 6 - a);
    c.lineTo(50 + r + 9, sy - 23 - a);
    c.stroke();
  }
  // 体
  const bw = who === 'baa' ? 25 : who === 'baby' ? 14 : small ? 17 : 21;
  c.beginPath();
  c.moveTo(50 - bw, 78);
  c.lineTo(50 - bw, sy + 9);
  c.quadraticCurveTo(50 - bw, sy, 50 - bw + 10, sy - 2);
  c.lineTo(50 + bw - 10, sy - 2);
  c.quadraticCurveTo(50 + bw, sy, 50 + bw, sy + 9);
  c.lineTo(50 + bw, 78);
  c.fill();
  if (who === 'eiga') {
    // 毛布をかぶっている
    c.beginPath();
    c.moveTo(14, 78);
    c.quadraticCurveTo(20, 26 + nod, 50, 13 + nod);
    c.quadraticCurveTo(80, 26 + nod, 86, 78);
    c.fill();
  }
  c.save();
  c.translate(50, hy);
  c.rotate(tilt);
  // 髪と、かぶりもの
  if (who === 'kodomo') {
    c.beginPath();
    c.moveTo(-9, -11);
    c.lineTo(-7, -22);
    c.lineTo(-1, -14);
    c.lineTo(3, -24);
    c.lineTo(7, -13);
    c.lineTo(13, -18);
    c.lineTo(12, -6);
    c.fill();
  } else if (who === 'baa') {
    c.beginPath();
    c.arc(0, -r - 4, 7.5, 0, 7);
    c.fill();
  } else if (who === 'haha') {
    c.beginPath();
    c.ellipse(0, 1, r + 5, r + 3, 0, Math.PI, 0);
    c.lineTo(r + 5, 11);
    c.lineTo(-r - 5, 11);
    c.fill();
  } else if (who === 'jii') {
    c.beginPath();
    c.arc(-r - 1, 1, 5, 0, 7);
    c.arc(r + 1, 1, 5, 0, 7);
    c.fill();
  } else if (who === 'yakin') {
    c.beginPath();
    c.arc(0, -6, r + 1, Math.PI, 0);
    c.lineTo(r + 9, -4);
    c.lineTo(-r - 1, -4);
    c.fill();
  } else if (who === 'denwa') {
    c.beginPath();
    c.arc(5, -9, r - 2, Math.PI * 1.05, 0.2);
    c.lineTo(r + 5, 6);
    c.fill();
  }
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fill();
  c.fillStyle = cut;
  c.strokeStyle = cut;
  if (who === 'juken') {
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(-r + 1.5, -7);
    c.quadraticCurveTo(0, -11, r - 1.5, -7);
    c.stroke();
    c.strokeStyle = NAVY;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(r - 2, -7);
    c.lineTo(r + 9, -12);
    c.moveTo(r - 2, -6);
    c.lineTo(r + 9, -4);
    c.stroke();
    c.strokeStyle = cut;
  }
  if (who === 'yakin') {
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-r + 1, -4);
    c.lineTo(r + 7, -4);
    c.stroke();
  }
  if (who === 'baby') {
    c.strokeStyle = NAVY;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(1, -r - 2, 4, 1.6, 5.4);
    c.stroke();
    c.strokeStyle = cut;
  }
  face(c, who, mood, open, t, r, cut);
  c.restore();
  props(c, who, mood, t, cut);
}
function face(c, who, mood, open, t, r, cut) {
  const ex = r * 0.42;
  c.lineWidth = 2.4;
  c.beginPath();
  if (mood === 'doze' || mood === 'cry') {
    for (const q of [-1, 1]) {
      c.moveTo(q * ex - 3.4, 0.5);
      c.quadraticCurveTo(q * ex, 4, q * ex + 3.4, 0.5);
    }
    c.stroke();
  } else if (mood === 'yawn') {
    for (const q of [-1, 1]) {
      c.moveTo(q * (ex + 3.4), -5);
      c.lineTo(q * (ex - 2.2), -3);
      c.lineTo(q * (ex + 3.4), -1);
    }
    c.stroke();
  } else {
    const blink = mood !== 'alert' && Math.sin(t * 1.3) > 0.985;
    const big = mood === 'alert' ? 5.2 : who === 'eiga' || mood === 'gaman' ? 4 : 2.7;
    for (const q of [-1, 1]) {
      c.moveTo(q * ex + big, -1);
      c.ellipse(q * ex, -1, big, blink ? 0.6 : big, 0, 0, 7);
    }
    c.fill();
    if (mood === 'alert') {
      // まんまるの目
      c.fillStyle = NAVY;
      c.beginPath();
      for (const q of [-1, 1]) {
        c.moveTo(q * ex + 2.3, -1.6);
        c.arc(q * ex, -1.6, 2.3, 0, 7);
      }
      c.fill();
      c.fillStyle = cut;
    }
  }
  if (who === 'jii') {
    c.lineWidth = 1.5;
    c.beginPath();
    for (const q of [-1, 1]) {
      c.moveTo(q * ex + 5.6, -0.5);
      c.arc(q * ex, -0.5, 5.6, 0, 7);
    }
    c.stroke();
  }
  if (mood === 'yawn') {
    c.beginPath();
    c.ellipse(0, 6.5, 2.4 + open * 3.4, 1 + open * 6.4, 0, 0, 7);
    c.fill();
  } else if (mood === 'cry') {
    c.beginPath();
    c.ellipse(0, 6.5, 5, 4 + Math.sin(t * 26) * 1.4, 0, 0, 7);
    c.fill();
  } else if (mood === 'gaman') {
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-5, 7);
    for (let i = 1; i <= 4; i++) c.lineTo(-5 + i * 2.5, i % 2 ? 5 : 8);
    c.stroke();
  } else if (mood === 'alert' && who !== 'baby') {
    c.beginPath();
    c.ellipse(0, 9, 2.6, 1.2, 0, 0, 7);
    c.fill();
  } else if (who === 'baby') {
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 5.4, 3, 0, 7);
    c.stroke();
  }
}
/** 起きているわけの、もちもの。 */
function props(c, who, mood, t, cut) {
  const busy = mood === 'up' || mood === 'gaman';
  c.strokeStyle = NAVY;
  c.fillStyle = NAVY;
  if (who === 'kodomo') {
    // つみ木
    const y = busy ? Math.abs(Math.sin(t * 5)) * 3 : 0;
    c.fillRect(10, 64, 12, 12);
    c.fillRect(12, 52 - y, 11, 11);
  } else if (who === 'jii') {
    c.fillRect(8, 62, 15, 14);
    c.fillStyle = cut;
    c.fillRect(10.5, 64.5, 10, 7);
  } else if (who === 'baa') {
    // 編み針と毛糸
    const a = busy ? Math.sin(t * 8) * 0.12 : 0;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(30, 50 + a * 20);
    c.lineTo(52, 68);
    c.moveTo(70, 50 - a * 20);
    c.lineTo(46, 68);
    c.stroke();
    c.beginPath();
    c.arc(88, 68, 7, 0, 7);
    c.fill();
  } else if (who === 'juken') {
    // 机の明かりと本
    c.fillRect(74, 66, 22, 4);
    c.fillRect(76, 60, 18, 4.5);
    c.fillRect(75, 71, 21, 5);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(14, 76);
    c.lineTo(9, 54);
    c.lineTo(20, 45);
    c.stroke();
    c.beginPath();
    c.moveTo(15, 42);
    c.lineTo(27, 47);
    c.lineTo(18, 54);
    c.fill();
  } else if (who === 'haha') {
    // なべと、ゆげ
    c.beginPath();
    c.roundRect(76, 62, 20, 14, 3);
    c.fill();
    c.fillRect(73, 59, 26, 3);
    if (busy) {
      c.lineWidth = 2.2;
      c.beginPath();
      for (const q of [82, 90]) {
        c.moveTo(q, 54);
        c.quadraticCurveTo(q + Math.sin(t * 4 + q) * 4, 48, q, 42);
      }
      c.stroke();
    }
  } else if (who === 'denwa') {
    // 受話器と、くるくるの線
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(29, 26);
    c.quadraticCurveTo(23, 36, 31, 47);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 20; i++) c.lineTo(28 - i * 0.9 + Math.sin(i * 1.7) * 3, 48 + i * 1.5);
    c.stroke();
  } else if (who === 'baby') {
    // さくのあるベッド
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(16, 60);
    c.lineTo(84, 60);
    for (let x = 18; x <= 84; x += 9.4) {
      c.moveTo(x, 60);
      c.lineTo(x, 78);
    }
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(74, 0);
    c.lineTo(74, 12);
    c.moveTo(63, 12);
    c.lineTo(85, 12);
    c.stroke();
    for (const [i, x] of [63, 74, 85].entries()) {
      c.beginPath();
      c.arc(x + Math.sin(t * 1.6 + i) * 1.5, 19, 3.6, 0, 7);
      c.fill();
    }
  } else if (who === 'yakin') {
    // かばん
    c.beginPath();
    c.roundRect(76, 60, 19, 15, 2);
    c.fill();
    c.lineWidth = 2;
    c.beginPath();
    c.arc(85.5, 60, 5, Math.PI, 0);
    c.stroke();
  }
}
function cat(c, mood, open, nod, tilt, t, cut) {
  c.beginPath();
  c.ellipse(50, 66, 21, 17, 0, 0, 7);
  c.fill();
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(69, 72);
  c.quadraticCurveTo(88, 72, 84, 54 + Math.sin(t * 1.8) * 5);
  c.stroke();
  c.save();
  c.translate(50, 44 + nod);
  c.rotate(tilt);
  c.beginPath();
  c.moveTo(-16, 2);
  c.lineTo(-17, -20);
  c.lineTo(-6, -12);
  c.lineTo(6, -12);
  c.lineTo(17, -20);
  c.lineTo(16, 2);
  c.ellipse(0, 1, 17, 14, 0, 0, Math.PI);
  c.fill();
  c.strokeStyle = cut;
  c.fillStyle = cut;
  c.lineWidth = 2.4;
  c.beginPath();
  for (const q of [-1, 1]) {
    c.moveTo(q * 7 - 3.6, -1);
    c.quadraticCurveTo(q * 7, mood === 'yawn' ? -5 : 2.6, q * 7 + 3.6, -1);
  }
  c.stroke();
  if (mood === 'yawn') {
    c.beginPath();
    c.ellipse(0, 6.5, 2 + open * 4.5, 1 + open * 6, 0, 0, 7);
    c.fill();
  } else {
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-3.4, 5);
    c.quadraticCurveTo(-1.6, 8, 0, 5);
    c.quadraticCurveTo(1.6, 8, 3.4, 5);
    c.stroke();
  }
  c.restore();
}

/* ---- 窓 ---- */
/** 1つの窓。q: 部屋、U: 画面だけの動き（揺れ、消えぐあい） */
export function pane(c, g, L, i, clock, U = {}) {
  const q = g.rooms[i];
  const w = windowOf(L, i);
  const shake = U.shake > 0 ? Math.sin(clock * 60) * U.shake * 4 : 0;
  c.save();
  c.translate(shake, 0);
  c.fillStyle = '#aab4d6';
  c.fillRect(w.x - 2.5, w.y - 2.5, w.w + 5, w.h + 3);
  c.beginPath();
  c.rect(w.x, w.y, w.w, w.h);
  c.clip();
  const cur = 12 + ((q.look * 7) % 22); // カーテンの幅（%）
  const left = q.look % 2 === 0;
  const night = q.state === 'sleep' || q.state === 'away';
  const fade = q.state === 'sleep' ? Math.min(1, (U.off ?? 1) / 0.3) : 0;
  if (night && fade >= 1 || q.state === 'away') {
    c.fillStyle = q.state === 'away' ? '#33417f' : DARK;
    c.fillRect(w.x, w.y, w.w, w.h);
    if (q.state === 'sleep') {
      c.fillStyle = DRAPE;
      const cw = (w.w * (cur + 14)) / 100;
      c.fillRect(left ? w.x : w.x + w.w - cw, w.y, cw, w.h);
    }
    mullion(c, w, q.state === 'away' ? '#5868a8' : '#3a4988');
    if (q.state === 'away') empty(c, w);
    else if (q.cry) {
      lights(c, w, q, 'cry', 0, clock, FLASH);
    }
    c.restore();
    return;
  }
  const d = drowse(g, i);
  const yawning = q.state === 'yawn';
  let light = LIT;
  if (yawning || d.alert) light = FLASH;
  else if (d.dozy) light = q.who !== 'neko' && d.left < 0.2 && Math.sin(clock * 24) > 0 ? '#ffc466' : DOZE; // もうすぐ、はっとする
  c.fillStyle = light;
  c.fillRect(w.x, w.y, w.w, w.h);
  if (!yawning && !d.dozy) {
    // だいだいの日よけが、まぶたのように、上からおりてくる。半分まで来たら、ねむい
    const h = w.h * 0.5 * d.near;
    c.fillStyle = '#f6a33c';
    c.fillRect(w.x, w.y, w.w, h);
    c.fillStyle = '#c76a10';
    c.fillRect(w.x, w.y + h - 1, w.w, Math.max(2, w.h * 0.035));
  }
  if (yawning) {
    // あくびの光
    c.fillStyle = '#ffe08a';
    c.save();
    c.translate(w.cx, w.cy);
    c.rotate(clock * 0.6);
    for (let k = 0; k < 8; k++) {
      c.rotate(Math.PI / 4);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-w.w * 0.12, w.w);
      c.lineTo(w.w * 0.12, w.w);
      c.fill();
    }
    c.restore();
  }
  mullion(c, w, yawning ? '#e8b04a' : d.dozy ? '#b7600d' : '#d9b05a');
  c.fillStyle = d.dozy && !yawning ? '#c76a10' : '#e9c36a';
  c.fillRect(left ? w.x : w.x + w.w - (w.w * cur) / 100, w.y, (w.w * cur) / 100, w.h);
  const mood = yawning ? 'yawn' : U.gaman > 0 ? 'gaman' : d.dozy ? 'doze' : d.alert ? 'alert' : 'up';
  lights(c, w, q, mood, yawning ? U.yawn ?? 0 : 0, clock, light);
  if (q.state === 'sleep') {
    // 明かりが落ちる
    c.globalAlpha = fade;
    c.fillStyle = DARK;
    c.fillRect(w.x, w.y, w.w, w.h);
    c.globalAlpha = 1;
  }
  c.restore();
}
function mullion(c, w, color) {
  c.fillStyle = color;
  c.fillRect(w.cx - 1.2, w.y, 2.4, w.h);
}
function lights(c, w, q, mood, u, clock, cut) {
  c.save();
  c.translate(w.cx - 50 * w.s, w.y + w.h - 74 * w.s);
  c.scale(w.s, w.s);
  person(c, q.who, mood, u, clock, q.look, cut);
  c.restore();
}
/** からっぽの部屋: いすと、るすの札。 */
function empty(c, w) {
  c.save();
  c.translate(w.cx, w.cy);
  c.scale(w.s, w.s);
  box(c, -21, -13, 42, 25, 3, '#e6eaf6');
  c.fillStyle = NAVY;
  c.font = `400 17px ${DOT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('るす', 0, 1);
  c.restore();
}

/* ---- 電話の線、うつりに行くあくび、縫い目 ---- */
export function wire(c, L, a, b, clock, live) {
  const path = wirePath(L, a, b);
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [w, color] of [[6, SLAB], [3, live ? '#d9600d' : NAVY]]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    for (let i = 0; i <= 90; i++) {
      const [x, y] = path(i / 90);
      const q = live ? Math.sin(i * 0.9 + clock * 40) * 1.5 : 0;
      c.lineTo(x + q, y + q);
    }
    c.stroke();
  }
  c.restore();
}
/** 電話の線は、ベランダの下と、窓のあいだの柱をつたう。 */
function wirePath(L, from, to) {
  const flip = from > to;
  const p = windowOf(L, flip ? to : from);
  const q = windowOf(L, flip ? from : to);
  const band = (w) => w.y + w.h + L.ch * 0.085;
  const right = q.cx >= p.cx;
  const gap = p.cx + (right ? 1 : -1) * (L.cw / 2);
  const col = Math.abs(gap - L.bx) < 2 || Math.abs(gap - L.bx - L.cw * L.cols) < 2 ? p.cx - (right ? 1 : -1) * (L.cw / 2) : gap;
  const pts = [[p.cx, p.y + p.h - 1], [p.cx, band(p)], [col, band(p)], [col, band(q)], [q.cx, band(q)], [q.cx, q.y + q.h - 1]];
  if (flip) pts.reverse();
  const len = pts.slice(1).map((r, i) => Math.abs(r[0] - pts[i][0]) + Math.abs(r[1] - pts[i][1]));
  const all = len.reduce((x, y) => x + y, 0);
  return (u) => {
    let d = Math.max(0, Math.min(1, u)) * all;
    for (let i = 0; i < len.length; i++) {
      if (d <= len[i] || i === len.length - 1) {
        const k = len[i] ? Math.min(1, d / len[i]) : 0;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
      }
      d -= len[i];
    }
    return pts.at(-1);
  };
}
/** あくびのかたまり。小さな雲。 */
export function puff(c, L, from, to, u, wait, phone, clock) {
  const a = windowOf(L, from);
  const b = windowOf(L, to);
  let x;
  let y;
  if (phone) [x, y] = wirePath(L, from, to)(u);
  else {
    const k = Math.min(1, u);
    const e = 1 - (1 - k) ** 2;
    // となりの窓の手前（柱やベランダの上）まで。顔にはかぶせない
    x = a.cx + (b.cx - a.cx) * (0.36 + e * 0.16);
    y = a.cy + (b.cy - a.cy) * (0.36 + e * 0.16);
  }
  const r = (phone ? 6 : 8.5) * Math.max(0.8, a.s) * (0.6 + Math.min(1, u * 2) * 0.4) * (wait > 0.55 ? Math.max(0, 1 - (wait - 0.55) / 0.45) : 1);
  c.save();
  c.translate(x, y + Math.sin(clock * 9) * 1.2);
  for (const [grow, color] of [[2.4, NAVY], [0, FLASH]]) {
    c.fillStyle = color;
    c.beginPath();
    for (const [dx, dy, k] of [[-0.9, 0.2, 0.8], [0, -0.35, 1], [0.95, 0.2, 0.75]]) {
      c.moveTo(dx * r + k * r + grow, dy * r);
      c.arc(dx * r, dy * r, k * r + grow, 0, 7);
    }
    c.fill();
  }
  c.restore();
}
/** うつった道を、ふとんと同じ糸で縫う。u: 縫いぐあい */
export function stitch(c, L, from, to, u, phone, big = 1) {
  const a = windowOf(L, from);
  const b = windowOf(L, to);
  const path = phone ? wirePath(L, from, to) : (k) => [a.cx + (b.cx - a.cx) * k, a.cy + (b.cy - a.cy) * k];
  c.save();
  c.strokeStyle = THREAD;
  c.lineWidth = 3 * big;
  c.lineCap = 'round';
  c.setLineDash([7 * big, 6.5 * big]);
  c.beginPath();
  const n = phone ? 90 : 2;
  for (let i = 0; i <= n; i++) c.lineTo(...path((i / n) * u));
  c.stroke();
  c.restore();
}
/** 眠った順の番号。はじめの1人は、大きな結び目。 */
export function knot(c, L, i, n, root, big = 1) {
  const w = windowOf(L, i);
  const r = Math.max(8, Math.min(15, w.h * 0.27)) * big * (root ? 1.35 : 1);
  c.save();
  c.translate(w.cx, w.cy);
  c.fillStyle = root ? AMBER : CREAM;
  c.beginPath();
  if (root) for (let k = 0; k < 16; k++) c.lineTo(Math.cos((k * Math.PI) / 8) * r * (k % 2 ? 0.8 : 1.12), Math.sin((k * Math.PI) / 8) * r * (k % 2 ? 0.8 : 1.12));
  else c.arc(0, 0, r, 0, 7);
  c.fill();
  c.fillStyle = NAVY;
  c.font = `400 ${Math.round(r * 1.25)}px ${DOT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(n), 0, r * 0.06);
  c.restore();
}

/** 暗い部屋の、さえた目。ときどき、まばたき */
export function awake(c, L, i, t) {
  const w = windowOf(L, i);
  if ((t * 0.37 + i * 0.61) % 1 > 0.93) return;
  const s = w.s;
  const look = Math.sin(t * 0.7 + i * 2) * 1.4;
  c.save();
  c.translate(w.cx, w.y + w.h * 0.84);
  c.scale(s * 1.45, s * 1.45);
  for (const q of [-7.5, 7.5]) {
    c.fillStyle = CREAM;
    c.beginPath();
    c.arc(q, 0, 5.6, 0, 7);
    c.fill();
    c.fillStyle = NAVY;
    c.beginPath();
    c.arc(q + look, 0.6, 2.5, 0, 7);
    c.fill();
  }
  c.restore();
}

/* ---- 屋上の時計 ---- */
/** t: 夜のはじめからの秒、mark: 答えの時刻（毎時この秒）。まだなら null */
export function dial(c, x, y, r, t, mark) {
  c.save();
  c.translate(x, y);
  c.fillStyle = '#4b5a92';
  c.fillRect(-r * 0.16, r * 0.9, r * 0.32, r * 0.5);
  c.beginPath();
  c.arc(0, 0, r * 1.13, 0, 7);
  c.fill();
  c.fillStyle = CREAM;
  c.beginPath();
  c.arc(0, 0, r * 0.98, 0, 7);
  c.fill();
  if (mark !== null) {
    // 答えの時刻に、だいだいのしるし
    const a = (mark / HOUR) * Math.PI * 2 - Math.PI / 2;
    c.fillStyle = AMBER;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r * 0.98, a - 0.26, a + 0.26);
    c.fill();
  }
  c.strokeStyle = NAVY;
  c.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.lineWidth = i % 3 ? r * 0.045 : r * 0.1;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84);
    c.lineTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74);
    c.stroke();
  }
  const m = (t / HOUR) * Math.PI * 2 - Math.PI / 2;
  const h = ((9 + t / HOUR) / 12) * Math.PI * 2 - Math.PI / 2;
  c.lineWidth = r * 0.15;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(h) * r * 0.44, Math.sin(h) * r * 0.44);
  c.stroke();
  c.strokeStyle = '#d9600d';
  c.lineWidth = r * 0.11;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(m) * r * 0.74, Math.sin(m) * r * 0.74);
  c.stroke();
  c.fillStyle = NAVY;
  c.beginPath();
  c.arc(0, 0, r * 0.1, 0, 7);
  c.fill();
  c.restore();
}

/* ---- 掛けぶとん ---- */
export const COLLAR = 24;
/** 1枚の掛けぶとん。上の縁は、まんなかが高い。h: 絵の高さ */
export function quilt(vw, h, px) {
  const q = canvasOf(vw * px, h * px);
  const c = q.getContext('2d');
  c.scale(px, px);
  const sag = SAG(vw);
  const top = (d) => {
    c.beginPath();
    c.moveTo(-20, d + sag);
    c.quadraticCurveTo(vw / 2, d - sag, vw + 20, d + sag);
    c.lineTo(vw + 20, h + 20);
    c.lineTo(-20, h + 20);
    c.closePath();
  };
  const g = c.createLinearGradient(0, 0, vw, 0);
  for (const [k, v] of [[0, '#dd8f1f'], [0.2, '#ffb52e'], [0.5, '#ffc658'], [0.8, '#ffb52e'], [1, '#dd8f1f']]) g.addColorStop(k, v);
  c.fillStyle = CREAM;
  top(2);
  c.fill();
  c.fillStyle = '#b9750f';
  top(COLLAR - 3);
  c.globalAlpha = 0.55;
  c.fill();
  c.globalAlpha = 1;
  c.fillStyle = g;
  top(COLLAR);
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = '#c97c12';
  c.globalAlpha = 0.7;
  c.lineWidth = 2.5;
  c.lineCap = 'round';
  c.setLineDash([9, 8]);
  const step = Math.max(120, vw / Math.max(3, Math.round(vw / 150)));
  c.beginPath();
  for (let x = step / 2; x < vw; x += step) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  for (let y = 150; y < h; y += 150) {
    c.moveTo(-10, y + sag * 0.7);
    c.quadraticCurveTo(vw / 2, y - sag * 0.7, vw + 10, y + sag * 0.7);
  }
  c.stroke();
  c.restore();
  c.save();
  top(2);
  c.clip();
  grain(c, vw, h, 0.8);
  c.restore();
  return q;
}
const SAG = (vw) => Math.min(26, 10 + vw * 0.02);
