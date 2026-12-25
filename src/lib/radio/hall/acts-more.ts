/**
 * Three more pieces of 「町の音楽会」. As in acts.ts the joke is in the notes themselves: the second voice of the sheet that
 * two people read is worked out from the first, the fly is where the melody is, and the piano plays the page that lies open.
 */
import type { Inst, MusicNote } from '../music';
import { bang, byTime, chord, play, TRIAD, type Act, type Cue } from './acts';

/** The white key `step` steps above middle C, and the other way round. */
const WHITES = [0, 2, 4, 5, 7, 9, 11];
export const whiteKey = (step: number) => 60 + 12 * Math.floor(step / 7) + WHITES[((step % 7) + 7) % 7];
/** On which line or space a written note stands, counted from middle C. */
export const stepOf = (name: string) => 'CDEFGAB'.indexOf(name[0]) + 7 * (Number(name.at(-1)) - 4);

/* ---- 1枚の楽譜を両側から読む曲 ---- */
/** The one sheet, in eighths, four lines of two bars. Its middle line is the B: turned round, every D stands where a G stood. */
export const SHEET =
  'D5:3 B4:1 D5:2 D5:2 G5:3 E5:1 C5:2 G4:2 B4:2 C5:1 D5:1 B4:2 G4:2 F#4:2 A4:2 F#4:1 D4:1 A4:1 F#4:1 G4:3 C5:1 E5:2 C5:2 B4:2 G4:2 B4:1 C5:1 D5:1 G5:1 F#5:4 A5:2 F#5:2 D5:2 B4:2 G4:4';
/** What somebody reads who sits on the other side of the table: the last note first, and high is low. */
export function fromTheOtherSide(sheet: string): string {
  const MIDDLE = stepOf('B4');
  return sheet.split(' ').reverse().map((word) => {
    const [name, len] = word.split(':');
    const step = 2 * MIDDLE - stepOf(name);
    const letter = 'CDEFGAB'[((step % 7) + 7) % 7];
    return `${letter}${letter === 'F' ? '#' : ''}${4 + Math.floor(step / 7)}:${len}`;
  }).join(' ');
}
const SHEET_CHORDS = ['G', 'Cg', 'G', 'D', 'Cg', 'G', 'D', 'G'];
const IN_G: Record<string, readonly [string, string]> = { G: ['G2', 'B3+D4+G4'], Cg: ['C3', 'C4+E4+G4'], D: ['D3', 'A3+D4+F#4'] };
export function kagami(): Act {
  const top = SHEET;
  const foot = fromTheOtherSide(SHEET);
  const notes: MusicNote[] = [];
  const cues: Cue[] = [];
  const at: number[] = [];
  let t = 0;
  /** Eight bars: what the flute and the violin read, how fast, with how many of the others. */
  const round = (u: number, flute: string | undefined, violin: string | undefined, band: number) => {
    at.push(t);
    cues.push({ at: t, kind: 'page', n: (flute ? 1 : 0) + (violin ? 2 : 0) });
    if (flute) notes.push(...play(flute, { at: t, unit: u, inst: 'flute', gain: 0.42, up: band > 1 ? 12 : 0 }));
    if (violin) notes.push(...play(violin, { at: t, unit: u, inst: 'strings', gain: [0.6, 0.48, 0.42][band] }));
    SHEET_CHORDS.forEach((c, bar) => {
      const [low, high] = IN_G[c];
      const b = t + bar * 8 * u;
      if (band > 0) for (const h of [0, 4]) notes.push(...chord(low, b + h * u, u * 3, 'bass', 0.32), ...chord(high, b + (h + 2) * u, u * 1.5, 'guitar', 0.14));
      if (band > 1) for (const h of [0, 2, 4, 6]) notes.push(...chord(high, b + (h + 1) * u, u * 0.8, 'piano', 0.12), { at: b + (h + 1) * u, len: 0.2, key: 0, gain: 0.22, inst: 'brush' });
      if (band > 1) notes.push(...play(bar === 7 ? 'B4:8' : { G: 'D4:4 B3:4', Cg: 'E4:4 C4:4', D: 'F#4:4 D4:4' }[c]!, { at: b, unit: u, inst: 'clarinet', gain: 0.2 }));
    });
    t += 64 * u;
  };
  round(0.2, top, undefined, 0);
  t += 1.6;
  round(0.2, undefined, foot, 0);
  t += 1.8;
  round(0.19, top, foot, 1);
  t += 1;
  const wind = t;
  cues.push({ at: wind, kind: 'turn' });
  t += 3.4;
  round(0.155, foot, top, 2);
  const end = t;
  notes.push(...chord('G2', end, 1.6, 'bass', 0.4), ...chord('B3+D4+G4+B4', end, 1.6, 'piano', 0.26), ...chord('G5', end, 1.4, 'flute', 0.36), ...chord('B4+D5', end, 1.4, 'strings', 0.22), ...chord('D4', end, 1.4, 'clarinet', 0.26), ...chord('B3+D4+G4', end, 1.4, 'guitar', 0.2));
  return {
    id: 'kagami', title: '1枚の楽譜を両側から読む曲', by: 'フルートとバイオリン', len: end + 2.6, notes: byTime(notes), cues,
    words: [
      { at: 0.4, text: '♪ フルートは手前から読みます' }, { at: at[1] - 1, text: '♪ バイオリンはむこうから読みます' }, { at: at[1] + 6, text: '同じ紙です。' }, { at: at[2] - 1, text: '♪ では、いっしょに' }, { at: at[2] + 5.6, text: 'いま、まん中ですれちがいます。' }, { at: at[2] + 8.6, text: '♪' },
      { at: wind, text: '紙が半回転しました。' }, { at: at[3], text: '♪ だれも困りません' }, { at: at[3] + 7, text: '♪' },
    ],
  };
}

