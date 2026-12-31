import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOST } from '../src/lib/banzuke';
import { ALONE, BY_NUMBER, PARTY, aloneAt, isNannin, nanninFor } from '../src/lib/nannin';
import { FILMS } from '../src/lib/film';
import { startsOn } from '../src/lib/radio/hall/times';

it('offers every number of people two different games that really take that many', () => {
  for (const [n, keys] of Object.entries(BY_NUMBER)) {
    expect(new Set(keys).size, n).toBe(2);
    for (const key of keys) {
      const p = PARTY[key];
      const most = p.slug === 'banzuke' ? MOST : (JSON.parse(readFileSync(`public/play/${p.slug}/game.json`, 'utf8')).players as [number, number])[1];
      expect(p.to, p.slug).toBeLessThanOrEqual(most);
      expect(Number(n) >= p.from && Number(n) <= p.to, `${p.slug} with ${n}`).toBe(true);
      expect(p.how.length).toBeLessThanOrEqual(30);
    }
  }
});

it('stands on the home page from 28 December to 3 January, every year', () => {
  expect(['2026-12-27', '2026-12-28', '2027-01-01', '2027-01-04', '2027-01-05', '2027-12-31'].map(isNannin)).toEqual([false, true, true, false, false, true]);
});

describe('one person', () => {
  const at = (day: string, h: number, m = 0) => aloneAt(day, h * 60 + m).map((i) => ALONE[i]!.title);
  it('has something at every minute of the eight days', () => {
    for (const day of ['2026-12-28', '2026-12-31', '2027-01-01', '2027-01-04'])
      for (let min = 0; min < 1440; min++) expect(aloneAt(day, min).length, `${day} ${min}`).toBeGreaterThan(0);
  });
  it('follows the hours of the last night', () => {
    expect(at('2026-12-31', 18)).toEqual(['とくになし、2冊め', '世界でいちばん早い新年', '町の音楽会']);
    expect(at('2026-12-31', 23, 46)).toEqual(['みんなでつく除夜の鐘', '今年さいごの音楽会', '町ごと跳ぶ']);
    expect(at('2027-01-01', 0)[0]).toBe('初日の出を2回見る');
    expect(at('2027-01-01', 9)[0]).toBe('元日に1枚だけ');
  });
  it('stays after 3 January for whoever pressed 1, with another film every day', () => {
    expect([nanninFor('2027-01-03', ''), nanninFor('2027-01-05', ''), nanninFor('2027-01-05', '4'), nanninFor('2027-01-05', '1')]).toEqual(['all', null, null, 'one']);
    expect(new Set(Array.from({ length: 12 }, (_, i) => at(`2027-01-${String(i + 5).padStart(2, '0')}`, 9)[0])).size).toBe(ALONE.filter((a) => a.film).length);
    expect(at('2027-01-05', 9).slice(1)).toEqual(['町の音楽会', 'とくになし、2冊め']);
    expect(at('2027-02-01', 9)).toHaveLength(2);
    expect(at('2027-02-01', 22)).toHaveLength(1);
    for (const a of ALONE.filter((x) => x.film)) expect(Object.values(FILMS).map((f) => `lives/${f.slug}/movie/ ${f.title}`)).toContain(`${a.href} ${a.title}`);
  });
  it('names the hours the town really keeps', () => {
    for (const ymd of ['2026-12-31', '2027-01-01']) {
      const real = startsOn(ymd).map((s) => Math.round((s.at - Date.parse(`${ymd}T00:00:00+09:00`) / 1000) / 60));
      for (const a of ALONE.filter((x) => x.day === ymd.slice(5) && x.href === 'radio/ongakukai/')) expect(real, a.when).toContain(a.at);
    }
    for (const a of ALONE) if (a.at) expect(a.when).toBe(`${Math.floor(a.at / 60)}:${String(a.at % 60).padStart(2, '0')}`);
  });
});
