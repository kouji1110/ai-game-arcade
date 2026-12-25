import { describe, expect, it } from 'vitest';
import { LANGS, PLACES, dayLimit, inJapan, midnightLon, orderOf, project, statusOf, turnsAt, windowOf, yearFor } from '../src/lib/shinnen';
import land from '../src/data/shinnen-land.json';

const order = orderOf(2027);
const jst = (id: string) => {
  const at = turnsAt(2027, PLACES.find((p) => p.id === id)!.tz);
  const { date, clock } = inJapan(at);
  return `${date} ${clock}`;
};

describe('お正月が来る順', () => {
  it('turns each place by its own clock, summer time included', () => {
    expect(['kiritimati', 'chatham', 'auckland', 'sydney', 'adelaide', 'tokyo', 'delhi', 'london', 'santiago', 'newyork', 'honolulu', 'pagopago'].map(jst)).toEqual([
      '12月31日 19:00', '12月31日 19:15', '12月31日 20:00', '12月31日 22:00', '12月31日 22:30', '1月1日 0:00',
      '1月1日 3:30', '1月1日 9:00', '1月1日 12:00', '1月1日 14:00', '1月1日 19:00', '1月1日 20:00',
    ]);
    expect(order[0]!.places[0]!.id).toBe('kiritimati');
    expect(order.at(-1)!.places.map((p) => p.id)).toContain('pagopago');
    expect(order.length).toBeGreaterThan(24);
    const { from, to } = windowOf(2027);
    expect(order[0]!.at).toBeGreaterThan(from);
    expect(order.at(-1)!.at).toBeLessThanOrEqual(to);
  });

  it('goes on to the next year at 21:00 on 1 January', () => {
    const at = (s: string) => yearFor(Date.parse(`${s}+09:00`));
    expect([at('2026-12-26T12:00:00'), at('2027-01-01T20:59:00'), at('2027-01-01T21:01:00')]).toEqual([2027, 2027, 2028]);
  });

  it('says where the year has come', () => {
    const say = (s: string, picked = false) => statusOf(order, 2027, Date.parse(`${s}+09:00`), Date.parse(`${s}+09:00`), picked);
    expect(say('2026-12-26T01:00:00')).toMatchObject({ lead: '日本は', main: 'あと5日と23時間' });
    expect(say('2026-12-31T22:10:00')).toMatchObject({ lead: 'いまシドニーが', main: '2027年になった', sub: '日本はあと1時間50分' });
    expect(say('2027-01-01T00:00:00')).toMatchObject({ lead: 'いま日本が' });
    expect(say('2027-01-01T20:30:00')).toMatchObject({ lead: '世界じゅうが' });
  });

  it('has a reading for every greeting and short names', () => {
    for (const p of PLACES) {
      expect([...p.name].length, p.name).toBeLessThanOrEqual(12);
      expect(LANGS[p.lang].reading, p.lang).toMatch(/^[ぁ-んァ-ヶー ]+$/);
      expect([...(p.note ?? '')].length).toBeLessThanOrEqual(25);
    }
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
  });

  it('puts midnight at the foot of the disc and the sun at the top', () => {
    const japan = windowOf(2027).japan;
    const tokyo = project(35.7, 139.7, midnightLon(japan));
    expect(tokyo.y).toBeGreaterThan(0.3);
    expect(Math.abs(tokyo.x)).toBeLessThan(0.05);
    // A place that has passed midnight has moved on to the right.
    expect(project(-33.9, 151.2, midnightLon(japan)).x).toBeGreaterThan(0);
    // December: the pole is dark at noon too, and the night reaches farther south at midnight.
    expect(dayLimit(180, -23)).toBeCloseTo(67, 0);
    expect(dayLimit(0, -23)).toBeCloseTo(-67, 0);
    expect(land.length).toBeGreaterThan(50);
  });
});
