import { describe, expect, it } from 'vitest';
import { onDial, sliceBox, slicePath } from '../src/lib/nanpun-dial';

describe('the clock of いま、何分ありますか', () => {
  it('puts the minutes where a clock has them', () => {
    expect(onDial(0, 100)).toEqual([0, -100]);
    expect(onDial(15, 100)).toEqual([100, -0]);
    expect(onDial(30, 100)).toEqual([0, 100]);
    expect(onDial(45, 100)).toEqual([-100, 0]);
  });

  it('cuts a slice, and gives the whole face for an hour', () => {
    expect(slicePath(0, 15, 100)).toBe('M0 0L0 -100A100 100 0 0 1 100 0Z');
    expect(slicePath(0, 45, 100)).toContain('0 1 1');
    expect(slicePath(22, 60, 100)).not.toContain('L');
    expect(slicePath(5, 0, 100)).toBe('');
  });

  it('boxes a slice, also when it goes past the hour', () => {
    expect(sliceBox(0, 15, 100)).toEqual([0, -100, 100, 100]);
    expect(sliceBox(50, 20, 100)).toEqual([-86.6, -100, 173.2, 100]);
    expect(sliceBox(7, 60, 100)).toEqual([-100, -100, 200, 200]);
    const [x, y, w, h] = sliceBox(52, 30, 100); // from 8 to the hour to 22 past
    expect([x, y].every((v) => v <= 0) && x + w === 100 && h > 100).toBe(true);
  });
});
