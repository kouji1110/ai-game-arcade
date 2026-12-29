import { describe, expect, it } from 'vitest';
import { EXTRA, LEVELS, extra } from '../public/play/sanpun-hakarenai/levels.js';
import { BOXES, another } from '../public/play/sanpun-hakarenai/boxes.js';
import { begin, look, plan, split, stay, turnAll } from '../public/play/sanpun-hakarenai/fuda.js';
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
  const boxes = [LEVELS.find((l: any) => l.quiz), ...BOXES] as any[];
  it.each(boxes.map((q, i) => [i, q] as const))('box %i can be told for sure in `best` waits, never fewer, however it turns out', (_, q) => {
    expect(plan(q)!.n).toBe(q.best);
    expect(q.cases.flat()).not.toContain(3);
    // ヒントのとおりに進むと、どの見え方でも best 回までに1つに決まる
    const go = (all: any[], waits: number): void => {
      if (all.length === 1) return expect(waits).toBeLessThanOrEqual(q.best);
      split(plan(q, all)!.turns.reduce(turnAll, all)).forEach((g: any[]) => go(g, waits + 1));
    };
    go(begin(q), 0);
  });
  it('keeps as many cases as it can, and all of them have looked the same', () => {
    const q = BOXES.find((b: any) => b.cases.length === 12)! as any;
    const all = [0, 1, 2].reduce(turnAll, begin(q));
    const left = stay(all);
    expect(left.length).toBe(Math.max(...split(all).map((g: any[]) => g.length)));
    expect(new Set(left.map((x: any) => look(x.s))).size).toBe(1);
  });
  it('finds another box every time, without a glass of 3 minutes', () => {
    for (let n = 1; n < 40; n++) {
      const q = another(n, plan) as any;
      expect(q.best).toBeGreaterThanOrEqual(3);
      expect([...q.cases.flat(), ...q.glasses.flat()]).not.toContain(3);
    }
  });
  it('sometimes brings two glasses and none to compare them with, after the first 「もう1箱」', () => {
    let bare = 0;
    for (let n = 1; n < 150; n++) {
      expect((another(n, plan) as any).glasses.flat().some((t: number) => t)).toBe(true);
      const q = another(n, plan, true) as any;
      if (q.glasses.flat().some((t: number) => t)) continue;
      bare++;
      expect(plan(q)!.n).toBe(q.best);
      expect(q.best).toBeGreaterThanOrEqual(4);
      expect(q.cases.flat()).not.toContain(3);
      expect(q.cases.every(([a, b]: number[]) => a < b)).toBe(true);
    }
    expect(bare / 149).toBeGreaterThan(0.23);
    expect(bare / 149).toBeLessThan(0.43);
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
