import { describe, expect, it } from 'vitest';
import { DAY, allMilestones, parseWall, UNITS } from '../src/lib/kiriban';
import { drums, meterAt, meterGoal, parkAt, seasonAt, seasonsBetween, signAt, STOP } from '../src/lib/kiriban-meter';

const start = parseWall('1988-05-31', '06:30')!;

describe('キリのいい日さがし: the meter and the road', () => {
  it('reads exactly the round number when that moment has come, and less just before', () => {
    const seen = new Set<string>();
    for (const m of allMilestones(start, { years: 100 })) {
      const goal = meterGoal(m);
      expect(Math.abs(meterAt(m.unit, start, m.at) - goal), `${m.unit} ${m.n}`).toBeLessThanOrEqual(m.unit === 'km' ? 30 : 0);
      expect(meterAt(m.unit, start, m.at - DAY)).toBeLessThan(goal);
      seen.add(m.unit);
    }
    expect(seen.size).toBe(UNITS.length);
    expect(meterAt('day', start, start - DAY)).toBe(0);
  });
  it('turns like a real one: an upper drum only moves while the lower ones go from 9 to 0', () => {
    expect(drums(9988, 5)).toEqual([0, 9, 9, 8, 8]);
    expect(drums(10_000, 5)).toEqual([1, 0, 0, 0, 0]);
    expect(drums(9999.5, 5)).toEqual([0.5, 9.5, 9.5, 9.5, 9.5]);
    expect(drums(19.25, 3)).toEqual([0, 1.25, 9.25]);
    expect(drums(12.5, 3)).toEqual([0, 1, 2.5]);
  });
  it('stops the same way before every sign', () => {
    for (const i of [-1, 0, 7]) expect(signAt(i) - parkAt(i)).toBe(STOP);
  });
  it('passes at most two rounds of the seasons, however many years a drive takes', () => {
    const at = (s: string) => parseWall(s)!;
    expect(seasonsBetween(at('2026-12-25'), at('2027-01-06'))).toBeCloseTo(12 / 365, 2);
    expect(seasonsBetween(at('2026-12-25'), at('2066-12-20'))).toBeLessThan(2);
    expect(seasonAt(0.98).snow).toBe(1);
    expect(seasonAt(0.56).snow).toBe(0);
    expect(seasonAt(-0.44)).toEqual(seasonAt(0.56));
  });
});
