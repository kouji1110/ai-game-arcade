import { describe, expect, it } from 'vitest';
import { STAGES, broken, daily, donors, fewest, flow, headStart, heart, inside, join, pair, place, scatter, turn, unplace, whole, why } from '../public/play/warete-kara/logic.js';

type Piece = { outline: [number, number][]; area: number; next: number[] };
const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10));
const all = [...STAGES, ...days.map((d) => daily(d))];

describe('割れてからの皿', () => {
  it('breaks a plate into pieces that fill it exactly, none too small to hold', () => {
    for (const s of all)
      for (const p of s.plates.map(broken)) {
        expect(p.pieces).toHaveLength(p.n);
        expect(Math.min(...p.pieces.map((q: Piece) => q.area))).toBeGreaterThan(0.04);
        // 皿の上の点は、どれか1つのかけらだけの中にある
        for (let i = 0; i < 40; i++) {
          const q: [number, number] = [Math.cos(i * 2.4) * 0.78 * Math.sqrt(i / 40), Math.sin(i * 2.4) * 0.7 * Math.sqrt(i / 40)];
          expect(p.pieces.filter((o: Piece) => inside(o.outline, q))).toHaveLength(1);
        }
        for (const q of p.pieces) expect(q.next.length).toBeGreaterThan(0);
      }
  });

  it('can always be mended in the fewest moves by joining neighbours', () => {
    for (const s of all) {
      const plates = s.plates.map(broken);
      const table = scatter(plates, { w: 2.5, h: 4.1, seed: 7 });
      let moves = 0;
      for (let p = pair(table); p; p = pair(table)) {
        const [a, g] = p;
        while (g.r !== a.r) turn(g, 1, heart(table, g) as [number, number]);
        [g.x, g.y] = [a.x + 0.03, a.y - 0.03];
        expect(join(table, g, 0.095)).toBeGreaterThan(0);
        moves++;
      }
      expect(whole(table)).toBe(true);
      expect(moves).toBeLessThanOrEqual(fewest(plates));
    }
  });

  it('does not join what stands the wrong way round, or a piece of the other plate', () => {
    const table = scatter(STAGES[3]!.plates.map(broken), { w: 3, h: 4, seed: 3 });
    const [a, g] = pair(table)!;
    g.r = (a.r + 1) % 8;
    [g.x, g.y] = [a.x, a.y];
    expect(join(table, g, 0.095)).toBe(0);
    const other = table.groups.find((o) => o.plate !== a.plate)!;
    [other.x, other.y, other.r] = [a.x, a.y, a.r];
    expect(join(table, other, 0.095)).toBe(0);
  });

  it('says why two pieces did not join, and says it truly', () => {
    for (const s of STAGES) {
      const table = scatter(s.plates.map(broken), { w: 3, h: 4, seed: 3 });
      const [a, g] = pair(table)!;
      table.groups = [a, g];
      while (g.r !== a.r) turn(g, 1, [0, 0]);
      [g.x, g.y] = [a.x + 0.15, a.y];
      expect(why(table, g, 0.095)?.kind).toBe('near');
      [g.x, g.y] = [a.x + 2.5, a.y];
      expect(why(table, g, 0.095)).toBeNull();
      // On its place, but turned about the crack they share.
      [g.x, g.y] = [a.x, a.y];
      const pieces = table.plates[a.plate]!.pieces as Piece[];
      const theirs = new Set(a.ids.flatMap((i: number) => pieces[i]!.outline.map(String)));
      const both = g.ids.flatMap((i: number) => pieces[i]!.outline.filter((v: [number, number]) => theirs.has(String(v))));
      const m = [0, 1].map((k) => both.reduce((sum: number, v: [number, number]) => sum + v[k]!, 0) / both.length) as [number, number];
      turn(g, 3, place(a, m) as [number, number]);
      expect(why(table, g, 0.095)?.kind).toBe('turn');
      const far = pieces.findIndex((_, i) => i !== a.ids[0] && !pieces[a.ids[0]!]!.next.includes(i));
      if (far < 0) continue;
      const h = { ...a, ids: [far], r: a.r };
      table.groups = [a, h];
      const [from, to] = [heart(table, h), heart(table, a)];
      [h.x, h.y] = [h.x + to[0]! - from[0]!, h.y + to[1]! - from[1]!];
      expect(why(table, h, 0.095)?.kind).toBe('other');
    }
  });

  it('turns about the finger', () => {
    const g = { plate: 0, ids: [0], x: 1, y: 2, r: 3 };
    const q = unplace(g, [1.4, 2.2]) as [number, number];
    turn(g, 1, [1.4, 2.2]);
    expect(g.r).toBe(4);
    expect(place(g, q)[0]).toBeCloseTo(1.4);
    expect(place(g, q)[1]).toBeCloseTo(2.2);
  });

  it('lets the gold reach every crack from wherever it is poured', () => {
    for (const s of STAGES) for (const p of s.plates.map(broken)) for (const at of [p.hit, [0.9, 0]]) expect(flow(p.cracks, at).far).toBeLessThan(6);
  });

  it('loses a piece where the plan says so and offers three other plates', () => {
    for (const s of all) {
      if (!s.plates.some((q) => 'lost' in q && q.lost)) continue;
      const p = s.plates.map(broken).find((q) => q.lost >= 0);
      expect(p).toBeTruthy();
      if (!p) continue;
      const d = donors(s, p.seed);
      expect(new Set(d).size).toBe(3);
      expect(d).not.toContain(p.art);
    }
    expect(new Set(days.slice(9, 19).map((d) => daily(d).plates[0]!.art)).size).toBe(10);
  });

  it('starts the two hardest plates with three pieces joined, nothing under them, on every shape of table', () => {
    for (const q of STAGES.filter((x) => x.given))
      for (const [w, h] of [[2.5, 4.1], [3, 4], [4.6, 2.7]] as const) {
        const table = scatter(q.plates.map(broken), { w, h, seed: 9 });
        const n = table.groups.length;
        expect(headStart(table, q.given!, w, h), `${q.id} ${w}×${h}`).toBe(2);
        expect(table.groups).toHaveLength(n - 2);
        const big = table.groups.find((g) => g.ids.length === 3)!;
        // They really lie edge to edge: nothing is left to join inside, and each has a neighbour among the others.
        for (const id of big.ids) expect(table.plates[0]!.pieces[id]!.next.some((j: number) => big.ids.includes(j))).toBe(true);
      }
  });
});
