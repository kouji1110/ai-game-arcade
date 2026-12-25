/**
 * 「坂をおりて、橋まで」, the piece of the band that rushes (太鼓が走る楽団, planned for the Saturdays from 16 January to
 * 27 February 2027; not in the programme yet). The drummer gets faster downhill and never learns not to: his notes are the
 * same, one by one, from the first Saturday to the last. What changes is the piece round him, until it is right for everybody.
 * Every habit of a player is a movement in time that can be seen as well as heard.
 */
import type { Inst, MusicNote } from '../music';
import { byTime, chord, keyOf, play } from './acts';

export type Member = 'taiko' | 'souko' | 'fue' | 'tokei' | 'hoso' | 'yao' | 'yakan';
/** In the order in which they join, one a week. */
export const MEMBERS: readonly { id: Member; who: string; plays: string }[] = [
  { id: 'taiko', who: '新聞配達', plays: '太鼓' }, { id: 'souko', who: '倉庫番', plays: '低音' }, { id: 'fue', who: '水泳の先生', plays: '笛' },
  { id: 'tokei', who: '時計屋', plays: 'ギター' }, { id: 'hoso', who: '駅の放送係', plays: 'クラリネット' }, { id: 'yao', who: '八百屋', plays: '弦' },
  { id: 'yakan', who: 'いつもの客', plays: 'やかんのふた' },
];
export const BARS = 24;
const BEATS = BARS * 4;
const SLOW = 100;
const FAST = 132;
/** Seconds at which the drummer reaches a beat: level road, eight bars downhill, the bridge at the speed he has by then. */
export function drumTime(beat: number): number {
  const level = (32 * 60) / SLOW;
  if (beat <= 32) return (beat * 60) / SLOW;
  const hill = (b: number) => 60 * Math.log((SLOW + (b - 32)) / SLOW);
  return beat <= 64 ? level + hill(beat) : level + hill(64) + ((beat - 64) * 60) / FAST;
}
/** The watchmaker keeps the speed of the beginning. */
export const clockTime = (beat: number): number => (beat * 60) / SLOW;
/** Where the drummer stumbles. Later the flute breathes there, and at `CLAP_BEAT` the man in the hall claps too early. */
export const BREATHS = [15, 47, 79] as const;
export const CLAP_BEAT = 63;
const HOLES: readonly number[] = [...BREATHS, CLAP_BEAT];

export interface BandNote extends MusicNote { by: Member; beat: number }

function drums(): BandNote[] {
  const out: BandNote[] = [];
  const hit = (beat: number, inst: Inst, gain: number) => out.push({ at: drumTime(beat), len: 0.25, key: 0, gain, inst, by: 'taiko', beat });
  for (let b = 0; b < BEATS; b++) {
    if (HOLES.includes(b)) continue;
    const bar = Math.floor(b / 4);
    hit(b, b % 2 ? 'brush' : 'kick', b % 2 ? 0.42 : b % 4 ? 0.5 : 0.66);
    if (b < BEATS - 2 && !HOLES.includes(b + 1)) hit(b + 0.5, 'hat', bar >= 16 ? 0.2 : 0.14);
    if (bar === 7 && b % 4 > 1) hit(b + 0.5, 'rim', 0.3);
    if (bar >= 12 && bar < 16 && b % 4 === 2) hit(b + 0.5, 'kick', 0.4);
  }
  return out;
}
/** Everybody who follows the drummer: beats become his seconds. */
const follow = (by: Member, notes: readonly MusicNote[]): BandNote[] =>
  notes.map((n) => ({ ...n, by, beat: n.at, at: drumTime(n.at), len: drumTime(n.at + n.len) - drumTime(n.at) }));

const CHORDS = ['G2 G3+B3+D4', 'E2 G3+B3+E4', 'C3 G3+C4+E4', 'D3 F#3+A3+D4', 'G2 G3+B3+D4', 'E2 G3+B3+E4', 'A2 G3+C4+E4', 'D3 F#3+A3+D4',
  'G2 G3+B3+D4', 'D3 F#3+A3+D4', 'E2 G3+B3+E4', 'Eb3 G3+Bb3+Eb4', 'C3 G3+C4+E4', 'A2 G3+C4+E4', 'Eb3 G3+Bb3+Eb4', 'D3 F#3+A3+D4',
  'G2 G3+B3+D4', 'C3 G3+C4+E4', 'E2 G3+B3+E4', 'Eb3 G3+Bb3+Eb4', 'B2 G3+B3+D4', 'C3 G3+C4+E4', 'D3 F#3+A3+D4', 'G2 G3+B3+D4'];
