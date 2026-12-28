/**
 * しおり: how far the visitor has read each story, kept in this browser only.
 *
 * Stored under one key as `{ [storyId]: { p, done, at } }`:
 * - p: last reading position, 0..1
 * - done: reached the end at least once (stays true when they scroll back up)
 * - b: it was last read as a book (本をひらく), so that is where 「続き」 opens
 * - at: last update time (ms), used to keep only the newest entries
 */
export { SHIORI_KEY } from './storage-keys';

/** Positions at or past this count as finished. */
export const DONE_AT = 0.95;
/** Below this there is nothing worth resuming. */
const RESUME_FROM = 0.04;
const MAX_ENTRIES = 200;

export interface ShioriEntry {
  p: number;
  done: boolean;
  at: number;
  b?: true;
}

export type Shiori = Record<string, ShioriEntry>;

export type ShioriState = 'unread' | 'reading' | 'done';

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Reads the stored value, dropping anything malformed. Never throws. */
export function parseShiori(raw: string | null): Shiori {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const out: Shiori = {};
  for (const [id, value] of Object.entries(data as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const { p, done, at, b } = value as Record<string, unknown>;
    if (typeof p !== 'number' || !Number.isFinite(p)) continue;
    out[id] = { p: clamp01(p), done: done === true, at: typeof at === 'number' && Number.isFinite(at) ? at : 0, ...(b === true && { b: true as const }) };
  }
  return out;
}

/** The page moves by itself to where the book was shut: only reading on from there makes it the page that is read. */
const STAYED = 0.03;

/** Records a new position for one story. Returns a new object; keeps at most MAX_ENTRIES. */
export function markPosition(shiori: Shiori, id: string, position: number, now: number, inBook = false): Shiori {
  const p = clamp01(Number.isFinite(position) ? position : 0);
  const done = (shiori[id]?.done ?? false) || p >= DONE_AT;
  const before = shiori[id];
  const b = inBook || (before?.b === true && Math.abs(before.p - p) < STAYED);
  const next: Shiori = { ...shiori, [id]: { p, done, at: now, ...(b && { b: true as const }) } };
  const ids = Object.keys(next);
  if (ids.length <= MAX_ENTRIES) return next;
  const keep = new Set(ids.toSorted((a, b) => next[b].at - next[a].at).slice(0, MAX_ENTRIES));
  return Object.fromEntries(Object.entries(next).filter(([k]) => keep.has(k)));
}

/** Finished once → done; otherwise reading if there is a place to come back to. */
export function shioriState(entry: ShioriEntry | undefined): ShioriState {
  if (!entry) return 'unread';
  if (entry.done) return 'done';
  return entry.p >= RESUME_FROM ? 'reading' : 'unread';
}

/** The position to offer 「続きから」 for, or undefined when starting over makes more sense. */
export function resumePosition(entry: ShioriEntry | undefined): number | undefined {
  if (!entry || entry.p < RESUME_FROM || entry.p >= DONE_AT) return undefined;
  return entry.p;
}

/** One readable thing on the stories shelf, in shelf order. `next` is the following episode. */
export interface ShelfItem {
  id: string;
  next?: string;
}

/**
 * What the 「続きから」 bar on the stories list should offer: the most recently touched story the
 * visitor has not finished (`resume`), or, when they finished an episode, the next one they have
 * not finished (`next`). Undefined when there is nothing to come back to.
 */
export function continueTarget(
  shiori: Shiori,
  items: readonly ShelfItem[],
): { id: string; kind: 'resume' | 'next' } | undefined {
  const byId = new Map(items.map((i) => [i.id, i]));
  const touched = Object.entries(shiori)
    .filter(([id]) => byId.has(id))
    .toSorted((a, b) => b[1].at - a[1].at);
  for (const [id, entry] of touched) {
    const state = shioriState(entry);
    if (state === 'reading') return { id, kind: 'resume' };
    if (state !== 'done') continue;
    const next = byId.get(id)?.next;
    if (next && shioriState(shiori[next]) !== 'done') return { id: next, kind: 'next' };
    // Finished and nothing follows: an older unfinished story may still be worth offering.
  }
  return undefined;
}
