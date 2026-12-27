/** 1枚ずつ、だれかにわたす100人 (/lab/watasu/): ten coins each, and every round everybody who has one gives one to somebody drawn by lot. */
import type { Rnd } from './rng';

export const PEOPLE = 100;
export const EACH = 10;
export const ROUNDS = 1000;

export const begin = (): number[] => new Array<number>(PEOPLE).fill(EACH);

/** One round, all at the same moment: nobody passes on what comes in this round. `help`: whoever has most gives one more, to whoever has least. */
export function give(rnd: Rnd, have: number[], help = false): void {
  const givers: number[] = [];
  for (let i = 0; i < have.length; i++) if (have[i]! > 0) givers.push(i);
  for (const i of givers) {
    const other = Math.floor(rnd() * (have.length - 1));
    have[i]!--;
    have[other >= i ? other + 1 : other]!++;
  }
  if (!help) return;
  const [most, least] = [have.indexOf(Math.max(...have)), have.indexOf(Math.min(...have))];
  have[most]!--;
  have[least]!++;
}
export function after(rnd: Rnd, rounds = ROUNDS, help = false): number[] {
  const have = begin();
  for (let i = 0; i < rounds; i++) give(rnd, have, help);
  return have;
}
/** The place of person `i`, 1 = the one with most. */
export const placeOf = (have: readonly number[], i: number): number => 1 + have.filter((v) => v > have[i]!).length;
/** What the `n` people with most have between them, in hundredths of everything. */
export const topShare = (have: readonly number[], n = 10): number =>
  Math.round((100 * [...have].sort((a, b) => b - a).slice(0, n).reduce((a, b) => a + b, 0)) / have.reduce((a, b) => a + b, 0));
