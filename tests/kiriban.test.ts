import { describe, expect, it } from 'vitest';
import {
  DAY,
  HOUR,
  addMonths,
  ageOn,
  allMilestones,
  daysUntil,
  formatWall,
  fullMoonsBetween,
  icsEvent,
  isKind,
  isRepdigit,
  isRun,
  jpNum,
  nthFullMoon,
  pairDays,
  parseWall,
  recentPast,
  shapeOf,
  untilText,
  upcoming,
  wallNow,
} from '../src/lib/kiriban';

const W = (y: number, m: number, d: number, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h, mi);

describe('numbers', () => {
  it('knows repdigits and runs', () => {
    expect(isRepdigit(1111, 4)).toBe(true);
    expect(isRepdigit(111, 4)).toBe(false);
    expect(isRepdigit(1121)).toBe(false);
    expect(isRepdigit(9999)).toBe(false);
    expect(isRun(12345)).toBe(true);
    expect(isRun(1234567890)).toBe(true);
    expect(isRun(2345)).toBe(false);
  });
  it('reads with 万 and 億', () => {
    expect(jpNum(10000)).toBe('1万');
    expect(jpNum(150_000_000)).toBe('1億5000万');
    expect(jpNum(1_000_000_000)).toBe('10億');
    expect(jpNum(12345)).toBe('12,345');
    expect(jpNum(800)).toBe('800');
  });
  it('picks round numbers per unit', () => {
    expect(shapeOf('day', 10000)).toBe('round');
    expect(shapeOf('day', 300)).toBe('round');
    expect(shapeOf('day', 1500)).toBeNull();
    expect(shapeOf('day', 22222)).toBe('repdigit');
    expect(shapeOf('second', 1234567890)).toBe('run');
    expect(shapeOf('moon', 0)).toBeNull();
  });
});

describe('dates', () => {
  it('adds months and clamps the day', () => {
    expect(addMonths(W(2001, 1, 31), 1)).toBe(W(2001, 2, 28));
    expect(addMonths(W(2000, 1, 15, 9), 100)).toBe(W(2008, 5, 15, 9));
  });
  it('parses input and rejects bad dates', () => {
    expect(parseWall('2000-02-29', '07:30')).toBe(W(2000, 2, 29, 7, 30));
    expect(parseWall('2001-02-29')).toBeNull();
    expect(parseWall('1800-01-01')).toBeNull();
    expect(parseWall('2000-01-01', '25:00')).toBeNull();
    expect(parseWall('2000-01-01', 'x')).toBeNull();
    expect(parseWall('nope')).toBeNull();
  });
  it('formats and counts days', () => {
    expect(formatWall(W(2027, 3, 4))).toBe('2027年3月4日（木）');
    expect(formatWall(W(2027, 3, 4, 5, 7), true)).toBe('2027年3月4日（木） 05:07');
    const now = W(2026, 12, 21, 12);
    expect(daysUntil(W(2026, 12, 22), now)).toBe(1);
    expect(untilText(W(2026, 12, 21, 23), now)).toBe('今日');
    expect(untilText(W(2026, 12, 22), now)).toBe('あした');
    expect(untilText(W(2026, 12, 11), now)).toBe('10日前');
    expect(untilText(W(2027, 3, 1), now)).toBe('あと70日');
    expect(untilText(W(2031, 1, 1), now)).toBe('あと約4年');
  });
  it('turns the browser clock into wall time', () => {
    const d = new Date(Date.UTC(2026, 0, 1));
    expect(wallNow(d)).toBe(d.getTime() - d.getTimezoneOffset() * 60_000);
  });
});

describe('full moons', () => {
  it('lands near a known full moon (2026-12-24 in Japan)', () => {
    const start = W(2026, 12, 1);
    const first = nthFullMoon(start, 1);
    expect(Math.abs(first - W(2026, 12, 24, 10)) / DAY).toBeLessThan(1);
    expect(fullMoonsBetween(start, first)).toBe(1);
    expect(fullMoonsBetween(start, start - 1)).toBe(0);
  });
});

