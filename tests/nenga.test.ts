import { describe, expect, it } from 'vitest';
import { FLOCK, SHAPES, fileName, isFound, makeFlock, parseNames, seedFor, type ShapeId } from '../src/lib/nenga';

describe('羊2027匹の年賀状', () => {
  it.each(Object.keys(SHAPES) as ShapeId[])('%s: seats exactly 2027, clear of the words, with a big sheep among them', (shape) => {
    const { w, h, top, bottom } = SHAPES[shape];
    const { animals, odd, size } = makeFlock(shape, 5);
    expect(animals).toHaveLength(FLOCK);
    for (const a of animals) {
      expect(a.x).toBeGreaterThan(size * 0.3);
      expect(a.x).toBeLessThan(w - size * 0.3);
      expect(a.y).toBeGreaterThan(top);
      expect(a.y).toBeLessThan(h - bottom);
    }
    const wool = animals.filter((a) => a.tone === 'wool').length;
    expect(wool).toBeGreaterThan(FLOCK * 0.2);
    expect(animals[odd].tone).not.toBe('dark');
  });

  it('hides it elsewhere for each person, and in the same place for the same one', () => {
    const at = (name: string, turn = 1) => makeFlock('tate', seedFor(name, turn)).odd;
    expect(at('田中さん')).toBe(at('田中さん'));
    expect(new Set([at('田中さん'), at('おばあちゃん'), at('ゆうこ'), at('田中さん', 2)]).size).toBe(4);
  });

  it('knows when it is found', () => {
    const f = makeFlock('tate', 1);
    const o = f.animals[f.odd];
    expect(isFound(f, o.x + 5, o.y)).toBe(true);
    expect(isFound(f, o.x + f.size * 2, o.y)).toBe(false);
  });

  it('reads names one a line and makes safe file names', () => {
    expect(parseNames(' 田中さん \n\n田中さん\r\nゆうこ')).toEqual(['田中さん', 'ゆうこ']);
    expect(fileName('a/b: c')).toBe('nenga-2027-abc.png');
    expect(fileName('')).toBe('nenga-2027.png');
  });
});
