/**
 * How much larger to draw a game whose letters keep the same size in any window
 * (game.json "zoom": pages made of HTML, not one fixed picture).
 *
 * The frame is laid out smaller and then scaled up, so the game itself changes nothing:
 * a tablet gets a comfortable size from the start, and 「文字を大きく」 works inside the game.
 * The room left for the game never goes below MIN_W × MIN_H, the smallest these games fit in.
 */
export const MIN_W = 345;
export const MIN_H = 650;
const TABLET_W = 700;
const STEP = 1.25;

export function gameZoom(width: number, height: number, large: boolean): number {
  if (!(width > 0) || !(height > 0)) return 1;
  const want = (width >= TABLET_W ? STEP : 1) * (large ? STEP : 1);
  const room = Math.min(width / MIN_W, height / MIN_H);
  return Math.max(1, Math.round(Math.min(want, room) * 100) / 100);
}
