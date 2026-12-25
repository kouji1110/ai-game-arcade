/** 「家電の局」: which programme is on in slot `n`, by the clock alone. The words are in words.ts, the sounds in sound.ts. */
import { jst } from '../clock';
import type { Voice } from '../cast';
import { mulberry } from '../rng';
import { captionOf } from './sound';
import { EDITIONS, GUESTS, RIGHT, SIGNS, TUNE_AS, TUNE_OF, type Edition, type Show, type Sign } from './words';

const JST = 9 * 3600;
const SLOT = 120;
/** The two halves of an hour; an hour never repeats an edition by day. */
const DAY: readonly Show[] = [
  'weather', 'news', 'road', 'word', 'counsel', 'lost', 'sport', 'cook', 'word', 'quiz', 'tale', 'counsel', 'shop', 'road', 'gym',
  'weather', 'word', 'lost', 'counsel', 'sport', 'song', 'cook', 'road', 'quiz', 'word', 'shop', 'counsel', 'lost', 'tale', 'weather',
];
/** At night only those are up who are always on, and the others talk in their sleep. */
const NIGHT: readonly Show[] = [
  'night', 'song', 'counsel', 'song', 'tale', 'weather', 'song', 'night', 'song', 'counsel', 'song', 'night', 'song', 'tale', 'song',
  'night', 'song', 'weather', 'song', 'counsel', 'news', 'night', 'song', 'tale', 'song', 'weather', 'song', 'counsel', 'song', 'song',
];
export const isLate = (hour: number): boolean => hour >= 23 || hour < 6;
/** The clock on the wall stands at 10:08: in this slot of the tenth hour, morning and evening, it is right. */
const RIGHT_AT = 4;

export interface Kaden {
  show: Show | 'right';
  title: string;
  late: boolean;
  /** The lines as `voice: words`, or the caption of a sound. */
  script: readonly string[];
  tune: string;
}

const deal = <T,>(pool: readonly T[], salt: number, k: number): T =>
  pool.map((x, i) => ({ x, r: mulberry(salt * 1009 + i * 31)() })).sort((a, b) => a.r - b.r)[((k % pool.length) + pool.length) % pool.length].x;

export const scriptOfKaden = (lines: string): string[] =>
  lines.trim().split('\n').map((l) => {
    const [sign, words] = [l.slice(0, 1), l.slice(2).trim()];
    return sign === '音' ? captionOf(words) : `${SIGNS[sign as Sign][0]}: ${words}`;
  });

function poolOf(show: Show, ymd: string, hour: number): readonly Edition[] {
  const open = EDITIONS.filter((e) => e.show === show && (!e.hours || (hour >= e.hours[0] && hour < e.hours[1])) && (!e.since || e.since <= ymd) && (!e.until || ymd <= e.until));
  // What is true only on these days goes first.
  const special = open.filter((e) => e.since);
  return special.length ? special : open;
}

export function kadenAt(n: number): Kaden {
  const { hour, day, ymd } = jst(n * SLOT - JST);
  const i = ((n % 30) + 30) % 30;
  const late = isLate(hour);
  const plan = late ? NIGHT : DAY;
  const rng = mulberry(n * 15013 + 5);
  const forms = late ? TUNE_AS.slice(-1) : TUNE_AS.slice(0, -1);
  const tune = `${TUNE_OF[Math.floor(rng() * TUNE_OF.length)]}${forms[Math.floor(rng() * forms.length)]}`;
  if (i === RIGHT_AT && hour % 12 === 10) return { show: 'right', title: hour === 10 ? '10時8分' : '夜の10時8分', late, script: scriptOfKaden(RIGHT[hour === 10 ? 0 : 1]), tune };
  const show = plan[i];
  const pool = poolOf(show, ymd, hour);
  if (show === 'song' || !pool.length) return { show: 'song', title: tune, late, script: [], tune };
  const before = (list: readonly Show[]) => list.filter((x) => x === show).length;
  const edition = deal(pool, show.length + show.charCodeAt(0), (day * 24 + hour) * before(plan) + before(plan.slice(0, i)));
  return { show, title: edition.title, late, script: scriptOfKaden(edition.lines), tune };
}

const BY_VOICE = new Map<Voice, Sign>((Object.entries(SIGNS) as [Sign, (typeof SIGNS)[Sign]][]).map(([sign, [voice]]) => [voice, sign]));
export const signOf = (voice: Voice | undefined): Sign | undefined => (voice ? BY_VOICE.get(voice) : undefined);
export const kadenName = (voice: Voice, title = ''): string => {
  const sign = signOf(voice);
  if (sign === '客' && GUESTS[title]) return GUESTS[title];
  return sign ? SIGNS[sign][1] : '';
};
export const everyKadenLine = (): string[] => [...EDITIONS.map((e) => e.lines), ...RIGHT].flatMap(scriptOfKaden).filter((l) => /^[a-z]+: /.test(l));
