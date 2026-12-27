import { describe, expect, it } from 'vitest';
import * as data from '../public/play/tomarenai/levels.js';
import * as rules from '../public/play/tomarenai/rules.js';

type Level = { rows: string[]; big?: number; was?: number; par: number };
type State = { x: number; y: number; n: number; crates: number[]; plugs: number[] };
type Move = { res: string; path: number[][]; push: { plug: boolean } | null; next: State };
const CHAPTERS = data.CHAPTERS as unknown as { name: string; levels: Level[] }[];
const { parse, begin, slide, solve } = rules as unknown as {
  parse: (rows: string[], big?: number) => object;
  begin: (l: object) => State;
  slide: (l: object, s: State, d: number) => Move | null;
  solve: (l: object, from?: State) => { len: number; ways: number; moves: number[] } | null;
};
const [RIGHT, LEFT, DOWN] = [0, 1, 2];

describe('石けんは止まれない', () => {
  it('has 72 levels, each solved in just the number of moves it says', () => {
    expect(CHAPTERS.map((c) => c.levels.length)).toEqual([8, 12, 14, 14, 12, 12]);
    for (const c of CHAPTERS) c.levels.forEach((lv, i) => expect(solve(parse(lv.rows, lv.big))?.len, `${c.name} ${i + 1}`).toBe(lv.par));
    const all = CHAPTERS.flatMap((c) => c.levels.map((l) => l.rows.join('')));
    expect(new Set(all).size).toBe(72);
  });

  it('keeps the fifteen of the old game, so that their records find them', () => {
    const was = CHAPTERS.flatMap((c) => c.levels.flatMap((l) => l.was ?? [])).sort((a, b) => a - b);
    expect(was).toEqual(Array.from({ length: 15 }, (_, i) => i));
  });

  it('carries a large soap over a drain and stops it at a gap, and a small one the other way round', () => {
    const drain = ['#######', '#S.x..#', '#....G#', '#######'];
    const gap = ['#######', '#S.=..#', '#....G#', '#######'];
    const go = (rows: string[], big: number) => { const L = parse(rows, big); return slide(L, begin(L), RIGHT)!; };
    expect([go(drain, 1).res, go(drain, 1).next.x]).toEqual(['stop', 5]);
    expect(go(drain, 0).res).toBe('fall');
    expect(go(gap, 1).next.x).toBe(2);
    expect(go(gap, 0).next.x).toBe(5);
  });

  it('sends a yellow tub on its way, and a tub in a drain closes it', () => {
    const L = parse(['########', '#S.b.x.#', '#.....G#', '########']);
    const a = slide(L, begin(L), RIGHT)!;
    expect([a.next.x, a.push!.plug, a.next.crates[0]]).toEqual([2, true, -1]);
    expect(slide(L, a.next, RIGHT)!.next.x).toBe(6);
    // One that cannot go further is a wall.
    const M = parse(['#####', '#.Sb#', '#..G#', '#####']);
    expect(slide(M, begin(M), RIGHT)).toBeNull();
    expect(slide(M, begin(M), LEFT)!.next.x).toBe(1);
  });

  it('opens the dish only when all foam is gathered, and wins in passing', () => {
    const L = parse(['#######', '#S*.G.#', '#######']);
    expect(slide(L, begin(L), RIGHT)!.res).toBe('win');
    const M = parse(['######', '#S.G.#', '#....#', '#*...#', '######']);
    const s = slide(M, begin(M), RIGHT)!;
    expect([s.res, s.next.x]).toEqual(['stop', 4]);
    expect(slide(M, begin(M), DOWN)!.res).toBe('stop');
  });

  it('cannot be done in the new-soap chapters without the soap wearing down', () => {
    for (const lv of [...CHAPTERS[3]!.levels, ...CHAPTERS[5]!.levels]) {
      expect(lv.big).toBeGreaterThan(1);
      for (const big of [0, 99]) expect(solve(parse(lv.rows, big))?.len ?? 99).toBeGreaterThan(lv.par);
    }
  });

  it('uses a mat on the shortest way of every level that has one', () => {
    CHAPTERS.forEach((c) => c.levels.forEach((lv, i) => {
      if (!lv.rows.join('').includes('m')) return;
      const L = parse(lv.rows, lv.big);
      let s = begin(L);
      const res = solve(L)!.moves.map((d) => {
        const r = slide(L, s, d)!;
        s = r.next;
        return r.res;
      });
      expect(res, `${c.name} ${i + 1}`).toContain('mat');
    }));
  });
});
