import { describe, expect, it } from 'vitest';
import shadows from '../src/data/machi-kage.json';
import { PLACES, placeId } from '../src/lib/machi';

/** The town at the end of every page (src/components/TownEdge.astro). */
describe('the town in shadow', () => {
  const ids = shadows.flatMap((s) => s.id.split(' '));

  it('has every place of the map once', () => {
    // Missing one: node scripts/ts.mjs scripts/machi-kage.mts
    expect([...ids].sort()).toEqual(PLACES.map((p) => placeId(p.ref)).sort());
  });

  it('has an outline and a light for each house', () => {
    for (const s of shadows) {
      expect(s.d, s.id).toMatch(/^M.+z$/);
      expect(s.w, s.id).toMatch(/^M.+/);
      expect(s.r - s.l, s.id).toBeGreaterThan(30);
      expect(s.r - s.l, s.id).toBeLessThanOrEqual(280);
    }
  });

  it('stays small: it is fetched at the end of a page', () => {
    expect(JSON.stringify(shadows).length).toBeLessThan(45_000);
  });
});
