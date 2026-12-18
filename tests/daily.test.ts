import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { DAILY_GAMES, addDay, currentStreak, dailyKey, dailyPickIndex, dailyStatus, homeDailyOthers, parseDays, shiftYmd, streakLine } from '../src/lib/daily';

describe('daily', () => {
  it('builds the key', () => {
    expect(dailyKey('oshiire')).toBe('arcade:daily:oshiire');
  });

  it('parses only valid dates, sorted and unique', () => {
    expect(parseDays(null)).toEqual([]);
    expect(parseDays('nope')).toEqual([]);
    expect(parseDays('{"a":1}')).toEqual([]);
    expect(parseDays('["2026-12-13","x",3,"2026-12-12","2026-12-13"]')).toEqual(['2026-12-12', '2026-12-13']);
  });

  it('adds a day once and keeps at most 400', () => {
    expect(addDay(['2026-12-12'], '2026-12-12')).toEqual(['2026-12-12']);
    expect(addDay([], 'bad')).toEqual([]);
    let days: string[] = [];
    for (let i = 0; i < 410; i++) days = addDay(days, shiftYmd('2025-01-01', i));
    expect(days).toHaveLength(400);
    expect(days[0]).toBe(shiftYmd('2025-01-01', 10));
  });

  it('shifts across months and years', () => {
    expect(shiftYmd('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftYmd('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('counts the streak, letting one missed day pass', () => {
    const days = ['2026-12-05', '2026-12-09', '2026-12-11', '2026-12-12'];
    expect(currentStreak(days, '2026-12-12')).toBe(3); // 09, (10 skipped), 11, 12
    expect(currentStreak(days, '2026-12-13')).toBe(3);
    expect(currentStreak(days, '2026-12-14')).toBe(3); // one day off: still there
    expect(currentStreak(days, '2026-12-15')).toBe(0); // two days off: over
    expect(currentStreak(['2026-12-05', '2026-12-08'], '2026-12-08')).toBe(1);
    expect(currentStreak([], '2026-12-14')).toBe(0);
  });

  it('words the streak the same way everywhere', () => {
    expect(streakLine(1)).toBe('今日が1日目。あしたも来ると2日続きます');
    expect(streakLine(4)).toBe('4日続けています');
  });

  it('describes the status', () => {
    expect(dailyStatus([], '2026-12-13')).toBe('');
    expect(dailyStatus(['2026-12-13'], '2026-12-13')).toBe('今日は済み');
    expect(dailyStatus(['2026-12-12', '2026-12-13'], '2026-12-13')).toBe('今日は済み・2日続けています');
    expect(dailyStatus(['2026-12-12'], '2026-12-13')).toBe('今日やると2日続きます');
    expect(dailyStatus(['2026-12-01'], '2026-12-13')).toBe('今日はまだ');
    expect(dailyStatus(['2026-12-10', '2026-12-11'], '2026-12-13')).toBe('2日続けています。今日やればつながります');
  });
});

describe('DAILY_GAMES', () => {
  it('lists each game once, with a short note', () => {
    const slugs = DAILY_GAMES.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const g of DAILY_GAMES) {
      expect(g.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(g.note.length).toBeGreaterThan(0);
      expect(g.note.length).toBeLessThanOrEqual(24);
    }
  });

  it('names only games that exist', () => {
    const folders = new Set(readdirSync('public/play'));
    for (const g of DAILY_GAMES) expect(folders.has(g.slug), g.slug).toBe(true);
  });
});

describe('dailyPickIndex', () => {
  it('moves one step a day and visits every puzzle within n days', () => {
    const n = 7;
    const seen = new Set<number>();
    let prev = dailyPickIndex('2026-12-16', n);
    seen.add(prev);
    for (let i = 1; i < n; i++) {
      const cur = dailyPickIndex(shiftYmd('2026-12-16', i), n);
      expect(cur).toBe((prev + 1) % n);
      seen.add(cur);
      prev = cur;
    }
    expect(seen.size).toBe(n);
  });

  it('falls back to 0 for no games or a bad date', () => {
    expect(dailyPickIndex('2026-12-16', 0)).toBe(0);
    expect(dailyPickIndex('nope', 5)).toBe(0);
  });
});

describe('homeDailyOthers', () => {
  it('lists the pillars that are not today, then tomorrow', () => {
    expect(homeDailyOthers([0, 8], 3, 9)).toEqual([0, 8]);
    expect(homeDailyOthers([0, 8], 0, 9)).toEqual([8, 1]);
    expect(homeDailyOthers([0, 8], 8, 9)).toEqual([0, 1]);
  });

  it('never exceeds the games there are', () => {
    expect(homeDailyOthers([0], 0, 1)).toEqual([]);
    expect(homeDailyOthers([5], 0, 2)).toEqual([1]);
  });

  it('keeps two pillars in the list', () => {
    expect(DAILY_GAMES.filter((g) => g.pillar).length).toBe(2);
  });
});
