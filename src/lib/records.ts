/**
 * Personal records shared between games and the site.
 *
 * A game stores a short, human-readable summary of the player's best under
 * `arcade:record:<slug>` in localStorage (same origin as the site), e.g.
 *   {"label":"さいこう 1230点","updatedAt":1765400000000}
 * The site reads it to show "あなたの記録" on cards and detail pages.
 */

export const RECORD_PREFIX = 'arcade:record:';
const MAX_LABEL = 40;

export interface GameRecord {
  label: string;
  updatedAt?: number;
}

export function recordKey(slug: string): string {
  return `${RECORD_PREFIX}${slug}`;
}

/** Parses a stored record; anything malformed, empty or oversized yields null. */
export function parseRecord(raw: string | null | undefined): GameRecord | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const { label, updatedAt } = value as Record<string, unknown>;
  if (typeof label !== 'string') return null;
  const text = label.trim();
  if (!text || [...text].length > MAX_LABEL) return null;
  return typeof updatedAt === 'number' && Number.isFinite(updatedAt) ? { label: text, updatedAt } : { label: text };
}
