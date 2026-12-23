// The knots of 第4巻 as they are laid out before anybody pulls. Lengths in thicknesses of the rope; the sheet is 16 wide,
// the rope comes from a nail at (2.4, yc) on the left and leaves to a nail at (13.6, yc) on the right.
import { weave } from './tie.mjs';

/** Two (or four) strands lying round each other along a level line, `half` half turns, from x0 to x1. Strand at angle `from` (0 = on top). */
const twist = (x0, x1, y, amp, half, hand, from, deep = 0.62) => {
  const list = [];
  const m = half * 5;
  for (let i = 0; i <= m; i++) {
    const a = hand * Math.PI * half * (i / m) + from;
    list.push([x0 + ((x1 - x0) * i) / m, y - amp * Math.cos(a), deep * Math.sin(a)]);
  }
  return list;
};
const back = (list) => list.toReversed();
const at = (cx, cy, r, from, to, m = 8, z = 0) => Array.from({ length: m + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / m;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a), z];
});

/** 本結び (second -1) and たて結び (1: the second half the same way round as the first). */
function shoe(yc, second) {
  const [y1, y2] = [yc, yc + 2.7];
  const post = [8, yc + 6.4, 1.5];
  const upper = (from) => twist(6.2, 9.8, y1, 0.75, 3, second, from);
  const lower = (from) => twist(6.4, 9.6, y2, 0.75, 3, 1, from);
  return {
    post,
    path: [
      [2.4, yc, 0], [3.4, yc, 0], [5.2, yc - 0.5, 0],
      ...upper(0),
      [10.9, yc + 1.2, 0], [10.6, y2 - 0.9, 0],
      ...back(lower(Math.PI)),
      ...at(post[0], post[1], 2.2, Math.PI * 1.05, Math.PI * -0.05),
      ...back(lower(0)),
      [5.4, y2 - 0.9, 0], [5.1, yc + 1.2, 0],
      ...upper(Math.PI),
      [10.8, yc - 0.5, 0], [12.6, yc, 0], [13.6, yc, 0],
    ],
  };
}
/** 蝶結び: the second half of the 本結び tied with two bights instead of two ends. */
function bow(yc) {
  const [y1, y2] = [yc - 1.4, yc + 1.7];
  const post = [8, yc + 5.6, 1.5];
  const d = 0.52;
  const upper = (from) => twist(6, 10, y1, 1.0, 3, -1, from, 1.0);
  const lower = (from) => twist(6.4, 9.6, y2, 0.75, 3, 1, from);
  const ear = (s) => [[8 + s * 2.7, y1 - 1.6, 0], [8 + s * 3.1, y1 - 3.6, 0], [8 + s * 4.2, y1 - 5.0, 0], [8 + s * 5.4, y1 - 4.4, 0], [8 + s * 5.4, y1 - 2.3, 0], [8 + s * 4.3, y1 - 0.8, 0], [8 + s * 3.1, y1 - 0.1, 0]];
  return {
    post,
    path: [
      [2.4, yc, 0], [3.4, yc, 0], [4.9, yc - 0.3, 0],
      ...upper(Math.PI - d),
      ...back(ear(1)),
      ...back(upper(Math.PI + d)),
      [5.0, y1 + 1.7, 0], [5.4, y2 - 0.9, 0],
      ...lower(0),
      ...at(post[0], post[1], 2.2, Math.PI * -0.05, Math.PI * 1.05),
      ...lower(Math.PI),
      [10.6, y2 - 0.9, 0], [11.0, y1 + 1.7, 0],
      ...back(upper(d)),
      ...ear(-1),
      ...upper(-d),
      [11.1, yc - 0.3, 0], [12.6, yc, 0], [13.6, yc, 0],
    ],
  };
}
/** もやい結び: the rope to the ship leaves on the right, the loop hangs round a post, the short end goes back to the left. */
function bowline(yc) {
  // As in the books: x to the right, y up, the eye of the knot at (1, 1)
  const p = [[5.6, 5.4], [4.6, 5.4], [1.6, 5.3], [0.2, 4.5], [0, 3], [-0.05, 1.8], [0.2, 0.3], [1.2, -0.3], [2.2, 0.4], [2, 1.6], [0.9, 2.1], [-0.6, 2.2], [-2, 1.4], [-2.8, -0.6], [-2.6, -3.2], [0, -4.9], [2.4, -3.6], [2.4, -1.6], [1.6, 0.3], [1.5, 2.4], [1.1, 3.6], [0, 3.9], [-0.9, 3.5], [-0.6, 2.9], [0.4, 2.5], [0.75, 1.2], [0.5, -0.8], [-0.6, -1.8], [-2.2, -2], [-4, -1.3], [-4.6, 1], [-4.2, 4], [-4.6, 5.3], [-5.6, 5.4]];
  return { post: [8, yc + 8.4, 1.5], path: weave(p.map(([x, y]) => [8 + x, yc + 5.4 - y]), 'ouuoouuouuouoouo').toReversed() };
}
/** あわじ結び: over and under by turns, seven times, three loops hanging. */
function awaji(yc) {
  const pts = [];
  const [cy, ax, ay] = [yc + 3.9, 4.1, 2.8];
  const e = 0.2;
  for (let i = 0; i <= 60; i++) {
    const t = Math.PI * 2 - e - ((Math.PI * 2 - 2 * e) * i) / 60;
    pts.push([8 + ax * Math.sin(2 * t), cy - ay * Math.cos(3 * t)]);
  }
  return { path: weave([[2.4, yc], [3.6, yc], [5.8, yc], ...pts, [10.2, yc], [12.4, yc], [13.6, yc]], 'ouououououououou'.slice(0, 14)) };
}
/** 叶結び: a square in front, a cross behind. */
function kanou(yc) {
  const [s, e] = [1.4, 2.6];
  const [x, y] = [8, yc - s];
  const [hi, lo] = [1.05, 0.05];
  return {
    path: [
      [2.4, yc, 0], [3.4, yc, 0], [5, yc, 0],
      [x - s, y + s, lo], [x, y + s, 0.55], [x + s, y + s, hi], [x + e - 0.1, y + s * 0.8, 0.5], [x + e + 0.1, y + s * 0.3, -0.3],
      [x + s, y, -0.95], [x, y, -0.9], [x - s, y, -0.95], [x - e - 0.1, y - s * 0.3, -0.3], [x - e + 0.1, y - s * 0.8, 0.5],
      [x - s, y - s, hi], [x, y - s, 0.55], [x + s, y - s, lo], [x + e, y - s - 0.4, 0.1],
      [x + 2.6, y - 3.2, 0], [x + 1.8, y - 5.2, 0], [x, y - 5.9, 0], [x - 1.8, y - 5.2, 0], [x - 2.3, y - 3.4, 0],
      [x - s - 0.1, y - s - 0.9, 0], [x - s, y - s, lo], [x - s, y, 0.55], [x - s, y + s, hi], [x - s * 0.8, y + e - 0.1, 0.5], [x - s * 0.3, y + e + 0.1, -0.5],
      [x, y + s, -1.7], [x, y, -1.95], [x, y - s, -1.7], [x + s * 0.3, y - e - 0.1, -0.5], [x + s * 0.8, y - e + 0.1, 0.5],
      [x + s, y - s, hi], [x + s, y, 0.55], [x + s, y + s, lo], [x + s + 0.5, y + s + 0.9, 0],
      [x + 3, yc + 0.5, 0], [12.4, yc, 0], [13.6, yc, 0],
    ],
  };
}
/** くさり: loops drawn through loops. */
function chain(yc, n, p) {
  const path = [[2.4, yc, 0], [2.8, yc, -0.3]];
  for (let k = 0; k < n; k++) {
    const x = 3.4 + k * p;
    path.push([x, yc + 0.3, -0.5], [x + 0.45, yc + 0.65, 0.4], [x + 1.5, yc + 1.1, 0.6], [x + 2.5, yc + 0.75, 0.3], [x + 2.85, yc, 0.05], [x + 2.5, yc - 0.75, 0.3], [x + 1.5, yc - 1.1, 0.6], [x + 0.45, yc - 0.65, 0.4], [x, yc - 0.3, -0.5], [x + 0.6, yc, -1.0]);
  }
  path.push([3.4 + (n - 1) * p + 2, yc, -0.95], [13.1, yc, -0.2], [13.6, yc, 0]);
  return { path };
}
/** 三葉: once round and through. hand 1 and -1 are each other's mirror. */
const trefoil = [[2.4, 0], [3.4, 0], [5.6, 0.7], [9.4, 2.3], [11.6, 0.3], [10.6, -3], [8, -4.1], [5.4, -3], [4.4, 0.3], [6.6, 2.3], [10.4, 0.7], [12.6, 0], [13.6, 0]];
const three = (yc, hand) => ({ path: weave(trefoil.map(([x, y]) => [x, yc + y]), hand > 0 ? 'uououo' : 'ououou') });
/** The same line on paper as 三葉, with one place gone over instead of under. */
const passed = (yc) => ({ path: weave(trefoil.map(([x, y]) => [x, yc + y]), 'oouuuo') });

