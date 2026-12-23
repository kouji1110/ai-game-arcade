import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as ichiman from '../public/play/ichiman-nen/rig.js';
import { bodyOf, miscopy, random, thickOf } from '../public/play/ichiman-nen/genome.js';
import { createSim } from '../public/play/ichiman-nen/sim.js';
import { START, newIsland, placeOf } from '../public/play/ichiman-nen/world.js';
import { erase, mirror } from '../public/play/ichiman-nen/tools.js';
import * as aruku from '../public/play/rakugaki-aruku/rig.js';

const PLAY = join(import.meta.dirname, '../public/play');
const ring = (x: number, y: number, r: number) => Array.from({ length: 25 }, (_, i) => [Math.round(x + r * Math.cos((i / 24) * Math.PI * 2)), Math.round(y + r * Math.sin((i / 24) * Math.PI * 2))]);
const pig = (w?: number) => [
  { c: 1, pts: ring(180, 130, 50), ...(w && { w }) },
  { c: 0, pts: [[160, 170], [148, 262]], ...(w && { w }) },
  { c: 0, pts: [[202, 170], [214, 262]], ...(w && { w }) },
];
const mass = (rig: { nodes: { m: number }[] }) => rig.nodes.reduce((sum, p) => sum + p.m, 0);

describe('お絵描きの道具', () => {
  it('is the same file in both drawing games', () => {
    const [a, b] = ['ichiman-nen', 'rakugaki-aruku'].map((g) => readFileSync(join(PLAY, g, 'tools.js'), 'utf8'));
    expect(a === b).toBe(true);
  });

  it.each([['ichiman-nen', ichiman], ['rakugaki-aruku', aruku]])('makes a thick line heavy and strong, and leaves old drawings as they were (%s)', (_, { buildRig }) => {
    const [none, one, thin, thick] = [undefined, 1, 0.5, 2.6].map((w) => buildRig(pig(w)));
    expect(one).toEqual(none);
    expect(mass(thin)).toBeLessThan(mass(one) * 0.9);
    expect(mass(thick)).toBeGreaterThan(mass(one) * 1.4);
    expect(Math.max(...thin.grip)).toBeLessThan(1);
    expect(Math.min(...thick.grip)).toBeGreaterThan(1);
    expect(new Set(none.grip)).toEqual(new Set([1]));
  });

  it('cuts a line where it is rubbed, and opens a circle', () => {
    const cut = erase([{ c: 0, w: 1.7, pts: [[20, 100], [300, 100]] }], [160, 100], 12);
    expect(cut).toHaveLength(2);
    expect(cut.every((s: { w: number }) => s.w === 1.7)).toBe(true);
    const open = erase([{ c: 0, pts: ring(180, 130, 50) }], [180, 80], 12);
    expect(open).toHaveLength(1);
    expect(ichiman.isClosed(open[0].pts)).toBe(false);
    const same = pig();
    expect(erase(same, [20, 20], 12)).toBe(same);
    expect(erase([{ c: 0, pts: [[100, 100], [116, 100]] }], [108, 100], 12)).toEqual([]);
  });

  it('never makes more lines than allowed', () => {
    let lines = Array.from({ length: 12 }, (_, i) => ({ c: 0, pts: [[20, 20 + i * 18], [340, 20 + i * 18]] }));
    for (const x of [100, 200]) for (let y = 20; y < 240; y += 6) lines = erase(lines, [x, y], 12);
    expect(lines).toHaveLength(12);
  });

  it('copies the last line to the other side of the body', () => {
    const twin = mirror(pig().slice(0, 2));
    expect(twin?.pts[1]?.[0]).toBe(212);
    expect(mirror([pig()[0]!, { c: 0, pts: [[180, 180], [180, 260]] }])).toBeNull();
    expect(mirror([])).toBeNull();
  });
});

describe('太さの遺伝', () => {
  it('changes now and then, and stays inside its limits', () => {
    const rnd = random(3);
    let strokes: { w?: number; pts: number[][] }[] = pig().map((s) => ({ pts: s.pts, h: 10, s: 0.5, l: 0.5 }));
    const seen = new Set<number>();
    for (let i = 0; i < 300; i++) {
      strokes = miscopy(strokes, rnd);
      for (const s of strokes) seen.add(s.w ?? 1);
    }
    expect(seen.size).toBeGreaterThan(10);
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(0.35);
    expect(Math.max(...seen)).toBeLessThanOrEqual(2.8);
    expect(thickOf([{ pts: [[0, 0], [10, 0]], w: 2 }, { pts: [[0, 0], [30, 0]] }])).toBeCloseTo(1.25);
  });

  it('lets a thin body ride the wind of the valley higher than a thick one', () => {
    const place = placeOf('tani', newIsland());
    const wing = (w: number) => {
      const rig = bodyOf([{ w, pts: [[-100, -40], [0, -30], [100, -40]] }]);
      const sim = createSim(rig, [1, ...Array((rig.hinges.length || 0) * 4).fill(0)], place, { at: START.tani });
      for (let i = 0; i < 90; i++) sim.step();
      return sim.middle();
    };
    expect(wing(0.5)).toBeLessThan(wing(2.6) - 40);
  });
});
