/**
 * 「きょう」 on the home page: the town now, and at the hours at which something happens next.
 * The list is written when the site is built (src/pages/kyou.json.ts, kyou-list.ts); this file only chooses from it, so the
 * programme of the radio does not come along.
 */
import type { Sky } from './radio/clock';

export interface Coming {
  /** Seconds. */
  at: number;
  /** Minutes it lasts. */
  len: number;
  title: string;
  note?: string;
  href: string;
  /** Comes round every hour from `at` to the end of that day. */
  every?: boolean;
  /** Not there on the day before. */
  rare?: boolean;
  pick?: boolean;
}
export interface KyouList {
  coming: Coming[];
  /** The town's sky from `from` on, one for every three hours. */
  from: number;
  sky: Sky[];
}

const HOUR = 3600;
const DAY = 86_400;
const dayEnd = (sec: number) => (Math.floor((sec + 9 * HOUR) / DAY) + 1) * DAY - 9 * HOUR;

/** When it next begins after `now`; undefined when it will not. */
export function nextAt(c: Coming, now: number): number | undefined {
  if (c.at > now) return c.at;
  if (!c.every) return undefined;
  const at = c.at + Math.ceil((now + 1 - c.at) / HOUR) * HOUR;
  return at < dayEnd(c.at) ? at : undefined;
}

/**
 * The next things, in order of time and at most one from each page: the very next one, and of the 24 hours after it the
 * ones that are only today, then the larger ones.
 */
export function comingNext(list: readonly Coming[], now: number, count = 4): Coming[] {
  const seen = new Set<string>();
  const all = list
    .flatMap((c) => {
      const at = nextAt(c, now);
      return at === undefined || at > now + DAY ? [] : [{ ...c, at }];
    })
    .toSorted((a, b) => a.at - b.at || rank(b) - rank(a))
    .filter((c) => !seen.has(c.href) && seen.add(c.href));
  const [first, ...rest] = all;
  if (!first) return [];
  return [first, ...rest.toSorted((a, b) => rank(b) - rank(a) || a.at - b.at).slice(0, count - 1)].toSorted((a, b) => a.at - b.at);
}
const rank = (c: Coming) => (c.rare ? 4 : 0) + (c.pick ? 2 : 0) + (c.every ? 0 : 1);

/** Something large that is going on now (a concert, the first sunrise): the last to begin. */
export const goingOn = (list: readonly Coming[], now: number): Coming | undefined =>
  list.filter((c) => c.pick && c.len >= 5 && c.at <= now && now < c.at + c.len * 60).at(-1);

export const skyOf = (list: KyouList, sec: number): Sky => list.sky[Math.floor((sec - list.from) / (3 * HOUR))] ?? 'clear';

export function clockOf(sec: number): string {
  const min = Math.floor((sec + 9 * HOUR) / 60) % 1440;
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
}
export function waitOf(sec: number, now: number): string {
  // 「9:00」 alone, late in the evening, could be this morning's.
  if (sec >= dayEnd(now) && sec - now >= HOUR) return 'あす';
  const min = Math.max(1, Math.ceil((sec - now) / 60));
  return min < 60 ? `あと${min}分` : `あと${Math.round(min / 60)}時間`;
}
