/**
 * Two wires of the same length on a floor whose board lines are `GAP` apart (Buffon's noodle). Every place where
 * a wire crosses a line is counted; on average that is 2 × length ÷ (π × gap), whatever the shape.
 * A wire is a chain of points in centimetres. Bending it never changes the length of any piece.
 */
import type { Rnd } from './rng';

export type Point = readonly [number, number];
export type Wire = readonly Point[];

export const GAP = 10;
export const LONG = 30;
/** Drops for the two counts side by side. */
export const DROPS = 1000;
/** Drops for measuring a length: the answer is then nearly always within 3%. */
export const MEASURE = 3000;

export const lengthOf = (w: Wire): number => w.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - w[i]![0], p[1] - w[i]![1]), 0);
/** The same shape, `long` cm of it, its middle at (0, 0). */
export function sized(w: Wire, long: number): Point[] {
  const k = long / lengthOf(w);
  const mid = [0, 1].map((n) => (Math.min(...w.map((p) => p[n]!)) + Math.max(...w.map((p) => p[n]!))) / 2);
  return w.map((p) => [(p[0] - mid[0]!) * k, (p[1] - mid[1]!) * k]);
}

const many = (n: number, at: (i: number) => Point): Point[] => Array.from({ length: n }, (_, i) => at(i));
export const straight = (long = LONG): Point[] => [[-long / 2, 0], [long / 2, 0]];
export const ring = (long = LONG, n = 180): Point[] => sized(many(n + 1, (i) => [Math.cos((i / n) * 2 * Math.PI), Math.sin((i / n) * 2 * Math.PI)]), long);
export const star = (long = LONG): Point[] => sized(many(11, (i) => { const a = (i / 10) * 2 * Math.PI - Math.PI / 2; const r = i % 2 ? 0.42 : 1; return [r * Math.cos(a), r * Math.sin(a)]; }), long);
/** A cat's head, ears and all, with its whiskers left out. */
export const cat = (long = LONG): Point[] => sized([[0, -5], [3, -6], [7, -10], [8, -3], [9, 1], [8, 5], [4, 8], [0, 9], [-4, 8], [-8, 5], [-9, 1], [-8, -3], [-7, -10], [-3, -6], [0, -5]], long);
export const spring = (long = LONG): Point[] => sized(many(201, (i) => { const t = (i / 200) * 8 * Math.PI; return [t * 0.8 - 2.2 * Math.sin(t), -2.6 * Math.cos(t)]; }), long);
export const SHAPES = [
  { id: 'ring', name: '輪', make: ring },
  { id: 'star', name: '星', make: star },
  { id: 'cat', name: 'ねこ', make: cat },
  { id: 'spring', name: 'ばね', make: spring },
] as const;

/** A wire squashed in a hand: short pieces, each turning some way from the one before. */
export function crumpled(rnd: Rnd, long = LONG, pieces = 24): Point[] {
  const out: Point[] = [[0, 0]];
  let a = rnd() * 2 * Math.PI;
  for (let i = 0; i < pieces; i++) {
    a += (rnd() - 0.5) * 3.6;
    const [x, y] = out[i]!;
    out.push([x + Math.cos(a), y + Math.sin(a)]);
  }
  return sized(out, long);
}

/** Bent once more: at a place chosen by lot, all that comes after is turned about that place. */
export function bend(rnd: Rnd, w: Wire): Point[] {
  const long = lengthOf(w);
  let left = long * (0.12 + rnd() * 0.76);
  let i = 0;
  let piece = 0;
  for (; i < w.length - 2; i++) {
    piece = Math.hypot(w[i + 1]![0] - w[i]![0], w[i + 1]![1] - w[i]![1]);
    if (left <= piece) break;
    left -= piece;
  }
  const [a, b] = [w[i]!, w[i + 1]!];
  const k = Math.min(1, left / Math.hypot(b[0] - a[0], b[1] - a[1]));
  const at: Point = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const turn = (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 1.6);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const tail = w.slice(i + 1).map(([x, y]): Point => [at[0] + (x - at[0]) * c - (y - at[1]) * s, at[1] + (x - at[0]) * s + (y - at[1]) * c]);
  return sized([...w.slice(0, i + 1), at, ...tail], long);
}

/** Every bend opened by the share `t` (0: as it is, 1: straight), piece by piece. */
export function unbent(w: Wire, t: number): Point[] {
  const out: Point[] = [[0, 0]];
  let was = 0;
  let turned = 0;
  w.slice(1).forEach((p, i) => {
    const [dx, dy] = [p[0] - w[i]![0], p[1] - w[i]![1]];
    const a = Math.atan2(dy, dx);
    turned = i ? turned + Math.atan2(Math.sin(a - was), Math.cos(a - was)) : a;
    was = a;
    const [x, y] = out[i]!;
    const long = Math.hypot(dx, dy);
    out.push([x + Math.cos(turned * (1 - t)) * long, y + Math.sin(turned * (1 - t)) * long]);
  });
  return sized(out, lengthOf(w));
}

/** How a wire came to lie: its middle `y` below a line (the lines are at 0, ±gap, …), turned by `turn`. */
export interface Fall { y: number; turn: number }
export const fall = (rnd: Rnd, gap = GAP): Fall => ({ y: rnd() * gap, turn: rnd() * 2 * Math.PI });
export const lie = (w: Wire, f: Fall): Point[] => {
  const [c, s] = [Math.cos(f.turn), Math.sin(f.turn)];
  return w.map(([x, y]) => [x * c - y * s, f.y + x * s + y * c]);
};
/** Places where a wire lying like that crosses a line. */
export function crossings(w: Wire, f: Fall, gap = GAP): number {
  const [c, s] = [Math.cos(f.turn), Math.sin(f.turn)];
  let n = 0;
  let was = 0;
  for (let i = 0; i < w.length; i++) {
    const board = Math.floor((f.y + w[i]![0] * s + w[i]![1] * c) / gap);
    if (i) n += Math.abs(board - was);
    was = board;
  }
  return n;
}
/** And where they are, for the picture. */
export function places(w: Wire, f: Fall, gap = GAP): Point[] {
  const p = lie(w, f);
  return p.slice(1).flatMap(([x, y], i) => {
    const [x0, y0] = p[i]!;
    const [a, b] = [Math.floor(y0 / gap), Math.floor(y / gap)];
    return Array.from({ length: Math.abs(b - a) }, (_, k): Point => { const line = (Math.min(a, b) + 1 + k) * gap; return [x0 + ((x - x0) * (line - y0)) / (y - y0), line]; });
  });
}
/** The count of each of `n` drops. */
export const drops = (rnd: Rnd, w: Wire, n: number, gap = GAP): number[] => Array.from({ length: n }, () => crossings(w, fall(rnd, gap), gap));
export const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);
export const expected = (long = LONG, gap = GAP) => (2 * long) / (Math.PI * gap);
/** The length that would give so many crossings on average. */
export const lengthFrom = (count: number, n: number, gap = GAP) => ((count / n) * Math.PI * gap) / 2;
