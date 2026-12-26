/**
 * How the people of 「みんなの一生、早送り」 walk (the plan is in parade.ts). The road passes at the pace of the
 * years, so the number of steps is not chosen: it follows from the way gone over the road and the length of a
 * stride, and a foot that is down stays where it is (gait.ts).
 */
import { clamp01, ease, lerp, type Pt } from './engine';
import { bornAt, stopAt, type Lead, type Walker } from './parade';

/** Road length of one year: short enough that a grown-up walks it in about two steps a second. */
export const YEAR_W = 280;
/** Years somebody taking over the lead needs to reach the middle, unhurried. */
const HANDOVER = 5;
/** Years the cart needs from the door to its place; it is there before the first step. */
const SETTLE = 1;

/** Height at an age, 1 for a grown-up. */
export function heightAt(age: number): number {
  const steps: readonly Pt[] = [[0, 0.4], [1, 0.44], [3, 0.55], [6, 0.68], [10, 0.8], [14, 0.93], [17, 1], [60, 1], [90, 0.9]];
  const i = steps.findIndex(([a]) => a > age);
  if (i <= 0) return i ? steps[steps.length - 1][1] : steps[0][1];
  const [a, b] = [steps[i - 1], steps[i]];
  return lerp(a[1], b[1], (age - a[0]) / (b[0] - a[0]));
}

/**
 * The walk of an age, in hundredths of the walker's own height: half a stride, the share of a cycle a foot is
 * down (under a half is a trot, both feet off for a moment: how small children keep up), how high a foot comes
 * and how far the body rises (negative: it is highest between two steps, as in running).
 */
export function gaitAt(age: number): { stride: number; down: number; lift: number; rise: number } {
  const trot = 1 - clamp01((age - 6) / 7);
  const old = clamp01((age - 62) / 20);
  return {
    stride: lerp(lerp(17, 21, clamp01((age - 3) / 14)), 19, old),
    down: lerp(0.58, 0.33, trot),
    lift: lerp(lerp(6, 8, trot), 3, old),
    rise: lerp(lerp(0.015, -0.03, trot), 0.008, old),
  };
}

/** Cycles walked per road unit, summed over the years of age, for somebody of size 1. */
const STEP = 0.25;
const CYCLES = new Float64Array(121 / STEP);
for (let i = 1; i < CYCLES.length; i++) {
  const age = (i - 0.5) * STEP;
  const g = gaitAt(age);
  CYCLES[i] = CYCLES[i - 1] + (STEP * g.down) / (2 * g.stride * heightAt(age));
}
function cyclesAt(age: number): number {
  const at = Math.min(CYCLES.length - 2, Math.max(0, age / STEP));
  const i = Math.floor(at);
  return lerp(CYCLES[i], CYCLES[i + 1], at - i);
}

/**
 * Where someone walks: sideways from the middle (−1…1) and how near (0 far, 1 near). The middle is
 * kept free for the one to follow.
 */
export function placeOf(index: number, count: number): { side: number; near: number } {
  const rank = Math.floor(index / 2) + 1;
  const far = rank / Math.max(1, Math.ceil(count / 2));
  return { side: (index % 2 ? 1 : -1) * (0.24 + 0.76 * far), near: (((index * 2) % 3) / 2) * 0.7 };
}

export interface March {
  /** Where along the road, in years, and how far before or behind that year, in road units. */
  at: number;
  offset: number;
  age: number;
  near: number;
  /** 0 at the door, 1 in their place. */
  settle: number;
  size: number;
  /** The step, in radians (see `foot`). */
  phase: number;
}

/** Someone at a time, on a picture `hw` wide from the middle to the edge. */
export function march(who: Walker, index: number, count: number, leads: readonly Lead[], time: number, hw: number, tall: boolean): March {
  const { side, near } = placeOf(index, count);
  const at = Math.min(Math.max(time, bornAt(who)), stopAt(who));
  const age = at - who.born;
  const sizeOf = (n: number) => lerp(2.1, 2.75, n) * (tall ? 1.05 : 1);
  // Whoever takes over the lead walks up to the middle, in front.
  const from = leads.find((l) => l.id === who.id)?.from;
  const born = from === bornAt(who);
  const k = from === undefined || time < from ? 0 : born ? 1 : ease((time - from) / HANDOVER);
  const nearNow = lerp(near, 1, k);
  const settle = ease((time - bornAt(who)) / SETTLE);
  const full = side * hw * 0.74;
  const offset = lerp(-0.18 * YEAR_W, full * (1 - k), settle);

  const own = sizeOf(born ? 1 : near);
  const start = from === undefined || born ? Infinity : from - who.born;
  let cycles = (cyclesAt(Math.min(age, start)) * YEAR_W) / own;
  if (age > start) {
    // While they move over, their size and their pace change: summed in small pieces.
    const end = Math.min(age, start + HANDOVER);
    for (let i = 0; i < 16; i++) {
      const a = lerp(start, end, i / 16);
      const b = lerp(start, end, (i + 1) / 16);
      if (b <= a) break;
      const [ka, kb] = [ease((a - start) / HANDOVER), ease((b - start) / HANDOVER)];
      const way = YEAR_W - (full * (kb - ka)) / (b - a);
      cycles += ((cyclesAt(b) - cyclesAt(a)) * way) / sizeOf(lerp(near, 1, (ka + kb) / 2));
    }
    if (age > end) cycles += ((cyclesAt(age) - cyclesAt(end)) * YEAR_W) / sizeOf(1);
  }
  return { at, offset, age, near: nearNow, settle, size: sizeOf(nearNow), phase: cycles * Math.PI * 2 + who.hue };
}
