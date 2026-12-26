/** Lays the two halves of a call on one clock (words.ts), so that they fit together wherever and whenever each is heard. */
import { recordedLength, type Actors } from '../cast';
import { CALLS, type Call, type Side } from './words';

export interface Said {
  side: Side;
  at: number;
  len: number;
  text: string;
  voice: Actors;
  /** How many times a finger taps on the receiver, instead of words. */
  taps: number;
}

export const TAP_EVERY = 0.46;
/** A breath between two people; longer after a question that needs thinking about. */
const BREATH = 0.42;
const tapsIn = (text: string) => (/^（.*）$/.test(text) ? (text.match(/コン/g)?.length ?? 0) : 0);
const lengthOf = (voice: Actors, text: string) =>
  tapsIn(text) ? tapsIn(text) * TAP_EVERY + 0.35 : recordedLength(voice, text) ?? Math.max(1.2, 0.5 + [...text].length * 0.16);

export function layCall(call: Call, from = 1.2): { said: Said[]; length: number } {
  let at = from;
  const said: Said[] = [];
  const put = (side: Side, text: string): number => {
    const voice = call.voices[side];
    const len = lengthOf(voice, text);
    said.push({ side, at, len, text, voice, taps: tapsIn(text) });
    return len;
  };
  for (const raw of call.lines.trim().split('\n')) {
    if (raw.startsWith('・')) {
      at += Number(raw.slice(1));
      continue;
    }
    const cut = raw.indexOf(': ');
    const [who, text] = [raw.slice(0, cut), raw.slice(cut + 2)];
    if (text.startsWith('……')) at += 0.45;
    const len = who === '=' ? Math.max(put('a', text), put('b', text)) : who === 'a|b' ? Math.max(...text.split('／').map((t, i) => put(i ? 'b' : 'a', t))) : put(who as Side, text);
    at += len + BREATH;
  }
  return { said, length: at + 0.9 };
}

/** What is being said on this side `t` seconds into the call. */
export const saidAt = (said: readonly Said[], side: Side, t: number): Said | undefined => said.findLast((s) => s.side === side && t >= s.at && t < s.at + s.len + 0.3);

/** Everything that needs a voice. */
export const everyHalfLine = (): string[] => CALLS.flatMap((c) => layCall(c).said.filter((s) => !s.taps).map((s) => `${s.voice}: ${s.text}`));

/** Two phones begin at the same moment of the clock: the next full half minute, with time to fetch the voices. */
export const START_EVERY = 30;
export const nextStart = (sec: number, room = 4): number => Math.ceil((sec + room) / START_EVERY) * START_EVERY;

/** Which halves were heard: a side counts once most of its lines have been on the air. */
export function halvesHeard(said: readonly Said[], heard: ReadonlySet<number>): Record<Side, boolean> {
  const enough = (side: Side) => {
    const mine = said.flatMap((s, i) => (s.side === side ? [i] : []));
    return mine.filter((i) => heard.has(i)).length >= mine.length * 0.6;
  };
  return { a: enough('a'), b: enough('b') };
}
