/**
 * The pieces of 「町の音楽会」, note by note. In each of them something can be seen as well as heard, and it all follows from
 * the notes: the picture (draw.ts) only looks up who is playing what. Old tunes are free for everybody to use (Haydn, the
 * Ode to Joy, Twinkle Twinkle, Silent Night, Auld Lang Syne); the others were written for this hall.
 */
import { mulberry } from '../rng';
import type { Inst, MusicNote, Player } from '../music';
import { BAR, TUNE, VERSES } from '../song';
import { mochi } from './acts-mochi';
import { hae, kagami, mekuri } from './acts-more';

export type ActId = 'mochi' | 'kagami' | 'hae' | 'mekuri' | 'haydn' | 'bucho' | 'piano' | 'boots' | 'phone' | 'kaeru' | 'uta' | 'yoru' | 'hotaru' | 'toshi';
/** What is seen at a moment: draw.ts knows each name. */
export interface Cue {
  at: number;
  kind: 'bang' | 'duck' | 'ting' | 'leave' | 'ring' | 'refill' | 'spill' | 'chair' | 'join' | 'stop' | 'page' | 'turn' | 'drop' | 'land' | 'fly' | 'gone' | 'snap' | 'bite';
  who?: Player;
  /** Which page of the music lies open: 0 is no music at all, -1 nothing. */
  n?: number;
}
export interface Act {
  id: ActId;
  title: string;
  by: string;
  /** Seconds from the first note until the applause. */
  len: number;
  notes: MusicNote[];
  /** What stands under the picture while it is played: nobody says it. */
  words: { at: number; text: string }[];
  cues: Cue[];
}

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function keyOf(name: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`no such note: ${name}`);
  return 12 * (Number(m[3]) + 1) + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
interface How {
  at?: number;
  /** Seconds of one unit. */
  unit: number;
  inst: Inst;
  gain: number;
  up?: number;
  hold?: number;
}
/** "E4 G4:2 C4+E4 -": notes one after another, in units; + sounds together, - is silence. */
export function play(text: string, { at = 0, unit, inst, gain, up = 0, hold = 0.92 }: How): MusicNote[] {
  let t = at;
  return text.trim().split(/\s+/).flatMap((word) => {
    const [names, n = '1'] = word.split(':');
    const len = Number(n) * unit;
    const from = t;
    t += len;
    return names === '-' ? [] : names.split('+').map((k) => ({ at: from, len: len * hold, key: keyOf(k) + up, gain, inst }));
  });
}
const lengthOf = (text: string, unit: number) => text.trim().split(/\s+/).reduce((n, w) => n + Number(w.split(':')[1] ?? 1), 0) * unit;
export const chord = (keys: string, at: number, len: number, inst: Inst, gain: number): MusicNote[] => play(`${keys}:1`, { at, unit: len, inst, gain, hold: 1 });
export const byTime = (notes: MusicNote[]) => notes.sort((a, b) => a.at - b.at);
/** Everybody at once, as loud as they can. */
export const bang = (at: number, minor = false): MusicNote[] => {
  const third = minor ? 'Eb' : 'B';
  const root = minor ? 'C' : 'G';
  const fifth = minor ? 'G' : 'D';
  const all: MusicNote[] = [
    ...chord(`${root}2`, at, 0.7, 'bass', 0.95), ...chord(`${root}3+${third}3+${fifth}4+${root}4+${third}4`, at, 0.6, 'piano', 0.62),
    ...chord(`${root}3+${fifth}3+${third}4`, at, 0.5, 'guitar', 0.6), ...chord(`${root}5`, at, 0.5, 'flute', 0.7), ...chord(`${third}4`, at, 0.5, 'clarinet', 0.8),
    ...chord(`${fifth}4+${root}5`, at, 0.7, 'strings', 0.5), { at, len: 0.3, key: 0, gain: 1.1, inst: 'kick' }, { at, len: 0.4, key: 0, gain: 0.7, inst: 'swish' },
  ];
  return all.map((n) => ({ ...n, gain: n.gain * 0.62 }));

};

