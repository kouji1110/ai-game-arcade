/**
 * でたらめに、押してください: a machine that says beforehand whether left (0) or right (1) comes next. It keeps, for the
 * last 0 to 5 presses, what came after them before, and trusts the length of memory that has lately been right most often.
 * The idea is Shannon's machine of 1953 (what did this person do last time in the same spot?). It never sees the press first.
 */
export type Side = 0 | 1;
export const DEEPEST = 5;
/** How fast an old success is forgotten. */
const FADE = 0.93;

export interface Guess {
  side: Side;
  /** The last presses it goes by, oldest first. Empty: it only knows which side is pressed more. */
  after: Side[];
  /** Out of `times` that this came up before, `same` went the way it says. 0: a shot in the dark. */
  same: number;
  times: number;
}

export class Reader {
  readonly presses: Side[] = [];
  /** Presses that were foretold. */
  hits = 0;
  private readonly seen: Map<string, [number, number]>[] = Array.from({ length: DEEPEST + 1 }, () => new Map());
  private readonly trust: number[] = Array.from({ length: DEEPEST + 1 }, () => 0);

  private tail(depth: number): Side[] {
    return depth ? this.presses.slice(-depth) : [];
  }
  /** What a memory of this length says, or null when this has never come up. */
  private says(depth: number): Guess | null {
    if (this.presses.length < depth) return null;
    const after = this.tail(depth);
    const [left, right] = this.seen[depth]!.get(after.join('')) ?? [0, 0];
    if (left === right) return null;
    return { side: right > left ? 1 : 0, after, same: Math.max(left, right), times: left + right };
  }
  guess(): Guess {
    let best: Guess | null = null;
    let most = -Infinity;
    for (let d = 0; d <= DEEPEST; d++) {
      const g = this.says(d);
      if (g && this.trust[d]! > most) [best, most] = [g, this.trust[d]!];
    }
    return best ?? { side: (this.presses.at(-1) ?? 1) ? 0 : 1, after: [], same: 0, times: 0 };
  }
  /** The visitor has pressed. Returns whether the machine had said so. */
  press(side: Side): boolean {
    const hit = this.guess().side === side;
    for (let d = 0; d <= DEEPEST; d++) {
      const g = this.says(d);
      if (g) this.trust[d] = this.trust[d]! * FADE + (g.side === side ? 1 : -1);
      if (this.presses.length < d) continue;
      const key = this.tail(d).join('');
      const now = this.seen[d]!.get(key) ?? [0, 0];
      now[side]++;
      this.seen[d]!.set(key, now);
    }
    this.presses.push(side);
    if (hit) this.hits++;
    return hit;
  }
}

/** The same side how many times in a row, at the longest? */
export function longestRun(presses: readonly Side[]): number {
  let [best, now] = [0, 0];
  presses.forEach((p, i) => {
    now = i && p === presses[i - 1] ? now + 1 : 1;
    best = Math.max(best, now);
  });
  return best;
}
/** How often the side was changed, out of the times it could have been. */
export const turns = (presses: readonly Side[]): number => presses.slice(1).filter((p, i) => p !== presses[i]).length;

/** A coin presses `n` times: how many were foretold, and the longest run. */
export function coin(rnd: () => number, n: number): { hits: number; run: number } {
  const r = new Reader();
  for (let i = 0; i < n; i++) r.press(rnd() < 0.5 ? 0 : 1);
  return { hits: r.hits, run: longestRun(r.presses) };
}
/** What most of them did: the middle value. */
export const middle = (list: readonly number[]): number => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
