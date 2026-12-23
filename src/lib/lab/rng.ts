/** Random numbers from a seed: the same seed gives the same run (tests), the page passes a fresh one. */
export type Rnd = () => number;
export function random(seed: number): Rnd {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const fresh = (): Rnd => random(Math.floor(Math.random() * 2 ** 32));
