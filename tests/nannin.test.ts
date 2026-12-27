import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MOST } from '../src/lib/banzuke';
import { BY_NUMBER, PARTY, isNannin } from '../src/lib/nannin';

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

it('stands on the home page from 28 December to 4 January, every year', () => {
  expect(['2026-12-27', '2026-12-28', '2027-01-01', '2027-01-04', '2027-01-05', '2027-12-31'].map(isNannin)).toEqual([false, true, true, true, false, true]);
});
