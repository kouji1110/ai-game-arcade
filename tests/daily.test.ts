import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { DAILY_FACES, DAILY_GAMES, FACES_FROM, addDay, currentStreak, dailyKey, dailyPart, dailyPick, dailyStatus, parseDays, shiftYmd, streakLine } from '../src/lib/daily';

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

describe('dailyPick', () => {
  it('goes round the three faces from their first day, across the year', () => {
    const days = Array.from({ length: 12 }, (_, i) => shiftYmd(FACES_FROM, i));
    expect(days.map(dailyPick)).toEqual(Array.from({ length: 4 }, () => [...DAILY_FACES]).flat());
  });

  it('names only daily games, whatever the day', () => {
    for (const day of ['2026-12-25', '2027-02-28', '2028-02-29', 'nope']) expect(DAILY_GAMES.some((g) => g.slug === dailyPick(day)), day).toBe(true);
  });
});

describe('dailyPart', () => {
  it('speaks only of a day that was begun and not finished', () => {
    const raw = (date: string, n: number) => JSON.stringify({ date, done: Array.from({ length: n }, () => ({ t: 1, h: 0 })) });
    expect(dailyPart('hinata-neko', raw('2026-12-29', 1), '2026-12-29')).toEqual({ done: 1, of: 3, left: 'あと2問です', go: '2問目から続ける' });
    expect(dailyPart('kousui-kakuritsu', raw('2026-12-29', 2), '2026-12-29')).toEqual({ done: 2, of: 7, left: 'あと5日ぶんです', go: '3日目から続ける' });
    expect(dailyPart('hinata-neko', raw('2026-12-29', 3), '2026-12-29')).toBeUndefined();
    expect(dailyPart('hinata-neko', raw('2026-12-28', 1), '2026-12-29')).toBeUndefined();
    expect(dailyPart('hinata-neko', '{', '2026-12-29')).toBeUndefined();
    expect(dailyPart('otsuri', raw('2026-12-29', 1), '2026-12-29')).toBeUndefined();
  });
});
