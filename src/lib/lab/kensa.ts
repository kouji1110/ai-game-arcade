/**
 * 基準率の無視 (lab/kensa.astro). A town of PEOPLE, one in `every` of whom is ill. The test is right with the
 * chance `right`, for the ill and for the well alike, and a second test goes wrong without regard to the first.
 */
import type { Rnd } from './rng';

export const PEOPLE = 10000;
export const EVERY = [1000, 100, 10, 2] as const;
export const RIGHT = [0.9, 0.99, 0.999] as const;

export interface Town {
  /** 1 for who is ill. */
  ill: Uint8Array;
  /** 1 for who the first test calls ill. */
  first: Uint8Array;
  /** 1 for who the second test calls ill as well (only those of `first` are tested again). */
  second: Uint8Array;
}
export function town(rnd: Rnd, every: number, right: number, people = PEOPLE): Town {
  const ill = new Uint8Array(people);
  // Exactly one in `every`, anywhere in the town.
  for (let n = Math.round(people / every); n > 0; ) {
    const at = Math.floor(rnd() * people);
    if (!ill[at]) {
      ill[at] = 1;
      n--;
    }
  }
  const says = (sick: number) => ((rnd() < right) === (sick === 1) ? 1 : 0);
  const first = ill.map(says);
  const second = first.map((p, i) => (p ? says(ill[i]!) : 0));
  return { ill, first, second };
}
/** Everybody counted, one by one. */
export function count({ ill, first, second }: Town) {
  const n = { ill: 0, positive: 0, hit: 0, twice: 0, twiceHit: 0 };
  for (let i = 0; i < ill.length; i++) {
    n.ill += ill[i]!;
    n.positive += first[i]!;
    n.hit += first[i]! & ill[i]!;
    n.twice += second[i]!;
    n.twiceHit += second[i]! & ill[i]!;
  }
  return n;
}
/** The chance that somebody called ill `times` times in a row really is, worked out. */
export function chance(every: number, right: number, times = 1): number {
  const yes = right ** times / every;
  return yes / (yes + (1 - 1 / every) * (1 - right) ** times);
}
