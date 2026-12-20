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

/**
 * Games that have a daily puzzle, in the order the home page shows them. `note` is the one
 * line under the title. A slug with no published game is skipped by the pages.
 * `pillar` games are always offered on the home page next to 今日の1問 (weekly review
 * 2026-12-18: nine equal cards left nobody sure which one was "today's"); the rest wait
 * for their turn as 今日の1問 and are all listed on /games/.
 */
export const DAILY_GAMES: readonly { slug: string; note: string; pillar?: true }[] = [
  { slug: 'daiya', note: '線を動かして乗りかえをつなぐ、時刻表のパズル', pillar: true },
  { slug: 'otsuri', note: 'レジで小銭を減らす、払い方のパズル' },
  { slug: 'sekigae', note: 'ヒントから席を決める、推理のパズル' },
  { slug: 'kairanban', note: '全部の家を1回ずつ回る、道のパズル' },
  { slug: 'mannaka-no-ji', note: 'まんなかの1字を当てる、漢字のパズル' },
  { slug: 'oshiire', note: '荷物をすきまなくしまう、形のパズル' },
  { slug: 'jubako-zume', note: '札を重箱にならべる、カードのパズル' },
  { slug: 'nagashi-somen', note: '流れを分けて注文どおりにする、数のパズル' },
  { slug: 'hinata-neko', note: 'ねこを1匹ずつ寝かせる、配置のパズル' },
  { slug: 'kousui-kakuritsu', note: '空のしるしを読んで、あしたの雨を%で言う' },
  { slug: 'nansai-no-toki', note: '1人の一生の5つの年を、何歳のときか当てる', pillar: true },
];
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
 * Days kept up, counting back from today. One missed day in a row does not break it
 * (people skip a day; losing a 20-day run to one busy day made them stop), but the
 * missed day itself is not counted. Two missed days in a row end it.
 * Games inline this same loop; keep them in sync.
 */
export function currentStreak(days: readonly string[], today: string): number {
  const set = new Set(days);
  let d = today;
  if (!set.has(d)) d = shiftYmd(today, -1);
  if (!set.has(d)) d = shiftYmd(today, -2);
  let n = 0;
  while (set.has(d)) {
    n++;
    const prev = shiftYmd(d, -1);
    d = set.has(prev) ? prev : shiftYmd(d, -2);
  }
  return n;
}

/** Result-screen line, the same wording in every daily game. */
export function streakLine(streak: number): string {
  return streak >= 2 ? `${streak}日続けています` : '今日が1日目。あしたも来ると2日続きます';
}

/** Short Japanese status for the top page, or '' when the visitor never played. */
export function dailyStatus(days: readonly string[], today: string): string {
  if (!days.length) return '';
  const streak = currentStreak(days, today);
  const done = days.includes(today);
  if (done) return streak > 1 ? `今日は済み・${streak}日続けています` : '今日は済み';
  if (streak === 1) return '今日やると2日続きます';
  if (streak > 0) {
    const yesterday = shiftYmd(today, -1);
    return days.includes(yesterday) ? `${streak}日続けています。今日はまだ` : `${streak}日続けています。今日やればつながります`;
  }
  return '今日はまだ';
}

/**
 * 今日の1問: which of the n daily games is the day's one, the same for everyone.
 * Rotates in order one per day (Japan date), so a visitor meets every puzzle within n days.
 */
export function dailyPickIndex(ymd: string, n: number): number {
  if (n <= 0 || !YMD.test(ymd)) return 0;
  const day = Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86_400_000);
  return ((day % n) + n) % n;
}

/**
 * The daily games the home page lists under 今日の1問 (indices into the list): the pillars
 * that are not today's one, then tomorrow's and later ones in rotation order, at most `max`.
 */
export function homeDailyOthers(pillars: readonly number[], pick: number, n: number, max = 2): number[] {
  const out: number[] = [];
  const add = (i: number) => {
    if (out.length < max && i >= 0 && i < n && i !== pick && !out.includes(i)) out.push(i);
  };
  for (const i of pillars) add(i);
  for (let k = 1; k < n; k++) add((pick + k) % n);
  return out;
}
