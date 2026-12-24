/**
 * エレベーターのパラドックス (lab/erebeta.astro). An elevator goes 1 → FLOORS → 1 without stopping, one floor a
 * unit of time. Where it is in its round is its `phase` (0 to ROUND): at phase p it is p floors up from the
 * first floor on the way up, and on the way down once p has passed the top.
 */
import type { Rnd } from './rng';

export const FLOORS = 10;
export const ROUND = 2 * (FLOORS - 1);
export const HOME = 9;
export const TRIES = 1000;

export const wrap = (p: number) => ((p % ROUND) + ROUND) % ROUND;
export const goesUp = (p: number) => wrap(p) < FLOORS - 1;
export const floorAt = (p: number) => (goesUp(p) ? 1 + wrap(p) : FLOORS - (wrap(p) - (FLOORS - 1)));

export interface Call {
  /** How long until the first cage is at the floor. */
  wait: number;
  up: boolean;
  /** Which of the cages it is. */
  car: number;
}
/** Called at a moment when the cages are at `phases`: the first one to reach `floor` (2 to FLOORS - 1). */
export function call(phases: readonly number[], floor: number): Call {
  let best: Call = { wait: Infinity, up: true, car: 0 };
  phases.forEach((p, car) => {
    const up = wrap(floor - 1 - p);
    const down = wrap(ROUND - (floor - 1) - p);
    const wait = Math.min(up, down);
    if (wait < best.wait) best = { wait, up: up < down, car };
  });
  return best;
}
/** A moment nobody chose: every cage anywhere in its round, none knowing of the others. */
export const moment = (rnd: Rnd, cars: number) => Array.from({ length: cars }, () => rnd() * ROUND);

/** How many of `tries` calls were answered by a cage on its way up. */
export function ups(rnd: Rnd, floor: number, cars: number, tries = TRIES): number {
  let n = 0;
  for (let i = 0; i < tries; i++) if (call(moment(rnd, cars), floor).up) n++;
  return n;
}
/**
 * The chance that the first one is going up, worked out: a half, and half of d to the power of the number of
 * cages, where d is (floors below - floors above) / (FLOORS - 1), with its sign kept.
 */
export function chanceUp(floor: number, cars: number): number {
  const d = (floor - 1 - (FLOORS - floor)) / (FLOORS - 1);
  return 0.5 + 0.5 * Math.sign(d) * Math.abs(d) ** cars;
}
