import { describe, expect, it } from 'vitest';
import { HOMES, along, courseOf } from '../src/lib/ehou';
import { LYING, UPRIGHT, ehouMap, straighten, unroll } from '../src/lib/ehou-map';
import { FILLINGS } from '../src/scripts/ehou-fillings';
import land from '../src/data/ehou-land.json';

const tokyo = HOMES.find((h) => h.name === '東京')!;

describe('the map on which the way is straight', () => {
  it('lays the whole way on its middle line, and what is on the right hand to the right', () => {
    const flat = straighten(tokyo, 345);
    for (const deg of [10, 90, 200, 350]) {
      const p = flat(along(tokyo, 345, (deg / 360) * 2 * Math.PI * 6371));
      expect(p.on).toBeCloseTo(deg, 3);
      expect(p.by).toBeCloseTo(0, 3);
    }
    // Who goes north from Tokyo has Alaska on the right and Delhi on the left.
    expect(flat({ lat: 64, lon: -150 }).by).toBeGreaterThan(20);
    expect(flat({ lat: 28.6, lon: 77.2 }).by).toBeLessThan(-20);
  });
  it('never jumps from one end to the other, and closes what goes round its pole along the edge', () => {
    const over = unroll([{ on: 350, by: 1 }, { on: 10, by: 2 }, { on: 5, by: 3 }]);
    expect(over.map((p) => p.on)).toEqual([350, 370, 365]);
    const round = unroll([0, 90, 180, 270].map((on) => ({ on, by: 60 })));
    expect(round.slice(-3)).toEqual([{ on: 360, by: 60 }, { on: 360, by: 90 }, { on: 0, by: 90 }]);
  });
  it.each(['東京', '沖縄', '北海道'])('from %s names every place, lying and upright', (name) => {
    const home = HOMES.find((h) => h.name === name)!;
    const course = courseOf(home, 345);
    for (const size of [UPRIGHT, LYING]) {
      const svg = ehouMap({ home, deg: 345, year: 2027, way: '北北西', course, land, fillings: FILLINGS }, size);
      expect(svg).not.toContain('NaN');
      for (const { spot } of course) if (spot) expect(svg).toContain(`>${spot.name}<`);
    }
  });
});
