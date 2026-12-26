/*
 * 「縁側おはじき」の絵。ポスターと同じ、日のあたる板と、ガラス。
 * ガラスは、下の板を本当に曲げて見せる（おはじきが動くと、板のすき間が中でゆがむ）。
 */
import { CUP, H, R, TIP, W } from './logic.js';

export const SANS = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic UI",Meiryo,sans-serif';
export const CREAM = '#f3dfb8';
export const DARK = '#2a160b';
export const YELLOW = '#ffe500';
/** 光を通す割合。青緑、赤、黄、緑、紫、すきとおった水色 */
const GLASS = [[0.1, 0.74, 0.86], [0.93, 0.15, 0.11], [0.98, 0.7, 0.12], [0.24, 0.72, 0.28], [0.58, 0.34, 0.88], [0.8, 0.9, 0.95]];
const LX = 0.56;
const LY = 0.83;

export function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
/** 板の位置 → 画面。横長の画面では、板ごと左へ回す（相手は左）。 */
export const at = (v, x, y) => (v.sw ? [v.ox + y * v.s, v.oy + (W - x) * v.s] : [v.ox + x * v.s, v.oy + y * v.s]);
export const from = (v, X, Y) => (v.sw ? { x: W - (Y - v.oy) / v.s, y: (X - v.ox) / v.s } : { x: (X - v.ox) / v.s, y: (Y - v.oy) / v.s });
export const dirTo = (v, x, y) => (v.sw ? [y, -x] : [x, y]);
export const dirFrom = (v, X, Y) => (v.sw ? { x: -Y, y: X } : { x: X, y: Y });

