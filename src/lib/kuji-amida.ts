/**
 * The あみだくじ of 「ずるができないくじ引き」. Who gets which number is decided by everybody's keys (`draw` in kuji.ts);
 * this only finds the rungs that lead there, the same ones on every device. Column c starts at the top under name c and
 * ends at the bottom at number c + 1.
 */
export interface Rung {
  /** Joins column `at` and `at + 1`. */
  at: number;
  /** How far down, 0 (top) to 1. */
  y: number;
}

/** A small generator fed by a text: the same names in the same order give the same ladder. */
function seeded(text: string): () => number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** `names` as they stand at the top, `order` who is 1st, 2nd … */
export function amida(names: readonly string[], order: readonly string[]): Rung[] {
  const n = names.length;
  if (n < 2) return [];
  const random = seeded(order.join('|'));
  /** now[c]: the number the person in column c has to reach. */
  const now = names.map((name) => order.indexOf(name));
  const steps: number[] = [];
  const cross = (at: number) => {
    steps.push(at);
    [now[at], now[at + 1]] = [now[at + 1], now[at]];
  };
  // A few rungs by chance, never the same twice running, and then only the ones still needed.
  for (let i = 0; i < n + 2; i++) {
    const at = Math.floor(random() * (n - 1));
    if (steps.at(-1) !== at || n === 2) cross(at);
  }
  for (let moved = true; moved; ) {
    moved = false;
    for (let at = 0; at < n - 1; at++)
      if (now[at] > now[at + 1]) {
        cross(at);
        moved = true;
      }
  }
  // Every rung as high as it can go without meeting another one on its two lines.
  const free = Array<number>(n).fill(0);
  const levels = steps.map((at) => {
    const level = Math.max(free[at], free[at + 1]);
    free[at] = free[at + 1] = level + 1;
    return level;
  });
  const rows = Math.max(...levels) + 1;
  return steps.map((at, i) => ({ at, y: (levels[i] + 0.3 + random() * 0.4) / rows })).toSorted((a, b) => a.y - b.y);
}

/** The way of the one who starts in a column: the corners from top to bottom, as [column, y]. */
export function way(rungs: readonly Rung[], start: number): [number, number][] {
  let at = start;
  const out: [number, number][] = [[at, 0]];
  for (const r of rungs) {
    if (r.at !== at && r.at + 1 !== at) continue;
    out.push([at, r.y]);
    at = r.at === at ? at + 1 : at - 1;
    out.push([at, r.y]);
  }
  out.push([at, 1]);
  return out;
}
