import type { Rnd } from './rng';

export const DAYS = 365;
/** People walk in until two share a birthday. The last day is the one that was already there. */
export function room(rnd: Rnd): number[] {
  const seen = new Set<number>();
  const days: number[] = [];
  for (;;) {
    const d = Math.floor(rnd() * DAYS);
    days.push(d);
    if (seen.has(d)) return days;
    seen.add(d);
  }
}
/** Chance that `n` people include two with the same birthday. */
export function chance(n: number): number {
  let none = 1;
  for (let i = 1; i < n; i++) none *= Math.max(0, 1 - i / DAYS);
  return 1 - none;
}
const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export function dateOf(day: number): { m: number; d: number } {
  let left = day;
  let m = 0;
  while (left >= MONTHS[m]!) left -= MONTHS[m++]!;
  return { m: m + 1, d: left + 1 };
}