/* ---- 板 ---- */
const h2 = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const noise = (x, y) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = x - i;
  const b = y - j;
  const u = a * a * (3 - 2 * a);
  const v = b * b * (3 - 2 * b);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
};
let plankCache = null;
/** 縁側の板。画面の向きで置く（長いほうへ木目が走る）。 */
export function planks() {
  if (plankCache) return plankCache;
  const k = 1.5;
  const c = canvasOf(W * k, H * k);
  const g = c.getContext('2d');
  const im = g.createImageData(c.width, c.height);
  const wide = 60; // 板の幅
  for (let j = 0; j < c.height; j++)
    for (let i = 0; i < c.width; i++) {
      const x = (i / k) * 3;
      const y = (j / k) * 3;
      const b = Math.floor(i / k / wide);
      const e = i / k - b * wide;
      const s = b * 37;
      const wv = noise(x / 90 + s, y / 420 + s) * 5;
      const grain = 0.5 + 0.5 * Math.sin(x / 13 + wv * 3.2);
      const fine = noise(x / 2.4, y / 80 + s);
      let q = 0.72 + grain * 0.16 + fine * 0.3 + h2(b, 3) * 0.2;
      if (e < 1.5) q *= 0.26;
      else if (e < 2.7) q *= 1.2;
      const o = (j * c.width + i) * 4;
      im.data[o] = 146 * q;
      im.data[o + 1] = 86 * q;
      im.data[o + 2] = 43 * q;
      im.data[o + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  // 障子ごしの冬の日。ななめの光
  g.globalCompositeOperation = 'soft-light';
  const sun = g.createLinearGradient(0, 0, 0, 210 * k);
  sun.addColorStop(0, 'rgba(255,226,160,0.62)');
  sun.addColorStop(1, 'rgba(255,226,160,0)');
  g.fillStyle = sun;
  for (const [x, w] of [[-108, 74], [-14, 74], [80, 74], [174, 74], [268, 74]]) {
    g.beginPath();
    g.moveTo(x * k, 0);
    g.lineTo((x + w) * k, 0);
    g.lineTo((x + w + 100) * k, 210 * k);
    g.lineTo((x + 100) * k, 210 * k);
    g.fill();
  }
  plankCache = c;
  return c;
}

/* ---- ガラス ---- */
const sprites = [];
const SP = 96; // 影まで入る、1枚の絵の大きさ（中心は 40,40、半径は 26）
const CR = 26;
function sprite(n) {
  if (sprites[n]) return sprites[n];
  const T = GLASS[n];
  const under = canvasOf(SP, SP);
  const over = canvasOf(SP, SP);
  const a = under.getContext('2d');
  const b = over.getContext('2d');
  const ia = a.createImageData(SP, SP);
  const ib = b.createImageData(SP, SP);
  for (let y = 0; y < SP; y++)
    for (let x = 0; x < SP; x++) {
      const o = (y * SP + x) * 4;
      const X = (x + 0.5 - 40) / CR;
      const Y = (y + 0.5 - 40) / CR;
      const r = Math.sqrt(X * X + Y * Y);
      // 影と、影の中に集まる光
      const dx = X - LX * 0.62;
      const dy = Y - LY * 0.62;
      const u = dx * LX + dy * LY;
      const v = -dx * LY + dy * LX;
      const d = Math.sqrt((u / 1.3) ** 2 + (v / 0.97) ** 2);
      const m = Math.max(0, Math.min(1, (1.08 - d) / 0.16));
      const ca = Math.min(1, 1.25 * Math.exp(-(((u - 0.62) / 0.34) ** 2) - (v / (0.2 + 0.34 * Math.max(0, 1 - u))) ** 2) + 0.55 * Math.exp(-(((d - 0.86) / 0.07) ** 2)) * Math.max(0, u));
      for (let k = 0; k < 3; k++) ia.data[o + k] = 255 * T[k] * ca;
      ia.data[o + 3] = 255 * m * (0.58 + ca * 0.3);
      // ガラスの面: ふち、下に集まる光、まどの映りこみ
      const inn = Math.max(0, Math.min(1, (1.01 - r) * CR * 0.8));
      if (inn > 0) {
        const lit = Math.max(0, X * LX + Y * LY);
        const glow = Math.min(1, lit * lit * r * r * r * 1.7);
        const rim = r ** 14;
        const hx = (X + 0.5 + 0.12 * Y * Y) * 3.6;
        const hy = (Y + 0.46 + 0.14 * X * X) * 3.6;
        const p = hx + hy * 0.3;
        const q = hy - hx * 0.3;
        const win = Math.abs(p) < 0.72 && Math.abs(q) < 1 && Math.abs(p) > 0.09 && Math.abs(q) > 0.09 ? 0.9 : 0;
        const shade = Math.min(0.75, 0.62 * rim * (lit < 0.2 ? 1 : 0.15));
        const al = 1 - (1 - glow * 0.85) * (1 - shade);
        const g = al ? (glow * 0.85) / al : 0;
        const w = win;
        const fa = 1 - (1 - al) * (1 - w);
        for (let k = 0; k < 3; k++) {
          const c = Math.min(255, 60 + 230 * T[k]) * g;
          ib.data[o + k] = fa ? (c * al * (1 - w) + 255 * w) / fa : 0;
        }
        ib.data[o + 3] = 255 * fa * inn;
      }
    }
  a.putImageData(ia, 0, 0);
  b.putImageData(ib, 0, 0);
  sprites[n] = { under, over, tint: `rgb(${T.map((t) => Math.round(255 * Math.min(1, t * 0.96 + 0.05))).join(',')})` };
  return sprites[n];
}
/** 影。板の上に、先にぜんぶかく。 */
export function shade(c, X, Y, r, n, alpha = 1) {
  const k = r / CR;
  c.globalAlpha = alpha;
  c.drawImage(sprite(n).under, X - 40 * k, Y - 40 * k, SP * k, SP * k);
  c.globalAlpha = 1;
}
/** ガラス。base: 下に見えているもの（曲げて見せる）。 */
export function bead(c, X, Y, r, n, base, alpha = 1) {
  const q = sprite(n);
  c.save();
  c.globalAlpha = alpha;
  c.beginPath();
  c.arc(X, Y, r, 0, 7);
  c.save();
  c.clip();
  if (base) {
    const f = 0.62;
    const sx = (X - r * f) * base.k + base.x;
    const sy = (Y - r * f) * base.k + base.y;
    c.drawImage(base.img, sx, sy, 2 * r * f * base.k, 2 * r * f * base.k, X - r, Y - r, 2 * r, 2 * r);
  } else {
    c.fillStyle = '#c9a77c';
    c.fillRect(X - r, Y - r, 2 * r, 2 * r);
  }
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = q.tint;
  c.fillRect(X - r, Y - r, 2 * r, 2 * r);
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = alpha * 0.34;
  c.fillRect(X - r, Y - r, 2 * r, 2 * r);
  c.restore();
  const k = r / CR;
  c.globalAlpha = alpha;
  c.drawImage(q.over, X - 40 * k, Y - 40 * k, SP * k, SP * k);
  c.restore();
}

/* ---- 動かない所 ---- */
/** 障子の前の部屋、板、庭。大きさが変わるときだけかく。 */
export function room(c, v, w) {
  c.fillStyle = '#5a3218'; // 柱
  c.fillRect(0, 0, v.w, v.h);
  const p = v.panel;
  // 障子
  c.fillStyle = '#efe5cd';
  c.fillRect(p.x, p.y, p.w, p.h);
  c.fillStyle = '#c9b48c';
  const cell = 62 * v.u;
  for (let x = p.x + (p.w % cell) / 2; x < p.x + p.w; x += cell) c.fillRect(x, p.y, 2.4 * v.u, p.h);
  for (let y = p.y + p.h - cell * 0.62; y > p.y; y -= cell * 0.8) c.fillRect(p.x, y, p.w, 2.4 * v.u);
  // 庭
  const g = v.garden;
  c.fillStyle = '#8fa3a6';
  c.fillRect(g.x, g.y, g.w, g.h);
  c.fillStyle = '#eef2f1';
  const bump = 34 * v.u;
  const along = v.sw ? g.h : g.w;
  c.beginPath();
  for (let i = 0; i <= along / bump + 1; i++) {
    const z = 9 * v.u + h2(i, 4) * 7 * v.u;
    if (v.sw) c.rect(g.x + z, g.y + i * bump - 1, g.w, bump + 2);
    else c.rect(g.x + i * bump - 1, g.y + z, bump + 2, g.h);
  }
  c.fill();
  for (let i = 0; i <= along / bump + 1; i++) {
    const z = 9 * v.u + h2(i, 4) * 7 * v.u;
    c.beginPath();
    if (v.sw) c.ellipse(g.x + z, g.y + (i + 0.5) * bump, 7 * v.u, bump * 0.56, 0, 0, 7);
    else c.ellipse(g.x + (i + 0.5) * bump, g.y + z, bump * 0.56, 7 * v.u, 0, 0, 7);
    c.fill();
  }
  // 板
  const b = planks();
  c.save();
  const [x0, y0] = at(v, 0, 0);
  c.translate(x0, y0);
  if (v.sw) c.rotate(-Math.PI / 2);
  c.scale(v.s, v.s);
  c.drawImage(b, 0, 0, W, H);
  // 縁のあかるい角と、下の影
  c.fillStyle = '#c98f55';
  c.fillRect(0, H - 3, W, 3);
  c.fillStyle = 'rgba(30,20,20,0.45)';
  c.fillRect(0, H, W, 6);
  // 敷居
  c.fillStyle = '#5a3218';
  c.fillRect(0, -7, W, 7);
  c.fillStyle = 'rgba(20,8,0,0.4)';
  c.fillRect(0, 0, W, 4);
  for (const f of w.wools) futon(c, f);
  for (const q of w.cups) {
    c.save();
    c.translate(q.x, q.y);
    if (v.sw) c.rotate(Math.PI / 2);
    yunomi(c);
    c.restore();
  }
  c.restore();
}
function futon(c, f) {
  c.fillStyle = 'rgba(20,8,0,0.4)';
  c.beginPath();
  c.roundRect(f.x + 3, f.y + 5, f.w, f.h, 9);
  c.fill();
  c.fillStyle = '#7e2f3a';
  c.beginPath();
  c.moveTo(f.x + 4, f.y + 4);
  c.quadraticCurveTo(f.x + f.w / 2, f.y - 3, f.x + f.w - 4, f.y + 4);
  c.quadraticCurveTo(f.x + f.w + 3, f.y + f.h / 2, f.x + f.w - 4, f.y + f.h - 4);
  c.quadraticCurveTo(f.x + f.w / 2, f.y + f.h + 3, f.x + 4, f.y + f.h - 4);
  c.quadraticCurveTo(f.x - 3, f.y + f.h / 2, f.x + 4, f.y + 4);
  c.fill();
  // 七宝の柄
  c.save();
  c.clip();
  c.strokeStyle = 'rgba(243,223,184,0.42)';
  c.lineWidth = 1.1;
  const q = f.w / 4;
  for (let i = 0; i <= 8; i++)
    for (let j = 0; j <= 8; j++) {
      if ((i + j) % 2) continue;
      c.beginPath();
      c.arc(f.x + (i * q) / 2, f.y + (j * q) / 2, q / 2, 0, 7);
      c.stroke();
    }
  c.restore();
  c.fillStyle = CREAM;
  for (const [a, b] of [[4, 4], [f.w - 4, 4], [4, f.h - 4], [f.w - 4, f.h - 4], [f.w / 2, f.h / 2]]) {
    c.beginPath();
    c.arc(f.x + a, f.y + b, 2.6, 0, 7);
    c.fill();
  }
}
function yunomi(c) {
  c.fillStyle = 'rgba(20,8,0,0.45)';
  c.beginPath();
  c.ellipse(6, 9, CUP + 2, CUP, 0, 0, 7);
  c.fill();
  c.fillStyle = '#e9e2d2';
  c.beginPath();
  c.arc(0, 0, CUP, 0, 7);
  c.fill();
  c.strokeStyle = '#35507f';
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(0, 0, CUP - 2.4, 0, 7);
  c.stroke();
  c.fillStyle = '#6f7f3a';
  c.beginPath();
  c.arc(0, 0, CUP - 6, 0, 7);
  c.fill();
  c.fillStyle = '#a5b35c';
  c.beginPath();
  c.ellipse(1.5, 2, CUP - 10, CUP - 10.5, 0, 0, 7);
  c.fill();
  c.strokeStyle = '#e9e2d2';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-4, -2);
  c.lineTo(4, 1.6); // 茶柱
  c.stroke();
}

/* ---- 動く所 ---- */
/** 指で引いた線。u: 0〜1（どこまで引いたか） */
export function chalk(c, v, a, b, u, color = CREAM, bad = false) {
  const [x0, y0] = at(v, a.x, a.y);
  const [x1, y1] = at(v, b.x, b.y);
  const d = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / d;
  const uy = (y1 - y0) / d;
  const r = (R + 3) * v.s;
  const end = Math.max(r, r + (d - 2 * r) * u);
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineCap = 'round';
  c.lineWidth = 3.4 * v.s;
  c.setLineDash(bad ? [2 * v.s, 8 * v.s] : [9 * v.s, 7 * v.s]);
  c.beginPath();
  c.moveTo(x0 + ux * r, y0 + uy * r);
  const stop = u >= 1 ? Math.max(r, end - 9 * v.s) : end; // 矢じりの分はあける
  c.lineTo(x0 + ux * stop, y0 + uy * stop);
  c.stroke();
  c.setLineDash([]);
  if (u >= 1) {
    const q = 8 * v.s;
    const ex = x0 + ux * (d - r + 1 * v.s);
    const ey = y0 + uy * (d - r + 1 * v.s);
    c.beginPath();
    c.moveTo(ex, ey);
    c.lineTo(ex - ux * q - uy * q * 0.72, ey - uy * q + ux * q * 0.72);
    c.lineTo(ex - ux * q + uy * q * 0.72, ey - uy * q - ux * q * 0.72);
    c.fill();
  }
  return [x0 + ux * end, y0 + uy * end];
}
export function ring(c, v, p, t, color, dash = false, grow = 1) {
  const [x, y] = at(v, p.x, p.y);
  c.strokeStyle = color;
  c.lineWidth = 3 * v.s;
  if (dash) {
    c.setLineDash([6 * v.s, 5 * v.s]);
    c.lineDashOffset = -t * 14 * v.s;
  }
  c.beginPath();
  c.arc(x, y, (R + 4.5 + Math.sin(t * 5) * 1.1) * v.s * grow, 0, 7);
  c.stroke();
  c.setLineDash([]);
}
/** はじいた跡。 */
export function scratch(c, v, pts, color, w) {
  if (pts.length < 2) return;
  c.strokeStyle = color;
  c.lineWidth = w * v.s;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(...at(v, p[0], p[1])) : c.moveTo(...at(v, p[0], p[1]))));
  c.stroke();
}
/** 引いている強さと向き。len: 0〜1 */
export function sling(c, v, a, dx, dy, len, see = 7) {
  const [x, y] = at(v, a.x, a.y);
  const [ux, uy] = dirTo(v, dx, dy);
  const s = v.s;
  // 向き（短い点線。どこまで行くかは、書かない）
  c.fillStyle = '#ffffff';
  const n = Math.round(see * (0.4 + len * 0.6)); // 強い相手ほど、短い
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 1 - i / (n + 1);
    c.beginPath();
    c.arc(x + ux * (R + 8 + i * 9) * s, y + uy * (R + 8 + i * 9) * s, (2.9 - i * 0.13) * s, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  // 引いた指
  const pull = (R + 6 + len * 52) * s;
  c.strokeStyle = CREAM;
  c.lineWidth = 2.2 * s;
  c.beginPath();
  c.moveTo(x - ux * (R + 3) * s, y - uy * (R + 3) * s);
  c.lineTo(x - ux * pull, y - uy * pull);
  c.stroke();
  // 強さの目もり（10で、いっぱい）
  const base = Math.atan2(uy, ux) + Math.PI;
  for (let i = 0; i < 10; i++) {
    const a0 = base + (i - 4.5) * 0.24;
    c.strokeStyle = i < Math.round(len * 10) ? (len > 0.75 ? '#ff5a3c' : YELLOW) : 'rgba(255,255,255,0.3)';
    c.lineWidth = 4.4 * s;
    c.beginPath();
    c.arc(x, y, (R + 13) * s, a0 - 0.085, a0 + 0.085);
    c.stroke();
  }
}
/** 2枚のあいだを通る、自分の指先。p: 指先、f: 本当にさわっている所（なければ、まうえから） */
export function fingertip(c, v, p, f) {
  const [x, y] = at(v, p.x, p.y);
  if (f) {
    const [X, Y] = at(v, f.x, f.y);
    c.strokeStyle = 'rgba(255,244,226,0.75)';
    c.lineCap = 'round';
    c.lineWidth = TIP * 2 * v.s;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  c.fillStyle = YELLOW;
  c.strokeStyle = DARK;
  c.lineWidth = 1.2 * v.s;
  c.beginPath();
  c.arc(x, y, (TIP + 0.6) * v.s, 0, 7);
  c.stroke();
  c.fill();
}
/** 相手の手。(X, Y) は指先。mode: 'line' 線を引く、'flick' はじく。wind: 構え 0〜1 */
export function hand(c, X, Y, s, ang, sleeve, skin, wind) {
  c.save();
  c.translate(X, Y);
  c.rotate(ang);
  c.scale(s, s);
  c.fillStyle = 'rgba(20,8,0,0.28)';
  c.beginPath();
  c.ellipse(-36, 10, 34, 10, 0, 0, 7);
  c.fill();
  // そで
  c.fillStyle = sleeve;
  c.beginPath();
  c.moveTo(-48, -13);
  c.quadraticCurveTo(-66, -17, -92, -24);
  c.lineTo(-92, 24);
  c.quadraticCurveTo(-66, 17, -48, 13);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(0,0,0,0.16)';
  c.fillRect(-52, -13.4, 4, 26.8);
  c.fillStyle = skin;
  c.strokeStyle = 'rgba(110,52,20,0.6)';
  c.lineWidth = 1.5;
  c.lineJoin = 'round';
  // 手の甲と、にぎった3本
  c.beginPath();
  c.moveTo(-49, -9);
  c.quadraticCurveTo(-34, -14, -25, -8);
  c.quadraticCurveTo(-17, -2, -19, 5);
  c.quadraticCurveTo(-22, 13, -34, 12);
  c.quadraticCurveTo(-42, 12, -49, 9);
  c.closePath();
  c.fill();
  c.stroke();
  for (const [x, y] of [[-21, 1.5], [-23, 6.2], [-27, 10.2]]) {
    c.beginPath();
    c.ellipse(x, y, 5.6, 3, 0.35, 0, 7);
    c.fill();
    c.stroke();
  }
  // 人さし指。はじく前は、親指で押さえて、ためる
  c.save();
  c.translate(-27, -5);
  c.rotate(-wind * 0.75);
  c.beginPath();
  c.moveTo(0, -4);
  c.lineTo(23, -2);
  c.quadraticCurveTo(28, 1.6, 23, 4.4);
  c.lineTo(0, 4);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(20.5, -1);
  c.quadraticCurveTo(26, 0.6, 22, 2.6); // つめ
  c.stroke();
  c.restore();
  // 親指
  c.beginPath();
  c.ellipse(-29, -9.5 - wind * 2, 9, 3.8, 0.28 - wind * 0.5, 0, 7);
  c.fill();
  c.stroke();
  c.restore();
}
/** 取った分の、木の皿。6つのくぼみ。 */
export function tray(c, x, y, cell, got, goal, vertical, hot) {
  const n = goal;
  const w = vertical ? cell : cell * n;
  const h = vertical ? cell * n : cell;
  c.fillStyle = 'rgba(20,8,0,0.35)';
  c.beginPath();
  c.roundRect(x - 3, y + 1, w + 8, h + 6, cell * 0.42);
  c.fill();
  c.fillStyle = hot ? '#9a5a2c' : '#7a4522';
  c.beginPath();
  c.roundRect(x - 4, y - 4, w + 8, h + 8, cell * 0.42);
  c.fill();
  for (let i = 0; i < n; i++) {
    const cx = x + (vertical ? cell / 2 : (i + 0.5) * cell);
    const cy = y + (vertical ? (i + 0.5) * cell : cell / 2);
    c.fillStyle = '#4a2812';
    c.beginPath();
    c.arc(cx, cy, cell * 0.41, 0, 7);
    c.fill();
    c.fillStyle = '#5b3318';
    c.beginPath();
    c.arc(cx, cy + cell * 0.05, cell * 0.35, 0, 7);
    c.fill();
    if (i < got.length) bead(c, cx, cy, cell * 0.36, got[i], null);
  }
}
export const trayAt = (x, y, cell, i, vertical) => [x + (vertical ? cell / 2 : (i + 0.5) * cell), y + (vertical ? (i + 0.5) * cell : cell / 2)];
export function word(c, x, y, text, size, color, back, alpha = 1, tilt = 0) {
  c.save();
  c.globalAlpha = Math.max(0, alpha);
  c.translate(x, y);
  c.rotate(tilt);
  c.font = `900 ${size}px ${SANS}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = back;
  c.lineWidth = size * 0.28;
  c.strokeText(text, 0, 0);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}
/** まばたき。u: 0 開いている、1 閉じている（部長の番だけ） */
export function eyelid(c, v, u) {
  if (u <= 0) return;
  c.fillStyle = '#1b0f0a';
  const h = v.h * 0.56 * u;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(v.w, 0);
  c.lineTo(v.w, h * 0.7);
  c.quadraticCurveTo(v.w / 2, h * 1.25, 0, h * 0.7);
  c.fill();
  c.beginPath();
  c.moveTo(0, v.h);
  c.lineTo(v.w, v.h);
  c.lineTo(v.w, v.h - h * 0.7);
  c.quadraticCurveTo(v.w / 2, v.h - h * 1.05, 0, v.h - h * 0.7);
  c.fill();
}
