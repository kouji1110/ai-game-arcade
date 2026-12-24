/**
 * What the teacher writes in red on a finished sheet. Everything is measured from the strokes (where the hand stood,
 * how long, which way it went): nothing is made up, and nobody is scolded.
 */
import { BRUSHES, SHEETS, TICKS } from './ink';
import type { Point, Stroke, Writing } from './code';

export interface Mark {
  kind: 'stop' | 'wait' | 'twice' | 'fast';
  x: number;
  y: number;
  /** Radius of the ring. */
  r: number;
  text: string;
}
export interface Report {
  marks: Mark[];
  strokes: number;
  seconds: number;
  /** Never stood still for long on the paper. */
  sure: boolean;
}

/** Words to lay under the sheet, and how many strokes they have in print. */
export const GUIDES: readonly { text: string; strokes: number }[] = [
  { text: '未来', strokes: 12 }, { text: '元気', strokes: 10 }, { text: '二度寝', strokes: 24 }, { text: '初夢', strokes: 20 },
  { text: 'もち', strokes: 5 }, { text: '平和', strokes: 13 }, { text: '定時', strokes: 18 }, { text: 'こたつ', strokes: 7 },
  { text: 'みかん', strokes: 7 }, { text: '現状維持', strokes: 43 }, { text: '早寝早起', strokes: 35 }, { text: '羊', strokes: 6 },
];
/** Which sheet a word stands on, and the square of each letter. */
export function squares(text: string): { sheet: number; at: { x: number; y: number; size: number }[] } {
  const letters = [...text];
  const sheet = letters.length > 3 ? 1 : 0;
  const { w, h } = SHEETS[sheet]!;
  const size = letters.length === 1 ? 520 : letters.length === 2 ? 390 : letters.length === 3 ? 280 : 262;
  const top = (h - size * letters.length) / 2;
  return { sheet, at: letters.map((_, k) => ({ x: w / 2, y: top + size * (k + 0.5), size })) };
}

const far = (a: Point, b: Point): number => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
export const seconds = (ticks: number): string => (ticks < 10 * TICKS ? (ticks / TICKS).toFixed(1).replace(/\.0$/, '') : String(Math.round(ticks / TICKS)));

/** The longest time the hand stayed within `room` of one place. */
function longestStop(s: Stroke, room = 9): { t: number; at: Point } {
  let best = { t: 0, at: s.points[0]! };
  let from = 0;
  for (let k = 0; k < s.points.length; k++) {
    while (far(s.points[from]!, s.points[k]!) > room) from++;
    const t = s.points[k]!.t - s.points[from]!.t;
    if (t > best.t) best = { t, at: s.points[k]! };
  }
  return best;
}
/** The highest speed over a tenth of a second, in units a second. */
function fastest(s: Stroke): { v: number; at: Point } {
  let best = { v: 0, at: s.points[0]! };
  for (let k = 6; k < s.points.length; k++) {
    const v = (far(s.points[k - 6]!, s.points[k]!) / 6) * TICKS;
    if (v > best.v) best = { v, at: s.points[k - 3]! };
  }
  return best;
}
/** Goes over an earlier stroke along the same way: 二度書き. Crossing it is none. */
function overAgain(a: Stroke, b: Stroke): boolean {
  if (a.brush !== b.brush) return false;
  const near = BRUSHES[b.brush === 1 ? 1 : 0] * 0.8;
  let along = 0;
  let long = 0;
  for (let k = 3; k < b.points.length; k += 3) {
    const p = b.points[k]!;
    const q = b.points[k - 3]!;
    const step = far(p, q);
    if (step < 1) continue;
    long += step;
    for (let j = 3; j < a.points.length; j += 3) {
      const c = a.points[j]!;
      const d = a.points[j - 3]!;
      const other = far(c, d);
      if (other < 1 || far(p, c) > near) continue;
      if (Math.abs((p.x - q.x) * (c.x - d.x) + (p.y - q.y) * (c.y - d.y)) > step * other * 0.9) { along += step; break; }
    }
  }
  return long > near * 1.6 && along > long * 0.7;
}

/** `writing` as recorded: a point every sixtieth of a second. */
export function report(writing: Writing): Report {
  const { strokes } = writing;
  const found: (Mark & { worth: number })[] = [];
  let ticks = 0;
  let sure = true;
  strokes.forEach((s, n) => {
    ticks += s.wait + s.points.at(-1)!.t;
    const r = BRUSHES[s.brush === 1 ? 1 : 0] * 1.9;
    const stop = longestStop(s);
    if (stop.t >= 0.9 * TICKS) {
      sure = false;
      found.push({ kind: 'stop', x: stop.at.x, y: stop.at.y, r, text: `${seconds(stop.t)}秒まよった`, worth: 3 + stop.t / TICKS });
    }
    // Fetching ink is no hesitation.
    if (n > 0 && !s.dip && s.wait >= 6 * TICKS) {
      found.push({ kind: 'wait', x: s.points[0]!.x, y: s.points[0]!.y, r, text: `書く前に${seconds(s.wait)}秒`, worth: 2 + s.wait / TICKS / 4 });
    }
    if (strokes.slice(0, n).some((a) => overAgain(a, s))) {
      const mid = s.points[s.points.length >> 1]!;
      found.push({ kind: 'twice', x: mid.x, y: mid.y, r, text: '二度書き', worth: 4 });
    }
    const quick = fastest(s);
    if (quick.v > 900) found.push({ kind: 'fast', x: quick.at.x, y: quick.at.y, r, text: 'いい勢い', worth: Math.min(3.5, quick.v / 700) });
  });
  const marks: Mark[] = [];
  for (const { worth: _, ...m } of found.toSorted((a, b) => b.worth - a.worth)) {
    if (marks.length === 3) break;
    // One of each, except stops: two of those may stand on one sheet.
    if (marks.filter((o) => o.kind === m.kind).length >= (m.kind === 'stop' ? 2 : 1)) continue;
    if (marks.some((o) => Math.abs(o.x - m.x) < 200 && Math.abs(o.y - m.y) < 80)) continue;
    marks.push(m);
  }
  return { marks, strokes: strokes.length, seconds: Math.round(ticks / TICKS), sure };
}

/** The line over a finished sheet. `guide`: the strokes of the word that lay under it. */
export function verdict(r: Report, guide?: { text: string; strokes: number }): string {
  const much = `${r.strokes}画、${r.seconds}秒。`;
  if (guide && r.strokes < guide.strokes) return `${much}本当は${guide.strokes}画。`;
  if (guide && r.strokes === guide.strokes) return `${much}画数もぴったり。`;
  return much;
}
/** Letters the red brush needs. */
export const RED = '0123456789.秒まよった書く前に二度書きいい勢い';
