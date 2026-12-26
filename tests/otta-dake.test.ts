import { describe, expect, it } from 'vitest';
import * as L from '../public/play/otta-dake/logic.js';
import { STAGES, start, word } from '../public/play/otta-dake/stages.js';
import { PEOPLE } from '../public/play/otta-dake/people.js';
import { looks } from '../public/play/otta-dake/sheet.js';

const open = STAGES.filter((s) => !s.opens);

describe('折っただけです', () => {
  it('hides the same columns in every line, and opens them again one fold at a time', () => {
    const cells = L.paper(['会いたくない', 'こわくない']);
    const once = L.fold(L.flat(cells), 'cols', 3, 4)!;
    expect(L.read(cells, once)).toBe('会いたい/こわく');
    const twice = L.fold(once, 'rows', 1, 1)!;
    expect(L.read(cells, twice)).toBe('会いたい');
    expect(L.unfold(twice)).toEqual(once);
    expect(L.read(cells, L.unfold(L.unfold(twice)))).toBe('会いたくない/こわくない');
    expect(L.fold(L.flat(cells), 'cols', 0, 5)).toBeNull();
  });
  it('has a way for every paper within its folds, and an answer for everything that counts as right', () => {
    for (const [i, s] of open.entries()) {
      const end = s.way.reduce((a, w) => L.fold(a, ...(w as [string, number, number]))!, L.flat(s.cells));
      expect(end.log.length, `${i + 1}`).toBe(s.folds);
      expect(L.good(s, end), `${i + 1}`).toBe(true);
      const all = L.every(s.cells, s.folds);
      const words = new Set(all.map((x) => word(s, x)));
      for (const x of all.filter((x) => L.good(s, x))) expect(Object.keys(s.ok), `${i + 1}`).toContain(word(s, x));
      // Every other reading that somebody has a line for can really be folded, and is not the one asked for.
      for (const t of [...Object.keys(s.ok), ...Object.keys(s.also)]) expect(words.has(t), `${i + 1} ${t}`).toBe(true);
      expect(Object.keys(s.also).filter((t) => Object.hasOwn(s.ok, t))).toEqual([]);
      expect(L.good(s, L.flat(s.cells)), `${i + 1}`).toBe(false);
      // Never with fewer folds than allowed: the number on the screen is a clue.
      if (!['ごめんなさい'].some((t) => Object.hasOwn(s.ok, t))) expect(L.every(s.cells, s.folds - 1).some((x) => L.good(s, x)), `${i + 1}`).toBe(false);
    }
  });
  it('the last paper comes folded, reads well that way too, and says all of it once it is open', () => {
    const last = STAGES.at(-1)!;
    expect(last.opens).toBe(true);
    expect(word(last, start(last))).toBe('花へ/帰りません/もういやです/さがさないで/父');
    expect(Object.keys(last.ok)).toEqual([word(last, L.unfold(start(last)))]);
  });
  it('sums and roads are what they say', () => {
    expect(L.isTrue('32−27=5')).toBe(true);
    expect(L.isTrue('32−277=5')).toBe(false);
    expect(L.isTrue('3×=6')).toBe(false);
    const map = STAGES.find((s) => s.steps)!;
    expect(L.walk(map.cells)).toBe(25);
    expect(map.ask.join('')).toContain('25歩');
  });
  it('everybody has a face and a kind of paper', () => {
    for (const s of STAGES) {
      expect(PEOPLE).toContain(s.who);
      expect(looks).toContain(s.look);
      expect(s.ask.length).toBe(2);
    }
  });
  it('carries a paper of one’s own in a link, and nothing that is not one', () => {
    const lines = ['もう食べられません', 'ほんと'];
    const s = L.fold(L.flat(L.paper(lines)), 'cols', 0, 1)!;
    const got = L.unpack(L.pack(lines, s))!;
    expect(got).toMatchObject({ lines, folds: 1, answer: '食べられません/と' });
    expect(L.good(got, L.fold(L.flat(got.cells), 'cols', 0, 1)!)).toBe(true);
    for (const bad of ['', '%%', btoa('[]'), btoa(JSON.stringify([['a'.repeat(11)], '10', '0', 1])), btoa(JSON.stringify([['ab'], '11', '0', 1])), btoa(JSON.stringify([['ab'], '00', '0', 1]))]) expect(L.unpack(bad)).toBeNull();
  });
});