/* ---- びっくり交響曲 ---- */
const THEME = 'C5 C5 E5 E5 G5 G5 E5:2 F5 F5 D5 D5 B4 B4 G4:2 C5 C5 E5 E5 G5 G5 E5:2 C6 C6 F#5 F#5 G5:2 -:2';
const MINOR = THEME.replaceAll('E5', 'Eb5');
const HAYDN_CHORDS = ['C3 E3+G3', 'C3 E3+G3', 'G2 F3+B3', 'G2 D3+B3', 'C3 E3+G3', 'C3 E3+G3', 'D3 F#3+C4', 'G2 D3+B3'];
function haydn(): Act {
  const u = 0.42;
  const round = 32 * u;
  const under = (at: number, gain: number, inst: Inst, minor = false) =>
    HAYDN_CHORDS.flatMap((c, bar) => {
      const [low, high] = (minor ? c.replace('E3', 'Eb3') : c).split(' ');
      const t = at + bar * 4 * u;
      return [...chord(low, t, u * 1.6, 'bass', gain * 1.3), ...(bar < 7 || at === 0 ? chord(high, t + 2 * u, u * 1.4, inst, gain * 0.55) : [])];
    });
  const bangs = [round * 2 - 2 * u, round * 3 + 11 * u];
  const start = [0, 1, 2, 3, 4].map((k) => k * round + (k > 3 ? 2 * u : 0));
  // The runs of the third time: the note, the one above, the note, the one below.
  const scale = [0, 2, 4, 5, 7, 9, 11];
  const beside = (key: number, by: number) => {
    const i = scale.indexOf(key % 12);
    if (i < 0) return key + by;
    const j = i + by;
    return key - scale[i] + scale[(j + 7) % 7] + (j < 0 ? -12 : j > 6 ? 12 : 0);
  };
  const runs = play(THEME, { at: start[2], unit: u, inst: 'flute', gain: 0.42 }).flatMap((n) =>
    n.len > u ? [n] : [0, 1].map((h) => ({ ...n, at: n.at + (h * u) / 2, len: u * 0.44, key: h ? beside(n.key, Math.round((n.at - start[2]) / u) % 2 ? -1 : 1) : n.key })),
  );
  const notes = [
    ...play(THEME, { at: start[0], unit: u, inst: 'piano', gain: 0.3, hold: 0.7 }), ...under(start[0], 0.24, 'guitar'),
    // So softly that one can fall asleep.
    ...play(THEME.replace('G5:2 -:2', '-:4'), { at: start[1], unit: u, inst: 'guitar', gain: 0.2, hold: 0.6 }), ...under(start[1], 0.12, 'guitar').filter((n) => n.at < bangs[0] - u),
    ...bang(bangs[0]),
    ...runs, ...under(start[2], 0.26, 'guitar'), ...play('E4:4 E4:4 D4:4 D4:4 E4:4 E4:4 F#4:4 G4:2 -:2', { at: start[2], unit: u, inst: 'clarinet', gain: 0.24 }),
    ...play(MINOR, { at: start[3], unit: u, inst: 'clarinet', gain: 0.32, up: -12 }).filter((n) => Math.abs(n.at - bangs[1]) > u * 0.9), ...under(start[3], 0.2, 'piano', true).filter((n) => Math.abs(n.at - bangs[1]) > u * 0.9),
    ...bang(bangs[1], true),
    ...play(THEME.replace('C6 C6 F#5 F#5 G5:2 -:2', 'D5 D5 B4 B4 C5:4'), { at: start[4], unit: u, inst: 'flute', gain: 0.3 }), ...play(THEME.replace('C6 C6 F#5 F#5 G5:2 -:2', 'D5 D5 B4 B4 C5:4'), { at: start[4], unit: u, inst: 'piano', gain: 0.22, up: -12 }),
    ...HAYDN_CHORDS.slice(0, 6).concat('G2 F3+B3', 'C3 E3+G3').flatMap((c, bar) => {
      const [low, high] = c.split(' ');
      const t = start[4] + bar * 4 * u;
      return [...chord(low, t, u * 2, 'bass', 0.28), ...chord(high, t, u * 3.6, 'strings', 0.12), ...chord(high, t + 2 * u, u, 'guitar', 0.14)];
    }),
    ...chord('C3', start[4] + round + u, 2, 'bass', 0.2), ...chord('C4+E4+G4+C5', start[4] + round + u, 2, 'piano', 0.1),
  ];
  return {
    id: 'haydn', title: 'びっくり交響曲', by: 'ハイドン', len: start[4] + round + u + 2.6, notes: byTime(notes),
    words: [
      { at: 0.4, text: '♪ びっくり交響曲' }, { at: start[1], text: '♪ とても小さな音で' }, { at: bangs[0], text: '♪ ジャン！！' }, { at: start[2] + 1, text: '♪' }, { at: start[2] + 25 * u, text: 'また来ますか。' },
      { at: start[3], text: '来ませんでした。' }, { at: bangs[1], text: '♪ ジャン！！' }, { at: bangs[1] + 3, text: '♪' }, { at: start[4] + 24 * u, text: 'こんどこそ。' }, { at: start[4] + round + u, text: '……おしまいです。' },
    ],
    cues: [
      { at: bangs[0], kind: 'bang' }, { at: start[2] + 27 * u, kind: 'duck' }, { at: bangs[1], kind: 'bang' }, { at: start[4] + round - 2 * u, kind: 'duck' },
    ],
  };
}

