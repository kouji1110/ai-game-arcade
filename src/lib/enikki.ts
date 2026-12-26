/**
 * The picture diary of /kodomo/: what a child just did becomes a page of it by itself. Pure helpers, no screen in
 * here (that is src/scripts/enikki/). A day has three places. The three games of the day stand in them as pencil
 * outlines; a round fills one with its own picture and one sentence, both sent by the game (`kids` and `image` in
 * the `arcade:result` message). Kept in this browser only.
 * Nothing in it counts the child: no streaks, no totals, and a day without a picture is just an empty page.
 */
import { jstDay } from './dates';

export const PLACES = 3;
/** Pictures kept in all. The words of a day stay when its pictures have to go. */
export const MAX_PICS = 60;

export interface Entry {
  /** Game (slug). */
  g: string;
  /** One or two short sentences in hiragana, as the child would say it. */
  s: string;
  /** Small picture, a data: URL; missing when it was dropped for room. */
  i?: string;
  /** Written since the page was last looked at: the page still has to draw it before the child's eyes. */
  n?: 1;
}
export interface Day {
  p: Entry[];
  /** The tortoise has put his はなまる on it. */
  h?: 1;
}
export type Book = Record<string, Day>;

/* ---------- the day ---------- */

export const dayNumber = (ymd: string): number => Math.round(Date.parse(`${ymd}T00:00:00Z`) / 864e5);
export const addDays = (ymd: string, n: number): string => new Date((dayNumber(ymd) + n) * 864e5).toISOString().slice(0, 10);

/**
 * Three of the games, moving on by three every day: with five games, two of them were not there yesterday.
 * When their number is a multiple of three the same three would always meet, so every round through them starts one later.
 */
export function threeOf(ymd: string, games: readonly string[]): string[] {
  const at = dayNumber(ymd) * PLACES;
  const from = at + (games.length % PLACES ? 0 : Math.floor(at / games.length));
  return Array.from({ length: Math.min(PLACES, games.length) }, (_, i) => games[(((from + i) % games.length) + games.length) % games.length]);
}

const WEEK = ['にち', 'げつ', 'か', 'すい', 'もく', 'きん', 'ど'];
export function dateWords(ymd: string): { month: string; day: string; week: string } {
  const [, m, d] = ymd.split('-').map(Number);
  return { month: String(m), day: String(d), week: WEEK[new Date(`${ymd}T00:00:00Z`).getUTCDay()] };
}

export interface Place {
  game: string;
  entry?: Entry;
}
/** What stands in the three places: a game of the day in its own, any other in the place of one not played yet. */
export function placesOf(three: readonly string[], entries: readonly Entry[]): Place[] {
  const out: Place[] = three.map((game) => ({ game, entry: entries.find((e) => e.g === game) }));
  for (const entry of entries) {
    if (three.includes(entry.g)) continue;
    const free = out.findLast((p) => !p.entry);
    if (free) Object.assign(free, { game: entry.g, entry });
  }
  return out;
}

/* ---------- the weather of the town ---------- */

/** One letter a day, counted from `from`; worked out when the site is built (src/pages/kodomo/index.astro). */
export const SKY_OF = { c: 'clear', o: 'cloud', s: 'snow', r: 'rain', f: 'fog', w: 'wind' } as const;
export type SkyMark = (typeof SKY_OF)[keyof typeof SKY_OF];
export function skyOf(ymd: string, from: string, letters: string): SkyMark {
  return SKY_OF[letters[dayNumber(ymd) - dayNumber(from)] as keyof typeof SKY_OF] ?? 'clear';
}

/* ---------- what a game sends ---------- */

const KANA = /^[ぁ-ゖァ-ヶー0-9０-９、。！「」〜 ]+$/;
/** The sentence for the diary from a game's message, or null: only what a five-year-old can read. */
export function parseKids(data: unknown, slug: string): string | null {
  if (!data || typeof data !== 'object') return null;
  const { type, slug: from, kids } = data as Record<string, unknown>;
  if (type !== 'arcade:result' || from !== slug || typeof kids !== 'string') return null;
  const s = kids.trim();
  return s.length > 3 && s.length <= 40 && KANA.test(s) ? s : null;
}

/* ---------- the book ---------- */

