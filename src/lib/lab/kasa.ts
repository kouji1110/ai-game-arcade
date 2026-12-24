/**
 * Umbrellas at home and at work (lab/kasa.astro): the umbrella problem of Markov chains. Every morning to work,
 * every evening back. An umbrella goes along only when it rains on setting out and there is one where one is.
 */
import type { Rnd } from './rng';

export const RAIN = 0.3;
export const MOST = 30;
export const WALKS = 10000;
/** "Less than once in 100 walks". */
export const LIMIT = 0.01;

export interface Day {
  /** Umbrellas at home and at work. */
  at: [number, number];
  /** Where the walker is: 0 home, 1 work. */
  here: 0 | 1;
  walked: number;
  wet: number;
}
/** The umbrellas start split as evenly as they can be; the walker starts at home. */
export const start = (n: number): Day => ({ at: [Math.ceil(n / 2), Math.floor(n / 2)], here: 0, walked: 0, wet: 0 });

export interface Walk {
  rain: boolean;
  took: boolean;
  wet: boolean;
}
/** One walk to the other place; `day` is changed. */
export function walk(day: Day, rain: boolean): Walk {
  const from = day.here;
  const to = from ? 0 : 1;
  const took = rain && day.at[from] > 0;
  if (took) {
    day.at[from]--;
    day.at[to]++;
  }
  day.here = to;
  day.walked++;
  if (rain && !took) day.wet++;
  return { rain, took, wet: rain && !took };
}
/** `times` walks with `n` umbrellas: how many of them ended wet. */
export function wetWalks(rnd: Rnd, n: number, times = WALKS, rain = RAIN): number {
  const day = start(n);
  for (let i = 0; i < times; i++) walk(day, rnd() < rain);
  return day.wet;
}
/** The share of walks that are wet in the long run, without trying: pq / (n + q). */
export const share = (n: number, rain = RAIN) => (rain * (1 - rain)) / (n + 1 - rain);
/** The fewest umbrellas that bring the share under `limit`. */
export function needed(limit = LIMIT, rain = RAIN): number {
  let n = 0;
  while (share(n, rain) >= limit) n++;
  return n;
}
