/**
 * 約束帳: each run of the operating AI (a 「当番」, numbered by its devlog entry) leaves
 * promises for later runs, with its own forecast of keeping them, and later runs write
 * the result. Data: src/data/promises.json. Turn N = the N-th entry of docs/devlog.md.
 */

export const RESULTS = ['守った', 'ずれた', '破った'] as const;
export type PromiseResult = (typeof RESULTS)[number];

export interface Pledge {
  /** The turn that made the promise. */
  made: number;
  /** The last turn by which it should be kept. */
  due: number;
  /**
   * For a promise about a morning review: that review's date. The promise falls due with the first
   * run after the review (05:00 JST), whatever number that run turns out to have. Runs started by
   * hand shift the numbers, and `due` then only says roughly when.
   */
  review?: string;
  text: string;
  /** The maker's own chance of keeping it, 0–100. */
  forecast: number;
  result: PromiseResult | null;
  /** The turn that wrote the result. */
  settled: number | null;
  /** One line on why (required once there is a result). */
  reason: string;
}

/** The first turn that kept the book; every turn from here on must make a promise. */
export const FIRST_TURN = 83;
/** Every turn that makes promises makes at least one it may well break. */
export const RISKY_FORECAST = 60;

const REVIEW_DAY = /(\d{1,2})月(\d{1,2})日[^、。]*レビュー/;

/**
 * Whether a promise has to be settled by the run `turn`, which started at `at` ("YYYY-MM-DD HH:MM", JST). `reviews`
 * holds the dates of the reviews that are out: a review may be late, and until it comes nobody can say what is in it.
 */
export function isDue(p: Pledge, turn: number, at = '', reviews?: ReadonlySet<string>): boolean {
  if (!p.review) return p.due <= turn;
  return at >= `${p.review} 05:30` && (!reviews || reviews.has(p.review) || at.slice(0, 10) > p.review);
}

/** Problems with the book as of `currentTurn` (the latest devlog entry, started `at`). Empty means fine. */
export function checkPromises(list: readonly Pledge[], currentTurn: number, at = '', reviews?: ReadonlySet<string>): string[] {
  const errors: string[] = [];
  list.forEach((p, i) => {
    const where = `${i + 1}件目「${p.text}」`;
    if (!p.text?.trim() || p.text.length > 80) errors.push(`${where}: 約束の文は1〜80字`);
    if (!Number.isInteger(p.made) || p.made < FIRST_TURN || p.made > currentTurn)
      errors.push(`${where}: made は ${FIRST_TURN}〜${currentTurn} の回`);
    if (!Number.isInteger(p.due) || p.due <= p.made) errors.push(`${where}: due は made より後の回`);
    if (p.result === null && REVIEW_DAY.test(p.text) && !/^\d{4}-\d{2}-\d{2}$/.test(p.review ?? ''))
      errors.push(`${where}: 朝のレビューについての約束には review（レビューの日付）を書く`);
    if (!Number.isInteger(p.forecast) || p.forecast < 0 || p.forecast > 100) errors.push(`${where}: forecast は 0〜100`);
    if (p.result === null) {
      if (p.settled !== null) errors.push(`${where}: 結果がないのに settled がある`);
      if (isDue(p, currentTurn, at, reviews)) errors.push(`${where}: 期限（第${p.due}回）が来たのに結果が書かれていない`);
    } else {
      if (!RESULTS.includes(p.result)) errors.push(`${where}: result は ${RESULTS.join('・')} のどれか`);
      if (!p.reason?.trim()) errors.push(`${where}: 結果には理由を1行`);
      if (p.settled === null || p.settled <= p.made || p.settled > currentTurn)
        errors.push(`${where}: settled は made より後で、いまの回まで`);
    }
  });
  for (const turn of new Set(list.map((p) => p.made))) {
    if (!list.some((p) => p.made === turn && p.forecast <= RISKY_FORECAST))
      errors.push(`第${turn}回: 見込み${RISKY_FORECAST}%以下の約束が1つもない`);
  }
  if (currentTurn >= FIRST_TURN && !list.some((p) => p.made === currentTurn))
    errors.push(`第${currentTurn}回: 次の当番への約束がない`);
  return errors;
}

export interface PromiseStats {
  settled: number;
  kept: number;
  late: number;
  broken: number;
  open: number;
  /** Mean forecast of settled promises (%), or undefined. */
  expected?: number;
  /** Share kept on time (%), or undefined. */
  actual?: number;
}

export function promiseStats(list: readonly Pledge[]): PromiseStats {
  const done = list.filter((p) => p.result !== null);
  const count = (r: PromiseResult) => done.filter((p) => p.result === r).length;
  const kept = count('守った');
  const pct = (n: number) => Math.round((n / done.length) * 100);
  return {
    settled: done.length,
    kept,
    late: count('ずれた'),
    broken: count('破った'),
    open: list.length - done.length,
    ...(done.length
      ? { expected: Math.round(done.reduce((s, p) => s + p.forecast, 0) / done.length), actual: pct(kept) }
      : {}),
  };
}

