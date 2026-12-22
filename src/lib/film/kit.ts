/** Shapes and lines shared by the films of single lives. */
import { MARGIN, lerp, type Pt, type View } from './engine';

export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;

export function disc(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
  ctx.fill();
}
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
export function poly(ctx: Ctx, pts: readonly Pt[], fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
/** Points along an arc of an ellipse, angles in turns. */
export function arc(x: number, y: number, rx: number, ry: number, from: number, to: number, n = 40): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(from, to, i / n) * TAU;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as Pt;
  });
}
/** The line comes in from the left edge, makes a figure, and leaves at the right edge. */
export const through = (view: View, y: number, figure: readonly Pt[]): Pt[] => [[-view.hw - MARGIN, y], ...figure, [view.hw + MARGIN, y]];
/** A wave across the whole screen; `f` gives the height at x. */
export const across = (view: View, f: (x: number) => number): Pt[] =>
  Array.from({ length: 301 }, (_, i) => {
    const x = lerp(-view.hw - MARGIN, view.hw + MARGIN, i / 300);
    return [x, f(x)] as Pt;
  });
/** A coiled telephone cord from one point to another, hanging down by `sag`. */
export function coil(from: Pt, to: Pt, turns: number, r: number, sag = 0): Pt[] {
  const n = turns * 12;
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n;
    const a = k * turns * TAU + Math.PI;
    const edge = Math.min(1, k * 8, (1 - k) * 8);
    return [lerp(from[0], to[0], k) + Math.cos(a) * r * 0.8 * edge, lerp(from[1], to[1], k) + Math.sin(k * Math.PI) * sag + Math.sin(a) * r * edge] as Pt;
  });
}
