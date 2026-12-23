/**
 * How the umbrella of 「傘を、お返しします」 looks. It depends on the date alone: what the 当直 puts on during a day
 * is what comes off on the platform during the same day. So every day the two umbrellas trade looks, and
 * between two days both are the same one.
 */
import type { SerialMoment } from '../serial';
import { KASA } from './script';

export interface Kasa {
  /** Knitting needles, in the order in which they were given (NEEDLES in umbrella.ts). */
  ribs: 0 | 3 | 6 | 8;
  /** Half a green curtain and half a blue one. */
  cloth: boolean;
  /** A shoemaker's last, for a left foot. */
  handle: boolean;
  /** The red cord from the 当直's name tag. */
  cord: boolean;
  /** The bamboo of the platform's broom, or the new one. */
  pole: 'broom' | 'new';
}

const bare: Kasa = { ribs: 0, cloth: false, handle: false, cord: false, pole: 'broom' };
const cloth: Kasa = { ...bare, ribs: 8, cloth: true };
const handle: Kasa = { ...cloth, handle: true };
const cord: Kasa = { ...handle, cord: true };
/** In the night after day `n` of the 当直 (0: before anything came; 10: it is lent). */
const NIGHTS: readonly (Kasa | undefined)[] = [
  undefined, bare, { ...bare, ribs: 3 }, { ...bare, ribs: 6 }, { ...bare, ribs: 8 }, cloth, cloth, handle, cord, { ...cord, pole: 'new' }, undefined,
];

/** Before and after the trade of day `n`. */
export const tradeOf = (n: number) => {
  const [old, made] = [NIGHTS[n - 1], NIGHTS[n]];
  return { desk: { from: old, to: made }, home: { from: made, to: old } };
};

/** The lines at which things happen, by their opening words: `desk` and `home` are the trade itself. */
export const CUES: readonly Readonly<Record<string, string>>[] = [
  { home: 'himari: はい。さっき、3番バスに', desk: 'あ。いま、運転手さんが', train: 'himari: 電車が来たので' },
  { home: 'himari: もしもし。傘の骨が、とうとう', desk: 'himari: もしもし。傘の骨が、とうとう', page: 'himari: 毎朝、1枚' },
  { home: 'himari: もしもし。いま、骨が、3本', desk: 'himari: もしもし。いま、骨が、3本', record: 'hut: 記録します' },
  { home: 'もしもし。となり町ラジオです。骨が、8本', desk: 'もしもし。となり町ラジオです。骨が、8本' },
  { home: 'hut: 観測小屋です。駅から、布が', desk: 'いま、ぬいおわりました', sew: 'とどきました。いま、ぬいあわせて', gust: 'himari: もしもし。こちらも、風が', land: 'hut: 橋に、かかりました' },
  { dry: 'himari: では、傘を、ひらいて' },
  { home: 'もしもし。となり町ラジオです。けさ、持ち手が', desk: 'もしもし。となり町ラジオです。けさ、持ち手が' },
  { home: 'いま、つけました。赤いのを', desk: 'いま、つけました。赤いのを', snap: 'himari: 傘を、とめておく' },
  { home: 'himari: ホームに、ほうきが', desk: 'ほうきですね。では、駅に', crack: 'himari: すみません。傘の、まんなか' },
  { home: 'でも、傘のことなら', desk: 'では、お貸しします。いま、3番バス', bus: 'himari: ……正直な方' },
];

/** The place in the script of the line with these opening words (0 is the announcer). */
export const lineOf = (n: number, words: string): number => KASA.told(n).findIndex((l) => l.startsWith(words)) + 1;

const SETTLED = 99;
/** Seconds since a cue: undefined before it, 99 once its line is over. */
export function sinceCue(m: SerialMoment, name: string): number | undefined {
  const words = CUES[m.n - 1][name];
  if (!words) return undefined;
  const at = lineOf(m.n, words);
  return m.said < at ? undefined : m.said === at ? m.since : SETTLED;
}

/** One side of the picture: what it was, what it becomes, and how long ago it changed. */
export interface Side {
  from: Kasa | undefined;
  to: Kasa | undefined;
  /** Seconds since the change; undefined before it. */
  since: number | undefined;
}
export function sidesAt(m: SerialMoment): { desk: Side; home: Side } {
  const { desk, home } = tradeOf(m.n);
  return { desk: { ...desk, since: sinceCue(m, 'desk') }, home: { ...home, since: sinceCue(m, 'home') } };
}
/** What stands there once a movement is over. */
export const nowOf = (s: Side): Kasa | undefined => (s.since === undefined ? s.from : s.to);
