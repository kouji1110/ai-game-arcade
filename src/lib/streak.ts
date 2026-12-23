/**
 * 「あなたの続き」: what a returning visitor did last time, read only from this browser.
 *
 * The home page reads every daily game's solved days (`arcade:daily:<slug>`, see daily.ts)
 * and the しおり of いくつもの一生 (life-shiori.ts), and turns them into one card at the top:
 * the site-wide run of days, this month's calendar, what they solved last, and where a life
 * they were reading goes on. A visitor with no records gets nothing (the page stays as it is).
 */
import { currentStreak } from './daily';
import { lifeNews, nextAge, type LifeShiori } from './life-shiori';

/** The date (YYYY-MM-DD) the visitor chose the first-time screen instead; the card stays away that day. */
export { YOU_HIDE_KEY } from './storage-keys';

/** Solved days per daily game slug. */
export type SolvedDays = Record<string, readonly string[]>;

/** Every day on which at least one daily puzzle was solved, sorted. */
export function anyDays(solved: SolvedDays): string[] {
  return [...new Set(Object.values(solved).flat())].sort();
}

/** Slugs solved on the given day, in the order of `order` (unknown slugs last). */
export function solvedOn(solved: SolvedDays, ymd: string, order: readonly string[] = []): string[] {
  const slugs = Object.keys(solved).filter((s) => solved[s].includes(ymd));
  const rank = (s: string) => {
    const i = order.indexOf(s);
    return i < 0 ? order.length : i;
  };
  return slugs.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

export interface CalendarDay {
  /** Day of the month, or 0 for an empty cell before the 1st. */
  day: number;
  ymd: string;
  done: boolean;
  today: boolean;
  future: boolean;
}

/** The month of `today` as weeks of 7 cells, Sunday first. */
export function monthCalendar(today: string, days: readonly string[]): CalendarDay[][] {
  const [y, m] = today.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const set = new Set(days);
  const cells: CalendarDay[] = [];
  for (let i = 0; i < first.getUTCDay(); i++) cells.push({ day: 0, ymd: '', done: false, today: false, future: false });
  for (let d = 1; d <= length; d++) {
    const ymd = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, ymd, done: set.has(ymd), today: ymd === today, future: ymd > today });
  }
  const weeks: CalendarDay[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Whole days between two dates (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** "12月15日" */
export function monthDay(ymd: string): string {
  const [, m, d] = ymd.split('-').map(Number);
  return `${m}月${d}日`;
}

export interface LifeInfo {
  name: string;
  /** Written ages. */
  ages: readonly number[];
}

export interface Welcome {
  /** The first line, the biggest: where the visitor stands today. */
  head: string;
  /** What they solved last time (or today), as one sentence. */
  last?: string;
  /** Site-wide days in a row (one missed day does not break it, as in daily.ts). */
  streak: number;
  /** Daily puzzles solved today, out of `total`. */
  doneToday: number;
  total: number;
  /** A life to go on reading, if any. */
  life?: { slug: string; name: string; age: number; text: string };
}

const list = (titles: string[]) =>
  titles.length <= 2 ? titles.map((t) => `「${t}」`).join('と') : `「${titles[0]}」など${titles.length}本`;

/**
 * The card's content, or undefined for a visitor with nothing recorded.
 * `titles` maps a daily slug to its title and also gives the order; `lives` maps a person's
 * slug to their name and written ages (people not in it are ignored).
 */
export function welcome(
  solved: SolvedDays,
  shiori: LifeShiori,
  today: string,
  titles: ReadonlyMap<string, string>,
  lives: ReadonlyMap<string, LifeInfo>,
): Welcome | undefined {
  const known: SolvedDays = Object.fromEntries(
    Object.entries(solved).filter(([s, d]) => titles.has(s) && d.length > 0),
  );
  const order = [...titles.keys()];
  const days = anyDays(known).filter((d) => d <= today);
  const streak = currentStreak(days, today);
  const doneToday = solvedOn(known, today, order).length;
  const lastDay = days.filter((d) => d < today).at(-1);

  let life: Welcome['life'];
  const marks = Object.entries(shiori)
    .filter(([slug]) => lives.has(slug))
    .sort((a, b) => b[1].at - a[1].at);
  for (const [slug, mark] of marks) {
    const info = lives.get(slug)!;
    const news = lifeNews(mark, info.ages);
    const age = nextAge(news);
    if (age === undefined) continue;
    const text =
      news.added.length > 0
        ? `${info.name}の一生が、前に来たときから${news.added.length}年ぶん増えています`
        : `${info.name}は${age}歳から続きがあります`;
    life = { slug, name: info.name, age, text };
    break;
  }

  if (!days.length && !life) return undefined;

  let head: string;
  let last: string | undefined;
  const names = (ymd: string) => solvedOn(known, ymd, order).map((s) => titles.get(s)!);
  if (doneToday > 0) {
    head = doneToday >= order.length ? '今日の問題は、ぜんぶ解きました' : `今日は${doneToday}本解きました`;
    last = `解いたのは${list(names(today))}`;
  } else if (lastDay) {
    const gap = daysBetween(lastDay, today);
    head = gap === 1 ? 'おかえりなさい。今日の分はまだです' : `${gap}日ぶりです。続きはここから`;
    last = `${gap === 1 ? 'きのう' : monthDay(lastDay)}は${list(names(lastDay))}を解きました`;
  } else {
    head = 'おかえりなさい';
  }
  return { head, last, streak, doneToday, total: order.length, life };
}

/** The big number and its unit: the run of days, or (when there is none) the days solved this month. */
export function runFigure(streak: number, today: string, days: readonly string[]): { n: number; unit: string } {
  if (streak > 0) return { n: streak, unit: '日続いています' };
  const month = today.slice(0, 7);
  return { n: days.filter((d) => d.startsWith(month) && d <= today).length, unit: '日 今月解いた日' };
}

/** The line under the number: what the next step does, never scolding a broken run. */
export function streakNote(streak: number, doneToday: boolean): string {
  if (streak > 0) return doneToday ? `あしたも来ると${streak + 1}日になります` : '今日解くとつながります';
  return 'どれか1本解いた日に、印がつきます';
}
