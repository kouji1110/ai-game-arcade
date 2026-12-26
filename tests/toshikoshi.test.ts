import { describe, expect, it } from 'vitest';
import { hasTurned } from '../src/lib/day-turn';
import { STAYS, hopOf, standing } from '../public/play/rakugaki-aruku/nenga-waiting.js';
import { AFTER, AIR, TOWN, TURN, height, isEve, judge, parseKept, peopleOut, skyWords, verdict } from '../src/lib/toshikoshi';

describe('年が変わる瞬間に跳ぶ', () => {
  it('counts only a jump that is in the air when the clock turns', () => {
    expect(judge(TURN - 400)).toEqual({ over: TURN, before: 0.4, after: 0.5 });
    expect(judge(TURN - AIR - 1).over).toBeNull();
    expect(judge(TURN).over).toBeNull();
    expect(verdict(judge(TURN - 400))).toContain('2027年になった瞬間');
    expect(verdict(judge(TURN - 60_000 - 100))).toBe('23:59になった瞬間、あなたは地球にいませんでした。');
  });
  it('has people on the road for the last ten minutes, in the air as the year turns, but for the cat', () => {
    expect([TURN - 601_000, TURN - 599_000, TURN + AFTER - 1, TURN + AFTER].map(peopleOut)).toEqual([false, true, true, false]);
    for (let i = -40; i < 40; i++) {
      expect(standing(i)).not.toBe(standing(i + 1));
      expect(hopOf(i, -1)).toBe(0);
      expect(hopOf(i, 3)).toBe(0);
      if (standing(i) === STAYS) expect(hopOf(i, 0.45)).toBe(0);
      else expect(hopOf(i, 0.45)).toBeGreaterThan(0.2);
    }
  });
  it('says by how much it was too early or too late', () => {
    expect(verdict(judge(TURN - 2900))).toBe('着地してから、2秒後に0秒が来ました。早すぎです。');
    expect(verdict(judge(TURN - 60_000 + 700))).toBe('0秒は、0.7秒前にすぎました。おそすぎです。');
  });
  it('has the whole town in the air as the year turns, and back on the ground after it', () => {
    expect(height(TURN, TOWN.from, TOWN.long)).toBeGreaterThan(0.85);
    expect(height(TURN + 1000, TOWN.from, TOWN.long)).toBe(0);
  });
  it('is there on the last day of 2026 only, until the new year has been said', () => {
    expect(isEve(Date.parse('2026-12-31T00:01+09:00'))).toBe(true);
    expect(isEve(TURN + AFTER - 1)).toBe(true);
    expect(isEve(TURN + AFTER)).toBe(false);
    expect(isEve(Date.parse('2026-12-30T23:59+09:00'))).toBe(false);
    expect(isEve(Date.parse('2027-12-31T12:00+09:00'))).toBe(false);
  });
  it('shows a clock, then the last ten seconds, then the year', () => {
    expect(skyWords(Date.parse('2026-12-31T09:05:07+09:00'))).toEqual({ small: '大みそかのいま', big: '9:05:07' });
    expect(skyWords(TURN - 90_000)).toEqual({ small: '2026年はあと2分', big: '23:58:30' });
    expect(skyWords(TURN - 3000).big).toBe('3');
    expect(skyWords(TURN).big).toBe('2027年');
  });
  it('believes only a jump over this very year', () => {
    const jump = judge(TURN - 300);
    expect(parseKept(JSON.stringify(jump))).toEqual(jump);
    for (const bad of [null, '{', '{"over":1}', JSON.stringify({ ...jump, before: 99 })]) expect(parseKept(bad)).toBeNull();
  });
});
describe('a page left open over midnight', () => {
  it('is another day at midnight in Japan, not in the time zone of the device', () => {
    const t = Date.parse('2026-12-27T00:00:00+09:00');
    expect(hasTurned(t - 1000, t)).toBe(true);
    expect(hasTurned(t, t + 23 * 3600_000)).toBe(false);
  });
});
