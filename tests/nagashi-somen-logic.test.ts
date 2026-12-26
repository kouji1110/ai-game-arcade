/** 流しそうめん: 流れの計算と、問題づくり（種で同じ・解ける・最初から完成していない）を確かめる。 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  BANDS,
  DAILY_LEVELS,
  bowlCounts,
  countSolutions,
  dailyPuzzle,
  effortFloor,
  endlessPuzzle,
  findSolution,
  firstPinkPuzzle,
  firstPuzzle,
  flow,
  generate,
  isSolved,
  isSolvedPink,
  minMoves,
  params,
  pinkParams,
  pinkPath,
  pinkPuzzle,
  split,
} from '../public/play/nagashi-somen/logic.js';
import type { SomenPuzzle } from '../public/play/nagashi-somen/logic.js';

/** 手で組んだ小さな問題: 流し口 → 分かれ目0 → (分かれ目1, 合流点) ... */
function tiny(): SomenPuzzle {
  const nodes = [
    { id: 0, kind: 's', layer: 0, x: 0.5, l: 1, r: -1 },
    { id: 1, kind: 'j', layer: 1, x: 0.5, l: 2, r: 3, j: 0 },
    { id: 2, kind: 'j', layer: 2, x: 0.25, l: 4, r: 5, j: 1 },
    { id: 3, kind: 'm', layer: 2, x: 0.75, l: 5, r: -1 },
    { id: 4, kind: 'b', layer: 3, x: 0.2, l: -1, r: -1, order: 3 },
    { id: 5, kind: 'b', layer: 3, x: 0.8, l: -1, r: -1, order: 6 },
  ] as SomenPuzzle['nodes'];
  return { seed: 0, level: 3, n: 9, nodes, junctions: 2, start: [0, 0], solution: [2, 0], nSolutions: 1 };
}

describe('flow', () => {
  it('splits odd counts with the extra strand on the left', () => {
    expect(split(7, 2)).toEqual([4, 3]);
    expect(split(8, 2)).toEqual([4, 4]);
    expect(split(5, 0)).toEqual([5, 0]);
    expect(split(5, 1)).toEqual([0, 5]);
    expect(split(1, 2)).toEqual([1, 0]);
  });
  it('adds merged flows', () => {
    const p = tiny();
    // 9本を半分ずつ → 左5・右4。左(5)は全部左へ → お椀A=5、合流点の4がお椀Bへ
    expect(bowlCounts(p, [2, 0])).toEqual([5, 4]);
    // 5本を半分ずつ → 左3・右2。右の2と、合流点からの4で、お椀B=6
    expect(bowlCounts(p, [2, 2])).toEqual([3, 6]);
    expect(isSolved(p, [2, 2])).toBe(true);
    expect(isSolved(p, [2, 0])).toBe(false);
    const f = flow(p, [2, 2]);
    expect(f.inflow[5]).toBe(6);
    expect(f.out[1]).toEqual([5, 4]);
  });
  it('counts and finds solutions', () => {
    const p = tiny();
    expect(countSolutions(p)).toBe(1);
    expect(findSolution(p)).toEqual([2, 2]);
  });
});

