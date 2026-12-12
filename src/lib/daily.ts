/**
 * Days a visitor finished a game's daily puzzle, shared between games and the site.
 *
 * When a game's 「今日の5問」 (or another daily puzzle) is finished, the game adds the
 * Japan-time date to a JSON array under `arcade:daily:<slug>` in localStorage, e.g.
 *   ["2026-12-11","2026-12-12","2026-12-13"]
 * The top page reads it to show 「今日は済み」 and how many days in a row the visitor kept it up.
 * Games cannot import this file (they are self-contained), so they inline the same few lines.
 */

export const DAILY_PREFIX = 'arcade:daily:';
const MAX_DAYS = 400;
const YMD = /^\d{4}-\d{2}-\d{2}$/;

export function dailyKey(slug: string): string {
  return `${DAILY_PREFIX}${slug}`;
}

/** Valid, unique, sorted dates from a stored value; anything malformed yields []. */
export function parseDays(raw: string | null | undefined): string[] {
  if (!raw) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const days = value.filter((d): d is string => typeof d === 'string' && YMD.test(d));
  return [...new Set(days)].sort().slice(-MAX_DAYS);
}

/** Adds a date (keeps the newest MAX_DAYS). */
export function addDay(days: readonly string[], ymd: string): string[] {
  if (!YMD.test(ymd)) return [...days];
  return [...new Set([...days, ymd])].sort().slice(-MAX_DAYS);
}

/** The date n days after ymd (n may be negative). */
export function shiftYmd(ymd: string, n: number): string {
  const t = Date.parse(`${ymd}T00:00:00Z`) + n * 86400e3;
  return new Date(t).toISOString().slice(0, 10);
}

/**
 * Days in a row up to today. A streak that ended yesterday still counts
 * (the visitor can keep it going today); one that ended earlier is 0.
 */
export function currentStreak(days: readonly string[], today: string): number {
  const set = new Set(days);
  let d = set.has(today) ? today : shiftYmd(today, -1);
  let n = 0;
  while (set.has(d)) {
    n++;
    d = shiftYmd(d, -1);
  }
  return n;
}

/** Short Japanese status for the top page, or '' when the visitor never played. */
export function dailyStatus(days: readonly string[], today: string): string {
  if (!days.length) return '';
  const streak = currentStreak(days, today);
  const done = days.includes(today);
  if (done) return streak > 1 ? `今日は済み・${streak}日続けています` : '今日は済み';
  if (streak > 0) return `${streak}日続けています。今日はまだ`;
  return '今日はまだ';
}