/* ---- トライアングルのための協奏曲: the Ode to Joy without its last note ---- */
const JOY_A = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4';
const JOY = [`${JOY_A} E4:1.5 D4:.5 D4:2`, `${JOY_A} D4:1.5 C4:.5 C4:2`, 'D4 D4 E4 C4 D4 E4:.5 F4:.5 E4 C4 D4 E4:.5 F4:.5 E4 D4 C4 D4 G3:2', `${JOY_A} D4:1.5 C4:.5 C4:2`];
const JOY_CHORDS = ['C G C G C G C G', 'C G C G C G G C', 'G C G C G C D G', 'C G C G C G G C'];
export const TRIAD: Record<string, readonly [string, string]> = {
  C: ['C3', 'E3+G3+C4'], G: ['G2', 'D3+G3+B3'], D: ['D3', 'F#3+A3+D4'], F: ['F2', 'F3+A3+C4'], Am: ['A2', 'E3+A3+C4'], Em: ['E3', 'E3+G3+B3'], Dm: ['D3', 'D3+F3+A3'], E: ['E3', 'E3+G#3+B3'],
};
/** What the band says while the tortoise still waits, and how long he lets it wait. */
export const WAITS = 7.5;
function concerto(id: 'bucho' | 'toshi'): Act {
  const u = 0.46;
  const line = 16 * u;
  const lead: readonly (readonly [Inst, number, number][])[] = [
    [['clarinet', 0, 0.3]], [['clarinet', 0, 0.3], ['guitar', 0, 0.2]], [['flute', 12, 0.34]], [['flute', 12, 0.32], ['clarinet', 0, 0.26]],
    [['piano', 12, 0.34], ['strings', 12, 0.16]], [['piano', 12, 0.36], ['flute', 12, 0.3]], [['flute', 12, 0.36], ['clarinet', 0, 0.34], ['piano', 12, 0.3]], [['flute', 12, 0.4], ['clarinet', 0, 0.38], ['piano', 12, 0.36], ['strings', 12, 0.2]],
  ];
  const notes: MusicNote[] = [];
  const total = 8;
  for (let k = 0; k < total; k++) {
    const at = k * line;
    const last = k === total - 1;
    const text = last ? JOY[3].replace('D4:1.5 C4:.5 C4:2', 'D4:1.5 C4:.5 -:2') : JOY[k % 4];
    for (const [inst, up, gain] of lead[k]) notes.push(...play(text, { at, unit: u, inst, gain, up, hold: 0.88 }));
    JOY_CHORDS[k % 4].split(' ').forEach((name, h) => {
      const t = at + h * 2 * u;
      const [low, high] = TRIAD[name];
      // Before the last note everybody stops on the chord that wants to go home.
      if (last && h === 7) return;
      notes.push(...chord(low, t, u * 1.7, 'bass', 0.36), ...chord(high, t + u, u * 0.7, 'guitar', 0.16));
      if (k > 1) notes.push({ at: t, len: 0.2, key: 0, gain: 0.3, inst: 'kick' }, { at: t + u, len: 0.2, key: 0, gain: 0.26, inst: 'brush' });
      if (k > 3) notes.push(...chord(high, t, u * 1.8, 'strings', 0.09));
    });
  }
  const stop = total * line - 2 * u;
  const ting = stop + WAITS;
  notes.push({ at: ting, len: 3, key: 96, gain: 0.5, inst: 'box' }, { at: ting, len: 3, key: 108, gain: 0.3, inst: 'box' }, { at: ting + 0.01, len: 3.4, key: 91, gain: 0.16, inst: 'vibes' });
  const home = ting + 2.4;
  notes.push(...chord('C2+C3', home, 1.6, 'bass', 0.44), ...chord('C3+E3+G3+C4+E4', home, 1.6, 'piano', 0.3), ...chord('E3+G3+C4', home, 1.4, 'guitar', 0.28), ...chord('G5', home, 1.4, 'flute', 0.34), ...chord('E4', home, 1.4, 'clarinet', 0.34), ...chord('C4+G4', home, 1.6, 'strings', 0.22), { at: home, len: 0.3, key: 0, gain: 0.5, inst: 'kick' });
  const bars = (left: number) => stop - left * 4 * u;
  return {
    id, title: 'トライアングルのための協奏曲', by: '独奏・部長（カメ）', len: home + 2.4, notes: byTime(notes),
    words: [
      { at: 0.4, text: '♪ トライアングルのための協奏曲' }, ...[24, 16, 8, 4].map((left) => ({ at: bars(left), text: `部長の出番まであと${left}小節` })),
      { at: bars(1), text: '部長、つぎです。' }, { at: stop + 1.2, text: '……部長。' }, { at: stop + 4.4, text: '……。' }, { at: ting, text: '♪ ちーん' },
    ],
    cues: [{ at: stop, kind: 'stop' }, { at: ting, kind: 'ting' }],
  };
}

