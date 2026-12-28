import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fit, KINDS, kindOf, LINE_MAX, LINES_MAX, missing, mmOf, mmPerPx, rangesOf, sheetsOf, withWord, WORDS } from '../src/lib/nazori';

const css = (path: string) => readFileSync(`node_modules/@fontsource/${path}`, 'utf-8');
const ranges = (path: string) => [...css(path).matchAll(/unicode-range:([^;]*);/g)].flatMap((m) => rangesOf(m[1]!));

describe('sheetsOf', () => {
  it('makes one sheet of a line, without spaces and empty lines', () => {
    expect(sheetsOf(' はると \n\n山田　花子\n〜')).toEqual(['はると', '山田花子', '～']);
    expect(sheetsOf('')).toEqual([]);
  });
  it('cuts what is too long by letters, not by halves of them', () => {
    expect([...sheetsOf('𠮷'.repeat(30))[0]!]).toHaveLength(LINE_MAX);
    expect(sheetsOf('a\n'.repeat(50))).toHaveLength(LINES_MAX);
  });
});

describe('fit', () => {
  it('keeps the size asked for while there is room, and says when it had to shrink', () => {
    const per = mmPerPx(390);
    expect(fit('はると', 'tate', 13, 374, 720, per)).toEqual({ px: 13 / per, mm: 13, shrunk: false });
    const long = fit('おじいちゃんへ', 'yoko', 15, 374, 720, per);
    expect(long.shrunk).toBe(true);
    expect(long.px * 7).toBeLessThanOrEqual(374);
  });
  it('fits every sample on a small phone and on its own paper', () => {
    for (const k of KINDS) for (const [i, line] of sheetsOf(k.sample).entries()) {
      expect(fit(line, k.way, mmOf(k, k.mm, i), 304, 480, 0.16).px, line).toBeGreaterThan(50);
      expect([...line].length * k.mm, line).toBeLessThan(k.way === 'tate' ? k.h : k.w);
    }
  });
  it('writes the name on a のし袋 smaller than the word above it', () => {
    expect(mmOf(kindOf('noshi'), 15, 1)).toBe(12);
    expect(mmOf(kindOf('pochi'), 11, 1)).toBe(11);
  });
});

describe('words written often', () => {
  it('each fits its paper at the size given, and both hands have its letters', () => {
    for (const w of WORDS) {
      const k = kindOf(w.kind);
      expect([...w.text].length * w.mm, w.text).toBeLessThan(w.way === 'tate' ? k.h * 0.8 : k.w * 0.92);
      expect(w.mm, w.text).toBeLessThan(w.way === 'tate' ? k.w : k.h);
    }
    for (const path of ['yuji-syuku/index.css', 'klee-one/600.css']) expect(missing(WORDS.map((w) => w.text).join(''), ranges(path)), path).toEqual([]);
  });
  it('keeps the name under a word on a のし袋, and nothing from another paper', () => {
    const word = (t: string) => WORDS.find((w) => w.text === t)!;
    expect(withWord(word('内祝'), '御祝\n山田花子', 'noshi')).toBe('内祝\n山田花子');
    expect(withWord(word('内祝'), 'はると\nゆい', 'hashi')).toBe('内祝');
    expect(withWord(word('お年玉'), '御祝\n山田花子', 'noshi')).toBe('お年玉');
  });
});

describe('the two hands', () => {
  it('have the letters of names, the rare ones too, and own up to what is missing', () => {
    for (const path of ['yuji-syuku/index.css', 'klee-one/600.css']) {
      const has = ranges(path);
      expect(missing(KINDS.map((k) => k.sample).join('') + '髙﨑邉濵齋凜煌蓮翔陽葵璃々ーゃ～', has), path).toEqual([]);
      expect(missing('はる🐢', has), path).toEqual(['🐢']);
    }
  });
});
