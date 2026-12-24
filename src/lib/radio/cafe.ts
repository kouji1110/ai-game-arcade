/**
 * 「喫茶」, the fourth channel, for people who are at work or reading: the café in the old aeroplane at 坂の下, which does
 * not fly any more. Its seat belt sign is the clock: lit for 24 minutes (stay seated and work), off for 6 (stand up),
 * by the hour, so that everybody rests at the same time. The records go on over the two minutes of a slot without a gap.
 * Only the owner speaks, at the change of the sign; the rest is written, one quiet line every two minutes.
 */
import { SONGS, type Chord, type Round, type Song } from './harmony';
import { chordAt, writeMelody, type Feel, type Sung } from './melody';
import { RANGE, moveRound, nearest, voicing, type Drum, type Inst, type MusicNote, type Player } from './music';
import type { Sky } from './clock';
import { mulberry } from './rng';
import type { Noise } from './sounds';

const SLOT_LEN = 120;
/** Slots of the half hour: seated in the first twelve, free in the last three. */
export const HALF = 15;
export const SEATED = 12;

export interface Cafe {
  /** The sign is on. */
  seated: boolean;
  /** Slots until the sign changes, this one included. */
  left: number;
  /** Which half hour it is, counted since 1970: the guest in the seat in front changes with it. */
  half: number;
}
const mod = (n: number, by: number) => ((n % by) + by) % by;
export function cafeAt(n: number): Cafe {
  const i = mod(n, HALF);
  return { seated: i < SEATED, left: i < SEATED ? SEATED - i : HALF - i, half: Math.floor(n / HALF) };
}

/** Said when the sign goes off, and when it comes on again. All recorded. */
export const REST_CALLS = [
  'ベルトのサインが、消えました。6分、お立ちになれます。',
  '休けいの時間です。通路の長ぐつに、お気をつけください。',
  'ここまで、おつかれさまでした。コーヒーを、つぎにまわります。',
  '6分だけ、席を立てます。翼の上は、すべります。',
  '窓の外を、どうぞ。景色は、きのうと同じです。',
  'いったん、手をとめてください。肩も、まわしてください。',
  'サインが、消えました。のびをすると、天井に手がつきます。',
  'お手洗いは、いちばんうしろです。いま、だれもいません。',
  '6分、休みます。レコードも、少しにぎやかになります。',
  '目を、遠くにやってください。山までなら、ただです。',
] as const;
export const SEAT_CALLS = [
  'ベルトのサインが、つきました。席に、おもどりください。',
  '次の24分です。この飛行機は、飛びません。安心して、どうぞ。',
  'テーブルを、出してください。ゆれる予定は、ありません。',
  'では、また24分。到着地は、ここです。',
  '本も、ノートも、ひらいたままで、だいじょうぶです。',
  'まもなく、出発しません。ごゆっくり、どうぞ。',
  'サインが、つきました。いちばん小さいことから、どうぞ。',
  '24分だけ、すわっていてください。あとは、こちらでやります。',
  '次に声をかけるのは、24分あとです。',
  '当機は、きょうも地上です。さあ、つづきを。',
] as const;

