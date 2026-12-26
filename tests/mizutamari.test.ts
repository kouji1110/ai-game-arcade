import { describe, expect, it } from 'vitest';
import '../public/art/mizutamari/scene.js';

interface Pool { AGES: { to: number; id: string }[]; ageAt(year: number): number; from(i: number): number; next(year: number, luck: number): number }
const M = (globalThis as unknown as { MIZU: Pool }).MIZU;

describe('水たまり', () => {
  it('has something standing there in every year from 1 to 9999', () => {
    expect(M.from(0)).toBe(1);
    expect(M.AGES.at(-1)!.to).toBe(9999);
    for (let i = 1; i < M.AGES.length; i++) expect(M.AGES[i]!.to).toBeGreaterThan(M.AGES[i - 1]!.to);
  });
  it('falls through every age once and comes home to this year', () => {
    for (const luck of [0, 0.999]) {
      const seen: number[] = [];
      let year = 2026;
      do { seen.push(M.ageAt(year)); year = M.next(year, luck); } while (year !== 2026 && seen.length < 99);
      expect(seen.toSorted((a, b) => a - b)).toEqual(M.AGES.map((_, i) => i));
    }
  });
});
