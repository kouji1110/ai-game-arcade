import { describe, expect, it } from 'vitest';
import { PLACES, type PlaceRef } from '../src/lib/machi';
import { CELL, dayPicture, skyOf, streetOf } from '../src/lib/machi-street';

describe('the street under 町ができるまで', () => {
  const [a, b, c] = PLACES.map((p) => p.ref) as [PlaceRef, PlaceRef, PlaceRef];

  it('goes from the newest house back to the first', () => {
    const street = streetOf([
      { date: '2026-12-11', built: [a] },
      { date: '2026-12-12', built: [] },
      { date: '2026-12-13', built: [b] },
      { date: '2026-12-13', built: [c] },
    ]);
    expect(street).toEqual([{ date: '2026-12-13', refs: [c, b] }, { date: '2026-12-11', refs: [a] }]);
  });

  it('has a drawing for every place on the map', () => {
    for (const { ref } of PLACES) expect(dayPicture([ref]).length, ref).toBeGreaterThan(400);
    expect(dayPicture([a, b])).toContain(`width="${2 * CELL.w}"`);
  });

  it('darkens the sky on the way back, and says when the letters must be white', () => {
    const light = Array.from({ length: 50 }, (_, i) => Number(/oklch\(([\d.]+)/.exec(skyOf(i, 50).sky)![1]));
    expect(light).toEqual(light.toSorted((x, y) => y - x));
    expect(skyOf(0, 50).dark).toBe(false);
    expect(skyOf(49, 50).dark).toBe(true);
    expect(skyOf(0, 1).dark).toBe(false);
  });
});
