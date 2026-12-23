/**
 * One specimen's sheet: 16 thicknesses of rope wide. The rope comes in at the top left, goes round four nails (across, down, back,
 * down) and leaves at the bottom left, just where it comes into the next one: so the page is one rope from top to bottom.
 */
import { LAY, smooth, type Line } from './draw.ts';
import { LEFT, RIGHT, type P3 } from './pull.ts';

export const WIDE = 16;
/** Where the rope comes in and leaves, and where it goes down on the right. */
export const LANE = 1.2;
export const FAR = WIDE - LANE;
export const NAIL = 1.2;

export interface Frames {
  /** Height of the line with the knot; of the line back, where it is pulled. */
  yc: number;
  yb: number;
  posts: [number, number, number][];
  frames: { p: Float32Array; length: number; gone: number }[];
}
/** As it is kept in src/data/musubi/: every point is three letters, how far it is from the one before. */
export interface Kept {
  yc: number;
  yb: number;
  posts?: [number, number, number][];
  long: number[];
  gone: number[];
  frames: string[];
}
const STEP = 0.02;
const ZERO = 81;
export function pack(points: readonly P3[]): string {
  let out = '';
  const at = [0, 0, 0];
  points.forEach((p, i) => {
    for (let c = 0; c < 3; c++) {
      const v = Math.round(p[c]! / STEP);
      // The first point is written out: two letters each
      if (!i) out += String.fromCharCode(48 + Math.floor((v + 2000) / 70), 48 + ((v + 2000) % 70));
      else {
        const d = v - at[c]!;
        if (Math.abs(d) > 45) throw new Error(`too far apart: ${d}`);
        out += String.fromCharCode(ZERO + d);
      }
      at[c] = v;
    }
  });
  return out.replaceAll('\\', '~');
}
export function unpack(text: string): Float32Array {
  const s = text.replaceAll('~', '\\');
  const n = (s.length - 6) / 3 + 1;
  const out = new Float32Array(n * 3);
  const at = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    at[c] = (s.charCodeAt(c * 2) - 48) * 70 + s.charCodeAt(c * 2 + 1) - 48 - 2000;
    out[c] = at[c]! * STEP;
  }
  for (let i = 1; i < n; i++)
    for (let c = 0; c < 3; c++) {
      at[c] = at[c]! + s.charCodeAt(6 + (i - 1) * 3 + c) - ZERO;
      out[i * 3 + c] = at[c]! * STEP;
    }
  return out;
}
export const open = (k: Kept): Frames => ({ yc: k.yc, yb: k.yb, posts: k.posts ?? [], frames: k.frames.map((f, i) => ({ p: unpack(f), length: k.long[i]!, gone: k.gone[i]! })) });

/** How the rope lies when so much of the pulling is done (0 to 1). */
export function between(f: Frames, t: number): { p: Float32Array; length: number; gone: number } {
  const x = Math.max(0, Math.min(1, t)) * (f.frames.length - 1);
  const [a, b] = [f.frames[Math.floor(x)]!, f.frames[Math.min(f.frames.length - 1, Math.floor(x) + 1)]!];
  const u = x - Math.floor(x);
  if (!u || a.p.length !== b.p.length) return u > 0.5 ? b : a;
  return { p: a.p.map((v, i) => v + (b.p[i]! - v) * u), length: a.length + (b.length - a.length) * u, gone: a.gone + (b.gone - a.gone) * u };
}

export const highOf = (yb: number) => yb + 2.4;
export const arc = (cx: number, cy: number, from: number, to: number): P3[] => Array.from({ length: 7 }, (_, i) => {
  const a = from + ((to - from) * i) / 6;
  return [cx + NAIL * Math.cos(a), cy + NAIL * Math.sin(a), 0];
});
export const straight = (a: P3, b: P3): P3[] => {
  const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
  return Array.from({ length: m + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / m, a[1] + ((b[1] - a[1]) * i) / m, 0]);
};
/** From the top of the sheet round the first nail; ends just before the line. */
export const wayIn = (yc: number): P3[] => [...straight([LANE, -0.6, 0], [LANE, yc - NAIL, 0]).slice(0, -1), ...arc(LEFT, yc - NAIL, Math.PI, Math.PI / 2)];
/** Round the nail on the right, down, back to the left and out at the bottom. */
export const wayOut = (yc: number, yb: number): P3[] => [
  ...arc(RIGHT, yc + NAIL, -Math.PI / 2, 0),
  ...straight([FAR, yc + NAIL, 0], [FAR, yb - NAIL, 0]).slice(1, -1),
  ...arc(RIGHT, yb - NAIL, 0, Math.PI / 2),
  ...straight([RIGHT, yb, 0], [LEFT, yb, 0]).slice(1, -1),
  ...arc(LEFT, yb + NAIL, -Math.PI / 2, -Math.PI),
  ...straight([LANE, yb + NAIL, 0], [LANE, highOf(yb) + 0.6, 0]).slice(1),
];
export const longOf = (p: readonly P3[]) => p.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - p[i - 1]![0], q[1] - p[i - 1]![1], q[2] - p[i - 1]![2]) : 0), 0);
/**
 * How far a mark on the rope has come round it at the end of the line, as a length of rope: every loop that goes up and over adds
 * to its twist or takes from it. (Both ends must lie straight down the page.)
 */
