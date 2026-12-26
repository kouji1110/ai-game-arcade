import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** 「冬至の影」: a number is a piece of land, and the same number is the same land on every device. */
const read = (path: string) => readFileSync(join(import.meta.dirname, '../public/art', path), 'utf8');
const run = (...files: string[]) => {
  const window: Record<string, any> = {};
  const context = vm.createContext({ window, console });
  for (const f of files) vm.runInContext(read(f), context);
  return window;
};
const random = (seed: number) => () => {
  let a = (seed = (seed + 0x6d2b79f5) | 0);
  a = Math.imul(a ^ (a >>> 15), 1 | a);
  a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
};

describe('冬至の影', () => {
  const { LANDS, TOWN } = run('toji-no-kage/town.js', 'toji-no-kage/lands.js');
  const plan = (i: number, seed: number) => LANDS[i](random(seed), 1200, 900);

  it('knows seven pieces of land', () => {
    expect(LANDS).toHaveLength(7);
    expect(new Set(LANDS.map((_: unknown, i: number) => plan(i, 5).name)).size).toBe(7);
  });

  it('gives every thing a height, and the same number the same land', () => {
    for (let i = 0; i < 7; i++) for (const seed of [1, 77, 4021]) {
      const a = plan(i, seed), b = plan(i, seed);
      expect(JSON.stringify(a.solids)).toBe(JSON.stringify(b.solids));
      const points = a.solids.flatMap((s: any) => (s.line ? [s.line.slice(0, 3), s.line.slice(3, 6)] : s.pts));
      expect(points.every((p: number[]) => p.length === 3 && p.every(Number.isFinite) && p[2]! >= 0)).toBe(true);
      expect(a.solids.length, a.name).toBeLessThan(620); // the shadow is drawn fifteen times a second
      expect(Math.max(...points.map((p: number[]) => p[2]!)), a.name).toBeGreaterThan(5);
    }
  });

  it('throws longer shadows for higher things, and on a roof only what stands above it', () => {
    const ends: number[][] = [];
    const c = { beginPath() {}, closePath() {}, fill() {}, moveTo: (x: number, y: number) => ends.push([x, y]), lineTo: (x: number, y: number) => ends.push([x, y]) };
    const reach = (h: number, lift = 0) => { ends.length = 0; TOWN.cast(c, [{ line: [0, 0, 0, 0, 0, h], w: 2 }], 0, -20, lift); return Math.max(...ends.map((p) => -p[1]!)); };
    expect(reach(3)).toBeCloseTo(60, 0);
    expect(reach(6)).toBeCloseTo(120, 0);
    expect(reach(6, 4)).toBeCloseTo(40, 0);
  });

  it('runs from the shortest day to the longest and back: the sun, the snow and the leaves agree', () => {
    const { YEAR } = run('toji-no-kage/town.js', 'toji-no-kage/summer.js').SUMMER;
    expect([YEAR.dec(0), YEAR.dec(0.5)].map((v: number) => Math.round(v * 100) / 100)).toEqual([-23.44, 23.44]);
    expect([YEAR.date(0), YEAR.date(0.5)]).toEqual(['12月22日', '6月21日']);
    expect([YEAR.snow(0), YEAR.leaf(0), YEAR.green(0)]).toEqual([1, 0, 0]);
    expect([YEAR.snow(0.5), YEAR.leaf(0.5), YEAR.green(0.5)]).toEqual([0, 1, 1]);
    expect([YEAR.snow(1), YEAR.leaf(1), YEAR.green(1)]).toEqual([1, 0, 0]);
    for (let y = 0; y <= 1; y += 0.01) expect(YEAR.snow(y) > 0.3 && YEAR.leaf(y) > 0.3, `${y}`).toBe(false);
  });
});
