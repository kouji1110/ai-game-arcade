/**
 * 「おかえりなさい」 (HomeYou.astro), the part about habits: the days on which this browser solved a daily
 * puzzle (`arcade:daily:<slug>`, see daily.ts) and the life it was reading (life-shiori.ts).
 * The news about the visitor's other things is in rusu.ts.
 */
import { shiftYmd } from './daily';
import { lifeNews, nextAge, type LifeShiori } from './life-shiori';

/** The date (YYYY-MM-DD) the visitor closed the box; it stays away that day. */
export { YOU_HIDE_KEY } from './storage-keys';

/** Every day on which at least one daily puzzle was solved, sorted. */
export function anyDays(solved: readonly (readonly string[])[]): string[] {
  return [...new Set(solved.flat())].sort();
}

export interface RunDay {
  /** Day of the month. */
  day: number;
  week: string;
  done: boolean;
  today: boolean;
}

/** The last seven days up to `today`, for the row of squares. */
export function lastWeek(today: string, days: readonly string[]): RunDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const ymd = shiftYmd(today, i - 6);
    return { day: Number(ymd.slice(8)), week: '日月火水木金土'[new Date(`${ymd}T00:00:00Z`).getUTCDay()], done: days.includes(ymd), today: i === 6 };
  });
}

/** The big number, its unit, and what the next step does: never scolding a broken run. */
export function runWords(streak: number, doneToday: number, today: string, days: readonly string[]): { n: number; unit: string; note: string } {
  if (streak > 0) return { n: streak, unit: '日続いています', note: doneToday ? `今日は${doneToday}本解きました` : '今日1本解くと、つながります' };
  const month = today.slice(0, 7);
  return { n: days.filter((d) => d.startsWith(month) && d <= today).length, unit: '日、今月は解きました', note: 'どれか1本解くと、今日に印がつきます' };
}

export interface LifeInfo {
  name: string;
  /** Written ages. */
  ages: readonly number[];
}

/** The life read last that has something left to read. People not in `lives` are ignored. */
export function lifeToRead(shiori: LifeShiori, lives: ReadonlyMap<string, LifeInfo>): { slug: string; age: number; line: string } | undefined {
  const marks = Object.entries(shiori)
    .filter(([slug]) => lives.has(slug))
    .sort((a, b) => b[1].at - a[1].at);
  for (const [slug, mark] of marks) {
    const info = lives.get(slug)!;
    const news = lifeNews(mark, info.ages);
    const age = nextAge(news);
    if (age === undefined) continue;
    return { slug, age, line: news.added.length > 0 ? `${info.name}の一生が、${news.added.length}年ぶん進みました` : `${info.name}は、${age}歳から続きがあります` };
  }
  return undefined;
}
