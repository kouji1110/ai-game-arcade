/** ひなたねこ: 問題づくり（答えが1つ・人の考え方で解ける・種で同じ）と、決まりの確かめ。 */
import { describe, expect, it } from 'vitest';
import {
  DAILY_LEVELS,
  DAILY_LEVELS_FROM,
  dailyLevels,
  conflicts,
  countSolutions,
  dailyPuzzle,
  endlessPuzzle,
  generate,
  isSolved,
  logicSolve,
  nextStep,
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
    expect(a.map((p) => p.level)).toEqual([2, 5, 8]);
    expect(dailyPuzzle('2026-12-20', 0)).not.toEqual(a[0]);
  });
  it('keeps the old levels before the change, so nobody\'s solved puzzle changes', () => {
    expect(dailyLevels('2026-12-20')).toEqual([2, 5, 8]);
    expect(dailyLevels(DAILY_LEVELS_FROM)).toEqual(DAILY_LEVELS);
  });
  it('never makes the third puzzle easier than the second (and the second needs no step 3)', () => {
    for (let d = 21; d <= 34; d++) {
      const ymd = new Date(Date.UTC(2026, 11, d)).toISOString().slice(0, 10);
      const [p1, p2, p3] = [0, 1, 2].map((i) => dailyPuzzle(ymd, i));
      expect(p1.tier).toBeLessThanOrEqual(p2.tier);
      expect(p2.tier).toBe(2);
      expect(p3.tier).toBe(3);
      expect([p1.n, p2.n, p3.n]).toEqual([6, 7, 9]);
    }
  });
  it('gives a different puzzle for each count', () => {
    expect(endlessPuzzle(5, 3, 1)).not.toEqual(endlessPuzzle(5, 3, 0));
  });
});

describe('ヒントの1手とわけ (nextStep)', () => {
  // ヒントだけを押しつづけても、まちがった手を出さずに最後まで解ける（どの段の問題でも）
  const cases = [
    ...['2026-12-19', '2026-12-20', '2026-12-21'].flatMap((d) => [0, 1, 2].map((i) => dailyPuzzle(d, i))),
    ...[1, 3, 5, 7, 9].map((lv) => endlessPuzzle(12345, lv, 0)),
  ];
  it.each(cases.map((p, k) => [k, p] as const))('問題 %i', (_k, p) => {
    const sol = new Set(p.solution);
    const marks = new Array(p.n * p.n).fill(0);
    for (let guard = 0; guard < p.n * p.n; guard++) {
      const step = nextStep(p, marks);
      if (!step) break;
      expect(marks[step.cell]).toBe(0);
      expect(sol.has(step.cell)).toBe(step.put === 'cat');
      expect(step.why.length).toBeGreaterThan(8);
      expect(step.area.length).toBeGreaterThan(0);
      marks[step.cell] = step.put === 'cat' ? 2 : 1;
    }
    const cats = marks.flatMap((m, i) => (m === 2 ? [i] : []));
    expect(isSolved(p, cats)).toBe(true);
  });
  it('わけには、行・列・ひなたの名前が入る', () => {
    const p = dailyPuzzle('2026-12-19', 0);
    const step = nextStep(p, new Array(p.n * p.n).fill(0));
    expect(step?.why).toMatch(/行目|列目|ひなた/);
  });
});
