import { describe, expect, it } from 'vitest';
import { behind, FIRST, LAST, LINES, onward, stateOn, THINGS } from '../public/draft/wake-no-aru-ie/days.js';

interface State { day: number; as: string; why: number | null }
const things = Object.entries(THINGS) as [string, { name: string; states: State[] }][];

describe('わけのある家', () => {
  it('gives every change an earlier day as its reason, and a line on the day itself', () => {
    for (const [id, { states }] of things) for (const [i, s] of states.entries()) {
      if (i) expect(s.day, id).toBeGreaterThan(states[i - 1]!.day);
      expect(Object.keys(LINES), id).toContain(String(s.day));
      if (s.why !== null) {
        expect(s.why, id).toBeLessThan(s.day);
        // Something did happen on the day it points to.
        expect(things.some(([, t]) => t.states.some((x) => x.day === s.why)), `${id} ${s.why}`).toBe(true);
      }
    }
  });

  it('only ever leads back, and the glove on the cup leads to the lamp', () => {
    for (const [id] of things) for (let day = FIRST; day <= LAST; day++) {
      const to = behind(id, day);
      if (to !== null) expect(to).toBeLessThan(day);
      if (!stateOn(id, day)) expect(to).toBeNull();
    }
    let day = LAST;
    for (const id of ['aka', 'aka', 'aka', 'kago', 'neko', 'isu']) day = behind(id, day);
    expect(day).toBe(13);
    expect(behind('denkyu', day)).toBeNull();
    // And from there the days run forward again, to the picture one began with.
    expect(onward(day)).toEqual([15, 16, 17, 18, 20, 21, 22]);
    // The one under the cupboard is for the eye only.
    expect(behind('ao', 20)).toBeNull();
    expect(behind('ao', LAST)).toBe(21);
  });
});