describe('generate', () => {
  it('is deterministic per (seed, level)', () => {
    for (const lv of [1, 4, 8]) expect(generate(1234, lv)).toEqual(generate(1234, lv));
    expect(generate(1234, 5)).not.toEqual(generate(1235, 5));
  });
  it('makes solvable puzzles that do not start solved, with the level controlling size', () => {
    for (let lv = 1; lv <= 11; lv++) {
      for (let seed = 1; seed <= 4; seed++) {
        const p = generate(seed * 977 + lv, lv);
        const where = `lv${lv} seed${seed}`;
        expect(isSolved(p, p.solution), where).toBe(true);
        expect(isSolved(p, p.start), where).toBe(false);
        expect(findSolution(p), where).not.toBeNull();
        expect(p.junctions, where).toBeLessThanOrEqual(10);
        expect(p.junctions, where).toBeGreaterThanOrEqual(Math.min(params(lv).J, 2));
        const orders = p.nodes.filter((nd) => nd.kind === 'b').map((nd) => nd.order as number);
        expect(orders.reduce((a, b) => a + b, 0), where).toBe(p.n);
        if (lv > 1) expect(orders.includes(p.n), where).toBe(false);
        // どの層の子も、左が右より左にある
        for (const nd of p.nodes) if (nd.kind === 'j') expect(p.nodes[nd.l].x, where).toBeLessThan(p.nodes[nd.r].x);
        if (lv >= 4 && lv <= 8) expect(countSolutions(p), where).toBeLessThanOrEqual(3);
      }
    }
  });
  it('has merges from level 3 on', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const p = generate(seed * 31, 6);
      const deg = p.nodes.map(() => 0);
      for (const nd of p.nodes) for (const c of [nd.l, nd.r]) if (c >= 0) deg[c]++;
      expect(deg.filter((d) => d >= 2).length).toBeGreaterThanOrEqual(params(6).merges);
    }
  });
});

describe('daily and endless sets', () => {
  it('gives everybody the same three puzzles on a date, and different ones on other dates', () => {
    const a = [0, 1, 2].map((i) => dailyPuzzle('2026-12-17', i));
    const b = [0, 1, 2].map((i) => dailyPuzzle('2026-12-17', i));
    expect(a).toEqual(b);
    expect(a.map((p) => p.level)).toEqual(DAILY_LEVELS);
    expect(dailyPuzzle('2026-12-18', 1)).not.toEqual(a[1]);
  });
  it('gives a different puzzle at the same level for each count', () => {
    expect(endlessPuzzle(99, 5, 0)).toEqual(endlessPuzzle(99, 5, 0));
    expect(endlessPuzzle(99, 5, 1)).not.toEqual(endlessPuzzle(99, 5, 0));
  });
});

describe('level 7+ is always unique', () => {
  it('has exactly one solution for every seed (levels 7..10)', () => {
    for (let level = 7; level <= 10; level++) {
      for (let seed = 1; seed <= 4; seed++) {
        const p = generate(seed, level);
        expect(countSolutions(p, 2), `seed ${seed} level ${level}`).toBe(1);
        expect(isSolved(p, p.solution)).toBe(true);
      }
    }
  });
  it('is deterministic', () => {
    expect(generate(33, 9)).toEqual(generate(33, 9));
  });
  it('daily puzzles from 2026-12-18 are unique at level 8', () => {
    for (const d of ['2026-12-18', '2026-12-19', '2027-01-05']) {
      expect(countSolutions(dailyPuzzle(d, 2), 2)).toBe(1);
    }
  });
});

describe('low levels need more than one press (from 2026-12-20)', () => {
  it('daily puzzle 1 (Lv.2) needs 3+ presses on 2+ junctions; earlier days stay as they were', () => {
    for (let k = 0; k < 20; k++) {
      const d = new Date(Date.UTC(2026, 11, 20 + k)).toISOString().slice(0, 10);
      const p = dailyPuzzle(d, 0);
      const m = minMoves(p);
      expect(m.presses, d).toBeGreaterThanOrEqual(3);
      expect(m.changed, d).toBeGreaterThanOrEqual(2);
    }
    expect(minMoves(dailyPuzzle('2026-12-19', 0)).presses).toBe(2);
  });
  it('endless levels 1..4 keep the floor', () => {
    for (let level = 1; level <= 4; level++) {
      const f = effortFloor(level)!;
      for (let n = 0; n < 5; n++) expect(minMoves(endlessPuzzle(7, level, n)).presses).toBeGreaterThanOrEqual(f.presses);
    }
    expect(effortFloor(5)).toBeNull();
  });
});

describe('the three of a day grow at the same pace every day (from 2026-12-27)', () => {
  it('keeps the presses inside their bands', () => {
    for (let k = 0; k < 10; k++) {
      const d = new Date(Date.UTC(2026, 11, 27 + k)).toISOString().slice(0, 10);
      BANDS.forEach(([least, most], i) => {
        const { presses } = minMoves(dailyPuzzle(d, i));
        expect(presses, `${d} ${i}`).toBeGreaterThanOrEqual(least);
        expect(presses, `${d} ${i}`).toBeLessThanOrEqual(most);
      });
    }
  });
});

