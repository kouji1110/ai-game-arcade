import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { beforeAll, describe, expect, it } from 'vitest';

/** 「ひとひらの来た道」: one crystal grown by a sum while it falls, and every part of it knows when it grew. */
const window: Record<string, any> = {};
const context = vm.createContext({ window });
for (const f of ['sky.js', 'grow.js']) vm.runInContext(readFileSync(join(import.meta.dirname, '../public/art/yuki-no-michi', f), 'utf8'), context);
const { SKY, GROW } = window;

function grown(seed: number) {
  const sky = SKY.make(seed), G = GROW.make(sky);
  while (!G.work(500));
  return { sky, G };
}
const L = GROW.cells();
/** The share of the hexagon round the crystal that is ice. */
function filled(G: any) {
  let ice = 0, all = 0;
  for (let i = 0; i < L.n; i++) {
    if (L.dist[i] > G.tip) continue;
    const weight = L.side[i] === 0 || L.side[i] * 2 === L.dist[i] ? 6 : 12;
    all += weight;
    if (G.froze[i] >= 0) ice += weight;
  }
  return ice / all;
}

describe('ひとひらの来た道', () => {
  let branches: ReturnType<typeof grown>, plate: ReturnType<typeof grown>;
  beforeAll(() => {
    branches = grown(16);
    plate = grown(20);
  });

  it('is the same crystal for the same number', () => {
    const again = grown(16);
    expect(again.G.step).toBe(branches.G.step);
    expect(Array.from(again.G.when)).toEqual(Array.from(branches.G.when));
  });

  it('has six arms alike: one twelfth is worked out, and the lattice mirrors it', () => {
    const turn = ([x, y, z]: number[]) => [-z!, -x!, -y!];
    let at = [57, -40, -17];
    const first = L.index(...at);
    for (let k = 0; k < 6; k++) {
      expect(L.index(...at)).toBe(first);
      expect(L.index(at[0], at[2], at[1])).toBe(first);
      at = turn(at);
    }
  });

  it('grows outward along an arm, and reaches the edge only near the ground', () => {
    for (const { G } of [branches, plate]) {
      let last = -1;
      for (let a = 0; a <= G.tip; a++) {
        const when = G.when[L.index(a, -a, 0)];
        expect(when, `arm at ${a}`).toBeGreaterThanOrEqual(last);
        last = when;
      }
      expect(G.when[L.index(0, 0, 0)]).toBe(0);
      expect(last).toBeGreaterThan(0.9);
      expect(last).toBeLessThanOrEqual(1);
    }
  });

  it('makes different crystals under different skies', () => {
    expect(branches.sky.night).toBe('fern');
    expect(plate.sky.night).toBe('plate');
    expect(filled(plate.G) - filled(branches.G)).toBeGreaterThan(0.3);
  });

  it('tells heights, temperatures and minutes that agree with each other', () => {
    for (const seed of [1, 5, 12, 23, 400, 9999]) {
      const sky = SKY.make(seed);
      expect(sky.minutes).toBeCloseTo(sky.top / sky.speed / 60, 6);
      expect(sky.speed).toBeGreaterThanOrEqual(0.3);
      expect(sky.speed).toBeLessThanOrEqual(0.6);
      expect(sky.temp(0)).toBeCloseTo(sky.ground + (sky.warm ? sky.warm.by * Math.exp(-((sky.warm.at / sky.warm.wide) ** 2)) : 0), 6);
      const heights = sky.slices.map((s: { h: number }) => s.h);
      for (let i = 1; i < heights.length; i++) expect(heights[i]).toBeLessThan(heights[i - 1]);
      // never colder lower down by more than the air can be, never warmer than a degree of thaw
      for (const s of sky.slices) expect(s.t).toBeLessThan(5);
      expect(sky.temp(sky.top)).toBeLessThan(-9);
    }
  });
});
