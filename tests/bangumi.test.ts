import { describe, expect, it } from 'vitest';
import { CHANNELS, boastOf, comingUp, hoursHtml, icsOf, nowIn, picksHtml, picksOf, showsOf, skiesOf, type Guide } from '../src/lib/bangumi';
import { DAILY_GAMES, shiftYmd } from '../src/lib/daily';

const guide: Guide = {
  base: '/',
  games: Object.fromEntries(DAILY_GAMES.map((d) => [d.slug, { title: `題${d.slug}`, href: `/games/${d.slug}/` }])),
  hourly: { title: '時刻の話', href: '/stories/x/' },
};
const titles = (ymd: string) => showsOf(ymd, guide).map((s) => s.title);

describe('番組表', () => {
  it('has something in every hour of every day, in order, inside the day', () => {
    for (let i = 0; i < 20; i++) {
      const shows = showsOf(shiftYmd('2026-12-23', i), guide);
      expect(new Set(shows.map((s) => Math.floor(s.min / 60))).size).toBe(24);
      expect(shows.map((s) => s.min)).toEqual(shows.map((s) => s.min).toSorted((a, b) => a - b));
      for (const s of shows) {
        expect(s.min).toBeLessThan(1440);
        expect(CHANNELS[s.ch]).toBeTruthy();
        if (s.href) expect(s.href).toMatch(/^\//);
      }
    }
  });

  it('starts and ends the serial things on their days', () => {
    const marked = (ymd: string, words: string) => showsOf(ymd, guide).find((s) => s.title.includes(words))?.mark;
    expect(titles('2026-12-23').some((t) => t.startsWith('つづきの電話'))).toBe(false);
    expect(marked('2026-12-24', 'つづきの電話')).toBe('新');
    expect(marked('2027-01-02', 'つづきの電話')).toBe('終');
    expect(titles('2027-01-03').some((t) => t.startsWith('つづきの電話'))).toBe(false);
    expect(showsOf('2027-01-04', guide).find((s) => s.title.startsWith('つづきの電話'))).toMatchObject({ mark: '新', href: '/radio/kasa/', title: 'つづきの電話「傘を、お返しします」第1回' });
    expect(marked('2027-01-13', 'つづきの電話')).toBe('終');
    expect(marked('2027-01-01', '日報')).toBe('終');
    expect(titles('2027-01-02').some((t) => t.includes('日報'))).toBe(false);
    expect(titles('2026-12-31')).toContain('みんなでつく除夜の鐘');
  });

  it('lists each large one once, and drops those that are over', () => {
    const shows = showsOf('2026-12-31', guide);
    const names = picksOf(shows).map((s) => s.title);
    expect(new Set(names).size).toBe(names.length);
    const late = picksOf(shows, 22 * 60);
    expect(late.find((s) => s.title.startsWith('3年ぶん'))).toBeUndefined();
    expect(late.find((s) => s.title.startsWith('つづきの電話'))?.min).toBe(22 * 60 + 48);
  });

  it('looks over midnight for what comes next', () => {
    const next = comingUp(Date.parse('2026-12-23T23:58:00+09:00'), guide, 3);
    expect(next).toHaveLength(3);
    expect(next.every((n) => n.ymd === '2026-12-24')).toBe(true);
    expect(nowIn(Date.parse('2026-12-23T23:50:00+09:00'))).toEqual({ ymd: '2026-12-23', min: 1430 });
  });

  it('writes a calendar event at the Japan time', () => {
    const bell = showsOf('2026-12-31', guide).find((s) => s.title === 'みんなでつく除夜の鐘')!;
    const ics = icsOf('2026-12-31', bell, 'https://ai.degucha.com', 0);
    expect(ics).toContain('DTSTART:20261231T144500Z');
    expect(ics).toContain('URL:https://ai.degucha.com/kane/');
  });

  it('prints from the present hour, marks what is on, and escapes', () => {
    const shows = showsOf('2026-12-24', guide);
    const html = hoursHtml(shows, 12 * 60 + 25);
    expect(html.match(/class="bg-hour/g)).toHaveLength(12);
    expect(html).toContain('is-on');
    // Every hour's telephone is told in full only once.
    expect(html.split('第1回')).toHaveLength(2);
    expect(picksHtml(picksOf(shows, 600), 600)).toContain('いま');
    expect(hoursHtml(shows, 12 * 60, true).match(/class="bg-hour/g)).toHaveLength(24);
    // A phone gets three hours at first, and never more than the day has.
    expect(hoursHtml(shows, 12 * 60, false, 3).match(/class="bg-hour/g)).toHaveLength(3);
    expect(hoursHtml(shows, 23 * 60, false, 3).match(/class="bg-hour/g)).toHaveLength(1);
    expect(picksHtml([{ min: 0, len: 5, ch: 'play', title: '<b>' }])).not.toContain('<b></');
    expect(skiesOf('2026-12-24')).toHaveLength(4);
    expect(boastOf('2026-12-24')).toBeTruthy();
  });
});
