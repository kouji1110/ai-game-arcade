/**
 * Toshikoshi soba tied end to end without looking (lab/soba.astro): the loops of a random pairing. Two loose
 * ends at a time are tied until none is left; a tie closes a loop only when both are the ends of one noodle.
 */
import type { Rnd } from './rng';

export const HAND = 8;
export const STRANDS = 100;
export const BOWLS = 1000;
export const MANY = 10000;

/** Noodle `s` has the ends 2s and 2s + 1. */
export interface Bowl {
  /** What each end is tied to, or -1. */
  tie: number[];
  /** For a loose end, the loose end at the other side of the same (tied) noodle. */
  other: number[];
  loose: number[];
  loops: number;
}
export function bowl(strands: number): Bowl {
  const ends = Array.from({ length: strands * 2 }, (_, i) => i);
  return { tie: ends.map(() => -1), other: ends.map((e) => e ^ 1), loose: [...ends], loops: 0 };
}
const drop = (list: number[], end: number) => {
  const i = list.indexOf(end);
  list[i] = list[list.length - 1]!;
  list.pop();
};
/** Ties two loose ends; `b` is changed. True when it closed a loop. */
export function tie(b: Bowl, x: number, y: number): boolean {
  if (x === y || b.tie[x] !== -1 || b.tie[y] !== -1) throw new Error('these ends cannot be tied');
  const loop = b.other[x] === y;
  if (loop) b.loops++;
  else {
    const [p, q] = [b.other[x]!, b.other[y]!];
    b.other[p] = q;
    b.other[q] = p;
  }
  b.tie[x] = y;
  b.tie[y] = x;
  drop(b.loose, x);
  drop(b.loose, y);
  return loop;
}
/** Two different loose ends by lot. */
export function pickTwo(rnd: Rnd, b: Bowl): [number, number] {
  const n = b.loose.length;
  const i = Math.floor(rnd() * n);
  const j = (i + 1 + Math.floor(rnd() * (n - 1))) % n;
  return [b.loose[i]!, b.loose[j]!];
}
/** The noodles of the closed loop that goes through `end`, in the order one meets them. */
export function ringFrom(b: Bowl, end: number): number[] {
  const out: number[] = [];
  let e = end;
  do {
    out.push(e >> 1);
    e = b.tie[e ^ 1]!;
  } while (e !== end && e !== -1);
  return out;
}
/** All closed loops, the longest first. */
export function rings(b: Bowl): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let s = 0; s < b.tie.length / 2; s++) {
    if (seen.has(s) || b.tie[s * 2] === -1) continue;
    let e = s * 2;
    do e = b.tie[e ^ 1]!;
    while (e !== -1 && e !== s * 2);
    if (e === -1) continue;
    const ring = ringFrom(b, s * 2);
    for (const n of ring) seen.add(n);
    out.push(ring);
  }
  return out.sort((a, c) => c.length - a.length);
}
/** One whole bowl tied by lot: how many loops. The same as `tie` over and over, on a list that can be long. */
export function tieAll(rnd: Rnd, strands: number): number {
  const other = new Int32Array(strands * 2);
  const loose = new Int32Array(strands * 2);
  const where = new Int32Array(strands * 2);
  for (let e = 0; e < strands * 2; e++) {
    other[e] = e ^ 1;
    loose[e] = where[e] = e;
  }
  let n = strands * 2;
  let loops = 0;
  const take = (end: number) => {
    const at = where[end]!;
    const last = loose[--n]!;
    loose[at] = last;
    where[last] = at;
  };
  while (n) {
    const x = loose[Math.floor(rnd() * n)]!;
    take(x);
    const y = loose[Math.floor(rnd() * n)]!;
    take(y);
    if (other[x] === y) loops++;
    else {
      const p = other[x]!;
      const q = other[y]!;
      other[p] = q;
      other[q] = p;
    }
  }
  return loops;
}
/** The mean number of loops, without trying: 1 + 1/3 + … + 1/(2n − 1). */
export function expected(strands: number): number {
  let sum = 0;
  for (let k = strands; k >= 1; k--) sum += 1 / (2 * k - 1);
  return sum;
}