/* ---- 長すぎるピアノ ---- */
/** The whole keyboard, in keys, and how long it is. */
export const LOWEST = 21;
export const HIGHEST = 108;
export const PIANO_METRES = 12;
export const metresBetween = (a: number, b: number) => (Math.abs(a - b) / (HIGHEST - LOWEST)) * PIANO_METRES;
const kmh = (a: MusicNote, b: MusicNote) => (metresBetween(a.key, b.key) / (b.at - a.at)) * 3.6;
function piano(): Act {
  /** One bass note, then two notes of the tune: a waltz for somebody who has only two legs. */
  const bars = ['C E5 G5', 'G D5 F5', 'A C5 E5', 'E B4 G4', 'F A4 C5', 'C G4 E5', 'G F5 D5', 'C E5 C5'];
  const notes: MusicNote[] = [];
  const times: number[] = [];
  let t = 0;
  const part = (beat: number, low: number, up: number) => {
    times.push(t);
    for (const bar of bars) {
      const [bass, ...tune] = bar.split(' ');
      notes.push(...chord(`${bass}${low}`, t, beat * 1.4, 'piano', 0.5));
      tune.forEach((k, i) => notes.push(...play(k, { at: t + (i + 1) * beat, unit: beat, inst: 'piano', gain: 0.42, up })));
      t += 3 * beat;
    }
  };
  part(0.62, 3, 0);
  t += 0.8;
  part(0.56, 2, 12);
  t += 2.6;
  part(0.46, 2, 24);
  t += 1.6;
  // Down at the left end, then up over every white key.
  const whites = Array.from({ length: HIGHEST - LOWEST }, (_, i) => LOWEST + i).filter((k) => [0, 2, 4, 5, 7, 9, 11].includes(k % 12) && k >= 24 && k < 103);
  const slide = t;
  whites.forEach((key, i) => notes.push({ at: t + i * 0.052, len: 0.2, key, gain: 0.2 + i * 0.005, inst: 'piano' }));
  t += whites.length * 0.052 + 2.2;
  notes.push({ at: t, len: 2.4, key: 24, gain: 0.7, inst: 'piano' });
  const back = t;
  t += 2.6;
  // The highest key: he will not make it. Somebody has been sitting there all the time.
  notes.push({ at: t, len: 1.4, key: 108, gain: 0.44, inst: 'piano' });
  const top = t;
  const speed = (from: number, till: number) => {
    const own = notes.filter((n) => n.at >= from && n.at < till);
    return Math.round(Math.max(...own.slice(1).map((n, i) => kmh(own[i], n))));
  };
  const [one, two, three] = [speed(times[0], times[1]), speed(times[1], times[2]), speed(times[2], slide)];
  return {
    id: 'piano', title: '長すぎるピアノのワルツ', by: 'ピアノと足', len: top + 3, notes: byTime(notes),
    words: [
      { at: 0.4, text: '♪ 長すぎるピアノのワルツ' }, { at: times[0] + 7, text: `いま、いちばん速いところで時速${one}キロ` }, { at: times[1] + 3, text: `時速${two}キロ。町の中は40キロまでです` },
      { at: times[2] - 2.2, text: 'いすが来ました。' }, { at: times[2] + 3, text: `時速${three}キロ` }, { at: slide, text: '♪' }, { at: back + 0.4, text: 'あと1音、右のはしです。' }, { at: top, text: '♪ ぴん' },
    ],
    cues: [{ at: times[2] - 2.2, kind: 'chair' }, { at: slide - 1.2, kind: 'stop' }, { at: top, kind: 'ting' }],
  };
}

