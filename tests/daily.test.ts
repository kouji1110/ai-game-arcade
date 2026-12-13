import { describe, expect, it } from 'vitest';
import { addDay, currentStreak, dailyKey, dailyStatus, parseDays, shiftYmd, streakLine } from '../src/lib/daily';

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
