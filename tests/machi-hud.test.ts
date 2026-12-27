import { expect, it } from 'vitest';
import { DISTRICTS } from '../src/lib/machi';

/** 行き先 on 町の地図: the upper ten districts once ran out of the top of the window, and nobody could go there (2026-12-27). */
it('shows every district at once on the smallest phone', () => {
  const rows = Math.ceil(DISTRICTS.length / 3);
  // Cells of 44px and gaps of 4, between the header (57px) and the bar at the foot (76px) of a window 640px high.
  expect(rows * 48 + 16).toBeLessThan(640 - 57 - 76);
});
