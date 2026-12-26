import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

type Pair = { food: string; from: number; to: number; k: number };
type Town = {
  cols: number;
  rows: number;
  n: number;
  start: number;
  solution: number[];
  unique: boolean;
  pairs?: Pair[];
  open: number[];
  kind: number[];
  wallR: number[];
  wallD: number[];
  oneR: number[];
  oneD: number[];
  effort: number;
  work: number;
  level?: number;
};
type Logic = {
  levelPuzzle(level: number, n: number): Town;
  dailyPuzzles(ymd: string): Town[];
  osuPuzzle(level: number, n?: number): Town;
  carry(p: Town, path: number[]): { state: string; left: number }[];
  tryMove(p: Town, path: number[], to: number): { ok: boolean; why?: string };
  solved(p: Town, path: number[]): boolean;
  stranded(p: Town, path: number[]): number[];
  hint(p: Town, path: number[]): { type: 'next'; cell: number } | { type: 'back'; keep: number };
  search(p: Town, o: object): { status: string; count: number };
  routes(p: Town, limit: number, pairs?: Pair[] | null, cap?: number): number;
};
const G = async () => {
  // @ts-expect-error a plain script that puts KairanLogic on globalThis
  await import('../public/play/kairanban/logic.js');
  return (globalThis as unknown as { KairanLogic: Logic }).KairanLogic;
};
const print = (p: Town) =>
  createHash('sha1')
    .update(JSON.stringify([p.cols, p.rows, p.open, p.kind, p.wallR, p.wallD, p.oneR, p.oneD, p.start, p.solution, p.effort, p.work]))
    .digest('hex')
    .slice(0, 12);

// 3×2の町。左上（0）から出て、1でおでんを受けとり、3軒のうちに4へ
const tiny = (): Town => ({
  cols: 3,
  rows: 2,
  n: 6,
  start: 0,
  solution: [0, 1, 2, 5, 4, 3],
  unique: false,
  pairs: [{ food: 'oden', from: 1, to: 4, k: 3 }],
  open: [1, 1, 1, 1, 1, 1],
  kind: [0, 0, 0, 0, 0, 0],
  wallR: [0, 0, 0, 0, 0, 0],
  wallD: [0, 0, 0, 0, 0, 0],
  oneR: [0, 0, 0, 0, 0, 0],
  oneD: [0, 0, 0, 0, 0, 0],
  effort: 0,
  work: 0,
});

describe('回覧板: 今日の町とどんどん遊ぶは、おすそわけを足す前と同じ', () => {
  // Taken from logic.js before 「おすそわけの日」 was written
  it('makes the same towns for the same level and day', async () => {
    const g = await G();
    const levels: [number, number, string][] = [
      [1, 0, 'd755844cb55a'],
      [2, 0, 'd22d94d292f5'],
      [4, 0, '65fbce025895'],
      [7, 0, 'c18f7d0955ea'],
      [10, 0, '3baad764b6d9'],
      [14, 0, 'd42b38592c46'],
      [18, 0, 'ec9bb4cccb53'],
      [23, 0, '5eded4dbfbd3'],
      [30, 0, '99515601ffa9'],
      [9, 2, 'cdd6888228e5'],
    ];
    for (const [level, n, want] of levels) expect(print(g.levelPuzzle(level, n)), `Lv.${level}-${n}`).toBe(want);
    const days: Record<string, string[]> = {
      '2026-12-25': ['76c28f44cff6', 'ebce3a3f2b37', '2bebd46dd534'],
      '2026-12-26': ['6d1eee64f1c8', '9b386ce67a13', 'd602c1e56436'],
      '2027-01-01': ['3adc6dcb4404', 'a2a8ee47aa03', '64a941b56e81'],
    };
    for (const [day, want] of Object.entries(days)) expect(g.dailyPuzzles(day).map(print), day).toEqual(want);
  });
});

