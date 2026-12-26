/** The wooden floor of 「まっすぐな針金と、曲げた針金」, seen from above, and the wires on it (src/lib/lab/harigane.ts). */
import { GAP, lie, places, type Fall, type Wire } from '../../lib/lab/harigane';
import { font, pen } from './kit';

export const INK = '#0f1014';
const HI = '#ffe500';

/** The boards of a floor `scale` px to the centimetre; their seams are the lines, the first one `first` px down. */
export function floor(canvas: HTMLCanvasElement, scale: number) {
  const p = pen(canvas);
  const { c, w, h } = p;
  const board = GAP * scale;
  const first = (h / 2) % board;
  for (let y = first - board, k = 0; y < h; y += board, k++) {
    c.fillStyle = k % 2 ? '#e9c795' : '#efd2a6';
    c.fillRect(0, y, w, board);
    c.fillStyle = '#7a5230';
    c.fillRect(0, y - 1.25, w, 2.5);
    // Where two boards meet end to end: a short faint mark, so that it reads as a floor and not as ruled paper.
    c.fillStyle = '#c9a06e';
    for (let x = ((k * 137) % 290) + 30; x < w; x += 290) c.fillRect(x, y + 2, 1.5, board - 4);
  }
  return { ...p, first, board };
}
/** A label on a patch of paper, to be read over the boards. */
export function tag(c: CanvasRenderingContext2D, words: string, x: number, y: number, size = 14) {
  c.font = font(size);
  const wide = c.measureText(words).width + 16;
  const at = Math.max(wide / 2 + 6, Math.min(c.canvas.clientWidth - wide / 2 - 6, x));
  c.fillStyle = '#fff';
  c.beginPath();
  c.roundRect(at - wide / 2, y - size, wide, size + 10, 5);
  c.fill();
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(words, at, y + 2);
}
export function wireOn(c: CanvasRenderingContext2D, points: Wire, thick = 6) {
  c.lineCap = c.lineJoin = 'round';
  for (const [style, w] of [[INK, thick], ['#d5d9e0', thick * 0.36]] as const) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = style;
    c.lineWidth = w;
    c.stroke();
  }
}
export function dot(c: CanvasRenderingContext2D, x: number, y: number, r = 6) {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = HI;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.stroke();
}

/**
 * A wire that has come down as `f`, its middle near (x, the middle of the picture). `air` under 1: still on the
 * way down, larger and not yet counted.
 */
export function dropped(c: CanvasRenderingContext2D, wire: Wire, f: Fall, x: number, middle: number, first: number, scale: number, air = 1) {
  // The line the drop is counted from, chosen so that the wire lies where it can be seen.
  const line = first + Math.round((middle - first) / (GAP * scale) - 0.5) * GAP * scale;
  const to = (p: Wire): [number, number][] => p.map(([px, py]) => [x + px * scale, line + py * scale]);
  const up = (1 - air) ** 2;
  const at = to(lie(wire, { y: f.y, turn: f.turn + up * 1.6 }));
  const cx = x;
  const cy = line + f.y * scale;
  wireOn(c, up ? at.map(([px, py]) => [cx + (px - cx) * (1 + up * 0.35), cy + (py - cy) * (1 + up * 0.35) - up * 46]) : at);
  if (air < 1) return 0;
  const found = places(wire, f);
  for (const [px, py] of to(found)) dot(c, px, py, found.length > 14 ? 4.5 : 6);
  return found.length;
}
