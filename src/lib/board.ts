/**
 * 「本日、止まった回数」: the white board beside a lift, written in Japan's real time in February 2027 (words: src/lib/board-days.ts).
 * The lift itself runs as well: `liftAt` says where it is at any moment, and it stands still at the minutes the board speaks of,
 * so whoever looks at two o'clock on the 28th sees it before anybody has written a word.
 */
import { BOARD_START, BOARD_TEXT } from './board-days';
import { dayStart } from './techo';

export type Pen = 'black' | 'red' | 'blue' | 'green' | 'purple' | 'brown' | 'pencil';
const PENS: Record<string, Pen> = { 黒: 'black', 赤: 'red', 青: 'blue', 緑: 'green', 紫: 'purple', 茶: 'brown', 鉛: 'pencil' };
export const PEN_NAMES: Record<Pen, string> = { black: '黒いペン', red: '赤いペン', blue: '青いペン', green: '緑のペン', purple: '紫のペン', brown: '茶色のペン', pencil: '鉛筆のメモ' };
export interface BoardLine { at: number; time: string; pen: Pen; words: string }
export interface BoardDay { key: string; month: number; day: number; week: string; lines: BoardLine[] }

export function parseBoard(text: string = BOARD_TEXT): BoardDay[] {
  return text.trim().split(/\n\s*\n/).map((block) => {
    const [head = '', ...rest] = block.split('\n').map((l) => l.trim());
    const h = /^(\d+)\/(\d+) ([月火水木金土日])$/.exec(head);
    if (!h) throw new Error(`what day is this: ${head}`);
    const key = `${BOARD_START.slice(0, 4)}-${h[1]!.padStart(2, '0')}-${h[2]!.padStart(2, '0')}`;
    const lines = rest.map((row): BoardLine => {
      const m = /^([黒赤青緑紫茶鉛]) (\d+):(\d\d) (.+)$/.exec(row);
      if (!m) throw new Error(`what is this line: ${row}`);
      return { at: dayStart(key) + (Number(m[2]) * 60 + Number(m[3])) * 60_000, time: `${m[2]}:${m[3]}`, pen: PENS[m[1]!]!, words: m[4]! };
    });
    return { key, month: Number(h[1]), day: Number(h[2]), week: h[3]!, lines };
  });
}

/** 「本日 1。」 of the black pen: what stands before the number, the number, and what comes after it. */
export function countOf(words: string): { before: string; label: string; n: number; after: string } | undefined {
  const m = /^(.*?)(本日(?:、止まった回数)?) (\d+)。(.*)$/.exec(words);
  return m ? { before: m[1]!, label: m[2]!, n: Number(m[3]), after: m[4]! } : undefined;
}

const jst = (when: string): number => Date.parse(`2027-${when}+09:00`);
/** Every time it stands still, and where; to the second, as 土屋 has measured it. */
export const STOPS: readonly { from: number; to: number; at: number }[] = [
  { from: jst('02-03T18:24:30'), to: jst('02-03T18:28:10'), at: 5.5 },
  { from: jst('02-09T17:35:10'), to: jst('02-09T17:40:30'), at: 3 },
  { from: jst('02-26T15:17:00'), to: jst('02-26T15:26:50'), at: 2.5 },
  { from: jst('02-28T13:51:20'), to: jst('02-28T16:10:25'), at: 4.5 },
];
/** From the inspection of 1 March on there is no light at all. */
export const DEAD_FROM = jst('03-01T09:30:00');
const SLOT = 45_000;
const PER_FLOOR = 2_500;
/** The night of the 17th: eleven rides between the eighth floor and the first. */
const NIGHT = jst('02-17T23:15:00');
export const NIGHT_RIDES = 11;

/** A number from 0 to 1 that is the same for everybody. */
const roll = (n: number): number => {
  let h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4_294_967_296;
};
/** The floor at which the lift ends up in a stretch of 45 seconds; most of them begin or end at the first. */
function target(slot: number): number {
  const ride = Math.floor((slot * SLOT - NIGHT) / SLOT);
  if (ride >= 0 && ride < NIGHT_RIDES) return ride % 2 ? 8 : 1;
  // Somebody calls it or not: seldom at night, often in the morning and the evening. Otherwise it stays where it was left.
  for (let s = slot; s > slot - 400; s--) {
    const hour = new Date(s * SLOT + 9 * 3_600_000).getUTCHours();
    const busy = hour < 5 ? 0.02 : hour < 7 ? 0.2 : hour < 10 || (hour >= 16 && hour < 21) ? 0.7 : hour < 23 ? 0.4 : 0.1;
    if (roll(s * 2) < busy) return roll(s * 2 + 1) < 0.45 ? 1 : 2 + Math.floor(roll(s * 2 + 7) * 7);
  }
  return 1;
}

export interface Lift { at: number; state: 'still' | 'up' | 'down' | 'stuck' | 'dead' }
export function liftAt(now: number): Lift {
  if (now >= DEAD_FROM) return { at: 1, state: 'dead' };
  const stop = STOPS.find((s) => now >= s.from && now < s.to);
  if (stop) return { at: stop.at, state: 'stuck' };
  const slot = Math.floor(now / SLOT);
  const [a, b] = [target(slot - 1), target(slot)];
  const gone = (now - slot * SLOT) / PER_FLOOR;
  if (gone >= Math.abs(b - a)) return { at: b, state: 'still' };
  return { at: a + Math.sign(b - a) * Math.floor(gone), state: b > a ? 'up' : 'down' };
}
/** In words, for the strip over the door. */
export function liftWords({ at, state }: Lift): string {
  if (state === 'dead') return '動いていません';
  if (state === 'stuck') return at % 1 ? `${Math.floor(at)}階と${Math.ceil(at)}階の間` : `${at}階`;
  return state === 'still' ? `${at}階` : `${at}階 ${state === 'up' ? '↑' : '↓'}`;
}

/** The last day that this browser has seen, as `aga-board` keeps it. */
export const parseRead = (raw: string | null): string => (raw && /^\d{4}-\d\d-\d\d$/.test(raw) ? raw : '');

/** Letters of one pen, for scripts/board-fonts.mjs. */
export function boardLetters(pen: Pen): string {
  const all = parseBoard().flatMap((d) => d.lines).filter((l) => l.pen === pen).map((l) => l.words).join('');
  return [...new Set(`${all}0123456789:`)].filter((c) => c.trim()).toSorted().join('');
}
