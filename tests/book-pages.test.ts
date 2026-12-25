import { describe, expect, it } from 'vitest';
import { endAlone, leafFor, pageAt, positionOf, settle, upright } from '../src/lib/book-pages';

describe('本をひらく', () => {
  it('spends no empty line at the top of a page', () => {
    const { before, start, pages } = settle([{ lines: 10 }, { lines: 3, gap: 2 }, { lines: 1 }], 10);
    expect(before).toEqual([0, 0, 2]);
    expect(start).toEqual([0, 10, 15]);
    expect(pages).toBe(2);
  });

  it('knows when 了 would have a page to itself', () => {
    expect(endAlone(settle([{ lines: 10 }, { lines: 1 }], 10), 10)).toBe(true);
    expect(endAlone(settle([{ lines: 8 }, { lines: 1 }], 10), 10)).toBe(false);
  });

  it('keeps a heading with the two lines after it', () => {
    expect(settle([{ lines: 8 }, { lines: 1, heading: true }, { lines: 5 }], 10).before).toEqual([0, 2, 0]);
    expect(settle([{ lines: 7 }, { lines: 1, heading: true }, { lines: 5 }], 10).before).toEqual([0, 0, 0]);
  });

  it.each([[360, 640], [390, 844], [820, 1180], [844, 390], [1440, 900], [1536, 730], [2560, 1300]])('fits a window of %i × %i at every size of letters', (w, h) => {
    for (const scale of [0.92, 1, 1.1, 1.22]) {
      const leaf = leafFor(w, h, scale);
      expect(leaf.w % leaf.line).toBe(0);
      expect(leaf.w * (leaf.two ? 2 : 1)).toBeLessThan(w - 32);
      expect(leaf.h).toBeLessThan(h - 100);
      expect(leaf.h / leaf.font).toBeGreaterThanOrEqual(10);
    }
  });

  it('opens where it was shut', () => {
    for (const two of [true, false]) {
      for (let page = 0; page < 23; page += two ? 2 : 1) {
        const p = positionOf(page, 23, two);
        if (p < 1) expect(pageAt(p, 23, two)).toBe(page);
      }
    }
    expect(positionOf(21, 23, true)).toBe(1);
    expect(pageAt(0.4, 1, false)).toBe(0);
  });

  it('stands short numbers side by side and writes long ones down', () => {
    expect(upright('12月3日')).toEqual([{ text: '12', side: true }, { text: '月' }, { text: '3', side: true }, { text: '日' }]);
    expect(upright('1個380円').map((p) => !!p.side)).toEqual([true, false, true, false]);
    expect(upright('全2170字')).toEqual([{ text: '全２１７０字' }]);
    expect(upright('★1')).toEqual([{ text: '★', side: true }, { text: '1', side: true }]);
    expect(upright('1,140人・Wi-Fi 5GHz').map((p) => p.text).join('')).toBe('1,140人・Wi-Fi 5GHz');
  });
});
