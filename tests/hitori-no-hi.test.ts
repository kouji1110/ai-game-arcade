import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { byHour, clockFace, companyOf, lengthWords, lifeOfDay, pictured } from '../src/lib/hitori-no-hi';
import { dayOf, namesOf } from '../src/lib/machi-1440';

const read = (file: string) => readFileSync(`public/art/machi-1440/${file}`, 'utf8');
const day = dayOf(read('day.js'));
const names = [...namesOf(read('who.js')).keys()];

describe('one whole day of one person in 1440分の町', () => {
  it('has every appearance of everybody, first to last, with the time away between', () => {
    let all = 0;
    for (const k of names) {
      const own = lifeOfDay(day, k);
      all += own.length;
      expect(own.every((a, i) => day[a.m]!.who.includes(k) && (i ? a.since === a.m - own[i - 1]!.m && a.since > 0 : a.since === 0))).toBe(true);
      expect(byHour(own).flat()).toEqual(own);
    }
    expect(all).toBe(day.reduce((n, d) => n + d.who.length, 0));
  });

  it('pictures a few windows, spread over the day', () => {
    for (const k of names) {
      const own = lifeOfDay(day, k), set = pictured(own);
      expect(set.size).toBe(Math.min(8, Math.ceil(own.length / 6)));
      for (const m of set) expect(day[m]!.who).toContain(k);
    }
  });

  it('says times and lengths plainly, and lists company', () => {
    expect([clockFace(7), clockFace(1439)]).toEqual(['0:07', '23:59']);
    expect([lengthWords(45), lengthWords(120), lengthWords(205)]).toEqual(['45分', '2時間', '3時間25分']);
    const at = (m: number, w: string[]) => ({ m, text: '', with: w, since: 0 });
    expect(companyOf([at(1, ['a']), at(2, ['b']), at(3, ['b'])])).toEqual(['b', 'a']);
  });
});
