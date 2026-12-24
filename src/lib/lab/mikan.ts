/**
 * 100 mikans pass one at a time and only one may be taken (lab/mikan.astro): the secretary problem.
 * The way tried here: let the first `pass` go by, then take the first one larger than all of those. If none
 * comes, the last one is what is left. Only the order of sizes matters, so a mikan is any number.
 */
import type { Rnd } from './rng';

export const BOX = 100;
export const HAND = 12;

export interface Taken {
  /** Which one was taken, counted from 0. */
  at: number;
  /** None larger than those let go ever came: the last one was all that was left. */
  stuck: boolean;
}
export function take(sizes: ArrayLike<number>, pass: number): Taken {
  let mark = -Infinity;
  for (let i = 0; i < pass; i++) if (sizes[i]! > mark) mark = sizes[i]!;
  for (let i = pass; i < sizes.length; i++) if (sizes[i]! > mark) return { at: i, stuck: false };
  return { at: sizes.length - 1, stuck: true };
}
/** 1 is the largest. */
export function rankOf(sizes: ArrayLike<number>, at: number): number {
  let rank = 1;
  for (let i = 0; i < sizes.length; i++) if (sizes[i]! > sizes[at]!) rank++;
  return rank;
}

export interface Tally {
  times: number;
  /** Took the largest. */
  won: number;
  /** Took another one on the way. */
  other: number;
  /** Had to take the last one, and it was not the largest. */
  stuck: number;
  /** The places (1 is largest) of those last ones, added up. */
  stuckRanks: number;
}
export const tally = (): Tally => ({ times: 0, won: 0, other: 0, stuck: 0, stuckRanks: 0 });
/** `times` more boxes, each in a fresh order, added to `into`. */
export function run(rnd: Rnd, pass: number, times: number, into = tally(), box = BOX): Tally {
  const sizes = new Float64Array(box);
  for (let t = 0; t < times; t++) {
    for (let i = 0; i < box; i++) sizes[i] = rnd();
    const got = take(sizes, pass);
    const rank = rankOf(sizes, got.at);
    into.times++;
    if (rank === 1) into.won++;
    else if (got.stuck) {
      into.stuck++;
      into.stuckRanks += rank;
    } else into.other++;
  }
  return into;
}

/**
 * The exact chance, without trying: the largest stands at place i (each 1 in n), and is reached when the largest
 * of those before it was among the first `pass`.
 */
export function chance(pass: number, box = BOX): number {
  if (pass <= 0) return 1 / box;
  let sum = 0;
  for (let i = pass; i < box; i++) sum += 1 / i;
  return (pass / box) * sum;
}
export function bestPass(box = BOX): number {
  let best = 0;
  for (let pass = 1; pass < box; pass++) if (chance(pass, box) > chance(best, box)) best = pass;
  return best;
}

/**
 * The widths to draw, as shares of the widest that fits: all different enough to be told apart, and the largest
 * not the same from one box to the next, so that nobody can know it by its size alone.
 */
export function widths(rnd: Rnd, count = HAND): number[] {
  const top = 0.8 + rnd() * 0.2;
  const low = top * (0.36 + rnd() * 0.14);
  const all = Array.from({ length: count }, (_, i) => low + ((top - low) * (i + rnd() * 0.5)) / (count - 0.5));
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [all[i], all[j]] = [all[j]!, all[i]!];
  }
  return all;
}
