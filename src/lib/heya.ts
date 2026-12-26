/**
 * あなたの部屋 (/heya/): what this browser holds, as things in a room. Everything that can be gone on with lies on the desk,
 * the newest on top; games hang on the wall, finished books stand on the shelf. Nothing is stored for it and nothing is sent.
 */
import { parseShots, type Shot } from './album';
import { dailyKey, DAILY_PREFIX, parseDays } from './daily';
import { parseMarks } from './day-marks';
import { parseFavs } from './favorites';
import { filmPlace, parseFilmMemory } from './film/memory';
import { parseGuesses } from './lab/guess';
import { lifeNews, nextAge, parseLifeShiori } from './life-shiori';
import { PAGE_COUNT, parseBook, platformDay, waiting } from './nikki';
import { RECORD_PREFIX, parseRecord } from './records';
import { parseShiori, resumePosition, shioriState } from './shiori';
import { parsePlayed } from './played';
import { ALBUM_KEY, FAV_KEY, FILM_KEY, LAB_KEY, LIFE_SHIORI_KEY, NIKKI_KEY, PLAYED_KEY, SHIORI_KEY, USO_KEY, DAYS_KEY } from './storage-keys';
import { parseUso } from './uso';

/** A work as the page hands it over: where it is, what it is called, its picture. */
export interface Thing {
  id: string;
  href: string;
  title: string;
  pic: string;
}
export interface Stock {
  games: readonly Thing[];
  /** `next`: the following episode of a serial. */
  books: readonly (Thing & { next?: string })[];
  /** `ages`: the years written so far. */
  lives: readonly (Thing & { ages: readonly number[]; hue: number })[];
  cases: readonly Thing[];
  tools: readonly Thing[];
  /** `length` in seconds. */
  films: readonly (Thing & { length: number })[];
  diary: Thing;
  /** The right choice of each experiment, and the one カメの部長 took. */
  lab: readonly { id: string; answer: number; kame: number }[];
}
/** Something begun and not ended. */
export interface Open extends Thing {
  kind: '小説' | 'いくつもの一生' | 'うそさがし' | '映画' | '交換日記';
  /** How far: 「42%まで読みました」. */
  far: string;
  go: string;
  at: number;
}
export interface Room {
  desk: Open[];
  posters: (Thing & { note: string; fav: boolean })[];
  /** A serial is one book: its episodes have one cover. */
  shelf: Thing[];
  frames: (Thing & { note: string; hue: number })[];
  solved: Thing[];
  tools: Thing[];
  /** Pictures out of games, the newest first. */
  shots: Shot[];
  /** Guesses in the laboratory that have been put to the test; null before the first. */
  lab: { tried: number; right: number; kame: number } | null;
  /** Days on which a daily puzzle was solved. */
  days: string[];
}

type Read = (key: string) => string | null;

function booksOf(stock: Stock, read: Read): { open: Open[]; done: Thing[] } {
  const marks = parseShiori(read(SHIORI_KEY));
  const byId = new Map(stock.books.map((b) => [b.id, b]));
  const open = new Map<string, Open>();
  const done: { book: Thing; at: number }[] = [];
  for (const book of stock.books) {
    const mark = marks[book.id];
    if (!mark) continue;
    const p = resumePosition(mark);
    if (!mark.done && p !== undefined) open.set(book.id, { ...book, href: `${book.href}#tsuzuki`, kind: '小説', far: `${Math.max(1, Math.round(p * 100))}%まで読みました`, go: '続きを読む', at: mark.at });
    if (!mark.done) continue;
    done.push({ book, at: mark.at });
    const next = book.next === undefined ? undefined : byId.get(book.next);
    if (next && shioriState(marks[next.id]) === 'unread') open.set(next.id, { ...next, kind: '小説', far: '前の話まで読みました', go: '次の話を読む', at: mark.at });
  }
  return { open: [...open.values()], done: done.toSorted((a, b) => b.at - a.at).map((d) => d.book).filter((b, i, all) => all.findIndex((x) => x.pic === b.pic) === i) };
}

function livesOf(stock: Stock, read: Read): { open: Open[]; frames: Room['frames'] } {
  const marks = parseLifeShiori(read(LIFE_SHIORI_KEY));
  const seen = stock.lives.filter((l) => (marks[l.id]?.read ?? -1) >= 0).toSorted((a, b) => marks[b.id].at - marks[a.id].at);
  return {
    open: seen.flatMap((l) => {
      const age = nextAge(lifeNews(marks[l.id], l.ages));
      return age === undefined ? [] : [{ ...l, href: `${l.href}#age-${age}`, kind: 'いくつもの一生' as const, far: `${marks[l.id].read}歳まで読みました`, go: `${age}歳から読む`, at: marks[l.id].at }];
    }),
    frames: seen.map((l) => ({ ...l, note: `${marks[l.id].read}歳まで` })),
  };
}