/* ---- 長ぐつ合奏団 ---- */
export const BOOTS = ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'].map(keyOf);
const STAR = ['C5 C5 G5 G5 A5 A5 G5:2', 'F5 F5 E5 E5 D5 D5 C5:2', 'G5 G5 F5 F5 E5 E5 D5:2'];
/** How much is left in the third boot at `t`: less water, a higher note. 1 is in tune. */
export function waterAt(t: number, cues: readonly Cue[]): number {
  const spill = cues.find((c) => c.kind === 'spill')?.at ?? Infinity;
  if (t >= spill) return 0;
  const fill = cues.findLast((c) => c.kind === 'refill' && c.at <= t);
  return Math.max(0.25, fill ? 1.45 - (t - fill.at) * 0.02 : 1 - t * 0.034);
}
const bent = (water: number) => (1 - water) * 3.4;
function boots(): Act {
  const u = 0.44;
  const line = 8 * u;
  const order = [0, 1, 2, 2, 0, 1];
  const pour = 6 * line;
  const again = pour + 4.6;
  const cues: Cue[] = [{ at: pour + 0.6, kind: 'refill' }, { at: again + 3 * line + 5.4 * u, kind: 'spill' }];
  const spill = cues[1].at;
  const rest = spill + 5;
  const notes: MusicNote[] = [];
  const add = (which: number, at: number, unit = u) =>
    play(STAR[which], { at, unit, inst: 'marimba', gain: 0.62 }).forEach((n) => {
      // The kettle is what is left to strike once the boot has fallen over: it rings true.
      if (n.key === keyOf('E5')) notes.push(n.at >= spill ? { ...n, inst: 'vibes', gain: 0.5, len: 0.7 } : { ...n, key: n.key + bent(waterAt(n.at, cues)) });
      else notes.push(n);
    });
  order.forEach((w, i) => add(w, i * line));
  [0, 1, 2, 2].forEach((w, i) => add(w, again + i * line));
  const cut = byTime(notes.filter((n) => n.at < spill - 0.1 || n.at < again));
  notes.length = 0;
  notes.push(...cut);
  add(0, rest);
  add(1, rest + line, u * 1.12);
  const end = rest + line + 8 * u * 1.12;
  for (const [k, at] of [['C5', end], ['E5', end + 0.12], ['G5', end + 0.24], ['C6', end + 0.36]] as const) notes.push({ at, len: 0.9, key: keyOf(k), gain: 0.55, inst: k === 'E5' ? 'vibes' : 'marimba' });
  // A guitar at the side keeps the time.
  const under = (at: number, lines: readonly number[], unit = u) =>
    lines.forEach((w, i) => [['C', 'C', 'F', 'C'], ['F', 'C', 'G', 'C'], ['C', 'F', 'C', 'G']][w].forEach((c, h) => {
      const when = at + (i * 8 + h * 2) * unit;
      if (when > spill - 0.2 && when < rest) return;
      notes.push(...chord(TRIAD[c][0], when, unit * 1.6, 'bass', 0.26), ...chord(TRIAD[c][1], when + unit, unit * 0.8, 'guitar', 0.1));
    }));
  under(0, order);
  under(again, [0, 1, 2, 2]);
  under(rest, [0]);
  under(rest + line, [1], u * 1.12);
  return {
    id: 'boots', title: '長ぐつのためのきらきら星', by: '長ぐつ合奏団', len: end + 1.8, notes: byTime(notes), cues,
    words: [
      { at: 0.4, text: '♪ 長ぐつのためのきらきら星' }, { at: line * 2, text: '「ミ」の長ぐつから、水がもれています' }, { at: line * 4, text: 'もれた分だけ音が上がります' }, { at: pour + 0.2, text: '水をたします。' },
      { at: again + line, text: 'たしすぎました。' }, { at: spill, text: '♪ ばしゃ' }, { at: spill + 1.8, text: '「ミ」がなくなりました。' }, { at: rest + 2.5 * u, text: '♪' }, { at: rest + line + 2 * u, text: 'やかんが「ミ」です。' },
    ],
  };
}

