/**
 * When 「町の音楽会」 opens (/radio/ongakukai/): twice a day by the clock, and once more on New Year's Eve. Small, and apart
 * from the music, because the header of every page looks at it.
 */
import { jst } from '../clock';

/** Unix seconds of the first concert. */
export const FIRST_NIGHT = Date.parse('2026-12-25T20:00:00+09:00') / 1000;
export type House = 'noon' | 'night' | 'eve';
export interface Start {
  house: House;
  /** Unix seconds. */
  at: number;
  ymd: string;
}
/** Minutes after midnight. The noon house ends before the long programme of the radio begins. */
export const NOON = 12 * 60 + 10;
export const NIGHT = 20 * 60;
/** The last one of the year ends with a note at 0:00. */
export const EVE = 23 * 60 + 52;
/** About how long one lasts, in minutes (tests/radio-hall.test.ts holds it to that). */
export const LASTS = 7;
/** People may come in so many seconds before. */
export const DOORS = 600;
const isEve = (ymd: string) => ymd.endsWith('-12-31');

export function startsOn(ymd: string): Start[] {
  const zero = Date.parse(`${ymd}T00:00:00+09:00`) / 1000;
  const list: Start[] = [{ house: 'noon', at: zero + NOON * 60, ymd }, { house: 'night', at: zero + NIGHT * 60, ymd }];
  if (isEve(ymd)) list.push({ house: 'eve', at: zero + EVE * 60, ymd });
  return list.filter((s) => s.at >= FIRST_NIGHT);
}
const dayOf = (sec: number, k: number) => jst(sec + k * 86_400).ymd;
/** The next one that has not begun at `sec`. */
export const nextStart = (sec: number): Start =>
  [0, 1, 2].flatMap((k) => startsOn(dayOf(sec, k))).find((s) => s.at > sec) ?? startsOn(jst(FIRST_NIGHT).ymd)[0];
/** The last one that has begun, if there has been any. */
export const lastStart = (sec: number): Start | undefined => [-1, 0].flatMap((k) => startsOn(dayOf(sec, k))).findLast((s) => s.at <= sec);

/** For the header: the doors are open, or it is on. Nothing at any other time. */
export function hallNews(sec: number): { words: string; at: number } | undefined {
  const on = lastStart(sec);
  if (on && sec < on.at + (LASTS - 1) * 60) return { words: '音楽会、いま上演中', at: on.at };
  const next = nextStart(sec);
  const left = Math.ceil((next.at - sec) / 60);
  return left > 0 && left * 60 <= DOORS ? { words: `音楽会まであと${left}分`, at: next.at } : undefined;
}

/** What a visitor of the home page sees at any hour: when the curtain rises next. From ten minutes before, how long that is: on a phone nothing else at the top says so. */
export const ALWAYS = '毎日12時10分と夜8時、町の音楽会';
export function hallNext(sec: number): string {
  const news = hallNews(sec);
  if (news) return `町の${news.words}`;
  const next = nextStart(sec);
  if (next.ymd !== jst(sec).ymd) return 'あしたの12時10分、町の音楽会';
  return { noon: 'きょう12時10分、町の音楽会', night: '今夜8時、町の音楽会', eve: '今夜11時52分、今年さいごの音楽会' }[next.house];
}
