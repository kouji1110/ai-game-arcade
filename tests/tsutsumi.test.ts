import { describe, expect, it } from 'vitest';
import {
  BOXES,
  PAPERS,
  around,
  defaultState,
  diagonal,
  diagonalSide,
  flatPose,
  fromQuery,
  margins,
  paperOf,
  parseCm,
  patch,
  poses,
  ribbon,
  shortBy,
  smallestDiagonal,
  smallestStraight,
  solve,
  straight,
  toQuery,
  width,
  type Box,
  type Paper,
} from '../src/lib/tsutsumi';
import { clip, diagonalPieces, drawDesk, phases, shortJob, straightPieces, type Piece } from '../src/scripts/tsutsumi-scene';

const sheet = (p: number, q: number): Paper => ({ kind: 'sheet', p, q });
const roll = (w: number): Paper => ({ kind: 'roll', w });
const box = (x: number, y: number, z: number): Box => ({ x, y, z });

/**
 * ななめ包みを点で確かめる。箱を基準にすると紙は |x|+|y| <= S/√2 のひし形で、
 * 側面の点は展開した外側へ、裏の点は向かいの辺を折り返した先へ写る。
 */
function covered(a: number, b: number, h: number, S: number): boolean {
  const D = S / Math.SQRT2;
  const onPaper = (x: number, y: number) => Math.abs(x) + Math.abs(y) <= D + 1e-9;
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const s = i / N - 0.5;
    for (let j = 0; j <= N; j++) {
      const z = (h * j) / N;
      // 4つの側面
      if (!onPaper(s * a, b / 2 + z) || !onPaper(s * a, -b / 2 - z)) return false;
      if (!onPaper(a / 2 + z, s * b) || !onPaper(-a / 2 - z, s * b)) return false;
      // 裏の面は、4枚のどれか1枚がかかればよい
      const x = s * a;
      const y = (j / N - 0.5) * b;
      const flaps =
        onPaper(x, b + h - y) || onPaper(x, -b - h - y) || onPaper(a + h - x, y) || onPaper(-a - h - x, y);
      if (!flaps) return false;
    }
  }
  return true;
}

describe('the diagonal wrap', () => {
  it.each([
    [20, 20, 4],
    [33, 20, 12],
    [15, 11, 2],
    [11, 11, 11],
    [30, 5, 5],
    [40, 30, 1],
  ])('covers %i×%i×%i exactly at the computed side, not a little smaller', (a, b, h) => {
    const { exact } = diagonalSide(a, b, h);
    expect(covered(a, b, h, exact)).toBe(true);
    expect(covered(a, b, h, exact - 0.1)).toBe(false);
  });
  it('wraps a 20×20×4 box in a square that the ordinary way cannot use', () => {
    expect(straight(box(20, 20, 4), sheet(35, 35))).toBeNull();
    expect(diagonal(box(20, 20, 4), sheet(35, 35))).toMatchObject({ tier: 'girigiri', S: 35 });
    expect(diagonal(box(20, 20, 4), sheet(34.5, 90))).toBeNull();
    expect(diagonal(box(20, 20, 4), sheet(60, 37))).toMatchObject({ tier: 'yoyu', S: 37, W: 60, H: 37 });
  });
  it('cuts a length off a roll', () => {
    expect(diagonal(box(20, 20, 4), roll(50))).toMatchObject({ cut: 37, S: 37, W: 37, H: 50 });
    expect(diagonal(box(20, 20, 4), roll(30))).toBeNull();
  });
});

