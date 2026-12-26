import { describe, expect, it } from 'vitest';
import { CAST, recordedLength } from '../src/lib/radio/cast';
import { HOUR_QUESTIONS, NEIGHBOURS, QUESTIONS, bare, hourQuestion, windowOf, type HourQuestion } from '../src/lib/radio/neighbours';
import { everyLine, jst } from '../src/lib/radio/schedule';
import { SERIALS } from '../src/lib/radio/serials';

describe('声の人たち', () => {
  it('has one window for every voice that needs a credit', () => {
    const credits = NEIGHBOURS.map((n) => CAST[n.id].credit);
    expect(new Set(credits).size).toBe(NEIGHBOURS.length);
    expect(new Set(credits)).toEqual(new Set(Object.values(CAST).map((a) => a.credit)));
    for (const voice of Object.keys(CAST)) expect(windowOf(voice), voice).toBeDefined();
  });

  it('answers only with what was really said on the air, by the same voice, and recorded', () => {
    const said = new Set(everyLine().map((l) => `${l.voice}|${l.text}`));
    const hidden = SERIALS.flatMap((s) => s.episodes.flatMap((_, i) => s.script(i + 1)));
    for (const n of NEIGHBOURS) {
      for (const id of [...QUESTIONS.map((q) => q.id), ...(Object.keys(HOUR_QUESTIONS) as HourQuestion[])]) {
        const line = n.says[id];
        expect(said.has(`${n.id}|${line}`), `${n.id}: ${line}`).toBe(true);
        expect(recordedLength(n.id, line), `${n.id}: ${line}`).toBeGreaterThan(0);
        expect(hidden, line).not.toContain(`${n.id}: ${line}`);
      }
      expect([...n.short].length, n.short).toBeLessThanOrEqual(5);
    }
  });

  it('has another fifth question at night and in the first week of the year', () => {
    const at = (time: string) => hourQuestion(jst(Date.parse(`${time}:00+09:00`) / 1000));
    expect(at('2026-12-26T20:00')).toBe('iikoto');
    expect(at('2026-12-26T21:00')).toBe('yoru');
    expect(at('2027-01-01T04:00')).toBe('yoru');
    expect(at('2027-01-07T05:00')).toBe('tama');
    expect(at('2027-01-08T12:00')).toBe('iikoto');
  });

  it('takes the brackets off a whole letter only', () => {
    expect(bare('「16時、『あきらめる』」')).toBe('16時、『あきらめる』');
    expect(bare('「あと1本見たら入る」と言いました！')).toBe('「あと1本見たら入る」と言いました！');
  });
});
