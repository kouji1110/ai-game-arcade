import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { roomOf, type Stock } from '../src/lib/heya';
import { kanjiYear } from '../src/lib/kotoshi-days';
import { futariOf, openLetter, packLetter } from '../src/lib/kotoshi-futari';
import { LETTERS, chosen, deedsOf, voicesOf, type Deeds } from '../src/lib/kotoshi-no-kanji';
import { kanjiRow } from '../src/lib/rusu';
import { TOWNSPEOPLE } from '../src/lib/soudan';
import { drawnOf } from '../src/lib/soudan-bodies';

const { create } = createRequire(import.meta.url)('fontkitten') as { create: (data: Buffer) => { characterSet: number[] } };
const none: Deeds = { things: 1, half: 0, books: 0, games: 0, days: 0, lies: 0, lab: null, people: 0, years: 0, shots: 0, favs: 0, tools: 0, doors: 0, lost: 0, diary: 0, notes: 0, votes: { keep: 0, break: 0 } };
const each: Partial<Deeds>[] = [
  {}, { things: 9 }, { things: 9, notes: 2 }, { lost: 1 }, { night: 2 }, { dawn: 6 }, { lab: { right: 1, kame: 3 } }, { lab: { right: 3, kame: 1 } }, { lies: 2 }, { days: 5 }, { half: 12 }, { half: 1, open: '見本のえびに、歯の跡を見つけた人' }, { games: 2, game: '見本のえびに、歯の跡を見つけた人' }, { books: 9 },
  { years: 214 }, { people: 7 }, { shots: 4 }, { games: 86 }, { favs: 5 }, { tools: 4 }, { diary: 14 }, { votes: { keep: 0, break: 4 } }, { votes: { keep: 4, break: 1 } }, { doors: 300 },
];

describe('今年の漢字', () => {
  it('is given at the end of a year and in its first week', () => {
    expect(['2026-12-26', '2026-12-27', '2026-12-31', '2027-01-01', '2027-01-07', '2027-01-08'].map(kanjiYear)).toEqual([undefined, 2026, 2026, 2026, 2026, undefined]);
  });

  it('brings three letters by three people for anybody, each with a body, a reason and a letter of the brush', () => {
    const font = new Set(create(readFileSync('public/heya/fude.woff2')).characterSet);
    const came = new Set<string>();
    for (const some of each) {
      const v = voicesOf({ ...none, ...some });
      expect(v).toHaveLength(3);
      expect(new Set(v.map((x) => x.who)).size).toBe(3);
      expect(v[chosen(v)]).toBeDefined();
      for (const x of v) {
        came.add(x.kanji);
        expect(TOWNSPEOPLE.some((p) => p.id === x.who), x.who).toBe(true);
        expect(drawnOf(x.who), x.who).not.toBe('');
        expect(x.why.endsWith('から'), x.why).toBe(true);
        expect([...x.say].length, x.say).toBeLessThanOrEqual(44);
        expect(`${x.say}${x.why}`).not.toMatch(/undefined|null|NaN/);
        expect(font.has(x.kanji.codePointAt(0)!), x.kanji).toBe(true);
      }
    }
    // Nothing is cut into the brush that cannot come, and nothing comes that was not looked at here.
    expect([...came].toSorted()).toEqual([...LETTERS].toSorted());
  });

  it('counts what the browser holds, and is not thrown by nonsense', () => {
    const stock: Stock = { games: [], books: [], lives: [], cases: [], tools: [], films: [], diary: { id: 'nikki', href: '/', title: '', pic: '' }, lab: [] };
    const deeds = (kept: Record<string, string>) => {
      const read = (k: string) => kept[k] ?? null;
      return deedsOf(roomOf(stock, Object.keys(kept), read), 3, Object.keys(kept), read);
    };
    const d = deeds({
      'aga-lives': JSON.stringify({ mulu: { read: 40, seen: 41, at: Date.parse('2026-12-20T02:10:00+09:00') }, teru: { read: -1, seen: 9, at: 5 } }),
      'aga-notes': '[3,9]',
      'aga-machi': '["/a/","/b/"]',
      'aga-votes': '{"1-1":"break","2-1":"keep"}',
    });
    expect(d).toMatchObject({ things: 3, years: 40, night: 2, notes: 2, doors: 2, votes: { keep: 1, break: 1 } });
    expect(deeds({ 'aga-lives': '{', 'aga-notes': 'x', 'aga-otoshimono': '7', 'aga-votes': '[]' })).toMatchObject({ years: 0, notes: 0, lost: 0 });
  });

  it('is told once on the home page, to somebody who knows the town', () => {
    expect(kanjiRow(2026, 5, [])).toBeUndefined();
    expect(kanjiRow(undefined, 50, [])).toBeUndefined();
    expect(kanjiRow(2026, 6, [])?.told).toBe('kanji:2026');
    expect(kanjiRow(2026, 6, ['kanji:2026'])).toBeUndefined();
  });

  it('goes to a friend as numbers, and comes out with the same reason', () => {
    const title = '見本のえびに、歯の跡を見つけた人';
    const names = { idOf: (t: string) => (t === title ? 'ebi' : undefined), titleOf: (id: string) => (id === 'ebi' ? title : undefined) };
    for (const some of each) {
      const d = { ...none, ...some };
      for (const v of voicesOf(d)) expect(openLetter(packLetter(2026, v.kanji, d, names), names)).toEqual({ year: 2026, kanji: v.kanji, why: v.why });
    }
    // Nothing that somebody typed into a link is ever shown.
    for (const bad of ['', '2026', '2026.99.1', '2026.1', '2026.1.x', '2026.1.12345', '1999.1.3', '2026.1.-3', '2026.1.0', '2026.1.<b>']) expect(openLetter(bad, names), bad).toBeUndefined();
    expect(openLetter('2026.8.1.nanika', names)?.why).toBe('読みかけが1つあるから');
  });

  it('makes a word out of any two different letters', () => {
    const all = [...LETTERS];
    const words = all.flatMap((a) => all.filter((b) => b !== a).map((b) => futariOf(a, b)!));
    expect(words).toHaveLength(all.length * (all.length - 1));
    for (const w of words) expect([...w.means].length, w.means).toBeLessThanOrEqual(36);
    expect(futariOf('夜', '拾')).toEqual({ word: '夜拾', yomi: 'よるひろい', means: '夜中に落ちている物を放っておけないこと。' });
    expect(futariOf('夜', '夜')).toBeUndefined();
  });
});
