/**
 * 毎日じゃんけん、逆転は何回？ (/lab/gyakuten/): two of the same strength play once a day for a year, no draws.
 * The lead changes about 7 times on average and most often never, and one of them is usually ahead for nearly
 * all the year or hardly any of it (the arcsine laws).
 */
import type { Rnd } from './rng';

export const DAYS = 365;

/** The elder's wins less the younger's after each day, 0 before the first. `p`: how often the elder wins one game. */
export function year(rnd: Rnd, p = 0.5, days = DAYS): number[] {
  const path = [0];
  for (let i = 0; i < days; i++) path.push(path[i]! + (rnd() < p ? 1 : -1));
  return path;
}
/** The days on which the lead has passed from one to the other: a tie alone is no change. */
export function turnsOf(path: readonly number[]): number[] {
  const at: number[] = [];
  let lead = 0;
  path.forEach((v, day) => {
    const now = Math.sign(v);
    if (!now) return;
    if (lead && now !== lead) at.push(day);
    lead = now;
  });
  return at;
}
/** Days that were the elder's: a day that ends level belongs to whoever led the day before. */
export const elderDays = (path: readonly number[]): number => path.reduce((n, v, i) => n + (i && v + path[i - 1]! > 0 ? 1 : 0), 0);

/** The chance of exactly k wins in n games, each won with chance p. */
export function wins(n: number, k: number, p = 0.5): number {
  let log = k * Math.log(p) + (n - k) * Math.log(1 - p);
  for (let i = 1; i <= k; i++) log += Math.log((n - k + i) / i);
  return Math.exp(log);
}
/** The chance of each number of changes in an odd number of days (Feller): twice that of ending 2r+1 ahead. The test works it out again day by day. */
export const changeLaw = (days = DAYS): number[] => Array.from({ length: (days + 1) / 2 }, (_, r) => 2 * wins(days, (days + 2 * r + 1) / 2));
export const meanChanges = (days = DAYS): number => changeLaw(days).reduce((a, p, r) => a + r * p, 0);

/** The chance that the one who wins a game more rarely (the younger, for p over a half) is ahead when the year ends. */
export function youngerAhead(p: number, days = DAYS): number {
  let sum = 0;
  for (let k = 0; 2 * k < days; k++) sum += wins(days, k, p);
  return sum;
}

/** The chance of each number of days (0 to `days`) being the elder's, when the two are equal. Worked out day by day. */
export function daysLaw(days = DAYS): number[] {
  const wide = days + 1;
  let now = new Float64Array((2 * days + 1) * wide);
  let next = new Float64Array(now.length);
  now[days * wide] = 1;
  for (let t = 0; t < days; t++) {
    next.fill(0);
    for (let pos = -t; pos <= t; pos += 2) {
      for (let d = 0; d <= t; d++) {
        const half = now[(pos + days) * wide + d]! / 2;
        if (!half) continue;
        next[(pos + 1 + days) * wide + d + (pos >= 0 ? 1 : 0)]! += half;
        next[(pos - 1 + days) * wide + d + (pos > 0 ? 1 : 0)]! += half;
      }
    }
    [now, next] = [next, now];
  }
  const law = new Array<number>(wide).fill(0);
  for (let i = 0; i < now.length; i++) law[i % wide]! += now[i]!;
  return law;
}
/** The share of homes where one of the two has more than `over` of the days. */
export const lopsided = (law: readonly number[], over = 0.9): number =>
  law.reduce((a, p, d) => a + (Math.max(d, law.length - 1 - d) > over * (law.length - 1) ? p : 0), 0);
/** The share of homes where the elder has between `lo` and `hi` of the days. */
export const between = (law: readonly number[], lo: number, hi: number): number =>
  law.reduce((a, p, d) => a + (d >= lo * (law.length - 1) && d <= hi * (law.length - 1) ? p : 0), 0);
