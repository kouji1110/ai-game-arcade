// 前はねこ、横はさかな: the rules, without any drawing.
// A solid is a Uint8Array of w*d*h cells: x along the front picture, y along the side one, z up.
import { PICTURES } from './pictures.js';

export const rowsOf = (id) => PICTURES[id].rows;

/** The room a pair of pictures needs, and which cells the two shadows allow. */
export function makeBlock(frontId, sideId) {
  const a = rowsOf(frontId);
  const b = rowsOf(sideId);
  const h = a.length;
  const w = a[0].length;
  const d = b[0].length;
  const front = new Uint8Array(w * h);
  const side = new Uint8Array(d * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) front[z * w + x] = a[h - 1 - z][x] === '#' ? 1 : 0;
    // The side is seen from the right hand of the front, so its left edge is the near one.
    for (let y = 0; y < d; y++) side[z * d + y] = b[h - 1 - z][y] === '#' ? 1 : 0;
  }
  const block = { w, d, h, front, side, size: w * d * h, frontId, sideId, hull: new Uint8Array(w * d * h) };
  for (let z = 0; z < h; z++)
    for (let y = 0; y < d; y++)
      for (let x = 0; x < w; x++) block.hull[index(block, x, y, z)] = front[z * w + x] & side[z * d + y];
  return block;
}
export const index = (b, x, y, z) => (z * b.d + y) * b.w + x;
export const cellOf = (b, i) => ({ x: i % b.w, y: Math.floor(i / b.w) % b.d, z: Math.floor(i / (b.w * b.d)) });

export function neighbours(b, i) {
  const { x, y, z } = cellOf(b, i);
  const out = [];
  if (x > 0) out.push(i - 1);
  if (x < b.w - 1) out.push(i + 1);
  if (y > 0) out.push(i - b.w);
  if (y < b.d - 1) out.push(i + b.w);
  if (z > 0) out.push(i - b.w * b.d);
  if (z < b.h - 1) out.push(i + b.w * b.d);
  return out;
}

export const count = (solid) => solid.reduce((n, v) => n + v, 0);

/** Pieces that hang together face to face, the largest first. */
export function pieces(b, solid) {
  const seen = new Uint8Array(b.size);
  const out = [];
  for (let s = 0; s < b.size; s++) {
    if (!solid[s] || seen[s]) continue;
    const piece = [s];
    seen[s] = 1;
    for (let k = 0; k < piece.length; k++)
      for (const n of neighbours(b, piece[k]))
        if (solid[n] && !seen[n]) {
          seen[n] = 1;
          piece.push(n);
        }
    out.push(piece);
  }
  return out.sort((p, q) => q.length - p.length);
}

/** Cells of each picture that no cube darkens any more. */
/**
 * どちらの影の穴か。was は、けずる前の穴（なければ、いまある穴ぜんぶ）。
 * @param {{ front: Uint8Array, side: Uint8Array }} now
 * @param {{ front: Uint8Array, side: Uint8Array } | null} was
 */
export function holeSides(now, was = null) {
  const more = (k) => count(now[k]) > (was ? count(was[k]) : 0);
  return [more('front') && '前', more('side') && '横'].filter(Boolean).join('と');
}
export function holes(b, solid) {
  const front = new Uint8Array(b.front);
  const side = new Uint8Array(b.side);
  for (let i = 0; i < b.size; i++) {
    if (!solid[i]) continue;
    const { x, y, z } = cellOf(b, i);
    front[z * b.w + x] = 0;
    side[z * b.d + y] = 0;
  }
  return { front, side, total: count(front) + count(side) };
}

/** Takes one cube away; whatever no longer hangs on the largest piece falls off with it. */
export function chip(b, solid, i) {
  if (!solid[i]) return null;
  const next = new Uint8Array(solid);
  next[i] = 0;
  const [, ...loose] = pieces(b, next);
  const fallen = loose.flat();
  for (const c of fallen) next[c] = 0;
  return { solid: next, fallen };
}

/** Glues a cube on: only where both shadows are dark anyway, and only against another cube. */
export function canGlue(b, solid, i) {
  return i >= 0 && !solid[i] && !!b.hull[i] && neighbours(b, i).some((n) => solid[n]);
}

/** 0 not yet / 1 軽い / 2 とても軽い / 3 AIと同じ / 4 AIより軽い */
export function grade(n, best) {
  if (n < best) return 4;
  if (n === best) return 3;
  if (n <= best + Math.max(1, Math.round(best * 0.08))) return 2;
  if (n <= best + Math.max(2, Math.round(best * 0.25))) return 1;
  return 0;
}
export const limitFor = (g, best) => {
  let n = best;
  while (grade(n + 1, best) >= g) n++;
  return n;
};

/** A solid as a short string and back: six cells a letter. */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function pack(solid) {
  let out = '';
  for (let i = 0; i < solid.length; i += 6) {
    let v = 0;
    for (let k = 0; k < 6; k++) v = v * 2 + (solid[i + k] ?? 0);
    out += ABC[v];
  }
  return out;
}
export function unpack(text, size) {
  const solid = new Uint8Array(size);
  [...text].forEach((c, n) => {
    const v = ABC.indexOf(c);
    for (let k = 0; k < 6; k++) if (n * 6 + k < size) solid[n * 6 + k] = (v >> (5 - k)) & 1;
  });
  return solid;
}

/** Japan's date, whatever clock the device keeps. */
export const jstYmd = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
export const dayNumber = (ymd) => Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86400e3);
/** Which daily work a day gets. Counted from the first day, so adding works changes no day before the list first ran out. */
export const dailyIndex = (ymd, n) => (((dayNumber(ymd) - dayNumber('2026-12-23')) % n) + n) % n;
