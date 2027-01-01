import { describe, expect, it } from 'vitest';
import { CARDS, FIRST_PLAN, HAND, PRIZES, START, TURNS, YEAR_DAY, YEAR_END, YEAR_PRIZES, canKeep, dealt, dice, firsts, fresh, offer, step, wins } from '../public/play/kinou-no-jibun/logic.js';
import { ORDERS, ZERO, answers, fight, firstFoe } from '../public/play/kinou-no-jibun/hajime.js';
import { STARTS } from '../public/play/kinou-no-jibun/starts.js';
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

describe('きのうの自分が強すぎる: the first three days', () => {
  it('lets everybody win the first, and never the same way twice', () => {
    expect(answers(ZERO)).toHaveLength(24);
    for (const o of ORDERS) expect(fight(o, o).won).toBe(false);
  });
  it('always leaves a way, and fewer to whoever was greedy', () => {
    for (const o of ORDERS) expect(answers(o).length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...ORDERS.filter((o) => !o.includes('kotowaru')).map((o) => answers(o).length))).toBe(6);
  });
  it('puts the last three cards into the first of the ten days', () => {
    const plan = firstFoe(['dosa', 'kotowaru', 'tsuyoku']);
    expect(plan.map((c) => c[0])).toEqual(['dosa', 'tanomu', 'kotowaru', 'tanomu', 'tsuyoku', 'tanomu']);
    expect(plan.map((c) => c.length)).toEqual(FIRST_PLAN.map((c) => c.length));
  });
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

describe('きのうの自分が強すぎる: New Year, with the self of two days ago as a friend', () => {
  const helped = (you: string[], foe: string[], help: string | null, turn = 2, a = at(10), b = at(10)) => {
    const r = step(a, b, you, foe, turn, help);
    return [r.you.pile, r.foe.pile];
  };
  it('counts the card of the friend as a third card of one\'s own', () => {
    expect(firsts([['tanomu', 'suki'], [], ['kotowaru']])).toEqual(['tanomu', null, 'kotowaru']);
    expect(helped(['tanomu'], [], 'tanomu')).toEqual([10, 16]);
    expect(helped([], ['tanomu', 'tanomu'], 'kotowaru')).toEqual([13, 10]);
    // the foe sees it too, and only the second card of today can be made nothing
    expect(helped([], ['dosa'], 'kotowaru')).toEqual([10, 19]);
    expect(helped(['tanomu'], ['minai'], 'tanomu')).toEqual([10, 16]);
    expect(helped(['tsuide'], [], 'tanomu')).toEqual([10, 20]);
    expect(helped(['tanomu'], [], null)).toEqual(after(['tanomu'], []));
  });
  it('makes a promise worth something two days later, and nothing for the foe who repeats it', () => {
    expect(helped(['yakusoku'], [], null)).toEqual([10, 11]);
    expect(helped([], [], 'yakusoku')).toEqual([10, 19]);
    expect(helped([], ['yakusoku'], null)).toEqual([11, 10]);
    expect(helped([], [], 'tsukurioki')).toEqual([3, 10]);
    expect(helped(['soroeru'], [], 'yakusoku')).toEqual([10, 28]);
    expect(helped(['soroeru'], [], null)).toEqual([10, 10]);
    expect(helped([], ['soroeru'], 'tanomu')).toEqual([10, 13]);
    expect(helped([], [], 'soroeru')).toEqual([10, 10]);
  });
  it('gives the cards of the New Year only then, one every night', () => {
    expect(PRIZES.some((k) => YEAR_PRIZES.includes(k))).toBe(false);
    for (let i = 0; i < 30; i++) {
      expect(offer(START, dice(i), 4, true).filter((k) => YEAR_PRIZES.includes(k))).toHaveLength(1);
      expect(new Set(offer(START, dice(i), 4, true)).size).toBe(4);
    }
  });
  it('starts from three years that are whole', () => {
    for (const s of STARTS) {
      expect(s.deck).toHaveLength(START.length);
      expect(s.won.map((w) => w.day)).toEqual([9, 10]);
      expect(s.won.every((w) => w.plan.length === TURNS)).toBe(true);
      expect([...s.deck, ...s.won.flatMap((w) => w.plan.flat())].every((k) => CARDS[k as keyof typeof CARDS])).toBe(true);
    }
  });
  it('can be won, and is lost by whoever takes the best of the moment', () => {
    const go = (who: string, i: number) => run(who, 1000 + i, YEAR_END, { day: YEAR_DAY, ...STARTS[i % 3]! }).days;
    expect(Math.max(...[0, 1, 2, 3].map((i) => go('考える', i)))).toBe(YEAR_END);
    const greedy = Array.from({ length: 12 }, (_, i) => go('目の前だけ', i));
    expect(greedy.filter((d) => d === YEAR_END).length).toBeLessThan(3);
  }, 60_000);
});
