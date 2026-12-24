/**
 * Penney's game (lab/osaki.astro): a coin is tossed until one of two runs of three shows. A run is a number 0..7,
 * its first coin the highest bit; a coin is 0 (表) or 1 (裏).
 */
import type { Rnd } from './rng';

export type Coin = 0 | 1;
export const RUNS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];
export const coinsOf = (run: number): [Coin, Coin, Coin] => [((run >> 2) & 1) as Coin, ((run >> 1) & 1) as Coin, (run & 1) as Coin];
export const runOf = (c: readonly Coin[]) => (c[0]! << 2) | (c[1]! << 1) | c[2]!;
export const nameOf = (run: number) => coinsOf(run).map((c) => (c ? '裏' : '表')).join('');

/** 部長's three: your middle coin turned over, then your first two. */
export function reply(run: number): number {
  const [a, b] = coinsOf(run);
  return runOf([(1 - b) as Coin, a, b]);
}

/** Conway's number: a bit for every k for which the last k coins of x are the first k of y. */
function overlap(x: number, y: number): number {
  let sum = 0;
  for (let k = 1; k <= 3; k++) if ((x & ((1 << k) - 1)) === y >> (3 - k)) sum += 1 << (k - 1);
  return sum;
}
/** How often `b` shows before `a`, as [times, out of]. Exact (Conway's leading-number rule). */
export function odds(a: number, b: number): [number, number] {
  if (a === b) throw new Error('two different runs');
  const forB = overlap(a, a) - overlap(a, b);
  const forA = overlap(b, b) - overlap(b, a);
  const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
  const d = g(forA, forB);
  return [forB / d, (forA + forB) / d];
}
export const percent = (n: number, all: number) => `${Math.round((n / all) * 100)}%`;

export interface Game {
  tosses: Coin[];
  /** 0: your three came first. 1: 部長's. */
  winner: 0 | 1;
}
export function play(rnd: Rnd, mine: number, his: number): Game {
  const tosses: Coin[] = [];
  let last = 0;
  for (;;) {
    const c: Coin = rnd() < 0.5 ? 0 : 1;
    tosses.push(c);
    last = ((last << 1) | c) & 7;
    if (tosses.length < 3) continue;
    if (last === mine) return { tosses, winner: 0 };
    if (last === his) return { tosses, winner: 1 };
  }
}
