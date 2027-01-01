import { flyerText } from './flyer';
import { furiganaText } from './furigana';
import { chakushinText } from './chakushin';
import { emaText } from './ema';
import { ketsuatsuText } from './ketsuatsu';
import { interpText } from './interp';
import { roboText } from './robo';
import { seatsText } from './seats';
import { shogiText } from './shogi';
import { treatyText } from './treaty';
import { onAirText } from './onair';

interface StoryLike {
  id: string;
  data: { title: string; publishedAt: Date; draft: boolean; series?: string; episode?: number; final?: boolean };
}

/** Japanese prose read at roughly this many characters per minute. */
const CHARS_PER_MINUTE = 500;

/** Non-draft stories, newest first; ties broken by title. Returns a new array. */
export function publishedStories<T extends StoryLike>(entries: readonly T[]): T[] {
  return entries
    .filter((s) => !s.data.draft)
    .toSorted(
      (a, b) =>
        b.data.publishedAt.getTime() - a.data.publishedAt.getTime() ||
        a.data.title.localeCompare(b.data.title, 'ja'),
    );
}

/** Counts readable characters in Markdown: drops markup, whitespace and front matter. */
export function countChars(markdown: string): number {
  const body = markdown.replace(/^---\n[\s\S]*?\n---\n?/, '');
  const text = body
    .replace(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/gm, '')
    .replace(/<[^>]+>/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`~#]/g, '')
    .replace(/\s+/g, '');
  return [...text].length;
}

/** Estimated reading time in whole minutes, at least 1. */
export function readingMinutes(chars: number): number {
  return Math.max(1, Math.round(chars / CHARS_PER_MINUTE));
}

/** How long a story takes and how much there is of it: letters, or pictures (about nine seconds each). */
/** Some stories write who speaks before every line: what takes that away. */
export const wordsOf = (d: { onair?: boolean; flyer?: boolean; interp?: boolean; treaty?: boolean; robo?: boolean; seats?: boolean; shogi?: boolean; furigana?: boolean; ketsuatsu?: boolean; chakushin?: boolean; ema?: boolean }): ((body: string) => string) =>
  d.onair ? onAirText : d.flyer ? flyerText : d.interp ? interpText : d.treaty ? treatyText : d.robo ? roboText : d.seats ? seatsText : d.shogi ? shogiText : d.furigana ? furiganaText : d.ketsuatsu ? ketsuatsuText : d.chakushin ? chakushinText : d.ema ? emaText : (body) => body;

export function storyLength(story: { body?: string; data: { pad?: boolean; relay?: boolean; cross?: boolean; plans?: boolean; onair?: boolean; flyer?: boolean; interp?: boolean; treaty?: boolean; robo?: boolean; seats?: boolean; shogi?: boolean; furigana?: boolean; ketsuatsu?: boolean; chakushin?: boolean; ema?: boolean; techo?: boolean; board?: boolean; pictures?: readonly string[]; shrink?: { gone: readonly number[] }; stairs?: unknown } }): { minutes: number; amount: string } {
  const pictures = story.data.pictures?.length;
  if (pictures) return { minutes: Math.max(1, Math.round((pictures * 9) / 60)), amount: `絵${pictures}枚` };
  // Read as many times as it has lines, a little slower than prose.
  const lines = story.data.shrink && story.data.shrink.gone.length + 1;
  if (lines) return { minutes: Math.max(1, Math.round((lines * 14) / 60)), amount: `${lines}行` };
  // Ten sheets are looked at, not only read: the hands are half of what they say.
  const sheets = story.data.pad && (story.body ?? '').split(/^## /m).length - 1;
  if (sheets) return { minutes: Math.max(1, Math.round((sheets * 22) / 60)), amount: `紙${sheets}枚` };
  const told = story.data.relay && (story.body ?? '').split(/^## /m).length - 1;
  if (told) return { minutes: Math.max(1, Math.round((told * 14) / 60)), amount: `${told}通` };
  // Solving takes longer than reading: two or three minutes a grid.
  const grids = story.data.cross && (story.body ?? '').split(/^盤 /m).length - 1;
  if (grids) return { minutes: Math.round(grids * 2.4), amount: `クロスワード${grids}つ` };
  const plans = story.data.plans && (story.body ?? '').split(/^## /m).length - 1;
  if (plans) return { minutes: Math.max(1, Math.round((plans * 25) / 60)), amount: `間取り図${plans}枚` };
  const drafts = story.data.seats && (story.body ?? '').split(/^## /m).length - 1;
  if (drafts) return { minutes: Math.max(1, Math.round((drafts * 25) / 60)), amount: `席の図${drafts}枚` };
  // Every New Year has a move to look at, and a stretch of the page to go down.
  const moves = story.data.shogi && (story.body ?? '').split(/^## /m).length - 1;
  if (moves) return { minutes: Math.max(1, Math.round((moves * 14) / 60)), amount: `正月${moves}回` };
  // The body holds only its first days; the whole notebook is 42.
  if (story.data.techo) return { minutes: 3, amount: '42日ぶん' };
  if (story.data.board) return { minutes: 6, amount: '28日ぶん' };
  // Every letter is read twice: as it is printed, and as she hears it.
  const letters = story.data.furigana && (story.body ?? '').split(/^## /m).length - 1;
  if (letters) return { minutes: Math.max(1, Math.round((letters * 30) / 60)), amount: `おたより${letters}通` };
  // The numbers are read as well, and compared with the day before.
  const days = story.data.ketsuatsu && (story.body ?? '').match(/^\d+ [月火水木金土日]: /gm)?.length;
  if (days) return { minutes: Math.max(1, Math.round((days * 5.5) / 60)), amount: `${days}日ぶん` };
  // The maps are half of what it says.
  const runs = story.data.robo && (story.body ?? '').split(/^## /m).length - 1;
  if (runs) return { minutes: Math.max(1, Math.round((runs * 18) / 60)), amount: `地図${runs}枚` };
  // Every plaque is lifted, and the lane under it looked at.
  const plaques = story.data.ema && (story.body ?? '').split(/^## /m).length - 2;
  if (plaques) return { minutes: Math.max(1, Math.round((plaques * 11) / 60)), amount: `絵馬${plaques}枚` };
  const chars = countChars(wordsOf(story.data)(story.body ?? ''));
  // Down, and up again.
  if (story.data.stairs) return { minutes: readingMinutes(chars * 2) + 1, amount: `約${chars.toLocaleString('ja-JP')}字を、2回` };
  return { minutes: readingMinutes(chars), amount: `約${chars.toLocaleString('ja-JP')}字` };
}

/** Previous and next episode in the same series, ordered by episode number. */
export function seriesNeighbors<T extends StoryLike>(
  story: T,
  entries: readonly T[],
): { prev?: T; next?: T } {
  const { series } = story.data;
  if (!series) return {};
  const episodes = entries
    .filter((s) => s.data.series === series)
    .toSorted((a, b) => (a.data.episode ?? 0) - (b.data.episode ?? 0));
  const i = episodes.findIndex((s) => s.id === story.id);
  return { prev: episodes[i - 1], next: episodes[i + 1] };
}

/** The mark printed after the text: 了 for a standalone story, つづく / 完 inside a series. */
export function endMark(data: { series?: string; final?: boolean }): string {
  if (!data.series) return '了';
  return data.final ? '完' : 'つづく';
}

/** One row on the stories shelf: a standalone story, or a whole series shown by its latest episode. */
export type ShelfEntry<T> =
  | { kind: 'story'; story: T }
  | { kind: 'series'; series: string; latest: T; episodes: T[]; complete: boolean };

/**
 * Groups published stories for the shelf. Each series appears once, at the position of its
 * newest episode, with every episode in episode order. Expects `publishedStories` order.
 */
export function shelfEntries<T extends StoryLike>(stories: readonly T[]): ShelfEntry<T>[] {
  const bySeries = new Map<string, T[]>();
  for (const s of stories) {
    if (s.data.series) bySeries.set(s.data.series, [...(bySeries.get(s.data.series) ?? []), s]);
  }
  const out: ShelfEntry<T>[] = [];
  const seen = new Set<string>();
  for (const s of stories) {
    const { series } = s.data;
    if (!series) {
      out.push({ kind: 'story', story: s });
      continue;
    }
    if (seen.has(series)) continue;
    seen.add(series);
    const episodes = (bySeries.get(series) ?? []).toSorted(
      (a, b) => (a.data.episode ?? 0) - (b.data.episode ?? 0),
    );
    const latest = episodes[episodes.length - 1] ?? s;
    out.push({ kind: 'series', series, latest, episodes, complete: episodes.some((e) => e.data.final) });
  }
  return out;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

/**
 * The promise printed under the latest episode of a running serial: when the next one comes.
 * `nextAt` is a JST day (YYYY-MM-DD). Once that day has passed without a new episode, the note
 * says so honestly instead of showing a stale promise.
 */
export function nextEpisodeNote(
  nextAt: string,
  now: Date,
  what = '次の話',
): { text: string; late: boolean } | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nextAt);
  if (!m) return undefined;
  const [, y, mo, d] = m;
  const day = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  const label = `${Number(mo)}月${Number(d)}日（${WEEKDAYS[day.getUTCDay()]}）`;
  const today = new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
  if (nextAt < today) return { text: `${what}は${label}の予定でしたが、遅れています`, late: true };
  if (nextAt === today) return { text: `${what}は今日の夜に出す予定です`, late: false };
  return { text: `${what}は${label}の夜に出す予定です`, late: false };
}
