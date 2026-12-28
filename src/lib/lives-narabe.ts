/**
 * The visitor's own year on the wall of いくつもの一生 (it stays in their browser, `aga-born`), and the lines of the lives
 * as the page's data file ships them. Whoever is as old as the visitor: 「同い年」 (onaidoshi.ts).
 */
export { BORN_KEY } from './storage-keys';

/** One person, as the page's data file ships it: the first line of every written year. */
export interface NarabePerson {
  id: string;
  short: string;
  born: number;
  hue: number;
  /** age → the first line of that year, mentions already turned into names */
  lines: Record<string, string>;
}

/** The earliest year we accept; older than every visitor and every life. */
export const BORN_MIN = 1911;

/** A stored or typed birth year, or undefined when it is not a year a visitor could be born in. */
export function parseBorn(raw: string | null | undefined, thisYear: number): number | undefined {
  if (raw == null) return undefined;
  const t = raw.trim().replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  if (!/^\d{4}$/.test(t)) return undefined;
  const n = Number(t);
  return n >= BORN_MIN && n <= thisYear ? n : undefined;
}
