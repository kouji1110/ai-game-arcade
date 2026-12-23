/**
 * ゲームのお気に入り. The visitor's browser keeps a list of game slugs in `aga-favs`
 * (newest first). The game page toggles it; the home page and the game list show it.
 * Nothing is sent to the server.
 */
export { FAV_KEY } from './storage-keys';
export const MAX_FAVS = 40;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** What `aga-favs` holds: a JSON array of slugs; anything odd is dropped. */
export function parseFavs(raw: string | null): string[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: string[] = [];
  for (const v of data) {
    if (typeof v === 'string' && SLUG.test(v) && !out.includes(v)) out.push(v);
    if (out.length >= MAX_FAVS) break;
  }
  return out;
}

/** Adds the slug at the front, or removes it if it is already there. */
export function toggleFav(favs: readonly string[], slug: string): string[] {
  if (favs.includes(slug)) return favs.filter((s) => s !== slug);
  return [slug, ...favs].slice(0, MAX_FAVS);
}

/** Keeps only favourites that are still published, in the visitor's order. */
export function knownFavs(favs: readonly string[], known: Iterable<string>): string[] {
  const set = new Set(known);
  return favs.filter((s) => set.has(s));
}
