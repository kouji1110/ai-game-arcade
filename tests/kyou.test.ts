import { describe, expect, it } from 'vitest';
import type { Guide } from '../src/lib/bangumi';
import { DAILY_GAMES } from '../src/lib/daily';
import { clockOf, comingNext, goingOn, nextAt, skyOf, waitOf } from '../src/lib/kyou';
import { sceneOf } from '../src/lib/kyou-scenes';
import { kyouList } from '../src/lib/kyou-list';
import { skyAt } from '../src/lib/radio/schedule';

const guide: Guide = {
  base: '/',
  games: Object.fromEntries(DAILY_GAMES.map((d) => [d.slug, { title: d.slug, href: `/games/${d.slug}/` }])),
  hourly: { title: '時刻の話', href: '/stories/x/' },
};
const sec = (s: string) => Date.parse(`${s}+09:00`) / 1000;
const listAt = (s: string) => kyouList(sec(s) * 1000, guide);

describe('トップの「きょう」', () => {
  it('has four things ahead at any hour of any day, each from another page and in order', () => {
    for (const day of ['2026-12-27', '2026-12-31', '2027-01-01', '2027-01-20', '2027-06-10']) {
      const list = listAt(`${day}T00:00`);
      for (let h = 0; h < 24; h += 0.5) {
        const now = list.from + h * 3600;
        const next = comingNext(list.coming, now);
        expect(next.length, `${day} ${h}`).toBe(4);
        expect(new Set(next.map((c) => c.href)).size).toBe(4);
        for (const [i, c] of next.entries()) expect(c.at).toBeGreaterThan(i ? next[i - 1]!.at - 1 : now);
      }
    }
  });

  it('does not lose what happens only once behind what comes every hour', () => {
    const list = listAt('2026-12-31T20:30');
    const titles = comingNext(list.coming, sec('2026-12-31T20:30')).map((c) => c.title);
    expect(titles).toContain('みんなでつく除夜の鐘');
    expect(titles).toContain('町ごと跳ぶ');
  });

  it('knows the next round of what comes every hour, and where its day ends', () => {
    const c = { at: sec('2026-12-27T00:18'), len: 2, title: '', note: '', href: '', every: true };
    expect(nextAt(c, sec('2026-12-27T09:18'))).toBe(sec('2026-12-27T10:18'));
    expect(nextAt(c, sec('2026-12-27T23:20'))).toBeUndefined();
  });

  it('says what is going on, and the town has the sky of the radio', () => {
    const list = listAt('2026-12-27T10:00');
    expect(goingOn(list.coming, sec('2026-12-27T12:12'))?.title).toBe('町の音楽会');
    expect(goingOn(list.coming, sec('2026-12-27T15:00'))).toBeUndefined();
    expect(skyOf(list, sec('2026-12-28T16:00'))).toBe(skyAt(sec('2026-12-28T16:00')));
  });

  it('tells the hour and the wait, and stays small', () => {
    expect(clockOf(sec('2026-12-27T09:05'))).toBe('9:05');
    expect(waitOf(100, 40)).toBe('あと1分');
    expect(waitOf(sec('2026-12-27T14:00'), sec('2026-12-27T12:00'))).toBe('あと2時間');
    expect(waitOf(sec('2026-12-28T09:00'), sec('2026-12-27T21:00'))).toBe('あす');
    expect(waitOf(sec('2026-12-28T00:10'), sec('2026-12-27T23:50'))).toBe('あと20分');
    expect(JSON.stringify(listAt('2026-12-29T00:00')).length).toBeLessThan(16_000);
  });
});

it('has a picture for everything that can come next around New Year', () => {
  const { coming } = listAt('2026-12-29T00:00');
  expect([...new Set(coming.map((c) => c.title))].filter((title) => !sceneOf(title))).toEqual([]);
});
