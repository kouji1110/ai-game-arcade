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
  it('has 86 levels, each solved in just the number of moves it says', () => {
    expect(CHAPTERS.map((c) => c.levels.length)).toEqual([8, 12, 14, 14, 12, 12, 14]);
    for (const c of CHAPTERS) c.levels.forEach((lv, i) => expect(solve(parse(lv.rows, lv.big))?.len, `${c.name} ${i + 1}`).toBe(lv.par));
    const all = CHAPTERS.flatMap((c) => c.levels.map((l) => l.rows.join('')));
    expect(new Set(all).size).toBe(86);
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
      const on = solve(L)!.moves.some((d) => {
        const r = slide(L, s, d) as Move & { paths?: number[][][] };
        s = r.next;
        return (r.paths ?? [r.path]).some((p) => p.length && lv.rows[p.at(-1)![1]!]![p.at(-1)![0]!] === 'm');
      });
      expect(on, `${c.name} ${i + 1}`).toBe(true);
    }));
  });

  it('slides two worn soaps together, and makes one large soap of them when one runs into the other', () => {
    const L = parse(['#######', '#Ss..G#', '#.....#', '#######']);
    const a = slide(L, begin(L), RIGHT) as unknown as { res: string; joined: boolean; next: { x: number; twin: number[] | null } };
    // The front one is stopped by the wall, on the dish; the other runs into it there: that is arriving.
    expect([a.res, a.joined, a.next.x, a.next.twin]).toEqual(['win', true, 5, null]);
    // Alone neither can use the dish, and the one that meets a drain is lost.
    const M = parse(['#######', '#S.G..#', '#s.x..#', '#######']);
    const b = slide(M, begin(M), RIGHT) as unknown as { res: string; fell: number[]; paths: number[][][] };
    expect([b.res, b.fell, b.paths[0]!.length]).toEqual(['fall', [1], 4]);
    // Once they are one, it passes over a drain and not through a gap.
    const N = parse(['########', '#sS.x=.#', '#o....G#', '########']);
    const c = slide(N, begin(N), LEFT)!;
    expect(c.next.x).toBe(1);
    expect(slide(N, c.next, RIGHT)!.next.x).toBe(4);
  });

  it('never lets two soaps become one inside a gap, where a large one could not be', () => {
    for (const lv of CHAPTERS[6]!.levels) {
      const L = parse(lv.rows) as unknown as { grid: string[][] };
      const seen = new Set<string>();
      const q = [begin(L)];
      while (q.length) {
        const s = q.pop()!;
        for (const d of [0, 1, 2, 3]) {
          const r = slide(L, s, d) as unknown as { res: string; joined?: boolean; next: State & { twin: number[] | null } } | null;
          if (!r || r.res !== 'stop' && r.res !== 'mat') continue;
          if (r.joined) expect(L.grid[r.next.y]![r.next.x]).not.toBe('=');
          const k = `${r.next.x},${r.next.y},${r.next.twin}`;
          if (!seen.has(k)) { seen.add(k); q.push(r.next); }
        }
      }
    }
  });
});
