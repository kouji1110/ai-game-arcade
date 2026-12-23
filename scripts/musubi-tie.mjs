#!/usr/bin/env node
// Usage: node scripts/musubi-tie.mjs [name ...]
// Ties the knots of マニアック図鑑 第4巻, pulls them, checks on the way that no rope has gone through itself (the Jones polynomial stays
// the same from the first picture to the last), and writes how the rope lay on the way: src/data/musubi/<name>.json.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
import { crossings, jones, word } from '../src/lib/zukan/himo/knot.ts';
import { LEFT, RIGHT, Rope } from '../src/lib/zukan/himo/pull.ts';
import { pack } from '../src/lib/zukan/himo/sheet.ts';
import { closest } from './himo/tie.mjs';
import { KNOTS as K } from './himo/knots.mjs';

/** Every knot: how it is laid out, how it is pulled, how many pictures are kept. */
export const LIST = {
  bow: { make: () => K.bow(8), yc: 8, yb: 18, keep: 30 },
  reef: { make: () => K.shoe(3, -1), yc: 3, yb: 13.4, rub: 0.2, keep: 14 },
  granny: { make: () => K.shoe(3, 1), yc: 3, yb: 13.4, rub: 0.2, keep: 14 },
  bowline: { make: () => K.bowline(2.6), yc: 2.6, yb: 15, rub: 0.6, left: 0, keep: 9 },
  awaji: { make: () => K.awaji(2.6), yc: 2.6, yb: 11.6, keep: 16 },
  kanou: { make: () => K.kanou(8.8), yc: 8.8, yb: 17.6, rub: 0.3, max: 2, keep: 3 },
  chain: { make: () => K.chain(4.6, 4, 2.1), yc: 4.6, yb: 14, left: 0, keep: 30 },
  three: { make: () => K.three(6.6, 1), yc: 6.6, yb: 13, keep: 14 },
  passed: { make: () => K.passed(6.6), yc: 6.6, yb: 11.6, keep: 18 },
  gordian: { make: () => K.gordian(3), yc: 3, yb: 14, keep: 14 },
};
/** The knots of the quipu, tight and cut out of their line: 1 = the single one, 2 to 9 = the long one with so many turns, 10 = the figure of eight. */
const CORDS = [[1, () => K.three(6, 1), 99], ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, () => K.long(6, n), 1.2 + n * 0.1]), [10, () => K.eight(6), 99]];
const out = new URL('../src/data/musubi/', import.meta.url);

