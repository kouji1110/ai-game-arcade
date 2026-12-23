import { describe, expect, it } from 'vitest';
import { cleanSpecies } from './helpers/ichiman-names';
import { HUES, PLACE, SAYS, TAILS, isFit, mended, nameFor } from '../public/play/ichiman-nen/names.js';

/** Every name the island can give: a colour or a place (or nothing), a mark, an ending. */
const fronts = ['', 'クロ', 'シロ', 'ハイイロ', ...HUES.map(([, word]: [number, string]) => word), ...Object.values<string>(PLACE)];
const marks = Object.values<string[]>(SAYS).flat();
const tails = [...new Set(Object.values<string[]>(TAILS).flat())];

describe('names of the kinds in らくがきの、1万年後', () => {
  it('has no word that has to be refused whole', () => {
    expect([...marks, ...tails, ...fronts].filter((w) => w && !isFit(w))).toEqual([]);
  });

  it('refuses what two words say together', () => {
    expect(isFit('アナタチンボヒモ')).toBe(false);
    expect(['モリノッポボウ', 'ウミヒョロモジ', 'アナセイタカヒモ'].every(isFit)).toBe(true);
    // Hardly any combination is lost, so the names stay as varied as they were.
    const all = fronts.flatMap((f) => marks.flatMap((m) => tails.map((t) => f + m + t)));
    const refused = all.filter((n) => !isFit(n));
    expect(refused.length / all.length).toBeLessThan(0.02);
  });

  it('never gives a refused name, however the creature looks', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 3000; i++) expect(isFit(nameFor(cleanSpecies(i, rnd), { mass: 5, v: 0.5 }, new Set(), rnd))).toBe(true);
  });

  it('reads the names of islands made before with other words', () => {
    expect(mended('アナタチンボヒモ')).toBe('アナノビノビヒモ');
    expect(mended('モリに、タチンボエダ。')).toBe('モリに、ノビノビエダ。');
    expect(mended(undefined)).toBeUndefined();
  });
});
