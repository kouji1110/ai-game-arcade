/** The bowls of lab/soba.astro: eight noodles under a lid, a hundred in a heap, when the loops came, how many. */
import { HAND, STRANDS, type Bowl } from '../../lib/lab/soba';
import type { Rnd } from '../../lib/lab/rng';
import { font, hiLine, pen, type Tones } from './kit';

type C = CanvasRenderingContext2D;
type P = [number, number];

/** Places are in bowl units: the middle is (0, 0), the rim is at 1. */
const TIP = 0.8;
const LID = 0.53;
/** Where loose end number `slot` (0 at the top, going round) sticks out. */
export function endSpot(slot: number, r = TIP): P {
  const a = ((slot + 0.5) / (HAND * 2)) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

/** A curve from a to b by way of c and d, with a noodle's waves on it. */
function wavy(a: P, c: P, d: P, b: P, waves: number, depth: number): P[] {
  const at = (t: number, i: 0 | 1) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * c[i] + 3 * (1 - t) * t * t * d[i] + t ** 3 * b[i];
  const n = 36;
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    const [x, y] = [at(t, 0), at(t, 1)];
    const [dx, dy] = [at(Math.min(1, t + 0.01), 0) - at(Math.max(0, t - 0.01), 0), at(Math.min(1, t + 0.01), 1) - at(Math.max(0, t - 0.01), 1)];
    const long = Math.hypot(dx, dy) || 1;
    const w = Math.sin(t * Math.PI * 2 * waves) * depth * Math.min(1, t * 6, (1 - t) * 6);
    return [x - (dy / long) * w, y + (dx / long) * w];
  });
}

export interface HandShape {
  /** Where end e sticks out. */
  slot: number[];
  /** The part of each noodle under the lid. */
  under: P[][];
  /** The part that sticks out, for each end. */
  stub: P[][];
}
export function handShape(rnd: Rnd): HandShape {
  const slot = Array.from({ length: HAND * 2 }, (_, i) => i);
  for (let i = slot.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [slot[i], slot[j]] = [slot[j]!, slot[i]!];
  }
  const inside = (): P => {
    const [a, r] = [rnd() * Math.PI * 2, 0.15 + rnd() * 0.35];
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const stub = slot.map((s) => wavy(endSpot(s, LID - 0.05), endSpot(s, 0.6), endSpot(s, 0.72), endSpot(s), 1.5, 0.028));
  const under = Array.from({ length: HAND }, (_, n) => wavy(endSpot(slot[n * 2]!, LID - 0.05), inside(), inside(), endSpot(slot[n * 2 + 1]!, LID - 0.05), 2.5, 0.03));
  return { slot, under, stub };
}
/** The noodle drawn when two ends are tied. */
function knot(a: P, b: P): P[] {
  const mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const pull = 0.5;
  const c: P = [a[0] * pull + mid[0] * 0.25, a[1] * pull + mid[1] * 0.25];
  const d: P = [b[0] * pull + mid[0] * 0.25, b[1] * pull + mid[1] * 0.25];
  return wavy(a, c, d, b, 2.5, 0.026);
}
function trace(c: C, pts: readonly P[], to: (p: P) => P) {
  pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...to(p)));
}
/** A plain noodle: buckwheat grey with a darker edge. */
function noodle(c: C, t: Tones, width: number, lines: () => void) {
  c.lineCap = c.lineJoin = 'round';
  for (const [style, w] of [[t.text, width + 2.5], [t.muted, width]] as const) {
    c.beginPath();
    lines();
    c.strokeStyle = style;
    c.lineWidth = w;
    c.stroke();
  }
}
function dish(c: C, t: Tones, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, r - 8, 0, 7);
  c.fillStyle = t.bg;
  c.fill();
  c.lineWidth = 14;
  c.strokeStyle = t.text;
  c.stroke();
  c.beginPath();
  c.arc(x, y, r - 8, 0, 7);
  c.lineWidth = 2;
  c.strokeStyle = t.hi;
  c.stroke();
}

/** Which ends are on a closed loop. */
function closedEnds(b: Bowl): boolean[] {
  const out = b.tie.map(() => false);
  for (let e = 0; e < b.tie.length; e++) {
    if (out[e]) continue;
    const walk: number[] = [];
    let at = e;
    do {
      walk.push(at, at ^ 1);
      at = b.tie[at ^ 1]!;
    } while (at !== -1 && at !== e);
    if (at === e) for (const k of walk) out[k] = true;
  }
  return out;
}

