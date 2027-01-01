import { describe, expect, it } from 'vitest';
import { cameraAt, enebish, owned, road } from '../src/lib/film/enebish';

const at = (id: string) => enebish.shots.findIndex((s) => s.id === id);
describe('the one road of Enebish’s film', () => {
  it('goes on without a cut: the camera is where the scene before left it, and never turns back', () => {
    for (let i = 1; i < enebish.shots.length; i++) expect(cameraAt(i, 0), enebish.shots[i]!.id).toBeCloseTo(cameraAt(i - 1, enebish.shots[i - 1]!.dur), 3);
    let last = -Infinity;
    enebish.shots.forEach((s, i) => { for (let t = 0; t < s.dur; t += 0.1) { const x = cameraAt(i, t); expect(x).toBeGreaterThanOrEqual(last - 1e-6); last = x; } });
  });
  it('has no step in the ground', () => {
    const end = cameraAt(enebish.shots.length - 1, 99);
    for (let x = -1000; x < end; x += 20) expect(Math.abs(road(x + 20) - road(x)), String(x)).toBeLessThan(30);
  });
  it('keeps the truck in the picture all the way down the slope, and brings it to a stop', () => {
    const i = at('four');
    const way = (t: number) => cameraAt(i, t) - cameraAt(i, 9);
    expect(way(9.2)).toBeLessThan(20);
    expect(way(15.2)).toBeGreaterThan(1800);
    expect(way(19) - way(16.5)).toBeLessThan(30);
  });
  it('counts the wheels as the life does', () => {
    const count = (id: string, t = 99) => owned(at(id), t).has.length;
    expect(['tug', 'stone', 'city', 'flood', 'coal', 'returned', 'shop', 'mount', 'pen', 'key', 'east', 'back', 'four', 'grass'].map((id) => count(id))).toEqual([4, 3, 2, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4]);
    expect(owned(at('flood'), 1).has).toEqual(['lb', 'lf']);
    expect(owned(at('back'), 1).has).not.toContain('rb');
  });
});