describe('milestones', () => {
  const birth = W(2000, 1, 1);
  const list = allMilestones(birth);
  it('has the famous ones', () => {
    const day10k = list.find((m) => m.unit === 'day' && m.n === 10000)!;
    expect(day10k.at).toBe(W(2027, 5, 19));
    expect(day10k.label).toBe('1万日たつ日');
    const sec1b = list.find((m) => m.unit === 'second' && m.n === 1_000_000_000)!;
    expect(sec1b.timed).toBe(true);
    expect(formatWall(sec1b.at, true)).toBe('2031年9月9日（火） 01:46');
    expect(list.some((m) => m.unit === 'km' && m.label.includes('100億km'))).toBe(true);
    expect(list.find((m) => m.unit === 'moon')!.note).toMatch(/目安/);
  });
  it('is sorted and stays inside the horizon', () => {
    for (let i = 1; i < list.length; i++) expect(list[i].at).toBeGreaterThanOrEqual(list[i - 1].at);
    expect(list.at(-1)!.at).toBeLessThanOrEqual(birth + 120 * 365.2425 * DAY);
  });
  it('splits into coming and just passed', () => {
    const now = W(2027, 5, 19, 15);
    const next = upcoming(list, now, 5);
    expect(next).toHaveLength(5);
    expect(next[0].unit).toBe('day'); // the day itself still counts today
    expect(next.every((m) => !m.timed || m.at >= now)).toBe(true);
    const past = recentPast(list, now, 400);
    expect(past.length).toBeGreaterThan(0);
    expect(past[0].at).toBeGreaterThanOrEqual(past.at(-1)!.at);
    expect(past.some((m) => m.unit === 'day' && m.n === 10000)).toBe(false);
  });
});

describe('two birthdays', () => {
  it('finds the half day, age sums and day sums', () => {
    const a = W(1960, 4, 10);
    const b = W(1990, 4, 10);
    const days = pairDays(a, b);
    const half = days.find((d) => d.key === 'half')!;
    expect(half.at).toBe(W(2020, 4, 9)); // b has lived as long as the gap between them
    expect(days.find((d) => d.key === 'sum-100')!.at).toBe(W(2025, 4, 10));
    expect(days.some((d) => d.key === 'sum-77')).toBe(false); // same birthday: the sum grows by 2 and skips odd numbers
    const d20k = days.find((d) => d.key === 'days-20000')!;
    expect((d20k.at - a + (d20k.at - b)) / DAY).toBeGreaterThanOrEqual(20000);
    for (let i = 1; i < days.length; i++) expect(days[i].at).toBeGreaterThanOrEqual(days[i - 1].at);
  });
  it('has no half day for the same birthday', () => {
    const a = W(1990, 1, 1);
    expect(pairDays(a, a).some((d) => d.key === 'half')).toBe(false);
  });
  it('counts ages with leap days', () => {
    const leap = W(2000, 2, 29);
    expect(ageOn(leap, W(2001, 2, 28))).toBe(0);
    expect(ageOn(leap, W(2001, 3, 1))).toBe(1);
    expect(ageOn(leap, W(1999, 1, 1))).toBe(0);
    expect(pairDays(leap, W(1970, 6, 1)).some((d) => d.key === 'sum-50')).toBe(true);
  });
});

describe('calendar file and kinds', () => {
  it('writes an all-day event', () => {
    const s = icsEvent(W(2027, 5, 19), '1万日たつ日; ほんと', Date.UTC(2026, 11, 21, 3, 0, 0), 'x1');
    expect(s).toContain('DTSTART;VALUE=DATE:20270519');
    expect(s).toContain('DTEND;VALUE=DATE:20270520');
    expect(s).toContain('SUMMARY:1万日たつ日\\; ほんと');
    expect(s).toContain('DTSTAMP:20261221T030000Z');
  });
  it('checks kinds', () => {
    expect(isKind('birth')).toBe(true);
    expect(isKind('toString')).toBe(false);
    expect(isKind(3)).toBe(false);
  });
  it('uses HOUR', () => {
    expect(HOUR).toBe(3_600_000);
  });
});
