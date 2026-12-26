import { clamp01, ease, lerp, type Pt } from './engine';

/**
 * Walking. A foot that is down stays where it is on the ground while the body passes over it, and only the other one
 * travels: that is what tells walking from sliding. Lengths are in hundredths of the walker's height, as in figures.ts.
 */
const TAU = Math.PI * 2;
/** How much of a step's cycle a foot is on the ground; over a half, so for a moment both are. */
export const DOWN = 0.58;
/** Half the length of a step, by what is worn. */
export const STRIDE = { robe: 9, dress: 12, trousers: 13.5 } as const;

export interface Foot {
  x: number;
  /** Height over the ground, and how the foot is turned (heel up is positive). */
  up: number;
  pitch: number;
}
const part = (n: number) => n - Math.floor(n);

/** One foot against the hips; `phase` in radians, a whole cycle is two steps. */
export function foot(phase: number, stride: number, lift = 5, down = DOWN): Foot {
  const p = part(phase / TAU);
  if (p < down) {
    const k = p / down;
    return { x: lerp(stride, -stride, k), up: 0, pitch: k < 0.14 ? -0.32 * (1 - k / 0.14) : k > 0.72 ? ((k - 0.72) / 0.28) * 0.5 : 0 };
  }
  const k = (p - down) / (1 - down);
  return { x: lerp(-stride, stride, ease(k)), up: Math.sin(Math.PI * k ** 0.8) * lift, pitch: k < 0.6 ? lerp(0.5, 0, k / 0.6) : lerp(0, -0.32, (k - 0.6) / 0.4) };
}

export interface Trip {
  x: number;
  walk: number;
  /** 0 stands, 1 in full stride. */
  going: number;
}
/** From `x0` to `x1` between two moments, for somebody `h` tall: getting under way, an even pace, and coming to a stop with both feet under them. */
export function trip(t: number, [t0, t1]: readonly [number, number], [x0, x1]: readonly [number, number], h: number, stride: number = STRIDE.robe): Trip {
  const edge = Math.min(0.45, (t1 - t0) / 3);
  const s = Math.min(Math.max(t - t0, 0), t1 - t0);
  const whole = t1 - t0 - edge;
  const left = t1 - t0 - s;
  const gone = s < edge ? s ** 2 / (2 * edge) : left < edge ? whole - left ** 2 / (2 * edge) : s - edge / 2;
  const pace = Math.abs(x1 - x0) / whole / (h / 100);
  // The feet keep one beat; short steps at both ends make the way slower there, so no foot slides.
  return { x: lerp(x0, x1, gone / whole), walk: (s * pace * DOWN * TAU) / (2 * stride), going: clamp01(Math.min(s, left) / edge) };
}

/** Where the two feet are on a stair, against a body at `n` steps: each foot rests on every fourth step, the feet two apart. */
export function climbing(n: number, side: 1 | -1): { n: number; up: number } {
  const own = (n + (side > 0 ? 0 : 2)) / 4;
  const at = Math.floor(own);
  const k = own - at;
  const base = at * 4 - (side > 0 ? 0 : 2);
  // Down for the first part of the cycle, then up and over to the step four further on.
  const go = clamp01((k - 0.52) / 0.48);
  return { n: base + 1.2 + ease(go) * 4, up: Math.sin(Math.PI * go) * 1.3 };
}
/** The same as points for `Figure.feet`: a stair of `w` by `rise` for somebody `h` tall. */
export const stairFeet = (n: number, w: number, rise: number, h: number): readonly [Pt, Pt] =>
  ([-1, 1] as const).map((side) => {
    const f = climbing(n, side);
    return [((f.n - n) * w * 100) / h, (-(f.n + f.up - n) * rise * 100) / h] as Pt;
  }) as unknown as readonly [Pt, Pt];
