/**
 * 行ったところ: the addresses of the pages opened, as a JSON array, for the marks on 町の地図. Only in this browser.
 * Apart from machi.ts, because every page writes its own address here and only the map needs the town.
 */
export { MACHI_KEY } from './storage-keys';
const MAX_BEEN = 300;

export function parseBeen(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function addBeen(been: readonly string[], path: string): string[] {
  return been.includes(path) ? [...been] : [...been, path].slice(-MAX_BEEN);
}

/** Nothing lies in the street and nobody asks for advice before a visitor has opened this many pages: at a first visit nobody knew what it was for. */
export const FIRST_VISITS = 4;
export const knowsTheTown = (been: readonly string[]): boolean => been.length >= FIRST_VISITS;

/** So many houses to a file of outlines for the end of a page (scripts/machi-kage.mts). */
export const KAGE_PART = 12;

/** The id of a house on the map: `game:poi-ichimai` is `p-game-poi-ichimai`. Here, because the end of every page needs it without the town. */
export const placeId = (ref: string) => `p-${ref.replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}`;
