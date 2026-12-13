import { describe, expect, it } from 'vitest';
import { BANDS, bandAt, bandRange, markHour, nextUnread, parseHours } from '../src/lib/hourly';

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
    expect(nextUnread(8, ['asa'])).toEqual({ band: BANDS[3], inHours: 3 });
    expect(nextUnread(8, ['asa', 'hiru'])?.band.id).toBe('yuugata');
    expect(nextUnread(22, ['yoru'])).toEqual({ band: BANDS[0], inHours: 2 });
    expect(nextUnread(5, BANDS.filter((b) => b.id !== 'souchou').map((b) => b.id))).toEqual({ band: BANDS[1], inHours: 23 });
    expect(nextUnread(5, BANDS.map((b) => b.id))).toBeUndefined();
  });
});
