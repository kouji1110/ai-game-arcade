/**
 * しおり for いくつもの一生: per person, how far the visitor has read and how far the life
 * was written when they last came. Kept in this browser only, under one key:
 * `{ [slug]: { read, seen, at } }`
 * - read: the oldest age whose lines the visitor has scrolled past (-1: none yet)
 * - seen: the newest written age when they last opened the page
 * - at: last update time (ms)
 */
export { LIFE_SHIORI_KEY } from './storage-keys';

const MAX_ENTRIES = 300;

export interface LifeMark {
  read: number;
  seen: number;
  at: number;
}

export type LifeShiori = Record<string, LifeMark>;

const age = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= -1 && v < 200 ? v : fallback;

/** Reads the stored value, dropping anything malformed. Never throws. */
export function parseLifeShiori(raw: string | null): LifeShiori {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const out: LifeShiori = {};
  for (const [slug, value] of Object.entries(data as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const v = value as Record<string, unknown>;
    const seen = age(v.seen, NaN);
    if (Number.isNaN(seen)) continue;
    out[slug] = { read: age(v.read, -1), seen, at: typeof v.at === 'number' && Number.isFinite(v.at) ? v.at : 0 };
  }
  return out;
}

/** Moves one person's marks forward (they never go back). Returns a new object. */
export function markLife(
  shiori: LifeShiori,
  slug: string,
  update: { read?: number; seen?: number },
  now: number,
): LifeShiori {
  const old = shiori[slug] ?? { read: -1, seen: -1, at: 0 };
  const read = Math.max(old.read, update.read ?? -1);
  const seen = Math.max(old.seen, update.seen ?? -1);
  const next: LifeShiori = { ...shiori, [slug]: { read, seen, at: now } };
  const slugs = Object.keys(next);
  if (slugs.length <= MAX_ENTRIES) return next;
  const keep = new Set(slugs.toSorted((a, b) => next[b].at - next[a].at).slice(0, MAX_ENTRIES));
  return Object.fromEntries(Object.entries(next).filter(([k]) => keep.has(k)));
}

export interface LifeNews {
  /** Written ages that were not there on the last visit. */
  added: number[];
  /** Where to pick up reading: the first written age after `read`, if any. */
  resume?: number;
}

/**
 * What changed for a returning reader. `ages` are the written ages, in any order.
 * A first-time reader (no mark) gets nothing: everything would be "new".
 */
export function lifeNews(mark: LifeMark | undefined, ages: readonly number[]): LifeNews {
  if (!mark) return { added: [] };
  const sorted = [...ages].sort((a, b) => a - b);
  const added = sorted.filter((a) => a > mark.seen);
  const resume = mark.read < 0 ? undefined : sorted.find((a) => a > mark.read);
  return { added, resume };
}

/** Short label for the list of people, or '' when there is nothing to say. */
export function newsLabel(news: LifeNews): string {
  if (news.added.length > 0) return `前に来たときから ${news.added.length}年ぶん増えました`;
  if (news.resume !== undefined) return `${news.resume}歳から続きがあります`;
  return '';
}

/** The same in a few letters, under a portrait three abreast on a phone (the row on top of the wall tells it whole). */
export function newsBadge(news: LifeNews): string {
  if (news.added.length > 0) return `${news.added.length}年ぶん増えた`;
  return news.resume === undefined ? '' : `${news.resume}歳から続き`;
}

/** The age a "続きを読む" link should open: where reading stopped, else the first new year. */
export function nextAge(news: LifeNews): number | undefined {
  return news.resume ?? news.added[0];
}
