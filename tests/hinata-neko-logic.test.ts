/** ひなたねこ: 問題づくり（答えが1つ・人の考え方で解ける・種で同じ）と、決まりの確かめ。 */
import { describe, expect, it } from 'vitest';
import {
  DAILY_LEVELS,
  conflicts,
  countSolutions,
  dailyPuzzle,
  endlessPuzzle,
  generate,
  isSolved,
  logicSolve,
  otherSolution,
  params,
} from '../public/play/hinata-neko/logic.js';

function regionsAreConnected(n: number, regions: number[]): boolean {
  for (let g = 0; g < n; g++) {
    const cells = regions.map((x, i) => (x === g ? i : -1)).filter((i) => i >= 0);
    if (!cells.length) return false;
    const seen = new Set([cells[0]]);
    const stack = [cells[0]];
    while (stack.length) {
      const i = stack.pop()!;
      const r = Math.floor(i / n);
      const c = i % n;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const k = rr * n + cc;
        if (regions[k] === g && !seen.has(k)) {
          seen.add(k);
          stack.push(k);
        }
      }
    }
    if (seen.size !== cells.length) return false;
  }
  return true;
}

describe('rules', () => {
  const p = { n: 4, regions: [0, 0, 1, 1, 0, 2, 2, 1, 3, 2, 2, 1, 3, 3, 2, 1] };
  it('flags two cats in a row, a column, an area, or touching', () => {
    expect([...conflicts(p, [0, 1])].sort()).toEqual([0, 1]);
    expect([...conflicts(p, [0, 8])].sort((a, b) => a - b)).toEqual([0, 8]);
    expect([...conflicts(p, [0, 5])].sort((a, b) => a - b)).toEqual([0, 5]);
    expect(conflicts(p, [1, 7]).size).toBe(0);
  });
  it('accepts a full valid placement only', () => {
    // 行ごとの列: 1, 3, 0, 2 → マス 1, 7, 8, 14
    expect(isSolved(p, [1, 7, 8, 14])).toBe(true);
    expect(isSolved(p, [1, 7, 8])).toBe(false);
  });
});

describe('generator', () => {
  it('makes unique, connected puzzles that logic alone can solve, for every level', () => {
    for (let level = 1; level <= 10; level++) {
      for (const seed of [3, 77]) {
        const q = generate(seed, level)!;
        expect(q, `level ${level}`).not.toBeNull();
        expect(q.n).toBe(params(level).n);
        expect(new Set(q.regions).size).toBe(q.n);
        expect(regionsAreConnected(q.n, q.regions)).toBe(true);
        expect(countSolutions(q, 2)).toBe(1);
        expect(isSolved(q, q.solution)).toBe(true);
        expect(logicSolve(q, params(level).max).solved).toBe(true);
        const sol = q.solution.map((i) => i % q.n);
        expect(otherSolution(q, sol)).toBeNull();
      }
    }
  });
  it('is the same for the same seed and level', () => {
    expect(generate(12, 6)).toEqual(generate(12, 6));
    expect(generate(13, 6)).not.toEqual(generate(12, 6));
  });
});

describe('daily and endless', () => {
  it('gives everybody the same three puzzles on a date', () => {
    const a = [0, 1, 2].map((i) => dailyPuzzle('2026-12-19', i));
    expect(a).toEqual([0, 1, 2].map((i) => dailyPuzzle('2026-12-19', i)));
    expect(a.map((p) => p.level)).toEqual(DAILY_LEVELS);
    expect(dailyPuzzle('2026-12-20', 0)).not.toEqual(a[0]);
  });
  it('gives a different puzzle for each count', () => {
    expect(endlessPuzzle(5, 3, 1)).not.toEqual(endlessPuzzle(5, 3, 0));
  });
});
