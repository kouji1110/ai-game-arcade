/** What was chosen on the wall of /games/ (GameFilter.astro) is kept for a week: somebody with five minutes today has five minutes tomorrow. */
const WEEK = 7 * 86_400_000;

export function keepPicked(query: string, now: number): string | null {
  return query ? JSON.stringify({ q: query, at: now }) : null;
}
export function readPicked(raw: string | null, now: number): string {
  try {
    const { q, at } = JSON.parse(raw ?? '') as { q?: unknown; at?: unknown };
    return typeof q === 'string' && typeof at === 'number' && now - at < WEEK ? q : '';
  } catch {
    return '';
  }
}
