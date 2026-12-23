// How the knots of マニアック図鑑 第4巻 are laid out (scripts/musubi-tie.mjs): a path on paper with 「over, under, over …」 becomes a line
// with heights. What becomes of it when it is pulled: src/lib/zukan/himo/pull.ts.
import { crossings } from '../../src/lib/zukan/himo/knot.ts';

/** A smooth line through a few places (x, y). Returns [x, y] close together. */
export function curve(points, step = 0.1) {
  const g = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    // Centripetal, so that close places do not make loops of their own
    const k = (p, q) => Math.max(1e-4, Math.hypot(...p.map((v, c) => v - q[c])) ** 0.5);
    const [t0, t1] = [0, k(a, b)];
    const t2 = t1 + k(b, d);
    const t3 = t2 + k(d, e);
    const m = Math.max(2, Math.ceil(Math.hypot(...b.map((v, c) => v - d[c])) / step));
    for (let j = 0; j < m; j++) {
      const t = t1 + ((t2 - t1) * j) / m;
      out.push(b.map((_, c) => {
        const A1 = ((t1 - t) * a[c] + (t - t0) * b[c]) / (t1 - t0);
        const A2 = ((t2 - t) * b[c] + (t - t1) * d[c]) / (t2 - t1);
        const A3 = ((t3 - t) * d[c] + (t - t2) * e[c]) / (t3 - t2);
        const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0);
        const B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
        return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
      }));
    }
  }
  out.push([...points.at(-1)]);
  return out;
}
/** Gives a flat path its heights: `ou` says over or under at every crossing, in the order they are met. */
export function weave(points, ou, high = 0.55) {
  const flat = curve(points.map((p) => [p[0], p[1]]));
  const p = flat.flatMap(([x, y]) => [x, y, 0]);
  const list = crossings(p);
  const stops = list.flatMap((c, i) => [[c.a, i], [c.b, i]]).sort((l, r) => l[0] - r[0]);
  if (stops.length !== ou.length) throw new Error(`${stops.length} places on the way, ${ou.length} letters: ${list.map((c) => `(${c.x.toFixed(1)},${c.y.toFixed(1)})`).join(' ')}`);
  const seen = new Map();
  stops.forEach(([, i], k) => {
    if (seen.has(i) && seen.get(i) === ou[k]) throw new Error(`crossing ${i} at (${list[i].x.toFixed(1)},${list[i].y.toFixed(1)}): twice ${ou[k]}`);
    seen.set(i, ou[k]);
  });
  const at = [[-20, 0], ...stops.map(([a], k) => [a, ou[k] === 'o' ? high : -high]), [flat.length + 20, 0]];
  return flat.map(([x, y], i) => {
    const k = at.findIndex((s) => s[0] > i);
    const [[a, za], [b, zb]] = [at[k - 1], at[k]];
    const t = (i - a) / (b - a);
    return [x, y, za + (zb - za) * (t * t * (3 - 2 * t))];
  });
}
/** How near the rope comes to itself, in thicknesses (1 = it touches). */
export function closest(points) {
  let best = 9;
  const s = [0];
  for (let i = 1; i < points.length; i++) s.push(s[i - 1] + Math.hypot(...points[i].map((v, c) => v - points[i - 1][c])));
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) if (s[j] - s[i] > 1.9) best = Math.min(best, Math.hypot(...points[i].map((v, c) => v - points[j][c])));
  return best;
}
