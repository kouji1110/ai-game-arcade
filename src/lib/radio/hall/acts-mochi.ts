/**
 * 「もちは、のばすほど低い」, played in 「町の音楽会」 from 1 to 7 January only. A string pulled equally hard sounds an octave
 * lower when it is twice as long, and so does this one: every note has its length in rice cake, and somebody has to run there.
 * The tune was written for this hall.
 */
import type { MusicNote } from '../music';
import { byTime, chord, keyOf, play, TRIAD, type Act, type Cue } from './acts';

/** The C in the middle is so long on the stage; a hundred of these are a metre. */
const MIDDLE_C = 320;
export const lengthFor = (key: number) => MIDDLE_C * 2 ** ((60 - key) / 12);
/** Where the end that stands still is held. */
export const HELD = 172;
/** So long it takes to run from one note to the next. */
export const RUN = 0.13;

const THEME = 'C4:2 E4:2 G4:2 E4:2 F4:2 A4:2 C5:4 B4:2 G4:2 D4:2 G4:2 E4:3 D4 C4:4 C4:2 E4:2 G4:2 C5:2 A4:2 F4:2 A4:4 G4:2 F4:2 E4:2 D4:2 C4:2 G3:2 C4:4';
const THEME_CHORDS = 'C F G C C F G C';
const JUMPS = 'C4 C5 C4 C5 G3:2 G4:2 G3 G4 G3 G4 D4:4 A3:2 C4:2 F4:2 C4:2 G3:4 C3:4 C4 C5 C4 C5 E4:2 C5:2 F4:2 C4:2 A3:4 G3:2 B3:2 D4:2 F4:2 E4:2 D4:2 C4:2 C3:2';
const JUMP_CHORDS = 'C G F C C F G C';
/** Down to a C that is not on this stage any more. */
const DOWN = 'C4 A3 F3 D3 C3 A2 G2 E2 D2 C2:4.8';
/** What is left is as wide as two arms, so nobody comes below the C above the middle. */
const HALF = ['C5:2 E5:2 G5:2 E5:2 F5:2 A5:2 C6:4 B5:2 G5:2 D5:2 G5:2 E5:3 D5 C5:4', 'E5:2 G5:2 C6:2 G5:2 A5:2 F5:2 A5:4 D5:2 B5:2 G5:2 B5:2 G5:3 F5 E5:4'] as const;
/** One bite after the other, first the one on the left. */
const BITES = ['G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6', 'C7'];

export interface Pull { at: number; len: number; key: number; from: number }
interface Mochi { one: Pull[]; halves: readonly [Pull[], Pull[]] }
const pulled = new WeakMap<Act, Mochi>();
export const mochiOf = (act: Act): Mochi => pulled.get(act)!;
/** How long a piece is at `t`: on its note, or on the way there from the one before. */
export function longAt(pulls: readonly Pull[], t: number): number {
  const p = pulls.findLast((x) => x.at <= t) ?? pulls[0]!;
  const k = Math.min(1, Math.max(0, (t - p.at) / RUN));
  return lengthFor(p.from + (p.key - p.from) * k);
}

