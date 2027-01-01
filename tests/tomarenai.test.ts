import { describe, expect, it } from 'vitest';
import * as daily from '../public/play/tomarenai/kyou.js';
import { WEEKS as weekRows } from '../public/play/tomarenai/daily.js';
import * as data from '../public/play/tomarenai/levels.js';
import { tags, unseen } from '../public/play/tomarenai/draw.js';
import * as made from '../public/play/tomarenai/made.js';
import * as rules from '../public/play/tomarenai/rules.js';

type Level = { rows: string[]; big?: number; kit?: number; was?: number; par: number };
type State = { x: number; y: number; n: number; crates: number[]; plugs: number[] };
type Move = { res: string; path: number[][]; push: { plug: boolean } | null; next: State };
const CHAPTERS = data.CHAPTERS as unknown as { name: string; levels: Level[] }[];
const { parse, begin, slide, solve, moveOf } = rules as unknown as {
  parse: (rows: string[], big?: number, kit?: number | null) => object;
  begin: (l: object) => State;
  slide: (l: object, s: State, d: number, k?: number) => Move | null;
  moveOf: (m: number) => [number, number];
  solve: (l: object, from?: State) => { len: number; ways: number; moves: number[] } | null;
};
type Day = Level & { day: string; big: number; sunday?: boolean };
const WEEKS = weekRows as unknown as string[][];
const { FROM, lent, levelOf, monday, pieces, readDays, retrace, shift, today } = daily as unknown as {
  FROM: string;
  lent: (used: number, have: number[]) => number;
  levelOf: (ymd: string) => Day;
  monday: (ymd: string) => string;
  pieces: (days: object, mon: string) => number[];
  readDays: (raw: unknown) => Record<string, { n: number; p: string; k?: number }>;
  retrace: (lv: Day, p: string) => number[][][] | null;
  shift: (ymd: string, n: number) => string;
  today: (now?: number) => string;
};
const [RIGHT, LEFT, DOWN] = [0, 1, 2];

