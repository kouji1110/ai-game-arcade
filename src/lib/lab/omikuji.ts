/** 大吉が出るまで引く人ばかりの神社 (/lab/omikuji/): a slip is 大吉 one time in five, everybody draws until it comes and ties every slip to the rope. */
import type { Rnd } from './rng';

export const LUCKY = 1 / 5;
/** What the mean of each person's own share of 大吉 comes to: p/(1−p)·ln(1/p), about 40%. */
export const OWN_MEAN = (LUCKY / (1 - LUCKY)) * Math.log(1 / LUCKY);

/** How many slips one person draws; the last is the 大吉. */
export function person(rnd: Rnd): number {
  let n = 1;
  while (rnd() >= LUCKY) n++;
  return n;
}
export const crowd = (rnd: Rnd, people: number): number[] => Array.from({ length: people }, () => person(rnd));
/** The rope as it hangs, one person after another: true = 大吉. */
export const tied = (counts: readonly number[]): boolean[] => counts.flatMap((n) => Array.from({ length: n }, (_, i) => i === n - 1));
/** `share`: of all the slips on the rope, the part that is 大吉 (one for each person). */
export function tally(counts: readonly number[]) {
  const slips = counts.reduce((a, b) => a + b, 0);
  return { people: counts.length, slips, share: slips ? counts.length / slips : 0 };
}
/** Person by person: everybody's own share of 大吉 (1 in n), averaged with one vote each. */
export const ownShare = (counts: readonly number[]): number => (counts.length ? counts.reduce((a, n) => a + 1 / n, 0) / counts.length : 0);
