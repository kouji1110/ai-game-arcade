import type { Rnd } from './rng';

/**
 * Shuffling a pack of 52. A pack is the list of its cards from the top, each named by where it stood when new,
 * so a new pack is 0, 1, 2, … 51.
 */
export const CARDS = 52;
/** The pairs of neighbours in a new pack. */
export const PAIRS = CARDS - 1;
/** How many cards one pull of a ヒンズーシャッフル takes, at the fewest and at the most. */
export const PULL = [4, 12] as const;

export type Way = 'hindu' | 'riffle';

export const newPack = (): number[] => Array.from({ length: CARDS }, (_, i) => i);

/**
 * ヒンズーシャッフル: little packets are pulled off the top, one after another, each onto the last.
 * The packets end up in the opposite order; inside a packet nothing moves. Gives the packets as they now lie.
 */
export function pulls(rnd: Rnd, pack: readonly number[]): number[][] {
  const out: number[][] = [];
  const [least, most] = PULL;
  for (let at = 0; at < pack.length; ) {
    const n = least + Math.floor(rnd() * (most - least + 1));
    out.unshift(pack.slice(at, at + n));
    at += n;
  }
  return out;
}

/**
 * リフルシャッフル (the Gilbert–Shannon–Reeds model): the pack is cut near the middle (each card a coin toss),
 * and the cards fall from the two halves, more likely from the one that still holds more.
 */
export function riffle(rnd: Rnd, pack: readonly number[]): { cut: number; pack: number[] } {
  let cut = 0;
  for (let i = 0; i < pack.length; i++) if (rnd() < 0.5) cut++;
  const out: number[] = [];
  let a = 0;
  let b = cut;
  while (out.length < pack.length) out.push(pack[rnd() * (pack.length - out.length) < cut - a ? a++ : b++]!);
  return { cut, pack: out };
}

export const shuffled = (rnd: Rnd, way: Way, pack: readonly number[]): number[] => (way === 'hindu' ? pulls(rnd, pack).flat() : riffle(rnd, pack).pack);

/** How many pairs of old neighbours still lie one on the other, in the same order. */
export function kept(pack: readonly number[]): number {
  let n = 0;
  for (let i = 1; i < pack.length; i++) if (pack[i] === pack[i - 1]! + 1) n++;
  return n;
}

/**
 * Turning the cards up one by one and naming each before it is seen: "the one that stood after the last one",
 * or, if that one is out already, the first of the new pack not yet seen. How many are named right.
 */
export function named(pack: readonly number[]): number {
  const seen = new Set<number>();
  let right = 0;
  let last = -1;
  let low = 0;
  for (const card of pack) {
    let say = last + 1;
    if (say >= pack.length || seen.has(say)) {
      while (seen.has(low)) low++;
      say = low;
    }
    if (say === card) right++;
    seen.add(card);
    last = card;
  }
  return right;
}

/** What `named` averages when every order is as likely as any other: one chance in 52, then in 51, … in 1. */
export const namedByLuck = (cards = CARDS) => Array.from({ length: cards }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b, 0);

export interface Tally {
  /** How many packs have gone into it. */
  packs: number;
  /** Sums over those packs, after 0, 1, 2, … shuffles. */
  kept: number[];
  named: number[];
}
export const tally = (times: number): Tally => ({ packs: 0, kept: new Array<number>(times + 1).fill(0), named: new Array<number>(times + 1).fill(0) });

/** One more new pack, shuffled again and again, counted after every shuffle. */
export function follow(rnd: Rnd, way: Way, into: Tally): void {
  let pack = newPack();
  for (let k = 0; k < into.kept.length; k++) {
    if (k) pack = shuffled(rnd, way, pack);
    into.kept[k]! += kept(pack);
    into.named[k]! += named(pack);
  }
  into.packs++;
}
