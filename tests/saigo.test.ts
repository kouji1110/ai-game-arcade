import { describe, expect, it } from 'vitest';
import { SECONDS, lastOf, numberAt, toMidnight, waitWords, wordsAtZero } from '../src/lib/saigo';

const jst = (s: string) => Date.parse(`${s}+09:00`);

describe('さいごの1分', () => {
  it('goes from 60 to 0 and says each number in a second', () => {
    expect(SECONDS.map((s) => s.n)).toEqual(Array.from({ length: 61 }, (_, i) => 60 - i));
    for (const s of SECONDS.slice(0, -1)) {
      expect([...s.say].length, `${s.n}: ${s.say}`).toBeLessThanOrEqual(15);
      expect(s.at, String(s.n)).toMatch(/^[a-z]/);
      expect(s.art, String(s.n)).not.toMatch(/undefined|NaN|id="/);
    }
  });

  it('draws what can be counted as many times as it says', () => {
    const many = (n: number, what: RegExp) => SECONDS.find((s) => s.n === n)!.art.match(what)?.length;
    expect(many(57, /<circle/g)).toBe(57);
    expect(many(56, /height="36"/g)).toBe(56);
    expect(many(54, /h8/g)).toBe(54);
    expect(many(38, /height="34"/g)).toBe(38);
    expect(many(33, /#4b2a6b"\/>/g)).toBe(33);
    expect(many(29, /r="6"/g)).toBe(29);
    expect(many(21, /height="14.6"/g)).toBe(21);
    expect(many(18, /r="21"/g)).toBe(18);
  });

  it('keeps the time of Japan', () => {
    expect(numberAt(toMidnight(jst('2026-12-31T23:59:00')))).toBe(60);
    expect(numberAt(toMidnight(jst('2026-12-31T23:59:59.500')))).toBe(1);
    expect(toMidnight(jst('2027-01-01T00:00:00'))).toBe(86_400_000);
    expect(lastOf(jst('2026-12-31T23:59:30'))).toBe('2026年');
    expect(lastOf(jst('2027-01-31T23:59:30'))).toBe('1月');
    expect(lastOf(jst('2027-02-10T12:00:00'))).toBe('きょう');
    expect(waitWords(jst('2026-12-28T12:59:00'))).toBe('あと3日と11時間');
    expect(waitWords(jst('2026-12-31T23:50:00'))).toBe('あと9分');
    expect(waitWords(jst('2027-02-10T22:59:00'))).toBe('あと1時間');
    expect(waitWords(jst('2027-02-10T23:59:20'))).toBe('いまです');
  });

  it('wishes a happy new year at the real one only', () => {
    expect(wordsAtZero(jst('2027-01-01T00:00:00.500'), true).big).toContain('おめでとう');
    expect(wordsAtZero(jst('2026-12-29T00:00:00.500'), true).big).not.toContain('おめでとう');
    expect(wordsAtZero(jst('2026-12-28T13:00:00'), false).big).not.toContain('おめでとう');
  });
});
