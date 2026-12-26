/** How the posters are pasted on the walls of /games/ (PosterBoard.astro): which hang large, and what is left at the end. */

/** The widths of the wall in sheets, from a phone to a very wide window (games-board.css has the same). */
export const BOARD_COLUMNS = [3, 5, 6, 8, 10] as const;
/** With fewer than seven posters they hang larger, in fewer columns: on a phone, and on anything wider. */
export const FEW_COLUMNS = [2, 4] as const;

/** Every ninth poster hangs four times as large; the last fourteen never, so that small ones fill every hole beside them. */
export function bigSpots(count: number): number[] {
  if (count < 12) return [];
  return Array.from({ length: count }, (_, i) => i).filter((i) => i % 9 === 0 && (i === 0 || i < count - 14));
}

/** How many sheets are still free in the last row, for each width; a whole row when nothing is. */
export function endSpans(places: number): Record<number, number> {
  return Object.fromEntries([...BOARD_COLUMNS, ...FEW_COLUMNS].map((c) => [c, c - (places % c)]));
}
