/**
 * つづきの電話: stories told on the telephone, one episode a day for ten days, at 48 past every hour.
 * This is what every one of them is made of; the stories themselves are listed in serials.ts.
 */
import type { Actors, Voice } from './cast';

/** Its place in the hour: 48 minutes past. */
export const SERIAL_SLOT = 24;

export type SerialId = 'ue' | 'kasa';
export interface Episode {
  name: string;
  /** One line is one caption; a line without a name is said by the 当直. */
  lines: string;
}
/** The same episodes in another order, one after another without a stop. */
export interface Again {
  /** What the button says, what stands beside it, and what it says to come back. */
  go: string;
  note: string;
  back: string;
  /** The episodes, first to last. */
  order: readonly number[];
  /** How episode `n` is numbered this way round. */
  day(n: number): number;
  script(n: number): string[];
}
interface Told<E extends Episode> {
  id: SerialId;
  title: string;
  /** The day of the first episode, in Japan. */
  from: string;
  /** Its own page is /radio/<page>/. */
  page: string;
  /** Where the browser keeps the highest episode heard to the end. */
  key: string;
  /** What a caption calls the people of this story. */
  who: Partial<Record<Voice, string>>;
  episodes: readonly E[];
  /** Its cover, public/covers/<cover>.jpg (covers/<cover>.html). */
  cover?: string;
  /** Another way through it, offered once every episode is out. */
  again?: Again;
  /** What the announcer says after an episode, where it is not the usual 「つづきは、あしたです。」 */
  closings?: Readonly<Record<number, string>>;
}
export interface Serial<E extends Episode = Episode> extends Told<E> {
  /** Episode `n` (from 1) as it is read out: announcer, story, announcer. */
  script(n: number): string[];
  /** The story alone. */
  told(n: number): string[];
  /** The episode of a day in Japan: 0 before the first and after the last. */
  on(ymd: string): number;
  /** How many episodes are out at `sec` (Unix seconds). */
  out(sec: number): number;
  /** Unix seconds of the midnight at which episode `n` begins. */
  opensAt(n: number): number;
}

const DAY = 86_400_000;
const split = (text: string) => text.trim().split('\n').map((l) => l.trim()).filter(Boolean);
const midnight = (ymd: string) => Date.parse(`${ymd}T00:00:00+09:00`);
const by = (voice: Actors, words: string) => `${voice}: ${words}`;

export function serialOf<E extends Episode>(told: Told<E>): Serial<E> {
  const { title, episodes, closings } = told;
  const start = midnight(told.from);
  const story = (n: number) => split(episodes[n - 1].lines);
  const closing = (n: number) => (n === episodes.length ? `「${title}」、おしまい。` : closings?.[n] ?? 'つづきは、あしたです。');
  return {
    ...told,
    told: story,
    script: (n) => [by('hall', `つづきの電話、「${title}」。第${n}回。`), ...story(n), by('hall', closing(n))],
    on(ymd) {
      const n = Math.round((midnight(ymd) - start) / DAY) + 1;
      return n >= 1 && n <= episodes.length ? n : 0;
    },
    out: (sec) => Math.max(0, Math.min(episodes.length, Math.floor((sec * 1000 - start) / DAY) + 1)),
    opensAt: (n) => (start + (n - 1) * DAY) / 1000,
  };
}

/** Knocks on a floor, heard over the telephone: the caption is the sound. */
export const isKnock = (text: string): boolean => /^（(どん。)+）$/.test(text);
export const knocksIn = (text: string): number => text.match(/どん/g)?.length ?? 0;
export const KNOCK_EVERY = 0.42;

/** The episode to open: the first one not heard yet, so nobody who comes late starts at the end. */
export function startAt(heard: string | null, out: number): number {
  const n = Number(heard);
  return Math.min(out, (Number.isInteger(n) && n > 0 ? n : 0) + 1);
}

/** Where an episode stands: what its picture is drawn from. */
export interface SerialMoment {
  /** Episode, from 1. */
  n: number;
  /** The last line of the script that has begun; -1 before the first. */
  said: number;
  /** Seconds since that line began. */
  since: number;
  /** Who is talking now, if anybody. */
  voice?: Voice;
}
/** Draws a moment; `sec` is Unix seconds and gives the light outside and the movement. */
export type SerialDraw = (ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, m: SerialMoment, still?: boolean) => void;
