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
 * All of them are listed on /games/; 今日の1問 of the home page is one of DAILY_FACES.
 */
export interface DailyGame {
  slug: string;
  note: string;
  /** How much one day of it is; said on the board of the home page. */
  size?: string;
}
export const DAILY_GAMES: readonly DailyGame[] = [
  { slug: 'yuki-no-ashiato', note: '雪の足あとの重なりから、通った順を当てる' },
  { slug: 'daiya', note: '線を動かして乗りかえをつなぐ、時刻表のパズル' },
  { slug: 'otsuri', note: 'レジで小銭を減らす、払い方のパズル' },
  { slug: 'sekigae', note: 'ヒントから席を決める、推理のパズル' },
  { slug: 'kairanban', note: '全部の家を1回ずつ回る、道のパズル' },
  { slug: 'mannaka-no-ji', note: 'まんなかの1字を当てる、漢字のパズル', size: '5問' },
  { slug: 'oshiire', note: '荷物をすきまなくしまう、形のパズル' },
  { slug: 'jubako-zume', note: 'おせちを重箱にならべる、カードのパズル' },
  { slug: 'nagashi-somen', note: '流れを分けて注文どおりにする、数のパズル' },
  { slug: 'hinata-neko', note: '窓の光が動くパズル。朝も夕方も1色にねこ1匹', size: '3問' },
  { slug: 'kousui-kakuritsu', note: '空のしるしを読んで、あしたの雨を%で言う', size: '7日ぶん' },
  { slug: 'mae-neko-yoko-sakana', note: '2つの影をのこして、木を軽くけずるパズル' },
  { slug: 'ichijiya', note: '1字かえて、ねこをたこにするパズル', size: '1問' },
  { slug: 'tanuki-ga-tooru', note: '動物を順番に通して、ことばを変えるパズル' },
  { slug: 'rakugaki-aruku', note: 'らくがきに歩きかたを教えて、かけっこ' },
  { slug: 'kitta-hito', note: 'ケーキを切って、さいごに大きいのを残すパズル' },
  { slug: 'yoyaku-gomei', note: '7人の話の食いちがいから、まざった2人を見つける' },
  { slug: 'sekken-suberi', note: '石けん1個で、銭湯の全員をすべらせる' },
  { slug: 'sonna-koto', note: 'だれにどの順で話すと、あのうわさになるか' },
  { slug: 'monkiri-gata', note: 'たたんだ紙を切って、お手本の紋にする' },
  { slug: 'imouto-sugoroku', note: 'マスを貼りかえて、小さい目の妹を1番にする' },
  { slug: 'yuki-okanaide', note: '雪を左に置いて、町じゅうの道をあける道順のパズル' },
  { slug: 'warete-kara', note: '割れた皿のかけらをつないで、金でとめる' },
  { slug: 'tabeta-no-wa', note: 'つまみ食いの夜をばれないうそで答える' },
  { slug: 'kono-ashi', note: 'くすぐって、こたつの足がだれのか当てる' },
  { slug: 'tomarenai', note: 'かけらをためて、日曜に使う石けんのパズル' },
  { slug: 'ippo-juunen', note: '1歩で10年。家に囲まれずに友だちの所へ' },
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

/** Games that keep a day half done under `<slug>:daily` as `{ date, done: [] }`, how many parts their day has, and the words for them. */
const PARTS: Readonly<Record<string, { of: number; left: string; nth: string }>> = {
  'hinata-neko': { of: 3, left: '問', nth: '問目' },
  'kousui-kakuritsu': { of: 7, left: '日ぶん', nth: '日目' },
};
export const partKey = (slug: string): string => `${slug}:daily`;

/** How far today's puzzles were solved, when they were begun and not finished: the home page says so and leads on. */
export function dailyPart(slug: string, raw: string | null | undefined, today: string): { done: number; of: number; left: string; go: string } | undefined {
  const part = PARTS[slug];
  if (!part || !raw) return undefined;
  try {
    const kept = JSON.parse(raw) as { date?: unknown; done?: unknown } | null;
    if (kept?.date !== today || !Array.isArray(kept.done)) return undefined;
    const done = kept.done.length;
    return done > 0 && done < part.of ? { done, of: part.of, left: `あと${part.of - done}${part.left}です`, go: `${done + 1}${part.nth}から続ける` } : undefined;
  } catch {
    return undefined;
  }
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
 * 今日の1問 goes round only these three, each done in a few minutes. 一字屋 took the place of 降水確率 on 2027-01-02: testers
 * gave that one 6 and felt that luck decided, and it stood on the largest button of the site. With all
 * of DAILY_GAMES in turn a puzzle somebody liked came back after 26 days (weekly review of 2026-12-25); the others keep their
 * own daily puzzles on /games/. Changing the list or FACES_FROM changes the days to come.
 */
export const FACES_FROM = '2026-12-26';
export const DAILY_FACES = ['hinata-neko', 'ichijiya', 'mannaka-no-ji'] as const;
/** What stood on the page on the day before the three. */
const LAST_OF_ALL = 'mae-neko-yoko-sakana';

/** 今日の1問: the slug of the day's puzzle (Japan date), the same for everyone. */
export function dailyPick(ymd: string): string {
  if (!YMD.test(ymd) || ymd < FACES_FROM) return LAST_OF_ALL;
  return DAILY_FACES[Math.round((Date.parse(ymd) - Date.parse(FACES_FROM)) / 86400e3) % DAILY_FACES.length]!;
}
