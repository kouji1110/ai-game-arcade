import { describe, expect, it } from 'vitest';
import { EXTRA, LEVELS, extra } from '../public/play/sanpun-hakarenai/levels.js';
import { cold, done, flip, fresh, pass, solve, touch, until } from '../public/play/sanpun-hakarenai/logic.js';

const walk = (lv: any, path: [string, number][]) => {
  let s = fresh(lv);
  for (const [kind, i] of path) {
    if (kind === 'flip') s = flip(s, i);
    else if (kind === 'wait') s = pass(s, until(s));
    else {
      const r = touch(s, i, lv);
      expect(r.off ?? 0).toBe(0);
      s = r.s;
    }
  }
  return s;
};

describe('3分が、はかれない', () => {
  it('turns the sand round, and two glasses that are joined together', () => {
    const lv = { glasses: [[4, 7]], dishes: [] };
    let s = flip(fresh(lv), 0);
    expect(until(s)).toBe(4);
    s = pass(s, 4);
    expect(s.u[0].top).toEqual([0, 3]);
    expect(flip(s, 0).u[0].top).toEqual([4, 4]);
  });
  it.each(LEVELS.map((lv: any, i: number) => [i + 1, lv] as const).filter(([, lv]) => lv.dishes.length))('order %i can be done, no faster than `best`', (_, lv) => {
    const r = solve(lv)!;
    expect(r.time).toBe(lv.best);
    const s = walk(lv, r.path as any);
    expect(done(s)).toBe(true);
    expect(s.time).toBe(lv.best);
  });
  it('tells the two unmarked glasses apart by what falls first', () => {
    const quiz = LEVELS.find((l: any) => l.quiz)! as any;
    const first = quiz.quiz.map((x: number) => {
      let s = fresh({ glasses: [5, 8, x], dishes: [] });
      for (const i of [0, 1, 2]) s = flip(s, i);
      s = flip(pass(s, until(s)), 0);
      s = flip(pass(s, until(s)), 0);
      return s.u[0].top[0] < s.u[1].top[0];
    });
    expect(first).toEqual([true, false]);
  });
  it('lets a dish go cold only when others are still on', () => {
    const lv = { glasses: [4], together: true, dishes: [{ min: 1 }, { min: 2 }] };
    const s = fresh(lv);
    expect(cold(s, lv)).toBe(false);
    s.d[0].at = 'out';
    expect(cold(s, lv)).toBe(true);
    expect(touch(s, 0, lv).s).toBe(s);
  });
  it('sometimes asks for two dishes together after the first 「もう1品」, and they can be done', () => {
    let two = 0;
    for (let n = 1; n < 200; n++) {
      expect((extra(n, solve) as any).dishes).toHaveLength(1);
      const lv = extra(n, solve, true) as any;
      if (lv.dishes.length === 1) continue;
      two++;
      expect(lv.together).toBe(true);
      const r = solve(lv)!;
      expect(r.time).toBe(lv.best);
      expect(r.waits).toBeGreaterThanOrEqual(3);
      expect(r.waits).toBeLessThanOrEqual(5);
      // ヒントのとおりに1つずつ押しても、最後まで行ける
      let s = fresh(lv);
      for (let k = 0; k < 60 && !done(s); k++) {
        const [kind, i] = solve(lv, s, 34)!.path[0] as [string, number];
        s = kind === 'flip' ? flip(s, i) : kind === 'wait' ? pass(s, until(s)) : touch(s, i, lv).s;
      }
      expect(done(s)).toBe(true);
    }
    expect(two / 199).toBeGreaterThan(0.23);
    expect(two / 199).toBeLessThan(0.43);
  });
  it('never makes an order that cannot be done, or is plain to see', () => {
    for (let n = 1; n < 120; n++) {
      const lv = extra(n, solve) as any;
      const r = solve(lv)!;
      expect(r.time).toBe(lv.best);
      expect(r.waits).toBeGreaterThanOrEqual(3);
      expect(EXTRA.some(([name]) => name === lv.dishes[0].name)).toBe(true);
    }
    expect(solve({ glasses: [4], dishes: [{ min: 3 }] })).toBeNull();
  });
});
