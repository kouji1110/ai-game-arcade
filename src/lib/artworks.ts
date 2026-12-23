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

/** Moves a seed by `by`, wrapping around inside 1..SEED_MAX. */
export function stepSeed(seed: number, by: number): number {
  return ((((seed - 1 + by) % SEED_MAX) + SEED_MAX) % SEED_MAX) + 1;
}

/** "No.0042" style label for a seed. */
export function printLabel(seed: number): string {
  return `No.${String(seed).padStart(4, '0')}`;
}

/** "YYYY-MM-DD" for the calendar day in Japan (the site's home time zone). */
export function jstDayKey(date: Date): string {
  return new Date(date.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

/**
 * Which work and which picture to show as 「今日のおすすめ作品」 on a given day.
 * Works rotate in order day by day; the seed is a hash of the day, so everyone
 * sees the same print on the same day and a different one tomorrow.
 */
export function dailyPrint(dayKey: string, count: number): { index: number; seed: number } {
  const days = Math.floor(Date.parse(`${dayKey}T00:00:00Z`) / 86_400_000);
  const index = count > 0 ? ((days % count) + count) % count : 0;
  let h = 2166136261;
  for (const ch of dayKey) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return { index, seed: (h % SEED_MAX) + 1 };
}

/** Whether words on a work's own colour (`mat`) have to be light. */
export function darkMat(mat: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(mat.slice(i, i + 2), 16));
  return r! * 0.299 + g! * 0.587 + b! * 0.114 < 140;
}