describe('石けんは止まれない: きょうの1面', () => {
  it('has a week for every row, each day solved in just the number of moves it says', () => {
    const seen = new Set(CHAPTERS.flatMap((c) => c.levels.map((l) => l.rows.join(''))));
    for (let i = 0; i < WEEKS.length * 7; i++) {
      const lv = levelOf(shift(FROM, i));
      expect(seen.has(lv.rows.join('')), lv.day).toBe(false);
      seen.add(lv.rows.join(''));
      const L = parse(lv.rows, lv.big, lv.kit);
      expect(solve(L)?.len, lv.day).toBe(lv.par);
      if (!lv.sunday) continue;
      // The heaviest of the week: long, and at least four of the six pieces make a difference.
      expect(lv.par, lv.day).toBeGreaterThan(6);
      const need = [0, 1, 2, 3, 4, 5].filter((k) => (solve(parse(lv.rows, 0, 63 & ~(1 << k)))?.len ?? 99) > lv.par);
      expect(need.length, lv.day).toBeGreaterThan(3);
    }
  });

  it('needs the wearing down from Monday to Friday: neither a soap that stays large nor one that is small from the start gets there as quickly', () => {
    for (let i = 0; i < WEEKS.length * 7; i++) {
      const lv = levelOf(shift(FROM, i));
      if (i % 7 > 4) continue;
      expect(lv.big, lv.day).toBeGreaterThan(0);
      for (const big of [0, 99]) expect(solve(parse(lv.rows, big))?.len ?? 99, lv.day).toBeGreaterThan(lv.par);
    }
  });

  it('names one new thing a move: the soap, the dish, then what lies on the board, and nothing twice', () => {
    const teach = unseen as unknown as (l: object, seen: string) => string[];
    const label = tags as unknown as (l: object, k: string, s: State) => string;
    const lv = levelOf('2027-01-07');
    const l = parse(lv.rows, lv.big);
    expect(teach(l, '')).toEqual(['S', 'G', '=', 'x', 'o']);
    expect(teach(l, 'SGo')).toEqual(['=', 'x']);
    for (const k of teach(l, '')) expect(label(l, k, begin(l)).match(/<text/g)).toHaveLength(1);
  });
  it('turns over at midnight in Japan and begins its weeks on Monday', () => {
    expect([today(Date.parse('2026-12-28T14:59:00Z')), today(Date.parse('2026-12-28T15:00:00Z'))]).toEqual(['2026-12-28', '2026-12-29']);
    expect([monday('2027-01-03'), monday('2027-01-04')]).toEqual(['2026-12-28', '2027-01-04']);
    expect(levelOf(shift(FROM, WEEKS.length * 7)).rows).toEqual(levelOf(FROM).rows);
  });

  it('counts the pieces of one week only, and never asks for more than there are', () => {
    const days = readDays({ '2026-12-27': { n: 5, p: '01' }, '2026-12-28': { n: 4, p: '0123' }, '2026-12-30': { n: 5, p: '0' }, '2027-01-02': { n: 5, p: 'x' }, nonsense: { n: 1, p: '0' }, '2027-01-03': { n: 6, k: 9, p: '1' } });
    expect(Object.keys(days)).toEqual(['2026-12-27', '2026-12-28', '2026-12-30', '2027-01-03']);
    expect(days['2027-01-03']!.k).toBeUndefined();
    expect(pieces(days, '2026-12-28')).toEqual([0, 2]);
    // Used Monday, Tuesday and Saturday; Tuesday and Saturday were borrowed.
    expect(lent(0b100011, pieces(days, '2026-12-28'))).toBe(2);
    expect(Object.keys(readDays({ '2027-01-03': { n: 9, p: 'a10f3' }, '2027-01-10': { n: 9, p: 'g1' } }))).toEqual(['2027-01-03']);
  });

  it('draws the way of before from the moves alone, and nothing when they do not arrive', () => {
    for (const day of ['2026-12-29', '2027-01-02', '2027-01-03']) {
      const lv = levelOf(day);
      const p = solve(parse(lv.rows, lv.big, lv.kit))!.moves.map((m) => `${'abcdef'[moveOf(m)[1]] ?? ''}${moveOf(m)[0]}`);
      expect(p.length).toBe(lv.par);
      const ways = retrace(lv, p.join(''))!;
      const [x, y] = ways[0]!.at(-1)!;
      expect(lv.rows[y!]![x!], day).toBe('G');
      expect(retrace(lv, p.slice(0, -1).join(''))).toBeNull();
    }
  });
});

