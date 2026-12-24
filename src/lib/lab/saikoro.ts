/**
 * Three dice with unusual faces, two players, the larger number wins (lab/saikoro.astro). The same dice rolled
 * two at a time and added up. Nothing here is written down as a result: every chance is counted case by case.
 */
import type { Rnd } from './rng';

export interface Die {
  /** As it is called on the page: what one sees. */
  name: string;
  faces: readonly number[];
}
export const DICE: readonly Die[] = [
  { name: '黒', faces: [3, 3, 3, 3, 3, 6] },
  { name: '白', faces: [2, 2, 2, 5, 5, 5] },
  { name: '黄色', faces: [1, 4, 4, 4, 4, 4] },
];

/** Every way `k` dice of a kind can fall, as totals: 6 to the power of `k` of them, all equally likely. */
export function totals(faces: readonly number[], k: number): number[] {
  let all = [0];
  for (let i = 0; i < k; i++) all = all.flatMap((sum) => faces.map((f) => sum + f));
  return all;
}
export interface Odds {
  win: number;
  lose: number;
  tie: number;
  all: number;
}
/** `a` against `b`, `k` dice each: every pair of falls is looked at. */
export function odds(a: number, b: number, k: number): Odds {
  const [mine, theirs] = [totals(DICE[a]!.faces, k), totals(DICE[b]!.faces, k)];
  const n: Odds = { win: 0, lose: 0, tie: 0, all: mine.length * theirs.length };
  for (const x of mine) for (const y of theirs) n[x > y ? 'win' : x < y ? 'lose' : 'tie']++;
  return n;
}
export interface Arrow {
  from: number;
  to: number;
  /** In how many of `all` cases `from` beats `to`. */
  win: number;
  all: number;
}
/** For each of the three pairs, who beats whom with `k` dice each. */
export function arrows(k: number): Arrow[] {
  return ([[0, 1], [1, 2], [2, 0]] as const).map(([a, b]) => {
    const n = odds(a, b, k);
    return n.win >= n.lose ? { from: a, to: b, win: n.win, all: n.all } : { from: b, to: a, win: n.lose, all: n.all };
  });
}
export const percent = (win: number, all: number) => `${((win / all) * 100).toFixed(1)}%`;
/** What somebody who picks after takes: the die that beats that one most often, rolled one at a time. */
export function answerTo(mine: number): number {
  return arrows(1).find((e) => e.to === mine)!.from;
}

export interface Throw {
  /** Which face of each die landed on top, for both sides. */
  a: number[];
  b: number[];
  /** The totals. */
  x: number;
  y: number;
}
export function toss(rnd: Rnd, a: number, b: number, k: number): Throw {
  const fall = () => Array.from({ length: k }, () => Math.floor(rnd() * 6));
  const [fa, fb] = [fall(), fall()];
  const sum = (die: number, fell: number[]) => fell.reduce((s, i) => s + DICE[die]!.faces[i]!, 0);
  return { a: fa, b: fb, x: sum(a, fa), y: sum(b, fb) };
}
