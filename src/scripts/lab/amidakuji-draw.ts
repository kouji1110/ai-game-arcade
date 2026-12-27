/** The ladder of 「あみだくじ、どこを選ぶ？」 and the way down it (src/lib/lab/amidakuji.ts). */
import { LINES } from '../../lib/lab/amidakuji';
import { hiLine, pen } from './kit';

type Point = readonly [number, number];
const EDGE = 10;

const xOf = (w: number, i: number) => ((i + 0.5) * w) / LINES;
const yOf = (h: number, k: number, n: number) => EDGE + ((k + 0.5) * (h - EDGE * 2)) / n;

/** The corners of the way whose places before and after each rung are `at`. */
export function way(canvas: HTMLCanvasElement, gaps: readonly number[], at: readonly number[]): Point[] {
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  const out: Point[] = [[xOf(w, at[0]!), 0]];
  gaps.forEach((_, k) => {
    if (at[k] === at[k + 1]) return;
    const y = yOf(h, k, gaps.length);
    out.push([xOf(w, at[k]!), y], [xOf(w, at[k + 1]!), y]);
  });
  out.push([xOf(w, at.at(-1)!), h]);
  return out;
}
export const lengthOfWay = (p: readonly Point[]) => p.slice(1).reduce((a, [x, y], i) => a + Math.hypot(x - p[i]![0], y - p[i]![1]), 0);

/** The whole ladder, and the share `gone` of the way (the places of `trail`) with a finger's dot at its head. */
export function drawLadder(canvas: HTMLCanvasElement, gaps: readonly number[], at: readonly number[] | null, gone: number) {
  if (!canvas.clientWidth) return;
  const { c, w, h, t } = pen(canvas);
  const n = gaps.length;
  // Many rungs stand close: they are drawn thinner, so that they can still be told apart.
  const thick = Math.max(1.5, Math.min(4, ((h - EDGE * 2) / n) * 0.45));
  c.fillStyle = t.text;
  for (let i = 0; i < LINES; i++) c.fillRect(xOf(w, i) - 2, 0, 4, h);
  gaps.forEach((g, k) => c.fillRect(xOf(w, g), yOf(h, k, n) - thick / 2, w / LINES, thick));
  if (!at) return;
  const p = way(canvas, gaps, at);
  let left = lengthOfWay(p) * gone;
  let head = p[0]!;
  hiLine(c, t, n > 100 ? 4 : 6, () => {
    c.moveTo(...(p[0] as [number, number]));
    for (let i = 1; i < p.length && left > 0; i++) {
      const [x0, y0] = p[i - 1]!;
      const [x, y] = p[i]!;
      const long = Math.hypot(x - x0, y - y0);
      const k = long ? Math.min(1, left / long) : 1;
      head = [x0 + (x - x0) * k, y0 + (y - y0) * k];
      c.lineTo(...(head as [number, number]));
      left -= long;
    }
  });
  c.beginPath();
  c.arc(head[0], Math.max(9, Math.min(h - 9, head[1])), 9, 0, 7);
  c.fillStyle = t.hi;
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = t.text;
  c.stroke();
}
