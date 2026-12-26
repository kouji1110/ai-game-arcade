import { describe, expect, it } from 'vitest';
import { BOXES, CLASSES, SPARE, WALLS, answer, tidy, tooHigh, trim } from '../src/lib/hako';

describe('あと何cm切れば、安く送れる？', () => {
  it('cuts the first box from 100 to 80', () => {
    expect(answer(BOXES[0]!)).toMatchObject({ sum: 88, size: 100, cuts: [{ size: 80, off: 9, left: 19 }], room: 11 });
  });
  it('never cuts into what is in the box, and always lands inside the class', () => {
    for (let l = 10; l <= 60; l += 5) for (let w = 10; w <= 50; w += 5) for (let h = 5; h <= 60; h += 5) for (let inside = 1; inside < h; inside += 6) {
      const box = tidy({ l, w, h, inside });
      const a = answer(box);
      for (const c of a.cuts) {
        expect(c.left).toBeGreaterThanOrEqual(box.inside + WALLS);
        expect(l + w + c.left).toBeLessThanOrEqual(c.size - SPARE);
        expect(c.off).toBeGreaterThan(0);
        expect(trim(box, c)).toBeGreaterThanOrEqual(0);
      }
      expect(a.cuts.length > 0).toBe(a.stuck === undefined);
      if (a.stuck === 'full') expect(answer({ ...box, inside: box.inside - tooHigh(box) }).cuts.length).toBeGreaterThan(0);
    }
  });
  it('says why nothing can be done', () => {
    expect(answer({ l: 20, w: 15, h: 20, inside: 5 }).stuck).toBe('smallest');
    expect(answer({ l: 55, w: 42, h: 20, inside: 5 }).stuck).toBe('floor');
    expect(answer({ l: 35, w: 25, h: 28, inside: 26 }).stuck).toBe('full');
  });
  it('makes a possible box out of anything typed', () => {
    expect(tidy({ l: Number.NaN, w: 999, h: 10, inside: 40 })).toEqual({ l: 10, w: 70, h: 10, inside: 9 });
    expect(CLASSES[0]).toBe(60);
  });
});
