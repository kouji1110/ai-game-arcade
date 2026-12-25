import { describe, expect, it } from 'vitest';
import { CARDS, FIRST_PLAN, HAND, PRIZES, START, TURNS, canKeep, dealt, dice, fresh, offer, step, wins } from '../public/play/kinou-no-jibun/logic.js';
import { run } from '../scripts/kinou-sim.mjs';

const at = (pile: number, more = {}) => ({ ...fresh(pile), ...more });
const after = (you: string[], foe: string[], turn = 2, a = at(10), b = at(10)) => {
  const r = step(a, b, you, foe, turn);
  return [r.you.pile, r.foe.pile];
};

describe('きのうの自分が強すぎる: one time of the day', () => {
  it('counts what is pushed, refused and cleared, never below nothing', () => {
    expect(after(['tanomu', 'tanomu'], ['kotowaru'])).toEqual([10, 13]);
    expect(after(['kotowaru'], ['tanomu', 'tanomu'])).toEqual([13, 10]);
    expect(after(['kataduke'], [], 2, at(1))).toEqual([0, 10]);
  });
  it('does what the hard cards say', () => {
    expect(after(['dosa'], ['kotowaru'])).toEqual([19, 10]);
    expect(after(['dosa'], [])).toEqual([10, 19]);
    expect(after(['seiron'], ['irusu'])).toEqual([10, 14]);
    expect(after(['kaesu'], ['tsuyoku'])).toEqual([11, 14]);
    expect(after(['irusu', 'tanomu'], ['muri'])).toEqual([10, 13]);
    expect(after(['mane'], ['tsuyoku'])).toEqual([15, 15]);
    expect(after(['minai'], ['tanomu', 'tsuyoku'])).toEqual([13, 10]);
    expect(after(['osusowake'], ['irusu'], 2, at(2), at(4))).toEqual([0, 6]);
    expect(after(['oosouji'], [], 2, at(30))).toEqual([22, 10]);
    expect(after(['mukae'], [])).toEqual([10, 16]);
    expect(after(['mukae'], ['tanomu'])).toEqual([10, 10]);
  });
  it('carries over what is said to come back', () => {
    const r = step(at(10), at(10), ['atode'], [], 5);
    expect([r.you.pile, r.you.add]).toEqual([4, 4]);
    expect(after(['tanomu'], [], 3, at(10, { twice: true }))).toEqual([10, 16]);
    expect(after(['kotowaru'], ['tanomu'], 3, at(10, { open: true }))).toEqual([13, 10]);
  });
  it('turns the trap against whoever repeats it', () => {
    expect(after(['wana'], [])).toEqual([10, 11]);
    expect(after([], ['wana'])).toEqual([10, 18]);
  });
  it('keeps one card for the morning, on top of the usual hand', () => {
    expect([canKeep(3, 3, null), canKeep(3, 4, null), canKeep(3, 5, 'tanomu'), canKeep(10, 5, null)]).toEqual([false, true, false, false]);
    const d = dealt(START, HAND, 'suki', dice(4));
    expect([d.hand[0], d.hand.length, d.hand.length + d.pile.length]).toEqual(['suki', HAND + 1, START.length]);
    expect(d.pile).not.toContain('suki');
    expect(dealt(START, HAND, 'dosa', dice(4)).hand).toHaveLength(HAND);
  });
  it('gives a draw to yesterday', () => expect(wins(at(5), at(5))).toBe(false));
});

describe('きのうの自分が強すぎる: ten days', () => {
  it('has cards enough for every time of the day, and offers three different ones', () => {
    expect(START.length).toBe(HAND + 2 * (TURNS - 1));
    expect(FIRST_PLAN).toHaveLength(TURNS);
    for (let i = 0; i < 50; i++) expect(new Set(offer(START, dice(i))).size).toBe(3);
    expect(PRIZES.every((k) => CARDS[k as keyof typeof CARDS])).toBe(true);
  });
  it('ends early for anybody who plays without looking', () => {
    const days = Array.from({ length: 12 }, (_, i) => run('でたらめ', 50 + i, 10).days);
    expect(Math.max(...days)).toBeLessThan(10);
  });
  it('is hard for whoever takes only the best of the moment, and doing nothing on purpose is no way round it', () => {
    const mean = (who: string, n: number) => Array.from({ length: n }, (_, i) => run(who, 1000 + i, 10).days).reduce((a, b) => a + b, 0) / n;
    expect(mean('目の前だけ', 8)).toBeLessThan(8);
    expect(run('勝ちすぎない', 1000, 10).days).toBeGreaterThan(5);
    expect(run('なまける', 1003, 4).margins.length).toBeGreaterThan(0);
  }, 60_000);
});