describe('the ordinary wrap', () => {
  it('knows how much paper it needs', () => {
    expect(around(20, 4)).toEqual({ min: 49.5, comfy: 51 });
    expect(width(20, 4)).toEqual({ min: 25, comfy: 25 });
    expect(width(15, 9)).toEqual({ min: 25, comfy: 27 });
    expect(smallestStraight(box(20, 20, 4))).toEqual({ L: 49.5, U: 25 });
  });
  it('puts the biggest face down and turns the sheet either way', () => {
    const one = straight(box(2, 15, 11), sheet(42, 29.7))!;
    expect(one).toMatchObject({ h: 2, tier: 'yoyu', cut: null });
    expect(straight(box(2, 15, 11), sheet(29.7, 42))).toMatchObject({ h: 2, L: one.L, U: one.U });
    expect(one.L).toBeGreaterThanOrEqual(around(one.b, one.h).comfy);
    expect(one.U).toBeGreaterThanOrEqual(width(one.a, one.h).comfy);
  });
  it('says ぎりぎり between the minimum and the comfortable size', () => {
    expect(straight(box(20, 20, 4), sheet(50, 25))).toMatchObject({ tier: 'girigiri', L: 50, U: 25 });
  });
  it('tells how long to cut a roll', () => {
    const s = straight(box(20, 20, 4), roll(50))!;
    expect(s.cut).not.toBeNull();
    expect([s.W, s.H]).toContain(50);
    expect(straight(box(33, 20, 12), roll(20))).toBeNull();
  });
});

