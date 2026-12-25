/** 「数の1文字めは、どれが多い？」 (/lab/ichimoji/): the first digit of real numbers, here the sizes of this site's own files (Benford's law). */

export const first = (n: number): number => Number(String(Math.floor(Math.abs(n))).replace(/^0+/, '')[0] ?? 0);
/** How many of these numbers begin with 1 … 9. */
export function firsts(list: readonly number[]): number[] {
  const bins = new Array<number>(9).fill(0);
  for (const n of list) {
    const d = first(n);
    if (d) bins[d - 1]!++;
  }
  return bins;
}
/** The share (0…1) that numbers spread evenly over many sizes begin with this digit: log10(1 + 1/d). */
export const share = (d: number): number => Math.log10(1 + 1 / d);
/** About `most` of a long list, taken at even steps. */
export function evenly<T>(list: readonly T[], most: number): T[] {
  const step = Math.max(1, list.length / most);
  return Array.from({ length: Math.min(most, list.length) }, (_, i) => list[Math.floor(i * step)]!);
}
/** What grows by a tenth a day: the money on each of `days` days, from 100 on. */
export const growing = (days: number, by = 1.1): number[] => Array.from({ length: days }, (_, i) => 100 * by ** i);