/* ---- 指揮者とハエ ---- */
/** The fly is the melody. Each number is a sixteenth: how many steps above middle C it is then. */
const CHASE = [
  'C 7 8 9 10 11 10 9 8 7 9 11 9 7 4 2 4', 'Am 5 6 7 8 9 8 7 6 5 7 9 12 11 9 7 5', 'Dm 8 9 10 9 8 7 8 10 12 11 10 8 5 8 10 8', 'G 6 8 11 10 9 8 6 4 6 8 11 13 12 11 8 6',
  'C 7 4 7 9 7 9 11 9 11 14 13 12 11 9 8 7', 'F 10 9 10 7 5 7 10 12 14 12 10 12 10 7 5 3', 'G 4 6 8 6 8 11 8 11 13 11 8 11 8 6 4 6', 'C 7 9 8 10 9 11 10 12 11 9 7 9 11 9 7 4',
];
const AGAIN = [
  'F 10 12 14 13 12 11 10 9 10 7 10 12 14 12 10 7', 'C 9 11 14 11 9 7 9 11 9 7 4 7 9 11 9 7', 'G 8 11 13 12 11 10 9 8 6 8 11 8 6 4 6 8', 'Am 9 7 9 12 9 7 5 7 9 12 14 12 9 7 5 7',
  'F 10 9 10 12 10 7 5 7 10 12 14 12 10 7 5 3', 'C 4 7 9 11 9 7 4 7 9 11 14 11 9 7 4 2', 'Dm 8 7 8 10 12 10 8 10 12 11 10 8 10 8 7 5', 'G 6 4 6 8 11 8 6 8 11 13 11 8 6 8 11 13',
];
const MARCH = 'G4:1.5 G4:.5 C5:2 E5:1.5 D5:.5 C5:2 A4:1.5 B4:.5 C5 D5 B4:2 G4:2';
const MARCH_CHORDS = ['C', 'C', 'F', 'G'];
/** Who stands where, for whoever has the fly over their head. */
const UNDER: readonly (readonly [Inst, number, number, number])[] = [['piano', 204, 0, 0.42], ['flute', 354, 12, 0.36], ['clarinet', 446, 0, 0.4], ['strings', 544, 0, 0.32], ['guitar', 646, 0, 0.5], ['bass', 724, -24, 0.6]];
/** Where the fly is over the stage: a point for every note it is. */
export interface FlyPoint { at: number; x: number; step: number }
/** How high a step above middle C is on the stage: the lines painted at the back are the staff the fly is read from. */
export const flyY = (step: number) => 262 - step * 13;
const flights = new WeakMap<Act, FlyPoint[]>();
export const flightOf = (act: Act): readonly FlyPoint[] => flights.get(act) ?? [];
export function hae(): Act {
  const u = 0.46;
  const notes: MusicNote[] = [];
  const path: FlyPoint[] = [];
  const cues: Cue[] = [];
  const march = (at: number, gain: number, bars = 4, unit = u) => {
    notes.push(...play(MARCH, { at, unit, inst: 'clarinet', gain }), ...play(MARCH, { at, unit, inst: 'piano', gain: gain * 0.8, up: 12 }), ...play(MARCH, { at, unit, inst: 'strings', gain: gain * 0.5 }));
    MARCH_CHORDS.slice(0, bars).forEach((c, b) => [0, 2].forEach((h) => {
      const t = at + (b * 4 + h) * unit;
      notes.push(...chord(TRIAD[c][0], t, unit * 1.6, 'bass', 0.4), ...chord(TRIAD[c][1], t + unit, unit * 0.7, 'guitar', 0.2), { at: t, len: 0.2, key: 0, gain: 0.36, inst: 'kick' }, { at: t + unit, len: 0.2, key: 0, gain: 0.3, inst: 'brush' });
    }));
  };
  march(0, 0.36);
  march(16 * u, 0.4);
  let t = 32 * u;
  const first = t;
  // It comes in from the right, unheard, over the last bars of the march.
  for (let i = 0; i < 24; i++) path.push({ at: first - 6 + i * 0.25, x: 960 - i * 25 + Math.sin(i * 1.3) * 16, step: 11 + Math.sin(i * 0.9) * 3 });
  /** The bars of a chase; `where` is how far across the stage at the beginning of each. */
  const chase = (bars: readonly string[], q: number, where: readonly number[], loud: number) => {
    bars.forEach((bar, b) => {
      const [name, ...steps] = bar.split(' ');
      steps.forEach((s, i) => {
        const x = where[b] + (where[b + 1] - where[b]) * (i / 16) + Math.sin(i * 0.8) * 10;
        const at = t + i * q;
        const [inst, , up, gain] = UNDER.reduce((best, w) => (Math.abs(w[1] - x) < Math.abs(best[1] - x) ? w : best));
        path.push({ at, x, step: Number(s) });
        notes.push({ at, len: q * 0.92, key: whiteKey(Number(s)) + up, gain: gain * loud * (i % 4 ? 0.86 : 1), inst });
      });
      for (const h of [0, 8]) notes.push(...chord(TRIAD[name][0], t + h * q, q * 5, 'bass', 0.36 * loud), { at: t + h * q, len: 0.2, key: 0, gain: 0.34 * loud, inst: 'kick' });
      for (const h of [4, 12]) notes.push(...chord(TRIAD[name][1], t + h * q, q * 2.4, 'guitar', 0.18), { at: t + h * q, len: 0.2, key: 0, gain: 0.3, inst: 'brush' });
      if (loud < 1) for (const h of [2, 6, 10, 14]) notes.push(...chord(TRIAD[name][1], t + h * q, q, 'piano', 0.13));
      t += 16 * q;
    });
  };
  /** It sits, and whoever is there holds that note for as long as it does. */
  const rest = (x: number, step: number, secs: number, keys: string) => {
    t += 0.5;
    path.push({ at: t, x, step }, { at: t + secs, x, step });
    cues.push({ at: t, kind: 'land' });
    for (let q = 0; q * 0.09 < secs - 0.1; q++) notes.push({ at: t + q * 0.09, len: 0.085, key: 60 + (q % 2), gain: 0.05 + 0.05 * (q * 0.09) / secs, inst: 'strings' });
    notes.push(...chord(keys, t, secs - 0.2, 'clarinet', 0.1));
    t += secs;
  };
  cues.push({ at: first, kind: 'fly' });
  chase(CHASE, 0.12, [354, 460, 544, 640, 700, 540, 360, 214, 700], 1);
  // On the bald head of the bass player
  const bald = t + 0.5;
  rest(HEAD.x, HEAD.step, 5.4, 'E3');
  const miss = t;
  notes.push(...bang(miss));
  cues.push({ at: miss, kind: 'bang' }, { at: miss + 1.6, kind: 'fly' });
  path.push({ at: miss + 0.12, x: 690, step: 14 }, { at: miss + 0.9, x: 620, step: 16 }, { at: miss + 1.5, x: 560, step: 12 });
  t = miss + 1.6;
  const second = t;
  chase(AGAIN, 0.1, [544, 640, 560, 446, 354, 214, 354, 446, 780], 0.72);
  const shell = t + 0.5;
  rest(SHELL.x, SHELL.step, 7, 'G3');
  const spared = t;
  // Out of the window, which was not shut after all: a scale upwards, slower and slower.
  cues.push({ at: spared, kind: 'gone' });
  t += 0.9;
  [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].forEach((step, i) => {
    path.push({ at: t, x: SHELL.x + 6 + i * 9, step });
    notes.push({ at: t, len: 0.3, key: whiteKey(step) + 12, gain: 0.3 - i * 0.014, inst: 'flute' });
    t += 0.16 + i * 0.022;
  });
  path.push({ at: t + 0.8, x: 1040, step: 17 });
  t += 1.4;
  const home = t;
  march(home, 0.42);
  // The last bar goes home this time.
  const last = home + 14 * u;
  const cut = notes.filter((n) => n.at < last - 0.01);
  cut.push(...chord('C2+C3', last, 1.6, 'bass', 0.46), ...chord('C4+E4+G4+C5', last, 1.6, 'piano', 0.34), ...chord('C5', last, 1.4, 'clarinet', 0.36), ...chord('E4+G4', last, 1.4, 'strings', 0.2), ...chord('E5', last, 1.4, 'flute', 0.32), ...chord('E3+G3+C4', last, 1.4, 'guitar', 0.26), { at: last, len: 0.3, key: 0, gain: 0.5, inst: 'kick' });
  const act: Act = {
    id: 'hae', title: '指揮者とハエ', by: '楽団とハエ', len: last + 2.6, notes: byTime(cut), cues,
    words: [
      { at: 0.4, text: '♪ りっぱな行進曲' }, { at: first - 4, text: 'ハエがいます。' }, { at: first, text: '楽団は、棒の先のとおりに弾きます' }, { at: first + 6, text: '♪ 高く飛ぶと高い音' }, { at: first + 11, text: '♪' },
      { at: bald, text: 'とまりました。' }, { at: bald + 2.2, text: '指揮者がゆっくり近づきます。' }, { at: miss, text: '♪ ジャン！' }, { at: miss + 1.6, text: '逃げました。' }, { at: second + 4, text: '♪ この曲は、だれも練習していません' }, { at: second + 9, text: '♪' },
      { at: shell, text: 'こんどはカメの部長にとまりました。' }, { at: shell + 3.4, text: '……カメには、できません。' }, { at: spared + 0.4, text: '窓があいていました。' }, { at: home, text: '♪ りっぱな行進曲' },
    ],
  };
  flights.set(act, path.sort((a, b) => a.at - b.at));
  return act;
}
/** The two places where it sits: on the head of the bass player, on the shell of the tortoise. */
const HEAD = { x: 726, step: -2.6 };
const SHELL = { x: 850, step: -11.4 };