describe('はじめての人の1問', () => {
  it('takes two presses of the one junction, and ends on the odd one going left', () => {
    const p = firstPuzzle();
    expect(bowlCounts(p, p.start)).toEqual([7, 0]);
    expect(minMoves(p)).toEqual({ presses: 2, changed: 1 });
    expect(bowlCounts(p, [2])).toEqual([4, 3]);
    expect(countSolutions(p)).toBe(1);
  });
});

describe('ピンクの1本', () => {
  it('goes left or right with all of them, right on 半分ずつ, and left when it is the only one', () => {
    const p = tiny();
    expect(pinkPath(p, [0, 0])).toEqual([0, 1, 2, 4]);
    expect(pinkPath(p, [1, 0])).toEqual([0, 1, 3, 5]);
    expect(pinkPath(p, [2, 0])).toEqual([0, 1, 3, 5]);
    expect(pinkPath(p, [0, 2])).toEqual([0, 1, 2, 5]);
    expect(pinkPath({ ...p, n: 1 }, [2, 0])).toEqual([0, 1, 2, 4]);
    expect(isSolvedPink({ ...p, pink: 5 }, [2, 2])).toBe(true);
    expect(isSolvedPink({ ...p, pink: 4 }, [2, 2])).toBe(false);
  });
  it('starts with a puzzle of two presses', () => {
    const p = firstPinkPuzzle();
    expect(isSolvedPink(p, p.start)).toBe(false);
    expect(isSolvedPink(p, p.solution)).toBe(true);
    expect(minMoves(p)).toEqual({ presses: 2, changed: 1 });
  });
  it('needs the pink strand: two ways or more for the counts, one or two with the pink', () => {
    for (let level = 1; level <= 10; level++) {
      for (let n = 0; n < 6; n++) {
        const p = pinkPuzzle(2026, level, n);
        const where = `lv${level} n${n}`;
        let counts = 0;
        let pink = 0;
        countSolutions(p, 1e9, (s) => {
          counts++;
          if (isSolvedPink(p, s)) pink++;
        });
        expect(p.level, where).toBe(level);
        expect(counts, where).toBeGreaterThanOrEqual(2);
        expect(pink, where).toBeGreaterThanOrEqual(1);
        expect(pink, where).toBeLessThanOrEqual(level <= 3 ? 2 : 1);
        expect(counts - pink, where).toBeGreaterThanOrEqual(1);
        expect(isSolved(p, p.start), where).toBe(false);
        expect(isSolvedPink(p, p.solution), where).toBe(true);
        expect(minMoves(p).presses, where).toBeGreaterThanOrEqual(pinkParams(level).floor);
      }
    }
    expect(pinkPuzzle(5, 4, 1)).toEqual(pinkPuzzle(5, 4, 1));
  });
});

describe('the puzzles there were before ピンクの1本', () => {
  // Taken from logic.js as it was before the mode was added: a day's three must stay the same for everybody.
  const print = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
  it('are not changed by it', () => {
    const days = ['2026-12-17', '2026-12-20', '2026-12-26', '2026-12-27', '2027-01-01', '2027-03-03'];
    expect(days.map((d) => print([0, 1, 2].map((i) => dailyPuzzle(d, i))))).toEqual(['06af521114bc8bc8', 'a300bb47d4e91ee6', 'f9b4b5e461aceb61', '4d3587b7d2da19c9', '77565cddc5229e2f', 'b8aef3534010d34e']);
    const endless = [[1, 1, 0], [99, 3, 1], [7, 5, 0], [12345, 6, 2], [42, 8, 0], [5, 10, 1]];
    expect(endless.map(([b, l, n]) => print(endlessPuzzle(b, l, n)))).toEqual(['32fa9e61d5e04c61', '0eb1a4e60c000118', '061531bfeda2720f', '1f9584106860e18d', 'e6a41bdd8ce78a9f', '1d30965e33d46b3b']);
  });
});