/** Shown, never said. Seated: about nothing much, so that nobody looks up for long. */
export const SEATED_WORDS = [
  '窓側の席だけ、いつも埋まっています。通路側は、荷物の席です。',
  '前の席の人は、さっきから同じ行を読んでいます。',
  'コーヒーは、機内食と同じお盆で出てきます。',
  '翼に、ふきんが干してあります。よく乾きます。',
  '店主は、もとの機長ではありません。よく聞かれます。',
  '車輪のそばで、だれかが雨やどりをしています。',
  'レコードの針は、毎朝ふいています。',
  'この席の番号は、12のAです。1から11は、ありません。',
  'うしろの席で、手紙を書いている人がいます。3枚目です。',
  '酸素マスクの箱には、紙ナプキンが入っています。',
  '救命胴衣は、いすの下です。中身は、ひざかけです。',
  '砂糖つぼの中に、角砂糖が11個。さっきは、12個でした。',
  'だれかの鉛筆が、いい音をたてています。',
  '操縦席は、店主の台所です。レバーのひとつは、本物の蛇口です。',
  '読みかけの本が、伏せてあります。持ち主は、もどってきます。',
  '小さい窓の穴は、曇らないためです。のぞく穴では、ありません。',
  '宿題をしている子がいます。九九は、七の段です。',
  '時刻表には「出発　未定」と書いてあります。',
  'お客さんの半分は、飛行機に乗ったことがありません。',
  'まちがえた紙は、紙飛行機になります。よく飛びます。',
  'スプーンが1本だけ、左利き用です。',
  '前のポケットに、町の地図が入っています。',
  '日の当たる席は、1時間に1つずつ、ずれていきます。',
  '荷物の棚に、忘れものの左の長ぐつがあります。',
  '編みものの人は、そでを編んでいます。もう、だいぶ長いです。',
  'ここで書いた手紙は、着くのが少し早いそうです。',
  'カップの底に、小さく「着陸」と書いてあります。',
  '音の静かな紙で、レシートを出しています。',
  'むかし乗っていた人が、同じ席にすわりに来ます。',
  'いまのところ、だれも「まだ着かないの」と言っていません。',
] as const;
export const REST_WORDS = [
  'いま、席を立っていい時間です。手は、とめてください。',
  '通路に、行列ができています。先頭は、のびをしているだけです。',
  '店主が、コーヒーをつぎにまわっています。',
  '翼の上で、ふきんを取りこんでいます。',
  '窓に近づくと、鼻のあとがつきます。もう、いくつもあります。',
  'お菓子の小さい袋は、1人1つです。あけるのが、むずかしいです。',
  'となりの人が、足を組みかえました。',
  '伸びをした人が、呼び出しのボタンを押してしまいました。',
  '遠くを見る時間です。川のむこうに、駅の時計が見えます。',
] as const;
export const SKY_WORDS_CAFE: Partial<Record<Sky, readonly string[]>> = {
  snow: ['翼に、雪がつもっています。屋根より、少し低くつもります。', '雪の日は、窓の外の音が消えます。'],
  rain: ['雨の音は、屋根がまるいので、横からも聞こえます。', '翼の先から、雨が1本になって落ちています。'],
  wind: ['風で、少しゆれています。飛んでいるのでは、ありません。'],
  fog: ['霧です。雲の中だと言って、よろこぶ人がいます。'],
};

/** The k-th of a list in a mixed order; everything comes once before anything comes again. */
function deal<T>(pool: readonly T[], salt: number, k: number): T {
  const order = pool.map((_, i) => ({ i, r: mulberry(salt * 1009 + i * 31)() })).sort((a, b) => a.r - b.r);
  return pool[order[mod(k, pool.length)].i];
}
export function cafeWords(n: number, sky: Sky): string {
  const { seated, half } = cafeAt(n);
  const i = mod(n, HALF);
  if (!seated) return i === SEATED ? REST_WORDS[0] : deal(REST_WORDS.slice(1), 3, half * 2 + i - SEATED - 1);
  const outside = SKY_WORDS_CAFE[sky];
  if (outside && i === 5) return deal(outside, 9, half);
  return deal(SEATED_WORDS, 11, half * SEATED + i);
}
/** What the owner says at the start of this slot, if the sign has just changed. */
export function cafeCall(n: number): string | undefined {
  const { half } = cafeAt(n);
  const i = mod(n, HALF);
  return i === 0 ? deal(SEAT_CALLS, 5, half) : i === SEATED ? deal(REST_CALLS, 6, half) : undefined;
}
/** The sign's bell, and then the owner. */
export const BELL_AT = 0.7;
export const CALL_AT = 2.9;

// ---- The records ----

