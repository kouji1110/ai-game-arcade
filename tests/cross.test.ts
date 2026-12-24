import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { crossText, parseCross, runs, tiles } from '../src/lib/cross';

const body = readFileSync('src/content/stories/tate-wa-otto.md', 'utf8').split(/^---$/m)[2]!;
const weeks = parseCross(body);

describe('タテは夫、ヨコは妻', () => {
  it('gives every white square a word that has a clue', () => {
    expect(weeks).toHaveLength(5);
    for (const w of weeks) {
      expect(new Set(w.rows.map((r) => r.length)).size).toBe(1);
      const white = [...w.rows.join('')].flatMap((c, i) => (c === '#' ? [] : [i]));
      const told = new Set(w.words.flatMap((c) => c.cells));
      expect(white.filter((i) => !told.has(i)), w.name).toEqual([]);
    }
  });
  it('has a clue for every word, but for the two weeks in which one of them says nothing', () => {
    const missing = weeks.map((w) => runs(w.rows).filter((r) => !w.words.some((c) => c.way === r.way && c.word === r.word)).map((r) => `${r.way}${r.word}`));
    expect(missing[0]).toEqual([]);
    expect(missing[1]).toEqual([]);
    expect(missing[2]).toEqual(['ヨコワルカツタ', 'ヨコタイセツナ', 'ヨココタツダシ', 'ヨコマツテイル']);
    expect(missing[3]).toEqual(['タテタイセツナ', 'タテイマキキニ', 'タテモウヨイワ', 'タテカエルカラ']);
    expect(missing[4]).toEqual([]);
  });
  it('offers the letters of a word among ten, and gives no answer to the search page', () => {
    for (const c of weeks.flatMap((w) => w.words)) {
      const t = tiles(c.word);
      expect(t).toHaveLength(10);
      expect([...c.word].every((x) => t.includes(x))).toBe(true);
    }
    expect(crossText(body)).not.toMatch(/ワルカツタ|カエルカラ|^タテ \S+:/m);
  });
});
