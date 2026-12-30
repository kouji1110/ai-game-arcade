/**
 * How the posters are pasted on the walls of /games/ and /tags/ (PosterBoard.astro). The wall ends straight at every
 * width: how many posters hang four times as large, and how many sheets wide the last one (the way on) is, are chosen
 * for each number of columns so that every row is full, whatever the number of games.
 */

/** The widths of the wall in sheets, from a phone to a very wide window (games-board.css has the same). */
export const BOARD_COLUMNS = [3, 5, 6, 8, 10] as const;
/** With fewer than seven posters they hang larger, in fewer columns: on a phone, and on anything wider. */
export const FEW_COLUMNS = [2, 4] as const;
/** On a phone the daily wall shows this many games until the rest is asked for, and the long wall about so many. */
export const FOLD = 8;
export const FOLD_LONG = 30;

/** From this many sheets across (a computer) the long wall has bare stretches between the posters. */
export const REST_FROM = 6;
/** Before which posters they come, about a third and two thirds of the way down; none on a short wall. */
export const restsAt = (count: number): number[] => (count < 40 ? [] : [Math.round(count * 0.32), Math.round(count * 0.68)]);

export interface Wall {
  /** Which posters hang four times as large (positions among the games). */
  big: number[];
  /** How many sheets wide the last one is. */
  end: number;
}

/** Pastes as a browser does with `grid-auto-flow: dense`: heading, games, end. True when no sheet is missing anywhere. */
function full(count: number, columns: number, big: ReadonlySet<number>, end: number, rests: readonly number[] = []): boolean {
  const taken: boolean[] = [];
  let from = 0;
  let last = 0;
  const put = (w: number, h: number) => {
    while (taken[from]) from++;
    for (let at = from; ; at++) {
      if ((at % columns) + w > columns) continue;
      let free = true;
      for (let y = 0; y < h && free; y++) for (let x = 0; x < w; x++) if (taken[at + y * columns + x]) free = false;
      if (!free) continue;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) taken[at + y * columns + x] = true;
      last = Math.max(last, at + (h - 1) * columns + w);
      return at;
    }
  };
  put(1, 1);
  for (let i = 0; i < count; i++) {
    if (rests.includes(i)) put(columns, 1);
    const s = big.has(i) ? 2 : 1;
    put(s, s);
  }
  const at = put(end, 1);
  const rows = Math.ceil(last / columns);
  for (let i = 0; i < rows * columns; i++) if (!taken[i]) return false;
  return Math.floor(at / columns) === rows - 1;
}

/**
 * `must`: the sheets that hang large at every width (a series, lib/series.ts). `rests`: before which posters a bare stretch as
 * wide as the wall comes (lib/wall-lines.ts); only a wall of REST_FROM sheets or more has them.
 */
export function planWall(count: number, columns: number, must: readonly number[] = [], rests: readonly number[] = []): Wall {
  // About every ninth, as on a real wall; a short one has none unless it needs one to end straight.
  const wish = count < 12 ? 0 : Math.round(count / 9);
  const most = Math.min(count, wish + columns);
  const ends = [2, 1, 3, 4].filter((w) => w <= columns);
  const tries: { n: number; end: number; cost: number }[] = [];
  for (let n = must.length; n <= Math.max(most, must.length); n++) ends.forEach((end, i) => tries.push({ n, end, cost: Math.abs(n - wish) * 3 + i * 2 + (end === 4 ? 20 : 0) }));
  tries.sort((a, b) => a.cost - b.cost);
  for (const { n, end } of tries) {
    // Spread them down the wall; where that leaves a hole, slide them all along.
    const span = Math.max(n, count - columns);
    for (let shift = 0; shift < columns * 2; shift++) {
      const big = new Set<number>(must);
      for (let i = 0; big.size < n && i < n; i++) {
        const at = i === 0 ? 0 : Math.round((i * span) / n) + shift;
        if (at < count) big.add(at);
      }
      if (big.size !== n) continue;
      if (full(count, columns, big, end, columns < REST_FROM ? [] : rests)) return { big: [...big], end };
    }
  }
  return { big: [...must], end: columns - ((count + 1 + must.length * 3) % columns) || columns };
}

/** How many posters a phone's folded wall shows: `want` or a few less, so that no sheet is missing above its button. */
export function foldAt(count: number, want: number, must: readonly number[] = []): number {
  const big = new Set(planWall(count, 3, must).big);
  for (let n = Math.min(want, count); n > 0; n--) if (full(n, 3, big, 3)) return n;
  return count;
}

/**
 * 「まずこれ」: the three that hang large at the head of /games/, before the newest (reviews of 2026-12-29: nobody could tell that
 * a few of 97 stand out; and what hung largest was only what was newest). By hand: the three that strangers scored 8 and more,
 * none of the daily ones (they have a wall of their own). Change one when something better is there, not for a change.
 */
export const FIRST = ['kabe-don', 'uchidokoro', 'oyayubi'] as const;
/** Who hangs there once one of the three has been opened: best first, by hand, liked by strangers as well. */
export const FIRST_NEXT = ['super-sniper', 'otta-dake', 'hatsuyume', 'hiza-neko', 'ore-kantoku', 'futon-made'] as const;
/** Who hangs in the three large places for this visitor: an opened one gives way to the next not yet opened, the others stay where they are. */
export function firstFor(opened: (slug: string) => boolean): string[] {
  const waiting = FIRST_NEXT.filter((slug) => !opened(slug));
  return FIRST.map((slug) => (opened(slug) ? (waiting.shift() ?? slug) : slug));
}
/** `sheets` with the ones that hold a game of `first` in front, in that order. */
export const firstOnes = <T extends { games: readonly { id: string }[] }>(sheets: readonly T[], first: readonly string[]): T[] => {
  const head = first.flatMap((id) => sheets.filter((s) => s.games.some((g) => g.id === id)));
  return [...head, ...sheets.filter((s) => !head.includes(s))];
};
