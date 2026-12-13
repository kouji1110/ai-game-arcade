/** 最近増えたもの: the newest works across every shelf, for the top of the home page. */
export interface RecentItem {
  kind: string;
  title: string;
  href: string;
  at: Date;
}

/** The `n` newest items, newest first. Items on the same day keep their given order. */
export function newestWorks<T extends RecentItem>(items: readonly T[], n: number): T[] {
  return items
    .map((item, i) => ({ item, i }))
    .toSorted((a, b) => b.item.at.getTime() - a.item.at.getTime() || a.i - b.i)
    .slice(0, Math.max(0, n))
    .map(({ item }) => item);
}

/** A short Japan-time date such as 「12/14」. */
export function shortDate(at: Date): string {
  const [, m, d] = at.toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' }).split('-');
  return `${Number(m)}/${Number(d)}`;
}
