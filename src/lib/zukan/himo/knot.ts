/**
 * Is it a knot? The question is not left to the eye. From the points of a rope (x, y, height) come its crossings, from the
 * crossings its Jones polynomial, the same sum that was used on real shaken string in 2007 (Raymer and Smith, PNAS).
 * A plain rope gives 1. A different answer proves a knot; for every knot of up to nine crossings, and a great many more,
 * an answer of 1 proves that there is none.
 */
export interface Crossing {
  /** Where on the way (point number and part) it is met first and second. */
  a: number;
  b: number;
  /** Does the first pass go over? */
  over: boolean;
  /** Right-handed +1, left-handed -1. */
  sign: 1 | -1;
  x: number;
  y: number;
}

/** Every place where the line passes itself, seen from above. `p` is x, y, z after each other, y down the page. */
export function crossings(p: ArrayLike<number>): Crossing[] {
  const n = p.length / 3;
  const found: Crossing[] = [];
  for (let i = 0; i < n - 1; i++) {
    const [ax, ay, az] = [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!];
    const [bx, by, bz] = [p[i * 3 + 3]! - ax, p[i * 3 + 4]! - ay, p[i * 3 + 5]! - az];
    for (let j = i + 2; j < n - 1; j++) {
      const [cx, cy, cz] = [p[j * 3]!, p[j * 3 + 1]!, p[j * 3 + 2]!];
      const [dx, dy, dz] = [p[j * 3 + 3]! - cx, p[j * 3 + 4]! - cy, p[j * 3 + 5]! - cz];
      const det = bx * dy - by * dx;
      if (Math.abs(det) < 1e-12) continue;
      const t = ((cx - ax) * dy - (cy - ay) * dx) / det;
      const u = ((cx - ax) * by - (cy - ay) * bx) / det;
      if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
      const over = az + bz * t > cz + dz * u;
      // With y up the page: over crossed with under, seen from above
      const turn = over ? -det : det;
      found.push({ a: i + t, b: j + u, over, sign: turn > 0 ? 1 : -1, x: ax + bx * t, y: ay + by * t });
    }
  }
  return found.sort((l, r) => l.a - r.a);
}
export const writhe = (list: readonly Crossing[]) => list.reduce((sum, c) => sum + c.sign, 0);

/** Over and under in the order they are met, as o and u. */
export function overUnder(list: readonly Crossing[]): string {
  return list
    .flatMap((c) => [[c.a, c.over] as const, [c.b, !c.over] as const])
    .sort((l, r) => l[0] - r[0])
    .map(([, over]) => (over ? 'o' : 'u'))
    .join('');
}

type Poly = Map<number, number>;
const add = (into: Poly, from: Poly, shift: number, times: number) => {
  for (const [k, v] of from) {
    const now = (into.get(k + shift) ?? 0) + v * times;
    if (now) into.set(k + shift, now);
    else into.delete(k + shift);
  }
};

/**
 * The Jones polynomial of the rope with its two ends joined far away, as powers of t: { 1: 1, 3: 1, 4: -1 } is t + t³ − t⁴,
 * the right-handed trefoil. (Kauffman's way: every crossing is opened both ways, the loops that are left are counted.)
 */
export function jones(list: readonly Crossing[]): Map<number, number> {
  const w = writhe(list);
  const n = list.length;
  if (!n) return new Map([[0, 1]]);
  // Name the pieces of rope between the crossings 0 … 2n−1, and write each crossing as its four pieces, going round
  const stops = list.flatMap((c, i) => [{ at: c.a, i, first: true }, { at: c.b, i, first: false }]).sort((l, r) => l.at - r.at);
  const piece: { in: number; out: number }[][] = list.map(() => []);
  stops.forEach((s, k) => (piece[s.i]![s.first ? 0 : 1] = { in: k, out: (k + 1) % (2 * n) }));
  const four = list.map((c, i) => {
    const [first, second] = [piece[i]![0]!, piece[i]![1]!];
    const [over, under] = c.over ? [first, second] : [second, first];
    // From where the lower one comes in, against the clock
    return c.sign > 0 ? [under.in, over.out, under.out, over.in] : [under.in, over.in, under.out, over.out];
  });
  // Open them one after the other; what is remembered is only which loose ends belong together
  let states = new Map<string, { ends: Map<number, number>; sum: Poly }>([['', { ends: new Map(), sum: new Map([[0, 1]]) }]]);
  const left = new Set(four.keys());
  const open = new Set<number>();
  while (left.size) {
    // The one with most pieces already in hand keeps the list short
    const i = [...left].reduce((best, k) => (four[k]!.filter((e) => open.has(e)).length > four[best]!.filter((e) => open.has(e)).length ? k : best));
    left.delete(i);
    for (const e of four[i]!) if (!open.delete(e)) open.add(e);
    const [a, b, c, d] = four[i] as [number, number, number, number];
    const next: typeof states = new Map();
    for (const { ends, sum } of states.values()) {
      for (const [shift, pairs] of [[1, [[a, b], [c, d]]], [-1, [[a, d], [b, c]]]] as const) {
        const now = new Map(ends);
        let loops = 0;
        for (const [p, q] of pairs) {
          const [pp, qq] = [now.get(p) ?? p, now.get(q) ?? q];
          now.delete(p);
          now.delete(q);
          // Two pieces of the same name meet: a piece that begins and ends at this crossing
          if (p === q) loops++;
          else if (pp === q) loops++;
          else {
            now.set(pp, qq);
            now.set(qq, pp);
          }
        }
        let poly: Poly = new Map([...sum].map(([k, v]) => [k + shift, v]));
        for (let l = 0; l < loops; l++) {
          const more: Poly = new Map();
          add(more, poly, 2, -1);
          add(more, poly, -2, -1);
          poly = more;
        }
        const key = [...now].sort((l, r) => l[0] - r[0]).join(';');
        const same = next.get(key);
        if (same) add(same.sum, poly, 0, 1);
        else next.set(key, { ends: now, sum: poly });
      }
    }
    states = next;
  }
  const all = [...states.values()][0]!.sum;
  // One loop too many was counted: divide by (−A² − A⁻²)
  const rest = new Map(all);
  const one: Poly = new Map();
  while (rest.size) {
    const top = Math.max(...rest.keys());
    const v = -rest.get(top)!;
    one.set(top - 2, v);
    add(rest, new Map([[top - 2, v]]), 2, 1);
    add(rest, new Map([[top - 2, v]]), -2, 1);
  }
  const sign = w % 2 ? -1 : 1;
  return new Map([...one].map(([k, v]) => [(k - 3 * w) / -4 || 0, v * sign] as [number, number]).sort((l, r) => l[0] - r[0]));
}
/** The polynomial as a word, to compare: "1:1 3:1 4:-1". */
export const word = (v: Map<number, number>) => [...v].sort((l, r) => l[0] - r[0]).map(([k, c]) => `${k}:${c}`).join(' ');
export const isPlain = (list: readonly Crossing[]) => word(jones(list)) === '0:1';
export function lengthOf(p: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 3; i < p.length; i += 3) sum += Math.hypot(p[i]! - p[i - 3]!, p[i + 1]! - p[i - 2]!, p[i + 2]! - p[i - 1]!);
  return sum;
}
