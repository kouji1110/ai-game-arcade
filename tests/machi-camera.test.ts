import { describe, expect, it } from 'vitest';
import { FAR, apart, between, framed, glideMs, houseBox, shotsOf, slicesOf, union, viewFor, wholeView } from '../src/lib/machi-camera';

const world = { w: 1440, h: 4384 };
const screen = { w: 300, h: 600 };

describe('the camera of 町ができるまで', () => {
  it('shares a shot between neighbours and visits the others one by one', () => {
    expect(shotsOf([[122, 196], [362, 196], [1320, 3000]])).toEqual([[0, 1], [2]]);
    expect(shotsOf([])).toEqual([]);
  });

  it('shows a house large, in the shape of the window, clear of what lies over it', () => {
    const box = houseBox([722, 2000]);
    const view = viewFor(box, screen, world);
    expect(view.w / view.h).toBeCloseTo(0.5);
    expect(view.w).toBeCloseTo(300);
    const under = viewFor(box, screen, world, { l: 0, t: 0, r: 0, b: 200 });
    // The house stands above the card at the foot.
    expect(box.y + box.h).toBeLessThan(under.y + under.h * (400 / 600));
    expect(framed(view, view, box, screen)).toBe(true);
    expect(framed(view, view, houseBox([122, 196]), screen)).toBe(false);
  });

  it('stays on the map at its edges, and shows all of it at once', () => {
    expect(viewFor(houseBox([10, 40]), screen, world)).toMatchObject({ x: 0, y: 0 });
    const all = wholeView(screen, world);
    expect(all.y).toBeLessThanOrEqual(0.001);
    expect(all.x).toBeLessThanOrEqual(0.001);
    expect(all.x + all.w).toBeGreaterThanOrEqual(world.w);
    expect(all.y + all.h).toBeGreaterThanOrEqual(world.h - 0.001);
  });

  it('cuts the tall town into slices only where a wide window gains by it', () => {
    expect(slicesOf({ w: 1440, h: 765 }, world, 548).count).toBe(2);
    expect(slicesOf({ w: 290, h: 600 }, world, 548).count).toBe(1);
    const cut = slicesOf({ w: 4000, h: 500 }, world, 548);
    expect(cut.count * cut.h).toBeGreaterThanOrEqual(world.h);
    expect(cut.h % 548).toBe(0);
  });

  it('glides there, quickly even when it is far', () => {
    const a = viewFor(houseBox([122, 196]), screen, world);
    const b = viewFor(houseBox([1320, 4000]), screen, world);
    expect(between(a, b, 0).x).toBeCloseTo(a.x);
    expect(between(a, b, 1)).toEqual(b);
    expect(between(a, b, 0.5).w).toBeGreaterThan(a.w);
    expect(apart(a, b)).toBeGreaterThan(FAR);
    expect(glideMs(a, b)).toBeLessThanOrEqual(620);
    expect(glideMs(a, a)).toBeLessThan(glideMs(a, b));
    expect(union([{ x: 0, y: 0, w: 1, h: 1 }, { x: 2, y: 3, w: 1, h: 1 }])).toEqual({ x: 0, y: 0, w: 3, h: 4 });
  });
});
