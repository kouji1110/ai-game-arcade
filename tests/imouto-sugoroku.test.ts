import { describe, expect, it } from 'vitest';
import { PEOPLE, WANT, cardWord, granted, run, solve, wins } from '../public/play/imouto-sugoroku/logic.js';
import { STAGES } from '../public/play/imouto-sugoroku/stages.js';
import { DAYS } from '../public/play/imouto-sugoroku/days.js';
import { NEXT_YEAR } from '../public/play/imouto-sugoroku/next-year.js';
import { AFTER, CRY, SAD } from '../public/play/imouto-sugoroku/words.js';

const two = (over = {}) => ({ n: 10, who: ['imo', 'ani'], rolls: [[2, 2, 2, 2, 2, 2], [5, 5, 5, 5]], cards: [], wants: [['imo', 'rank', 1]], ...over });

describe('妹が勝つすごろく: the rules', () => {
  it('goes up without an exact number, in the order of the throws', () => {
    const r = run(two({ rolls: [[4, 4, 4], [5, 6]] }), {});
    expect(r.rank).toEqual([2, 1]);
    expect(r.over).toBe(true);
  });
  it('a card moves, and a card where one lands works too, each once a turn', () => {
    const r = run(two(), { 5: 'b3', 2: 'f3' });
    // 兄: 5 → back to 2 → on to 5, whose card has already worked
    expect(r.log[1].steps.map((s: { to: number }) => s.to)).toEqual([5, 2, 5]);
  });
  it('resting costs a turn but no throw', () => {
    const r = run(two(), { 5: 'z' });
    expect(r.log.filter((l: { i: number }) => l.i === 1).map((l: { roll: number }) => l.roll)).toEqual([5, 0, 5]);
    expect(r.used[1]).toBe(2);
  });
  it('changing places takes the first one still on the way, and nobody when one is first', () => {
    const r = run(two(), { 4: 'x' });
    expect(r.rank[1]).toBe(1);
    const s = run(two({ n: 20 }), { 2: 'x' });
    expect(s.log[0].steps[1].other).toBe(-1);
    const t = run(two({ n: 20 }), { 4: 'x' });
    expect(t.log[2].at).toBe(5);
    expect(t.log[3].steps[0].from).toBe(4);
  });
  it('quick and slow give the same result', () => {
    for (const q of [...STAGES, ...DAYS]) {
      const [a, b] = [run(q, q.a), run(q, q.a, true)];
      expect(b.rank).toEqual(a.rank);
      expect(b.stat).toEqual(a.stat);
    }
  });
});

describe('妹が勝つすごろく: the sheets', () => {
  const all = [...STAGES, ...DAYS];
  it('every sheet is won with the answer the tortoise knows, and not by leaving it empty', () => {
    for (const q of all) {
      expect(Object.values(q.a).sort()).toEqual([...q.cards].sort());
      expect(wins(q, run(q, q.a))).toBe(true);
      expect(run(q, {}).rank[0]).not.toBe(1);
      expect(q.who[0]).toBe('imo');
      expect(q.n).toBeLessThanOrEqual(20);
      for (const s of Object.keys(q.a)) expect((q.fixed as Record<string, string> | undefined)?.[s]).toBeUndefined();
    }
  });
  it('the number of ways is counted, and cards stuck anywhere hardly ever win after the first sheet', () => {
    for (const q of [...STAGES.slice(0, 9), ...DAYS.slice(0, 12)]) {
      const { all: of, found } = solve(q);
      expect([found.length, of]).toEqual([q.ways, q.of]);
    }
    for (const q of all.slice(2)) expect(q.ways / q.of).toBeLessThan(0.03);
    expect(DAYS.length).toBeGreaterThanOrEqual(120);
  });
  it('a year later the sheet was made by the sister: you win, she is last', () => {
    const r = run(NEXT_YEAR, {});
    expect(r.over).toBe(true);
    expect([r.rank[3], r.rank[0]]).toEqual([1, 4]);
  });
  it('has words for every card, wish and person', () => {
    expect(AFTER).toHaveLength(STAGES.length);
    for (const q of all) {
      for (const c of q.cards) expect(cardWord(c)).not.toMatch(/undefined|NaN/);
      for (const w of q.wants) {
        const [who, kind] = w;
        expect(PEOPLE).toHaveProperty(who as string);
        expect(WANT).toHaveProperty(kind as string);
        expect(SAD).toHaveProperty(kind as string);
        expect(typeof granted(q, run(q, q.a), w as [string, string, number])).toBe('boolean');
      }
      for (const w of q.who) for (const k of ['f', 'b', 'z', 's', 'x', 'up']) expect(CRY[w as 'imo']).toHaveProperty(k);
    }
  });
});
