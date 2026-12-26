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
export const count = (hits: readonly boolean[]): number => hits.filter(Boolean).length;
