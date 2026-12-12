/**
 * 声に出すと何秒？ の計算. 文字数と句読点の「間」から、読み上げにかかる時間の目安を出す。
 * ブラウザにも依存しない純粋な関数だけを置く（画面は src/pages/tools/koe-no-jikan.astro）。
 */

export type SpeedId = 'slow' | 'normal' | 'fast';

/** 1分あたりに読む文字数。 */
export const SPEEDS: Record<SpeedId, { label: string; cpm: number }> = {
  slow: { label: 'ゆっくり', cpm: 250 },
  normal: { label: 'ふつう', cpm: 300 },
  fast: { label: 'はやめ', cpm: 350 },
};

/** 間（秒）。空行は、行の終わりの 0.5 秒に 0.5 秒を足して合計 1 秒になる。 */
export const PAUSE = { comma: 0.3, stop: 0.7, line: 0.5, blank: 0.5 } as const;

const COMMA = new Set(['、', '，', ',']);
const STOP = new Set(['。', '．', '！', '？', '!', '?']);

/** 空白と改行をのぞいた文字数。 */
/** 足し算の小数のずれをならす。 */
const EPS = 1e-9;

export function charCount(text: string): number {
  return [...text].filter((c) => !/\s/.test(c)).length;
}

export interface Timeline {
  /** `[...text]` の i 番目の文字を読みはじめる秒。空白は読まないので、直前の続きの時刻になる。 */
  at: number[];
  /** 全部読み終わる秒（最後の間をふくむ）。 */
  total: number;
}

export function buildTimeline(text: string, cpm: number): Timeline {
  const per = 60 / cpm;
  const at: number[] = [];
  let t = 0;
  let lineEmpty = true; // 今の行に、まだ文字がない
  for (const c of text) {
    at.push(t);
    if (c === '\n') {
      t += lineEmpty ? PAUSE.blank : PAUSE.line;
      lineEmpty = true;
    } else if (!/\s/.test(c)) {
      t += per;
      lineEmpty = false;
      if (COMMA.has(c)) t += PAUSE.comma;
      else if (STOP.has(c)) t += PAUSE.stop;
    }
  }
  return { at, total: t };
}

/** 全体にかかる秒数の目安。 */
export function estimateSeconds(text: string, cpm: number): number {
  return buildTimeline(text, cpm).total;
}

/** 90 → 「1分30秒」、45 → 「45秒」、120 → 「2分」。秒は四捨五入。 */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m === 0) return `${r}秒`;
  return r === 0 ? `${m}分` : `${m}分${r}秒`;
}

/** 90 → 「1:30」。練習画面の経過時間用。 */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export interface Mark {
  seconds: number;
  /** この文字の直前に印を入れる（`[...text]` の位置）。 */
  index: number;
}

/** 30 秒ごと（長い文章は 1 分ごと）の印の位置。全体が終わる時刻以降の印は作らない。 */
export function markPositions(timeline: Timeline, step = timeline.total > 600 ? 60 : 30): Mark[] {
  const marks: Mark[] = [];
  let i = 0;
  for (let s = step; s < timeline.total; s += step) {
    while (i < timeline.at.length && timeline.at[i] < s - EPS) i++;
    if (i >= timeline.at.length) break;
    marks.push({ seconds: s, index: i });
  }
  return marks;
}

/** 目標の時間が来る位置（そこから先が時間切れ）。収まっているなら undefined。 */
export function cutIndex(timeline: Timeline, target: number): number | undefined {
  if (!(target > 0) || timeline.total <= target) return undefined;
  const i = timeline.at.findIndex((t) => t >= target - EPS);
  return i === -1 ? undefined : i;
}

export interface TargetResult {
  kind: 'under' | 'over' | 'even';
  message: string;
}

/** 目標との差を、ひとことで。 */
export function compareTarget(total: number, target: number): TargetResult {
  const diff = Math.round(target) - Math.round(total);
  if (diff === 0) return { kind: 'even', message: '目標とちょうど同じ長さです' };
  if (diff > 0) return { kind: 'under', message: `あと${formatDuration(diff)}ぶん書けます` };
  return { kind: 'over', message: `目標より${formatDuration(-diff)}長いです` };
}

/** 経過 t 秒のとき、読みはじめている文字の数（先頭から数える）。練習画面の色づけに使う。 */
export function readCount(timeline: Timeline, t: number): number {
  let lo = 0;
  let hi = timeline.at.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (timeline.at[mid] <= t + EPS) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
