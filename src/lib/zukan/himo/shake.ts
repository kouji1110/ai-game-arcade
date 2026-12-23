/**
 * A cord in a shaken box, as Raymer and Smith put it in 2007: it lies in rings, and its end, thrown about, goes over or under the
 * ring beside it, now outwards, now inwards. Nothing else. Whether a knot has come of it is worked out afterwards (knot.ts).
 */
import { crossings, jones, word } from './knot.ts';
import { even, type P3 } from './pull.ts';

export interface Move {
  /** The place among the rings, counted from the middle: it changes places with the next one out. */
  at: number;
  over: boolean;
}
export const RINGS = 2;
/** What the end does: every time one ring out or in, over or under, by the toss of a coin. */
export function toss(times: number, rnd: () => number): Move[] {
  const list: Move[] = [];
  let at = RINGS;
  for (let i = 0; i < times; i++) {
    const out = at === 0 || (at < RINGS && rnd() < 0.5);
    list.push({ at: out ? at : at - 1, over: rnd() < 0.5 });
    at += out ? 1 : -1;
  }
  return list;
}
const [CX, FIRST, APART] = [8, 1.7, 1.3];
/** The cord lying in the box: rings round (8, cy), the end woven among them. From the nail on the left to the nail on the right. */
export function lying(moves: readonly Move[], yc: number, cy: number): P3[] {
  const n = RINGS + 1;
  const [from, to] = [Math.PI * 0.72, Math.PI * 2.15];
  // At every angle: which strand lies in which place. The last strand is the end; it changes places once at every move
  const places = Array.from({ length: moves.length + 1 }, () => Array.from({ length: n }, (_, i) => i));
  moves.forEach((m, k) => {
    const now = [...places[k]!];
    [now[m.at], now[m.at + 1]] = [now[m.at + 1]!, now[m.at]!];
    places[k + 1] = now;
  });
  const out: P3[] = [];
  const start = -Math.PI * 0.75;
  const turn = Math.PI * 2;
  const steps = 72;
  // The rings begin inside; where one ends, the next one out begins
  let strand = 0;
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * turn;
      const x = Math.max(0, Math.min(moves.length, ((a - from) / (to - from)) * moves.length));
      const k = Math.min(moves.length - 1, Math.floor(x));
      const u = moves.length ? x - k : 0;
      const e = Math.max(0, Math.min(1, (u - 0.18) / 0.64));
      const s = e * e * (3 - 2 * e);
      const [p, q] = moves.length ? [places[k]!.indexOf(strand), places[k + 1]!.indexOf(strand)] : [strand, strand];
      const place = p + (q - p) * s;
      let z = 0;
      if (p !== q) {
        const mine = strand === n - 1;
        z = (moves[k]!.over === mine ? 1 : -1) * 0.62 * Math.sin(Math.PI * e);
      }
      // Rings that go on into each other: the way out is taken up in the first part of the turn, where nothing is woven
      const slope = Math.max(0, 1 - a / (from * 0.8));
      const last = r && i / steps < 1 ? slope * slope * (3 - 2 * slope) : 0;
      const before = r ? places.at(-1)!.indexOf(r - 1) : 0;
      const radius = FIRST + APART * (place + (before - place) * last);
      out.push([CX + radius * Math.cos(start + a) * 1.08, cy + radius * Math.sin(start + a) * 0.92, z]);
    }
    strand++;
  }
  const first = out[0]!;
  const end = out.at(-1)!;
  // In from below, out over the top: as if both ends had been lifted out of the box
  return soft([
    [2.4, yc, 0], [3.4, yc, -0.4], [4.6, yc + 0.5, -1.2], [(4.6 + first[0]) / 2, (yc + 0.5 + first[1]) / 2, -1.25], [first[0] - 0.4, first[1] - 0.25, -0.9],
    ...out,
    [end[0] + 0.7, end[1] - 0.5, 0.9], [end[0] + 2.2, Math.min(end[1], yc + 1.4), 1.3], [11.2, yc + 0.2, 1], [12.6, yc, 0.3], [13.6, yc, 0],
  ]);
}
/** Without corners. */
function soft(points: P3[]): P3[] {
  let p = even(points, 0.45);
  p.push(points.at(-1)!);
  for (let k = 0; k < 8; k++) p = p.map((q, i) => (i < 1 || i > p.length - 2 ? q : (q.map((v, c) => v * 0.5 + (p[i - 1]![c]! + p[i + 1]![c]!) * 0.25) as P3)));
  return p;
}
/** What the answers are called: the polynomial of every knot of up to six crossings, whichever way round. */
const NAMES: Record<string, string> = {
  '0:1': '',
  '1:1 3:1 4:-1': '三葉結び目',
  '-2:1 -1:-1 0:1 1:-1 2:1': '8の字結び目',
  '2:1 4:1 5:-1 6:1 7:-1': '5回交わる結び目（1つめ）',
  '1:1 2:-1 3:2 4:-1 5:1 6:-1': '5回交わる結び目（2つめ）',
};
/** `knot`: proven not to be a plain cord. `name`: '' when it is one of the many without an everyday name. */
export function verdict(points: readonly P3[]): { knot: boolean; name: string; word: string } {
  const v = jones(crossings(points.flat()));
  const w = word(v);
  const other = word(new Map([...v].map(([k, c]) => [-k || 0, c])));
  return { knot: w !== '0:1', name: NAMES[w] ?? NAMES[other] ?? '', word: w };
}
