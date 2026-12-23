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
import { drawCake, explain } from '../src/scripts/cake-draw';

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
            const all = drawCake(state).body + drawCake(state, true).body + Object.values(explain(state)).join('');
            expect(all).not.toMatch(/NaN|undefined|Infinity/);
            expect(drawCake(state).body.match(/class="ck-badge"/g)).toHaveLength(n);
          }
  });
});
