interface ArtworkLike {
  id: string;
  data: { title: string; publishedAt: Date; draft: boolean };
}

/** Seeds are shown as a print number, so keep them in a readable range. */
export const SEED_MAX = 9999;

/** Non-draft artworks, newest first; ties broken by title. Returns a new array. */
export function publishedArtworks<T extends ArtworkLike>(entries: readonly T[]): T[] {
  return entries
    .filter((a) => !a.data.draft)
    .toSorted(
      (a, b) =>
        b.data.publishedAt.getTime() - a.data.publishedAt.getTime() ||
        a.data.title.localeCompare(b.data.title, 'ja'),
    );
}

/** Reads `?seed=N` (1..SEED_MAX) from a query string; anything else gives undefined. */
export function parseSeed(search: string): number | undefined {
  const raw = new URLSearchParams(search).get('seed');
  if (raw === null || !/^\d{1,4}$/.test(raw)) return undefined;
  const n = Number(raw);
  return n >= 1 && n <= SEED_MAX ? n : undefined;
}

/** A seed in 1..SEED_MAX from a random number in [0, 1). */
export function seedFrom(random: number): number {
  return Math.min(SEED_MAX, Math.floor(random * SEED_MAX) + 1);
}

/** "第0042刷" style label for a seed. */
export function printLabel(seed: number): string {
  return `第${String(seed).padStart(4, '0')}刷`;
}
