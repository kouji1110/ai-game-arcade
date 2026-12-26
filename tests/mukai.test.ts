import { describe, expect, it } from 'vitest';
import { onSheet, undo, type Stroke } from '../src/lib/mukai';

describe('向かい合って書ける紙', () => {
  it('turns the half of the person opposite by 180 degrees', () => {
    expect(onSheet('near', 0.2, 0.3)).toEqual({ x: 0.2, y: 0.3 });
    expect(onSheet('far', 0.25, 1)).toEqual({ x: 0.75, y: 0 });
  });
  it('takes back only what the same person wrote', () => {
    const s = (who: Stroke['who'], x: number): Stroke => ({ who, points: [{ x, y: 0 }] });
    const all = [s('near', 1), s('far', 2), s('near', 3), s('far', 4)];
    expect(undo(all, 'near').map((k) => k.points[0]!.x)).toEqual([1, 2, 4]);
    expect(undo([s('far', 1)], 'near')).toHaveLength(1);
  });
});
