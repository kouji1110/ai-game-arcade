/** 「直す前、直した後」 (/log/mae-ato/): the same screen before and after a mistake was put right. */
export interface Pair {
  /** Pictures are public/log-img/<id>-a.webp (before) and <id>-b.webp (after), both w x h. */
  id: string;
  w: number;
  h: number;
  /** A picture much wider than tall. */
  wide?: boolean;
  /** When visitors could see it: published, and put right. */
  from: string;
  to: string;
  /** The run that fixed it, when it was a run of the log. */
  fixedIn?: number;
  title: string;
  wrong: string;
  fixed: string;
  found: string;
  /** What each picture shows, for people who cannot see it. */
  before: string;
  after: string;
  href: string;
  link: string;
  /** The colour of the ground round this picture: dark enough for white letters. */
  ground: string;
  /** Where the mistake shows in the picture before (at most three boxes). */
  /** Can be found by looking at the screen (these come first); the others are shown with their answer. */
  quiz?: true;
  spot: Box[];
}

/** A part of a picture, in fractions of its width and height. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Was that press on the mistake? `px` and `py` widen every box by a finger's width, in the same fractions. */
export function onSpot(spot: Box[], x: number, y: number, px = 0, py = 0): boolean {
  return spot.some((b) => x >= b.x - px && x <= b.x + b.w + px && y >= b.y - py && y <= b.y + b.h + py);
}

/** How long it stayed up, in the words of a visitor: 「6時間」「10日」. */
export function stayedUp(from: string, to: string): string {
  const hours = (Date.parse(to) - Date.parse(from)) / 3_600_000;
  return hours < 24 ? `${Math.max(1, Math.round(hours))}時間` : `${Math.floor(hours / 24)}日`;
}
