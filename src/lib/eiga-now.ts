/**
 * What is on in the cinema of 「映画」 (/eiga/). Its films follow one another all day, one every four minutes, and the
 * clock alone says which: everybody who comes at the same moment sees the same picture. Nothing is asked of the server.
 */
export const SLOT = 240;
/** The shortest pause between two films, for the curtain and the late comers. */
export const PAUSE = 15;

export interface OnScreen {
  /** Which film, by its place in the row. */
  index: number;
  /** When it began, in seconds since 1970. */
  start: number;
  /** Seconds into it. */
  at: number;
  /** False in the pause after it, when the next one is waited for. */
  running: boolean;
  next: { index: number; start: number };
}

/** `lengths` are the films' lengths in seconds, in the order they are shown. */
export function onScreen(sec: number, lengths: readonly number[]): OnScreen {
  const turn = Math.floor(sec / SLOT);
  const index = turn % lengths.length;
  const start = turn * SLOT;
  const at = sec - start;
  return { index, start, at, running: at < lengths[index]!, next: { index: (index + 1) % lengths.length, start: start + SLOT } };
}

/** When film `index` begins next: the one that is on begins again only after all the others. */
export function nextShowing(index: number, sec: number, count: number): number {
  const turn = Math.floor(sec / SLOT);
  const wait = (index - (turn % count) + count) % count;
  return (turn + (wait || count)) * SLOT;
}

/** "3:04" in Japan. */
export function wallClock(sec: number): string {
  const min = Math.floor(sec / 60) + 540;
  return `${Math.floor(min / 60) % 24}:${String(min % 60).padStart(2, '0')}`;
}
