/**
 * The car with numbered seats: the first of n people has no ticket and sits anywhere; everybody after takes
 * their own seat if it is free, and any free one if not. Does the last one get their own?
 * Person i's own seat is seat i, counted from 0 in the order of boarding.
 */
import type { Rnd } from './rng';

export const SIZES = [10, 50, 100] as const;

export interface Ride {
  /** `sat[person]` is the seat that person ended up in. */
  sat: number[];
  /** Those who found somebody in their own seat, in the order they boarded. */
  pushed: number[];
  /** The last one got their own seat. */
  ok: boolean;
}

export function board(rnd: Rnd, n: number): Ride {
  const taken = new Array<boolean>(n).fill(false);
  const sat: number[] = [];
  const pushed: number[] = [];
  for (let who = 0; who < n; who++) {
    let seat = who;
    // The first one has no seat to go to; after them only a taken seat sends anybody elsewhere.
    if (who === 0 || taken[who]) {
      if (who) pushed.push(who);
      let skip = Math.floor(rnd() * (n - who));
      for (seat = 0; taken[seat] || skip-- > 0; seat++);
    }
    taken[seat] = true;
    sat.push(seat);
  }
  return { sat, pushed, ok: sat[n - 1] === n - 1 };
}

/** `times` cars of `n` seats: after 1, 2, … of them, in how many did the last one get their own seat? */
export function rides(rnd: Rnd, n: number, times: number): number[] {
  let hit = 0;
  return Array.from({ length: times }, () => (hit += board(rnd, n).ok ? 1 : 0));
}