export function swung(line: Line): number {
  const { p, n } = line;
  let u: P3 = [0, 0, 1];
  let t: P3 = [0, 1, 0];
  for (let i = 1; i < n - 1; i++) {
    const [a, b] = [(i - 1) * 3, (i + 1) * 3];
    const v: P3 = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const l = Math.hypot(...v) || 1;
    t = [v[0] / l, v[1] / l, v[2] / l];
    const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2];
    const w: P3 = [u[0] - d * t[0], u[1] - d * t[1], u[2] - d * t[2]];
    const k = Math.hypot(...w) || 1;
    u = [w[0] / k, w[1] / k, w[2] / k];
  }
  const flat = Math.hypot(t[0], t[1]) || 1;
  return (Math.atan2((-t[1] * u[0] + t[0] * u[1]) / flat, u[2]) / (Math.PI * 2)) * LAY;
}
const whole = (x: number) => Math.max(1, Math.round(x / LAY)) * LAY;

/** A rope that comes in at the top of the sheet and leaves at the bottom: a whole number of turns between, to meet those above and below. */
export function tidy(nodes: readonly P3[], scale: number, high: number): Line {
  const line = smooth(nodes.flat(), scale);
  const [first, last] = [nodes[0]!, nodes.at(-1)!];
  const [above, below] = [Math.max(0, -first[1]), Math.max(0, last[1] - high)];
  const long = line.s[line.n - 1]! - above - below;
  const swing = swung(line);
  const f = (whole(long + swing) - swing) / long;
  for (let i = 0; i < line.n; i++) line.s[i] = (line.s[i]! - above) * f;
  return line;
}
const swings = new WeakMap<object, number>();
/** The rope on the whole sheet, ready to be drawn. `rest` is the state in which the strands meet those above and below. */
export function onSheet(now: { p: ArrayLike<number>; length: number; gone: number }, rest: { p: ArrayLike<number>; length: number; gone: number }, yc: number, yb: number, scale: number): Line {
  const [a, b] = [wayIn(yc), wayOut(yc, yb)];
  const mid: P3[] = Array.from({ length: now.p.length / 3 }, (_, i) => [now.p[i * 3]!, now.p[i * 3 + 1]!, now.p[i * 3 + 2]!]);
  const nodes = [...a.slice(0, -1), ...mid, ...b.slice(1)];
  // No corner where the rope comes off a nail
  for (const k of [a.length - 1, a.length - 1 + mid.length - 1])
    for (let r = 0; r < 3; r++)
      for (let i = k - 2; i <= k + 2; i++) if (nodes[i - 1] && nodes[i + 1]) nodes[i] = nodes[i]!.map((v, c) => v / 2 + (nodes[i - 1]![c]! + nodes[i + 1]![c]!) / 4) as P3;
  const line = smooth(nodes.flat(), scale);
  // Turns of the strands: a whole number of them between the two edges of the sheet when nothing is pulled
  const [la, lb] = [longOf(a) - 0.6, longOf(b) - 0.6];
  let swing = swings.get(rest);
  if (swing === undefined) {
    swings.set(rest, 0);
    swings.set(rest, (swing = swung(now === rest ? line : onSheet(rest, rest, yc, yb, 12))));
  }
  const out = whole(la + rest.length + lb + swing) - swing - la - rest.length;
  const [ia, ib] = [a.length - 1, a.length - 1 + mid.length - 1];
  // Which of the many points stand at the nails
  const edge = [ia, ib].map((k) => {
    const [x, y] = nodes[k]!;
    let best = 0;
    let near = 9;
    const mean = (k / (nodes.length - 1)) * line.n;
    for (let i = 0; i < line.n; i++) {
      const d = Math.hypot(line.p[i * 3]! - x, line.p[i * 3 + 1]! - y) + (Math.abs(i - mean) > line.n * 0.4 ? 2 : 0);
      if (d < near) [near, best] = [d, i];
    }
    return best;
  }) as [number, number];
  const [s0, s1, s2] = [line.s[edge[0]]!, line.s[edge[1]]!, line.s[line.n - 1]!];
  const moved = now.gone - rest.gone;
  let up = 0;
  while (line.p[up * 3 + 1]! < 0) up++;
  const top = line.s[up]!;
  for (let i = 0; i < line.n; i++) {
    const s = line.s[i]!;
    if (i <= edge[0]) line.s[i] = moved + (la * (s - top)) / (s0 - top);
    else if (i <= edge[1]) line.s[i] = moved + la + ((s - s0) / (s1 - s0)) * now.length;
    else line.s[i] = moved + la + now.length + ((s - s1) / (s2 - s1)) * (out + 0.6 * (out / lb));
  }
  line.part = edge;
  return line;
}
