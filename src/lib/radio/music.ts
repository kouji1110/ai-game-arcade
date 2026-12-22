/**
 * Writes one tune from a seed: a key, a chord round, a melody built from one small idea that is
 * repeated and answered (A A B A), a bass and a light beat. It lasts exactly as long as it is asked to.
 */
import { mulberry } from './rng';
import type { Tune } from './schedule';
import type { Mood } from './town';

export type Inst = 'bell' | 'pluck' | 'reed' | 'pad' | 'bass' | 'tick' | 'thump' | 'brush';
export interface MusicNote {
  /** Seconds from the start of the tune. */
  at: number;
  len: number;
  /** MIDI number; the drums ignore it. */
  key: number;
  gain: number;
  inst: Inst;
}

interface Style {
  bpm: readonly [number, number];
  beats: 3 | 4;
  lead: readonly Inst[];
  chord: Inst;
  swing: number;
  drums: boolean;
  /** How often the melody plays rather than rests. */
  busy: number;
}
const STYLES: Record<Mood, Style> = {
  night: { bpm: [60, 72], beats: 4, lead: ['bell'], chord: 'pad', swing: 0, drums: false, busy: 0.5 },
  morning: { bpm: [112, 128], beats: 3, lead: ['bell', 'pluck'], chord: 'pluck', swing: 0, drums: false, busy: 0.68 },
  day: { bpm: [100, 116], beats: 4, lead: ['reed', 'pluck'], chord: 'pluck', swing: 0.12, drums: true, busy: 0.72 },
  evening: { bpm: [82, 94], beats: 4, lead: ['reed', 'bell'], chord: 'pad', swing: 0.16, drums: true, busy: 0.6 },
};

/** Chord rounds as steps of the major scale (0 = I, 5 = vi …), a bar each. */
const ROUNDS_A = [[0, 5, 3, 4], [0, 3, 1, 4], [0, 2, 3, 4], [0, 4, 5, 3], [3, 4, 2, 5]];
const ROUNDS_B = [[3, 4, 2, 5], [5, 3, 0, 4], [1, 4, 0, 5], [3, 2, 1, 4]];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

/** MIDI key of a scale step (7 = one octave up). */
export const scaleKey = (root: number, step: number) => root + 12 * Math.floor(step / 7) + MAJOR[((step % 7) + 7) % 7];

type Beat = { at: number; len: number; step: number };

/** Four bars of melody: bar 1 states an idea, bar 2 echoes it, bar 3 repeats it, bar 4 comes to rest. */
function phrase(round: readonly number[], eighths: number, busy: number, rng: () => number, ending: boolean): Beat[] {
  const on: number[] = [];
  for (let e = 0; e < eighths; e++) if (e === 0 || rng() < (e % 2 ? busy * 0.6 : busy)) on.push(e);
  const near = (from: number, chord: number) => {
    // The chord tone closest to where the melody is.
    const tones = [0, 2, 4].flatMap((t) => [chord + t - 7, chord + t, chord + t + 7]);
    return tones.reduce((best, t) => (Math.abs(t - from) < Math.abs(best - from) ? t : best));
  };
  const moves = on.map(() => [-2, -1, -1, 1, 1, 2, 3][Math.floor(rng() * 7)]);
  const out: Beat[] = [];
  let at = 4 + Math.floor(rng() * 4);
  round.forEach((chord, bar) => {
    if (bar === 3) {
      out.push({ at: bar * eighths, len: ending ? eighths : eighths * 0.6, step: near(at, ending ? 0 : chord) });
      return;
    }
    at = near(at, chord);
    on.forEach((e, i) => {
      if (i) {
        at += moves[i];
        // Turn back before it climbs or sinks out of a singable range.
        if (at > 11) at -= 3;
        if (at < 1) at += 3;
        if (e % 4 === 0) at = near(at, chord);
      }
      out.push({ at: bar * eighths + e, len: (on[i + 1] ?? eighths) - e, step: at });
    });
  });
  return out;
}