export function mochi(): Act {
  const u = 0.24;
  const notes: MusicNote[] = [];
  const cues: Cue[] = [];
  const one: Pull[] = [];
  const halves: [Pull[], Pull[]] = [[], []];
  /** Notes for a piece of mochi: each slides up or down from the one before. */
  const pull = (into: Pull[], text: string, at: number, unit: number, gain: number) => {
    for (const n of play(text, { at, unit, inst: 'mochi', gain, hold: 0.95 })) {
      const from = into.at(-1)?.key ?? n.key;
      into.push({ at: n.at, len: n.len, key: n.key, from });
      notes.push({ ...n, from });
    }
  };
  const band = (chords: string, at: number, full: number) => chords.split(' ').forEach((c, bar) => {
    const [low, high] = TRIAD[c]!;
    for (const h of [0, 4]) {
      const t = at + (bar * 8 + h) * u;
      notes.push(...chord(low, t, u * 2, 'bass', 0.36), ...chord(high, t + 2 * u, u * 1.2, 'guitar', 0.17), { at: t + 2 * u, len: 0.2, key: 0, gain: 0.26, inst: 'brush' });
      if (full) notes.push(...chord(high, t + 3 * u, u * 0.8, 'guitar', 0.1), { at: t, len: 0.2, key: 0, gain: 0.3, inst: 'kick' });
    }
  });
  pull(one, THEME, 0, u, 0.35);
  band(THEME_CHORDS, 0, 0);
  const jumps = 64 * u;
  pull(one, JUMPS, jumps, u, 0.37);
  band(JUMP_CHORDS, jumps, 1);
  notes.push(...play('E5:8 D5:8 C5:8 E5:8 G5:8 A5:8 B4:8 C5:8', { at: jumps, unit: u, inst: 'clarinet', gain: 0.13 }));
  const deep = one.find((p) => p.key === keyOf('C3'))!.at;

  const low = 128 * u + 2.6;
  pull(one, DOWN, low, 0.5, 0.4);
  const last = one.at(-1)!.at;
  const snap = last + 2.4;
  cues.push({ at: snap, kind: 'snap' });
  notes.push({ at: snap, len: 0.2, key: 0, gain: 0.5, inst: 'rim' });
  const back = snap + 2.2;
  cues.push({ at: back, kind: 'join' });
  const duet = back + 3.4;
  HALF.forEach((text, i) => pull(halves[i]!, text, duet, u, 0.24));
  band('C F G C', duet, 1);
  const eats = duet + 32 * u + 1.4;
  BITES.forEach((b, i) => {
    const at = eats + i * 0.62;
    pull(halves[i % 2]!, b, at, 0.34, 0.24);
    cues.push({ at, kind: 'bite', n: i % 2 });
  });
  const gone = eats + BITES.length * 0.62;
  cues.push({ at: gone, kind: 'gone' });
  // Nobody plays while they chew. Then the others see to the end by themselves.
  const end = gone + 4.4;
  notes.push(...play('G4:2 F4:2 E4:2 D4:2 C4:4', { at: end, unit: u, inst: 'clarinet', gain: 0.36 }));
  band('G', end, 1);
  const home = end + 8 * u;
  notes.push(...chord('C2+C3', home, 1.5, 'bass', 0.42), ...chord('C4+E4+G4+C5', home, 1.5, 'guitar', 0.24), { at: home, len: 0.3, key: 0, gain: 0.4, inst: 'kick' });

  const act: Act = {
    id: 'mochi', title: 'もちは、のばすほど低い', by: 'もちと、のばす人', len: home + 2.8, notes: byTime(notes), cues,
    words: [
      { at: 0.4, text: '♪ のばすと低く、ちぢめると高く' }, { at: jumps / 2, text: '♪ まん中のドは3メートル20センチ' }, { at: jumps - 0.6, text: '♪ ここから走ります' },
      { at: deep, text: '♪ 低いドは6メートル40センチ' }, { at: deep + 3.4, text: '♪ 走らないと間に合いません' }, { at: low - 2, text: '楽譜には、もう1つ下のドがあります。' }, { at: low, text: '♪ どんどん低く' }, { at: low + 3, text: '舞台が足りません。裏へまわります。' },
      { at: last + 0.1, text: '♪ 12メートル80センチ' }, { at: snap, text: 'ぷつん。' }, { at: back + 0.6, text: '2つになったので、ふたりで弾きます。' }, { at: duet, text: '♪ 短いので高い音' },
      { at: eats - 1.2, text: 'もう、がまんできません。' }, { at: eats, text: '♪ 食べると、もっと高く' }, { at: gone + 0.3, text: 'よくかんでいます。' }, { at: end, text: '♪ あとは残った人で' }, { at: home + 0.9, text: 'おかわりは、つぎの開演です。' },
    ],
  };
  pulled.set(act, { one, halves });
  return act;
}
