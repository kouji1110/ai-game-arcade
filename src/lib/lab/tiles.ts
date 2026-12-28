/**
 * The sheets under the question on /lab/, pasted edge to edge like the posters of /games/: the last sheet (how one has done)
 * takes what is left of the last row, and where only one place is left the first sheet hangs twice as wide.
 */
/** Sheets across, from a phone to a very wide window (lab-index.css has the same). */
export const LAB_COLUMNS = [3, 5, 8, 10] as const;

export function lastSheet(count: number, columns: number): { first: 1 | 2; end: number } {
  const left = columns - (count % columns);
  return left === 1 ? { first: 2, end: columns } : { first: 1, end: left };
}