export function writeTune(tune: Pick<Tune, 'len' | 'mood' | 'seed'>): MusicNote[] {
  const rng = mulberry(tune.seed * 48271 + 11);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
  const style = STYLES[tune.mood];
  const bpm = style.bpm[0] + rng() * (style.bpm[1] - style.bpm[0]);
  const eighths = style.beats * 2;
  const wanted = (60 / bpm) * style.beats;
  // Whole bars that fill the time: the tempo gives way a little, so that it ends where it should.
  const bars = Math.max(4, Math.floor((tune.len - 3) / wanted));
  const bar = (tune.len - 3) / bars;
  const eighth = bar / eighths;
  const root = 57 + Math.floor(rng() * 8);
  const a = pick(ROUNDS_A);
  const b = pick(ROUNDS_B);
  const lead = pick(style.lead);
  const tuneA = phrase(a, eighths, style.busy, rng, false);
  const tuneA2 = [...tuneA.filter((n) => n.at < eighths * 3), { at: eighths * 3, len: eighths, step: 7 }];
  const tuneB = phrase(b, eighths, style.busy * 0.85, rng, false);
  const notes: MusicNote[] = [];
  const time = (inBar: number, atBar: number) => atBar * bar + (inBar + (inBar % 2 === 1 ? style.swing * 2 : 0)) * eighth;

  /** Four-bar parts: an opening without melody, then A A' B A' round and round, then a last bar. */
  const form = ['A', 'A2', 'B', 'A2'] as const;
  for (let n = 0; n < bars; n++) {
    const part = Math.floor(n / 4);
    const name = part === 0 ? 'open' : form[(part - 1) % form.length];
    const round = name === 'B' ? b : a;
    const chord = n === bars - 1 ? 0 : round[n % 4];
    const quiet = part === 0 || n >= bars - 2;
    const keys = [0, 2, 4].map((t) => scaleKey(root, chord + t));

    if (style.chord === 'pad') {
      for (const k of keys) notes.push({ at: n * bar, len: bar * 1.05, key: k, gain: 0.05, inst: 'pad' });
    } else {
      const figure = style.beats === 3 ? [2, 4] : [1, 3, 5, 7];
      for (const e of figure) for (const k of keys) notes.push({ at: time(e, n), len: eighth * 1.4, key: k, gain: 0.05, inst: 'pluck' });
    }
    notes.push({ at: n * bar, len: bar * 0.5, key: scaleKey(root - 24, chord), gain: 0.2, inst: 'bass' });
    if (style.beats === 4) notes.push({ at: n * bar + bar / 2, len: bar * 0.4, key: scaleKey(root - 24, chord + (n % 2 ? 4 : 2)), gain: 0.15, inst: 'bass' });
    if (style.drums && part > 0 && n < bars - 1) {
      for (let e = 0; e < eighths; e++) notes.push({ at: time(e, n), len: 0.05, key: 0, gain: e % 2 ? 0.012 : 0.022, inst: 'tick' });
      notes.push({ at: n * bar, len: 0.2, key: 0, gain: 0.2, inst: 'thump' });
      notes.push({ at: n * bar + bar / 2, len: 0.12, key: 0, gain: 0.05, inst: 'brush' });
    }
    if (!quiet) {
      const melody = name === 'B' ? tuneB : name === 'A2' ? tuneA2 : tuneA;
      const from = (n % 4) * eighths;
      for (const m of melody) {
        if (m.at < from || m.at >= from + eighths) continue;
        notes.push({ at: time(m.at - from, n), len: m.len * eighth * 0.92, key: scaleKey(root + 12, m.step), gain: 0.13, inst: lead });
      }
    }
  }
  // The last chord, rolled from the bottom, left to ring.
  [0, 2, 4, 7].forEach((t, i) => notes.push({ at: bars * bar + i * 0.09, len: 2.6, key: scaleKey(root, t), gain: 0.1, inst: 'bell' }));
  return notes.sort((x, y) => x.at - y.at);
}
