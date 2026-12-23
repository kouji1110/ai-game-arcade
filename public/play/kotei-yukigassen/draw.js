/*
 * 「校庭の雪合戦」の絵。ポスターと同じ、こい青と、光の当たった雪の粒と、赤いはちまき。
 * 雪は、黒い土の上に積もっている分しかない。
 */
import { BASE, CELL, N, TALL, W, depth, heightOf, rng } from './logic.js';

export const BLUE = '#1c3ba6';
export const NAVY = '#0d1a4d';
export const RED = '#e8321e';
export const SKIN = '#f1c7a6';
export const WHITE = '#fafcff';
const LIT = [250, 252, 255];
const DIM = [150, 172, 232];
export const SANS = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic UI",Meiryo,sans-serif';

export function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
/* ---- 雪の粒（ポスターの雪玉と同じ、光の当てかた） ---- */
const T = 256;
let grain = null;
function grains() {
  if (grain) return grain;
  const hash = (x, y, n) => {
    const v = Math.sin((((x % n) + n) % n) * 127.1 + (((y % n) + n) % n) * 311.7 + n * 7.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const h = new Float32Array(T * T);
  for (const [n, a] of [[16, 0.42], [40, 0.32], [96, 0.26]])
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const u = (x / T) * n;
        const v = (y / T) * n;
        const [i, j] = [Math.floor(u), Math.floor(v)];
        let [f, g] = [u - i, v - j];
        f = f * f * (3 - 2 * f);
        g = g * g * (3 - 2 * g);
        h[y * T + x] += a * ((hash(i, j, n) * (1 - f) + hash(i + 1, j, n) * f) * (1 - g) + (hash(i, j + 1, n) * (1 - f) + hash(i + 1, j + 1, n) * f) * g);
      }
  // 左上からの光で見た、でこぼこ
  grain = new Float32Array(T * T);
  for (let y = 0; y < T; y++)
    for (let x = 0; x < T; x++) {
      const q = h[y * T + x];
      grain[y * T + x] = (q - h[y * T + ((x + T - 2) % T)]) * 2.3 + (q - h[((y + T - 2) % T) * T + x]) * 2.9;
    }
  return grain;
}
const tone = (l) => {
  const u = Math.max(0, Math.min(1, l));
  return [DIM[0] + (LIT[0] - DIM[0]) * u, DIM[1] + (LIT[1] - DIM[1]) * u, DIM[2] + (LIT[2] - DIM[2]) * u];
};
let ballPic = null;
/** 雪玉（1つだけ作って、使い回す）。 */
export function ball() {
  if (ballPic) return ballPic;
  const n = 150;
  const g = grains();
  ballPic = canvasOf(n, n);
  const c = ballPic.getContext('2d');
  const im = c.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const X = (x - n / 2 + 0.5) / (n / 2 - 2);
      const Y = (y - n / 2 + 0.5) / (n / 2 - 2);
      const d = Math.hypot(X, Y);
      const q = g[(y % T) * T + (x % T)];
      if (d > 0.97 + q * 0.09) continue;
      const Z = Math.sqrt(Math.max(0, 1 - d * d));
      const [a, b, e] = tone((-X * 0.42 - Y * 0.62 + Z * 0.6) * 1.2 + 0.1 + q * 1.5);
      const i = (y * n + x) * 4;
      im.data[i] = a;
      im.data[i + 1] = b;
      im.data[i + 2] = e;
      im.data[i + 3] = 255;
    }
  c.putImageData(im, 0, 0);
  return ballPic;
}
export const blob = (c, x, y, r) => c.drawImage(ball(), x - r, y - r, r * 2, r * 2);

/**
 * 雪をかく。l: { cv, c, k 1目もりの画素、low 土の下の余白 }。x0〜x1（校庭の目もり）だけをかき直す。
 */
