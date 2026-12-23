import { decadeOf } from './lives';
/** Joins the site base path and a relative path with exactly one slash between them. */
export function joinBase(base: string, path: string): string {
  const head = base.endsWith('/') ? base : `${base}/`;
  const tail = path.startsWith('/') ? path.slice(1) : path;
  return `${head}${tail}`;
}

/** List of every game. */
export function gamesPath(base: string): string {
  return joinBase(base, 'games/');
}

/** Detail page for a game. */
export function gamePath(base: string, slug: string): string {
  return joinBase(base, `games/${slug}/`);
}

/** The game itself. index.html is explicit because the dev server does not resolve directory indexes in public/. */
export function playPath(base: string, slug: string): string {
  return joinBase(base, `play/${slug}/index.html`);
}

export function thumbnailPath(base: string, slug: string, file: string): string {
  return joinBase(base, `play/${slug}/${file}`);
}

export function tagPath(base: string, tag: string): string {
  return joinBase(base, `tags/${tag}/`);
}

export function storiesPath(base: string): string {
  return joinBase(base, 'stories/');
}

/** Picture `n` (from 1) of a story told in pictures only. */
export function storyPicturePath(base: string, slug: string, n: number, small = false): string {
  return joinBase(base, `stories/${slug}/${String(n).padStart(2, '0')}${small ? '-s' : ''}.jpg`);
}

export function storyPath(base: string, slug: string): string {
  return joinBase(base, `stories/${slug}/`);
}

/** Link-preview card made by `scripts/story-og.mjs`. */
export function storyOgPath(base: string, slug: string): string {
  return joinBase(base, `og/stories/${slug}.png`);
}

/** The share card made for a page by scripts/page-og.mjs: "/lives/toma-kautu/" → "og/pages/lives-toma-kautu.png". */
export function pageOgFile(base: string, pathname: string): string {
  const head = base.endsWith('/') ? base : `${base}/`;
  const rest = pathname.startsWith(head) ? pathname.slice(head.length) : pathname;
  return `og/pages/${rest.split('/').filter(Boolean).join('-') || 'home'}.png`;
}

export function logPath(base: string): string {
  return joinBase(base, 'log/');
}

/** One day of the 運営日誌 ("2026-12-14"). */
export function logDayPath(base: string, date: string): string {
  return joinBase(base, `log/${date}/`);
}

/** Run N of the log (1 = first), on its day's page. `date` is that run's day. */
export function logEntryPath(base: string, date: string, run: number): string {
  return `${logDayPath(base, date)}#entry-${run}`;
}

/** Every 「まちがえたこと」 in one page. */
export function logMistakesPath(base: string): string {
  return joinBase(base, 'log/mistakes/');
}

/** 「直す前、直した後」: eight of those mistakes as two pictures each. */
export function logBeforeAfterPath(base: string): string {
  return joinBase(base, 'log/mae-ato/');
}

export type Section = 'games' | 'stories' | 'lives' | 'mysteries' | 'gallery' | 'tools' | 'lab' | 'log' | 'machi';

/** Which top-level section a page belongs to, for highlighting the site navigation. */
export function sectionOf(base: string, pathname: string): Section | undefined {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  if (path.startsWith(joinBase(base, 'stories/'))) return 'stories';
  if (path.startsWith(joinBase(base, 'lives/'))) return 'lives';
  if (path.startsWith(joinBase(base, 'mysteries/'))) return 'mysteries';
  if (path.startsWith(joinBase(base, 'gallery/')) || path.startsWith(joinBase(base, 'damashie/'))) return 'gallery';
  if (path.startsWith(joinBase(base, 'tools/'))) return 'tools';
  if (path.startsWith(joinBase(base, 'lab/'))) return 'lab';
  if (path.startsWith(joinBase(base, 'log/'))) return 'log';
  if (path.startsWith(joinBase(base, 'machi/'))) return 'machi';
  if (path.startsWith(joinBase(base, 'games/')) || path.startsWith(joinBase(base, 'tags/'))) {
    return 'games';
  }
  return undefined;
}

export function mysteriesPath(base: string): string {
  return joinBase(base, 'mysteries/');
}

export function mysteryPath(base: string, slug: string): string {
  return joinBase(base, `mysteries/${slug}/`);
}