const isEntry = (e: unknown): e is Entry => {
  const q = e as Entry;
  return !!q && typeof q.g === 'string' && typeof q.s === 'string' && KANA.test(q.s) && (q.i === undefined || (typeof q.i === 'string' && /^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(q.i)));
};
/** Whatever is in the browser, made safe. */
export function parseBook(raw: string | null): Book {
  const out: Book = {};
  try {
    const data = JSON.parse(raw ?? '{}');
    for (const [ymd, day] of Object.entries(data ?? {})) {
      const list = (day as Day)?.p;
      if (!/^\d{4}-\d\d-\d\d$/.test(ymd) || !Array.isArray(list)) continue;
      const p = list.filter(isEntry).slice(0, PLACES);
      if (p.length) out[ymd] = { p, ...((day as Day).h ? { h: 1 as const } : {}) };
    }
  } catch {
    /* a new book */
  }
  return out;
}

/** What a round does to today's page: `new` it is written down, `again` the game is there already, `full` nothing. */
export function fateOf(book: Book, ymd: string, game: string): 'new' | 'again' | 'full' {
  const p = book[ymd]?.p ?? [];
  return p.some((e) => e.g === game) ? 'again' : p.length < PLACES ? 'new' : 'full';
}
/** The same book with this round in it. A second round of a game takes the place of the first. */
export function write(book: Book, ymd: string, entry: Omit<Entry, 'n'>): Book {
  if (fateOf(book, ymd, entry.g) === 'full') return book;
  const day = book[ymd] ?? { p: [] };
  const fresh: Entry = { ...entry, n: 1 };
  const p = day.p.some((e) => e.g === entry.g) ? day.p.map((e) => (e.g === entry.g ? fresh : e)) : [...day.p, fresh];
  return trim({ ...book, [ymd]: { ...day, p } });
}
/** Lets go of the oldest pictures until at most `max` are left. The words stay. */
export function trim(book: Book, max = MAX_PICS): Book {
  let extra = Object.values(book).reduce((a, d) => a + d.p.filter((e) => e.i).length, 0) - max;
  if (extra <= 0) return book;
  const out = { ...book };
  for (const ymd of Object.keys(out).sort()) {
    if (extra <= 0) break;
    out[ymd] = { ...out[ymd], p: out[ymd].p.map((e) => (e.i && extra-- > 0 ? { g: e.g, s: e.s } : e)) };
  }
  return out;
}
export const picsIn = (book: Book): number => Object.values(book).reduce((a, d) => a + d.p.filter((e) => e.i).length, 0);

/** The pages one can turn to: from the first day with something on it to today. */
export function pagesOf(book: Book, today: string): string[] {
  const first = Object.keys(book).sort()[0] ?? today;
  const n = dayNumber(today) - dayNumber(first);
  return n > 0 ? Array.from({ length: n + 1 }, (_, i) => addDays(first, i)) : [today];
}

/* ---------- letters in squares ---------- */

/**
 * The sentences as one writes them into the squares of an えにっき: from the top right downwards, a new column for
 * every sentence. 、 and 。 share the square of the letter before them, and so do two figures; a space is an empty
 * square, but never the first of a column. Returns the columns, the rightmost first.
 */
export function squares(texts: readonly string[], rows: number): string[][] {
  const out: string[][] = [];
  for (const text of texts) {
    let col: string[] = [];
    for (const ch of text.match(/\d\d|./gu) ?? []) {
      if (/[、。]/.test(ch) && (col.length || out.length)) {
        const last = col.length ? col : out[out.length - 1];
        last[last.length - 1] += ch;
        continue;
      }
      if (col.length === rows) {
        out.push(col);
        col = [];
      }
      if (ch === ' ' && !col.length) continue;
      col.push(ch);
    }
    if (col.length) out.push(col);
  }
  return out;
}

/* ---------- 部長 ---------- */

/** What the tortoise writes beside his はなまる. He saw no more than the page, and says no more than that. */
export const PRAISE: readonly string[] = [
  'ゆっくり みました。', 'いい いろですね。', '３かい みました。', 'かめにも わかりました。', 'まるが、はみだしました。',
  'おおきく かけました。', 'くびを のばして みました。', 'わすれない えです。', 'ぼくは ２じかん あるきました。', 'あしの うらで おしました。',
  'こうらに はりたいです。', 'となりの まちまで じまんします。', 'もう いっかい みてかえります。', 'ずっと めくらずに いたいです。', 'これは たからものです。',
  'みんなに みせてください。', 'つづきも まっています。',
];
export const praiseOf = (ymd: string): string => PRAISE[((dayNumber(ymd) * 7) % PRAISE.length + PRAISE.length) % PRAISE.length];

export const todayOf = (ms: number): string => jstDay(new Date(ms));
