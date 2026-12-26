/**
 * Which games were really played in this browser: {slug: 'YYYY-MM-DD'} of the last time. A game whose page was only looked
 * at is not here, and one that writes no record of its own (a round short of the goal, one puzzle of three) is.
 */
export { PLAYED_KEY } from './storage-keys';

export function parsePlayed(raw: string | null | undefined): Record<string, string> {
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((e): e is [string, string] => typeof e[1] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e[1])));
  } catch {
    return {};
  }
}
