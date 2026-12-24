/** Present exchange: n presents are mixed and dealt again. Does somebody get their own back? */
import type { Rnd } from './rng';

/** The people who can be chosen on the page. */
export const SIZES = [10, 30, 100] as const;

/** Fisher-Yates: every order of 0 … n−1 is equally likely. */
export function shuffle(rnd: Rnd, n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** `holds[person]` is whose present that person has: who has their own. */
export const own = (holds: readonly number[]) => holds.flatMap((p, i) => (p === i ? [i] : []));

/** The chance that nobody gets their own back: 1 − 1/1! + 1/2! − … ± 1/n! (Montmort). */
export function chanceNone(n: number): number {
  let sum = 1;
  let term = 1;
  for (let k = 1; k <= n; k++) {
    term /= -k;
    sum += term;
  }
  return sum;
}

/** `times` parties of `n`: how many people got their own back at each. */
export const parties = (rnd: Rnd, n: number, times: number) => Array.from({ length: times }, () => own(shuffle(rnd, n)).length);

/**
 * The exchange nobody gets their own back from: draw lots for who stands where in the ring, then
 * everybody hands their present to the neighbour on the right. `order[seat]` is who stands there,
 * seats counted clockwise; facing the middle, one's right is the seat before.
 */
export function ringSwap(rnd: Rnd, n: number): { order: number[]; holds: number[] } {
  const order = shuffle(rnd, n);
  const holds = new Array<number>(n);
  order.forEach((giver, seat) => {
    holds[order[(seat + n - 1) % n]!] = giver;
  });
  return { order, holds };
}
