/** Where the rope ends, and what it is made of there: three strands, and the thread that keeps them together. */
import { LAY, smooth, type Line } from './draw.ts';
import type { P3 } from './pull.ts';

const TAU = Math.PI * 2;
/** A thread wound round a straight piece of rope from `a` to `b`, `turns` times. */
export function wound(a: P3, b: P3, turns: number, scale: number): Line {
  const d = [b[0] - a[0], b[1] - a[1]] as const;
  const l = Math.hypot(...d);
  const [nx, ny] = [-d[1] / l, d[0] / l];
  const list: number[] = [];
  const m = turns * 14;
  for (let i = 0; i <= m; i++) {
    const w = (i / 14) * TAU;
    const [x, y] = [a[0] + (d[0] * i) / m, a[1] + (d[1] * i) / m];
    list.push(x + nx * Math.cos(w) * 0.5, y + ny * Math.cos(w) * 0.5, a[2] + Math.sin(w) * 0.5);
  }
  return { ...smooth(list, scale), one: { of: 2, thick: (l / turns) * 1.15 } };
}
/**
 * The three strands from `from` on, along a way, opened by `loose` (0 = lying together as in the rope, 1 = as far apart as they go).
 * `s0`: how far along the rope the way begins, so that they come out of the rope where they lie in it.
 */
export function strands(way: readonly P3[], loose: number, s0: number, scale: number): Line[] {
  const at = [0];
  for (let i = 1; i < way.length; i++) at.push(at[i - 1]! + Math.hypot(way[i]![0] - way[i - 1]![0], way[i]![1] - way[i - 1]![1]));
  const all = at.at(-1)!;
  return [0, 1, 2].flatMap((k) => {
    const nodes: P3[] = way.map((p, i) => {
      const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 1)]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      const open = loose * (at[i]! / all) ** 1.5;
      // They keep the wave of the twist they had, and go apart
      const w = (s0 + at[i]!) * (TAU / LAY) + (k * TAU) / 3;
      const r = 0.268 + open * 0.16;
      const side = Math.sin(w) * r + [-1, 1, 0.05][k]! * open * 2;
      return [p[0] + nx * side, p[1] + ny * side, p[2] + Math.cos(w) * r];
    });
    const of = k === 0 ? 1 : 0;
    // The yarns at the very end
    const [tip, before] = [nodes.at(-1)!, nodes.at(-3)!];
    const l = Math.hypot(tip[0] - before[0], tip[1] - before[1]) || 1;
    const [dx, dy] = [(tip[0] - before[0]) / l, (tip[1] - before[1]) / l];
    const yarns = Array.from({ length: 9 }, (_, i): Line => {
      const [u, v] = [(((i * 5) % 9) - 4) / 4, ((i * 7) % 5) / 5];
      const long = 0.55 + v * 0.7;
      const list = [-0.5, 0, 0.5, 1].flatMap((t) => {
        const q = Math.max(0, t);
        const side = u * (0.15 + q * q * (0.14 + 0.3 * loose));
        return [tip[0] + dx * t * long - dy * side, tip[1] + dy * t * long + dx * side, tip[2] + (0.5 - v) * 0.3];
      });
      return { ...smooth(list, scale), one: { of, thick: 0.13 } };
    });
    return [{ ...smooth(nodes.flat(), scale), one: { of, thick: 0.464 } }, ...yarns];
  });
}
