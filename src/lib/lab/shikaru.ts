/** 「叱ると次はのびる？」: everybody has the same arm and the score is only luck (regression to the mean). */
import type { Rnd } from './rng';

export const PUPILS = 100;
export const THROWS = 10;
/** This many or fewer is scolded, this many or more is praised. */
export const LOW = 3;
export const HIGH = 7;

export type Said = 'scolded' | 'praised' | 'none';
export const saidTo = (hits: number): Said => (hits <= LOW ? 'scolded' : hits >= HIGH ? 'praised' : 'none');

/** One turn of ten rings; each goes on one time in two, whatever was said before. */
export const turn = (rnd: Rnd): number => Array.from({ length: THROWS }, () => (rnd() < 0.5 ? 1 : 0)).reduce<number>((a, b) => a + b, 0);
export const turns = (rnd: Rnd, n = PUPILS): number[] => Array.from({ length: n }, () => turn(rnd));

export interface Group {
  n: number;
  up: number;
  same: number;
  down: number;
  /** All hits of the group added up, the first time and the second. */
  before: number;
  after: number;
}
const none = (): Group => ({ n: 0, up: 0, same: 0, down: 0, before: 0, after: 0 });
export function sort(first: readonly number[], second: readonly number[]): { scolded: Group; praised: Group } {
  const out = { scolded: none(), praised: none() };
  first.forEach((a, i) => {
    const said = saidTo(a);
    if (said === 'none') return;
    const g = out[said];
    const b = second[i]!;
    g.n++;
    g[b > a ? 'up' : b < a ? 'down' : 'same']++;
    g.before += a;
    g.after += b;
  });
  return out;
}

/** The chance of exactly k hits (binomial, one in two). */
export function chance(k: number): number {
  let ways = 1;
  for (let i = 1; i <= k; i++) ways = (ways * (THROWS - i + 1)) / i;
  return ways / 2 ** THROWS;
}
/** The exact shares of a group whose next turn has more, as many or fewer. */
export function exact(said: 'scolded' | 'praised'): { up: number; same: number; down: number } {
  const all = { up: 0, same: 0, down: 0 };
  let whole = 0;
  for (let a = 0; a <= THROWS; a++) {
    if (saidTo(a) !== said) continue;
    whole += chance(a);
    for (let b = 0; b <= THROWS; b++) all[b > a ? 'up' : b < a ? 'down' : 'same'] += chance(a) * chance(b);
  }
  return { up: all.up / whole, same: all.same / whole, down: all.down / whole };
}
