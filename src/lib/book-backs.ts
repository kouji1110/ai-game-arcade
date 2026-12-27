/** The backs of the books in the case on /stories/ (StoryCase.astro): how thick each one is and how its title turns. */
import { titleParts } from './title-parts';

/** Letters that fit under each other on a back, in the large and in the small print. */
export const BACK_LETTERS = 8;
export const BACK_SMALL = 10;
const letters = (s: string) => [...s.replace(/\d{1,3}/g, '0')].length;

/** The parts of a title on as few lines as they fit on, broken only where a title may turn. */
export function backLines(title: string, most: number): string[] {
  const lines: string[] = [];
  for (const part of titleParts(title)) {
    const last = lines.at(-1);
    if (last !== undefined && letters(last + part) <= most) lines[lines.length - 1] = last + part;
    else lines.push(part);
  }
  return lines;
}

/** `width` in pixels: only the minutes make a book thicker (a serial of an hour and a half stops at 88). */
export function backOf(title: string, minutes: number): { width: number; lines: string[]; small: boolean } {
  const width = Math.min(88, Math.round(22 + minutes * 3.8));
  const large = backLines(title, BACK_LETTERS);
  const room = Math.floor((width - 6) / 20);
  if (large.length <= room && large.every((l) => letters(l) <= BACK_LETTERS)) return { width, lines: large, small: false };
  return { width, lines: backLines(title, BACK_SMALL), small: true };
}
