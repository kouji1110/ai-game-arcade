/**
 * What somebody wrote, stroke by stroke with its times, in one short text: the part behind the `#` of a link.
 * People keep these links: when the form changes, add a new first letter and keep reading the old ones.
 */
import { SHEETS, TICKS } from './ink';

/** At `t` (sixtieths of a second since the brush came down) the hand was at (x, y). */
export interface Point { t: number; x: number; y: number }
export interface Stroke {
  /** 0 thick, 1 thin. */
  brush: number;
  /** The brush was dipped before it. */
  dip: boolean;
  /** How long the brush was in the air before it, in sixtieths. 0 for the first. */
  wait: number;
  points: Point[];
}
export interface Writing { sheet: number; strokes: Stroke[] }

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VERSION = 'a';
/** Longer than this no messenger carries it safely. */
export const LONGEST = 3000;
/** What a link had better be. */
const SHORT = 1800;
export const MOST_STROKES = 160;
const LONGEST_WAIT = 600 * TICKS;
const LONGEST_STROKE = 120 * TICKS;

const put = (v: number): string => {
  let out = '';
  let rest = v;
  do {
    out += LETTERS[(rest & 31) | (rest > 31 ? 32 : 0)];
    rest = Math.floor(rest / 32);
  } while (rest > 0);
  return out;
};
const sign = (v: number): number => (v < 0 ? -v * 2 - 1 : v * 2);
const unsign = (v: number): number => (v % 2 ? -(v + 1) / 2 : v / 2);
const sum = (text: string): string => {
  let s = 7;
  for (const c of text) s = (s * 31 + LETTERS.indexOf(c)) % 4093;
  return LETTERS[s >> 6]! + LETTERS[s & 63]!;
};

/** Leaves out every point that the straight way between its neighbours (in place and in time) already tells within `off`. */
export function thin(points: readonly Point[], off: number): Point[] {
  if (points.length <= 2) return [...points];
  const a = points[0]!;
  const b = points.at(-1)!;
  let worst = 0;
  let at = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!;
    const k = b.t === a.t ? 0 : (p.t - a.t) / (b.t - a.t);
    const dx = a.x + (b.x - a.x) * k - p.x;
    const dy = a.y + (b.y - a.y) * k - p.y;
    const d = dx * dx + dy * dy;
    if (d > worst) { worst = d; at = i; }
  }
  if (worst <= off * off) return [a, b];
  return [...thin(points.slice(0, at + 1), off).slice(0, -1), ...thin(points.slice(at), off)];
}

const write = (w: Writing, off: number): string => {
  let out = VERSION + put(w.sheet) + put(w.strokes.length);
  let px = 0;
  let py = 0;
  for (const s of w.strokes) {
    const points = thin(s.points, off);
    out += put(s.brush + (s.dip ? 2 : 0)) + put(Math.round(Math.min(s.wait, LONGEST_WAIT) / 6)) + put(points.length);
    let t = 0;
    for (const p of points) {
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      out += put(p.t - t) + put(sign(x - px)) + put(sign(y - py));
      t = p.t;
      px = x;
      py = y;
    }
  }
  return out + sum(out);
};

/** As exact as fits into a link. `null`: too much for one. */
export function pack(w: Writing): string | null {
  for (const [off, most] of [[1.4, SHORT], [2.2, SHORT], [3, LONGEST], [4.5, LONGEST], [6.5, LONGEST]] as const) {
    const text = write(w, off);
    if (text.length <= most) return text;
  }
  return null;
}

export function unpack(text: string): Writing | null {
  if (text.length > LONGEST || text.length < 6 || text[0] !== VERSION || sum(text.slice(0, -2)) !== text.slice(-2)) return null;
  const end = text.length - 2;
  let at = 1;
  let broken = false;
  const take = (): number => {
    let v = 0;
    let by = 1;
    for (let k = 0; k < 6; k++) {
      const n = at < end ? LETTERS.indexOf(text[at++]!) : -1;
      if (n < 0) { broken = true; return 0; }
      v += (n & 31) * by;
      if (n < 32) return v;
      by *= 32;
    }
    broken = true;
    return 0;
  };
  const sheet = take();
  const size = SHEETS[sheet];
  const many = take();
  if (broken || !size || many < 1 || many > MOST_STROKES) return null;
  const strokes: Stroke[] = [];
  let x = 0;
  let y = 0;
  for (let s = 0; s < many; s++) {
    const how = take();
    const wait = take() * 6;
    const count = take();
    if (broken || how > 3 || wait > LONGEST_WAIT || count < 1 || count > LONGEST) return null;
    const points: Point[] = [];
    let t = 0;
    for (let k = 0; k < count; k++) {
      t += take();
      x += unsign(take());
      y += unsign(take());
      if (broken || t > LONGEST_STROKE || x < -60 || y < -60 || x > size.w + 60 || y > size.h + 60) return null;
      points.push({ t, x, y });
    }
    strokes.push({ brush: how & 1, dip: how > 1, wait, points });
  }
  return at === end ? { sheet, strokes } : null;
}

/** Where the hand is `t` sixtieths into a stroke. */
export function handAt(s: Stroke, t: number): Point {
  const { points } = s;
  let k = 1;
  while (k < points.length && points[k]!.t < t) k++;
  const a = points[k - 1]!;
  const b = points[k] ?? a;
  const f = b.t === a.t ? 1 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
  return { t, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}