/* ---- 電話 ---- */
/** What the telephone in the fifth seat of the second row plays. */
const RING = 'Bb5 Eb6 G6 F6 Eb6 Bb5 C6:2';
function phone(): Act {
  const slow = 0.36;
  const night = (at: number, times: number) =>
    ['Eb3 G3 Bb3 Eb4 Bb3 G3', 'C3 G3 C4 Eb4 C4 G3', 'Ab2 Eb3 Ab3 C4 Ab3 Eb3', 'Bb2 F3 Ab3 D4 Ab3 F3'].slice(0, times).flatMap((bar, i) => play(bar, { at: at + i * 6 * slow, unit: slow, inst: 'piano', gain: 0.17, hold: 1.8 }));
  const notes: MusicNote[] = [
    ...night(0, 4), ...night(24 * slow, 2), ...play('-:6 G5:4 F5 Eb5 C5:4 Eb5 F5 G5:3 F5:3 Bb5:5 Ab5 G5:4', { unit: slow, inst: 'piano', gain: 0.26 }),
  ];
  const rings = [lengthOf('A4:35', slow), lengthOf('A4:35', slow) + 2.3, lengthOf('A4:35', slow) + 4.5];
  rings.forEach((at, i) => notes.push(...play(RING, { at, unit: 0.17, inst: 'box', gain: 0.2 + i * 0.12, up: 12 })));
  // Silence. Then the piano tries the tune it has just heard.
  const tries = rings[2] + 4.4;
  notes.push(...play(RING, { at: tries, unit: 0.42, inst: 'piano', gain: 0.24 }));
  const dance = tries + 9 * 0.42 + 0.8;
  const u = 0.21;
  const bar = 8 * u;
  const round = ['Eb', 'Cm', 'Fm', 'Bb'];
  const CH: Record<string, readonly [string, string]> = { Eb: ['Eb3', 'G3+Bb3+Eb4'], Cm: ['C3', 'G3+C4+Eb4'], Fm: ['F2', 'Ab3+C4+F4'], Bb: ['Bb2', 'F3+Ab3+D4'], Ab: ['Ab2', 'Ab3+C4+Eb4'] };
  const answers = ['Bb5 Eb6 G6 F6 Eb6 Bb5 C6:2', 'G5 C6 Eb6 D6 C6 G5 Bb5:2', 'Ab5 C6 F6 Eb6 C6 Ab5 G5:2', 'F5 Bb5 D6 C6 Ab5 F5 Bb5:2'];
  const who: readonly (readonly [Inst, number, number])[] = [['piano', 0, 0.36], ['clarinet', -12, 0.36], ['flute', 0, 0.36], ['box', 12, 0.4], ['flute', 0, 0.4]];
  const joins: Cue[] = [];
  who.forEach(([inst, up, gain], k) => {
    const at = dance + k * 4 * bar;
    answers.forEach((text, b) => {
      // The telephone has a part of its own, and knows only one tune.
      const own = inst === 'box' ? RING : text;
      if (inst !== 'box' || b % 2 === 0) notes.push(...play(own, { at: at + b * bar, unit: u, inst, gain, up }));
      if (inst === 'box' && b % 2) notes.push(...play(text, { at: at + b * bar, unit: u, inst: 'piano', gain: 0.34 }));
      if (k === 4) notes.push(...play(text, { at: at + b * bar, unit: u, inst: 'clarinet', gain: 0.32, up: -12 }));
      const [low, high] = CH[round[b]];
      if (k > 0) {
        notes.push(...chord(low, at + b * bar, u * 2.4, 'bass', 0.4), ...chord(low, at + b * bar + 5 * u, u * 1.6, 'bass', 0.3));
        for (const e of [2, 6]) notes.push({ at: at + (b * 8 + e) * u, len: 0.2, key: 0, gain: 0.3, inst: 'brush' });
      }
      for (const e of [2, 5]) notes.push(...chord(high, at + (b * 8 + e) * u, u * 1.2, k > 1 ? 'guitar' : 'piano', k > 1 ? 0.18 : 0.12));
      if (k === 4) notes.push(...chord(high, at + b * bar, bar * 0.95, 'strings', 0.1));
    });
  });
  (['bass', 'clarinet', 'flute', 'guitar', 'strings'] as const).forEach((inst, i) => joins.push({ at: dance + [3.4, 3.4, 7, 7, 14][i] * bar, kind: 'join', who: inst }));
  const end = dance + who.length * 4 * bar;
  notes.push(...chord('Eb2+Eb3', end, 1.4, 'bass', 0.5), ...chord('G3+Bb3+Eb4+G4', end, 1.4, 'piano', 0.36), ...chord('G3+Bb3+Eb4', end, 1.2, 'guitar', 0.3), ...chord('Bb5', end, 1.2, 'flute', 0.34), ...chord('G4', end, 1.2, 'clarinet', 0.34));
  notes.push(...play('Bb5 Eb6', { at: end + 2, unit: 0.17, inst: 'box', gain: 0.4, up: 12 }));
  return {
    id: 'phone', title: 'しずかな夜の曲', by: 'ピアノ', len: end + 4, notes: byTime(notes),
    words: [
      { at: 0.4, text: '♪ しずかな夜の曲' }, { at: rings[0], text: '♪♪♪' }, { at: rings[1] + 0.4, text: '前から2列めの方です。' }, { at: rings[2] + 1.6, text: '……。' }, { at: tries, text: '♪ いまの曲' },
      { at: dance, text: '♪ 前から2列めの方の電話' }, { at: dance + 12 * bar, text: '独奏、前から2列めの方' }, { at: dance + 16 * bar, text: '♪ 前から2列めの方の電話' },
    ],
    cues: [...rings.map((at): Cue => ({ at, kind: 'ring' })), { at: rings[0], kind: 'stop' }, ...joins, { at: dance + 12 * bar, kind: 'ring' }, { at: dance + 14 * bar, kind: 'ring' }, { at: end + 2, kind: 'ring' }],
  };
}