export function drawHand(canvas: HTMLCanvasElement, b: Bowl, shape: HandShape, held: number) {
  if (!canvas.clientWidth) return;
  const { c, w, t } = pen(canvas);
  const R = w / 2;
  const to = ([x, y]: P): P => [R + x * R, R + y * R];
  const width = Math.max(5, R * 0.036);
  dish(c, t, R, R, R);
  const closed = closedEnds(b);
  const open = !b.loose.length;
  const pairs = b.tie.flatMap((y, x) => (y > x ? [[x, y] as const] : []));
  for (let e = 0; e < shape.stub.length; e++) if (!closed[e]) noodle(c, t, width, () => trace(c, shape.stub[e]!, to));
  if (!open) {
    c.beginPath();
    c.arc(R, R, R * LID, 0, 7);
    c.fillStyle = t.soft;
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = t.text;
    c.stroke();
    c.beginPath();
    c.arc(R, R, R * 0.13, 0, 7);
    c.stroke();
  }
  for (const [x, y] of pairs) if (!closed[x]) noodle(c, t, width, () => trace(c, knot(endSpot(shape.slot[x]!), endSpot(shape.slot[y]!)), to));
  // Closed loops come up over the lid, whole.
  hiLine(c, t, width, () => {
    shape.under.forEach((p, n) => closed[n * 2] && trace(c, p, to));
    shape.stub.forEach((p, e) => closed[e] && trace(c, p, to));
    for (const [x, y] of pairs) if (closed[x]) trace(c, knot(endSpot(shape.slot[x]!), endSpot(shape.slot[y]!)), to);
  });
  const dot = (p: P, r: number, fill: string) => {
    c.beginPath();
    c.arc(...to(p), r, 0, 7);
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = t.text;
    c.stroke();
  };
  // Knots.
  for (const [x, y] of pairs) for (const e of [x, y]) dot(endSpot(shape.slot[e]!), width * 0.75, t.text);
  for (const e of b.loose) dot(endSpot(shape.slot[e]!), e === held ? width * 2.2 : width * 1.25, e === held ? t.hi : t.bg);
}

export interface PotShape {
  ends: P[];
  strands: P[][];
}
export function potShape(rnd: Rnd): PotShape {
  const ends: P[] = [];
  const strands = Array.from({ length: STRANDS }, () => {
    const [a, r] = [rnd() * Math.PI * 2, Math.sqrt(rnd()) * 0.66];
    const mid: P = [Math.cos(a) * r, Math.sin(a) * r];
    const turn = rnd() * Math.PI * 2;
    const half = 0.13 + rnd() * 0.08;
    const p: P = [mid[0] - Math.cos(turn) * half, mid[1] - Math.sin(turn) * half];
    const q: P = [mid[0] + Math.cos(turn) * half, mid[1] + Math.sin(turn) * half];
    const side = (rnd() - 0.5) * 0.26;
    ends.push(p, q);
    const c: P = [mid[0] - Math.sin(turn) * side, mid[1] + Math.cos(turn) * side];
    return wavy(p, c, c, q, 1.5, 0.022);
  });
  return { ends, strands };
}

/** The knots are not drawn (a hundred of them are a net, not a bowl of soba): a dot on each tied end, and a line for the tie being made. */
export function drawPot(canvas: HTMLCanvasElement, b: Bowl, s: PotShape, latest?: [number, number]) {
  if (!canvas.clientWidth) return;
  const { c, w, t } = pen(canvas);
  const R = w / 2;
  const to = ([x, y]: P): P => [R + x * R * 0.96, R + y * R * 0.96];
  const width = Math.max(3, R * 0.018);
  dish(c, t, R, R, R);
  const closed = closedEnds(b);
  noodle(c, t, width, () => s.strands.forEach((p, n) => !closed[n * 2] && trace(c, p, to)));
  hiLine(c, t, width, () => s.strands.forEach((p, n) => closed[n * 2] && trace(c, p, to)));
  c.fillStyle = t.text;
  b.tie.forEach((y, x) => {
    if (y < 0) return;
    c.beginPath();
    c.arc(...to(s.ends[x]!), width * 0.6, 0, 7);
    c.fill();
  });
  if (!latest) return;
  const [a, z] = [to(s.ends[latest[0]]!), to(s.ends[latest[1]]!)];
  hiLine(c, t, 2, () => {
    c.moveTo(...a);
    c.lineTo(...z);
  });
  for (const p of [a, z]) {
    c.beginPath();
    c.arc(...p, 7, 0, 7);
    c.fillStyle = t.hi;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = t.text;
    c.stroke();
  }
}

