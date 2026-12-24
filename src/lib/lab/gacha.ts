/** Coupon collecting with a capsule-toy machine: every kind comes out equally often. */
import type { Rnd } from './rng';

export const KINDS = 10;
export const PRICE = 300;

/** Spins to expect for the next new kind while `have` of `kinds` are held. */
export const waitFor = (kinds: number, have: number) => kinds / (kinds - have);
/** Spins to expect for the whole set: kinds/kinds + kinds/(kinds-1) + … + kinds/1. */
export const expected = (kinds: number) => Array.from({ length: kinds }, (_, have) => waitFor(kinds, have)).reduce((a, b) => a + b, 0);

export const spin = (rnd: Rnd, kinds: number) => Math.floor(rnd() * kinds);

/** One person spins until every kind has come out: how long each new kind took. Their sum is the number of spins. */
export function collect(rnd: Rnd, kinds: number): number[] {
  const got = new Set<number>();
  const waits: number[] = [];
  let since = 0;
  while (got.size < kinds) {
    since++;
    const k = spin(rnd, kinds);
    if (got.has(k)) continue;
    got.add(k);
    waits.push(since);
    since = 0;
  }
  return waits;
}

/**
 * Two people hand each other their doubles. Both sets are full once every kind has come out twice between
 * them: the number of spins of the two together.
 */
export function pair(rnd: Rnd, kinds: number): number {
  const times = new Array<number>(kinds).fill(0);
  let short = kinds;
  let spins = 0;
  while (short) {
    spins++;
    if (++times[spin(rnd, kinds)]! === 2) short--;
  }
  return spins;
}