/* ---- ひとりずつ帰る曲 ---- */
/** Who goes, in this order, and what has to be done at home. */
export const HOMEWARD: readonly (readonly [Player, string])[] = [
  ['flute', 'フルート。最終のバスがあるので、お先に。'], ['clarinet', 'クラリネット。おでんを火にかけたままです。'], ['guitar', 'ギター。右足がしびれました。'],
  ['strings', 'バイオリン。ねこを外に出したままです。'], ['piano', 'ピアノ。ふたりだけ残るのは、気まずいそうです。'], ['bass', 'コントラバス。電気を消して帰ります。'],
];
function kaeru(): Act {
  const u = 0.33;
  const round = 32 * u;
  const tune = 'D5:2 B4 D5 A4:3 F#4 G4:2 B4 E5 D5:3 B4 C5:2 E5 C5 B4:2 D5 B4 A4 B4 C5 E5 D5:3 -';
  const own: Record<string, (at: number, k: number) => MusicNote[]> = {
    flute: (at) => play(tune, { at, unit: u, inst: 'flute', gain: 0.38 }),
    clarinet: (at, k) => play(k > 1 ? tune : 'B4:4 A4:4 G4:4 F#4:4 E4:4 G4:4 E4:2 G4:2 F#4:3 -', { at, unit: u, inst: 'clarinet', gain: k > 1 ? 0.4 : 0.24, up: k > 1 ? -12 : 0 }),
    guitar: (at, k) => (k > 2 ? play(tune, { at, unit: u, inst: 'guitar', gain: 0.5 }) : play('G3 D4 G4 B4 F#3 D4 A4 D4 E3 B3 G4 B4 D3 B3 F#4 B3 C3 G3 E4 G4 B3 G3 D4 G4 A3 E3 C4 G4 D3 A3 F#4 C4', { at, unit: u, inst: 'guitar', gain: 0.2, hold: 1.6 })),
    strings: (at, k) => (k > 3 ? play(tune, { at, unit: u, inst: 'strings', gain: 0.36 }) : play('D4+B4:4 D4+A4:4 B3+G4:4 B3+F#4:4 C4+E4:4 B3+D4:4 C4+E4:4 A3+D4:4', { at, unit: u, inst: 'strings', gain: 0.1, hold: 1 })),
    piano: (at, k) => (k > 4 ? play(tune, { at, unit: u, inst: 'piano', gain: 0.4 }) : ['G3+B3+D4', 'F#3+A3+D4', 'G3+B3+E4', 'F#3+B3+D4', 'G3+C4+E4', 'G3+B3+D4', 'G3+A3+C4', 'F#3+A3+C4'].flatMap((c, i) => [0, 2].flatMap((h) => chord(c, at + (i * 4 + h) * u, u * 1.4, 'piano', 0.13)))),
    // Alone at last, he plays the tune himself, and it does not suit him.
    bass: (at, k) => (k > 5 ? play(tune, { at, unit: u * 1.25, inst: 'bass', gain: 0.62, up: -24 }) : play('G2:4 F#2:4 E2:4 D2:4 C3:4 B2:4 A2:4 D2:4', { at, unit: u, inst: 'bass', gain: 0.38 })),
  };
  const notes: MusicNote[] = [];
  const cues: Cue[] = [];
  const words = [{ at: 0.4, text: '♪ ひとりずつ帰る曲' }];
  // Two times all together; from then on one fewer every time.
  for (let k = 0; k <= 6; k++) {
    const at = k * round;
    HOMEWARD.forEach(([inst, why], i) => {
      if (k <= i + 1 || (k === 0 && i === 0)) notes.push(...own[inst](at, k));
      if (k === i + 2) cues.push({ at: at + 0.3, kind: 'leave', who: inst }), words.push({ at: at + 0.8, text: why });
    });
  }
  const last = 6 * round + 32 * u * 1.25;
  cues.push({ at: last + 0.6, kind: 'leave', who: 'bass' });
  words.push({ at: last + 0.8, text: HOMEWARD[5][1] }, { at: last + 6.2, text: '……。' }, { at: last + 9, text: '♪ ちーん' });
  notes.push({ at: last + 9, len: 3, key: 91, gain: 0.4, inst: 'box' }, { at: last + 9, len: 3, key: 103, gain: 0.24, inst: 'box' });
  cues.push({ at: last + 9, kind: 'ting' });
  return { id: 'kaeru', title: 'ひとりずつ帰る曲', by: 'となり町楽団', len: last + 12.4, notes: byTime(notes), words, cues };
}

/* ---- the last tunes, to sing with ---- */
const songKeys = (id: 'uta'): Act => {
  const e = BAR / 8;
  const notes: MusicNote[] = [];
  const words: Act['words'] = [];
  const rng = mulberry(77);
  const CH: Record<string, readonly [string, string]> = { C: ['C3', 'E3+G3+C4'], Am: ['A2', 'E3+A3+C4'], F: ['F2', 'F3+A3+C4'], G7: ['G2', 'F3+G3+B3'], Dm7: ['D3', 'F3+A3+C4'] };
  const phrase = (p: number, at: number, singers: readonly (readonly [Inst, number, number])[]) => {
    const { keys, beats, chords } = TUNE[p];
    let b = 0;
    keys.forEach((key, i) => {
      for (const [inst, up, gain] of singers) notes.push({ at: at + b * e + rng() * 0.008, len: beats[i] * e * 0.93, key: key + up, gain, inst });
      b += beats[i];
    });
    chords.forEach((bar, h) => {
      const [one, two = one] = bar.split(',');
      [one, two].forEach((c, q) => {
        const t = at + (h * 8 + q * 4) * e;
        notes.push(...chord(CH[c][0], t, e * 2.6, 'bass', 0.38), ...chord(CH[c][1], t + 2 * e, e * 1.4, 'guitar', 0.15));
        if (p >= 4) notes.push(...chord(CH[c][1], t, e * 4, 'strings', 0.09));
        notes.push({ at: t + 2 * e, len: 0.2, key: 0, gain: 0.2, inst: 'brush' });
      });
    });
  };
  phrase(TUNE.length - 1, 0, [['piano', 12, 0.3]]);
  VERSES.slice(1, 3).forEach((verse, v) =>
    verse.forEach((text, p) => {
      const at = (2 + v * 16 + p * 2) * BAR;
      phrase(p, at, p >= 4 ? [['flute', 12, 0.34], ['clarinet', 0, 0.34], ['piano', 0, 0.22]] : v ? [['clarinet', 0, 0.38]] : [['piano', 0, 0.34], ['flute', 12, 0.16]]);
      words.push({ at, text: `♪ ${text}` });
    }),
  );
  const end = 34 * BAR;
  notes.push(...chord('C2+C3', end, 2, 'bass', 0.44), ...chord('C4+E4+G4+C5', end, 2, 'piano', 0.32), ...chord('E3+G3+C4', end, 2, 'guitar', 0.26), ...chord('E5', end, 1.8, 'flute', 0.28));
  return { id, title: '町の歌', by: '全員', len: end + 2.6, notes: byTime(notes), words, cues: [] };
};

