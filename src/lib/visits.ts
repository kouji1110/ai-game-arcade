/**
 * 新着の印: what was added since the visitor's previous visit.
 *
 * The browser keeps the ids of every work it has already been shown (`aga-seen`).
 * At the start of a visit (a browser session) that list is frozen as the baseline,
 * so the marks stay put while the visitor walks around the site, and disappear next time.
 * A first visit has no baseline and marks nothing: everything is new then.
 */
export const SEEN_KEY = 'aga-seen';
/** Kept in sessionStorage: the seen list as it was when this visit began. */
export const SEEN_BASE_KEY = 'aga-seen-base';
const MAX_SEEN = 1000;

/** The stored id list, or null when there is none (first visit) or it is unreadable. */
export function parseSeen(raw: string | null | undefined): string[] | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : null;
  } catch {
    return null;
  }
}

/** Ids in `current` that the baseline did not know. Nothing on a first visit. */
export function newSince(known: readonly string[] | null, current: readonly string[]): string[] {
  if (!known) return [];
  const set = new Set(known);
  return current.filter((id) => !set.has(id));
}

/** The seen list after this visit, as JSON: everything known plus everything current. */
export function mergeSeen(known: readonly string[] | null, current: readonly string[]): string {
  const all = [...new Set([...(known ?? []), ...current])];
  return JSON.stringify(all.slice(-MAX_SEEN));
}
