import { describe, expect, it } from 'vitest';
import * as L from '../public/play/otta-dake/logic.js';
import { STAGES, start, word } from '../public/play/otta-dake/stages.js';
import { MORE } from '../public/play/otta-dake/toshi.js';
import { PEOPLE } from '../public/play/otta-dake/people.js';
import { URA, asked, fits, most, mostBack, packUra, said, span, split, unpackUra, uraOf, ways } from '../public/play/otta-dake/ura.js';
import { looks } from '../public/play/otta-dake/sheet.js';

type Then = { ask: string[]; ok: Record<string, string[]>; way: [string, number, number][]; opens?: boolean; who?: string };
type Paper = (typeof STAGES)[number] & { mirror?: boolean; square?: boolean; swap?: Record<string, string>; then?: Then };
const open = [...STAGES.filter((s) => !s.opens), ...MORE] as unknown as Paper[];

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
  it('the seven of the end of the year: what is used twice, read from both sides, or across and down', () => {
    expect(STAGES).toHaveLength(16); // the records of the first pack hold numbers: new papers go into toshi.js
    expect(MORE).toHaveLength(7);
    const more = MORE as unknown as Paper[];
    const twice = more.filter((s) => s.then);
    expect(twice).toHaveLength(2);
    for (const s of twice) {
      const then = s.then!;
      const end = then.way.reduce((a, w) => L.fold(a, ...w)!, L.flat(s.cells));
      expect(L.good({ ...s, ...then }, end)).toBe(true);
      if (then.opens) continue;
      // What is right on the other day has an answer of its own.
      const both = [...Object.keys(s.ok), ...Object.keys(then.ok)];
      expect(Object.keys(s.swap!).sort()).toEqual(both.sort());
      expect(both.filter((t) => Object.hasOwn(s.also, t))).toEqual([]);
    }
    // Everything that is the same from both sides (more than one letter wide), or across and down, counts as right.
    const same = more.find((s) => s.mirror)!;
    const lines = (s: Paper, x: ReturnType<typeof L.flat>) => L.see(s.cells, x).map((r: string[]) => r.join(''));
    const round = L.every(same.cells, same.folds).filter((x) => lines(same, x)[0]!.length > 1 && lines(same, x).every((l: string) => l === L.mirror(l)));
    expect([...new Set(round.map((x) => word(same, x)))].sort()).toEqual(Object.keys(same.ok).sort());
    const cross = more.find((s) => s.square)!;
    const three = L.every(cross.cells, cross.folds).filter((x) => lines(cross, x).length > 2 && L.turn(L.see(cross.cells, x)).map((r: string[]) => r.join('')).join('/') === lines(cross, x).join('/'));
    expect(three.map((x) => word(cross, x))).toEqual(Object.keys(cross.ok));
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
    for (const s of [...STAGES, ...MORE] as unknown as Paper[]) {
      expect(PEOPLE).toContain(s.who);
      if (s.then) expect(PEOPLE).toContain(s.then.who ?? s.who);
      if (s.then) expect(s.then.ask.length).toBe(2);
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
  it('the twelve written on the back of something: a fold covers the front with the back, the same width in every line', () => {
    expect(URA).toHaveLength(12); // the records hold numbers
    expect(said(URA[0]!, [0, 2])).toBe('ごはんある');
    expect(said(URA[0]!, [2, 0])).toBe('たまらない');
    for (const [i, s] of URA.entries()) {
      const name = `${i + 1}`;
      expect(PEOPLE).toContain(s.who);
      expect(new Set([...s.front, ...s.back2].map((l) => l.length)).size === 1 || s.updown, name).toBe(true);
      expect(s.front.length, name).toBe(s.back2.length);
      expect(most(s, 0), name).toBe(Math.floor(span(s) / 2));
      const all = ways(s);
      // One way to fold it as asked, the one the hint shows; every other reading with a line of its own can be folded.
      for (const leg of s.then ? [0, 1] : [0]) {
        const now = asked(s, leg);
        expect(all.filter((w) => fits(now, w)).map((w) => said(s, w)), name).toEqual([said(s, now.way)]);
        expect(Object.keys(now.ok), name).toEqual([said(s, now.way)]);
      }
      // What was asked the other time has an answer of its own.
      if (s.then) expect([said(s, s.then.way), said(s, s.way)].every((t) => Object.hasOwn(s.swap!, t)), name).toBe(true);
      for (const t of Object.keys(s.also)) expect(all.some((w) => said(s, w) === t) && !Object.hasOwn(s.ok, t), `${name} ${t}`).toBe(true);
      if (s.sums) for (const l of [...s.lines, ...s.ura]) expect(L.isTrue(l), l).toBe(false);
    }
  });
  it('carries a paper with a back in a link: the words are cut in two, and the rest is written round them', () => {
    expect(split('おこってない', 2)).toEqual({ front: 'おこって', back: 'ない', roomFront: 4, roomBack: 6 });
    const s = uraOf('おこっています。', 'ないしょの話です', 2);
    expect(Object.keys(s.ok)).toEqual(['おこってない']);
    expect(ways(s).filter((w) => fits(s, w))).toEqual([[0, 2]]);
    expect(unpackUra(packUra('おこっています。', 'ないしょの話です', 2))).toEqual(s);
    for (let n = 3; n <= 8; n += 1) expect(mostBack('あ'.repeat(n))).toBeGreaterThan(0);
    const raw = (v: unknown) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(v))));
    for (const bad of ['', '%%', raw([]), raw(['あ', 'い']), raw(['あいう', 'えおか', 2]), raw(['あいう', 'えおか', 0]), raw(['あ'.repeat(11), 'い', 1]), raw(['　　　', 'あいう', 1])]) expect(unpackUra(bad)).toBeNull();
  });
});
