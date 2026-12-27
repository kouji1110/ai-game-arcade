import { brotliCompressSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import shadows from '../src/data/machi-kage.json';
import { PLACES, placeId } from '../src/lib/machi';
import { KAGE_PART } from '../src/lib/machi-been';

const parts = readdirSync('src/data/machi-kage').map((_, i) => readFileSync(`src/data/machi-kage/${i}.json`, 'utf8'));
const outlines = parts.flatMap((p) => JSON.parse(p) as { d: string; w: string }[]);

/** The town at the end of every page (src/components/TownEdge.astro). */
describe('the town in shadow', () => {
  const ids = shadows.flatMap((s) => s.id.split(' '));

  it('has every place of the map once', () => {
    // Missing one: node scripts/ts.mjs scripts/machi-kage.mts
    expect([...ids].sort()).toEqual(PLACES.map((p) => placeId(p.ref)).sort());
  });

  it('has an outline and a light for each house', () => {
    expect(outlines).toHaveLength(shadows.length);
    for (const [i, s] of shadows.entries()) {
      expect(outlines[i].d, s.id).toMatch(/^M.+z$/);
      expect(outlines[i].w, s.id).toMatch(/^M.+/);
      expect(s.r - s.l, s.id).toBeGreaterThan(30);
      expect(s.r - s.l, s.id).toBeLessThanOrEqual(280);
    }
  });

  it('stays small: it is fetched at the end of a page', () => {
    // The list of all houses, and a part of the town: the whole may grow, a visitor gets what stands in the window.
    // Counted as it is sent (2.1KB for 202 houses on 2026-12-25): as plain text, 45 letters a house stopped the 200th house. 3.0KB for 292 houses on 2026-12-28.
    expect(brotliCompressSync(JSON.stringify(shadows)).length).toBeLessThan(3_300);
    for (const p of parts) {
      expect(JSON.parse(p).length).toBeLessThanOrEqual(KAGE_PART);
      expect(p.length).toBeLessThan(9_000);
    }
  });
});
