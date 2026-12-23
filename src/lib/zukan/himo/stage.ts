/** The fourteen specimens as rope: what lies on each sheet, for every place of the grip and every press of its button. */
import { LAY, smooth, type Line } from './draw.ts';
import { strands, wound } from './ends.ts';
import { FAR, LANE, NAIL, WIDE, arc, between, highOf, longOf, onSheet, straight, swung, tidy, unpack, wayIn, wayOut, type Frames } from './sheet.ts';
import { LEFT, RIGHT, type P3 } from './pull.ts';
import { lying } from './shake.ts';

export interface State {
  /** How far the grip is pulled, 0 to 1. */
  t: number;
  /** The button is pressed. Between 0 and 1 while it happens. */
  on: number;
  /** The number that is tied (キープ). */
  n: number;
  /** A rope worked out just now, in place of the one that was tied beforehand (イヤホン). */
  rope?: { p: ArrayLike<number>; length: number; gone: number };
}
export const START: State = { t: 0, on: 0, n: 24 };
export interface Cords {
  n: number;
  half: number;
  long: number;
  p: string;
}
export interface Cut {
  yc: number;
  yb: number;
  at: [number, number];
  long: [number, number][];
  frames: [string, string][];
}
/** What a specimen needs from src/data/musubi/, by name. */
export interface Data {
  main?: Frames;
  other?: Frames;
  cords?: Cords[];
  cut?: Cut;
}
export interface Stage {
  /** Height of the sheet, in thicknesses of the rope. */
  high: number;
  /** Nails the rope goes round: x, y. */
  nails: [number, number][];
  /** Posts a loop lies round. */
  posts?: [number, number, number][];
  /** Which files it needs. */
  needs: { main?: string; other?: string; cords?: true; cut?: true };
  /** Line of the knot and line of the grip. */
  yc: number;
  yb?: number;
  lines(s: State, d: Data, scale: number): Line[];
  /** Turned over about the line `yc`, in radians. */
  turn?(s: State): number;
}
const four = (yc: number, yb: number): [number, number][] => [[LEFT, yc - NAIL], [RIGHT, yc + NAIL], [RIGHT, yb - NAIL], [LEFT, yb + NAIL]];
const pulled = (main: string, yc: number, yb: number, more: Partial<Stage> = {}): Stage => ({
  high: highOf(yb),
  nails: four(yc, yb),
  needs: { main },
  yc,
  yb,
  lines: (s, d, scale) => [onSheet(between(d.main!, s.t), d.main!.frames[0]!, yc, yb, scale)],
  ...more,
});
const flip = (f: { p: Float32Array; length: number; gone: number }) => ({ ...f, p: f.p.map((v, i) => (i % 3 === 2 ? -v : v)) });