type Beat = 'none' | 'brush' | 'bossa' | 'slow' | 'waltz' | 'hush';
interface Band {
  beats: 3 | 4;
  /** Two minutes of it are a whole number of eight bars, so that a record runs on over the edge of a slot. */
  bpm: number;
  swing: number;
  feel: Feel;
  songs: keyof typeof SONGS;
  lead: Player;
  second: Player;
  chords: Player;
  comp: 'swing' | 'bossa' | 'held' | 'waltz' | 'pick' | 'laid';
  bass: 'none' | 'two' | 'bossa' | 'waltz' | 'long';
  beat: Beat;
  /** How hard they play. Chosen so that no record is more than about 4 dB louder than the one before it. */
  soft?: number;
  /** The last word of its titles. */
  words: readonly string[];
}
export const CAFE_BANDS = {
  // The owner asked for quieter jazz (2026-12-24): these four have most of the 24 minutes to themselves.
  ballad: { beats: 4, bpm: 64, swing: 0.3, feel: 'late', songs: 'ballad', lead: 'piano', second: 'vibes', chords: 'piano', comp: 'laid', bass: 'long', beat: 'hush', soft: 0.98, words: ['夜の窓', '消しゴム', '静かな席'] },
  solo: { beats: 4, bpm: 64, swing: 0.22, feel: 'late', songs: 'ballad', lead: 'piano', second: 'piano', chords: 'piano', comp: 'laid', bass: 'none', beat: 'none', soft: 1.12, words: ['うたたね', 'ひとり', '余白'] },
  strings: { beats: 4, bpm: 64, swing: 0.24, feel: 'late', songs: 'ballad', lead: 'guitar', second: 'guitar', chords: 'guitar', comp: 'laid', bass: 'long', beat: 'none', soft: 1.02, words: ['ひざかけ', '角砂糖', '荷物'] },
  slow: { beats: 4, bpm: 80, swing: 0.2, feel: 'late', songs: 'ballad', lead: 'epiano', second: 'vibes', chords: 'epiano', comp: 'laid', bass: 'long', beat: 'hush', soft: 0.86, words: ['湯気', '曇りガラス', '毛布'] },
  trio: { beats: 4, bpm: 80, swing: 0.3, feel: 'lazy', songs: 'cafe', lead: 'piano', second: 'vibes', chords: 'piano', comp: 'swing', bass: 'two', beat: 'brush', soft: 0.8, words: ['窓側', '二杯め', '通路'] },
  waltz: { beats: 3, bpm: 72, swing: 0.16, feel: 'calm', songs: 'jazz', lead: 'piano', second: 'vibes', chords: 'guitar', comp: 'waltz', bass: 'waltz', beat: 'waltz', soft: 0.74, words: ['雲', 'スプーン', '小さい窓'] },
  // Only while the sign is off.
  rest: { beats: 4, bpm: 128, swing: 0, feel: 'lazy', songs: 'cafe', lead: 'flute', second: 'guitar', chords: 'guitar', comp: 'bossa', bass: 'bossa', beat: 'bossa', soft: 0.68, words: ['背のび', '滑走路', 'おかわり'] },
} as const satisfies Record<string, Band>;
export type CafeBand = keyof typeof CAFE_BANDS;
const DAY_RECORDS: readonly CafeBand[] = ['ballad', 'trio', 'strings', 'slow', 'solo', 'waltz', 'ballad', 'strings', 'slow', 'solo'];
/** After ten the drummer has gone home, or plays as if. */
const NIGHT_RECORDS: readonly CafeBand[] = ['solo', 'ballad', 'strings', 'slow'];

/** A side of a record: four slots, or the three of the rest. */
export interface Side {
  id: number;
  band: CafeBand;
  /** Which slot of it this is, and of how many. */
  at: number;
  slots: number;
}
export function sideAt(n: number): Side {
  const i = mod(n, HALF);
  const half = Math.floor(n / HALF);
  const id = half * 4 + Math.min(3, Math.floor(i / 4));
  if (i >= SEATED) return { id, band: 'rest', at: i - SEATED, slots: HALF - SEATED };
  const hour = mod(Math.floor(n / 30), 24);
  const pool = hour >= 22 || hour < 6 ? NIGHT_RECORDS : DAY_RECORDS;
  // Counted without the rests, so that neighbours differ.
  return { id, band: pool[mod(half * 3 + Math.floor(i / 4), pool.length)], at: i % 4, slots: 4 };
}
export const sideTitle = ({ id, band }: Side, things: readonly string[]): string => {
  const words = CAFE_BANDS[band].words;
  return `${deal(things, 13, id)}と${deal(words, 14, Math.floor(id / 4))}`;
};

type Part = 'open' | 'a' | 'end' | 'b';
/** An opening, the tune, rounds of solos, and the tune again; always a whole number of slots long. */
export function partsOf(count: number): { part: Part; round: number }[] {
  const out: { part: Part; round: number }[] = [{ part: 'open', round: -1 }, ...(['a', 'b', 'end'] as const).map((part) => ({ part, round: 0 }))];
  for (let round = 1; out.length < count; round++) for (const part of ['a', 'end', 'b', 'end'] as const) out.push({ part, round });
  return out;
}

const LEAD = 0.36;
const COMP = 0.17;
const BASS = 0.42;

