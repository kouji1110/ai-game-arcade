import { describe, expect, it } from 'vitest';
import { LONGEST, REPLIES, SAMPLES, add, again, cut, lay, plain, textOf, usedOf } from '../src/lib/yokokujou/cut';
import { BLOCKS, GLYPHS, PAGE } from '../src/lib/yokokujou/paper';

const box = (b: (typeof BLOCKS)[number]) => {
  const n = [...b.t].length * b.z;
  return [b.x, b.y, b.x + (b.v ? b.z : n), b.y + (b.v ? n : b.z)] as const;
};
describe('the page that is cut up', () => {
  it('has every headline inside it, none over another, and nearly every hiragana', () => {
    for (const [i, b] of BLOCKS.entries()) {
      const [x0, y0, x1, y1] = box(b);
      expect(x0 >= 20 && y0 >= 160 && x1 <= PAGE.w - 20 && y1 <= PAGE.h - 8, b.t).toBe(true);
      for (const c of BLOCKS.slice(i + 1)) {
        const [a0, b0, a1, b1] = box(c);
        expect(x0 < a1 && a0 < x1 && y0 < b1 && b0 < y1, `${b.t} / ${c.t}`).toBe(false);
      }
    }
    const has = new Set(GLYPHS.map((g) => g.ch));
    expect([...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだでどばびぶべぼっゃゅょー'].filter((c) => !has.has(c))).toEqual([]);
  });
});
describe('cutting', () => {
  it('spells the text, and never takes one letter of the page twice', () => {
    for (const s of [...SAMPLES, ...REPLIES]) for (let turn = 0; turn < 7; turn += 1) {
      const pieces = cut(s.text, turn);
      expect(textOf(pieces)).toBe(s.text);
      const ids = pieces.flatMap((p) => (p.kind === 'page' ? p.ids : []));
      expect(usedOf(pieces).size).toBe(ids.length);
      expect(pieces.flatMap((p) => (p.kind === 'page' ? p.ids.map((id) => GLYPHS[id]!.ch) : [])).join('')).toBe(pieces.filter((p) => p.kind === 'page').map((p) => p.text).join(''));
    }
  });
  it('takes words that stand together in one strip, and goes to the flyers when the page has none left', () => {
    expect(cut('冷蔵庫のプリン').map((p) => p.text)).toEqual(['冷蔵庫', 'の', 'プリン']);
    expect(cut('鰻鰻').every((p) => p.kind === 'flyer')).toBe(true);
    expect(cut('怪怪怪').some((p) => p.kind === 'flyer')).toBe(true);
  });
  it('one press gives a piece another cutting, and the text stays', () => {
    let pieces = cut('冷蔵庫のプリン');
    pieces = again(pieces, 0);
    expect(pieces.slice(0, 3).map((p) => p.text)).toEqual(['冷', '蔵', '庫']);
    for (let i = 0; i < 12; i += 1) {
      const next = again(pieces, 3);
      expect(next[3]).not.toEqual(pieces[3]);
      expect(textOf(next)).toBe('冷蔵庫のプリン');
      pieces = next;
    }
    expect(textOf(add(pieces, 0))).toBe(`冷蔵庫のプリン${GLYPHS[0]!.ch}`);
  });
  it('keeps to the length, and sets everything inside the sheet', () => {
    expect([...plain('あ'.repeat(200))]).toHaveLength(LONGEST);
    expect(plain('ﾌﾟﾘﾝ!\r\n\n次')).toBe('プリン！\n次');
    for (const text of [...[...SAMPLES, ...REPLIES].map((s) => s.text), 'い'.repeat(80), '一', 'あ\nい\nう\nえ\nお\nか\nき\nく']) {
      const pieces = cut(text);
      const at = lay(pieces, 870, 830);
      expect(at).toHaveLength(pieces.filter((p) => p.kind === 'page' || p.kind === 'flyer').length);
      for (const a of at) expect(a.x - (a.n * a.z) / 2 > -30 && a.x + (a.n * a.z) / 2 < 900 && a.y > 0 && a.y < 830, text).toBe(true);
    }
  });
});