/** Knots of the quipu on a level line at height y, going right (1) or left (-1). */
const row = (cords: readonly Cords[], list: readonly number[], y: number, way: 1 | -1): P3[] => {
  const out: P3[] = [];
  const wide = (RIGHT - LEFT) / Math.max(1, list.length);
  list.forEach((n, i) => {
    const c = cords.find((k) => k.n === n)!;
    const p = unpack(c.p);
    const x = LEFT + wide * (i + 0.5);
    const points: P3[] = [];
    for (let k = 0; k < p.length; k += 3) points.push([x + p[k]!, y + p[k + 1]!, p[k + 2]!]);
    out.push(...points);
  });
  const all: P3[] = [[LEFT, y, 0], ...out.filter(([x]) => x > LEFT + 0.1 && x < RIGHT - 0.1), [RIGHT, y, 0]];
  // Gaps between two knots get points of their own, so that the line stays level there
  const full = all.flatMap((p, i) => (i && p[0] - all[i - 1]![0] > 1 && Math.abs(p[1] - y) < 0.2 ? [...straight([all[i - 1]![0], y, 0], [p[0], y, 0]).slice(1, -1), p] : [p]));
  // Going left it is the same line turned round on the paper, not its mirror
  return way > 0 ? full : full.map(([x, yy, z]): P3 => [WIDE - x, 2 * y - yy, z]);
};
export const ROWS = [3, 6.7, 10.4, 14.1] as const;
/** A number up to 99 on the cord: the tens as single knots in three rows, the ones as one long knot (1: a figure of eight, 0: nothing). */
export function quipu(cords: readonly Cords[], n: number): P3[] {
  const [tens, ones] = [Math.floor(n / 10), n % 10];
  const [a, b, c, d] = ROWS;
  const singles = (k: number) => Array.from({ length: Math.max(0, Math.min(3, tens - k * 3)) }, () => 1);
  return [
    ...straight([LANE, -0.6, 0], [LANE, a - NAIL, 0]).slice(0, -1), ...arc(LEFT, a - NAIL, Math.PI, Math.PI / 2).slice(0, -1),
    ...row(cords, singles(0), a, 1),
    ...arc(RIGHT, a + NAIL, -Math.PI / 2, 0).slice(1), ...arc(RIGHT, b - NAIL, 0, Math.PI / 2).slice(0, -1),
    ...row(cords, singles(1), b, -1),
    ...arc(LEFT, b + NAIL, -Math.PI / 2, -Math.PI).slice(1), ...arc(LEFT, c - NAIL, Math.PI, Math.PI / 2).slice(0, -1),
    ...row(cords, singles(2), c, 1),
    ...arc(RIGHT, c + NAIL, -Math.PI / 2, 0).slice(1), ...arc(RIGHT, d - NAIL, 0, Math.PI / 2).slice(0, -1),
    ...row(cords, ones === 0 ? [] : [ones === 1 ? 10 : ones], d, -1),
    ...arc(LEFT, d + NAIL, -Math.PI / 2, -Math.PI).slice(1), ...straight([LANE, d + NAIL, 0], [LANE, d + 3.8, 0]).slice(1),
  ];
}
/** A level line with single knots at some places (x), for the ship's log and the hagfish. */
function knotted(cords: readonly Cords[], at: readonly number[], y: number): P3[] {
  const p = unpack(cords.find((k) => k.n === 1)!.p);
  const out: P3[] = [[LEFT, y, 0]];
  for (const x of at) for (let k = 0; k < p.length; k += 3) out.push([x + p[k]!, y + p[k + 1]!, p[k + 2]!]);
  out.push([RIGHT, y, 0]);
  return out.flatMap((q, i) => (i && q[0] - out[i - 1]![0] > 1 && Math.abs(q[1] - y) < 0.2 ? [...straight([out[i - 1]![0], y, 0], [q[0], y, 0]).slice(1, -1), q] : [q]));
}
const flatten = (p: readonly P3[]) => ({ p: p.flat(), length: longOf(p), gone: 0 });
/** The log-line runs out: a piece as long as this, with one knot, again and again. */
/** `spare`: a little more on both sides of the kept piece, cut off when the pieces are put side by side. */
export const LOG = { y: 4.4, apart: 5.6, spare: 0.2 } as const;

