/*
 * 「校庭の雪合戦」の絵。ポスターと同じ、こい青と、光の当たった雪の粒と、赤いはちまき。
 * 奥行きのある校庭は view.js。ここは、部品と、子どもたち。
 */
import { CELL, N, SPAN, TALL, cover, depth, reachOf, rng } from './logic.js';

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

/* ---- 壁の絵。1つの壁に、1枚 ---- */
export const HIGH = 90; // 壁の絵の高さ。試合で壁は 81 まで積もる（かくれたまま 600試合）。でこぼこの 2 を足しても切れない高さ
/** 手で積んだ、でこぼこ（絵だけのこと）。 */
export const lump = (x, h) => (Math.sin(x * 0.29 + 1) * 1.1 + Math.sin(x * 0.61) * 0.7 + Math.sin(x * 1.3 + 2) * 0.35) * Math.min(1, h / 14);
export function wallLayer(k) {
  const cv = canvasOf(SPAN * 2 * k, HIGH * k);
  return { cv, c: cv.getContext('2d'), k, old: new Float64Array(N).fill(-9) };
}
/** 変わった列だけを、かき直す。dim: 0 は光の当たる面、1 は影の面 */
export function paintWall(l, snow, dim = 0) {
  let from = N;
  let to = -1;
  for (let i = 0; i < N; i++)
    if (Math.abs(snow[i] - l.old[i]) > 0.08) {
      from = Math.min(from, i);
      to = i;
    }
  if (to < 0) return;
  for (let i = Math.max(0, from - 2); i <= Math.min(N - 1, to + 2); i++) l.old[i] = snow[i];
  const g = grains();
  const { k, c } = l;
  const a = Math.max(0, Math.floor((from - 3) * CELL * k));
  const b = Math.min(l.cv.width, Math.ceil((to + 4) * CELL * k));
  const H = l.cv.height;
  const im = c.createImageData(b - a, H);
  const D = im.data;
  const z = Math.max(1, 3 / k); // 粒は画面の1点より大きくしない
  for (let x = a; x < b; x++) {
    const wx = (x + 0.5) / k - SPAN;
    const h = depth(snow, wx);
    if (h < 0.6) continue;
    const slope = (depth(snow, wx + 4) - depth(snow, wx - 4)) / 8;
    const side = Math.max(-0.3, Math.min(0.3, slope * 0.16));
    const gx = Math.floor(x * z) & 255;
    const top = (HIGH - h - lump(wx, h)) * k;
    for (let y = Math.max(0, Math.floor(top)); y < H; y++) {
      const down = (y - top) / k;
      const q = g[(Math.floor(y * z) & 255) * T + gx];
      const u = Math.max(0, Math.min(1, 0.9 - dim * 0.34 + side - Math.min(0.5, down * 0.017) + (down < 1.6 ? 0.35 : 0) + q * 1.5));
      const i = (y * (b - a) + (x - a)) * 4;
      D[i] = DIM[0] + (LIT[0] - DIM[0]) * u;
      D[i + 1] = DIM[1] + (LIT[1] - DIM[1]) * u;
      D[i + 2] = DIM[2] + (LIT[2] - DIM[2]) * u;
      D[i + 3] = y < top + 1 ? 170 : 255;
    }
  }
  c.putImageData(im, a, 0);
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
  me: { coat: '#14256b', pants: NAVY, band: RED, hair: NAVY },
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
 * 子ども1人。(x, y) は足もと、s は1目もりの画素。
 * k: logic.js の子ども。back: 背中から見る（自分）。pull: 引いた向き { x, y }（x は横、y は下。0〜1）
 */
export function kid(c, x, y, s, k, look, t, { back = false, pull = null } = {}) {
  const big = look.big ?? 1;
  const step = k.out ? Math.max(0, cover(k) - 12) : Math.max(0, reachOf(k) - TALL) * k.up; // 雪にのった分。雪だるまは壁の上に
  c.save();
  c.translate(x, y - step * s);
  const u = (s * TALL) / 74;
  c.scale(u * big, u);
  c.lineCap = c.lineJoin = 'round';
  if (step > 1) {
    // 足もとに固めた雪
    const d = step * s / u + 5;
    c.save();
    c.beginPath();
    c.moveTo(-17, 0);
    c.quadraticCurveTo(0, -7, 17, 0);
    c.quadraticCurveTo(21, d * 0.6, 27, d);
    c.quadraticCurveTo(0, d + 9, -27, d);
    c.quadraticCurveTo(-21, d * 0.6, -17, 0);
    c.clip();
    blob(c, 4, 22, 46);
    c.restore();
  }
  if (k.out) snowman(c, k, look, t, back);
  else body(c, k, look, t, back, pull);
  c.restore();
}
function ribbon(c, x, y, wave, look) {
  c.strokeStyle = look.band;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + 12, y + 2 + wave, x + 25, y - 5 + wave * 1.6);
  c.moveTo(x, y);
  c.quadraticCurveTo(x + 8, y + 10 - wave, x + 20, y + 11 - wave);
  c.stroke();
}
function head(c, x, y, look, t, mood, back) {
  const R = 13;
  const wave = Math.sin(t * 7) * 2.4;
  c.fillStyle = look.hair;
  if (look.tail) {
    for (const q of back ? [0] : [-1, 1]) {
      c.beginPath();
      c.ellipse(x + q * 14, y + (back ? 7 : 3) + wave * 0.3, 5, 8.5, q * -0.4, 0, 7);
      c.fill();
    }
  }
  if (back) {
    c.beginPath();
    c.arc(x, y, R, 0, 7);
    c.fill();
    c.fillStyle = SKIN;
    for (const q of [-1, 1]) {
      c.beginPath();
      c.ellipse(x + q * 13, y + 2.5, 2.4, 3.6, 0, 0, 7);
      c.fill();
    }
    c.strokeStyle = look.band;
    c.lineWidth = 5.4;
    c.beginPath();
    c.moveTo(x - 12.6, y - 3.4);
    c.quadraticCurveTo(x, y + 0.6, x + 12.6, y - 3.4);
    c.stroke();
    ribbon(c, x + 1, y - 1.4, wave, look);
    c.fillStyle = look.band;
    c.beginPath();
    c.ellipse(x, y - 1.4, 4.6, 4, 0, 0, 7);
    c.fill();
    return;
  }
  c.fillStyle = SKIN;
  c.beginPath();
  c.arc(x, y, R, 0, 7);
  c.fill();
  for (const q of [-1, 1]) {
    c.beginPath();
    c.ellipse(x + q * 13, y + 2, 2.4, 3.4, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = c.strokeStyle = '#1a1420';
  c.lineWidth = 2.2;
  if (mood === 'ouch' || mood === 'out') {
    for (const q of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + q * 7.4, y - 1.6);
      c.lineTo(x + q * 3.6, y + 0.8);
      c.lineTo(x + q * 7.4, y + 3);
      c.stroke();
    }
    c.beginPath();
    c.ellipse(x, y + 7.4, 3, 2.2, 0, 0, 7);
    c.fill();
  } else {
    const blink = (t * 0.7 + (look.coat.charCodeAt(2) % 7)) % 3 < 0.09;
    for (const q of [-1, 1]) {
      c.beginPath();
      c.ellipse(x + q * 5, y + 1, 1.8, blink ? 0.4 : 2.5, 0, 0, 7);
      c.fill();
    }
    c.beginPath();
    if (mood === 'shout') {
      c.ellipse(x, y + 7.4, 3.4, 3.4, 0, 0, 7);
      c.fill();
    } else {
      c.arc(x, y + 4.4, 3.2, 0.3, 2.84);
      c.stroke();
    }
    c.fillStyle = '#ee9a86';
    for (const q of [-1, 1]) {
      c.beginPath();
      c.ellipse(x + q * 9, y + 5, 2.3, 1.5, 0, 0, 7);
      c.fill();
    }
  }
  // 前がみ
  c.fillStyle = look.hair;
  c.beginPath();
  c.arc(x, y - 1.2, R + 0.4, Math.PI * 1.02, -0.06);
  c.quadraticCurveTo(x + 6, y - 6.4, x + 1, y - 5.6);
  c.quadraticCurveTo(x - 5, y - 4.4, x - R - 0.4, y - 1.2);
  c.fill();
  if (look.cap) {
    c.fillStyle = look.cap;
    c.beginPath();
    c.arc(x, y - 3.6, R + 0.8, Math.PI, 0);
    c.quadraticCurveTo(x, y - 7.6, x - R - 0.8, y - 3.6);
    c.fill();
    c.beginPath();
    c.ellipse(x, y - 4.8, R + 1, 3.6, 0, 0, Math.PI);
    c.fill();
    return;
  }
  ribbon(c, x + 12, y - 5, wave, look);
  c.strokeStyle = look.band;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(x - 12.4, y - 5.4);
  c.quadraticCurveTo(x, y - 8, x + 12.4, y - 5.4);
  c.stroke();
}
function body(c, k, look, t, back, pull) {
  const up = k.up;
  const hurt = k.dizzy > 0;
  const swing = k.swing > 0 ? 1 - k.swing / 0.34 : -1;
  if (hurt) c.rotate(back ? 0.1 : -0.16);
  const hip = mix(-7, -26, up);
  const neck = hip - mix(4, 20, up);
  const sh = neck + 3;
  // 足: しゃがむと、ひざがまがる。走るときは、かわるがわる上がる
  const go = k.run && !hurt ? Math.sin(t * 15) : 0;
  if (go) c.translate(0, -Math.abs(go) * 3);
  for (const q of [-1, 1]) limb(c, 10, look.pants, q * 5, hip, q * mix(13, 7, up), mix(-9, -13, up), q * mix(9, 7.5, up), -3 - Math.max(0, go * q) * 9);
  limb(c, 24, look.coat, 0, hip - 3, 0, neck + 9);
  if (up > 0.4) {
    // えりの所の、白いマフラー
    c.fillStyle = back ? '#2a3f96' : WHITE;
    c.beginPath();
    c.ellipse(0, neck + 1, 9.5, 3.6, 0, 0, 7);
    c.fill();
  }
  if (look.buttons && !back) {
    c.fillStyle = '#ffd23e';
    for (const q of [0.1, 0.4, 0.7]) {
      c.beginPath();
      c.arc(0, mix(hip, neck, q), 1.8, 0, 7);
      c.fill();
    }
  }
  const hx = 0;
  const hy = neck - 11.5 + (up < 0.3 && !hurt ? Math.sin(t * 3 + k.x) * 0.7 : 0);
  const arm = (ax, ay, bx, by) => {
    limb(c, 8.4, look.coat, ax < 0 ? -9 : 9, sh + 2, ax, ay, bx, by);
    c.fillStyle = back ? RED : look.band === WHITE ? '#e8eeff' : look.cap ?? SKIN;
    c.beginPath();
    c.arc(bx, by, 5.4, 0, 7);
    c.fill();
  };
  const holds = k.hold > 0;
  const g = Math.sqrt(k.big);
  if (holds && back) {
    // うしろへ腕を引いて、ねらう。引くほど、玉は手前へ
    const p = pull ?? { x: 0, y: 0 };
    const [bx, by, r] = [17 + p.x * 16, mix(-34, -58, up) + p.y * 34, 11 + p.y * 4];
    head(c, hx, hy, look, t, '', true);
    arm(-20, sh + 1, -17 - p.x * 5, sh - 15);
    arm(21 + p.x * 6, sh + 4 + p.y * 9, bx, by + r * 0.7);
    snowOn(c, k, hip, neck, hx, hy);
    blob(c, bx, by, r);
    return;
  }
  if (holds) {
    // 頭の上に、かまえる
    const by = hy - 21 - 5 * g + Math.sin(t * 9) * 0.8;
    arm(-19, sh - 2, -24, sh - 14);
    head(c, hx, hy, look, t, 'shout', back);
    arm(19, sh - 9, 13, by + 8 * g);
    blob(c, 11, by, 10.5 * g);
  } else if (k.carry > 0) {
    // もってきた雪を、頭の上にかかえて走る
    head(c, hx, hy, look, t, 'shout', back);
    arm(-19, sh - 9, -17, hy - 14);
    arm(19, sh - 9, 17, hy - 14);
    blob(c, 0, hy - 27, 21);
  } else if (k.run && !hurt) {
    arm(-17, sh + 8, -22 - go * 4, sh + 2 - go * 9);
    head(c, hx, hy, look, t, 'shout', back);
    arm(17, sh + 8, 22 - go * 4, sh + 2 + go * 9);
  } else if (swing >= 0) {
    arm(-17, sh + 9, -21, sh + 17);
    head(c, hx, hy, look, t, 'shout', back);
    if (back) arm(17, sh - 12, 11, sh - 31 + swing * 10);
    else arm(15, sh + 3, 6, sh + 8 + swing * 12);
  } else if (k.glad > 0) {
    // 雪をもらって、ばんざい
    const q = Math.sin(t * 16) * 3;
    arm(-17, sh - 8, -21, sh - 26 + q);
    head(c, hx, hy - Math.abs(q) * 0.6, look, t, 'shout', back);
    arm(17, sh - 8, 21, sh - 26 - q);
  } else if (hurt) {
    head(c, hx, hy, look, t, 'ouch', back);
    arm(-19, sh - 4, -25, sh - 16);
    arm(19, sh - 4, 25, sh - 14);
  } else {
    // しゃがんで、頭をかかえる
    head(c, hx, hy, look, t, '', back);
    arm(-18, sh + 1, mix(-11, -18, up), mix(hy - 5, sh + 18, up));
    arm(18, sh + 1, mix(11, 18, up), mix(hy - 5, sh + 18, up));
  }
  snowOn(c, k, hip, neck, hx, hy);
}
/** 体についた雪。当たるほど、丸くなっていく。 */
function snowOn(c, k, hip, neck, hx, hy) {
  const p = Math.min(1, k.hits / k.tough);
  if (!p) return;
  blob(c, hx - 5, hy - 11, 8 + p * 4);
  if (p > 0.24) blob(c, hx + 8, hy - 9, 5 + p * 5);
  if (p > 0.3) blob(c, -7, mix(hip, neck, 0.55), 7 + p * 9);
  if (p > 0.45) blob(c, 8, mix(hip, neck, 0.2), 6 + p * 10);
  if (p > 0.6) blob(c, 0, hip + 5, 7 + p * 14);
  if (p > 0.75) blob(c, hx - 13, hy + 4, 8);
}
function snowman(c, k, look, t, back) {
  c.rotate(Math.sin(t * 2 + k.x) * 0.02);
  for (const q of [-1, 1]) {
    limb(c, 5.4, look.coat, q * 13, -30, q * 29, -42);
    c.fillStyle = back ? RED : SKIN;
    c.beginPath();
    c.arc(q * 31, -43, 5, 0, 7);
    c.fill();
  }
  blob(c, 0, -20, 24);
  blob(c, 0, -53, 18.5);
  if (!back) {
    // 雪の中から、顔だけ
    c.save();
    c.beginPath();
    c.ellipse(0, -51, 12, 11, 0, 0, 7);
    c.clip();
    head(c, 0, -52, { ...look, cap: null, tail: false, band: 'rgba(0,0,0,0)' }, t, 'out', false);
    c.restore();
    c.fillStyle = NAVY;
    for (const y of [-27, -16]) {
      c.beginPath();
      c.arc(0, y, 2.5, 0, 7);
      c.fill();
    }
  }
  if (look.cap) {
    c.fillStyle = look.cap;
    c.beginPath();
    c.arc(0, -63, 13, Math.PI, 0);
    c.quadraticCurveTo(0, -58, -13, -63);
    c.fill();
  } else {
    c.strokeStyle = look.band;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-16, -61);
    c.quadraticCurveTo(0, -65, 16, -61);
    c.stroke();
    ribbon(c, back ? 2 : 15, -62, Math.sin(t * 7) * 2.4, look);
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