describe('回覧板: おすそわけの日の決まり', () => {
  it('counts the houses left, and gives them back on the way back', async () => {
    const g = await G();
    const p = tiny();
    expect(g.carry(p, [0])).toEqual([{ state: 'wait', left: 3 }]);
    expect(g.carry(p, [0, 1])).toEqual([{ state: 'carry', left: 3 }]);
    expect(g.carry(p, [0, 1, 2, 5])).toEqual([{ state: 'carry', left: 1 }]);
    expect(g.carry(p, [0, 1, 2, 5, 4])).toEqual([{ state: 'done', left: 0 }]);
    expect(g.carry(p, [0, 1, 2])).toEqual([{ state: 'carry', left: 2 }]);
  });

  it('refuses the waiting house before the food is in hand, and every step once it is cold', async () => {
    const g = await G();
    const p = tiny();
    expect(g.tryMove(p, [0, 3], 4)).toMatchObject({ ok: false, why: 'yet' });
    const short = { ...tiny(), pairs: [{ food: 'oden', from: 1, to: 4, k: 2 }] };
    expect(g.carry(short, [0, 1, 2, 5])).toEqual([{ state: 'cold', left: 0 }]);
    expect(g.tryMove(short, [0, 1, 2, 5], 4)).toMatchObject({ ok: false, why: 'cold' });
    expect(g.stranded(short, [0, 1, 2, 5])).toEqual([4]);
    expect(g.solved(short, [0, 1, 2, 5, 4, 3])).toBe(false);
    expect(g.solved(p, [0, 1, 2, 5, 4, 3])).toBe(true);
    expect(g.search(short, { prefix: [0, 1, 2, 5] }).count).toBe(0);
  });

  it('teaches with a town the rule alone does not spoil', async () => {
    const g = await G();
    // @ts-expect-error a plain script that puts KairanFirst on globalThis
    await import('../public/play/kairanban/first.js');
    const t = (globalThis as unknown as { KairanFirst: { town(type: string): Town } }).KairanFirst.town('osusowake');
    expect(g.solved(t, t.solution)).toBe(true);
    for (let i = 1; i < t.solution.length; i++) expect(g.tryMove(t, t.solution.slice(0, i), t.solution[i]!).ok).toBe(true);
  });
});

describe('回覧板: おすそわけの日の町', () => {
  const levels = Array.from({ length: 16 }, (_, i) => i + 1);

  it('has one way round with the rule and several without, and needs every pair', async () => {
    const g = await G();
    for (const level of levels) {
      const p = g.osuPuzzle(level);
      const pairs = p.pairs!;
      expect(pairs.length, `Lv.${level}`).toBe(level < 5 ? 1 : 2);
      for (const q of pairs) {
        const i = p.solution.indexOf(q.from);
        const j = p.solution.indexOf(q.to);
        expect(j - i).toBeGreaterThanOrEqual(2);
        expect(j - i).toBe(q.k);
      }
      // both hands are full at some moment
      if (pairs.length === 2) {
        const at = pairs.map((q) => [p.solution.indexOf(q.from), p.solution.indexOf(q.to)] as const);
        expect(Math.max(at[0]![0], at[1]![0])).toBeLessThan(Math.min(at[0]![1], at[1]![1]));
        for (let i = 0; i < 2; i++) expect(g.routes(p, 2, [pairs[1 - i]!], 50000)).toBeGreaterThan(1);
      }
      expect(g.solved(p, p.solution)).toBe(true);
      expect(g.routes(p, 5, undefined, 100000), `Lv.${level} with`).toBe(1);
      expect(g.routes(p, 5, null, 100000), `Lv.${level} without`).toBeGreaterThanOrEqual(4);
    }
  });

  it('never hints into a dead end, wherever the walker has strayed', async () => {
    const g = await G();
    for (const level of [1, 3, 5, 8, 10, 14]) {
      const p = g.osuPuzzle(level);
      // a walker who takes the last open way every time
      const path = [p.start];
      for (;;) {
        const h = path[path.length - 1]!;
        const to = [p.cols, 1, -1, -p.cols].map((d) => h + d).find((c) => g.tryMove(p, path, c).ok);
        if (to === undefined) break;
        path.push(to);
      }
      for (let len = 1; len <= path.length; len++) {
        const part = path.slice(0, len);
        if (g.solved(p, part)) continue;
        const h = g.hint(p, part);
        const kept = h.type === 'back' ? part.slice(0, h.keep) : part;
        expect(g.search(p, { prefix: kept, cap: 200000 }).count, `Lv.${level} keep ${kept.length}`).toBeGreaterThan(0);
        if (h.type === 'next') expect(g.search(p, { prefix: [...kept, h.cell], cap: 200000 }).count).toBeGreaterThan(0);
      }
    }
  });

  it('is made quickly, and the same each time', async () => {
    const g = await G();
    expect(print(g.osuPuzzle(7))).toBe(print(g.osuPuzzle(7)));
    const at = performance.now();
    for (let level = 17; level <= 26; level++) g.osuPuzzle(level);
    expect((performance.now() - at) / 10).toBeLessThan(400);
  });
});