export function snowLayer(k, high) {
  const cv = canvasOf(W * k, high * k);
  return { cv, c: cv.getContext('2d'), k, high };
}
export function paintSnow(l, snow, x0 = 0, x1 = W) {
  const g = grains();
  const { k, high, c } = l;
  const a = Math.max(0, Math.floor(x0 * k));
  const b = Math.min(l.cv.width, Math.ceil(x1 * k));
  const H = l.cv.height;
  if (b <= a) return;
  const im = c.createImageData(b - a, H);
  const D = im.data;
  const z = Math.max(1, 2.2 / k); // 粒は、画面の1点より大きくしない
  for (let x = a; x < b; x++) {
    const wx = (x + 0.5) / k;
    const h = depth(snow, wx);
    if (h < 0.35) continue;
    const slope = (depth(snow, wx + 3) - depth(snow, wx - 3)) / 6;
    const face = Math.max(-0.5, Math.min(0.42, slope * 0.34));
    const gx = Math.floor(x * z) & 255;
    // 表面は、こぶのある丸い面
    const rough = Math.sin(wx * 0.62) * 0.35 + Math.sin(wx * 1.37 + 2) * 0.3 + g[(9 << 8) + (Math.floor(wx * 1.6) & 255)] * 0.8;
    const top = (high - h + rough) * k;
    for (let y = Math.max(0, Math.floor(top)); y < H; y++) {
      const down = (y - top) / k;
      const q = g[(Math.floor(y * z) & 255) * T + gx];
      const l0 = 0.92 + face - Math.min(0.62, down * 0.02) + q * 1.7;
      const u = l0 < 0 ? 0 : l0 > 1 ? 1 : l0;
      const i = (y * (b - a) + (x - a)) * 4;
      D[i] = DIM[0] + (LIT[0] - DIM[0]) * u;
      D[i + 1] = DIM[1] + (LIT[1] - DIM[1]) * u;
      D[i + 2] = DIM[2] + (LIT[2] - DIM[2]) * u;
      D[i + 3] = y < top + 1 ? 180 : 255;
    }
  }
  c.putImageData(im, a, 0);
}
/** 校庭の外の、平らな雪。 */
export function flat(k, high) {
  const l = snowLayer(k, high);
  paintSnow(l, new Float64Array(N).fill(BASE));
  return l;
}
/** 校庭のはしの、さく。(x, y) は足もと */
export function fence(c, x, y, s, dir) {
  c.lineCap = 'round';
  c.strokeStyle = '#8fa9ee';
  c.lineWidth = 0.7 * s;
  c.beginPath();
  for (let i = 0; i <= 5; i++) {
    c.moveTo(x, y - (8 + i * 9) * s);
    c.lineTo(x + dir * 46 * s, y - (8 + i * 9) * s);
  }
  for (let i = 1; i < 6; i++) {
    c.moveTo(x + dir * i * 9 * s, y);
    c.lineTo(x + dir * i * 9 * s, y - 53 * s);
  }
  c.stroke();
  c.strokeStyle = NAVY;
  c.lineWidth = 3.4 * s;
  c.beginPath();
  for (const q of [0, 46]) {
    c.moveTo(x + dir * q * s, y);
    c.lineTo(x + dir * q * s, y - 57 * s);
  }
  c.stroke();
}
/** どこからどこまで変わったか。前の雪を before に写す。 */
export function changed(snow, before) {
  let a = N;
  let b = -1;
  for (let i = 0; i < N; i++)
    if (Math.abs(snow[i] - before[i]) > 0.06) {
      a = Math.min(a, i);
      b = i;
    }
  if (b < 0) return null;
  for (let i = Math.max(0, a - 2); i <= Math.min(N - 1, b + 2); i++) before[i] = snow[i];
  return [(a - 3) * CELL, (b + 4) * CELL];
}

