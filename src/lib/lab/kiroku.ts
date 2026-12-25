/** 「いままでで一番」 (/lab/kiroku/): a hundred tickets without putting any back, and how often the largest so far is beaten. */
import type { Rnd } from './rng';

export const TICKETS = 1000;
export const DRAWS = 100;

/** `n` different numbers out of 1…TICKETS, in the order they are drawn. */
export function draw(rnd: Rnd, n = DRAWS): number[] {
  const bag = Array.from({ length: TICKETS }, (_, i) => i + 1);
  return Array.from({ length: n }, (_, i) => {
    const k = i + Math.floor(rnd() * (TICKETS - i));
    [bag[i], bag[k]] = [bag[k]!, bag[i]!];
    return bag[i]!;
  });
}
/** The places at which the largest so far appears; the first one always counts. */
export function records(list: readonly number[]): number[] {
  let best = -Infinity;
  return list.flatMap((v, i) => (v > best ? ((best = v), [i]) : []));
}
/** The n-th ticket is the largest so far one time in n: 1 + 1/2 + 1/3 + … */
export function expected(n: number): number {
  if (n > 5000) return Math.log(n) + 0.5772156649 + 1 / (2 * n);
  let sum = 0;
  for (let i = 1; i <= n; i++) sum += 1 / i;
  return sum;
}
/** A hundred years of numbers that rise a little every year (`rise` = by how much in all, 1 = the whole width of the luck). */
export const years = (rnd: Rnd, rise: number, n = DRAWS): number[] => Array.from({ length: n }, (_, i) => rnd() + (rise * i) / (n - 1));
export function meanRecords(rnd: Rnd, rise: number, runs = 1000): number {
  let sum = 0;
  for (let i = 0; i < runs; i++) sum += records(years(rnd, rise)).length;
  return sum / runs;
}
