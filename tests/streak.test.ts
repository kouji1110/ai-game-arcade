import { describe, expect, it } from 'vitest';
import { anyDays, lastWeek, lifeToRead, runWords } from '../src/lib/streak';

const lives = new Map([['lucia', { name: 'ルシア', ages: [0, 1, 2, 3, 4, 5] }]]);
const today = '2026-12-19';

describe('anyDays', () => {
  it('joins the days of every game', () => {
    expect(anyDays([['2026-12-02', '2026-12-01'], ['2026-12-02', '2026-12-03'], []])).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });
});

describe('lastWeek', () => {
  it('ends today, across the turn of a month', () => {
    const week = lastWeek('2027-01-02', ['2026-12-31', '2027-01-02', '2026-12-20']);
    expect(week.map((d) => d.day)).toEqual([27, 28, 29, 30, 31, 1, 2]);
    expect(week.map((d) => d.week).join('')).toBe('日月火水木金土');
    expect(week.filter((d) => d.done).map((d) => d.day)).toEqual([31, 2]);
    expect(week.filter((d) => d.today).map((d) => d.day)).toEqual([2]);
  });
});

describe('runWords', () => {
  it('says what the next step does', () => {
    expect(runWords(2, 0, today, [])).toEqual({ n: 2, unit: '日続いています', note: '今日1本解くと、つながります' });
    expect(runWords(3, 2, today, []).note).toBe('今日は2本解きました');
  });
  it('counts the month instead of scolding a broken run', () => {
    expect(runWords(0, 0, today, ['2026-11-30', '2026-12-01', '2026-12-05', '2026-12-25'])).toEqual({ n: 2, unit: '日、今月は解きました', note: 'どれか1本解くと、今日に印がつきます' });
  });
});

describe('lifeToRead', () => {
  it('picks up a life where reading stopped, or where years were added', () => {
    expect(lifeToRead({ lucia: { read: 2, seen: 5, at: 9 } }, lives)).toEqual({ slug: 'lucia', age: 3, line: 'ルシアは、3歳から続きがあります' });
    expect(lifeToRead({ lucia: { read: 5, seen: 3, at: 9 } }, lives)?.line).toBe('ルシアの一生が、2年ぶん進みました');
  });
  it('has nothing to say about a life read to its last year, or about somebody unknown', () => {
    expect(lifeToRead({ lucia: { read: 5, seen: 5, at: 9 }, nobody: { read: 1, seen: 2, at: 10 } }, lives)).toBeUndefined();
  });
});