/** The same number of points in every picture, evenly along the rope. */
function evenly(points, m) {
  const s = [0];
  for (let i = 1; i < points.length; i++) s.push(s[i - 1] + Math.hypot(...points[i].map((v, c) => v - points[i - 1][c])));
  return Array.from({ length: m }, (_, k) => {
    const at = (s.at(-1) * k) / (m - 1);
    let i = 1;
    while (i < s.length - 1 && s[i] < at) i++;
    const t = (at - s[i - 1]) / (s[i] - s[i - 1] || 1);
    return points[i - 1].map((v, c) => v + (points[i][c] - v) * t);
  });
}
export function pullAll({ make, keep, max = 99, pull = 0.06, ...o }) {
  const { path, post } = make();
  const rope = new Rope(path, { ...o, posts: post ? [post] : [] });
  rope.settle();
  const shots = [{ ...rope.shot(), pulled: 0 }];
  // Until it is tight, or nothing but a straight rope is left
  while (rope.pulled < max && shots.at(-1).length > 11.4 && rope.haul(pull)) if (rope.pulled > shots.at(-1).pulled + 0.1 || shots.length === 1) shots.push({ ...rope.shot(), pulled: rope.pulled });
  shots.push(rope.shot());
  const some = Array.from({ length: keep }, (_, i) => shots[Math.round((i * (shots.length - 1)) / (keep - 1))]);
  return { some, post, pulled: rope.pulled };
}
/** Without the small corners the pulling leaves in a loose end. */
function soft(points) {
  let p = points;
  for (let r = 0; r < 4; r++) p = p.map((q, i) => (i && i < p.length - 1 ? q.map((v, c) => v / 2 + (p[i - 1][c] + p[i + 1][c]) / 4) : q));
  return p;
}
/** A short end that is held at a nail (its first point) falls and swings until it hangs. */
function hanging(from, steps = 210) {
  const x = from.map((p) => [...p]);
  const was = from.map((p) => [...p]);
  const long = x.map((p, i) => (i ? Math.hypot(...p.map((v, c) => v - x[i - 1][c])) : 0));
  const way = Math.sign(x[1][0] - x[0][0]);
  const out = [];
  for (let s = 0; s < steps; s++) {
    for (let i = 2; i < x.length; i++) for (let c = 0; c < 3; c++) {
      const v = (x[i][c] - was[i][c]) * 0.972;
      was[i][c] = x[i][c];
      x[i][c] += v + (c === 1 ? 0.012 : 0);
      if (c === 2) x[i][c] *= 0.96;
    }
    for (let r = 0; r < 40; r++) {
      for (let i = 1; i < x.length; i++) {
        const d = Math.hypot(...x[i].map((v, c) => v - x[i - 1][c]));
        const f = (d - long[i]) / d / (i < 3 ? 1 : 2);
        for (let c = 0; c < 3; c++) {
          const v = (x[i][c] - x[i - 1][c]) * f;
          x[i][c] -= v;
          if (i > 2) x[i - 1][c] += v;
        }
      }
      // It does not bend sharply where it leaves the nail
      x[1] = [x[0][0] + way * long[1], x[0][1], 0];
      for (let i = 1; i < x.length - 1; i++) for (let c = 0; c < 2; c++) {
        const v = ((x[i - 1][c] + x[i + 1][c]) / 2 - x[i][c]) * 0.12;
        x[i][c] += v;
      }
    }
    out.push(x.map((p) => [...p]));
  }
  return out;
}
/** The cut one: from the lying knot, cut through on top, both halves drawn away over the nails. */
function cutUp(keep) {
  const yc = 3;
  const rope = new Rope(K.gordian(yc).path, { yc, sag: 0.0016, flat: 0.01 });
  rope.settle();
  const { x, n } = rope;
  let best = 0;
  for (let i = Math.round(n * 0.47), most = -99; i < n * 0.53; i++) {
    const v = x[i * 3 + 2] * 2 + x[i * 3 + 1] * 0.25;
    if (v > most) [most, best] = [v, i];
  }
  const halves = () => {
    const p = Array.from({ length: n }, (_, i) => [x[i * 3], x[i * 3 + 1], x[i * 3 + 2]]);
    let [a, b] = [0, n - 1];
    while (p[a + 1][0] < LEFT && a < best) a++;
    while (p[b - 1][0] > RIGHT && b > best + 1) b--;
    return [[[LEFT, yc, 0], ...p.slice(a + 1, best + 1)], [...p.slice(best + 1, b), [RIGHT, yc, 0]]];
  };
  const shots = [halves()];
  rope.cut = best;
  // Too short to reach each other across the sheet: then they are free
  while (shots.at(-1).every((h) => h.length > 18) && rope.pulled < 90) {
    rope.step(0.14, 24, 0.7);
    shots.push(halves());
  }
  const [one, two] = shots.at(-1);
  const falls = [hanging(one), hanging(two.toReversed())];
  for (let i = 0; i < falls[0].length; i += 3) shots.push([falls[0][i], falls[1][i].toReversed()]);
  const some = Array.from({ length: keep }, (_, i) => shots[Math.round((i * (shots.length - 1)) / (keep - 1))]);
  const long = (p) => p.reduce((sum, q, i) => (i ? sum + Math.hypot(...q.map((v, c) => v - p[i - 1][c])) : 0), 0);
  const m = [0, 1].map((k) => Math.ceil(long(some[0][k]) / 0.66) + 1);
  return { yc, yb: 14, at: [x[best * 3], x[best * 3 + 1]].map((v) => +v.toFixed(2)), long: some.map((s) => s.map((h) => +long(h).toFixed(2))), frames: some.map((s) => s.map((h, k) => pack(evenly(soft(h), m[k])))) };
}
if (process.argv[1]?.endsWith('musubi-tie.mjs')) {
  mkdirSync(out, { recursive: true });
  const names = process.argv.slice(2);
  for (const [name, o] of Object.entries(LIST)) {
    if (names.length && !names.includes(name)) continue;
    const { some, post, pulled } = pullAll(o);
    const m = Math.ceil(some[0].length / 0.66) + 1;
    const kinds = new Set(some.map((s) => word(jones(crossings(s.points.flat())))));
    if (kinds.size > 1) throw new Error(`${name}: the rope went through itself: ${[...kinds].join(' | ')}`);
    const near = Math.min(...some.map((s) => closest(s.points)));
    if (near < 0.9) throw new Error(`${name}: ${near.toFixed(2)} thicknesses apart`);
    const data = { yc: o.yc, yb: o.yb, ...(post && { posts: [post] }), long: some.map((s) => +s.length.toFixed(2)), gone: some.map((s) => +(s.gone - some[0].gone).toFixed(2)), frames: some.map((s) => pack(evenly(s.points, m))) };
    const text = `${JSON.stringify(data)}\n`;
    writeFileSync(new URL(`${name}.json`, out), text);
    console.log(name, [...kinds][0], `pulled ${pulled.toFixed(1)}`, `${(text.length / 1000).toFixed(1)} KB, sent ${(brotliCompressSync(text).length / 1000).toFixed(1)}`);
  }
  const write = (name, data) => {
    const text = `${JSON.stringify(data)}\n`;
    writeFileSync(new URL(`${name}.json`, out), text);
    console.log(name, `${(text.length / 1000).toFixed(1)} KB, sent ${(brotliCompressSync(text).length / 1000).toFixed(1)}`);
  };
  if (!names.length || names.includes('cords'))
    write('cords', CORDS.map(([n, make, max]) => {
      const s = pullAll({ make, yc: 6, keep: 2, max, pull: n === 1 || n === 10 ? 0.025 : 0.06 }).some[1].points;
      // From a little before the first turn to a little behind the last
      const off = s.filter(([, y, z]) => Math.abs(y - 6) > 0.5 || Math.abs(z) > 0.45).map(([x]) => x);
      const [lo, hi] = [Math.min(...off) - 0.5, Math.max(...off) + 0.5];
      const core = s.slice(s.findIndex(([x]) => x > lo), s.findLastIndex(([x]) => x < hi) + 1).map(([x, y, z]) => [x, y - 6, z]);
      const mid = (core[0][0] + core.at(-1)[0]) / 2;
      const all = [[core[0][0] - 0.3, 0, 0], ...core, [core.at(-1)[0] + 0.3, 0, 0]].map(([x, y, z]) => [x - mid, y, z]);
      let long = 0;
      for (let i = 1; i < all.length; i++) long += Math.hypot(...all[i].map((v, c) => v - all[i - 1][c]));
      console.log(`  ${n}: ${word(jones(crossings(all.flat())))}`, `half ${all.at(-1)[0].toFixed(2)}`);
      return { n, half: +all.at(-1)[0].toFixed(2), long: +long.toFixed(2), p: pack(evenly(all, Math.ceil(long / 0.5) + 1)) };
    }));
  if (!names.length || names.includes('gordian-cut')) write('gordian-cut', cutUp(22));
}
