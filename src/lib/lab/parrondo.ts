import type { Rnd } from './rng';

/** Two losing games. B is bad on multiples of three (1 in 10), good otherwise (3 in 4). `e` is what makes both lose. */
export const E = 0.005;
export const chanceA = 0.5 - E;
export const chanceB = (money: number) => (money % 3 === 0 ? 0.1 : 0.75) - E;
/** 'mix' tosses a fair coin each time; anything else is an order of As and Bs, repeated. */
export type Way = 'mix' | (string & {});

/** Everybody starts with 300 coins: in 500 turns luck moves a person some 20 or 60 either way, never down to nothing. Returns the average after each turn. */
export const START = 300;
export function crowd(rnd: Rnd, way: Way, people: number) {
  const money = new Int32Array(people).fill(START);
  let turn = 0;
  return {
    money,
    step() {
      let sum = 0;
      const kind = way === 'mix' ? '' : way[turn++ % way.length];
      for (let i = 0; i < people; i++) {
        const m = money[i]!;
        const a = kind ? kind === 'A' : rnd() < 0.5;
        const after = m + (rnd() < (a ? chanceA : chanceB(m)) ? 1 : -1);
        money[i] = after;
        sum += after;
      }
      return sum / people - START;
    },
  };
}
/** What an order brings on average after `turns`, by following the three remainders exactly. */
export function gain(way: Way, turns: number) {
  let at = [1, 0, 0];
  let sum = 0;
  for (let i = 0; i < turns; i++) {
    const next = [0, 0, 0];
    for (let m = 0; m < 3; m++) {
      const k = way === 'mix' ? '' : way[i % way.length];
      const p = k === 'A' ? chanceA : k === 'B' ? chanceB(m) : (chanceA + chanceB(m)) / 2;
      sum += at[m]! * (2 * p - 1);
      next[(m + 1) % 3]! += at[m]! * p;
      next[(m + 2) % 3]! += at[m]! * (1 - p);
    }
    at = next;
  }
  return sum;
}