/** Many times over and under round a ring, as sailors weave a mat, until nobody finds the beginning. */
function gordian(yc) {
  const pts = [];
  const [cx, cy, r, a] = [8, yc + 3.9, 2.75, 1.45];
  const m = 220;
  // Three times round, eight waves: opened at the top, on the outside
  for (let i = 0; i <= m; i++) {
    const t = -0.02 + ((6 * Math.PI + 0.04) * i) / m;
    const w = (8 / 3) * t;
    const q = r + a * Math.cos(w);
    pts.push([cx + q * 1.12 * Math.cos(t - Math.PI / 2), cy + q * Math.sin(t - Math.PI / 2), 0.6 * Math.sin(2 * w)]);
  }
  const n = pts.length;
  pts[0][2] = pts[1][2] = 0.9;
  return { path: [[2.4, yc, 0], [3.6, yc, 0.2], [5.6, yc - 0.4, 0.8], ...pts.slice(1, n - 1), [10.4, yc - 0.4, -0.6], [12.4, yc, -0.1], [13.6, yc, 0]] };
}
/** The long knot of the Incas: `n` turns round the cord, which goes twice through the middle. */
function long(yc, n) {
  const w = (n * 1.04) / 2;
  const turns = [];
  for (let i = 0; i <= n * 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    turns.push([8 + w - (2 * w * i) / (n * 10), yc - 1.04 * Math.cos(a), -1.56 * Math.sin(a)]);
  }
  return {
    path: [
      [2.4, yc, 0], [8 - w - 2, yc, 0], [8 - w - 0.8, yc, 0.45], [8 - w, yc, 0.52], [8, yc, 0.52], [8 + w, yc, 0.52], [8 + w + 0.8, yc - 0.2, 0.4], [8 + w + 0.75, yc - 0.85, 0.1],
      ...turns,
      [8 - w - 0.75, yc - 0.85, -0.1], [8 - w - 0.8, yc - 0.2, -0.45], [8 - w, yc, -0.52], [8, yc, -0.52], [8 + w, yc, -0.52], [8 + w + 0.8, yc, -0.45], [8 + w + 2, yc, 0], [13.6, yc, 0],
    ],
  };
}
/** 8の字: the Incas' one. */
const eight = (yc) => ({ path: weave([[2.4, yc], [4, yc], [6.6, yc + 0.6], [9.4, yc + 1.6], [11, yc + 0.2], [9.6, yc - 1.5], [7.6, yc - 0.6], [6.2, yc + 1.5], [4.6, yc + 1.2], [4.8, yc - 0.8], [7, yc - 1.1], [9, yc + 0.1], [11.4, yc], [13.6, yc]], 'uououououo'.slice(0, 8)) });

export const KNOTS = { shoe, bow, bowline, awaji, kanou, chain, three, passed, gordian, long, eight };
