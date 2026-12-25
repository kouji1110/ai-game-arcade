/**
 * 「だれも合図しない拍手」 (/lab/hakushu/): two hundred people who clap at their own speed and lean a little towards what they hear
 * (蔵本モデル). Their speeds are spread evenly between SLOW and FAST, so that the change comes in one jump: below `EDGE` nothing.
 */
import type { Rnd } from './rng';

export const PEOPLE = 200;
/** Claps a second. */
export const SLOW = 1.6;
export const FAST = 2.2;
export const STEPS = 10;
const TURN = Math.PI * 2;
/** Where the theory puts the jump for an endless crowd: 4γ/π, γ = half the spread. */
export const EDGE = (4 * (((FAST - SLOW) / 2) * TURN)) / Math.PI;
/** The knob from 0 to 10; the edge lies between 5 and 6. */
export const pull = (knob: number) => (knob / 5.5) * EDGE;

export interface Crowd { at: Float64Array; speed: Float64Array }
export function crowd(rnd: Rnd): Crowd {
  return { at: Float64Array.from({ length: PEOPLE }, () => rnd() * TURN), speed: Float64Array.from({ length: PEOPLE }, (_, i) => (SLOW + ((FAST - SLOW) * (i + 0.5)) / PEOPLE) * TURN) };
}
/** How much together: 0 = everybody at another moment, 1 = one single clap. */
export function together(at: Float64Array): { r: number; mid: number } {
  let [x, y] = [0, 0];
  for (const a of at) (x += Math.cos(a)), (y += Math.sin(a));
  return { r: Math.hypot(x, y) / at.length, mid: Math.atan2(y, x) };
}
/** A moment later. `clap` is called for everybody whose hands have just met. */
export function step(c: Crowd, k: number, dt: number, clap?: (i: number) => void): number {
  const { r, mid } = together(c.at);
  for (let i = 0; i < c.at.length; i++) {
    const next = c.at[i]! + (c.speed[i]! + k * r * Math.sin(mid - c.at[i]!)) * dt;
    if (next >= TURN) clap?.(i);
    c.at[i] = next >= TURN ? next - TURN : next;
  }
  return r;
}
/** Everybody begins anyhow, claps for `sec` seconds, and the last third is measured. */
export function settle(rnd: Rnd, knob: number, sec = 45): { crowd: Crowd; r: number } {
  const c = crowd(rnd);
  const n = Math.round(sec * 40);
  let sum = 0;
  let m = 0;
  for (let i = 0; i < n; i++) {
    const r = step(c, pull(knob), 1 / 40);
    if (i > n * 0.67) (sum += r), m++;
  }
  return { crowd: c, r: sum / m };
}
