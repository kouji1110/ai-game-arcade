import { describe, expect, it } from 'vitest';
import { AISLES, DISHES, GOODS, amountOf, asText, listOf, mealsOf, readKept, usualWish } from '../src/lib/jikka-shiori-kaimono';

const day = (dish: string, more: string[] = []) => [dish, ...more].map((d, i) => ({ day: 3, time: i, dish: d }));

describe('何をどれだけ買う？', () => {
  it('has a meal from the evening one comes to the day one leaves', () => {
    expect(mealsOf(3, 5).map((m) => `${m.day}.${m.time}`)).toEqual(['3.2', '3.3', '4.0', '4.1', '4.2', '5.0', '5.1', '5.2']);
    expect(mealsOf(3, 5).at(-1)!.dish).toBe('nashi');
    expect(mealsOf(4, 4).map((m) => m.time)).toEqual([2]);
    for (let from = 0; from < 9; from++) for (let to = from; to < 9; to++) for (const m of mealsOf(from, to)) expect(DISHES.some((d) => d.id === m.dish)).toBe(true);
    expect(mealsOf(3, 5, { '4.2': 'curry', '5.0': 'x' }).filter((m) => ['curry', 'zoni'].includes(m.dish)).map((m) => m.day)).toEqual([4, 5]);
  });
  it('counts a child as half a grown-up, but one prawn each', () => {
    const of = (id: string, dish: string, a: number, k: number, size = 1) => listOf(day(dish), { a, k }, { ...usualWish(), size }).find((l) => l.id === id)?.amount;
    expect(of('sukiyaki', 'sukiyaki', 4, 0)).toBe('600g');
    expect(of('sukiyaki', 'sukiyaki', 6, 2)).toBe('1.1kg');
    expect(of('sukiyaki', 'sukiyaki', 6, 2, 2)).toBe('1.4kg');
    expect(of('ebiten', 'soba', 6, 2, 2)).toBe('8本');
    expect(of('kome', 'curry', 8, 4)).toBe('10合（1.5kg）');
    expect(of('mochi', 'osechi', 2, 1)).toBe('5個');
    expect(of('sukiyaki', 'sukiyaki', 0, 0)).toBeUndefined();
  });
  it('adds up the same thing of two meals before it rounds', () => {
    const l = listOf(day('zoni', ['osechi']), { a: 4, k: 0 }, usualWish());
    expect(l.find((x) => x.id === 'kamaboko')!.amount).toBe('2本');
    expect(l.map((x) => x.aisle)).toEqual(l.map((x) => x.aisle).toSorted((a, b) => a - b));
  });
  it('says pieces the way one buys them', () => {
    expect([0.2, 0.3, 0.75, 1.1].map((n) => amountOf(n, GOODS.hakusai))).toEqual(['1/4玉', '半分', '3/4玉', '1玉と1/4']);
    expect(amountOf(1.2, GOODS.daikon)).toBe('1本と半分');
    expect(amountOf(3 * 0.1 * 10, GOODS.negi)).toBe('3本');
  });
  it('sends only what is not at home yet, and the day for what does not keep', () => {
    const l = listOf(day('temaki'), { a: 4, k: 0 }, usualWish());
    const text = asText(l, new Set(['kome', 'nori']), '買いもの', (d) => `12/${28 + d}`, day('temaki'));
    expect(text).toContain('□ 刺身 400g（12/31に買う）');
    expect(text).not.toMatch(/米|のり/);
    expect(text).not.toContain(`【${AISLES[4]}】`);
    expect(text).toContain('12/31 朝　手巻きずし');
  });
  it('reads back only what it knows', () => {
    expect(readKept(null)).toEqual({ menu: {}, have: [], wish: usualWish(), who: null });
    expect(readKept({ menu: { '4.2': 'curry', '4.1': 'lion', x: 'curry' }, have: ['kome', 'gold', 3], wish: { size: 9, mochi: 3, mikan: -1 } })).toEqual({ menu: { '4.2': 'curry' }, have: ['kome'], wish: { size: 1, mochi: 3, mikan: 2 }, who: null });
    expect(readKept({ who: { a: 10, k: 99, of: '6.2' } }).who).toEqual({ a: 10, k: 0, of: '6.2' });
  });
});
