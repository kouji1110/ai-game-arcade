import { describe, expect, it } from 'vitest';
import { BANDS, bandAt, bandRange, markHour, nextUnread, parseHours, waitLabel } from '../src/lib/hourly';

describe('hourly story bands', () => {
  it('covers every hour exactly once', () => {
    for (let h = 0; h < 24; h++) {
      expect(BANDS.filter((b) => h >= b.from && h < b.to)).toHaveLength(1);
      expect(bandAt(h).from).toBeLessThanOrEqual(h);
    }
    expect(bandAt(24).id).toBe('shinya');
    expect(bandAt(-1).id).toBe('yoru');
    expect(bandRange(BANDS[1])).toBe('4時〜7時');
  });

  it('parses saved progress and drops junk', () => {
    expect(parseHours(null)).toEqual({});
    expect(parseHours('nope')).toEqual({});
    expect(parseHours('[1]')).toEqual({});
    expect(parseHours('{"a":["asa","asa","x",3],"b":"asa","c":[]}')).toEqual({ a: ['asa'] });
  });

  it('marks a band once', () => {
    const one = markHour({}, 's', 'asa');
    expect(one).toEqual({ s: ['asa'] });
    expect(markHour(one, 's', 'asa')).toBe(one);
    expect(markHour(one, 's', 'yoru')).toEqual({ s: ['asa', 'yoru'] });
  });

  it('finds the next band not read yet', () => {
    expect(nextUnread(8, ['asa'])).toEqual({ band: BANDS[3], inMinutes: 180 });
    expect(nextUnread(8, ['asa', 'hiru'])?.band.id).toBe('yuugata');
    expect(nextUnread(22, ['yoru'])).toEqual({ band: BANDS[0], inMinutes: 120 });
    expect(nextUnread(2.5, ['shinya'])).toEqual({ band: BANDS[1], inMinutes: 90 });
    expect(nextUnread(5, BANDS.filter((b) => b.id !== 'souchou').map((b) => b.id))).toEqual({ band: BANDS[1], inMinutes: 1380 });
    expect(nextUnread(5, BANDS.map((b) => b.id))).toBeUndefined();
  });

  it('says how long to wait in plain words', () => {
    expect(waitLabel(3)).toBe('あと10分くらい');
    expect(waitLabel(41)).toBe('あと50分くらい');
    expect(waitLabel(90)).toBe('あと1時間30分くらい');
    expect(waitLabel(180)).toBe('あと3時間くらい');
  });
});