describe('石けんは止まれない', () => {
  it('has 102 levels, each solved in just the number of moves it says', () => {
    expect(CHAPTERS.map((c) => c.levels.length)).toEqual([8, 12, 14, 14, 12, 12, 14, 16]);
    for (const c of CHAPTERS) c.levels.forEach((lv, i) => expect(solve(parse(lv.rows, lv.big, lv.kit))?.len, `${c.name} ${i + 1}`).toBe(lv.par));
    const all = CHAPTERS.flatMap((c) => c.levels.map((l) => l.rows.join('')));
    expect(new Set(all).size).toBe(102);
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
    CHAPTERS.slice(0, 7).forEach((c) => c.levels.forEach((lv, i) => {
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

  it('cannot be done without every one of the pieces a level of the last chapter gives', () => {
    for (const [i, lv] of CHAPTERS[7]!.levels.entries()) for (let k = 0; k < 6; k++) if (lv.kit! & (1 << k)) expect(solve(parse(lv.rows, 0, lv.kit! & ~(1 << k))), `${i + 1} ${k}`).toBeNull();
  });

  it('gives each piece its own work for one slide, and then it is gone', () => {
    const [MOON, FIRE, WATER, WOOD, GOLD, EARTH] = [0, 1, 2, 3, 4, 5];
    const go = (rows: string[], k: number) => { const L = parse(rows, 0, 63); return slide(L, begin(L), RIGHT, k)!; };
    const open = ['########', '#S.....#', '#......#', '#G.....#', '########'];
    const at = (m: Move) => [m.next.x, m.next.y];
    expect(at(go(open, MOON))).toEqual([2, 3]);
    expect(at(go(open, EARTH))).toEqual([3, 1]);
    expect([at(go(open, GOLD)), go(open, GOLD).next.crates]).toEqual([[6, 1], [9]]);
    const line = ['########', '#S.x=..#', '#..x..G#', '########'];
    expect(go(line, -1).res).toBe('fall');
    // Fire: over the drain, but not through the gap.
    expect(at(go(line, FIRE))).toEqual([3, 1]);
    // Water: in at one drain, out at the other, and on.
    expect(go(line, WATER).res).toBe('win');
    expect(at(go(['########', '#S.o.o.#', '#G.....#', '########'], WOOD))).toEqual([6, 1]);
    const L = parse(open, 0, 63);
    expect(slide(L, go(open, EARTH).next, RIGHT, EARTH)).toBeNull();
    // A piece the level does not give cannot be used.
    const M = parse(open, 0, 1 << MOON);
    expect(slide(M, begin(M), RIGHT, EARTH)).toBeNull();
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

describe('石けんは止まれない: 面を作る', () => {
  type Face = { cells: string; s: number; g: number; big: number; kit: number | null };
  const { FIRST, judge, longest, pack, put, rowsOf, unpack } = made as unknown as {
    FIRST: Face;
    judge: (f: Face, limit?: number) => { len: number; cut?: boolean; p?: string };
    longest: (f: Face, c: string) => { f: Face; len: number } | null;
    pack: (f: Face, n?: number, reply?: boolean) => string;
    put: (f: Face, p: number, c: string) => Face | string;
    rowsOf: (f: Face) => string[];
    unpack: (s: string) => { f: Face; n: number; reply: boolean } | null;
  };
  const faces = [FIRST, { ...FIRST, big: 6 }, { ...FIRST, kit: 63 }];

  it('carries a face, its moves and whether it is an answer in a short link', () => {
    for (const f of faces) {
      const code = pack(f, 12, true);
      expect(code.length).toBeLessThan(31);
      expect(unpack(code)).toEqual({ f, n: 12, reply: true });
      expect(unpack(code.slice(0, -1))).toBeNull();
    }
    for (const bad of ['', 'x', '-'.repeat(28), 'あ'.repeat(28)]) expect(unpack(bad)).toBeNull();
  });

  it('puts, takes away and refuses', () => {
    const one = put(FIRST, 0, 'm') as Face;
    expect(rowsOf(one)[1]).toBe('#m......#');
    expect(put(one, 0, 'm')).toEqual(FIRST);
    expect((put(one, 0, 'S') as Face).cells[0]).toBe('.');
    for (const [p, c] of [[FIRST.s, 'o'], [FIRST.g, '.'], [FIRST.g, 'S']] as const) expect(typeof put(FIRST, p, c)).toBe('string');
    expect(typeof put({ ...FIRST, kit: 1 }, 0, '*')).toBe('string');
    const full = [0, 1, 2].reduce((f, p) => put(f, p, 'b') as Face, FIRST);
    expect(typeof put(full, 3, 'b')).toBe('string');
  });

  it('counts the shortest way, and says when it gave up counting', () => {
    expect(judge(FIRST).len).toBe(3);
    expect(judge({ ...FIRST, kit: 9 }, 5)).toEqual({ len: 0, cut: true });
    expect(judge({ ...FIRST, cells: '.'.repeat(49) }).cut).toBe(false);
  });

  it('always makes the way longer when it is asked to', () => {
    let f = FIRST;
    for (const c of ['o', 'x', 'm']) {
      const next = longest(f, c)!;
      expect(next.len).toBeGreaterThan(judge(f).len);
      expect(judge(next.f).len).toBe(next.len);
      f = next.f;
    }
  });
});
