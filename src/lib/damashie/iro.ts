/**
 * 「玉の色は、変わっている？」: 119この玉の色は、いつも同じ速さで変わっている。輪がゆれているあいだは、それに気づきにくい。
 * 色（hueAt）は、つまみのことを何も知らない: つまみが止めるのは、輪の動きだけ。
 */
const mod = (n: number, m: number) => ((n % m) + m) % m;
/** Where a ball sits in the ring and which colour it begins with; the same on every device. */
export const RING: readonly { x: number; y: number; hue: number }[] = (() => {
  let seed = 41;
  const next = () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;
  const out: { x: number; y: number; hue: number }[] = [];
  for (let i = 0; i < 9000 && out.length < 119; i++) {
    const [a, r] = [next() * Math.PI * 2, 165 + next() * 175];
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    if (out.every((p) => Math.hypot(p.x - x, p.y - y) > 41)) out.push({ x, y, hue: next() * 360 });
  }
  return out;
})();
/** The colour of ball i at t seconds: once round all colours in 3.6 seconds, whatever the ring does. */
export const hueAt = (i: number, t: number) => mod(RING[i]!.hue + t * 100, 360);
/** How far the ring is turned: to and fro at one speed. `k` 1 = it stands. */
export function turnAt(k: number, t: number): number {
  const p = mod(t / 1.3, 2);
  return (1 - k) * 1.5 * ((p < 1 ? p : 2 - p) - 0.5);
}