/** All notes of slot `n`, in seconds from its start. */
export function cafeNotes(n: number): MusicNote[] {
  const side = sideAt(n);
  const band: Band = CAFE_BANDS[side.band];
  const per = band.beats * 2;
  const eighth = 60 / band.bpm / 2;
  const partLen = 8 * per * eighth;
  const inSlot = Math.round(SLOT_LEN / partLen);
  const parts = partsOf(inSlot * side.slots);
  const rounds = parts[parts.length - 1].round;

  const rng = mulberry(side.id * 48271 + 29);
  const written: Song = SONGS[band.songs][Math.floor(rng() * SONGS[band.songs].length)];
  const up = Math.floor(rng() * 8) - 4;
  const song = { home: mod(written.home + up, 12), a: moveRound(written.a, up), end: moveRound(written.end, up), b: moveRound(written.b, up) };
  const lastOf = (r: Round) => r[7][r[7].length - 1];
  const compose = (part: 'a' | 'end' | 'b', player: Player, seed: number, again?: readonly Sung[]) =>
    writeMelody({
      perBar: per as 6 | 8, feel: band.feel, round: song[part], voice: RANGE[player], rng: mulberry(seed), lift: part === 'b' ? 2 : 0,
      close: part === 'end' ? [song.home, lastOf(song.end).tones[1]] : lastOf(song[part]).tones.slice(0, 3), ...(again && { again }),
    });
  const seedOf = (k: number) => side.id * 1009 + k * 131;
  const themeA = compose('a', band.lead, seedOf(1));
  const theme = { a: themeA, end: compose('end', band.lead, seedOf(2), themeA), b: compose('b', band.lead, seedOf(3)) };

  const out: MusicNote[] = [];
  for (let k = 0; k < inSlot; k++) {
    const p = side.at * inSlot + k;
    const { part, round } = parts[p];
    const loose = mulberry(seedOf(1000 + p));
    const from = k * partLen;
    const clock = (e: number) => from + (e + (Math.floor(e) % 2 === 1 && e === Math.floor(e) ? band.swing : 0)) * eighth;
    const put = (inst: Inst, e: number, len: number, key: number, gain: number, wide = 0.014) =>
      out.push({ at: Math.max(0, clock(e) + (loose() - 0.35) * wide), len: Math.max(0.05, len * eighth), key, gain: gain * (band.soft ?? 1) * (0.86 + loose() * 0.28), inst });
    const chords = part === 'open' ? song.a : song[part];
    const final = p === parts.length - 1;
    let held: number[] | undefined;
    let low = 40;

    for (let b = 0; b < 8; b++) {
      // The opening leaves the owner time to speak; the end leaves the last chord time to ring.
      if (part === 'open' && b < 4) continue;
      if (final && b === 7) continue;
      const e = b * per;
      const chord = chordAt(chords, e, per);
      const later = chordAt(chords, e + (per === 6 ? 4 : 4), per);
      const v1 = voicing(chord, held, 59);
      const v2 = later === chord ? v1 : voicing(later, v1, 59);
      held = v2;
      low = nearest(chord.bass, Math.min(44, Math.max(35, low)));
      if (low < 31) low += 12;
      if (final && b === 6) {
        [low, ...v1, nearest(song.home, 74)].forEach((key, i) => put(i ? band.chords : 'bass', i * 0.2, per * 1.6, key, i ? COMP * 1.1 : BASS));
        continue;
      }
      const next = chordAt(chords, b === 7 ? 0 : e + per, per);
      accompany(put, band, { e, b, chord, later, v1, v2, low, next, thin: part === 'open' });
    }

    if (part === 'open') continue;
    const themed = round === 0 || round === rounds;
    // Solos: the second player, the first, and in every third round nobody, except for a few notes after the middle.
    const nobody = !themed && round % 3 === 0;
    const loud = band.beats === 3 ? 1.25 : 1;
    const player = themed || round % 3 === 2 ? band.lead : band.second;
    if (!themed && (nobody ? part !== 'b' : loose() < 0.25)) continue;
    const melody = themed ? theme[part] : compose(part, player, seedOf(10 + p));
    const top = Math.max(...melody.map((m) => m.key));
    for (const m of melody) {
      if (final && m.at >= 6 * per) continue;
      const weight = m.key === top ? 1.06 : m.at % per === 0 ? 1.02 : m.at % 2 ? 0.86 : 0.94;
      put(player, m.at, m.len * 0.96, m.key, LEAD * loud * weight * (themed ? 1 : 0.9), 0.024);
    }
  }
  return out.filter((x) => x.at < SLOT_LEN).sort((a, b) => a.at - b.at);
}

