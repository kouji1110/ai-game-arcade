/**
 * あみだくじ: `LINES` uprights, and rungs put one below the other, each in one of the gaps between neighbours, any
 * gap as likely. A rung swaps the two who come to it. Places are counted from 0 at the left.
 */
import type { Rnd } from './rng';

export const LINES = 8;
export const RUNGS = 10;
export const COUNTS = [5, 10, 20, 50, 200] as const;

/** The gap of each rung from the top: 0 is between the first and the second upright. */
export const ladder = (rnd: Rnd, rungs = RUNGS): number[] => Array.from({ length: rungs }, () => Math.floor(rnd() * (LINES - 1)));
const over = (at: number, gap: number) => (at === gap ? at + 1 : at === gap + 1 ? at - 1 : at);
/** The upright one is on before the first rung and after each. */
export function trail(gaps: readonly number[], start: number): number[] {
  const out = [start];
  for (const g of gaps) out.push(over(out.at(-1)!, g));
  return out;
}
export const endOf = (gaps: readonly number[], start: number): number => gaps.reduce(over, start);
/** Which start comes down at `end`: the same ladder walked from the bottom up. */
export const startFor = (gaps: readonly number[], end: number): number => gaps.reduceRight(over, end);

/**
 * For each start, the exact chance of coming down at `target`. A rung is its own way back, so this is also the
 * chance of getting from the target to that place: begin with everything on the target and let it spread.
 */
export function chances(rungs: number, target = 0): number[] {
  let p = Array.from({ length: LINES }, (_, i) => (i === target ? 1 : 0));
  for (let k = 0; k < rungs; k++) {
    const next = [...p];
    for (let g = 0; g < LINES - 1; g++) {
      const moved = (p[g + 1]! - p[g]!) / (LINES - 1);
      next[g]! += moved;
      next[g + 1]! -= moved;
    }
    p = next;
  }
  return p;
}
/** The fewest rungs from which the best and the worst start differ by less than `by`. */
export function fairFrom(by = 0.01, target = 0): number {
  for (let n = 0; ; n++) {
    const p = chances(n, target);
    if (Math.max(...p) - Math.min(...p) < by) return n;
  }
}
