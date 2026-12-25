/** A whole life as one book (src/scripts/life-book.ts): the words under it, without the page. */

/** 「41〜43歳」: the years of a life that lie open. */
export function agesLabel(open: readonly number[]): string {
  if (!open.length) return '';
  const from = Math.min(...open);
  const to = Math.max(...open);
  return from === to ? `${from}歳` : `${from}〜${to}歳`;
}

/** The last year that has been read to its end when these lie open: the newest one may go on over the page. */
export function readUpTo(open: readonly number[], atTheEnd: boolean): number | undefined {
  if (!open.length) return undefined;
  const newest = Math.max(...open);
  if (atTheEnd) return newest;
  const before = open.filter((a) => a < newest);
  return before.length ? Math.max(...before) : undefined;
}
