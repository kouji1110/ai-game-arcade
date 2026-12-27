import { describe, expect, it } from 'vitest';
import { BACK_LETTERS, BACK_SMALL, backLines, backOf } from '../src/lib/book-backs';

describe('the backs of the books in the case', () => {
  it('get thicker with the minutes only, up to a serial', () => {
    const widths = [2, 3, 5, 12, 47, 87].map((m) => backOf('みかんが一つ足りない', m).width);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect(widths.at(-1)).toBe(88);
  });
  it('turn a title where it may turn, and use the small print where the large does not fit', () => {
    expect(backLines('みかんが一つ足りない', BACK_LETTERS)).toEqual(['みかんが一つ', '足りない']);
    expect(backOf('お連れさま', 3)).toMatchObject({ lines: ['お連れさま'], small: false });
    const thin = backOf('足が動かないので、まわりを掃除しました', 5);
    expect(thin.small).toBe(true);
    // Two lines of 16px have to fit across it.
    expect(thin.lines.length * 16).toBeLessThan(thin.width);
    for (const l of thin.lines) expect([...l].length).toBeLessThanOrEqual(BACK_SMALL);
  });
});
