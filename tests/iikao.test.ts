import { describe, expect, it } from 'vitest';
import { STAGES, board, doubles, fair, fresh, need, solve, spread, tell, vote } from '../public/play/iikao/logic.js';
import { PICTURES } from '../public/play/iikao/pictures.js';
import { SCHOOLS } from '../public/play/iikao/schools.js';
import { FIRST, NAMES, TOPICS } from '../public/play/iikao/topics.js';

/** Five in a row, one promise: for, for, does not care, against, for. */
const row = (role = ['', '', '', '', '']): any => ({
  n: 5, size: 5, kinds: 1, role, mind: [[1], [1], [0], [-1], [1]],
  near: [[1], [0, 2], [1, 3], [2, 4], [3]],
});
const reach = (b: any, from: number) => spread(b, from, 0).flat().map(([i]: number[]) => i).sort();

describe('みんなにいい顔', () => {
  it('goes from friend to friend and stops at whoever does not care', () => {
    expect(reach(row(), 0)).toEqual([0, 1, 2]);
    expect(reach(row(), 4)).toEqual([2, 3, 4]);
    expect(reach(row(['', '', 'chat', '', '']), 0)).toEqual([0, 1, 2, 3, 4]);
    expect(reach(row(['', 'press', '', '', '']), 1)).toEqual([0, 1, 2, 3, 4]);
  });

  it('loses whoever has heard both, even when they only listened', () => {
    const b = row(), st: any = fresh(b);
    tell(b, st, 0, 0, 1);
    expect([0, 1, 2, 3].map((i) => vote(b, st, i))).toEqual([1, 1, 0, 0]);
    tell(b, st, 3, 0, -1);
    expect([0, 1, 2, 3, 4].map((i) => vote(b, st, i))).toEqual([1, 1, -1, 1, -1]);
    expect(doubles(st.told)).toBe(1);
  });

  it('uses only schools one can win, and not by chance', () => {
    SCHOOLS.forEach((list, s) => {
      expect(new Set(list).size).toBe(list.length);
      for (const seed of list.slice(0, s === 2 ? 8 : 20)) {
        const b = board(STAGES[s], seed), r: any = solve(b, STAGES[s]!.talks);
        expect(fair(STAGES[s], b, r), `${s}: ${seed}`).toBe(true);
        expect(r.goal).toBe(need(b));
      }
    });
  });

  it('has something to say however a promise was made, and enough of them for three elections', () => {
    const kinds = STAGES.reduce((n, s) => n + s.kinds, 0);
    expect(FIRST).toHaveLength(kinds);
    expect(TOPICS.length).toBeGreaterThanOrEqual(kinds);
    for (const t of TOPICS) expect([t.what, t.a, t.b, t.did[0], t.did[1], t.both].every(Boolean), t.what).toBe(true);
  });

  it('has a name for every pupil, and for every promise a picture and the reasons of both sides', () => {
    expect(new Set(NAMES).size).toBe(Math.max(...STAGES.map((x: { n: number }) => x.n * x.n)));
    expect(PICTURES).toBe(TOPICS.length);
    // Longer ones do not fit into the two lines above the class on a small phone.
    for (const t of TOPICS) for (const side of [0, 1]) for (const n of [0, 1]) expect([...t.why[side][n]].length, t.why[side][n]).toBeLessThanOrEqual(17);
  });
});
