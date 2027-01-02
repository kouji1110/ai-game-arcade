import { describe, expect, it } from 'vitest';
import { STAGES, after, answer, board, comes, doubles, fair, fresh, need, rival, spread, tell, vote, votes } from '../public/play/iikao/logic.js';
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

  it('lets 氷室 repeat a promise only, to whoever it costs most, and say nothing when it costs nothing', () => {
    const b = row(), st: any = fresh(b);
    tell(b, st, 0, 0, 1);
    expect(rival(b, st)).toBe(null); // nobody has heard the opposite
    tell(b, st, 3, 0, -1);
    expect(votes(b, st)).toBe(3);
    const her: any = rival(b, st);
    expect(st.told.some((t: any) => t.k === her.k && t.side === her.side)).toBe(true);
    // Against, told to the first: both who were for have heard both.
    expect([her.from, her.side, her.votes]).toEqual([0, -1, 1]);
    expect(votes(b, st)).toBe(3); // only asked, nothing said yet
    // She comes after the second talk; with nothing to say she comes back after the next, and speaks once.
    const stage: any = { talks: 4, rival: 2 }, one = { from: 0, k: 0, side: 1 };
    const quiet = after(b, after(b, fresh(b), stage, one).st, stage, one);
    expect([quiet.rival, comes(quiet.st, stage)]).toEqual([null, true]);
    const spoke = after(b, quiet.st, stage, { from: 3, k: 0, side: -1 });
    expect([spoke.mine, spoke.votes, comes(spoke.st, stage)]).toEqual([3, 1, false]);
  });

  it('uses only schools one can win, and not by chance', () => {
    SCHOOLS.forEach((list, s) => {
      expect(new Set(list).size).toBe(list.length);
      for (const seed of list.slice(0, s === 2 ? 8 : 20)) {
        const b = board(STAGES[s], seed), r: any = answer(b, STAGES[s]!);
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
