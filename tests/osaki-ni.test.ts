import { describe, expect, it } from 'vitest';
import '../public/art/osaki-ni/logic.js';

type Building = { need: number[]; best: { n: number; ways: number[][]; one: Set<number>[] } };
const O = (globalThis as unknown as Record<string, unknown>).OSAKI as {
  N: number;
  around: number[][];
  spread(need: number[], gone: Set<number>, first: number): number[][];
  reach(need: number[], firsts: number[]): Set<number>;
  building(seed: number): Building;
};

describe('お先に失礼します', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 42, 905, 1228, 9999];

  it('empties with one voice, or with two where the number divides by three, as the note says', () => {
    for (const seed of seeds) {
      const { need, best } = O.building(seed);
      expect(best.n, String(seed)).toBe(seed % 3 ? 1 : 2);
      expect(O.reach(need, best.ways[0]!).size).toBe(O.N);
      if (best.n === 2) expect(Math.max(...best.one.map((g) => g.size))).toBeLessThan(O.N);
      // Most people take only a few along: finding the right one is the point.
      expect(best.one.map((g) => g.size).sort((a, b) => a - b)[O.N / 2]).toBeLessThanOrEqual(16);
      need.forEach((k, i) => expect(k).toBeLessThanOrEqual(O.around[i]!.length));
    }
  });

  it('is the same building for the same number', () => expect(O.building(77).need).toEqual(O.building(77).need));

  it('lets nobody leave before enough of those around them have gone', () => {
    const { need, best } = O.building(4);
    const gone = new Set<number>();
    const waves = O.spread(need, new Set(), best.ways[0]![0]!);
    waves.forEach((wave, k) => {
      if (k) for (const i of wave) expect(O.around[i]!.filter((j) => gone.has(j)).length).toBeGreaterThanOrEqual(need[i]!);
      for (const i of wave) gone.add(i);
    });
    expect(gone.size).toBe(O.N);
    expect(O.spread(need, gone, 0)).toEqual([]);
  });
});
