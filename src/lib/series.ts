/**
 * Games that are parts of one: on the walls of /games/ and /tags/ they hang as one large poster with a strip for each
 * (PosterBoard.astro), not as three that look like the same game three times (review, 2026-12-27; owner request 29).
 * Each part keeps its page and its own poster there.
 */
export interface Part {
  slug: string;
  /** What tells it from the others, in a few letters. */
  name: string;
  ground: string;
  /** What of the poster looks out of the strip: from the left, from the top, how wide (percent of the poster). No word of it cut. */
  look: readonly [number, number, number];
}
export interface Series {
  title: string;
  /** The question the strips answer: without it the name on top looked like one more button. */
  ask: string;
  ground: string;
  parts: readonly Part[];
}
export const SERIES: readonly Series[] = [
  {
    title: '俺ならこうする',
    ask: 'だれの代わりに、やりますか',
    ground: '#e2472e',
    parts: [
      { slug: 'ore-nara', name: 'イベントの係', ground: '#1b2347', look: [28, 14, 45] },
      { slug: 'ore-kantoku', name: 'サッカー監督', ground: '#17593b', look: [23, 0.5, 45] },
      { slug: 'ore-nara-mahjong', name: '麻雀のプロ', ground: '#0f6b57', look: [20, 32, 60] },
    ],
  },
];

export interface Sheet<T> {
  games: T[];
  /** Set when the sheet is a series of two parts or more; `games` are then in the order of its parts. */
  series?: Series;
}

/** The sheets of a wall in its order: a series hangs where its newest part would. A part alone on a wall is a poster like any other. */
export function sheetsOf<T extends { id: string }>(games: readonly T[]): Sheet<T>[] {
  const seen = new Set<Series>();
  return games.flatMap((game): Sheet<T>[] => {
    const series = SERIES.find((s) => s.parts.some((p) => p.slug === game.id));
    const parts = series?.parts.flatMap((p) => games.find((g) => g.id === p.slug) ?? []) ?? [];
    if (!series || parts.length < 2) return [{ games: [game] }];
    if (seen.has(series)) return [];
    seen.add(series);
    return [{ games: parts, series }];
  });
}
