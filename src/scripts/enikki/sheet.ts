/**
 * One page of the picture diary, drawn on a canvas: on the page of the site and, larger, on the picture for
 * grandmother. The form is printed in green, what the child did is crayon and pencil, the teacher's part is red.
 */
import { dateWords, praiseOf, squares, type Entry, type Place, type SkyMark } from '../../lib/enikki';
import { mulberry } from '../../lib/radio/rng';
import { bucho, footprint, hanamaru, outline, weather } from './lines';

export interface Box { x: number; y: number; w: number; h: number }
export interface Sheet {
  w: number;
  h: number;
  /** Where the date and the weather stand. */
  head: Box;
  frame: Box;
  pics: Box[];
  grid: Box & { cell: number; cols: number; rows: number };
  /** The strip at the foot: the place for the はなまる on the left, the tortoise's road. */
  foot: Box;
  stamp: { x: number; y: number; r: number };
}
/** stack: the first picture large, two below. side: the two beside it. spread: an open notebook, pictures left, words right. */
export type Shape = 'stack' | 'side' | 'spread';

export function layout(w: number, shape: Shape, cols = shape === 'side' ? 16 : shape === 'spread' ? 12 : 10, rows = shape === 'stack' ? 10 : 8): Sheet {
  const m = Math.max(12, w * (shape === 'spread' ? 0.03 : 0.04));
  const half = shape === 'spread' ? (w - m * 3) / 2 : w - m * 2;
  const right = shape === 'spread' ? m * 2 + half : m;
  const gap = Math.max(12, half * 0.036);
  const head: Box = { x: right, y: m * 0.7, w: half, h: Math.max(44, half * (shape === 'side' ? 0.09 : 0.125)) };
  const top = shape === 'spread' ? m : head.y + head.h + gap * 0.5;
  const pad = half * 0.026;
  const pics: Box[] = [];
  let high: number;
  if (shape === 'side') {
    const s = (0.75 * (half - 3 * pad) - pad) / 2.25;
    const big = half - 3 * pad - s;
    pics.push({ x: m + pad, y: top + pad, w: big, h: big * 0.75 });
    for (const i of [0, 1]) pics.push({ x: m + pad * 2 + big, y: top + pad + i * (s * 0.75 + pad), w: s, h: s * 0.75 });
    high = big * 0.75 + pad * 2;
  } else {
    const big = half - 2 * pad;
    const s = (half - 3 * pad) / 2;
    pics.push({ x: m + pad, y: top + pad, w: big, h: big * 0.75 });
    for (const i of [0, 1]) pics.push({ x: m + pad + i * (s + pad), y: top + pad * 2 + big * 0.75, w: s, h: s * 0.75 });
    high = big * 0.75 + s * 0.75 + pad * 3;
  }
  const frame: Box = { x: m, y: top, w: half, h: high };
  const cell = half / cols;
  const grid = { x: right, y: shape === 'spread' ? head.y + head.h + gap * 0.5 : top + high + gap, w: half, h: cell * rows, cell, cols, rows };
  const r = Math.max(38, half * (shape === 'side' ? 0.075 : shape === 'spread' ? 0.1 : 0.105));
  const foot: Box = { x: right, y: grid.y + grid.h + gap * 0.6, w: half, h: r * 2.5 };
  if (shape === 'spread') {
    // The road runs along the lower edge of the spread.
    foot.h = Math.max(foot.h, top + high - foot.y);
  }
  return { w, h: Math.max(foot.y + foot.h + m * 0.5, frame.y + frame.h + m), head, frame, pics, grid, foot, stamp: { x: foot.x + r * 1.28, y: foot.y + foot.h / 2, r } };
}

export interface Look { paper: string; print: string; grid: string; ink: string; pencil: string; red: string }
export const DAY: Look = { paper: '#ffffff', print: '#2c7a58', grid: '#a3d3bb', ink: '#34363f', pencil: '#a0a3ad', red: '#e63a28' };
export const NIGHT: Look = { paper: '#1b1e1e', print: '#7cc4a2', grid: '#365a4a', ink: '#eceef2', pencil: '#80858f', red: '#ff6350' };