/* ---- 空と校舎 ---- */
/** ポスターと同じ、手から広がる集中線。(x, y) は手の場所。 */
export function rays(c, x, y, w, h, z, seed = 11, n = 130) {
  const r = rng(seed);
  c.fillStyle = BLUE;
  c.fillRect(0, 0, w, h);
  const far = Math.hypot(w, h) * 1.2;
  for (let i = 0; i < n; i++) {
    const a = -3.3 + r() * 3.5;
    const d = (70 + r() * 190) * z;
    const t = 0.003 + r() * r() * 0.024;
    const q = r();
    c.fillStyle = q < 0.12 ? '#3f64d6' : q < 0.5 ? '#2548bb' : '#17338f';
    c.beginPath();
    c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    c.lineTo(x + Math.cos(a - t) * far, y + Math.sin(a - t) * far);
    c.lineTo(x + Math.cos(a + t) * far, y + Math.sin(a + t) * far);
    c.fill();
  }
}
/** 校舎。時計のまんなかの場所を返す。x はまんなか、y は地面、s は目もり。 */
export function school(c, x, y, s) {
  const p = (X, Y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x + X * s, y - Y * s, w * s, h * s);
  };
  p(-118, 74, 236, 74, '#17328f');
  p(-30, 104, 60, 104, '#17328f');
  p(-122, 78, 244, 5, NAVY);
  p(-34, 108, 68, 5, NAVY);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) p(-110 + i * 25, 64 - j * 28, 17, 16, (i * 3 + j) % 5 === 1 ? '#8fa9ee' : '#2d53c9');
  p(-11, 34, 22, 34, '#2d53c9');
  // 屋根の雪
  c.fillStyle = WHITE;
  for (const [a, b, h] of [[-122, -34, 78], [34, 122, 78], [-34, 34, 108]]) {
    c.beginPath();
    c.moveTo(x + a * s, y - h * s);
    c.quadraticCurveTo(x + ((a + b) / 2) * s, y - (h + 9) * s, x + b * s, y - h * s);
    c.fill();
  }
  return { x, y: y - 84 * s, r: 16.5 * s };
}
/** 時計。u: のこり時間の割合、left: のこりの秒（文字ばんに出す） */
export function clock(c, q, u, left) {
  const hot = left <= 12;
  c.fillStyle = WHITE;
  c.beginPath();
  c.arc(q.x, q.y, q.r, 0, 7);
  c.fill();
  c.lineCap = 'butt';
  c.strokeStyle = '#c4d2fa';
  c.lineWidth = q.r * 0.2;
  c.beginPath();
  c.arc(q.x, q.y, q.r * 0.86, 0, 7);
  c.stroke();
  c.strokeStyle = hot ? RED : '#ffc400';
  c.beginPath();
  c.arc(q.x, q.y, q.r * 0.86, -1.571 + (1 - u) * 6.283, 4.712);
  c.stroke();
  c.strokeStyle = NAVY;
  c.lineWidth = q.r * 0.14;
  c.beginPath();
  c.arc(q.x, q.y, q.r, 0, 7);
  c.stroke();
  c.fillStyle = hot ? RED : NAVY;
  c.font = `900 ${q.r * 0.92}px ${SANS}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(Math.ceil(left)), q.x, q.y + q.r * 0.05);
}

/* ---- 子ども ---- */
const limb = (c, w, color, ...p) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
};
const mix = (a, b, u) => a + (b - a) * u;
/** 見た目: coat 服、band はちまき、cap 帽子 */
export const LOOKS = {
  me: { coat: NAVY, pants: NAVY, band: RED, hair: NAVY },
  けんた: { coat: '#6f8fe8', pants: NAVY, band: WHITE, hair: '#2a1c18' },
  みお: { coat: '#f7b2a2', pants: NAVY, band: WHITE, hair: '#2a1c18', tail: true },
  たく: { coat: '#6f8fe8', pants: '#27428f', cap: '#ffd23e', hair: '#2a1c18' },
  りな: { coat: '#ffd23e', pants: NAVY, band: WHITE, hair: '#2a1c18', tail: true },
  こう: { coat: '#9db6f5', pants: NAVY, cap: RED, hair: '#2a1c18' },
  あや: { coat: '#f7b2a2', pants: '#27428f', band: WHITE, hair: '#2a1c18', tail: true },
  しん: { coat: '#ffd23e', pants: NAVY, band: WHITE, hair: '#2a1c18' },
  しょう: { coat: '#6f8fe8', pants: NAVY, band: WHITE, hair: '#2a1c18' },
  大将: { coat: '#10131f', pants: '#10131f', band: WHITE, hair: '#10131f', big: 1.22, buttons: true },
};
/**
 * 子ども1人。(x, y) は足もと、s は目もり。
 * k: logic.js の子ども。pull: 引いた向き { x, y }（−1〜1。腕を引く）
 */
export function kid(c, x, y, s, k, look, t, pull = null) {
  const big = look.big ?? 1;
  c.save();
  c.translate(x, y);
  const u = (s * TALL * big) / 74;
  c.scale(u * k.face, u);
  c.lineCap = c.lineJoin = 'round';
  if (k.out) snowman(c, k, look, t);
  else body(c, k, look, t, pull ? { x: pull.x * k.face, y: pull.y } : null);
  c.restore();
}
function head(c, hx, hy, look, t, mood) {
  c.fillStyle = SKIN;
  c.beginPath();
  c.arc(hx, hy, 11.5, 0, 7);
  c.fill();
  // 目と口（前をむいている）
  c.fillStyle = '#1a1420';
  c.strokeStyle = '#1a1420';
  c.lineWidth = 2;
  if (mood === 'ouch' || mood === 'out') {
    for (const q of [2, 8]) {
      c.beginPath();
      c.moveTo(hx + q - 2, hy - 1.6);
      c.lineTo(hx + q + 1.4, hy + 0.6);
      c.lineTo(hx + q - 2, hy + 2.6);
      c.stroke();
    }
    c.beginPath();
    c.ellipse(hx + 5, hy + 6.4, 2.6, 1.8, 0, 0, 7);
    c.fill();
  } else {
    const blink = (t * 0.7 + hx) % 3 < 0.09;
    for (const q of [3, 8.4]) {
      c.beginPath();
      c.ellipse(hx + q, hy + 0.6, 1.5, blink ? 0.3 : 2.1, 0, 0, 7);
      c.fill();
    }
    c.beginPath();
    if (mood === 'shout') c.ellipse(hx + 6, hy + 6, 2.5, 3, 0, 0, 7), c.fill();
    else c.arc(hx + 5.4, hy + 4, 2.6, 0.3, 2.6), c.stroke();
  }
  // 髪
  c.fillStyle = look.hair;
  c.beginPath();
  c.arc(hx - 0.6, hy - 2.6, 11.7, Math.PI * 0.98, -0.12);
  c.quadraticCurveTo(hx + 6, hy - 6, hx - 2, hy - 4.4);
  c.quadraticCurveTo(hx - 8, hy + 1, hx - 11, hy + 3);
  c.fill();
  const wave = Math.sin(t * 9) * 2.4;
  if (look.tail) {
    c.beginPath();
    c.ellipse(hx - 14, hy + 2 + wave * 0.4, 4.6, 7.4, 0.5, 0, 7);
    c.fill();
  }
  if (look.cap) {
    c.fillStyle = look.cap;
    c.beginPath();
    c.arc(hx, hy - 3.6, 12, Math.PI, 0);
    c.lineTo(hx + 17, hy - 2.6);
    c.lineTo(hx + 11, hy - 1);
    c.lineTo(hx - 12, hy - 1);
    c.fill();
    return;
  }
  c.strokeStyle = look.band;
  c.lineWidth = 4.6;
  c.beginPath();
  c.moveTo(hx + 10.6, hy - 4.4);
  c.lineTo(hx - 10.4, hy - 3.4);
  c.stroke();
  c.lineWidth = 3.8;
  c.beginPath();
  c.moveTo(hx - 10, hy - 3.4);
  c.quadraticCurveTo(hx - 22, hy - 12 + wave, hx - 32, hy - 3 + wave);
  c.moveTo(hx - 10, hy - 3.4);
  c.quadraticCurveTo(hx - 20, hy - 1 - wave, hx - 27, hy + 6 - wave);
  c.stroke();
}
function body(c, k, look, t, pull) {
  const up = k.up;
  const hurt = k.dizzy > 0;
  const swing = k.swing > 0 ? 1 - k.swing / 0.34 : -1;
  const lean = hurt ? -0.24 : swing >= 0 ? 0.1 : pull ? -0.06 : 0;
  c.rotate(lean);
  // 足: しゃがむと、ひざがまがる
  const hip = mix(-15, -30, up);
  const run = swing >= 0 ? 7 : 0;
  limb(c, 9, look.pants, -1, hip, mix(-12, -8, up) - run, mix(-9, -15, up), mix(-9, -7, up) - run * 1.4, -2);
  limb(c, 9, look.pants, 2, hip, mix(12, 8, up) + run * 0.6, mix(-10, -15, up), mix(9, 7, up) + run, -2);
  const neck = hip - mix(12, 16, up);
  limb(c, 17, look.coat, 0, hip - 2, mix(3, 1, up), neck);
  if (look.buttons) {
    c.fillStyle = '#ffd23e';
    for (const q of [0.25, 0.6, 0.95]) {
      c.beginPath();
      c.arc(4, mix(hip, neck, q), 1.5, 0, 7);
      c.fill();
    }
  }
  const hx = mix(6, 4, up);
  const hy = neck - 15;
  const sh = neck + 1;
  const arm = (w, ax, ay, bx, by, handy = true) => {
    limb(c, w, look.coat, 0, sh, ax, ay, bx, by);
    if (!handy) return;
    c.fillStyle = SKIN;
    c.beginPath();
    c.arc(bx, by, 4.8, 0, 7);
    c.fill();
  };
  const holds = k.hold > 0;
  if (holds) {
    // 腕を引いて、ねらう
    const px = pull ? pull.x : -0.7;
    const py = pull ? pull.y : -0.5;
    const bx = -6 + px * 22;
    const by = sh - 16 - py * 16;
    arm(7.4, 15, sh - 4, 24, sh - 12); // 前の手で、ねらう
    head(c, hx, hy, look, t, 'shout');
    arm(7.6, -10 + px * 4, sh - 6, bx, by);
    blob(c, bx - 1, by - 9 * Math.sqrt(k.big), 10.5 * Math.sqrt(k.big));
  } else if (swing >= 0) {
    // 投げおわり（ポスターの形）
    arm(7.4, -16, sh + 8, -24, sh + 2);
    head(c, hx + 2, hy, look, t, 'shout');
    arm(7.6, 17, sh - 9, 29, sh - 18 + swing * 16);
  } else if (k.glad > 0) {
    // 雪をもらって、ばんざい
    const q = Math.sin(t * 16) * 3;
    arm(7.4, -13, sh - 6, -17, sh - 22 + q);
    head(c, hx, hy - Math.abs(q) * 0.6, look, t, 'shout');
    arm(7.4, 14, sh - 6, 18, sh - 22 - q);
  } else if (hurt) {
    arm(7.4, -14, sh - 4, -22, sh - 14);
    head(c, hx - 3, hy, look, t, 'ouch');
    arm(7.4, 13, sh - 4, 22, sh - 12);
  } else {
    // しゃがんで、頭をかかえる
    arm(7.4, -11, sh + 9, -4, sh + 14);
    head(c, hx, hy + Math.sin(t * 3 + k.x) * 0.6, look, t, '');
    arm(7.4, 13, sh + 8, 12, sh - 4);
  }
  cover(c, k, hip, neck, hx, hy);
}
/** 体についた雪。当たるほど、丸くなっていく。 */
function cover(c, k, hip, neck, hx, hy) {
  const p = Math.min(1, k.hits / k.tough);
  if (!p) return;
  blob(c, hx - 5, hy - 11, 5 + p * 5);
  if (p > 0.24) blob(c, hx + 4, hy - 12.5, 4 + p * 4);
  if (p > 0.3) blob(c, -4, mix(hip, neck, 0.55), 6 + p * 9);
  if (p > 0.45) blob(c, 6, mix(hip, neck, 0.2), 5 + p * 10);
  if (p > 0.6) blob(c, 0, hip + 5, 6 + p * 13);
  if (p > 0.75) blob(c, hx - 11, hy + 2, 8);
}
function snowman(c, k, look, t) {
  const w = Math.sin(t * 2 + k.x) * 0.02;
  c.rotate(w);
  limb(c, 5, look.coat, -12, -30, -27, -40);
  limb(c, 5, look.coat, 12, -30, 27, -42);
  for (const [x, y] of [[-29, -41], [29, -43]]) {
    c.fillStyle = SKIN;
    c.beginPath();
    c.arc(x, y, 4.4, 0, 7);
    c.fill();
  }
  blob(c, 0, -19, 22);
  blob(c, 0, -50, 17);
  // 雪の中から、顔だけ
  c.save();
  c.beginPath();
  c.ellipse(2, -49, 11.5, 10.4, 0, 0, 7);
  c.clip();
  head(c, 0, -48, { ...look, cap: null, tail: false, band: 'rgba(0,0,0,0)' }, t, 'out');
  c.restore();
  if (look.cap) {
    c.fillStyle = look.cap;
    c.beginPath();
    c.arc(0, -60, 11, Math.PI, 0);
    c.lineTo(16, -59);
    c.lineTo(-11, -59);
    c.fill();
  } else {
    c.strokeStyle = look.band;
    c.lineWidth = 4.6;
    c.beginPath();
    c.moveTo(14, -58);
    c.quadraticCurveTo(0, -62, -14, -57);
    c.quadraticCurveTo(-24, -62, -32, -52);
    c.stroke();
  }
  c.fillStyle = NAVY;
  for (const y of [-26, -16]) {
    c.beginPath();
    c.arc(3, y, 2.3, 0, 7);
    c.fill();
  }
}

/* ---- 指、文字、はじけ ---- */
export function finger(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = WHITE;
  c.strokeStyle = NAVY;
  c.lineWidth = 2.6;
  c.beginPath();
  c.roundRect(-5, 0, 10, 26, 5);
  c.roundRect(-12, 16, 24, 21, 7);
  c.stroke();
  c.fill();
  c.restore();
}
/** 引いた向きの、太い矢印。 */
export function arrow(c, x0, y0, x1, y1, wide, color) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < wide * 2) return;
  c.save();
  c.translate(x0, y0);
  c.rotate(a);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, -wide * 0.18);
  c.lineTo(d - wide * 1.6, -wide * 0.5);
  c.lineTo(d - wide * 1.8, -wide * 1.35);
  c.lineTo(d, 0);
  c.lineTo(d - wide * 1.8, wide * 1.35);
  c.lineTo(d - wide * 1.6, wide * 0.5);
  c.lineTo(0, wide * 0.18);
  c.fill();
  c.restore();
}
/** 当たったときの、とがった星と線。u 0〜1 */
export function burst(c, x, y, r, u, seed = 1) {
  const n = rng(seed);
  c.save();
  c.translate(x, y);
  c.globalAlpha = Math.max(0, 1 - u * 1.1);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283 + n() * 0.2;
    const d0 = r * (0.5 + u * 1.2) * (0.8 + n() * 0.4);
    const d1 = d0 + r * (0.5 + n() * 1.1) * (1 - u * 0.4);
    const t = 0.02 + n() * 0.05;
    c.fillStyle = i % 3 ? WHITE : NAVY;
    c.beginPath();
    c.moveTo(Math.cos(a) * d1, Math.sin(a) * d1);
    c.lineTo(Math.cos(a - t) * d0, Math.sin(a - t) * d0);
    c.lineTo(Math.cos(a + t) * d0, Math.sin(a + t) * d0);
    c.fill();
  }
  c.restore();
}
export function word(c, x, y, text, size, color = NAVY, back = WHITE, alpha = 1, tilt = 0) {
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, alpha));
  c.translate(x, y);
  c.rotate(tilt);
  c.font = `900 ${size}px ${SANS}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.3;
  c.strokeStyle = back;
  c.strokeText(text, 0, 0);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}
/** 雪のしるし: ついた数だけ雪玉、のこりは穴。(x, y) はまんなか。 */
export function pips(c, x, y, r, n, all) {
  const step = r * 2.5;
  const x0 = x - ((all - 1) * step) / 2;
  c.fillStyle = 'rgba(13,26,77,.72)';
  c.beginPath();
  c.roundRect(x0 - r * 1.7, y - r * 1.7, (all - 1) * step + r * 3.4, r * 3.4, r * 1.7);
  c.fill();
  for (let i = 0; i < all; i++) {
    c.beginPath();
    c.arc(x0 + i * step, y, r, 0, 7);
    if (i < n) {
      c.fillStyle = WHITE;
      c.fill();
    } else {
      c.strokeStyle = '#8fa9ee';
      c.lineWidth = Math.max(1, r * 0.3);
      c.stroke();
    }
  }
}
export const topOf = (k) => k.y + (k.out ? TALL * 0.95 : heightOf(k));
