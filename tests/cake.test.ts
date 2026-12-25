import { describe, expect, it } from 'vitest';
import {
  chord,
  clockMinutes,
  cutTurns,
  defaultState,
  fromQuery,
  MAX_N,
  MIN_N,
  parseCm,
  pieceTurns,
  polygonArea,
  rectMarks,
  rectPieces,
  shares,
  slipPercent,
  toQuery,
  type State,
} from '../src/lib/cake';
import { explain } from '../src/scripts/cake-draw';
import { berrySpot, drawTable, guessTurns, slices, turnAt } from '../src/scripts/cake-table';
import { captionOf, guessHeadline, headlineOf, unfair, whoseOf } from '../src/scripts/cake-words';

const room = { w: 390, h: 787, fit: { x: 10, y: 150, w: 370, h: 430 } };
const people = Array.from({ length: MAX_N - MIN_N + 1 }, (_, i) => MIN_N + i);
const rects = [
  [15, 15],
  [20, 10],
  [8, 33],
] as const;

describe('round cakes', () => {
  it('closes the circle when the chopstick is stepped round, birthday or not', () => {
    for (const n of people)
      for (const big of [false, true]) {
        // 弦の長さから、真ん中の角度を戻して足すと、ちょうど一周。
        const turned = pieceTurns(n, big).map((f) => {
          const half = Math.asin(chord(15, f) / 15);
          return f > 0.5 ? 2 * Math.PI - 2 * half : 2 * half;
        });
        expect(turned.reduce((s, v) => s + v, 0)).toBeCloseTo(2 * Math.PI, 9);
      }
  });
  it('gives the known lengths and clock times', () => {
    expect(chord(15, 1 / 5)).toBeCloseTo(8.817, 3);
    expect(chord(15, 1 / 2)).toBeCloseTo(15, 9);
    expect(clockMinutes(5, false)).toEqual([0, 12, 24, 36, 48].map((m) => expect.closeTo(m, 9)));
    expect(pieceTurns(4, true)[0]).toBeCloseTo(1.5 / 4.5, 9);
  });
});

describe('square and rectangular cakes', () => {
  it('cuts every piece to its share of the area, with marks on the rim', () => {
    for (const [a, b] of rects)
      for (const n of people)
        for (const big of [false, true]) {
          const total = shares(n, big).reduce((s, v) => s + v, 0);
          const pieces = rectPieces(a, b, n, big);
          pieces.forEach((p, i) => expect(p.area).toBeCloseTo((a * b * shares(n, big)[i]!) / total, 6));
          expect(pieces.reduce((s, p) => s + p.rim, 0)).toBeCloseTo(2 * (a + b), 6);
          const marks = rectMarks(a, b, n, big);
          expect(marks).toHaveLength(cutTurns(n, big).length);
          for (const m of marks) {
            expect(m.x === 0 || m.y === 0 || Math.abs(m.x - a) < 1e-9 || Math.abs(m.y - b) < 1e-9).toBe(true);
            expect(m.dist).toBeGreaterThanOrEqual(0);
            expect(m.dist).toBeLessThan(m.side % 2 ? b : a);
          }
        }
  });
  it('gives a square the same side cream too', () => {
    for (const n of people) for (const p of rectPieces(15, 15, n, false)) expect(p.rim).toBeCloseTo(60 / n, 6);
    expect(polygonArea([[0, 0], [2, 0], [2, 3], [0, 3]])).toBe(6);
  });
});

describe('a mark that is 5mm off', () => {
  const s = (over: Partial<State>): State => ({ ...defaultState(), ...over });
  it('changes a neighbouring piece by the stated share', () => {
    expect(slipPercent(s({}))).toBeCloseTo((0.5 / (Math.PI * 15)) * 5 * 100, 9);
    // 正方形15cm・5人: 底辺0.5cm×高さ7.5cm÷2 は、45cm² の約4.2%
    expect(slipPercent(s({ shape: 'square' }))).toBeCloseTo(((0.5 * 7.5) / 2 / 45) * 100, 9);
  });
});

describe('the link', () => {
  it('carries the cake and the people, and ignores nonsense', () => {
    for (const state of [{ ...defaultState(), d: 18, n: 7 }, { ...defaultState(), shape: 'square' as const, a: 20, b: 10, big: true }]) {
      expect(fromQuery(toQuery(state))).toEqual(state);
    }
    expect(fromQuery('s=r999&n=40')).toEqual(defaultState());
    expect(parseCm('１５')).toBe(15);
    expect(parseCm('abc')).toBeNull();
  });
});

describe('the picture and words', () => {
  it('draws and explains every case without a broken number', () => {
    for (const shape of ['round', 'square'] as const)
      for (const n of people)
        for (const big of [false, true])
          for (const [a, b] of rects) {
            const state = { ...defaultState(), shape, a, b, n, big, d: b };
            const pictures = [0, 0.6, 1, 1.4, 2, 2.5, 3, 3.5, 4].map((t) => drawTable(state, t, room)).join('');
            const all = pictures + headlineOf(state) + whoseOf(state) + [0, 1, 2, 3, 4].map((t) => captionOf(state, t)).join('') + Object.values(explain(state)).join('');
            expect(all).not.toMatch(/NaN|undefined|Infinity/);
            expect(drawTable(state, 0, room).match(/data-plate=/g)).toHaveLength(n);
          }
  });
});

describe('the table', () => {
  const area = (list: { points: [number, number][] }[]) => list.reduce((sum, p) => sum + polygonArea(p.points), 0);

  it('serves the whole cake, in equal pieces, with the strawberry clear of the cuts', () => {
    for (const n of people) {
      const list = slices({ ...defaultState(), n });
      expect(area(list)).toBeCloseTo(Math.PI * 7.5 ** 2, -0.5);
      expect(new Set(list.map((p) => polygonArea(p.points).toFixed(1))).size).toBeLessThanOrEqual(n > 6 ? 2 : 1);
      if (n <= 8) for (const p of list) expect(berrySpot(p, 1.27)).not.toBeNull();
    }
  });

  it('reads a press on the cake as a place on its rim, and a press on the cloth as nothing', () => {
    const s = defaultState();
    const [x, y] = [10 + 185, 150 + 215];
    expect(turnAt(s, room, x, y - 120)).toBeCloseTo(0, 2);
    expect(turnAt(s, room, x + 120, y)!).toBeCloseTo(0.25, 1);
    expect(turnAt(s, room, 12, 160)).toBeNull();
  });

  it('says how unfair a cake cut by eye is', () => {
    expect(guessTurns([0.9, 0.1, 0.5]).map((p) => Number(p.f.toFixed(3)))).toEqual([0.4, 0.4, 0.2]);
    expect(unfair([0.9, 0.1, 0.5])).toBeCloseTo(2);
    expect(guessHeadline(3, [0.9, 0.1, 0.5], true)).toContain('2倍');
    expect(guessHeadline(4, [0, 0.25, 0.5, 0.76], true)).toContain('同じ');
  });
});
