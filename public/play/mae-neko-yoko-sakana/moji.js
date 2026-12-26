// 字で作る: any two letters, one for each wall. The sums; the letters themselves come from the fonts of the device (glyph).
import { index } from './logic.js';

/** Cubes from top to bottom: enough for a 福, few enough to turn on a phone. */
export const TALL = 18;
/** How thick a board is that stands where only one of the two letters has ink: the other wall gets no more than a hair. */
export const THIN = 0.12;

/** The first two letters of what was written. */
export function twoOf(text, most = 2) {
  const clean = String(text ?? '').normalize('NFC').replace(/[\s\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, '');
  const all = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(clean)].map((s) => s.segment) : [...clean];
  return all.slice(0, most);
}

/** What is written in the link. Not readable at a glance: the shadows are to tell it. */
export function toCode(word) {
  let bytes = '';
  for (const b of new TextEncoder().encode(word)) bytes += String.fromCharCode(b);
  return btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromCode(code) {
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(code ?? '')) return '';
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    return twoOf(new TextDecoder('utf-8', { fatal: true }).decode(bytes)).join('');
  } catch {
    return '';
  }
}

const seeded = (n) => () => {
  n = (n * 48271) % 2147483647;
  return n / 2147483647;
};
const shuffled = (list, rnd) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
};
const inked = (row) => [...row].flatMap((c, i) => (c === '#' ? [i] : []));

/**
 * Two letters as rows of '#', of the same height: the solid of every cube both allow (`full`), and as few of them as
 * still throw both shadows (`few`), strewn about so that from any other side nothing can be read.
 */
export function blockOf(a, b, seed = 1) {
  const both = a.map((row, i) => [row, b[i]]).filter(([p, q]) => /#/.test(p + q));
  const h = both.length;
  const w = a[0].length;
  const d = b[0].length;
  const block = { w, d, h, size: w * d * h, frontId: 'a', sideId: 'b', front: new Uint8Array(w * h), side: new Uint8Array(d * h), hull: new Uint8Array(w * d * h), thin: new Map() };
  const few = new Uint8Array(block.size);
  const rnd = seeded((seed % 2147483646) + 1);
  const middle = (rows) => {
    const all = rows.flatMap(inked);
    return all.reduce((n, v) => n + v, 0) / all.length;
  };
  const mid = [middle(both.map((r) => r[0])), middle(both.map((r) => r[1]))];
  /** Where a board stands: in the ink next above and below it, as near the middle as can be. */
  const post = (which, at) => {
    const next = (step) => {
      for (let i = at + step; i >= 0 && i < h; i += step) if (inked(both[i][which]).length) return inked(both[i][which]);
      return [];
    };
    const [up, down] = [next(-1), next(1)];
    const shared = up.filter((x) => down.includes(x));
    const from = shared.length ? shared : [...up, ...down];
    return from.reduce((best, x) => (Math.abs(x - mid[which]) < Math.abs(best - mid[which]) ? x : best));
  };
  both.forEach(([p, q], i) => {
    const z = h - 1 - i;
    let xs = inked(p);
    let ys = inked(q);
    for (const x of xs) block.front[z * w + x] = 1;
    for (const y of ys) block.side[z * d + y] = 1;
    const thin = !xs.length ? 'x' : !ys.length ? 'y' : '';
    if (thin === 'x') xs = [post(0, i)];
    if (thin === 'y') ys = [post(1, i)];
    for (const x of xs)
      for (const y of ys) {
        const c = index(block, x, y, z);
        block.hull[c] = 1;
        if (thin) block.thin.set(c, thin);
      }
    const [m, n] = [shuffled(xs, rnd), shuffled(ys, rnd)];
    for (let k = 0; k < Math.max(m.length, n.length); k++) few[index(block, m[k % m.length], n[k % n.length], z)] = 1;
  });
  return { block, full: new Uint8Array(block.hull), few };
}

const FACE = "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Yu Gothic', Meiryo, 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
/** A letter as TALL rows of '#', as large as it goes, in the font of this device. Null when nothing can be seen of it. */
export function glyph(letter, n = TALL) {
  const S = 300;
  const big = document.createElement('canvas');
  big.width = big.height = S * 2;
  const g = big.getContext('2d', { willReadFrequently: true });
  g.font = `700 ${S}px ${FACE}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(letter, S, S);
  const px = g.getImageData(0, 0, S * 2, S * 2).data;
  const ink = (x, y) => px[(y * S * 2 + x) * 4 + 3];
  let [l, r, t, b] = [S * 2, -1, S * 2, -1];
  for (let y = 0; y < S * 2; y++)
    for (let x = 0; x < S * 2; x++)
      if (ink(x, y) > 110) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
  if (r < 0) return null;
  const side = Math.max(r - l + 1, b - t + 1);
  const cell = side / n;
  const left = (l + r + 1 - side) / 2;
  const top = (t + b + 1 - side) / 2;
  const cover = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let sum = 0;
      for (let k = 0; k < 64; k++) sum += ink(Math.floor(left + (x + ((k % 8) + 0.5) / 8) * cell), Math.floor(top + (y + (Math.floor(k / 8) + 0.5) / 8) * cell)) ?? 0;
      cover.push(sum / 64 / 255);
    }
  return Array.from({ length: n }, (_, y) => cover.slice(y * n, y * n + n).map((v) => (v >= 0.5 ? '#' : '.')).join(''));
}