function diaryOf(stock: Stock, read: Read, now: number): Open[] {
  const book = parseBook(read(NIKKI_KEY));
  const state = waiting(book, platformDay(now));
  if (state === 'none' || state === 'done') return [];
  const go = { new: '次のページを開く', open: '返事を書く', later: '読みかえす' }[state];
  return [{ ...stock.diary, kind: '交換日記', far: `${PAGE_COUNT}ページのうち${book.length}ページめ${state === 'later' ? '。次はあした' : ''}`, go, at: state === 'later' ? 0 : Date.parse(`${book.at(-1)!.d}T00:00:00+09:00`) }];
}

/** The room as it stands now. `keys` are all the names in the browser's store. */
export function roomOf(stock: Stock, keys: readonly string[], read: Read, now = Date.now()): Room {
  const books = booksOf(stock, read);
  const lives = livesOf(stock, read);
  const uso = parseUso(read(USO_KEY));
  const film = parseFilmMemory(read(FILM_KEY)).at;
  const favs = parseFavs(read(FAV_KEY));
  const cases = stock.cases.filter((c) => uso[c.id] && uso[c.id].tries + uso[c.id].hints > 0 && !uso[c.id].done);
  const films = stock.films.filter((f) => filmPlace(film[f.id] ?? 0, f.length) > 0);

  const guesses = parseGuesses(read(LAB_KEY));
  const tried = stock.lab.filter((e) => guesses[e.id]?.seen && guesses[e.id]!.pick >= 0);

  const shots = parseShots(read(ALBUM_KEY)).toReversed();
  // A game hangs here when something shows it was played (or it is a favourite); its page merely opened is not enough.
  const played = parsePlayed(read(PLAYED_KEY));
  const marked = parseMarks(read(DAYS_KEY));
  const lastDay = (slug: string) =>
    [played[slug], ...parseDays(read(dailyKey(slug))), ...marked.filter((m) => m.game === slug).map((m) => m.date), ...shots.filter((s) => s.slug === slug).map((s) => s.day)]
      .filter((d): d is string => !!d)
      .toSorted()
      .at(-1);
  const posters = stock.games
    .map((g) => ({ g, record: parseRecord(read(RECORD_PREFIX + g.id)), fav: favs.includes(g.id), day: lastDay(g.id) }))
    .filter((x) => x.record || x.fav || x.day)
    .map((x) => ({ ...x, at: x.record?.updatedAt ?? (x.day ? Date.parse(`${x.day}T00:00:00+09:00`) : 0) }))
    .toSorted((a, b) => Number(b.fav) - Number(a.fav) || b.at - a.at)
    .map(({ g, record, fav, day }) => ({ ...g, fav, note: record?.label ?? (day ? `${Number(day.slice(5, 7))}月${Number(day.slice(8))}日` : 'お気に入り') }));

  return {
    // The marks of books and lives know when they were made; a case and a film do not, and lie under them.
    desk: [
      ...[...books.open, ...lives.open, ...diaryOf(stock, read, now)].toSorted((a, b) => b.at - a.at),
      ...cases.map((c) => ({ ...c, kind: 'うそさがし' as const, far: `${uso[c.id].tries}回答えました`, go: '続きをさがす', at: 0 })),
      ...films.map((f) => ({ ...f, kind: '映画' as const, far: `${Math.floor(film[f.id] / 60)}分${Math.floor(film[f.id] % 60)}秒まで見ました`, go: '続きを見る', at: 0 })),
    ],
    posters,
    shelf: books.done,
    frames: lives.frames,
    solved: stock.cases.filter((c) => uso[c.id]?.done === 'found'),
    tools: stock.tools.filter((t) => keys.some((k) => k === `tool:${t.id}` || k.startsWith(`tool:${t.id}:`) || (t.id === 'kagi' && k === 'aga-kagi'))),
    shots,
    lab: tried.length ? { tried: tried.length, right: tried.filter((e) => guesses[e.id]!.pick === e.answer).length, kame: tried.filter((e) => e.kame === e.answer).length } : null,
    days: [...new Set(keys.filter((k) => k.startsWith(DAILY_PREFIX)).flatMap((k) => parseDays(read(k))))].toSorted(),
  };
}

/** A person half read lies on the desk and stands in a frame, and is one thing all the same. */
export const thingsIn = (r: Room): number => new Set([r.desk, r.posters, r.shelf, r.frames, r.solved, r.tools].flat().map((t) => t.href.split('#')[0])).size + r.shots.length + (r.lab ? 1 : 0) + (r.days.length ? 1 : 0);

/** The cells of a month, Sunday first: `null` before the 1st. */
export function monthCells(ymd: string): (string | null)[] {
  const [y, m] = ymd.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [...Array.from({ length: first }, () => null), ...Array.from({ length: last }, (_, i) => `${ymd.slice(0, 8)}${String(i + 1).padStart(2, '0')}`)];
}
