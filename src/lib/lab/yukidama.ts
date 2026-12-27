/**
 * 「うまい妹と、雪玉110球」 (/lab/yukidama/): Simpson's paradox. The sister is better at the near target and at the far one,
 * and yet the brother may hit more often in all: it hangs on how many balls each of them throws at which.
 */
import type { Rnd } from './rng';

export const BALLS = 110;
export const PEOPLE = [
  { id: 'imo', name: '妹', near: 0.9, far: 0.3 },
  { id: 'ani', name: '兄', near: 0.8, far: 0.2 },
] as const;
export type Thrower = (typeof PEOPLE)[number];
/** Balls at the near target the first time: hers and his. */
export const FIRST = [10, 100] as const;

/** One ball after another, the near target first. */
export const throwAll = (rnd: Rnd, p: Thrower, near: number, all = BALLS): boolean[] =>
  Array.from({ length: all }, (_, i) => rnd() < (i < near ? p.near : p.far));
/** What is to be expected of `near` balls at the near target and the rest at the far one. */
export const expected = (p: Thrower, near: number, all = BALLS): number => near * p.near + (all - near) * p.far;
/** Told apart in tenths of a ball, so that nothing is lost to rounding: who is to be expected ahead, or `null` when level. */
export const ahead = (hers: number, his: number): 'imo' | 'ani' | null => {
  const d = Math.round(10 * (expected(PEOPLE[0], hers) - expected(PEOPLE[1], his)));
  return d > 0 ? 'imo' : d < 0 ? 'ani' : null;
};
/** He is to be expected ahead as soon as he throws this many more balls at the near target than she does. */
export const GAP = 19;
export const count = (hits: readonly boolean[]): number => hits.filter(Boolean).length;