/** Lets everybody go first: he plays on the second beat and the fourth. */
const bass = () => follow('souko', CHORDS.flatMap((c, bar) => {
  const low = c.split(' ')[0]!;
  const fifth = keyOf(low) + (keyOf(low) >= 48 ? -5 : 7);
  return [1, 3].filter((b) => !HOLES.includes(bar * 4 + b)).map((b): MusicNote => ({ at: bar * 4 + b, len: 0.9, key: b === 1 ? keyOf(low) : fifth, gain: 0.55, inst: 'bass' }));
}));
const TUNE = `B4 D5 G5:1.5 F#5:.5 E5:2 D5 B4 C5 E5 G5 E5 D5:2 A4 - B5:1.5 A5:.5 G5 D5 E5 G5 B5 G5 A5:1.5 G5:.5 E5 C5 D5:3 D5:.5 E5:.5
G5:.5 A5:.5 B5 G5:.5 A5:.5 B5 A5:.5 F#5:.5 D5 F#5 A5 G5:.5 E5:.5 B4 E5 G5 G5:2 Eb5 - C6:1.5 B5:.5 G5 E5 A5:.5 G5:.5 E5 C5 E5 G5 Bb5 G5 Eb5 F#5 A5 D6 -
B5:2 D6:2 C6 G5 E5:2 G5 B5 E5:2 G5:3 - D6:1.5 B5:.5 G5 D5 E5 G5 C6 A5 B5 A5 F#5 A5 G5:3.6`;
const flute = () => follow('fue', play(TUNE, { unit: 1, inst: 'flute', gain: 0.4 }));
/** His B is always half a tone too low. In bars 12, 15 and 20 the chord under it has been changed so that it is right. */
const SECOND = 'D4:2 G4:2 G4:4 E4:2 G4:2 F#4:3 - G4:2 D4:2 E4:2 G4:2 C5:2 A4:2 F#4:4 D4 G4 D4 G4 F#4:2 A4:2 G4:2 E4:2 B4:3 - E4:2 G4:2 C5 A4 G4 E4 B4:4 A4:3 - G4:2 D5:2 G4:2 C5:2 E4:2 G4:2 B4:3 - D5:2 G4:2 C5:2 E4:2 F#4:2 A4:2 D4:3.6';
const clarinet = () => follow('hoso', play(SECOND, { unit: 1, inst: 'clarinet', gain: 0.3 }).map((n) => (n.key % 12 === 11 ? { ...n, key: n.key - 1 } : n)));
/** One note more than is written; it is what tells the watchmaker that he is alone now. */
const strings = () => follow('yao', [
  ...CHORDS.flatMap((c, bar) => (bar < 4 ? [] : chord(c.split(' ')[1]!, bar * 4, HOLES.includes(bar * 4 + 3) ? 2.6 : 3.7, 'strings', bar >= 16 ? 0.15 : 0.1))),
  ...chord('D5', BEATS, 1.4, 'strings', 0.26),
]);
/** D and G belong to every chord of the piece, so his even steps are right wherever they fall. When nobody is left, they end it. */
const ALONE = ['D4', 'G4', 'D4', 'G4', 'B4', 'A4', 'G4', 'D4', 'E4', 'F#4', 'G4'];
function guitar(): BandNote[] {
  return Array.from({ length: BEATS }, (_, b) => b).flatMap((b): BandNote[] => {
    const left = b - (BEATS - 12);
    const name = left >= 1 ? ALONE[left - 1]! : b % 2 ? 'G4' : 'D4';
    const last = b === BEATS - 1;
    return [{ at: clockTime(b), len: last ? 3 : 0.6, key: keyOf(name), gain: left >= 1 ? 0.5 : 0.34, inst: 'guitar', by: 'tokei', beat: b }];
  });
}
const lid = (): BandNote[] => (['rim', 'box'] as const).map((inst) => ({ at: drumTime(CLAP_BEAT), len: 1.2, key: 98, gain: inst === 'rim' ? 0.5 : 0.42, inst, by: 'yakan', beat: CLAP_BEAT }));

const PARTS: Record<Member, () => BandNote[]> = { taiko: drums, souko: bass, fue: flute, tokei: guitar, hoso: clarinet, yao: strings, yakan: lid };
/**
 * One Saturday. Only the first (the drummer alone) and the last (everybody, the finished piece) are written: weeks 2 to 6 are
 * made from the last by taking people away and giving the piece back the bars they had not changed yet.
 */
export type Week = 1 | 7;
export interface Saturday { notes: BandNote[]; len: number; /** Somebody in the hall claps, much too early. */ clap?: number }
export function saturday(week: Week): Saturday {
  const who = week === 1 ? MEMBERS.slice(0, 1) : MEMBERS;
  const notes = byTime(who.flatMap((m) => PARTS[m.id]())) as BandNote[];
  return { notes, len: Math.max(...notes.map((n) => n.at + n.len)) + 0.4, ...(week === 1 && { clap: drumTime(CLAP_BEAT) }) };
}
/** What stands under the picture for whoever hears nothing. */
export function wordsAt(week: Week, t: number): string {
  if (t < drumTime(32)) return '♪ 平らな道';
  if (week === 1 && t >= drumTime(CLAP_BEAT) - 0.1 && t < drumTime(68)) return '（だれかが拍手しました）';
  if (t < drumTime(64)) return '♪ 坂です。速くなっています';
  if (t < drumTime(BEATS)) return '♪ 橋';
  return week === 7 ? '♪ 時計屋だけ、まだです' : '';
}
/** The road: 0 up on the level, 1 down on the bridge. */
export const roadAt = (beat: number): number => { const x = Math.min(1, Math.max(0, (beat - 32) / 32)); return x * x * (3 - 2 * x); };