/* ---- ページをめくる係 ---- */
/** The four pages of ちょうちょう, four bars of four on each; page 0 is no music but what somebody meant to buy. */
export const PAGES: readonly string[] = [
  '',
  'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2',
  'G4 E4 E4 E4 F4 D4 D4 D4 C4 E4 G4 G4 E4 E4 E4:2',
  'D4 D4 D4 D4 D4 E4 F4:2 E4 E4 E4 E4 E4 F4 G4:2',
  'G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4',
];
const PAGE_CHORDS = ['', 'C G C G', 'C G C C', 'G G C C', 'C G C C'];
/** ねぎ, とうふ, ぎゅうにゅう, たまご: one note for every beat of the word. */
export const SHOPPING = ['ねぎ', 'とうふ', 'ぎゅうにゅう', 'たまご'] as const;
const BOUGHT = ['G4:2 E4:2', 'G4 C5 A4:2', 'E4 E4 G4 G4', 'C5 A4 G4:2'];
/** One bar of a page: its words are cut where four beats are full. */
export function barOf(page: number, bar: number): string {
  let sum = 0;
  return PAGES[page].split(' ').filter((w) => {
    const here = Math.floor(sum / 4);
    sum += Number(w.split(':')[1] ?? 1);
    return here === bar;
  }).join(' ');
}
/** Which word of which page is played from when. */
export interface Mark { at: number; page: number; word: number }
const marked = new WeakMap<Act, Mark[]>();
export const marksOf = (act: Act): readonly Mark[] => marked.get(act) ?? [];
/** How many words stand before a bar. */
const wordsBefore = (page: number, bar: number) => Array.from({ length: bar }, (_, b) => barOf(page, b).split(' ').length).reduce((a, b) => a + b, 0);
export function mekuri(): Act {
  const notes: MusicNote[] = [];
  const cues: Cue[] = [];
  const words: Act['words'] = [];
  let t = 0;
  const bar = (text: string, c: string, u: number, loud = 1) => {
    notes.push(...play(text, { at: t, unit: u, inst: 'piano', gain: 0.46 * loud, up: 12 }));
    const [low, high] = TRIAD[c];
    for (const h of [0, 2]) notes.push(...chord(low, t + h * u, u * 0.9, 'piano', 0.3 * loud), ...chord(high, t + (h + 1) * u, u * 0.7, 'piano', 0.15 * loud));
    t += 4 * u;
  };
  const turn = (n: number, wait: number) => {
    cues.push({ at: t, kind: 'page', n });
    t += wait;
  };
  const say = (text: string, from = t) => words.push({ at: from, text });
  const marks: Mark[] = [];
  const read = (n: number, b: number, u: number, loud = 1) => {
    const text = barOf(n, b);
    let beat = 0;
    text.split(' ').forEach((w, i) => {
      marks.push({ at: t + beat * u, page: n, word: wordsBefore(n, b) + i });
      beat += Number(w.split(':')[1] ?? 1);
    });
    bar(text, PAGE_CHORDS[n].split(' ')[b], u, loud);
  };
  const page = (n: number, u: number, loud = 1) => [0, 1, 2, 3].forEach((b) => read(n, b, u, loud));
  const jan = (loud = 1) => {
    notes.push(...chord('C2+C3', t, 1.2, 'piano', 0.44 * loud), ...chord('E4+G4+C5+E5', t, 1.2, 'piano', 0.34 * loud));
    t += 1.6;
  };
  cues.push({ at: -9, kind: 'page', n: 1 });
  words.push({ at: 0.4, text: '♪ ちょうちょう' });
  page(1, 0.3);
  turn(2, 0.7);
  page(2, 0.3);
  turn(4, 0.7);
  page(4, 0.3);
  jan();
  cues.push({ at: t, kind: 'stop' });
  say('おしまいです。');
  t += 1.8;
  say('2枚いっしょにめくっていました。');
  t += 1;
  turn(3, 1);
  say('♪ 3ページめ');
  page(3, 0.3);
  turn(1, 0.8);
  say('めくりすぎて、はじめにもどりました。', t + 0.6);
  page(1, 0.24);
  turn(2, 0.5);
  say('♪');
  page(2, 0.24);
  cues.push({ at: t, kind: 'drop' }, { at: t + 0.1, kind: 'page', n: -1 });
  say('あ。');
  t += 3;
  say('拾った順に弾いてください。');
  t += 1.4;
  for (const [n, b] of [[3, 0], [1, 2], [2, 0], [3, 3], [1, 0], [2, 2]] as const) {
    turn(n, 0.34);
    read(n, b, 0.24, 1.05);
  }
  t += 0.3;
  turn(0, 1.2);
  say('これは買い物のメモです。');
  t += 1.4;
  SHOPPING.slice(0, 3).forEach((what, i) => {
    say(`♪ ${what}`);
    marks.push({ at: t, page: 0, word: i });
    bar(BOUGHT[i], ['C', 'F', 'C'][i], 0.32);
  });
  // The last page has been under her shoe since it fell.
  t += 0.6;
  say('さいごのページは、くつの下でした。');
  turn(4, 2.4);
  say('♪');
  page(4, 0.33, 1.1);
  jan(1.1);
  t += 1.6;
  turn(0, 1);
  say('♪ あと、たまご');
  const egg = t;
  marks.push({ at: egg, page: 0, word: 3 });
  notes.push(...play(BOUGHT[3], { at: egg, unit: 0.34, inst: 'piano', gain: 0.4, up: 12 }));
  t += 4 * 0.34;
  const act: Act = { id: 'mekuri', title: 'ページをめくる係', by: 'ピアノとめくる人', len: t + 1.6, notes: byTime(notes), words, cues };
  marked.set(act, marks);
  return act;
}
