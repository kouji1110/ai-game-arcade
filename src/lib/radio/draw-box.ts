/**
 * The picture of the long programme: the 当直's desk, the box with the pile getting lower, the letter
 * being read, and through the window the season it was written in (so the year runs backwards).
 */
import { clamp01, ease, lerp } from '../film/engine';
import { LETTERS, PARTS, boxLines, letterDate, type Letter, type SenderId } from './box';
import type { Voice } from './cast';
import { mix } from './draw';
import { mulberry } from './rng';
import type { Line } from './schedule';

const TAU = Math.PI * 2;
const INK = '#1b1b22';
const FONT = '"M PLUS 1 Display", "Hiragino Sans", "Noto Sans JP", sans-serif';
type Pt = readonly [number, number];

export interface BoxMoment {
  /** The letter on the desk, 0 before the first. */
  no: number;
  /** Seconds since it was laid there. */
  since: number;
  /** The words of the letter itself said so far. */
  words: readonly string[];
  voice?: Voice;
  /** Seconds since the door was looked at, at the very end. */
  door?: number;
}

/** What lies on the desk `t` seconds into part `n`, whose lines have been laid out in time. */
export function boxMoment(n: number, laid: readonly Line[], t: number): BoxMoment {
  const script = boxLines(n);
  const said = laid.findLastIndex((l) => t >= l.at);
  if (said < 0) return { no: n === 1 ? 0 : PARTS[n - 2].letters[4].no, since: 99, words: [] };
  const { no } = script[Math.min(said, script.length - 1)];
  const first = script.findIndex((l) => l.no === no);
  const words = laid.slice(first, said + 1).filter((l) => l.voice !== 'desk').map((l) => l.text).filter((s) => no > 0 && s.startsWith('「')).map((s) => s.replace(/^「|」$/g, ''));
  const line = laid[said];
  const doorAt = laid.findIndex((l) => l.text.startsWith('観測する。戸の前'));
  return {
    no,
    since: t - laid[first].at,
    words,
    ...(t < line.at + line.len && { voice: line.voice }),
    ...(doorAt >= 0 && said >= doorAt && { door: t - laid[doorAt].at }),
  };
}