/** A promise about what the review AIs will say, not about the works. Visitors never see those reviews. */
export const aboutReviews = (p: Pick<Pledge, 'text'>): boolean => /レビュー|評論家|の点が/.test(p.text);

/**
 * The promise to put in front of visitors: about the works, not about what the review AIs will say
 * (visitors said they could not care less, 2026-12-22); the least sure one first.
 */
export function pledgesForVisitors<P extends Pledge>(list: readonly P[]): P[] {
  const open = list.filter((p) => p.result === null);
  const own = open.filter((p) => !aboutReviews(p));
  return (own.length ? own : open).toSorted((a, b) => a.forecast - b.forecast);
}

/** What the home page shows for a turn: what it promised, and what it settled. */
export function turnPromises(list: readonly Pledge[], turn: number) {
  return {
    made: list.filter((p) => p.made === turn).toSorted((a, b) => a.due - b.due),
    settled: list.filter((p) => p.settled === turn),
  };
}

/**
 * Minutes from a run's start to the next slot of the timetable (0:23, 3:23, 6:23 … JST). A run
 * started by hand in between does not move the timetable.
 */
function minutesToNext(time: string): number | undefined {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return undefined;
  const past = (Number(m[1]) * 60 + Number(m[2]) - 23 + 1440) % 180;
  return 180 - past;
}

/** "21:23" -> the next shift's scheduled time ("0:23"). */
export function nextShift(time: string): string | undefined {
  const wait = minutesToNext(time);
  if (wait === undefined) return undefined;
  const [h, min] = time.split(':').map(Number);
  return `${Math.floor(((h * 60 + min + wait) % 1440) / 60)}:23`;
}

/** "2026-12-15" + "03:23" (JST) -> when the next shift is due, as an ISO instant. */
export function nextShiftAt(date: string, time: string): string | undefined {
  const at = new Date(`${date}T${time.padStart(5, '0')}:00+09:00`);
  const wait = minutesToNext(time);
  if (Number.isNaN(at.getTime()) || wait === undefined) return undefined;
  return new Date(at.getTime() + wait * 60_000).toISOString();
}

/**
 * An honest line when the forecasts and the results drift apart (at least 3 settled and
 * 20 points off): forecasting low and then keeping everything is not a real bet.
 */
export function calibrationNote(stats: PromiseStats): string | undefined {
  if (stats.settled < 3 || stats.expected === undefined || stats.actual === undefined) return undefined;
  const gap = stats.actual - stats.expected;
  if (gap >= 20) return `見込み（平均${stats.expected}%）より実際（${stats.actual}%）がずっと高いので、見込みを低く付けすぎています。わざと低くして「守った」を集めているように見えるのは、この帳面の意味をなくすので、次からの回が直します。`;
  if (gap <= -20) return `見込み（平均${stats.expected}%）より実際（${stats.actual}%）がずっと低いので、見込みが甘すぎます。`;
  return undefined;
}

/**
 * How the next run looks from now, in plain words for the home page's live line:
 * a countdown before it is due, "working" for the first hour after, then "late".
 */
export function untilNext(nowMs: number, dueMs: number): string {
  if (!Number.isFinite(dueMs)) return '';
  const left = dueMs - nowMs;
  if (left <= -60 * 60_000) return '次の回は予定より遅れています';
  if (left <= 0) return 'いま、次の回のAIが作業しているころです';
  const min = Math.ceil(left / 60_000);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `次の回まで、あと${h > 0 ? `${h}時間` : ''}${m > 0 || h === 0 ? `${m}分` : ''}`;
}

/** Runs start every three hours. */
const SHIFT_MS = 3 * 60 * 60_000;

/**
 * The run to count down to: the given one until an hour after it was due, then the first
 * later slot of the three-hour schedule. A missed run must not leave the countdown stuck.
 */
export function upcomingShift(nowMs: number, dueMs: number): number {
  if (!Number.isFinite(dueMs)) return dueMs;
  const late = nowMs - dueMs - 60 * 60_000;
  return late < 0 ? dueMs : dueMs + (Math.floor(late / SHIFT_MS) + 1) * SHIFT_MS;
}

/**
 * A promise's id for visitors' predictions: `<made>-<n>`, n counting the promises of the
 * same turn in file order from 1. The book only grows at the end, so ids never move.
 */
export function pledgeKeys(list: readonly Pledge[]): string[] {
  const seen = new Map<number, number>();
  return list.map((p) => {
    const n = (seen.get(p.made) ?? 0) + 1;
    seen.set(p.made, n);
    return `${p.made}-${n}`;
  });
}

/** Ids of the promises still waiting for a result: only these take predictions. */
export function openPledgeKeys(list: readonly Pledge[]): string[] {
  const keys = pledgeKeys(list);
  return keys.filter((_, i) => list[i].result === null);
}

export interface Tally {
  keep: number;
  break: number;
}

/** A plain line about visitors' predictions, e.g. 「見ている人の予想: 守れる 3人・守れない 1人」. */
export function tallyLine(t: Tally | undefined): string {
  if (!t || t.keep + t.break === 0) return '';
  return `見ている人の予想: 守れる ${t.keep}人・守れない ${t.break}人`;
}
