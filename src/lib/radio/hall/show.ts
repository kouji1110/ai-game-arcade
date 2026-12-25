/** One concert of 「町の音楽会」 as a row of parts, laid out from its first second: the same for everybody who opens the page. */
import { layLines, type Line } from '../schedule';
import { actOf, type Act, type ActId } from './acts';
import { DOORS, FIRST_NIGHT, lastStart, nextStart, type House, type Start } from './times';
import { GOODBYE, NEW_YEAR, OPENING, TALKS } from './words';

export interface Part {
  id: 'opening' | 'goodbye' | ActId;
  /** Seconds from the beginning of the concert. */
  at: number;
  len: number;
  /** What is said, from the beginning of the part. */
  lines: Line[];
  /** The first note, the beginning of the applause: seconds into the part. */
  music: number;
  clap: number;
  act?: Act;
}
export interface Concert extends Start {
  parts: Part[];
  len: number;
}
export const CLAP = 7;
/** The curtain takes so long. */
export const CURTAIN = 2.4;
/** People need so long to go home. */
export const LEAVING = 150;

/** Every piece once in three days, each day another three. 25 December is out: its line stays. */
const DAYS: readonly (readonly ActId[])[] = [
  ['haydn', 'boots', 'piano'], ['hae', 'phone', 'mekuri'], ['bucho', 'kagami', 'kaeru'],
  ['mekuri', 'haydn', 'hae'], ['boots', 'kagami', 'phone'], ['piano', 'kaeru', 'bucho'],
  ['phone', 'mekuri', 'haydn'], ['kagami', 'hae', 'boots'], ['bucho', 'piano', 'kaeru'],
];
const dayNumber = (ymd: string) => Math.round((Date.parse(`${ymd}T00:00:00Z`) - Date.parse(`${FIRST_YMD}T00:00:00Z`)) / 86_400_000);
const FIRST_YMD = new Date((FIRST_NIGHT + 9 * 3600) * 1000).toISOString().slice(0, 10);
export function programmeOf({ ymd, house }: Pick<Start, 'ymd' | 'house'>): readonly ActId[] {
  if (house === 'eve') return ['phone', 'haydn', 'boots', 'hotaru', 'toshi'];
  const n = DAYS.length;
  const today = DAYS[((dayNumber(ymd) % n) + n) % n]!;
  const last: ActId = /-12-2[45]$/.test(ymd) ? 'yoru' : /-12-(29|30|31)$/.test(ymd) ? 'hotaru' : 'uta';
  // The rice cake stands in the middle of the first week of the year.
  return [...(/-01-0[1-7]$/.test(ymd) ? [today[0]!, 'mochi' as const, today[2]!] : today), last];
}
const endOf = (lines: readonly Line[]) => lines[lines.length - 1].at + lines[lines.length - 1].len;

function partOf(id: ActId): Part {
  const act = actOf(id);
  const lines = layLines(TALKS[id], 1.4);
  const music = endOf(lines) + 0.4 + CURTAIN + 0.6;
  return { id, at: 0, lines, music, clap: music + act.len, len: music + act.len + CLAP + CURTAIN, act };
}
const built = new Map<string, Concert>();
export function concertOf(start: Start): Concert {
  const key = `${start.house}${start.ymd}`;
  const there = built.get(key);
  if (there) return there;
  const speech = (id: 'opening' | 'goodbye', words: readonly string[], more: number): Part => {
    const lines = layLines(words, 2.2);
    const len = endOf(lines) + more;
    return { id, at: 0, lines, music: len, clap: len, len };
  };
  const ids = programmeOf(start);
  const parts = [speech('opening', OPENING, 1), ...ids.map(partOf), speech('goodbye', start.house === 'eve' ? [...NEW_YEAR, ...GOODBYE] : GOODBYE, 3)];
  let at = 0;
  for (const p of parts) {
    // The one note of the tortoise falls on 0:00; what is left over before it is a pause behind the curtain.
    if (p.id === 'toshi') at = Math.max(at, Math.ceil(start.at / 86_400 - 0.625) * 86_400 + 54_000 - start.at - p.music - p.act!.cues.find((c) => c.kind === 'ting')!.at);
    p.at = at;
    at += p.len;
  }
  const concert = { ...start, parts, len: at };
  built.set(key, concert);
  return concert;
}

export type Phase = 'ghost' | 'doors' | 'show' | 'leaving';
export interface Moment {
  phase: Phase;
  /** Seconds from the beginning of the concert it is about; negative before it. */
  t: number;
  concert: Concert;
}
export function momentAt(sec: number): Moment {
  const last = lastStart(sec);
  if (last) {
    const concert = concertOf(last);
    const t = sec - last.at;
    if (t < concert.len) return { phase: 'show', t, concert };
    if (t < concert.len + LEAVING) return { phase: 'leaving', t, concert };
  }
  const concert = concertOf(nextStart(sec));
  const t = sec - concert.at;
  return { phase: t >= -DOORS ? 'doors' : 'ghost', t, concert };
}
export const partAt = (c: Concert, t: number): Part | undefined => c.parts.findLast((p) => t >= p.at && t < p.at + p.len);
/** What stands under the picture. */
export function captionAt(p: Part, t: number): { text: string; said: boolean } | undefined {
  const line = p.lines.findLast((l) => t >= l.at && t < l.at + l.len + 0.5);
  if (line) return { text: line.text, said: true };
  const word = p.act?.words.findLast((w) => t >= p.music + w.at);
  return word && t < p.clap ? { text: word.text, said: false } : undefined;
}
export const houseName: Record<House, string> = { noon: '昼の部', night: '夜の部', eve: '年越しの部' };