export function drawBox(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, m: BoxMoment, still = false): void {
  const s = Math.min(height / 560, width / 620);
  const W = width / s;
  const H = height / s;
  const D = H - 132;
  const t = still ? 0 : sec % 3600;
  const letter: Letter | undefined = LETTERS[m.no - 1];
  const total = LETTERS.length;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const oval = (x: number, y: number, rx: number, ry: number, fill: string, from = 0, to = TAU) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, from, to);
    ctx.fill();
  };
  const shape = (fill: string, pts: readonly Pt[]) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  const path = (pts: readonly Pt[], stroke: string, w: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const text = (words: string, x: number, y: number, size: number, fill = INK, align: CanvasTextAlign = 'left', weight = 700) => {
    ctx.fillStyle = fill;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
  };
  const sunflower = (x: number, y: number, r: number, stem: number) => {
    path([[x, y], [x, y + stem]], '#4f8a4a', r * 0.28);
    for (let i = 0; i < 10; i++) oval(x + Math.cos((i / 10) * TAU) * r * 0.72, y + Math.sin((i / 10) * TAU) * r * 0.72, r * 0.36, r * 0.36, '#f6c02c');
    oval(x, y, r * 0.56, r * 0.56, '#6d4322');
  };
  const pudding = (x: number, y: number, k: number) => {
    shape('#f3cf6b', [[x - 30 * k, y], [x - 21 * k, y - 34 * k], [x + 21 * k, y - 34 * k], [x + 30 * k, y]]);
    shape('#7a431d', [[x - 23.5 * k, y - 25 * k], [x - 21 * k, y - 34 * k], [x + 21 * k, y - 34 * k], [x + 23.5 * k, y - 25 * k]]);
    oval(x, y - 34 * k, 21 * k, 5 * k, '#8f5226');
  };

  // The room.
  rect(0, 0, W, H, '#35506b');
  rect(0, D - 34, W, 40, '#2c435b');

  // The window, and the season the letter was written in.
  const [year, month] = (letter?.date ?? '2026-12-23').split('-').map(Number);
  const winter = month === 12 || month <= 2;
  const look = winter ? ['#b9c6d6', '#eef1f4'] : month <= 5 ? ['#a8d6ee', '#a9cf7c'] : month <= 9 ? ['#5cb2ea', '#6fae55'] : ['#d9c39a', '#c08a4c'];
  const wx = 34;
  const ww = W - 68;
  const wy = 30;
  const wh = D - 92;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, 10);
  ctx.clip();
  const base = wy + wh;
  rect(wx, wy, ww, wh, look[0]);
  oval(wx + ww * 0.24, base + 60, ww * 0.5, 170, mix(look[1], look[0], 0.35));
  oval(wx + ww * 0.86, base + 66, ww * 0.42, 150, mix(look[1], look[0], 0.2));
  // The bridge, half green and half blue.
  const by = base - 64;
  rect(wx, by, ww / 2, 11, '#2f8f5b');
  rect(wx + ww / 2, by, ww / 2, 11, '#2f6fc0');
  for (let i = 0; i < 9; i++) rect(wx + (ww / 9) * (i + 0.5) - 4, by, 8, 50, i < 4.5 ? '#2f8f5b' : '#2f6fc0');
  rect(wx, base - 40, ww, 40, look[1]);
  const flowers = month >= 8 && month <= 9 ? (year === 2024 ? 1 : year === 2025 ? 40 : 160) : 0;
  const r = mulberry(5);
  for (let i = 0; i < flowers; i++) {
    const row = i / flowers;
    const x = flowers === 1 ? wx + 66 : wx + ((i * 61.8) % 100) / 100 * ww;
    const size = flowers === 1 ? 20 : lerp(9, flowers > 40 ? 24 : 16, row);
    sunflower(x, base - (flowers === 1 ? 92 : lerp(flowers > 40 ? 150 : 74, 26, row)) + r() * 10, size, 120);
  }
  if (month >= 3 && month <= 5) {
    path([[wx + 60, base], [wx + 64, base - 120]], '#6d5140', 12);
    for (const [dx, dy, q] of [[0, -150, 46], [-40, -120, 34], [44, -122, 38]] as const) oval(wx + 62 + dx, base + dy, q, q * 0.8, month < 5 ? '#f3bccb' : '#7fb65c');
  }
  if (winter || month >= 10) {
    const fall = mulberry(11);
    for (let i = 0; i < 46; i++) {
      const x = wx + fall() * ww + Math.sin(t * 0.7 + i) * 9;
      const y = wy + ((fall() * wh + t * (18 + fall() * 20)) % wh);
      if (winter) oval(x, y, 3.2, 3.2, '#ffffff');
      else if (i < 14) oval(x, y, 7, 4, i % 2 ? '#b4532a' : '#d8913a');
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#e8e2d4';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, 10);
  ctx.stroke();

  // The desk.
  rect(0, D, W, H - D, '#8a5a3c');
  rect(0, D, W, 10, '#a56f4b');

  // The box that was a letter box, with what is left of the pile. Sheets lie a little crooked.
  const bx = 34;
  const bw = 132;
  const left = total - m.no;
  const jitter = mulberry(3);
  const pileTop = D - 84;
  for (let i = 0; i < total; i++) {
    const dx = (jitter() - 0.5) * 16;
    const shade = jitter();
    if (i < left) rect(bx + 12 + dx, pileTop - i * 4.1 + 40, bw - 24, 4.6, shade < 0.16 ? '#f2d8a0' : shade < 0.3 ? '#cfe0ea' : i % 2 ? '#fffaf0' : '#e6dcc6', 1);
  }
  rect(bx, D - 58, bw, 92, '#c8432f', 8);
  rect(bx, D - 58, bw, 13, '#a83524', 6);
  rect(bx + 26, D - 26, bw - 52, 11, '#40140d', 5);

  // The 当直's machine: a lamp that is lit while it talks, and its loudspeaker.
  const mx = W - 178;
  rect(mx, D - 84, 146, 114, '#e9e3d3', 14);
  oval(mx + 48, D - 32, 33, 33, '#3a3a44');
  for (let i = 0; i < 4; i++) path([[mx + 26, D - 44 + i * 8], [mx + 70, D - 44 + i * 8]], '#686875', 2.5);
  oval(mx + 112, D - 56, 10, 10, m.voice === 'desk' ? '#f4e04d' : '#a9a595');
  if (m.voice === 'desk') for (const q of [0, 1, 2]) path([[mx + 98 + q * 14, D - 74], [mx + 94 + q * 18, D - 86 - (q === 1 ? 6 : 0)]], '#f4e04d', 4);
  for (let i = 0; i < 3; i++) rect(mx + 94, D - 32 + i * 14, 38, 6, '#8d897b', 3);

  if (m.door !== undefined) {
    // The two who heard it on the radio, each with a tray.
    const open = still ? 1 : ease(clamp01(m.door / 1.4));
    const dw = 250;
    const dx = W / 2 - dw / 2;
    const dy = D - 316;
    rect(dx - 14, dy - 14, dw + 28, D - dy + 14, '#e8e2d4', 6);
    rect(dx, dy, dw, D - dy, '#f6dfa8');
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dw, D - dy);
    ctx.clip();
    const person = (x: number, h: number, coat: string, hair: string, long: boolean) => {
      const top = D - h;
      if (long) rect(x - 34, top + 12, 68, 92, hair, 30);
      rect(x - 44, top + 74, 88, h, coat, 34);
      rect(x - 11, top + 54, 22, 30, '#e9b48c');
      oval(x, top + 36, 29, 33, '#f3c49e');
      oval(x, top + 22, 31, 24, hair, Math.PI, TAU);
      if (!long) rect(x - 31, top + 16, 62, 11, hair, 5);
      oval(x - 10, top + 40, 3, 3.6, INK);
      oval(x + 10, top + 40, 3, 3.6, INK);
      path([[x - 8, top + 52], [x, top + 55], [x + 8, top + 52]], '#9c4a3a', 3);
      rect(x - 50, top + 144, 100, 9, '#8a3324', 4);
      pudding(x, top + 144, 1.05);
      oval(x - 42, top + 150, 9, 8, '#f3c49e');
      oval(x + 42, top + 150, 9, 8, '#f3c49e');
    };
    person(dx + 68, 250, '#7a4d86', '#2c2430', true);
    person(dx + 184, 276, '#3f7a68', '#5a3a22', false);
    ctx.restore();
    // The door swings away.
    rect(dx, dy, dw * (1 - open * 0.94), D - dy, '#6b8f9c');
    return;
  }

  // The letter on the desk.
  if (!letter) {
    text(`${total}通`, W / 2, D * 0.5, 92, '#ffffff', 'center', 800);
    return;
  }
  const k = still ? 1 : ease(clamp01(m.since / 0.55));
  const pw = Math.min(330, W - 270);
  const ph = 296;
  const px = lerp(bx, W / 2 - pw / 2, k);
  const py = lerp(D - 120, 56, k);
  ctx.save();
  ctx.translate(px + pw / 2, py + ph / 2);
  ctx.rotate(lerp(-0.3, ((letter.no * 37) % 7 - 3) * 0.006, k));
  ctx.scale(lerp(0.35, 1, k), lerp(0.35, 1, k));
  ctx.translate(-pw / 2, -ph / 2);
  // The mayor writes at length.
  const thick = letter.from === 'mayor' ? (letter.no === 8 ? 1 : 12) : 1;
  for (let i = thick; i > 0; i--) rect(i * 2.2, i * 2.6, pw, ph, i % 2 ? '#d6cdb8' : '#efe7d4', 4);
  rect(0, 0, pw, ph, letter.from === 'box' ? '#e3e6e8' : '#fffaf0', 4);
  text(`${letter.no}`, 20, 44, 34, INK, 'left', 800);
  const noW = ctx.measureText(`${letter.no}`).width;
  text('通目', 24 + noW, 43, 15, '#5d5a55');
  text(letterDate(letter), 20, 68, 15, '#5d5a55');
  stamp(letter.from, pw - 56, 46);
  path([[20, 84], [pw - 20, 84]], '#d9d0bd', 2);

  if (letter.from === 'tiny' && letter.no === 7) {
    const word = m.words[m.words.length - 1];
    if (word) text(word, pw / 2, 252, 160, INK, 'center', 800);
  } else {
    const size = letter.from === 'tiny' ? (letter.no === 14 ? 17 : letter.no === 25 ? 5 : 2) : 20;
    let y = 84 + size * 1.7;
    ctx.font = `600 ${size}px ${FONT}`;
    for (const w of m.words) {
      let row = '';
      for (const ch of [...w, '\n']) {
        if (ch !== '\n' && (ctx.measureText(row + ch).width <= pw - 40 || '、。」』'.includes(ch))) row += ch;
        else {
          text(row, 20, y, size, INK, 'left', 600);
          y += size * 1.5;
          row = ch;
        }
      }
      y += size * 0.3;
    }
  }
  ctx.restore();

  /** What each writer sticks on the corner. */
  function stamp(from: SenderId, x: number, y: number) {
    const grounds: Record<SenderId, string> = {
      pudding: '#f2b8a6', next: '#bcd7c4', pan: '#c9d3dc', lid: '#c9d3dc', seed: '#a9d8f2', quiz: '#f6e27a', aim: '#d5c6ea',
      tiny: '#e6dfd0', mayor: '#cdb98a', stars: '#26305e', once: '#d8d8d0', tanaka: '#4a4a55', hut: '#b8c8d6', box: '#c8432f',
    };
    rect(x - 34, y - 34, 68, 68, grounds[from], 5);
    if (from === 'pudding') pudding(x, y + 18, 0.82);
    else if (from === 'next') {
      rect(x - 18, y - 4, 36, 26, '#fffaf0');
      shape('#8a4a3a', [[x - 25, y - 3], [x, y - 24], [x + 25, y - 3]]);
      rect(x - 5, y + 7, 10, 15, '#5b5f6b');
    } else if (from === 'pan') {
      rect(x - 20, y - 8, 40, 26, '#4a5563', 7);
      path([[x + 20, y - 2], [x + 30, y - 2]], '#4a5563', 6);
      path([[x - 24, y - 9], [x + 24, y - 9]], '#2d3540', 5);
    } else if (from === 'lid') {
      oval(x, y + 10, 26, 18, '#4a5563', Math.PI, TAU);
      path([[x - 27, y + 11], [x + 27, y + 11]], '#2d3540', 5);
      oval(x, y - 12, 6, 6, '#2d3540');
    } else if (from === 'seed') sunflower(x, y - 6, 17, 38);
    else if (from === 'quiz') text('？', x, y + 17, 46, INK, 'center', 800);
    else if (from === 'aim') {
      path([[x - 12, y + 24], [x - 12, y - 23]], '#4a3b66', 5);
      shape('#e0573e', [[x - 10, y - 23], [x + 22, y - 12], [x - 10, y]]);
    } else if (from === 'tiny') oval(x, y, 1.6, 1.6, INK);
    else if (from === 'mayor') {
      oval(x, y + 15, 29, 7, INK);
      rect(x - 17, y - 22, 34, 36, INK, 3);
      rect(x - 17, y + 3, 34, 7, '#c8432f');
    } else if (from === 'stars') {
      const pts: Pt[] = [[-20, 14], [-6, -4], [8, 6], [21, -18]];
      path(pts.map(([dx, dy]) => [x + dx, y + dy] as const), '#8d97c9', 2);
      for (const [dx, dy] of pts) oval(x + dx, y + dy, 4, 4, '#ffffff');
    } else if (from === 'once') for (const [dx, dy] of [[-12, 14], [2, 2], [-8, -12], [8, -22]] as const) oval(x + dx, y + dy, 5, 8, '#6a6a62');
    else if (from === 'tanaka') {
      oval(x, y + 2, 20, 23, '#f3c49e');
      rect(x - 25, y - 9, 50, 14, '#111116', 3);
    } else if (from === 'hut') {
      rect(x - 13, y - 6, 26, 28, '#6d5140');
      shape('#2c435b', [[x - 19, y - 5], [x, y - 24], [x + 19, y - 5]]);
      rect(x - 6, y + 1, 12, 9, '#f4e04d');
    } else {
      rect(x - 20, y - 14, 40, 32, '#8f2a1b', 4);
      rect(x - 12, y - 4, 24, 6, '#fffaf0', 3);
    }
  }
}
