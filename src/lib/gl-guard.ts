/**
 * How large a picture that the visitor's own device works out (WebGL) may be. The owner's iPhone froze on 2026-12-23
 * because such a page took all the GPU could give. So: begin tiny, time every frame, grow only while there is room,
 * and give up for good where even the smallest is too much. The part that touches the browser is src/scripts/live-gl.ts.
 */
/** Widths in pixels: the ones that are only timed, never shown, and the smallest that is worth looking at. */
export const WARM = 48;
export const PROBE = 128;
export const LEAST = 256;
/** Milliseconds for one frame: grow below the first, shrink above the second, stop above the third. */
export const ROOM = 12;
export const FULL = 16;
export const TOO_MUCH = 30;

/** What a frame would take at another width: as many times longer as it has more points. */
export const guess = (ms: number, from: number, to: number) => Math.max(ms, 0.5) * (to / from) ** 2;

/** May it be shown at all? Asked with the time of the probe, before a larger one has ever been drawn. */
export const canShow = (probeMs: number) => guess(probeMs, PROBE, LEAST) <= TOO_MUCH;

/** The next width, after a frame of `ms` at `width`; null: stop, and show the finished picture from now on. */
export function nextWidth(ms: number, width: number, most: number): number | null {
  const least = Math.min(LEAST, most);
  if (ms > TOO_MUCH && width <= least) return null;
  if (ms > FULL) return Math.max(least, Math.floor(width * Math.max(0.5, Math.sqrt(ROOM / ms))));
  if (width >= most) return most;
  // Never a big leap, and only where the guess still leaves room
  const step = Math.min(most, Math.ceil(width * 1.35));
  return guess(ms, width, step) < ROOM ? step : width;
}

/** What a device could not do is remembered on it: the names of the pictures, and after two different ones, all of them. */
export { HEAVY_KEY } from './storage-keys';
export function heavyList(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, 60) : [];
  } catch {
    return [];
  }
}
export const isHeavy = (list: readonly string[], name: string) => list.includes(name) || list.length >= 2;
