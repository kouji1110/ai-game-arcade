/**
 * 「町の歌」: the one song everybody in the town knows. The tune is written out by hand, one note for
 * every mora of the words, and the words are on the screen in time with the band: nobody sings on the
 * radio, whoever is listening can. The band that plays it is in music.ts.
 */
import { jst } from './clock';

export const SONG_TITLE = '町の歌';
/** Nothing that was on the air before this changes. */
export const SONG_FROM = Date.parse('2026-12-24T17:00:00+09:00') / 1000;
/** It is played in the first slot of these hours, on the channel of talk and on the one of tunes. */
export const SONG_HOURS: readonly number[] = [8, 12, 17, 21];
export const isSongSlot = (start: number): boolean => {
  if (start < SONG_FROM) return false;
  const { hour, minute } = jst(start);
  return minute === 0 && SONG_HOURS.includes(hour);
};

/** Seconds a bar of four beats lasts (112 beats a minute). */
export const BAR = 240 / 112;
/** Bars before the first word, and of one verse with its refrain. */
export const INTRO = 2;
export const VERSE = 16;
/** What rings on after the last chord, in seconds. */
export const RING = 2.6;
/** As many verses as there is time for: two after the talk, all three where there is nothing but tunes. */
export const versesIn = (len: number): number => Math.max(1, Math.min(3, Math.floor((len - RING - (INTRO + 1) * BAR) / (VERSE * BAR))));

/** One phrase of two bars: its notes, and how many eighths each of them lasts. */
export interface Phrase {
  keys: readonly number[];
  beats: readonly number[];
  /** A chord for each of the two bars; two in a bar are joined by a comma. */
  chords: readonly [string, string];
}

const STEPS: Record<string, number> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
/** "E4 G4 C5" as MIDI numbers. */
const keys = (text: string): number[] => text.split(' ').map((n) => STEPS[n[0]!]! + 12 * (Number(n[1]) - 4));

/** Seven and five, as verses in Japanese like to go. */
const TELL = [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 4];
/** Five and five, wider: the name of the town. */
const CALL = [2, 1, 1, 2, 2, 2, 1, 1, 2, 2];
const phrase = (notes: string, beats: readonly number[], first: string, second: string): Phrase => ({ keys: keys(notes), beats, chords: [first, second] });

const HOME = phrase('E4 F4 G4 G4 A4 G4 E4 A4 B4 C5 B4 A4', TELL, 'C', 'Am');
const NAME = phrase('C5 G4 G4 A4 G4 D5 C5 C5 A4 C5', CALL, 'C', 'Dm7');

/** Sixteen bars: four phrases that tell, then the refrain. */
export const TUNE: readonly Phrase[] = [
  HOME,
  phrase('F4 G4 A4 A4 G4 F4 A4 D4 E4 F4 E4 D4', TELL, 'F', 'G7'),
  HOME,
  phrase('F4 F4 G4 A4 A4 G4 A4 B4 B4 A4 B4 G4', TELL, 'F', 'G7'),
  NAME,
  phrase('B4 B4 C5 B4 A4 G4 B4 E4 F4 G4 A4 G4', TELL, 'G7', 'C'),
  NAME,
  phrase('F4 A4 A4 A4 B4 B4 D5 C5 B4 A4 B4 C5', TELL, 'Dm7,G7', 'C'),
];

const REFRAIN = ['となりまち　となりまち', 'はんぶんずつで　ちょうどいい', 'となりまち　となりまち', 'さんぷんはやく　こんにちは'];
/** The words, a line a phrase. The space is where one takes a breath. */
export const VERSES: readonly (readonly string[])[] = [
  ['はしのはんぶん　みどりいろ', 'のこりはんぶん　あおいろで', 'えきのとけいは　さんぷんも', 'ひとよりさきに　いそいでる'],
  ['ひだりながぐつ　またひとつ', 'だれのものだか　わからない', 'カメのぶちょうは　きょうもまた', 'かんがえるふり　ひとやすみ'],
  ['はしをわたって　まんなかで', 'ちょっととまって　みくらべる', 'きしゃにまにあう　さんぷんの', 'つかいみちなら　まだみてい'],
].map((verse) => [...verse, ...REFRAIN]);

/** The captions of a song that begins `at` seconds into its slot and has `len` seconds. */
export const songLines = (at: number, len: number): { at: number; len: number; text: string }[] =>
  VERSES.slice(0, versesIn(len)).flatMap((verse, v) =>
    // lineAt keeps a line 0.55 s longer than `len`: up to where the next one begins.
    verse.map((words, p) => ({ at: at + (INTRO + v * VERSE + p * 2) * BAR, len: 2 * BAR - 0.55, text: `♪ ${words}` })),
  );
