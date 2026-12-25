/**
 * The sounds of 「家電の局」, all made on the device out of tones and breaths of noise: the ones that stand in a script as a
 * line of their own, and the tune after every programme, played by the signals and the works of the house.
 */
import { SONGS, type Round } from '../harmony';
import { chordAt, writeMelody, type Feel, type Sung } from '../melody';
import { mulberry } from '../rng';
import type { Noise } from '../sounds';
import type { TUNE_AS } from './words';

type Bit = Partial<Noise> & Pick<Noise, 'at' | 'len' | 'from' | 'gain'>;
const bit = (x: Bit): Noise => ({ kind: 'tone', to: x.from, rise: 0.004, side: 0, far: 0.15, ...x });
/** A small bell: how a microwave says that it is done. */
const ding = (at: number, gain = 0.2): Noise[] => [[1, 1, 1.4], [2.76, 0.34, 0.7], [5.4, 0.13, 0.35]].map(([k, g, len]) => bit({ at, len, from: 1976 * k, gain: gain * g, far: 0.35 }));
/** One signal of a kitchen machine: a clean tone and a little of what lies above it. */
const beep = (at: number, len: number, hz: number, gain: number, side = 0): Noise[] => [
  bit({ at, len, from: hz, gain, side }), bit({ at, len: len * 0.7, from: hz * 2, gain: gain * 0.22, side }), bit({ at, len: len * 0.4, from: hz * 3, gain: gain * 0.12, side }),
];
const step = (at: number, side: number): Noise[] => [bit({ at, len: 0.12, kind: 'hiss', from: 190, to: 90, gain: 2.6, side, q: 1.4 }), bit({ at: at + 0.02, len: 0.05, kind: 'hiss', from: 1400, gain: 0.5, side })];

/** By the word in the script: what stands on the screen, how long it takes, and what is heard. */
const SOUNDS: Record<string, { caption: string; len: number; bits: Noise[] }> = {
  チン: { caption: '（チン）', len: 1.5, bits: ding(0.1, 0.34) },
  ピピッ: { caption: '（ピピッ、ピピッ、ピピッ）', len: 2.2, bits: [0, 0.6, 1.2].flatMap((t) => [...beep(0.1 + t, 0.14, 2350, 0.4), ...beep(0.27 + t, 0.14, 2350, 0.4)]) },
  ブーン: { caption: '（ブーン……）', len: 3.4, bits: [[100, 0.2], [200, 0.16], [300, 0.09], [400, 0.05], [601, 0.02]].map(([from, gain]) => bit({ at: 0.05, len: 3.2, rise: 0.7, from, gain })) },
  しーん: { caption: '（……）', len: 2.6, bits: [] },
  まわる: { caption: '（グォン、グォン、グォングォングォン）', len: 3.6, bits: Array.from({ length: 13 }, (_, i) => 0.1 + 3.4 * (1 - (1 - i / 13) ** 1.7)).flatMap((at, i) => [bit({ at, len: 0.3, from: 95 + i * 9, to: 70 + i * 8, gain: 0.34, rise: 0.05 }), bit({ at, len: 0.26, kind: 'hiss', from: 500 + i * 60, gain: 0.12, rise: 0.08 })]) },
  おわり: { caption: '（ピロリロ、ピロリロ、ピー）', len: 2.8, bits: [784, 988, 1175, 1568, 784, 988, 1175, 1568].flatMap((hz, i) => beep(0.1 + i * 0.17 + (i > 3 ? 0.14 : 0), 0.3, hz, 0.28)).concat(beep(1.75, 0.9, 1568, 0.3)) },
  あしおと: { caption: '（ペタ、ペタ、ペタ、ペタ）', len: 2.6, bits: [0, 1, 2, 3].flatMap((i) => step(0.1 + i * 0.58, i / 2 - 0.8)) },
  はくしゅ: { caption: '（ピピピピピピピピ）', len: 2.2, bits: Array.from({ length: 34 }, (_, i) => { const r = mulberry(i * 71 + 3); return beep(0.05 + r() * 1.9, 0.09, [1568, 1760, 1976, 2349, 2637][Math.floor(r() * 5)], 0.16, r() * 1.6 - 0.8); }).flat() },
};
export function captionOf(word: string): string {
  const sound = SOUNDS[word];
  if (!sound) throw new Error(`no such sound: ${word}`);
  return sound.caption;
}
const BY_CAPTION = new Map(Object.values(SOUNDS).map((s) => [s.caption, s]));
export const isSound = (text: string): boolean => BY_CAPTION.has(text);
export const soundLength = (text: string): number | undefined => BY_CAPTION.get(text)?.len;
export const soundBits = (text: string): readonly Noise[] => BY_CAPTION.get(text)?.bits ?? [];

// ---- The tune ----