describe('solve', () => {
  it('prefers the ordinary way when both are comfortable', () => {
    const r = solve(box(15, 11, 2), sheet(54, 40));
    expect(r.diagonal?.tier).toBe('yoyu');
    expect(r.best?.method).toBe('straight');
  });
  it('takes the comfortable diagonal over a tight ordinary way', () => {
    const r = solve(box(20, 20, 4), sheet(50, 37));
    expect(r.straight?.tier).toBe('girigiri');
    expect(r.best?.method).toBe('diagonal');
  });
  it('offers a strip of other paper when the length is a little short', () => {
    const r = solve(box(20, 20, 4), sheet(44, 26));
    expect(r.straight).toBeNull();
    expect(r.diagonal).toBeNull();
    expect(r.best).toMatchObject({ method: 'patch', gap: 4, strip: { across: 7, along: 28 } });
    expect(patch(box(20, 20, 4), sheet(29, 26))).toBeNull();
  });
  it('says how short it is when nothing works', () => {
    const r = solve(box(20, 20, 4), sheet(29.7, 21));
    expect(r.best).toBeNull();
    expect(shortBy(box(20, 20, 4), sheet(29.7, 21))).toBe(14);
    expect(smallestDiagonal(box(20, 20, 4))).toBe(35);
    const need = smallestStraight(box(20, 20, 4));
    expect(solve(box(20, 20, 4), sheet(need.L, need.U)).best?.method).toBe('straight');
    expect(solve(box(20, 20, 4), sheet(35, 35)).best?.method).toBe('diagonal');
  });
  it('keeps every plan inside the paper, for the listed boxes and papers', () => {
    for (const { box: b } of BOXES) {
      for (const { paper } of PAPERS) {
        const r = solve(b, paper);
        for (const plan of [r.straight, r.diagonal, r.patch]) {
          if (!plan) continue;
          const [w, h] = plan.method === 'diagonal' ? [plan.S, plan.S] : [plan.L, plan.U];
          expect(w).toBeLessThanOrEqual(plan.W);
          expect(h).toBeLessThanOrEqual(plan.H);
          const m = margins(plan);
          expect(m.side).toBeGreaterThan(0);
          expect(m.end).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('numbers and links', () => {
  it('tries six ways round, lowest first', () => {
    expect(poses(box(3, 1, 2))).toHaveLength(6);
    expect(poses(box(3, 1, 2))[0]).toEqual({ a: 3, b: 2, h: 1 });
    expect(flatPose(box(3, 1, 2))).toEqual({ a: 3, b: 2, h: 1 });
  });
  it('gives a ribbon length with room for the bow', () => {
    expect(ribbon(box(20, 20, 4))).toBe(160);
    expect(ribbon(box(4, 20, 20))).toBe(160);
  });
  it('reads full-width digits and refuses the rest', () => {
    expect(parseCm('２０')).toBe(20);
    expect(parseCm(' ２９．７ｃｍ')).toBe(29.7);
    for (const bad of ['', '0', '101', 'abc', '-3', '1e2', '2..3']) expect(parseCm(bad)).toBeNull();
  });
  it('round-trips through a link and ignores nonsense', () => {
    const state = { ...defaultState(), box: box(33, 20, 12), kind: 'roll' as const, w: 70, way: 'diagonal' as const };
    expect(fromQuery(toQuery(state))).toMatchObject({ box: state.box, kind: 'roll', w: 70, way: 'diagonal' });
    const sheetState = { ...defaultState(), p: 29.7, q: 21 };
    expect(fromQuery(`?${toQuery(sheetState)}`)).toEqual(sheetState);
    expect(paperOf(sheetState)).toEqual(sheet(29.7, 21));
    expect(fromQuery('box=1x2&paper=axb&roll=999&way=x')).toEqual(defaultState());
  });
});

describe('the paper on the desk', () => {
  const view = { w: 390, h: 700, fit: { x: 20, y: 160, w: 350, h: 340 } };
  const every = (count: number) => Array.from({ length: count * 4 + 1 }, (_, i) => i / 4);
  const cases = [
    [box(20, 20, 4), sheet(38, 38), 'diagonal'],
    [box(15, 11, 2), sheet(54, 40), 'straight'],
    [box(20, 20, 4), sheet(44, 26), 'patch'],
    [box(30, 4, 4), sheet(34, 34), 'diagonal'],
    [box(40, 30, 1), roll(70), 'straight'],
  ] as const;

  it.each(cases)('draws every moment of wrapping %o in %o', (b, paper, method) => {
    const plan = solve(b, paper).best!;
    expect(plan.method).toBe(method);
    for (const t of every(phases(plan).length)) expect(drawDesk(plan, t, view)).not.toMatch(/NaN|Infinity|undefined/);
  });

  it.each([[box(20, 20, 4), sheet(29.7, 21)], [box(90, 90, 40), roll(20)], [box(33, 20, 12), sheet(5, 5)]])('shows how far too little paper goes: %o in %o', (b, paper) => {
    const job = shortJob(b, paper);
    expect(phases(job).some((p) => p.id === 'ribbon')).toBe(false);
    for (const t of every(phases(job).length)) expect(drawDesk(job, t, view)).not.toMatch(/NaN|Infinity|undefined/);
  });

  /** Folding moves the paper, it never stretches it: on every flat bit the sides stay as long as they were. */
  const rigid = (pieces: Piece[]) => {
    for (const { shape, at } of pieces) {
      shape.forEach((p, i) => {
        const q = shape[(i + 1) % shape.length]!;
        const [v, w] = [at(p[0], p[1]), at(q[0], q[1])];
        expect(Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2])).toBeCloseTo(Math.hypot(p[0] - q[0], p[1] - q[1]), 5);
      });
    }
  };
  const lay = (p: { under: Piece[]; over: Piece[] }) => [...p.under, ...p.over].filter((x) => x.shape.length > 2);
  const surface = (pieces: Piece[]) =>
    pieces.reduce((sum, { shape }) => sum + Math.abs(shape.reduce((s, p, i) => s + p[0] * shape[(i + 1) % shape.length]![1] - shape[(i + 1) % shape.length]![0] * p[1], 0) / 2), 0);

  it('neither loses nor stretches paper, flat or folded', () => {
    const s = straight(box(20, 14, 6), sheet(60, 40))!;
    const d = diagonal(box(20, 14, 6), sheet(40, 40))!;
    const flat = [lay(straightPieces(s, {})), lay(diagonalPieces(d, {}))];
    const done = [
      lay(straightPieces(s, { left: 1, right: 1, sides: 1, down: 1, up: 1 })),
      lay(diagonalPieces(d, { near: 1, left: 1, right: 1, far: 1 })),
    ];
    expect(surface(flat[0]!)).toBeCloseTo(s.L * s.U, 5);
    expect(surface(done[0]!)).toBeCloseTo(s.L * s.U, 5);
    expect(surface(flat[1]!)).toBeCloseTo(d.S * d.S, 5);
    expect(surface(done[1]!)).toBeCloseTo(d.S * d.S, 5);
    [...flat, ...done].forEach(rigid);
  });

  it('cuts a shape by a line', () => {
    expect(clip([[0, 0], [2, 0], [2, 2], [0, 2]], 1, 0, 1)).toEqual([[0, 0], [1, 0], [1, 2], [0, 2]]);
  });
});
