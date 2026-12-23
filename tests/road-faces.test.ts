import { describe, expect, it } from 'vitest';
import { FACES, chipOf, faceOf } from '../src/lib/road-faces';

describe('the road at the top of the home page', () => {
  it('has one face for every day from 24 December to 7 January, and none outside', () => {
    for (let t = Date.parse('2026-12-24'); t <= Date.parse('2027-01-07'); t += 86_400_000) {
      const day = new Date(t).toISOString().slice(0, 10);
      expect(FACES.filter((f) => day >= f.from && day <= f.to), day).toHaveLength(1);
    }
    expect(faceOf('2026-12-23')).toBeUndefined();
    expect(faceOf('2027-01-08')).toBeUndefined();
  });
  it('counts the days to New Year', () => {
    expect(chipOf(faceOf('2026-12-26')!, '2026-12-26')).toBe('元日まで、あと6日');
    expect(chipOf(faceOf('2026-12-30')!, '2026-12-30')).toBe('元日まで、あと2日');
    expect(chipOf(faceOf('2027-01-01')!, '2027-01-01')).toBe('2027年1月1日');
  });
  it('fits a phone: a headline line is at most eight letters', () => {
    for (const f of FACES) for (const line of f.head) expect([...line].length, line).toBeLessThanOrEqual(8);
  });
});
