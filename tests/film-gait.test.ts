import { describe, expect, it } from 'vitest';
import { DOWN, STRIDE, climbing, foot, trip } from '../src/lib/film/gait';

const TAU = Math.PI * 2;
describe('walking in a film', () => {
  it('leaves a foot that is down where it is on the ground, at an even pace', () => {
    const at = (t: number) => trip(t, [0, 5], [-400, 300], 200, STRIDE.trousers);
    const spots: number[][] = [];
    for (let t = 1; t < 4; t += 0.01) {
      const s = at(t);
      expect(s.going).toBe(1);
      const p = ((s.walk / TAU) % 1 + 1) % 1;
      if (p > DOWN) { if (spots.at(-1)?.length !== 0) spots.push([]); continue; }
      (spots.at(-1) ?? (spots.push([]), spots[0]!)).push(s.x + foot(s.walk, STRIDE.trousers).x * 2);
    }
    const steps = spots.filter((s) => s.length > 5);
    expect(steps.length).toBeGreaterThan(2);
    for (const s of steps) expect(Math.max(...s) - Math.min(...s)).toBeLessThan(0.01);
  });
  it('starts and stops where it was told, with both feet under the body', () => {
    for (const [t, x] of [[-1, -300], [0, -300], [3, 100], [9, 100]] as const) expect(trip(t, [0, 3], [-300, 100], 400)).toMatchObject({ x, going: 0 });
    let last = -300;
    for (let t = 0; t <= 3; t += 0.05) { const { x } = trip(t, [0, 3], [-300, 100], 400); expect(x).toBeGreaterThanOrEqual(last); last = x; }
  });
  it('lifts one foot while the other is on the ground', () => {
    for (let a = 0; a < TAU; a += 0.05) expect(Math.min(foot(a, 12).up, foot(a + Math.PI, 12).up)).toBe(0);
  });
  it('puts the feet on steps when it climbs, never between two', () => {
    const seen = new Set<number>();
    for (let n = 8; n < 24; n += 0.05) for (const side of [1, -1] as const) { const f = climbing(n, side); if (f.up === 0) seen.add(Math.round((f.n - 1.2) * 1000) / 1000); expect(Math.abs(f.n - n)).toBeLessThan(5.3); }
    expect([...seen].every((n) => Number.isInteger(n) && n % 2 === 0)).toBe(true);
  });
});
