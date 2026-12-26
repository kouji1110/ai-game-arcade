import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../public/play/tateyomi/index.html', import.meta.url), 'utf8');
type Letter = { who: string; ask: string; text: string; words: { w: string; width: number }[]; most?: number };
const LETTERS: Letter[] = new Function(`return ${html.match(/const LETTERS = (\[[^]*?\n {6}\]);/)![1]}`)();
const MIN = Number(html.match(/const MIN_W = (\d+)/)![1]);
const MAX = Number(html.match(/const MAX_W = (\d+)/)![1]);
/** Where a word stands when the letter is laid out `width` letters to a line. */
const at = (text: string, word: string, width: number) => {
  const [t, w] = [[...text], [...word]];
  return t.findIndex((_, p) => w.every((c, i) => t[p + i * width] === c));
};

describe('たてに読むと', () => {
  it('has fifteen letters, and each says its words down a column at one width', () => {
    expect(LETTERS).toHaveLength(15);
    for (const L of LETTERS)
      for (const { w, width } of L.words) {
        expect(width).toBeGreaterThanOrEqual(MIN);
        expect(width).toBeLessThan(L.most ?? MAX); // never at the start
        expect(at(L.text, w, width), w).toBeGreaterThanOrEqual(0);
        for (let q = MIN; q <= (L.most ?? MAX); q++) if (q !== width) expect(at(L.text, w, q), `${w} ${q}`).toBe(-1);
        expect(L.ask).toContain(`${[...w].length}文字`);
      }
  });

  it('pays for reading: who thinks of the word lays the letter out once, who tries every width needs many', () => {
    let tries = 0;
    for (const L of LETTERS)
      for (const { w, width } of L.words) {
        // The first two letters of the word, pressed one after the other, are `width` apart in the letter
        const p = at(L.text, w, width);
        expect([...L.text][p + width]).toBe([...w][1]);
        tries += (L.most ?? MAX) - width;
      }
    expect(tries / LETTERS.flatMap((L) => L.words).length).toBeGreaterThan(2);
    expect(html).toMatch(/gap >= MIN_W && gap <= mostOf\(letter\)/);
    expect(html).toContain("'1回で読めた。'");
  });

  it('does not tell by where it starts at which width the word stands', () => {
    // Several widths under the same start
    const under = new Map<number, Set<number>>();
    for (const L of LETTERS) for (const { width } of L.words) under.set(L.most ?? MAX, (under.get(L.most ?? MAX) ?? new Set()).add(width));
    for (const [most, widths] of under) expect(widths.size, String(most)).toBeGreaterThan(1);
  });

  it('opens what people have saved before there was a count', () => {
    expect(html).toContain("Array.isArray(saved.turns) ? saved.turns : []");
    const once = html.match(/const once = \(\) => (.*);/)![1];
    const count = (turns: unknown[]) => new Function('LETTERS', 'turns', `return ${once}`)(LETTERS, JSON.parse(JSON.stringify(turns)));
    const turns: number[] = [];
    turns[3] = 1; // the first three were read before there was a count; saving makes null of them
    turns[4] = 5;
    turns[6] = 2; // this letter has two words
    expect(count(turns)).toBe(2);
    expect(count([])).toBe(0);
  });

  it('lets who has read them all go on with the letters that came later', () => {
    const line = html.match(/const firstNew = (.*);/)![1];
    const first = (saved: unknown) => new Function('LETTERS', 'saved', `return (${line})(saved)`)(LETTERS, saved);
    expect(first({ cleared: true })).toBe(7); // there were eight
    expect(first({ cleared: true, of: 12 })).toBe(11);
    expect(first({ cleared: true, of: LETTERS.length })).toBe(0);
    expect(first(null)).toBe(0);
  });
});
