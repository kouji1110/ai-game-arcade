import { describe, expect, it } from 'vitest';
import { alongside, nearestPeer, parseBorn, type NarabePerson } from '../src/lib/lives-narabe';

const a: NarabePerson = { id: 'a', short: 'A', born: 1934, hue: 10, lines: { '56': 'A56', '36': 'A36' } };
const b: NarabePerson = { id: 'b', short: 'B', born: 1977, hue: 20, lines: { '13': 'B13', '36': 'B36' } };
const c: NarabePerson = { id: 'c', short: 'C', born: 1995, hue: 30, lines: { '0': 'C0' } };

describe('parseBorn', () => {
  it('takes a four-digit year between 1920 and this year, full-width digits too', () => {
    expect(parseBorn('1990', 2026)).toBe(1990);
    expect(parseBorn(' １９９０ ', 2026)).toBe(1990);
    expect(parseBorn('2026', 2026)).toBe(2026);
  });
  it('rejects the rest', () => {
    for (const raw of [null, undefined, '', '90', '1919', '2027', '1990年', 'abcd']) expect(parseBorn(raw, 2026)).toBeUndefined();
  });
});

describe('alongside', () => {
  it('lines up the birth year and the same age', () => {
    const r = alongside([a, b, c], 1990, 2026);
    expect(r.age).toBe(36);
    expect(r.bornYear.map((x) => [x.id, x.age, x.year, x.line])).toEqual([
      ['a', 56, 1990, 'A56'],
      ['b', 13, 1990, 'B13'],
    ]);
    expect(r.sameAge.map((x) => [x.id, x.year])).toEqual([
      ['a', 1970],
      ['b', 2013],
    ]);
  });
  it('skips people not yet born or not written that far', () => {
    const r = alongside([c], 1990, 2026);
    expect(r.bornYear).toEqual([]);
    expect(r.sameAge).toEqual([]);
  });
});

describe('alongside without repeats', () => {
  it('does not show the same year of the same person in both lists', () => {
    // Born 1934; a visitor born in 1980 turns 46 in 2026, and Lucia was 46 in 1980.
    const lucia = { id: 'lucia', short: 'ルシア', born: 1934, hue: 1, lines: { '46': '店をひらく。' } };
    const r = alongside([lucia], 1980, 2026);
    expect(r.bornYear).toHaveLength(1);
    expect(r.sameAge).toEqual([]);
  });
});

describe('nearestPeer', () => {
  it('finds the person born closest to the visitor and says how far', () => {
    expect(nearestPeer([a, b, c], 1990)).toMatchObject({ id: 'c', label: 'あなたより5歳下' });
    expect(nearestPeer([a, b, c], 1977)).toMatchObject({ id: 'b', label: '同じ年の生まれ' });
    expect(nearestPeer([a, b, c], 1940)).toMatchObject({ id: 'a', born: 1934, label: 'あなたより6歳上' });
  });
  it('breaks a tie toward the older person and handles an empty cast', () => {
    expect(nearestPeer([c, b], 1986)?.id).toBe('b');
    expect(nearestPeer([], 1990)).toBeUndefined();
  });
});
