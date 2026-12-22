import { describe, expect, it } from 'vitest';
import { amountFor, future, memo, newYear, parseAmount, readState, sampleState, split, type State } from '../src/lib/otoshidama';

const state = (over: Partial<State>): State => ({ ...sampleState(), ...over });

describe('お年玉', () => {
  it('adds up this new year and the money to get ready', () => {
    const now = newYear(sampleState());
    expect([now.total, now.bags]).toEqual([8500, 3]);
    expect(now.counts).toEqual({ 10000: 0, 5000: 1, 1000: 3, 500: 1, 100: 0 });
    expect(memo(sampleState())).toContain('・ハル（年長） 500円');
  });

  it('splits each envelope into as few pieces as it can', () => {
    expect(split(7000)).toMatchObject({ 5000: 1, 1000: 2 });
    expect(split(10_000)).toMatchObject({ 10000: 1, 1000: 0 });
    expect(split(17_600, true)).toMatchObject({ 10000: 0, 5000: 0, 1000: 17, 500: 1, 100: 1 });
  });

  it('moves everyone up one grade a year', () => {
    const s = state({ kids: [{ name: '', level: 0 }], mode: 'age', perAge: 500 });
    expect(future(s).years.slice(0, 2).map((y) => [y.year, y.shares[0]!.level, y.total])).toEqual([
      [2027, 0, 3000],
      [2028, 1, 3500],
    ]);
    expect(amountFor(12, s)).toBe(9000);
  });

  it('finds the biggest year and the last envelope', () => {
    const f = future(sampleState());
    expect([f.years.length, f.last!.year, f.last!.shares.map((x) => x.name)]).toEqual([13, 2039, ['ハル']]);
    expect(f.total).toBe(f.years.reduce((n, y) => n + y.total, 0));
    expect(f.max!.total).toBe(Math.max(...f.years.map((y) => y.total)));
    expect(future(state({ limit: 'twenty' })).last!.year).toBe(2041);
  });

  it('gives a child past the limit this year only', () => {
    const f = future(state({ kids: [{ name: 'a', level: 14 }] }));
    expect([f.years.length, f.total]).toEqual([1, 10_000]);
  });

  it('is calm with nobody', () => {
    const s = readState({ kids: [] });
    expect(newYear(s)).toMatchObject({ total: 0, bags: 0 });
    expect(future(s)).toMatchObject({ years: [], total: 0, max: null, last: null });
  });

  it('reads what was saved and repairs what is broken', () => {
    expect(readState(null)).toEqual(sampleState());
    expect(readState({ kids: [{ name: 5, level: 99 }], mode: 'x', same: -1, limit: 'twenty' })).toMatchObject({
      kids: [{ name: '', level: 1 }],
      mode: 'grade',
      same: 3000,
      limit: 'twenty',
    });
  });

  it('reads a typed amount, full-width too, within the limits', () => {
    expect(['3000', '３，０００円', ' 1,250 ', '999999', '0'].map((t) => parseAmount(t, 50_000))).toEqual([3000, 3000, 1300, 50_000, 0]);
    expect(['', 'abc', '-500', '1.5', '1万'].map((t) => parseAmount(t, 50_000))).toEqual([null, null, null, null, null]);
  });
});
