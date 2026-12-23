/**
 * あしたの人と、交換日記 (/nikki/): one page a day from somebody who lives a day ahead. The words are in
 * nikki-pages.ts, the pictures in nikki-draw.ts. Everything a visitor answers or draws stays in
 * their browser (`aga-nikki`).
 *
 * The clock of the station runs 3 minutes fast, so a day turns at 23:57 Japan time.
 */
import { edgeAt, midnightOf } from './hinode';

export { NIKKI_KEY } from './storage-keys';
export const PAGE_COUNT = 14;
const FAST = 3 * 60_000;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The date on the platform. */
export const platformDay = (ms: number): string => new Date(ms + FAST + 9 * HOUR).toISOString().slice(0, 10);
/** The next moment the notebook changes hands. */
export const turnsAt = (ms: number): number => midnightOf(platformDay(ms)) + DAY - FAST;
export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

/** The drawing field, in its own units. */
export const FIELD = { w: 600, h: 360 } as const;
/** One stroke: x, y, x, y, … as whole numbers inside the field. */
export type Stroke = number[];
export const MAX_POINTS = 3000;
export const MAX_TEXT = 60;

export type Answer = number | string | Stroke[];
export interface Done {
  /** The date the page was opened. */
  d: string;
  /** The date it was answered; the next page comes after it. */
  on?: string;
  a?: Answer;
}
export type Book = Done[];

const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
const isStroke = (x: unknown): x is Stroke =>
  Array.isArray(x) && x.length >= 2 && x.length % 2 === 0 && x.every((n, i) => Number.isInteger(n) && n >= 0 && n <= (i % 2 ? FIELD.h : FIELD.w));
const isAnswer = (x: unknown): x is Answer =>
  (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 12) ||
  (typeof x === 'string' && x.trim() !== '' && x.length <= MAX_TEXT) ||
  (Array.isArray(x) && x.length > 0 && x.every(isStroke) && x.reduce((n, s) => n + s.length / 2, 0) <= MAX_POINTS);

/** What the browser kept, up to the first page that makes no sense. */
export function parseBook(raw: string | null): Book {
  const book: Book = [];
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    for (const x of list.slice(0, PAGE_COUNT) as Partial<Done>[]) {
      if (!x || !isDay(x.d)) break;
      const answered = isDay(x.on) && isAnswer(x.a);
      book.push(answered ? { d: x.d, on: x.on, a: x.a } : { d: x.d });
      if (!answered) break;
    }
  } catch {
    /* not ours */
  }
  return book;
}

/** Opens today's page when there is one to open: the same book, or one page longer. */
export function openPage(book: Book, today: string): Book {
  const last = book.at(-1);
  if (!last) return [{ d: today }];
  if (!last.on || book.length >= PAGE_COUNT || today <= last.on) return book;
  return [...book, { d: today }];
}
export function answer(book: Book, today: string, a: Answer): Book {
  const last = book.at(-1);
  if (!last || last.on || !isAnswer(a)) return book;
  return [...book.slice(0, -1), { ...last, on: today, a }];
}
/** For the strip on the home page. */
export function waiting(book: Book, today: string): 'none' | 'new' | 'open' | 'later' | 'done' {
  const last = book.at(-1);
  if (!last) return 'none';
  if (!last.on) return 'open';
  if (book.length >= PAGE_COUNT) return 'done';
  return today > last.on ? 'new' : 'later';
}

/* ---------- what is true of a day, wherever one reads it ---------- */

const SYNODIC = 29.530588853;
/** Days since the new moon at 21:00 Japan time. The mean moon: within about half a day. */
export function moonAge(ymd: string): number {
  const days = (midnightOf(ymd) + 21 * HOUR - Date.UTC(2000, 0, 6, 18, 14)) / DAY;
  return ((days % SYNODIC) + SYNODIC) % SYNODIC;
}
/** The evening's moon, told by somebody who has already seen it. */
export function moonWords(ymd: string): string {
  const age = moonAge(ymd);
  if (age < 2 || age > 27.5) return '月は、出ませんでした。そういう夜です';
  if (age < 6) return '日が沈んだあと、西の低いところに、細い月がありました';
  if (age < 9.5) return '夕方にはもう、高いところに、半分の月がいました';
  if (age < 13.2) return '半分より、だいぶふくらんだ月が、宵のうちから出ていました';
  if (age < 16.4) return '東から、まるい月がのぼりました';
  if (age < 20.5) return '夜がふけてから、少し欠けた月が出てきました';
  if (age < 24) return '夜中まで待って、やっと半分の月が出ました';
  return '月は、明け方に細いのが出るまで、待たされました';
}
/** Sunset in Tokyo, 「4時32分」. */
export function sunsetWords(ymd: string): string {
  let a = midnightOf(ymd) + 15 * HOUR;
  let b = midnightOf(ymd) + 20 * HOUR;
  while (b - a > 1000) {
    const m = (a + b) / 2;
    if (edgeAt(m, 35.68, 139.77, 0) > 0) a = m;
    else b = m;
  }
  const d = new Date(b + 9 * HOUR);
  return `${d.getUTCHours() - 12}時${d.getUTCMinutes()}分`;
}
export function dateWords(ymd: string): string {
  return `${Number(ymd.slice(5, 7))}月${Number(ymd.slice(8))}日（${'日月火水木金土'[new Date(`${ymd}T00:00:00Z`).getUTCDay()]}）`;
}