/** A band from the first tie to the last: a mark where each loop was born. */
export function drawWhen(canvas: HTMLCanvasElement, born: readonly number[], tied: number, all: number) {
  if (!canvas.clientWidth) return;
  const { c, w, t } = pen(canvas);
  const [left, right] = [8, w - 8];
  const X = (k: number) => left + ((k - 0.5) / all) * (right - left);
  c.font = font(12, false);
  c.textBaseline = 'middle';
  c.fillStyle = t.muted;
  c.textAlign = 'left';
  c.fillText('1回め', left, 56);
  c.textAlign = 'right';
  c.fillText(`${all}回め`, right, 56);
  c.textAlign = 'center';
  c.fillText('輪ができた回', w / 2, 56);
  c.fillStyle = t.soft;
  c.fillRect(left, 18, right - left, 20);
  c.fillStyle = t.muted;
  c.fillRect(left, 18, ((right - left) * tied) / all, 20);
  for (const k of born) {
    c.beginPath();
    c.roundRect(X(k) - 3, 6, 6, 38, 3);
    c.fillStyle = t.hi;
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = t.text;
    c.stroke();
  }
}

/** A wavy ring for the list of loops, in a box of 100 × 100; `size` is how wide it is shown. */
export function ringPath(size: number): string {
  const waves = Math.max(5, Math.round(size / 16));
  const stroke = (7 / size) * 100;
  const deep = Math.min(4, ((size < 60 ? 1.6 : 3) / size) * 100);
  const r = 50 - stroke - deep;
  return (
    Array.from({ length: waves * 8 }, (_, i) => {
      const a = (i / (waves * 8)) * Math.PI * 2;
      const d = r + Math.sin(a * waves) * deep;
      return `${i ? 'L' : 'M'}${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`;
    }).join('') + 'Z'
  );
}

/** How many bowls ended with 1, 2, 3 … loops, and the mean. */
export function drawBars(canvas: HTMLCanvasElement, tally: readonly number[], mean?: number) {
  if (!canvas.clientWidth) return;
  const { c, w, h, t } = pen(canvas);
  const last = Math.max(10, tally.length - 1);
  const [left, right, top, foot] = [8, w - 8, 60, h - 44];
  const step = (right - left) / last;
  const X = (n: number) => left + (n - 0.5) * step;
  const most = Math.max(10, ...tally.filter(Boolean));
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = t.muted;
  c.font = font(12, false);
  c.fillText('1杯にできた輪の数（こ）', w / 2, foot + 33);
  c.textAlign = 'left';
  c.fillText('どんぶりの数（杯）', 4, 12);
  c.textAlign = 'center';
  c.fillRect(left, foot, right - left, 1);
  for (let n = 1; n <= last; n++) {
    c.fillStyle = t.muted;
    c.font = font(12, false);
    c.fillText(String(n), X(n), foot + 13);
    const v = tally[n] ?? 0;
    if (!v) continue;
    const y = foot - (v / most) * (foot - top - 16);
    c.fillStyle = t.text;
    c.beginPath();
    c.roundRect(X(n) - step * 0.38, y, step * 0.76, foot - y, [5, 5, 0, 0]);
    c.fill();
  }
  // The numbers go on last, over the line of the mean, with the page's ground round them.
  const numbers = () => {
    c.font = font(step < 30 ? 10 : 13);
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.strokeStyle = t.surface;
    c.fillStyle = t.text;
    tally.forEach((v, n) => {
      if (!v) return;
      const y = foot - (v / most) * (foot - top - 16) - 9;
      c.strokeText(String(v), X(n), y);
      c.fillText(String(v), X(n), y);
    });
  };
  if (mean === undefined) return numbers();
  const x = X(mean);
  hiLine(c, t, 3, () => {
    c.moveTo(x, 34);
    c.lineTo(x, foot);
  });
  numbers();
  const says = `平均 ${mean.toFixed(2)}こ`;
  c.font = font(13);
  const wide = c.measureText(says).width + 18;
  const bx = Math.max(left, Math.min(right - wide, x - wide / 2));
  c.fillStyle = t.hi;
  c.beginPath();
  c.roundRect(bx, 22, wide, 24, 12);
  c.fill();
  c.fillStyle = t.onHi;
  c.fillText(says, bx + wide / 2, 35);
}
