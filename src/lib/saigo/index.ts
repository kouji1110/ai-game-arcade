/**
 * さいごの1分 (/machi/saigo-no-1pun/): the last minute of a day counted from 60 down to 0, a second a number, and every number
 * is a real one out of a work of this site. Each evening at 23:59 it runs by itself, by the clock; at any other time it is a
 * rehearsal, and only a rehearsal can be stopped. Pictures: numbers-a.ts and numbers-b.ts. Pure; tests/saigo.test.ts.
 */
import { FIRST_HALF } from './numbers-a';
import { LAST_HALF } from './numbers-b';

export interface Second {
  n: number;
  /** The colour of the whole screen for this second. */
  wall: string;
  /** What the number is, read in a second: never an answer or an ending. */
  say: string;
  /** The address of the work without its slashes; `#77` = a year of a life. */
  at: string;
  /** Inside 400 × 400; it may run over the edge, the screen is wider. */
  art: string;
}
export const SECONDS: readonly Second[] = [...FIRST_HALF, ...LAST_HALF];

const DAY = 86_400_000;
const JST = 9 * 3_600_000;
/** Milliseconds to the next midnight in Japan: never 0, a day at midnight itself. */
export const toMidnight = (ms: number): number => DAY - ((ms + JST) % DAY);
/** The number on the screen when `left` milliseconds are left: 60 for the first second of the last minute, 0 only at midnight. */
export const numberAt = (left: number): number => Math.max(0, Math.min(60, Math.ceil(left / 1000)));

/** Year, month and day in Japan. */
export function dayOf(ms: number): { y: number; m: number; d: number } {
  const t = new Date(ms + JST);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
/** What the last minute of that day is the last minute of. */
export function lastOf(ms: number): string {
  const { y, m, d } = dayOf(ms);
  if (m === 12) return `${y}年`;
  const next = dayOf(ms + DAY);
  if (next.m !== m) return `${m}月`;
  return d <= 7 && m === 1 ? '正月' : 'きょう';
}
/** What stands on the screen at 0. `real`: it was midnight. */
export function wordsAtZero(ms: number, real: boolean): { big: string; small: string } {
  const { y, m, d } = dayOf(ms);
  if (real && m === 1 && d === 1) return { big: 'あけまして、おめでとう。', small: `${y}年になりました。` };
  if (real) return { big: '日づけが変わりました。', small: `${m}月${d}日です。おやすみなさい。` };
  if (m === 12) return { big: 'れんしゅう、おわり。', small: 'ほんとうの1分は、12月31日の23時59分に始まります。' };
  return { big: '1分、たちました。', small: '夜の23時59分に開くと、ほんとうのさいごの1分になります。' };
}
/** 「あと3日と11時間」 to the last minute of the year, or of the day when it is no longer December. */
export function waitWords(ms: number): string {
  const { m, d } = dayOf(ms);
  const left = toMidnight(ms) - 60_000 + (m === 12 ? (31 - d) * DAY : 0);
  if (left <= 0) return 'いまです';
  const min = Math.ceil(left / 60_000);
  const h = Math.floor(min / 60);
  if (h >= 24) return `あと${Math.floor(h / 24)}日${h % 24 ? `と${h % 24}時間` : ''}`;
  return h ? `あと${h}時間${min % 60 ? `${min % 60}分` : ''}` : `あと${min}分`;
}
