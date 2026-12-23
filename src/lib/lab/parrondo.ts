import type { Rnd } from './rng';

/** Two losing games. B is bad on multiples of three (1 in 10), good otherwise (3 in 4). `e` is what makes both lose. */
export const E = 0.005;
export const chanceA = 0.5 - E;
export const chanceB = (money: number) => (money % 3 === 0 ? 0.1 : 0.75) - E;
export type Way = 'A' | 'B' | 'mix';

/** Everybody starts with 300 coins: in 500 turns luck moves a person some 20 or 60 either way, never down to nothing. Returns the average after each turn. */
export const START = 300;
export function crowd(rnd: Rnd, way: Way, people: number) {
  const money = new Int32Array(people).fill(START);
  return {
    money,
    step() {
      let sum = 0;
      for (let i = 0; i < people; i++) {
        const m = money[i]!;
        const a = way === 'A' || (way === 'mix' && rnd() < 0.5);
        const next = m + (rnd() < (a ? chanceA : chanceB(m)) ? 1 : -1);
        money[i] = next;
        sum += next;
      }
      return sum / people - START;
    },
  };
}
