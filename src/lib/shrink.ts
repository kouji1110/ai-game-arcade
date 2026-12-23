/**
 * 「読むたびに、1行なくなる話」: a story whose text loses one line every time it is read again.
 * The lines are the paragraphs of the story file; `gone` says which line goes at each new reading
 * (numbers from 1, in the order of the whole text), and the one line that is never named stays.
 */
export { SHRINK_KEY } from './storage-keys';

/** The numbers (from 1) of the lines still there at the n-th reading. */
export function linesAt(gone: readonly number[], reading: number): number[] {
  const left = new Set(Array.from({ length: gone.length + 1 }, (_, i) => i + 1));
  for (const n of gone.slice(0, clampReading(gone, reading) - 1)) left.delete(n);
  return [...left];
}

/** There are as many readings as lines. */
export const clampReading = (gone: readonly number[], reading: number): number =>
  Math.min(gone.length + 1, Math.max(1, Math.trunc(Number.isFinite(reading) ? reading : 1)));

/** Which reading each story is at, as kept in the browser. Never throws. */
export function parseShrink(raw: string | null): Record<string, number> {
  try {
    const data: unknown = JSON.parse(raw ?? '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter((e): e is [string, number] => Number.isInteger(e[1]) && e[1] >= 1 && e[1] <= 99));
  } catch {
    return {};
  }
}
