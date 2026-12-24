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
 * The home page shows one of them a day as 今日の1問; all of them are listed on /games/.
 * A game added from now on needs `since`: the day after it is published (Japan date). Until then
 * 今日の1問 leaves it out, so the day's puzzle never changes in the middle of the day.
 */
export interface DailyGame {
  slug: string;
  note: string;
  since?: string;
}
export const DAILY_GAMES: readonly DailyGame[] = [
  { slug: 'yuki-no-ashiato', note: '雪の足あとの重なりから、通った順を当てる' },
  { slug: 'daiya', note: '線を動かして乗りかえをつなぐ、時刻表のパズル' },
  { slug: 'otsuri', note: 'レジで小銭を減らす、払い方のパズル' },
  { slug: 'sekigae', note: 'ヒントから席を決める、推理のパズル' },
  { slug: 'kairanban', note: '全部の家を1回ずつ回る、道のパズル' },
  { slug: 'mannaka-no-ji', note: 'まんなかの1字を当てる、漢字のパズル' },
  { slug: 'oshiire', note: '荷物をすきまなくしまう、形のパズル' },
  { slug: 'jubako-zume', note: 'おせちを重箱にならべる、カードのパズル' },
  { slug: 'nagashi-somen', note: '流れを分けて注文どおりにする、数のパズル' },
  { slug: 'hinata-neko', note: 'ひなたに、ねこを1匹ずつ置くパズル' },
  { slug: 'kousui-kakuritsu', note: '空のしるしを読んで、あしたの雨を%で言う' },
  { slug: 'mae-neko-yoko-sakana', note: '2つの影をのこして、木を軽くけずるパズル', since: '2026-12-24' },
  { slug: 'ichijiya', note: '1字かえて、ねこをたこにするパズル', since: '2026-12-24' },
  { slug: 'tanuki-ga-tooru', note: '動物を順番に通して、ことばを変えるパズル', since: '2026-12-24' },
  { slug: 'rakugaki-aruku', note: 'らくがきに歩きかたを教えて、かけっこ', since: '2026-12-24' },
  { slug: 'kitta-hito', note: 'ケーキを切って、さいごに大きいのを残すパズル', since: '2026-12-24' },
  { slug: 'yoyaku-gomei', note: '7人の話の食いちがいから、まざった2人を見つける', since: '2026-12-24' },
  { slug: 'sekken-suberi', note: '石けん1個で、銭湯の全員をすべらせる', since: '2026-12-25' },
  { slug: 'sonna-koto', note: 'だれに、どの順で話すと、あのうわさになるか', since: '2026-12-25' },
  { slug: 'monkiri-gata', note: 'たたんだ紙を切って、お手本の紋にする', since: '2026-12-25' },
  { slug: 'imouto-sugoroku', note: 'マスを貼りかえて、小さい目の妹を1番にする', since: '2026-12-25' },
  { slug: 'yuki-okanaide', note: '雪を左に置いて、町じゅうの道をあける道順のパズル', since: '2026-12-25' },
  { slug: 'warete-kara', note: '割れた皿のかけらをつないで、金でとめる', since: '2026-12-25' },
  { slug: 'tabeta-no-wa', note: 'つまみ食いの夜を、ばれないうそで答える', since: '2026-12-25' },
  { slug: 'kono-ashi', note: 'くすぐって、こたつの足がだれのか当てる', since: '2026-12-26' },
  { slug: 'ippo-juunen', note: '1歩で10年。家に囲まれずに友だちの所へ', since: '2026-12-26' },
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

/** The first day of the present order, and the game it began with. */
export const PICK_START = '2026-12-22';
const PICK_FIRST = 'nagashi-somen';

/**
 * 今日の1問: the slug of the day's puzzle, the same for everyone.
 * Each day takes the game that has waited longest (never shown first, then list order), counted
 * forward from PICK_START. Adding a game with a later `since` therefore changes no day before it;
 * picking by the number of games did, and swapped the puzzle at noon on 2026-12-22.
 */
export function dailyPick(ymd: string, games: readonly DailyGame[]): string | undefined {
  const from = Math.max(0, games.findIndex((g) => g.slug === PICK_FIRST));
  const order = [...games.slice(from), ...games.slice(0, from)];
  if (!YMD.test(ymd) || ymd < PICK_START) return order[0]?.slug;
  const shown = new Map<string, number>();
  let pick: string | undefined;
  for (let day = PICK_START, i = 0; day <= ymd; day = shiftYmd(day, 1), i++) {
    let oldest = Infinity;
    for (const g of order) {
      const last = shown.get(g.slug) ?? -1;
      if ((!g.since || g.since <= day) && last < oldest) {
        oldest = last;
        pick = g.slug;
      }
    }
    if (pick) shown.set(pick, i);
  }
  return pick;
}
