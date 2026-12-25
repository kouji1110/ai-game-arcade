import { describe, expect, it } from 'vitest';
import { blocksOn } from '../src/lib/book-pages';
import { agesLabel, readUpTo } from '../src/lib/life-book';

describe('一生を1冊の本で', () => {
  it('says which years lie open', () => {
    expect(agesLabel([41])).toBe('41歳');
    expect(agesLabel([41, 41, 43])).toBe('41〜43歳');
    expect(agesLabel([])).toBe('');
  });

  it('counts a year as read only when the next one has begun, or the life is out', () => {
    expect(readUpTo([5, 6, 7], false)).toBe(6);
    expect(readUpTo([7], false)).toBeUndefined();
    expect(readUpTo([7], true)).toBe(7);
    expect(readUpTo([], true)).toBeUndefined();
  });

  it('puts on a page only what stands there, a long paragraph on every page it runs over', () => {
    const blocks = [{ lines: 4 }, { lines: 20 }, { lines: 3 }];
    const start = [0, 5, 25];
    expect(blocksOn(blocks, start, 0, 1, 10)).toEqual([0, 1]);
    expect(blocksOn(blocks, start, 1, 1, 10)).toEqual([1, 1]);
    expect(blocksOn(blocks, start, 2, 1, 10)).toEqual([1, 2]);
    expect(blocksOn(blocks, start, 0, 2, 10)).toEqual([0, 1]);
  });
});