interface Bar { e: number; b: number; chord: Chord; later: Chord; v1: number[]; v2: number[]; low: number; next: Chord; thin: boolean }
function accompany(put: (inst: Inst, e: number, len: number, key: number, gain: number, wide?: number) => void, band: Band, { e, b, chord, later, v1, v2, low, next, thin }: Bar) {
  const odd = b % 2;
  const hit = (i: number, len: number, gain: number) => (i >= 4 ? v2 : v1).forEach((k, j) => put(band.chords, e + i + j * 0.03, len, k, gain * COMP));
  const lowLater = nearest(later === chord ? chord.tones[2] : later.bass, low);
  const bass = (i: number, len: number, key: number, gain = 1) => put('bass', e + i, len, key < 29 ? key + 12 : key, BASS * gain, 0.008);
  const drum = (inst: Drum, i: number, gain: number) => put(inst, e + i, 0.2, 0, gain, 0.01);

  if (band.comp === 'swing') (odd ? [3] : [0, 3]).forEach((i) => hit(i, i ? 1.8 : 2.6, i ? 0.9 : 1));
  if (band.comp === 'bossa') (odd ? [1, 4, 6] : [0, 3, 6]).forEach((i) => hit(i, 1.7, i ? 0.92 : 1.05));
  if (band.comp === 'held') {
    hit(0, 4, 1.1);
    if (later !== chord || odd) hit(4, 3.6, 0.85);
  }
  if (band.comp === 'laid') {
    // Put down once and left alone; the hand rolls it from below, and only a change of chord moves it again.
    v1.forEach((k, j) => put(band.chords, e + j * 0.09, later === chord ? 7 : 3.8, k, 0.95 * COMP));
    if (band.bass === 'none') put(band.chords, e, 6.5, nearest(chord.bass, 43), 1.15 * COMP);
    if (later !== chord) hit(4, 3.6, 0.8);
    else if (odd) put(band.chords, e + 5, 2.6, v1[1] + (v1[1] + 12 <= 72 ? 12 : 0), 0.5 * COMP);
  }
  if (band.comp === 'waltz') {
    hit(2, 1.8, 1.5);
    if (odd) hit(4, 1.5, 1.2);
  }
  if (band.comp === 'pick') {
    const root = nearest(chord.bass, 45);
    const other = nearest(later === chord ? chord.tones[2] : later.bass, 48);
    const fingers = odd ? [-1, 1, 0, 2, -2, 1, 2, 0] : [-1, 0, 1, 2, -2, 1, 0, 2];
    fingers.forEach((f, i) => put(band.chords, e + i, f < 0 ? 4 : 3, f === -1 ? root : f === -2 ? other : (i >= 4 ? v2 : v1)[f], f < 0 ? 0.26 : i % 2 ? 0.14 : 0.18));
  }

  if (band.bass === 'two') {
    bass(0, 3.7, low);
    bass(4, odd ? 2.8 : 3.6, lowLater, 0.86);
    if (odd && !thin) bass(7, 0.9, nearest(next.bass, low) + (next.bass % 2 ? -1 : 2), 0.5);
  }
  if (band.bass === 'long') {
    bass(0, later === chord ? 6.6 : 3.8, low, 0.92);
    if (later !== chord) bass(4, 3.5, lowLater, 0.74);
    else if (odd && !thin) bass(6, 1.7, lowLater, 0.5);
  }
  if (band.bass === 'waltz') {
    bass(0, 3.8, low);
    if (odd) bass(4, 1.7, lowLater, 0.7);
  }
  if (band.bass === 'bossa') {
    bass(0, 2.8, low);
    bass(3, 0.9, lowLater, 0.55);
    bass(4, 2.8, lowLater, 0.88);
  }

  if (thin || band.beat === 'none') return;
  if (band.beat === 'brush') {
    [0, 4].forEach((i) => drum('swish', i, 0.075));
    [2, 6].forEach((i) => drum('hat', i, 0.07));
    [0, 3, 4, 7].forEach((i) => drum('brush', i, i % 2 ? 0.028 : 0.045));
  }
  if (band.beat === 'bossa') {
    for (let i = 0; i < 8; i++) drum('shaker', i, i % 2 ? 0.03 : 0.055);
    (odd ? [2, 5] : [0, 3, 6]).forEach((i) => drum('rim', i, 0.055));
    [0, 4].forEach((i) => drum('kick', i, 0.11));
  }
  if (band.beat === 'slow') {
    drum('kick', 0, 0.2);
    if (odd) drum('kick', 5, 0.12);
    [2, 6].forEach((i) => drum('brush', i, 0.085));
    for (let i = 0; i < 8; i++) drum('shaker', i, i % 2 ? 0.022 : 0.04);
  }
  if (band.beat === 'hush') {
    // The brush lies on the skin and goes round; nothing is hit.
    [0, 4].forEach((i) => drum('swish', i, i ? 0.034 : 0.044));
    if (odd) drum('brush', 6, 0.02);
  }
  if (band.beat === 'waltz') {
    drum('swish', 0, 0.07);
    [2, 4].forEach((i) => drum('brush', i, 0.04));
  }
}

