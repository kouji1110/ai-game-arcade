import { describe, expect, it } from 'vitest';
import { MARGIN, SAMPLES, cellsOf, cuts, longOf, keepDates, lay, linesOf, metres, readAt, shortest, turned, widthOf, type Line } from '../src/lib/harigami';
import { phrasesOf } from '../src/lib/phrase-break';

const split = (t: string) => keepDates(phrasesOf(t));
const far = (l: readonly Line[]) => metres(lay(l, 1, false, split)!.least);
const plain = (...texts: string[]): Line[] => texts.map((text) => ({ text, small: false }));

describe('その貼り紙、何m先から読める？', () => {
  it('keeps every word on the paper, whatever the paper', () => {
    for (const s of SAMPLES)
      for (const n of [1, 2, 4] as const)
        for (const kame of [false, true]) {
          const sheet = lay(linesOf(s), n, kame, split)!;
          expect(sheet.cols * sheet.rows).toBe(n);
          expect(sheet.lines.map((r) => r.text).join('')).toBe(s.lines.join(''));
          for (const r of sheet.lines) {
            expect(widthOf(r.text) * r.size).toBeLessThanOrEqual(sheet.w + 0.01);
            expect(r.y).toBeGreaterThanOrEqual(-0.01);
            expect(r.y + r.size).toBeLessThanOrEqual(sheet.h * (kame ? 0.77 : 1) + 0.01);
          }
          expect(sheet.w / sheet.cols + 2 * MARGIN).toBe(sheet.wide ? 297 : 210);
        }
  });
  it('writes downwards too: every word in its column, every column on the paper, 12月 in one square', () => {
    expect(cellsOf('12月9日 2027年')).toEqual(['12', '月', '9', '日', ' ', '2', '0', '2', '7', '年']);
    for (const s of SAMPLES)
      for (const n of [1, 2, 4] as const)
        for (const kame of [false, true]) {
          const sheet = lay(linesOf(s), n, kame, split, true)!;
          expect(sheet.lines.map((r) => r.text).join('')).toBe(s.lines.join(''));
          for (const r of sheet.lines) {
            expect(sheet.head + longOf(r.text) * r.size).toBeLessThanOrEqual(sheet.h * (kame ? 0.77 : 1) + 0.01);
            expect(r.y).toBeGreaterThanOrEqual(-0.01);
            expect(r.y + r.size).toBeLessThanOrEqual(sheet.w + 0.01);
          }
        }
  });
  it('is read from farther with fewer words, with more paper, and with better eyes', () => {
    for (const s of SAMPLES) {
      const l = linesOf(s);
      expect(far(shortest(l)), s.name).toBeGreaterThan(far(l) + 3);
      expect(lay(l, 4, false, split)!.least).toBeGreaterThan(lay(l, 1, false, split)!.least * 1.7);
      expect(lay(l, 1, true, split)!.least).toBeLessThanOrEqual(lay(l, 1, false, split)!.least);
    }
    expect(metres(40)).toBe(10);
    expect(metres(40, 0.2)).toBe(2);
  });
  it('offers only cuts that bring something, never two for the same words, and says the truth about each', () => {
    for (const s of SAMPLES) {
      let l = linesOf(s);
      for (let i = 0; i < 12; i++) {
        const list = cuts(l, far);
        if (!list.length) break;
        for (const c of list) {
          expect(c.gain).toBeCloseTo(far(c.next) - far(l));
          expect(l[c.line]!.text).toContain(c.from);
        }
        l = list[0]!.next;
      }
    }
    expect(shortest(linesOf(SAMPLES[0]!)).map((l) => l.text)).toEqual(['年末年始休業', '12月29日から1月4日まで休み']);
    expect(shortest(linesOf(SAMPLES[2]!)).map((l) => l.text)).toEqual(['入口の前に自転車をとめないで']);
    // The first day goes only when the writer says so (a tester lost it with 「ぜんぶけずる」).
    expect(cuts(plain('12月29日から1月4日まで休み'), far)).toMatchObject([{ from: '12月29日から', ask: true }]);
    expect(cuts(plain('猫'), far)).toEqual([]);
    expect(shortest(plain('よろしくお願いします')).map((l) => l.text)).not.toEqual([]);
  });
  it('makes a small line small only beside a large one', () => {
    const both = lay([{ text: '休み', small: false }, { text: '1月4日まで', small: true }], 1, false, split)!;
    expect(both.least).toBeLessThan(both.big / 2);
    expect(lay([{ text: '休み', small: true }], 1, false, split)!.least).toBe(lay(plain('休み'), 1, false, split)!.least);
    expect(readAt(both, metres(both.big), 1)).toContain('「休み」');
    expect(readAt(both, metres(both.least), 1)).toBe('ぜんぶ読めた。');
    expect(readAt(both, metres(both.big) * 9, 1)).toBe('白い紙がはってある。');
  });
  it('copes with nothing, with one endless word and with a date', () => {
    expect(lay(plain('', ' '), 1, false, split)).toBeUndefined();
    expect(lay(plain('a'.repeat(200)), 1, false, split)!.lines.length).toBeGreaterThan(1);
    expect(keepDates(['12月', '29日から'])).toEqual(['12月29日から']);
    expect(keepDates(['1月6日', '(火)から'])).toEqual(['1月6日(火)から']);
    expect(turned(['ながい', 'ことば'], 2)).toBeUndefined();
  });
});