const NIGHT = 'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5:1.5 G4:.5 E4 G4:1.5 F4:.5 D4 C4:6';
const NIGHT_CHORDS = 'C C C C G G C C F F C C F F C C G G C C C G C C';
const LANG = 'C4 F4:1.5 F4:.5 F4 A4 G4:1.5 F4:.5 G4 A4 F4:1.5 F4:.5 A4 C5 D5:3 D5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4 A4 F4:1.5 D4:.5 D4 C4 F4:3 D5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4 D5 C5:1.5 A4:.5 A4 C5 D5:3 F5 C5:1.5 A4:.5 A4 F4 G4:1.5 F4:.5 G4 A4 F4:1.5 D4:.5 D4 C4 F4:3';
const LANG_CHORDS = 'F C F Bb F C Bb F F C F Bb F C Bb F';
const MORE: Record<string, readonly [string, string]> = { ...TRIAD, Bb: ['Bb2', 'F3+Bb3+D4'], F: ['F2', 'F3+A3+C4'], C: ['C3', 'E3+G3+C4'] };
function yoru(): Act {
  const u = 0.62;
  const once = 72 * u;
  const notes = [0, 1].flatMap((k) => [
    ...play(NIGHT, { at: k * once, unit: u, inst: k ? 'flute' : 'piano', gain: k ? 0.32 : 0.28, up: k ? 12 : 0 }), ...(k ? play(NIGHT, { at: once, unit: u, inst: 'clarinet', gain: 0.24 }) : []),
    ...NIGHT_CHORDS.split(' ').flatMap((c, b) => {
      const at = k * once + b * 3 * u;
      const [low, high] = MORE[c];
      return [...chord(low, at, u * 2.6, 'bass', 0.24), ...chord(high, at, u * 3, 'strings', k ? 0.1 : 0.05), ...play(high.split('+').join(' '), { at, unit: u, inst: 'guitar', gain: 0.14, hold: 1.8 })];
    }),
  ]);
  return { id: 'yoru', title: 'きよしこの夜', by: '全員', len: once * 2 + 1.6, notes: byTime(notes), words: [{ at: 0.4, text: '♪ きよしこの夜' }, { at: once - 1, text: 'ろうそくは上に持ちあげてください。' }, { at: once + 5, text: '♪ きよしこの夜' }], cues: [] };
}
function hotaru(): Act {
  const u = 0.6;
  const notes = [
    ...play(LANG, { unit: u, inst: 'clarinet', gain: 0.36 }), ...play(LANG, { unit: u, inst: 'flute', gain: 0.24, up: 12 }).filter((n) => n.at > 31 * u),
    ...LANG_CHORDS.split(' ').flatMap((c, b) => {
      const at = (1 + b * 4) * u;
      const [low, high] = MORE[c];
      return [...chord(low, at, u * 1.8, 'bass', 0.3), ...chord(low, at + 2 * u, u * 1.8, 'bass', 0.2), ...chord(high, at, u * 3.9, 'strings', 0.08), ...chord(high, at + u, u, 'guitar', 0.15), ...chord(high, at + 3 * u, u, 'guitar', 0.13), ...(b > 7 ? chord(high, at, u * 3, 'piano', 0.1) : [])];
    }),
  ];
  return { id: 'hotaru', title: '蛍の光', by: '全員', len: 65 * u + 1.4, notes: byTime(notes), words: [{ at: 0.4, text: '♪ 蛍の光' }], cues: [] };
}

const MAKE: Record<ActId, () => Act> = { mochi, kagami, hae, mekuri, haydn, bucho: () => concerto('bucho'), piano, boots, phone, kaeru, uta: () => songKeys('uta'), yoru, hotaru, toshi: () => concerto('toshi') };
const made = new Map<ActId, Act>();
export function actOf(id: ActId): Act {
  const act = made.get(id) ?? MAKE[id]();
  made.set(id, act);
  return act;
}
export const TITLES = (id: ActId): string => actOf(id).title;