// ---- The room ----

/** Cups, pencils, the needle, and what the weather does to a round roof. */
export function cafeNoises(n: number, sky: Sky): Noise[] {
  const r = mulberry(n * 37 + 11);
  const out: Noise[] = [];
  const add = (x: Partial<Noise> & Pick<Noise, 'at' | 'len' | 'from' | 'gain'>) => {
    if (x.at >= 0 && x.at < SLOT_LEN) out.push({ kind: 'hiss', to: x.from, rise: 0.004, side: 0, far: 0.35, ...x });
  };
  const bed = (from: number, gain: number, wander: number, q: number) => {
    for (let at = 0; at < SLOT_LEN; at += 4) add({ at, len: 7.6, rise: 3.6, from: from * (1 + (r() - 0.5) * wander), gain: gain * (0.8 + r() * 0.4), side: (r() - 0.5) * 0.8, far: 0.2, q });
  };
  bed(230, 0.05, 0.4, 0.5);
  if (sky === 'rain') bed(1500, 0.05, 0.3, 0.5);
  if (sky === 'wind') bed(420, 0.12, 1, 1.2);

  const { seated } = cafeAt(n);
  const now = (apart: number, make: (at: number, side: number) => void) => {
    for (let at = r() * apart; at < SLOT_LEN - 3; at += apart * (0.4 + r() * 1.2)) make(at, r() * 1.6 - 0.8);
  };
  // The needle in the groove
  now(1.6, (at) => add({ at, len: 0.012, from: 2600 + r() * 2600, gain: 0.02 + r() * 0.03, side: r() * 0.4 - 0.2, far: 0.1, q: 1.2 }));
  // A cup back on its saucer: two small notes of china
  now(seated ? 34 : 13, (at, side) => [1, 1.52].forEach((k, i) => add({ at: at + i * 0.045, len: 0.16, kind: 'tone', from: (2100 + r() * 300) * k, to: 2080 * k, gain: 0.018 / (i + 1), side, far: 0.5 })));
  // A pencil: short strokes of paper
  if (seated) now(23, (at, side) => { for (let i = 0; i < 5 + r() * 7; i++) add({ at: at + i * 0.17 + r() * 0.05, len: 0.09, rise: 0.03, from: 3300 + r() * 900, to: 2600, gain: 0.022, side, far: 0.3, q: 1.4 }); });
  // Somebody turns a page
  if (seated) now(48, (at, side) => add({ at, len: 0.42, rise: 0.2, from: 1700, to: 4200, gain: 0.05, side, far: 0.4, q: 0.9 }));
  if (!seated) {
    // Coffee goes into a cup, and the cup gets higher in pitch as it fills
    now(31, (at, side) => { for (let i = 0; i < 26; i++) add({ at: at + i * 0.1, len: 0.1, rise: 0.02, kind: i % 2 ? 'tone' : 'hiss', from: 420 + i * 22 + r() * 90, to: 520 + i * 24, gain: i % 2 ? 0.012 : 0.05, side, far: 0.3, q: 1.6 }); });
    // Steps along the aisle
    now(24, (at, side) => { for (let i = 0; i < 6; i++) add({ at: at + i * 0.55, len: 0.12, from: 170, to: 90, gain: 0.16, side: side * (1 - i / 3), far: 0.5, q: 1.4 }); });
  }
  return out.sort((a, b) => a.at - b.at);
}

