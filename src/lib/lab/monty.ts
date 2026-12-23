import type { Rnd } from './rng';

/** knows: opens losing doors on purpose. slips: opens any other door. mean: offers a change only to people who picked the prize. */
export type Host = 'knows' | 'slips' | 'mean';
export interface Round {
  car: number;
  pick: number;
  /** The one other door still closed. */
  left: number;
  /** No offer was made (the prize came into view, or the mean host just ended it). */
  off: boolean;
}
const other = (rnd: Rnd, doors: number, not: number) => {
  const d = Math.floor(rnd() * (doors - 1));
  return d >= not ? d + 1 : d;
};
export function round(rnd: Rnd, doors: number, host: Host, pick = Math.floor(rnd() * doors)): Round {
  const car = Math.floor(rnd() * doors);
  if (host === 'slips') {
    const left = other(rnd, doors, pick);
    return { car, pick, left, off: car !== pick && car !== left };
  }
  return { car, pick, left: car === pick ? other(rnd, doors, pick) : car, off: host === 'mean' && car !== pick };
}
export const wins = (r: Round, change: boolean) => !r.off && (change ? r.left : r.pick) === r.car;
/** Chance to win by changing, once the offer is made. */
export const chance = (doors: number, host: Host) => (host === 'knows' ? (doors - 1) / doors : host === 'slips' ? 0.5 : 0);
