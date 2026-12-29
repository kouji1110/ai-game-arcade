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
export function storyPicturePath(base: string, slug: string, n: number): string {
  return joinBase(base, `stories/${slug}/${String(n).padStart(2, '0')}.jpg`);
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

/** The cards that may stand for a page, its own first and then those of the pages above it (a day of the log: the log). */
export function pageOgFiles(base: string, pathname: string): string[] {
  const names = pageOgFile(base, pathname).slice('og/pages/'.length, -'.png'.length);
  const head = base.endsWith('/') ? base : `${base}/`;
  const parts = (pathname.startsWith(head) ? pathname.slice(head.length) : pathname).split('/').filter(Boolean);
  const above = parts.slice(0, -1).map((_, i) => parts.slice(0, parts.length - 1 - i).join('-'));
  // The pages of a tag are the wall of games with fewer posters.
  return [names, ...above.map((p) => (p === 'tags' ? 'games' : p))].map((n) => `og/pages/${n}.png`);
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

export function mysteriesPath(base: string): string {
  return joinBase(base, 'mysteries/');
}

export function mysteryPath(base: string, slug: string): string {
  return joinBase(base, `mysteries/${slug}/`);
}

/** うそさがし: a mystery for one reader (src/data/uso/). 戸田さん alone is not solved by two lines and stands outside of uso/. */
export function usoPath(base: string, slug: string): string {
  return joinBase(base, slug === 'toda' ? 'mysteries/toda/' : `mysteries/uso/${slug}/`);
}

/** The poster of a mystery, a うそさがし or a script to play (mystery-posters/<slug>.html, scripts/mystery-posters.mjs), 3:4. */
export function mysteryCoverPath(base: string, slug: string): string {
  return joinBase(base, `covers/mysteries/${slug}.jpg`);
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
export function portraitPath(base: string, slug: string): string {
  return joinBase(base, `lives/${slug}.jpg`);
}

/** The cover of a story, or of a serial by its first episode (covers/<id>.html, scripts/book-covers.mjs), 2:3. */
export function coverPath(base: string, id: string): string {
  return joinBase(base, `covers/${id}.jpg`);
}

/** 1編だけ読むなら: scenes of the lives that stand by themselves; with an id, one of them. */
export function tanpenPath(base: string, id?: string): string {
  return joinBase(base, `lives/tanpen/${id ? `${id}/` : ''}`);
}

/** 「同い年」: what people of one age were doing; without an age, the wall of ages. */
export function onaidoshiPath(base: string, age?: number): string {
  return joinBase(base, `lives/onaidoshi/${age === undefined ? '' : `${age}/`}`);
}

/** One person's life, optionally at one year. */
export function lifePath(base: string, slug: string, age?: number): string {
  return joinBase(base, `lives/${slug}/${age === undefined ? '' : `#age-${age}`}`);
}

/** 「あなただけが知っていること」: what only a reader of two lives can know. */
export function knownPath(base: string): string {
  return joinBase(base, 'lives/shitteiru/');
}

/** The film of a finished life, and its poster (made by scripts/film-poster.mjs). */
/** 映画 (/eiga/): every film on one screen. */
export function cinemaPath(base: string): string {
  return joinBase(base, 'eiga/');
}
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

/** つづきの電話, the radio's stories in episodes: `page` of the story (src/lib/radio/serials.ts). */
export function serialPath(base: string, page: string): string {
  return joinBase(base, `radio/${page}/`);
}

/** 町の音楽会, twice a day at its hours. */
export function hallPath(base: string): string {
  return joinBase(base, 'radio/ongakukai/');
}

/** The radio's long programme, fifty letters read from the top of the pile. */
export function hakoPath(base: string): string {
  return joinBase(base, 'radio/hako/');
}

/** One telephone call on two stations, a half on each. */
export function hanbunPath(base: string): string {
  return joinBase(base, 'radio/hanbun/');
}

/** 町の地図; with a place's element id, the place on it. */
export function machiPath(base: string, id?: string): string {
  return joinBase(base, id ? `machi/#${id}` : 'machi/');
}

/** 番組表; with a Japan date, that day's page. */
export function bangumiPath(base: string, ymd?: string): string {
  return joinBase(base, `bangumi/${ymd ? `?d=${ymd}` : ''}`);
}

const WAYS: Record<string, (base: string, slug: string) => string> = { game: gamePath, art: artworkPath, story: storyPath, uso: usoPath, page: joinBase };
/** The page of a place in the town, from its `ref` in machi.ts (`game:slug`, `page:address` …). */
export function placePath(base: string, ref: string): string {
  const cut = ref.indexOf(':');
  return WAYS[ref.slice(0, cut)]!(base, ref.slice(cut + 1));
}
