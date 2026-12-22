/**
 * The announcer's voice, as heard through a wall: the vowels and the rise and fall of the words
 * are there, the words themselves are not (the captions carry those). Kana are sung as they are
 * read; a kanji has no reading here, so it gets two sounds that stay the same for that character.
 */
import type { Line } from './schedule';

export type Vowel = 'a' | 'i' | 'u' | 'e' | 'o';
export interface Mora {
  /** Seconds from the start of the line. */
  at: number;
  len: number;
  /** Undefined is a pause; 'n' is ん. */
  vowel: Vowel | 'n' | undefined;
  /** The breath of a consonant before the vowel, 0–1. */
  hiss: number;
  /** Pitch, as a factor of the speaker's own. */
  pitch: number;
}

const ROWS: Record<Vowel, string> = {
  a: 'あかさたなはまやらわがざだばぱぁゃ',
  i: 'いきしちにひみりぎじぢびぴぃ',
  u: 'うくすつぬふむゆるぐずづぶぷぅゅ',
  e: 'えけせてねへめれげぜでべぺぇ',
  o: 'おこそとのほもよろをごぞどぼぽぉょ',
};
const VOWEL_OF = new Map<string, Vowel>(
  (Object.keys(ROWS) as Vowel[]).flatMap((v) => [...ROWS[v]].map((c) => [c, v] as const)),
);
const HISS = new Set('さしすせそたちつてとはひふへほかきくけこぱぴぷぺぽ');
const SMALL = new Set('ゃゅょぁぃぅぇぉ');
const VOWELS: readonly Vowel[] = ['a', 'i', 'u', 'e', 'o'];

type Sound = { vowel: Mora['vowel']; hiss: number; beats: number };

/** The sounds of a text, each with how many beats it takes. */
export function soundsOf(text: string): Sound[] {
  const out: Sound[] = [];
  for (const raw of text) {
    const code = raw.charCodeAt(0);
    const c = code >= 0x30a1 && code <= 0x30f6 ? String.fromCharCode(code - 0x60) : raw;
    const vowel = VOWEL_OF.get(c);
    const before = out[out.length - 1];
    if (SMALL.has(c) && before?.vowel) before.vowel = vowel;
    else if (vowel) out.push({ vowel, hiss: HISS.has(c) ? 1 : 0, beats: 1 });
    else if (c === 'ん') out.push({ vowel: 'n', hiss: 0, beats: 1 });
    else if (c === 'ー') out.push({ vowel: before?.vowel, hiss: 0, beats: 1 });
    else if (c === 'っ') out.push({ vowel: undefined, hiss: 0, beats: 0.8 });
    else if (c === '、') out.push({ vowel: undefined, hiss: 0, beats: 1.8 });
    else if (c === '。' || c === '？' || c === '…') out.push({ vowel: undefined, hiss: 0, beats: 2.4 });
    else if (/[\p{Script=Han}\p{L}\p{N}]/u.test(c)) {
      out.push({ vowel: VOWELS[code % 5], hiss: code % 3 ? 0 : 1, beats: 1 });
      out.push({ vowel: code % 7 ? VOWELS[(code >> 3) % 5] : 'n', hiss: 0, beats: 1 });
    }
  }
  return out;
}

/** The line cut into sounds with their times and pitch: each phrase starts high and settles. */
export function sayLine(line: Pick<Line, 'text' | 'len'>): Mora[] {
  const sounds = soundsOf(line.text);
  const beats = sounds.reduce((n, s) => n + s.beats, 0);
  if (!beats) return [];
  // Never slower than calm speech: a short line simply ends early.
  const beat = Math.min(0.135, line.len / beats);
  const asks = /[？]」?$/.test(line.text) || /か。?」?$/.test(line.text);
  let at = 0;
  let inPhrase = 0;
  return sounds.map((s, i) => {
    if (s.vowel) inPhrase++;
    else inPhrase = 0;
    const fall = 1.12 - Math.min(0.24, inPhrase * 0.018);
    const lift = inPhrase === 1 ? -0.08 : 0;
    const end = asks && i >= sounds.length - 3 ? 0.22 : 0;
    const mora: Mora = { at, len: s.beats * beat, vowel: s.vowel, hiss: s.hiss, pitch: fall + lift + end };
    at += mora.len;
    return mora;
  });
}
