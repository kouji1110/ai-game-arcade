import { describe, expect, it } from 'vitest';
import { FACES, chipOf, faceOf, moreAt } from '../src/lib/road-faces';

describe('the road at the top of the home page', () => {
  it('has one face for every day from 24 December to the end of February, and none outside', () => {
    for (let t = Date.parse('2026-12-24'); t <= Date.parse('2027-02-28'); t += 86_400_000) {
      const day = new Date(t).toISOString().slice(0, 10);
      expect(FACES.filter((f) => day >= f.from && day <= f.to), day).toHaveLength(1);
    }
    expect(faceOf('2026-12-23')).toBeUndefined();
    expect(faceOf('2027-03-01')).toBeUndefined();
  });
  it('carries no card once the season of cards is over', () => {
    for (const f of FACES) expect(!!f.empty, f.id).toBe(f.from > '2027-01-07');
  });
  it('counts the days to New Year', () => {
    expect(chipOf(faceOf('2026-12-26')!, '2026-12-26')).toBe('元日まであと6日');
    expect(chipOf(faceOf('2026-12-30')!, '2026-12-30')).toBe('元日まであと2日');
    expect(chipOf(faceOf('2027-01-01')!, '2027-01-01')).toBe('あけましておめでとう');
  });
  it('fits a phone in one row', () => {
    for (const f of FACES) expect([...f.line].length, f.line).toBeLessThanOrEqual(20);
  });
  it('sends nobody to the sunrise once the sun is up', () => {
    const first = faceOf('2027-01-01')!;
    expect([0, 6 * 60, 9 * 60].map((m) => moreAt(first, m)?.to)).toEqual(['hatsuhinode', 'hatsuhinode', 'ichimai']);
    expect(moreAt(faceOf('2026-12-31')!, 600)?.to).toBe('kane');
  });
});