export const STAGES: Record<string, Stage> = {
  chou: pulled('bow', 8, 18, { posts: [[8, 13.6, 1.5]] }),
  hon: pulled('reef', 3, 13.4, {
    posts: [[8, 9.4, 1.5]],
    needs: { main: 'reef', other: 'granny' },
    lines: (s, d, scale) => {
      const f = s.on > 0.5 ? d.other! : d.main!;
      return [onSheet(between(f, s.t), f.frames[0]!, 3, 13.4, scale)];
    },
  }),
  moyai: pulled('bowline', 2.6, 15, { posts: [[8, 11, 1.5]] }),
  awaji: pulled('awaji', 2.6, 11.6),
  kanou: pulled('kanou', 8.8, 17.6, { lines: (_, d, scale) => [onSheet(d.main!.frames.at(-1)!, d.main!.frames.at(-1)!, 8.8, 17.6, scale)], turn: (s) => s.t * Math.PI }),
  kusari: pulled('chain', 4.6, 14),
  kiipu: { high: ROWS[3] + 3.2, nails: ROWS.flatMap((y, i): [number, number][] => (i % 2 ? [[RIGHT, y - NAIL], [LEFT, y + NAIL]] : [[LEFT, y - NAIL], [RIGHT, y + NAIL]])), needs: { cords: true }, yc: ROWS[0], lines: (s, d, scale) => [tidy(quipu(d.cords!, s.n), scale, ROWS[3] + 3.2)] },
  fune: {
    high: 11,
    nails: four(LOG.y, 8.6),
    needs: { cords: true },
    yc: LOG.y,
    yb: 8.6,
    // While it runs, the line itself is a strip that slides (`logline`): `on` leaves it out
    lines: (s, d, scale) => {
      const now = flatten(knotted(d.cords!, [LEFT + LOG.apart / 2, LEFT + LOG.apart * 1.5], LOG.y));
      if (!s.on) return [onSheet(now, now, LOG.y, 8.6, scale)];
      const all = onSheet(now, now, LOG.y, 8.6, scale);
      const [a, b] = all.part!;
      const rest = { p: all.p.slice(b * 3), s: all.s.slice(b), n: all.n - b };
      // It keeps the twist it has got on the way
      const swing = swung(all) - swung(rest);
      rest.s = rest.s.map((v) => v + swing);
      return [{ p: all.p.slice(0, (a + 1) * 3), s: all.s.slice(0, a + 1), n: a + 1 }, rest];
    },
  },
  mitsuba: pulled('three', 6.6, 13, {
    lines: (s, d, scale) => {
      const f = d.main!.frames[2]!;
      return [onSheet(s.on > 0.5 ? flip(f) : f, f, 6.6, 13, scale)];
    },
    turn: (s) => s.t * Math.PI * 2,
  }),
  nuta: {
    high: highOf(11.4),
    nails: four(4, 11.4),
    needs: { cords: true },
    yc: 4,
    yb: 11.4,
    lines: (s, d, scale) => {
      const now = flatten(knotted(d.cords!, [11.9 - s.t * 7.8], 4));
      return [onSheet(now, now, 4, 11.4, scale)];
    },
  },
  karada: pulled('three', 6.6, 11.6, {
    needs: { main: 'three', other: 'passed' },
    lines: (s, d, scale) => {
      const f = s.on > 0.5 ? d.other! : d.main!;
      return [onSheet(between(f, s.t), f.frames[0]!, 6.6, 11.6, scale)];
    },
  }),
  iyahon: {
    high: highOf(13.6),
    nails: four(3, 13.6),
    needs: {},
    yc: 3,
    yb: 13.6,
    lines: (s, _, scale) => {
      const rest = flatten(lying([], 3, 7.6));
      return [onSheet(s.rope ?? rest, rest, 3, 13.6, scale)];
    },
  },
  gorudiasu: pulled('gordian', 3, 14, {
    needs: { main: 'gordian', cut: true },
    lines: (s, d, scale) => {
      const { frames, long } = d.cut!;
      if (!s.on) return [onSheet(between(d.main!, s.t), d.main!.frames[0]!, 3, 14, scale)];
      const x = Math.min(1, s.on) * (frames.length - 1);
      const [a, b] = [Math.floor(x), Math.min(frames.length - 1, Math.floor(x) + 1)];
      const u = x - a;
      const half = (k: 0 | 1): P3[] => {
        const [p, q] = [unpack(frames[a]![k]), unpack(frames[b]![k])];
        return Array.from({ length: p.length / 3 }, (_, i) => [0, 1, 2].map((c) => p[i * 3 + c]! + (q[i * 3 + c]! - p[i * 3 + c]!) * u) as P3);
      };
      const [left, right] = [half(0), half(1)];
      const one = smooth([...wayIn(3).slice(0, -1), ...left].flat(), scale, -0.6 + long[0]![0] - longOf(left));
      const two = smooth([...right, ...wayOut(3, 14).slice(1)].flat(), scale);
      // The yarns stand out where it was cut
      const tuft = (p: P3[]) => strands([p.at(-3)!, p.at(-2)!, p.at(-1)!], 0.12, 0, scale).filter((l) => l.one!.thick < 0.2);
      const last = two.s[two.n - 1]! - 0.6 + swung(two);
      for (let i = 0; i < two.n; i++) two.s[i] = two.s[i]! - last;
      return [one, two, ...tuft(left), ...tuft(right.toReversed())];
    },
  }),
  hashi: {
    high: 12,
    nails: [[LEFT, 4.2]],
    needs: {},
    yc: 5.4,
    lines: (s, _, scale) => {
      const y = 5.4;
      const rope = [...straight([LANE, -0.6, 0], [LANE, 4.2, 0]).slice(0, -1), ...arc(LEFT, 4.2, Math.PI, Math.PI / 2), ...straight([LEFT, y, 0], [6.6, y, 0]).slice(1)];
      const line = smooth(rope.flat(), scale, -0.6);
      const way = Array.from({ length: 28 }, (_, i): P3 => [6.6 + i * 0.235, y + 0.3 * Math.sin((i / 27) * 3), 0]);
      return [line, ...strands(way, s.on, line.s[line.n - 1]!, scale), wound([5.3, y, 0], [6.7, y, 0], 9, scale)];
    },
  },
};
/** The beginning of the rope, at the head of the page. */
export const HEAD = { high: 9.6 } as const;
export function head(scale: number): Line[] {
  const y = 2.6;
  const far = 12.5;
  const nodes: P3[] = [[far, y, 0], [11.6, y - 0.05, 0], [10.6, y - 0.4, 0], [9.2, y - 0.2, 0], [7.9, y + 1.2, 0.1], [7.9, y + 3.1, 0.2], [9.3, y + 4.2, 0.4], [10.9, y + 3.5, 0.75], [10.9, y + 1.9, 0.8], [9.5, y + 1.1, 0.75], [7.6, y + 1.5, 0.95], [5.4, y + 2.6, 0.4], [3.2, y + 3.4, 0.1], [1.7, y + 4.5, 0], [LANE, y + 5.9, 0], [LANE, y + 7, 0], [LANE, HEAD.high + 0.6, 0]];
  const line = smooth(nodes.flat(), scale);
  // Counted from below, where it meets the first sheet
  const end = line.s[line.n - 1]! - 0.6 + swung(line);
  for (let i = 0; i < line.n; i++) line.s[i] = line.s[i]! - end;
  const way = Array.from({ length: 12 }, (_, i): P3 => [far + i * 0.16, y, 0]);
  const three = strands(way, 0.12, 0, scale);
  return [line, ...three, wound([far - 0.7, y, 0], [far + 0.5, y, 0], 8, scale)];
}
/** One piece of the log-line with its knot in the middle; it goes on into itself. Height 0 is the line. */
export function logline(cords: readonly Cords[], scale: number): Line[] {
  const one = knotted(cords, [LEFT + LOG.apart / 2], 0).filter(([x]) => x < LEFT + LOG.apart - 0.05).map(([x, y, z]): P3 => [x - LEFT, y, z]);
  const line = smooth([-1, 0, 1, 2].flatMap((k) => one.map(([x, y, z]): P3 => [x + k * LOG.apart, y, z])).flat(), scale);
  // Every piece takes the same whole number of turns, and begins as the rope comes round the nail
  const at = (x: number) => Array.from({ length: line.n }, (_, i) => i).find((i) => line.p[i * 3]! >= x)!;
  const [i, j] = [at(0), at(LOG.apart)];
  const swing = swung({ p: line.p.slice(i * 3, (j + 1) * 3), s: line.s, n: j + 1 - i });
  const [from, long] = [line.s[i]!, line.s[j]! - line.s[i]!];
  const turns = Math.round((long + swing) / LAY) * LAY - swing;
  const begin = longOf(wayIn(LOG.y)) - 0.6 - swing;
  for (let k = 0; k < line.n; k++) line.s[k] = begin + ((line.s[k]! - from) / long) * turns;
  return [line];
}
/** One turn of the strands, straight down: the rope beside the words. */
export function piece(scale: number, long: number): Line[] {
  return [smooth([[LANE, -1, 0], [LANE, 0, 0], [LANE, long / 2, 0], [LANE, long, 0], [LANE, long + 1, 0]].flat(), scale, -1)];
}
export { FAR };