export interface View {
  ymd: string;
  sky: SkyMark;
  places: readonly Place[];
  /** In the order in which they were done: that is how they are told. */
  entries: readonly Entry[];
  /** Today's page shows the outlines that wait for a picture; an old one leaves its place white. */
  open: boolean;
  /** How far the tortoise has come: 0 not here, 1 his head, 2 half way, 3 at the place for the はなまる, 4 it is there and he is going home, 5 he has gone. */
  bucho: 0 | 1 | 2 | 3 | 4 | 5;
  pic(e: Entry): CanvasImageSource | undefined;
  /** 0…1: how much of a new entry is on the paper already; 1 for all others. */
  wet(e: Entry): number;
}
export const JI = '"Enikki", "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';

/* ---------- crayon ---------- */

let grain: HTMLCanvasElement | undefined;
/** Where wax and lead do not reach the hollows of the paper. */
function hollows(): HTMLCanvasElement {
  if (grain) return grain;
  const n = 220;
  grain = Object.assign(document.createElement('canvas'), { width: n, height: n });
  const g = grain.getContext('2d')!;
  const r = mulberry(5);
  for (let i = 0; i < 1500; i++) {
    g.globalAlpha = 0.08 + r() * 0.26;
    g.beginPath();
    g.ellipse(r() * n, r() * n, 0.6 + r() * 1.5, 0.5 + r() * 0.9, -0.9 + r() * 0.5, 0, 7);
    g.fill();
  }
  return grain;
}
const paper = (g: CanvasRenderingContext2D, w: number, h: number, k: number) => {
  g.globalCompositeOperation = 'destination-out';
  const p = g.createPattern(hollows(), 'repeat')!;
  p.setTransform(new DOMMatrix().scale(k));
  g.fillStyle = p;
  g.fillRect(0, 0, w, h);
};
/** A picture coloured in with a crayon, `u` of it done: back and forth, a little paper left between the strokes. */
function coloured(img: CanvasImageSource, w: number, h: number, seed: number, u: number): HTMLCanvasElement {
  const cv = Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
  const g = cv.getContext('2d')!;
  const r = mulberry(seed);
  const step = h * 0.052;
  const lean = h * 0.62;
  const pts: [number, number][] = [];
  let side = 0;
  for (let d = -lean + step * 0.8; d < w - step * 0.3; d += step * (0.82 + r() * 0.36)) {
    // One stroke from the lower left to the upper right, ending where the hand happens to turn.
    const cut = (t: number): [number, number] => [d + lean * t, h * (1 - t)];
    const from = Math.max(0.028, (step * 0.5 - d) / lean) + (r() - 0.25) * 0.03;
    const to = Math.min(0.972, (w - step * 0.5 - d) / lean) - (r() - 0.25) * 0.03;
    if (to - from < 0.02) continue;
    pts.push(...(side ? [cut(to), cut(from)] : [cut(from), cut(to)]));
    side = 1 - side;
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = step * 1.2;
  if (u < 1) g.setLineDash([len * u, len]);
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.setLineDash([]);
  // The stripes a crayon leaves along its way
  g.globalCompositeOperation = 'destination-out';
  for (let i = 1; i < pts.length; i += 2) {
    const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
    for (let k = 0; k < 2; k++) {
      const off = (r() - 0.5) * step;
      const [p, q] = [r() * 0.5, 0.5 + r() * 0.5];
      g.globalAlpha = 0.04 + r() * 0.13;
      g.lineWidth = step * (0.1 + r() * 0.22);
      g.beginPath();
      g.moveTo(ax + (bx - ax) * p + off, ay + (by - ay) * p);
      g.lineTo(ax + (bx - ax) * q + off, ay + (by - ay) * q);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  paper(g, w, h, Math.max(1, h / 330));
  g.globalCompositeOperation = 'source-in';
  g.drawImage(img, 0, 0, w, h);
  return cv;
}
/** The outline of a game in pencil: drawn straight, then bent a little everywhere, as a hand would have it. */
function pencilled(game: string, w: number, h: number, color: string, seed: number): HTMLCanvasElement {
  const make = () => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
  const [one, two, out] = [make(), make(), make()];
  const k = Math.min(w / 400, h / 300);
  const g = one.getContext('2d')!;
  g.translate((w - 400 * k) / 2, (h - 300 * k) / 2);
  g.scale(k, k);
  outline(g, game, color);
  const wave = (t: number, q: number) => (Math.sin(t * 0.045 + seed + q) * 2.6 + Math.sin(t * 0.13 + seed * 2 + q) * 1.1) * k;
  const g2 = two.getContext('2d')!;
  const g3 = out.getContext('2d')!;
  const strip = Math.max(1, Math.round(k * 2));
  for (let y = 0; y < h; y += strip) g2.drawImage(one, 0, y, w, strip, wave(y / k, 0), y, w, strip);
  for (let x = 0; x < w; x += strip) g3.drawImage(two, x, 0, strip, h, x, wave(x / k, 3), strip, h);
  paper(g3, w, h, Math.max(0.8, k));
  return out;
}
/** Finished ones are kept: the page draws them again and again. */
const done = new Map<string, HTMLCanvasElement>();
function keep(key: string, cv: HTMLCanvasElement): HTMLCanvasElement {
  if (done.size > 24) done.delete(done.keys().next().value!);
  done.set(key, cv);
  return cv;
}

/* ---------- the page ---------- */

const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** The font is a thin pen; a child presses hard. */
function thick(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, k = 0.034): void {
  g.strokeStyle = g.fillStyle;
  g.lineWidth = size * k;
  g.lineJoin = 'round';
  g.fillText(text, x, y);
  g.strokeText(text, x, y);
}
/** One letter as a child writes it: never twice the same, never quite straight. */
function letter(g: CanvasRenderingContext2D, ch: string, x: number, y: number, size: number, r: () => number): void {
  g.save();
  g.translate(x + (r() - 0.5) * size * 0.14, y + (r() - 0.5) * size * 0.14);
  g.rotate((r() - 0.5) * 0.24);
  const k = 0.92 + r() * 0.2;
  g.scale(k, k);
  thick(g, ch, 0, 0, size);
  g.restore();
}

export function drawSheet(g: CanvasRenderingContext2D, s: Sheet, v: View, look: Look, px = 1): void {
  g.save();
  g.fillStyle = look.paper;
  g.fillRect(0, 0, s.w, s.h);
  g.textBaseline = 'middle';
  header(g, s, v, look);

  // The box for the pictures
  g.strokeStyle = look.grid;
  g.lineWidth = Math.max(2, s.frame.w * 0.006);
  g.beginPath();
  g.roundRect(s.frame.x, s.frame.y, s.frame.w, s.frame.h, s.frame.w * 0.018);
  g.stroke();
  v.places.forEach((p, i) => {
    const b = s.pics[i];
    const img = p.entry && v.pic(p.entry);
    const u = p.entry ? v.wet(p.entry) : 0;
    if ((!p.entry && v.open) || (p.entry && (!img || u < 1))) {
      // The pencil stays under the crayon until it is covered. Below a waiting one stands its name.
      const name = p.entry ? 0 : i ? 40 : 60;
      const [w, h] = [b.w * 0.88, Math.max(40, (b.h - name) * 0.88)];
      const key = `${p.game} ${w.toFixed(1)} ${h.toFixed(1)} ${px} ${look.pencil} ${!img}`;
      let cv = done.get(key);
      cv ??= keep(key, pencilled(p.game, w * px, h * px, p.entry && !img ? look.ink : look.pencil, seedOf(p.game) % 7));
      g.drawImage(cv, b.x + (b.w - w) / 2, b.y + (b.h - name - h) / 2, w, h);
    }
    if (!p.entry || !img || !u) return;
    const key = `${b.w.toFixed(1)} ${px} ${p.entry.i?.length} ${p.entry.i?.slice(-40)}`;
    let cv = done.get(key);
    if (!cv) {
      cv = coloured(img, b.w * px, b.h * px, seedOf(v.ymd + p.game), u);
      if (u >= 1) keep(key, cv);
    }
    g.drawImage(cv, b.x, b.y, b.w, b.h);
  });

  words(g, s, v, look);
  footer(g, s, v, look);
  g.restore();
}

function header(g: CanvasRenderingContext2D, s: Sheet, v: View, look: Look): void {
  const { x, y, w, h } = s.head;
  const d = dateWords(v.ymd);
  const r = mulberry(seedOf(v.ymd));
  // On a small phone the whole line gets a little smaller, so that it does not run into the weather.
  const line = `${d.month}${d.day}${d.week}`;
  g.font = `400 100px ${JI}`;
  const need = (g.measureText(line).width * 0.66 + g.measureText('がつにちようびてんき').width * 0.34 + 100) / 100;
  const fit = Math.min(1, (w - h * 1.2) / (need * h));
  const big = h * 0.66 * fit;
  const small = Math.max(12, h * 0.32 * fit);
  let at = x + 2;
  const print = (text: string) => {
    g.font = `400 ${small}px ${JI}`;
    g.fillStyle = look.print;
    g.textAlign = 'left';
    thick(g, text, at, y + h * 0.66, small);
    at += g.measureText(text).width + big * 0.16;
  };
  const write = (text: string) => {
    g.font = `400 ${big}px ${JI}`;
    g.fillStyle = look.ink;
    g.textAlign = 'center';
    for (const ch of text) {
      const cw = g.measureText(ch).width;
      letter(g, ch, at + cw / 2, y + h * 0.54, big, r);
      at += cw;
    }
    at += big * 0.1;
  };
  write(d.month);
  print('がつ');
  write(d.day);
  print('にち');
  write(d.week);
  print('ようび');
  const k = (h * 1.02) / 100;
  g.font = `400 ${small}px ${JI}`;
  g.fillStyle = look.print;
  g.textAlign = 'right';
  thick(g, 'てんき', x + w - h * 1.12, y + h * 0.66, small);
  g.save();
  g.translate(x + w - h * 1.04, y);
  g.scale(k, k);
  weather(g, v.sky);
  g.restore();
}

function words(g: CanvasRenderingContext2D, s: Sheet, v: View, look: Look): void {
  const { x, y, w, h, cell, cols, rows } = s.grid;
  g.strokeStyle = look.grid;
  g.lineWidth = Math.max(1, cell * 0.035);
  g.beginPath();
  for (let i = 1; i < cols; i++) {
    g.moveTo(x + i * cell, y);
    g.lineTo(x + i * cell, y + h);
  }
  for (let i = 1; i < rows; i++) {
    g.moveTo(x, y + i * cell);
    g.lineTo(x + w, y + i * cell);
  }
  g.stroke();
  g.lineWidth *= 2;
  g.strokeRect(x, y, w, h);
  const size = cell * 0.76;
  g.fillStyle = look.ink;
  g.textAlign = 'center';
  let col = 0;
  for (const e of v.entries) {
    const r = mulberry(seedOf(v.ymd + e.s));
    const list = squares([e.s], rows);
    const all = list.reduce((a, c) => a + c.length, 0);
    let left = Math.floor(all * v.wet(e) + 0.001);
    for (const line of list) {
      line.forEach((q, i) => {
        if (left-- <= 0) return;
        const cx = x + w - (col + 0.5) * cell;
        const cy = y + (i + 0.5) * cell;
        const [, ch, end] = /^(.*?)([、。]*)$/u.exec(q)!;
        g.font = `400 ${ch.length > 1 ? size * 0.82 : size}px ${JI}`;
        // The long sound stands upright in a column.
        if (/[ー〜]/.test(ch)) {
          g.save();
          g.translate(cx, cy);
          g.rotate(Math.PI / 2);
          g.scale(1, -1);
          thick(g, ch, 0, 0, size);
          g.restore();
        } else if (/[ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/.test(ch)) letter(g, ch, cx + cell * 0.1, cy - cell * 0.08, size, r);
        else if (ch !== ' ') letter(g, ch, cx, cy, size, r);
        if (end) {
          g.font = `400 ${size}px ${JI}`;
          g.textAlign = 'left';
          thick(g, end[0], cx + cell * 0.2, cy + cell * 0.02, size);
          g.textAlign = 'center';
        }
      });
      col++;
    }
  }
}

/** Two lines of about the same length. */
function split(text: string): string[] {
  const parts = text.split(' ');
  let best = [text];
  for (let i = 1; i < parts.length; i++) {
    const two = [parts.slice(0, i).join(' '), parts.slice(i).join(' ')];
    if (Math.max(two[0].length, two[1].length) < Math.max(...best.map((q) => q.length))) best = two;
  }
  return best;
}
function footer(g: CanvasRenderingContext2D, s: Sheet, v: View, look: Look): void {
  const { foot, stamp } = s;
  const ground = foot.y + foot.h * 0.93;
  const k = (stamp.r * 1.62) / 90;
  g.save();
  g.beginPath();
  g.rect(foot.x - s.w * 0.05, foot.y - foot.h, foot.w + s.w * 0.1, foot.h * 3);
  g.clip();
  if (v.bucho < 4) {
    g.strokeStyle = look.grid;
    g.lineWidth = Math.max(2, stamp.r * 0.055);
    g.setLineDash([stamp.r * 0.16, stamp.r * 0.16]);
    g.beginPath();
    g.arc(stamp.x, stamp.y, stamp.r, 0, 7);
    g.stroke();
    g.setLineDash([]);
    g.font = `400 ${Math.max(13, stamp.r * 0.34)}px ${JI}`;
    g.fillStyle = look.print;
    g.textAlign = 'center';
    thick(g, 'はなまる', stamp.x, stamp.y, stamp.r * 0.34);
  }
  const stand = (x: number, face: 1 | -1, scale: number, red?: string) => {
    g.save();
    g.translate(x, ground);
    g.scale(scale * face, scale);
    bucho(g, { red, ink: look.ink });
    g.restore();
  };
  const end = foot.x + foot.w;
  if (v.bucho === 1) stand(end + 62 * k, 1, k);
  else if (v.bucho === 2) stand(foot.x + foot.w * 0.72, 1, k);
  else if (v.bucho === 3) {
    stand(stamp.x + stamp.r + 122 * k, 1, k);
    const [bx, size] = [stamp.x + stamp.r + 200 * k, Math.max(16, stamp.r * 0.46)];
    g.font = `400 ${size}px ${JI}`;
    g.textAlign = 'left';
    g.fillStyle = look.ink;
    const room = end - bx;
    if (room > size * 4.4) ['めを', 'つぶってね'].forEach((t, i) => thick(g, t, bx, foot.y + foot.h * 0.34 + i * size * 1.35, size));
  } else if (v.bucho >= 4) {
    g.save();
    g.translate(stamp.x, stamp.y);
    g.rotate(-0.14);
    const q = (stamp.r * 2.5) / 200;
    g.scale(q, q);
    g.translate(-100, -96);
    g.globalAlpha = 0.92;
    hanamaru(g, look.red);
    g.restore();
    const lines = split(praiseOf(v.ymd));
    const x = stamp.x + stamp.r * 1.45;
    const size = Math.min(stamp.r * 0.56, (end - x) / Math.max(...lines.map((t) => t.length + 0.4)));
    g.font = `400 ${size}px ${JI}`;
    g.fillStyle = look.red;
    g.textAlign = 'left';
    lines.forEach((t, i) => thick(g, t, x, foot.y + foot.h * 0.2 + i * size * 1.3, size, 0.045));
    // He is on his way home, with one red foot.
    const small = k * 0.62;
    for (let fx = x + 14 * small, i = 0; fx < end - 170 * small; fx += 46 * small, i++) {
      g.save();
      g.translate(fx, ground - (i % 2 ? 6 : 22) * small);
      g.scale(small * 1.9, small * 1.9);
      g.globalAlpha = Math.max(0.2, 0.9 - i * 0.12);
      footprint(g, look.red);
      g.restore();
    }
    if (v.bucho === 4) stand(end - 66 * small, -1, small, look.red);
  }
  g.restore();
}