type Form = (typeof TUNE_AS)[number];
interface Works {
  beats: 3 | 4;
  bpm: number;
  swing: number;
  feel: Feel;
  songs: keyof typeof SONGS;
  /** Eighths of a bar on which the washing machine thumps, the rice cooker breathes out and the lid of the pot rattles. */
  wash: readonly number[];
  steam: readonly number[];
  lid: readonly number[];
}
const FORMS: Record<Form, Works> = {
  行進曲: { beats: 4, bpm: 112, swing: 0, feel: 'lively', songs: 'march', wash: [0, 4], steam: [2, 6], lid: [6, 7] },
  ワルツ: { beats: 3, bpm: 138, swing: 0, feel: 'calm', songs: 'folk', wash: [0], steam: [2, 4], lid: [5] },
  ブギ: { beats: 4, bpm: 138, swing: 0.3, feel: 'lazy', songs: 'jazz', wash: [0, 4], steam: [2, 6], lid: [1, 3, 5, 7] },
  サンバ: { beats: 4, bpm: 126, swing: 0, feel: 'lively', songs: 'cafe', wash: [0, 3, 4, 7], steam: [2, 6], lid: [0, 1, 2, 3, 4, 5, 6, 7] },
  子守歌: { beats: 3, bpm: 84, swing: 0, feel: 'calm', songs: 'folk', wash: [], steam: [4], lid: [] },
};
const formOf = (title: string): Form => (Object.keys(FORMS) as Form[]).find((f) => title.endsWith(f)) ?? 'ワルツ';
export const PLAYERS = '炊飯器、電子レンジ、洗濯機、冷蔵庫、ポット';
export const LULLABY_PLAYERS = '体温計、冷蔵庫、炊飯器';

const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);
const near = (pc: number, key: number) => key + ((((pc - key) % 12) + 18) % 12) - 6;

/** The tune of `len` seconds: one machine after the other joins in, and the microwave has the last word. */
export function applianceTune(title: string, len: number, seed: number): Noise[] {
  const form = formOf(title);
  const f = FORMS[form];
  const per = f.beats * 2;
  const usual = (8 * per * 30) / f.bpm;
  const rounds = Math.max(1, Math.round((len - 2.4) / usual));
  // Eight bars take as long as it needs to end when the time is up.
  const eighth = (len - 2.4) / (rounds * 8 * per);
  const rng = mulberry(seed * 7919 + 3);
  const song = SONGS[f.songs][Math.floor(rng() * SONGS[f.songs].length)];
  const quiet = form === '子守歌';
  const out: Noise[] = [];
  const voice = { low: 72, high: 89 };
  const sing = (round: Round, close: readonly number[], again?: readonly Sung[]) => writeMelody({ perBar: per as 6 | 8, feel: f.feel, round, voice, rng, close, ...(again && { again }) });
  const open = sing(song.a, song.a[7][0].tones);
  const home = sing(song.end, [song.home], open);
  const other = sing(song.b, song.b[7][0].tones);
  for (let p = 0; p < rounds; p++) {
    const last = p === rounds - 1;
    const part = last ? { round: song.end, melody: home } : p % 3 === 1 ? { round: song.b, melody: other } : { round: song.a, melody: open };
    const clock = (e: number) => (p * 8 * per + e + (e % 2 === 1 ? f.swing : 0)) * eighth;
    const loud = quiet ? 0.6 : 1;
    for (const m of part.melody) {
      const at = clock(m.at);
      const long = Math.min(1.4, Math.max(0.16, m.len * eighth * 0.95));
      out.push(...beep(at, long, hz(m.key), 0.105 * loud, -0.2));
      // From the second round on the microwave answers a third below.
      if (p && !quiet && m.len > 1) {
        const chord = chordAt(part.round, m.at, per);
        const under = Math.max(...chord.tones.map((t) => near(t, m.key - 5)).filter((k) => k < m.key - 2));
        if (Number.isFinite(under)) out.push(...beep(at, long * 0.8, hz(under), 0.05, 0.35));
      }
    }
    for (let b = 0; b < 8; b++) {
      const chord = chordAt(part.round, b * per, per);
      const low = hz(near(chord.bass, 48));
      // The refrigerator hums the bass, heard on a small speaker by what lies above it.
      for (const [k, g] of [[1, 0.13], [2, 0.07], [3, 0.03]] as const) out.push(bit({ at: clock(b * per), len: per * eighth * 1.05, rise: 0.09, from: low * k, gain: g * loud, side: 0.1 }));
      const join = (from: number) => p >= Math.min(from, rounds - 1);
      f.wash.forEach((e) => join(0) && out.push(bit({ at: clock(b * per + e), len: 0.22, from: 128, to: 58, gain: 0.34 })));
      f.steam.forEach((e) => join(1) && out.push(bit({ at: clock(b * per + e), len: 0.16, kind: 'hiss', from: 5200, to: 3600, gain: 0.13 * loud, rise: 0.03, side: -0.45, q: 0.8 })));
      f.lid.forEach((e, i) => join(2) && out.push(bit({ at: clock(b * per + e), len: 0.05, from: 2900 + (i % 2) * 420, gain: 0.03, side: 0.5 })));
      // The printer fills the gap at the end of eight bars, and does not print anything.
      if (b === 7 && p % 2 === 1 && !quiet && !last) for (let i = 0; i < 9; i++) out.push(bit({ at: clock(b * per + per / 2) + i * 0.075, len: 0.05, kind: 'hiss', from: 1300 + (i % 3) * 500, gain: 0.16, side: 0.7, q: 3 }));
    }
  }
  out.push(...ding(len - 2.1, quiet ? 0.09 : 0.17));
  // Measured beside the bands of the other stations (loudest tenth about -19 dB).
  return out.map((x) => ({ ...x, gain: x.gain * 1.5 })).sort((a, b) => a.at - b.at);
}