/** うそさがし: a mystery for one reader (src/data/uso/). */
export function usoPath(base: string, slug: string): string {
  return joinBase(base, `mysteries/uso/${slug}/`);
}

/** The cover picture of a mystery (a file under public/covers/mysteries/). */
export function mysteryCoverPath(base: string, file: string): string {
  return joinBase(base, `covers/mysteries/${file}`);
}

/** A secret handout (a character sheet or the GM guide) of a mystery. */
export function handoutPath(base: string, slug: string, part: string): string {
  return joinBase(base, `mysteries/${slug}/${part}/`);
}

export function galleryPath(base: string): string {
  return joinBase(base, 'gallery/');
}

/** Detail page of an artwork, optionally pinned to one seed. */
export function artworkPath(base: string, slug: string, seed?: number): string {
  return joinBase(base, `gallery/${slug}/${seed ? `?seed=${seed}` : ''}`);
}

/** A file inside the artwork folder public/art/<slug>/ (the work itself is index.html). */
export function artFilePath(base: string, slug: string, file = 'index.html'): string {
  return joinBase(base, `art/${slug}/${file}`);
}

export function toolsPath(base: string): string {
  return joinBase(base, 'tools/');
}

export function toolPath(base: string, slug: string): string {
  return joinBase(base, `tools/${slug}/`);
}

/** いくつもの一生: the list of people. */
export function livesPath(base: string): string {
  return joinBase(base, 'lives/');
}

/** The picture of a person of いくつもの一生 (portraits/<slug>.html, scripts/life-portraits.mjs), 3:4. */
export function portraitPath(base: string, slug: string, small = false): string {
  return joinBase(base, `lives/${slug}${small ? '-s' : ''}.jpg`);
}

/** The cover of a story, or of a serial by its first episode (covers/<id>.html, scripts/book-covers.mjs), 2:3. */
export function coverPath(base: string, id: string, small = false): string {
  return joinBase(base, `covers/${id}${small ? '-s' : ''}.jpg`);
}

/** 1編だけ読むなら: scenes of the lives that stand by themselves; with an id, one of them. */
export function tanpenPath(base: string, id?: string): string {
  return joinBase(base, `lives/tanpen/${id ? `${id}/` : ''}`);
}

/** One person's life, optionally at one year. */
export function lifePath(base: string, slug: string, age?: number): string {
  return joinBase(base, `lives/${slug}/${age === undefined ? '' : `#age-${age}`}`);
}

/** The film of a finished life, and its poster (made by scripts/film-poster.mjs). */
export function filmPath(base: string, slug: string): string {
  return joinBase(base, `lives/${slug}/movie/`);
}
export function filmPosterPath(base: string, slug: string): string {
  return joinBase(base, `films/${slug}.jpg`);
}

/** 「みんなの一生、早送り」: every life on one road, as a film. */
export function paradePath(base: string, lead?: string): string {
  return joinBase(base, `lives/hayaokuri/${lead ? `?with=${lead}` : ''}`);
}

/** 「ふたりの目で」, or one of its moments. */
export function futariPath(base: string, moment?: string): string {
  return joinBase(base, `lives/futari/${moment ? `#${moment}` : ''}`);
}

/** The 年表: the list of decades, or the decade page with one year's row. */
export function lifeTimelinePath(base: string, year?: number, decade?: number): string {
  const d = decade ?? (year === undefined ? undefined : decadeOf(year));
  if (d === undefined) return joinBase(base, 'lives/nenpyo/');
  return joinBase(base, `lives/nenpyo/${d}/${year === undefined ? '' : `#y${year}`}`);
}

/** となり町ラジオ. */
export function radioPath(base: string): string {
  return joinBase(base, 'radio/');
}

/** つづきの電話, the radio's story in episodes. */
export function tsuzukiPath(base: string): string {
  return joinBase(base, 'radio/tsuzuki/');
}

/** The radio's long programme, fifty letters read from the top of the pile. */
export function hakoPath(base: string): string {
  return joinBase(base, 'radio/hako/');
}

/** 町の地図; with a place's element id, the place on it. */
export function machiPath(base: string, id?: string): string {
  return joinBase(base, id ? `machi/#${id}` : 'machi/');
}

/** 番組表; with a Japan date, that day's page. */
export function bangumiPath(base: string, ymd?: string): string {
  return joinBase(base, `bangumi/${ymd ? `?d=${ymd}` : ''}`);
}
