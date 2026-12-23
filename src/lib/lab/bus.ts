import type { Rnd } from './rng';

export const EVERY = 10;
/** Minutes between buses: always 10 on average. mess 0 = by the clock, 1 = fully at random. */
export const gap = (rnd: Rnd, mess: number) => EVERY * (1 - mess + mess * -Math.log(1 - rnd()));
/** Times of the buses, from 0 to a little after `until`. */
export function buses(rnd: Rnd, mess: number, until: number): number[] {
  const out = [0];
  while (out[out.length - 1]! < until) out.push(out[out.length - 1]! + gap(rnd, mess));
  return out;
}
/** The bus somebody arriving at `t` gets on, as an index. */
export function nextBus(times: readonly number[], t: number): number {
  let [lo, hi] = [0, times.length - 1];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid]! >= t) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
/** Average wait in the long run: half the gap, plus more the more the gaps differ. */
export const expected = (mess: number) => (EVERY / 2) * (1 + mess * mess);
