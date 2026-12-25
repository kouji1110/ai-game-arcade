import { readFileSync } from 'node:fs';
import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { bind, fileName, pagesOf, strips, type Part } from '../src/lib/hon-own';
import { HON, madeOf } from '../src/lib/hon';

const part = (id: string): Part => ({ id, title: id, pages: madeOf(id)!.pages });
const jpg = new Uint8Array(readFileSync('public/stories/hon/naka.jpg'));

describe('自分で選んだ話の1冊', () => {
  it('binds stories of both kinds, without their last pages, and lists them where they begin', async () => {
    const parts = ['otsuresama', 'tantou-fujiwara', 'chouji-no-naoshi'].map(part);
    const seen: number[] = [];
    const bytes = await bind({
      title: 'わたしの1冊', parts, upright: true, sheets: [jpg, jpg, jpg, jpg],
      fetchPdf: async (id) => readFileSync(`public/stories/hon/${id}.pdf`), onPart: (n) => seen.push(n),
    });
    const book = await PDFDocument.load(bytes);
    const { begins, all } = pagesOf(parts);
    expect(book.getPageCount()).toBe(all);
    expect(all).toBe(4 + parts.reduce((a, p) => a + p.pages - 1, 0));
    expect(begins[0]).toBe(5);
    expect(begins[1] - begins[0]).toBe(parts[0].pages - 1);
    expect(seen).toEqual([1, 2, 3]);
    expect(book.getTitle()).toBe('わたしの1冊');
    const outlines = book.catalog.lookup(PDFName.of('Outlines'), PDFDict);
    expect(String(outlines.get(PDFName.of('Count')))).toBe('3');
  });

  it('stops when a file is not the one the page was built with', async () => {
    const wrong = { ...part('otsuresama'), pages: 3 };
    await expect(bind({ title: 'x', parts: [wrong], upright: true, sheets: [jpg, jpg, jpg, jpg], fetchPdf: async () => readFileSync('public/stories/hon/otsuresama.pdf') })).rejects.toThrow('otsuresama');
  });

  it('cuts the cover into strips that keep their order, however many stories there are', () => {
    const most = HON.reduce((a, h) => a + h.stories.length, 0);
    for (let n = 1; n <= most; n++) {
      const cuts = strips(n);
      expect(cuts).toHaveLength(n + 1);
      expect([cuts[0], cuts[n]]).toEqual([{ top: 0, foot: 0 }, { top: 1, foot: 1 }]);
      for (let i = 1; i <= n; i++) {
        expect(cuts[i].top).toBeGreaterThan(cuts[i - 1].top);
        expect(cuts[i].foot).toBeGreaterThan(cuts[i - 1].foot);
      }
    }
  });

  it('gives the file a name every device takes', () => {
    expect(fileName('冬の/話:1')).toBe('冬の話1.pdf');
    expect(fileName(' ... ')).toBe('わたしの1冊.pdf');
  });
});
