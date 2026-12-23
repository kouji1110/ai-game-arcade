import type { Rnd } from './rng';

/** 100 people, 100 boxes with a name each, 50 tries a person: they win only when everybody finds their own. */
export const PEOPLE = 100;
export const TRIES = 50;
export type Way = 'blind' | 'follow';
/** Whose name is in box i. */
export function fill(rnd: Rnd, n = PEOPLE): number[] {
  const names = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1));
    [names[i], names[k]] = [names[k]!, names[i]!];
  }
  return names;
}
/** The boxes this person opens, in order. The last one holds their name, unless the tries ran out. */
export function search(names: readonly number[], who: number, way: Way, rnd: Rnd, tries = TRIES): number[] {
  if (way === 'follow') {
    const opened: number[] = [];
    let box = who;
    while (opened.length < tries) {
      opened.push(box);
      if (names[box] === who) break;
      box = names[box]!;
    }
    return opened;
  }
  const order = fill(rnd, names.length).slice(0, tries);
  const at = order.findIndex((b) => names[b] === who);
  return at < 0 ? order : order.slice(0, at + 1);
}
/** Following the names always comes round again: the boxes fall into rings. Longest first. */
export function rings(names: readonly number[]): number[][] {
  const seen = new Set<number>();
  const list: number[][] = [];
  for (let i = 0; i < names.length; i++) {
    if (seen.has(i)) continue;
    const ring: number[] = [];
    for (let b = i; !seen.has(b); b = names[b]!) {
      seen.add(b);
      ring.push(b);
    }
    list.push(ring);
  }
  return list.sort((a, b) => b.length - a.length);
}
/** Everybody wins when no ring is longer than the tries: 1 − (1/51 + 1/52 + … + 1/100). */
export function chance(n = PEOPLE, tries = TRIES): number {
  let lose = 0;
  for (let k = tries + 1; k <= n; k++) lose += 1 / k;
  return 1 - lose;
}
/** Lays the rings out as real circles in a w × h field, small ones beside or inside the large ones. Returns the size of a box and where each stands. */
export function circles(list: readonly (readonly number[])[], w: number, h: number) {
  const count = list.reduce((sum, r) => sum + r.length, 0);
  for (let size = Math.min(w, h) / 5; ; size *= 0.94) {
    const radius = (n: number) => (n === 1 ? 0 : n === 2 ? size * 0.62 : (size * 1.16) / (2 * Math.sin(Math.PI / n)));
    const placed: { x: number; y: number; r: number }[] = [];
    const ok = list.every((ring) => {
      const r = radius(ring.length);
      const edge = r + size * 0.62;
      let best: { x: number; y: number; far: number } | null = null;
      for (let i = 0; i <= 36; i++) for (let k = 0; k <= 36; k++) {
        const [x, y] = [edge + ((w - edge * 2) * i) / 36, edge + ((h - edge * 2) * k) / 36];
        if (w < edge * 2 || h < edge * 2) return false;
        const free = placed.every((c) => {
          const d = Math.hypot(c.x - x, c.y - y);
          return d > c.r + r + size * 1.35 || d < c.r - r - size * 1.35;
        });
        // The largest first, in the middle; the others as near to it as they can stand
        const far = placed[0] ? Math.hypot(placed[0].x - x, placed[0].y - y) : Math.abs(x - w / 2) + Math.abs(y - h / 2);
        if (free && (!best || far < best.far)) best = { x, y, far };
      }
      if (!best) return false;
      placed.push({ x: best.x, y: best.y, r });
      return true;
    });
    if (!ok) continue;
    const at: [number, number][] = Array.from({ length: count }, () => [0, 0]);
    list.forEach((ring, k) => ring.forEach((box, i) => {
      const a = (i / ring.length) * Math.PI * 2 - Math.PI / 2;
      at[box] = [placed[k]!.x + Math.cos(a) * placed[k]!.r, placed[k]!.y + Math.sin(a) * placed[k]!.r];
    }));
    return { size, at };
  }
}
