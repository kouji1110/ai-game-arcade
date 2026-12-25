/**
 * Writes one tune from a seed, for one of the twelve little bands of the town: the last word of its
 * title (ワルツ, 行進曲, 子守歌 …) says who plays and how. An opening, a melody, its answer, a middle
 * part, the melody once more with everybody, and an end that slows down exactly when time is up.
 */
import { SONGS, chordOf, type Chord, type Round, type Song } from './harmony';
import { chordAt, writeMelody, type Feel, type Rng, type Sung, type Voice } from './melody';
import { mulberry } from './rng';
import { BAR, INTRO, RING as SONG_RING, SONG_TITLE, TUNE as SONG, VERSE, versesIn } from './song';
import type { Tune } from './schedule';
import type { Mood } from './town';

export type Player = 'piano' | 'guitar' | 'vibes' | 'box' | 'marimba' | 'accordion' | 'clarinet' | 'flute' | 'melodica' | 'strings' | 'bass' | 'epiano' | 'mochi';
export type Drum = 'kick' | 'brush' | 'swish' | 'shaker' | 'rim' | 'hat';
export type Inst = Player | Drum | 'thump';
export interface MusicNote {
  /** Seconds from the start of the tune. */
  at: number;
  len: number;
  /** MIDI number; the drums ignore it. */
  key: number;
  /** A blown or pulled note may slide to `key` from here. */
  from?: number;
  gain: number;
  inst: Inst;
}

type Comp = 'pick' | 'waltz' | 'roll' | 'swing' | 'bossa' | 'march';
type Beat = 'none' | 'soft' | 'swing' | 'bossa' | 'march' | 'waltz';
interface Band {
  beats: 3 | 4;
  bpm: readonly [number, number];
  /** How late the second eighth of a beat comes, in eighths (a third is a triplet). */
  swing: number;
  feel: Feel;
  songs: keyof typeof SONGS;
  /** Who has the tune, and who answers: one of these pairs. */
  leads: readonly (readonly [Player, Player])[];
  chords: Player;
  comp: Comp;
  bass: 'none' | 'root' | 'walk' | 'bossa';
  beat: Beat;
  /** Holds long notes under the last time round. */
  under?: Player;
}

export const BANDS: Record<string, Band> = {
  子守歌: { beats: 3, bpm: [84, 96], swing: 0, feel: 'calm', songs: 'folk', leads: [['box', 'flute'], ['flute', 'box']], chords: 'guitar', comp: 'pick', bass: 'none', beat: 'none', under: 'strings' },
  ひとりごと: { beats: 4, bpm: [66, 76], swing: 0, feel: 'calm', songs: 'minor', leads: [['piano', 'piano']], chords: 'piano', comp: 'roll', bass: 'none', beat: 'none' },
  おやすみ: { beats: 4, bpm: [66, 78], swing: 0, feel: 'calm', songs: 'folk', leads: [['vibes', 'guitar'], ['clarinet', 'vibes']], chords: 'guitar', comp: 'pick', bass: 'root', beat: 'none', under: 'strings' },
  夜ふけ: { beats: 4, bpm: [72, 84], swing: 0.3, feel: 'lazy', songs: 'blue', leads: [['vibes', 'piano'], ['clarinet', 'piano']], chords: 'piano', comp: 'swing', bass: 'walk', beat: 'swing' },
  ワルツ: { beats: 3, bpm: [132, 156], swing: 0, feel: 'lively', songs: 'folk', leads: [['accordion', 'clarinet'], ['clarinet', 'accordion']], chords: 'guitar', comp: 'waltz', bass: 'root', beat: 'waltz', under: 'strings' },
  朝ごはん: { beats: 4, bpm: [96, 112], swing: 0, feel: 'lively', songs: 'folk', leads: [['flute', 'box'], ['melodica', 'box']], chords: 'guitar', comp: 'pick', bass: 'root', beat: 'soft' },
  あくび: { beats: 3, bpm: [96, 108], swing: 0.2, feel: 'lazy', songs: 'jazz', leads: [['clarinet', 'piano'], ['melodica', 'piano']], chords: 'piano', comp: 'waltz', bass: 'root', beat: 'waltz' },
  体操: { beats: 4, bpm: [108, 122], swing: 0, feel: 'lively', songs: 'march', leads: [['piano', 'flute'], ['flute', 'piano']], chords: 'piano', comp: 'march', bass: 'root', beat: 'soft' },
  行進曲: { beats: 4, bpm: [106, 118], swing: 0.16, feel: 'lively', songs: 'march', leads: [['clarinet', 'flute'], ['melodica', 'clarinet'], ['flute', 'accordion']], chords: 'accordion', comp: 'march', bass: 'root', beat: 'march' },
  ひるやすみ: { beats: 4, bpm: [116, 130], swing: 0, feel: 'lazy', songs: 'jazz', leads: [['flute', 'vibes'], ['vibes', 'flute']], chords: 'guitar', comp: 'bossa', bass: 'bossa', beat: 'bossa' },
  言いわけ: { beats: 4, bpm: [104, 120], swing: 0.28, feel: 'lively', songs: 'minor', leads: [['clarinet', 'marimba'], ['marimba', 'clarinet']], chords: 'marimba', comp: 'march', bass: 'root', beat: 'soft' },
  用事: { beats: 4, bpm: [118, 132], swing: 0, feel: 'lively', songs: 'folk', leads: [['marimba', 'melodica'], ['melodica', 'marimba']], chords: 'guitar', comp: 'bossa', bass: 'root', beat: 'bossa' },
  帰り道: { beats: 4, bpm: [82, 94], swing: 0.12, feel: 'calm', songs: 'folk', leads: [['melodica', 'guitar'], ['clarinet', 'guitar']], chords: 'guitar', comp: 'pick', bass: 'root', beat: 'soft', under: 'strings' },
  ためいき: { beats: 4, bpm: [76, 88], swing: 0, feel: 'lazy', songs: 'blue', leads: [['clarinet', 'vibes'], ['flute', 'piano']], chords: 'guitar', comp: 'bossa', bass: 'bossa', beat: 'bossa' },
  夕方: { beats: 3, bpm: [104, 120], swing: 0, feel: 'calm', songs: 'minor', leads: [['accordion', 'guitar'], ['accordion', 'clarinet']], chords: 'guitar', comp: 'waltz', bass: 'root', beat: 'none', under: 'strings' },
  続き: { beats: 4, bpm: [112, 128], swing: 0.32, feel: 'lazy', songs: 'jazz', leads: [['vibes', 'piano'], ['piano', 'vibes'], ['clarinet', 'piano']], chords: 'piano', comp: 'swing', bass: 'walk', beat: 'swing' },
};
/** For a tune without a title (an episode on its own page). */
const USUAL: Record<Mood, string> = { night: 'おやすみ', morning: '朝ごはん', day: 'ひるやすみ', evening: '帰り道' };

type Asked = Pick<Tune, 'len' | 'mood' | 'seed'> & Partial<Pick<Tune, 'title'>>;
export const bandOf = (tune: Omit<Asked, 'len'>): Band => BANDS[tune.title?.split('の').pop() ?? ''] ?? BANDS[USUAL[tune.mood]];

export const RANGE: Record<Player, Voice> = {
  piano: { low: 67, high: 84 }, guitar: { low: 60, high: 77 }, vibes: { low: 65, high: 82 }, box: { low: 74, high: 91 },
  marimba: { low: 65, high: 82 }, accordion: { low: 65, high: 82 }, clarinet: { low: 60, high: 78 }, flute: { low: 70, high: 87 },
  melodica: { low: 65, high: 81 }, strings: { low: 58, high: 74 }, bass: { low: 31, high: 48 }, epiano: { low: 63, high: 80 },
  mochi: { low: 36, high: 96 },
};
const NAMES: Record<Player, string> = {
  piano: 'ピアノ', guitar: 'ギター', vibes: 'ビブラフォン', box: 'オルゴール', marimba: 'マリンバ', accordion: 'アコーディオン',
  clarinet: 'クラリネット', flute: 'フルート', melodica: '鍵盤ハーモニカ', strings: '弦', bass: 'ベース', epiano: '電気ピアノ', mochi: 'もち',
};

const mod = (n: number) => ((n % 12) + 12) % 12;
const moveChord = (c: Chord, up: number): Chord => ({ tones: c.tones.map((t) => mod(t + up)), bass: mod(c.bass + up), scale: c.scale.map((t) => mod(t + up)) });
export const moveRound = (r: Round, up: number): Round => r.map((bar) => bar.map((c) => moveChord(c, up)));
/** The key of pitch class `pc` that lies closest to `near`. */
export const nearest = (pc: number, near: number) => {
  const d = mod(pc - near);
  return near + (d > 6 ? d - 12 : d);
};

/** Three notes of the chord, moved as little as possible from the ones before. */
export function voicing(chord: Chord, last: readonly number[] | undefined, middle: number): number[] {
  // With a seventh the root is left to the bass.
  const tones = chord.tones.length > 3 ? chord.tones.slice(1) : chord.tones;
  let best: number[] = [];
  let least = Infinity;
  for (let low = middle - 9; low <= middle + 3; low++) {
    if (!tones.includes(mod(low))) continue;
    const keys = [low];
    while (keys.length < tones.length) {
      let k = keys[keys.length - 1] + 1;
      while (!tones.includes(mod(k))) k++;
      keys.push(k);
    }
    const cost = keys.reduce((sum, k, i) => sum + Math.abs(k - (last?.[i] ?? middle - 4 + i * 4)), 0) + Math.abs(keys[1] - middle) * 0.4;
    if (cost < least) {
      least = cost;
      best = keys;
    }
  }
  return best;
}

type Part = 'open' | 'a' | 'end' | 'b' | 'close';
interface Shape {
  bars: number;
  parts: { part: Part; bars: number }[];
}
/** Which parts, in bars, for a tune of about so many. */
function shapes(): Shape[] {
  const forms: Part[][] = [['end'], ['a', 'end'], ['a', 'b', 'end'], ['a', 'end', 'b', 'end'], ['a', 'end', 'b', 'end', 'end'], ['a', 'end', 'b', 'end', 'b', 'end'], ['a', 'end', 'a', 'end', 'b', 'end', 'end'], ['a', 'end', 'b', 'end', 'a', 'b', 'end', 'end'], ['a', 'end', 'a', 'end', 'b', 'end', 'b', 'end', 'end'], ['a', 'end', 'b', 'end', 'a', 'end', 'b', 'end', 'b', 'end', 'end']];
  const out: Shape[] = [];
  for (const form of forms) for (const open of [2, 4]) {
    out.push({ bars: open + form.length * 8 + 1, parts: [{ part: 'open', bars: open }, ...form.map((part) => ({ part, bars: 8 })), { part: 'close', bars: 1 }] });
  }
  // Hardly any time: only the last half of the tune.
  out.push({ bars: 5, parts: [{ part: 'end', bars: 4 }, { part: 'close', bars: 1 }] }, { bars: 3, parts: [{ part: 'end', bars: 2 }, { part: 'close', bars: 1 }] });
  return out;
}
const SHAPES = shapes();
/** The last two bars slow down by this much. */
const SLOWING = [1.08, 1.24];
/** What rings on after the last chord. */
const RING = 2.6;

/** Who has the tune of 「町の歌」 in each verse, and how many octaves up it lies for them. */
const SINGERS: readonly (readonly [Player, number])[] = [['clarinet', 0], ['flute', 1], ['accordion', 0]];

/** 「町の歌」 is not composed: the same notes every time, only the players' hands differ a little. */
function writeSong(tune: Asked): MusicNote[] {
  const rng = mulberry(tune.seed * 48271 + 11);
  const notes: MusicNote[] = [];
  const eighth = BAR / 8;
  const put = (inst: Inst, e: number, len: number, key: number, gain: number) =>
    notes.push({ at: Math.max(0, e * eighth + (rng() - 0.35) * 0.01), len: len * eighth, key, gain: gain * (0.92 + rng() * 0.16), inst });
  let held: number[] | undefined;

  const phraseAt = (p: number, e: number, singer: Player, up: number, full: number) => {
    const { keys, beats, chords } = SONG[p]!;
    let at = e;
    keys.forEach((key, i) => {
      put(singer, at, beats[i]! * 0.93, key + 12 * up, LEAD * (at % 8 ? 0.98 : 1.1));
      at += beats[i]!;
    });
    chords.forEach((bar, b) => {
      const [one, two = one] = bar.split(',').map(chordOf);
      const start = e + b * 8;
      [one, two].forEach((chord, half) => {
        held = voicing(chord!, held, 60);
        const root = nearest(chord!.bass, 40);
        put('bass', start + half * 4, 2.6, root, BASS * full);
        for (const k of held) put('guitar', start + half * 4 + 2, 1.4, k, COMP * full);
        // The refrain is where everybody comes in.
        if (p >= 4) for (const k of held.slice(1)) put('strings', start + half * 4, 4, k, 0.08);
      });
      put('kick', start, 0.2, 0, 0.22 * full);
      for (const i of [2, 6]) put('brush', start + i, 0.2, 0, 0.12 * full);
      if (p >= 4) for (let i = 1; i < 8; i += 2) put('shaker', start + i, 0.2, 0, 0.07);
    });
  };

  // The band plays the last line first, so that one knows the note to begin on.
  phraseAt(SONG.length - 1, 0, 'vibes', 0, 0.75);
  const verses = versesIn(tune.len);
  for (let v = 0; v < verses; v++) {
    const [singer, up] = SINGERS[v]!;
    SONG.forEach((_, p) => phraseAt(p, (INTRO + v * VERSE + p * 2) * 8, singer, up, p >= 4 || v ? 1 : 0.85));
  }
  const end = (INTRO + verses * VERSE) * 8;
  [48, 60, 64, 67, 72].forEach((key, i) => notes.push({ at: end * eighth + i * 0.055, len: SONG_RING - 0.4, key, gain: i ? 0.3 : 0.4, inst: i ? 'guitar' : 'bass' }));
  return notes.filter((n) => n.at < tune.len - 0.4).sort((x, y) => x.at - y.at);
}

export function writeTune(tune: Asked): MusicNote[] {
  if (tune.title === SONG_TITLE) return writeSong(tune);
  const rng = mulberry(tune.seed * 48271 + 11);
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rng() * list.length)];
  const band = bandOf(tune);
  const per = band.beats * 2;
  const middle = (band.bpm[0] + band.bpm[1]) / 2;
  const slower = SLOWING[0] + SLOWING[1] - 2;
  /** The bar that makes this shape end when it should, and how far that is from the band's own pace. */
  const paceOf = (s: Shape) => ((tune.len - RING) / (s.bars - 1 + slower));
  const shape = SHAPES.reduce((a, b) => {
    const off = (s: Shape) => {
      const bpm = (60 * band.beats) / paceOf(s);
      return Math.max(bpm / middle, middle / bpm);
    };
    return off(b) < off(a) ? b : a;
  });
  const bar = paceOf(shape);
  const eighth = bar / per;

  const written: Song = pick(SONGS[band.songs]);
  const up = Math.floor(rng() * 9) - 4;
  const song = { home: mod(written.home + up), a: moveRound(written.a, up), end: moveRound(written.end, up), b: moveRound(written.b, up) };
  const [lead, second] = pick(band.leads);
  const third = song.end[7][0].tones[1];

  const compose = (round: Round, close: readonly number[], again?: readonly Sung[], lift = 0): Sung[] =>
    writeMelody({ perBar: per as 6 | 8, feel: band.feel, round, voice: RANGE[lead], rng, close, lift, ...(again && { again }) });
  const lastOf = (r: Round) => r[7][r[7].length - 1];
  const tuneA = compose(song.a, lastOf(song.a).tones.slice(0, 3));
  const tuneEnd = compose(song.end, [song.home, third], tuneA);
  const tuneB = compose(song.b, lastOf(song.b).tones.slice(1), undefined, 2);

  const notes: MusicNote[] = [];
  /** Seconds of an eighth counted from the start; the last bars (before the close) take longer. */
  const slowFrom = (shape.bars - 3) * per;
  const clock = (e: number) => {
    const whole = Math.floor(e);
    let t = e + (whole % 2 === 1 && e === whole ? band.swing : 0);
    if (t > slowFrom) t += Math.min(t - slowFrom, per) * (SLOWING[0] - 1);
    if (e > slowFrom + per) t += (Math.min(e, slowFrom + 2 * per) - slowFrom - per) * (SLOWING[1] - 1);
    return t * eighth;
  };
  /** Nobody plays exactly together, nor two notes equally loud. */
  const put = (inst: Inst, e: number, len: number, key: number, gain: number, loose = 0.011) => {
    const at = Math.max(0, clock(e) + (rng() - 0.35) * loose);
    notes.push({ at, len: Math.max(0.05, len * eighth), key, gain: gain * (0.88 + rng() * 0.24), inst });
  };

  let held: number[] | undefined;
  let low = 40;
  const total = shape.parts.length;
  let barsGone = 0;
  let times = 0;
  shape.parts.forEach(({ part, bars }, p) => {
    if (part === 'close') return;
    const start = barsGone * per;
    barsGone += bars;
    const final = p === total - 2;
    const opening = part === 'open';
    if (!opening) times++;
    const short = !opening && bars < 8;
    // The opening is the round's own last bars, so that it leads into the tune.
    const full = opening ? song.a : song[part];
    const skip = opening || short ? 8 - bars : 0;
    const force = opening ? 0.72 : final ? 1.06 : part === 'b' ? 0.94 : times === 1 ? 0.88 : 1;
    const thin = !opening && times === 1 && total > 5;
    const melody = opening ? [] : part === 'a' ? tuneA : part === 'b' ? tuneB : tuneEnd;

    for (let b = 0; b < bars; b++) {
      const e = start + b * per;
      const inRound = (b + skip) * per;
      const next = chordAt(full, inRound + per >= 8 * per ? 0 : inRound + per, per);
      accompany(e, inRound, full, next, force, thin, opening);
    }

    // The tune, and in the middle part its answerer takes it over.
    const singer = part === 'b' && second !== lead ? second : lead;
    const shift = singer === lead ? 0 : 12 * Math.round((mid(RANGE[singer]) - mid(RANGE[lead])) / 12);
    const top = Math.max(...melody.map((n) => n.key));
    for (const n of melody) {
      if (n.at < skip * per) continue;
      const e = start + n.at - skip * per;
      const weight = n.key === top ? 1.1 : n.at % per === 0 ? 1.04 : n.at % 2 ? 0.86 : 0.95;
      const legato = singer === 'marimba' ? 0.7 : 0.96;
      put(singer, e, n.len * legato, n.key + shift, LEAD * weight * force, 0.018);
      // The last time round somebody sings along underneath.
      if (final && singer !== second && n.len >= 2 && total > 4) {
        const tones = chordAt(full, n.at, per).tones;
        let k = n.key - 3;
        while (!tones.includes(mod(k))) k--;
        put(second, e, n.len * 0.9, k + (second === 'box' ? 12 : 0), LEAD * 0.42, 0.02);
      }
    }
    // Where the tune takes a breath, the other one answers.
    if (!opening && !final && times > 1) {
      melody.forEach((n, i) => {
        const from = n.at + n.len;
        const until = melody[i + 1]?.at ?? 8 * per;
        const still = n.len >= 6 ? n.at + 3 : from;
        if (n.at < skip * per || until - still < 3 || rng() < 0.3) return;
        const tones = chordAt(full, still, per).tones;
        let k = nearest(tones[0], mid(RANGE[second]) - 3);
        for (let j = 0; j < Math.min(3, until - still - 1); j++) {
          put(second === singer ? band.chords : second, start - skip * per + still + j, 1.6, k, LEAD * 0.36, 0.02);
          do k++; while (!tones.includes(mod(k)));
        }
      });
    }
  });

  // The last chord, rolled from the bottom and left to ring.
  const home = song.end[7][0];
  const at = clock((shape.bars - 1) * per);
  const roll = [nearest(home.bass, 40), ...voicing({ ...home, tones: home.tones }, held, 60), nearest(song.home, 76)];
  const ringer: Player = ['guitar', 'piano', 'marimba'].includes(band.chords) ? band.chords : 'piano';
  roll.forEach((key, i) => notes.push({ at: at + i * 0.055, len: 2.2, key, gain: i ? 0.3 : 0.38, inst: i ? ringer : band.bass === 'none' ? ringer : 'bass' }));
  if (band.under) notes.push({ at, len: 1.7, key: nearest(third, 64), gain: 0.16, inst: band.under });
  return notes.filter((n) => n.at < tune.len - 0.4).sort((x, y) => x.at - y.at);

  /** One bar of chords, bass and drums. */
  function accompany(e: number, inRound: number, round: Round, next: Chord, force: number, thin: boolean, opening: boolean) {
    const chord = chordAt(round, inRound, per);
    const later = chordAt(round, inRound + 4, per);
    const odd = (inRound / per) % 2;
    const v1 = voicing(chord, held, 60);
    const v2 = later === chord ? v1 : voicing(later, v1, 60);
    held = v2;
    const now = (i: number) => (i >= 4 ? v2 : v1);
    const chords = (i: number, len: number, gain: number) => now(i).forEach((k, j) => put(band.chords, e + i, len, k, gain * COMP * force));

    low = nearest(chord.bass, Math.min(45, Math.max(35, low)));
    if (low < 31) low += 12;
    const lowLater = nearest(later === chord ? chord.tones[2] : later.bass, low);
    const bass = (i: number, len: number, key: number, gain = 1) => put('bass', e + i, len, key < 29 ? key + 12 : key, BASS * gain * force, 0.006);

    if (band.comp === 'pick') {
      // The thumb on the beat, the fingers between.
      const root = nearest(chord.bass, 45);
      const other = nearest(later === chord ? chord.tones[2] : later.bass, 48);
      const fingers = per === 6 ? [-1, 0, 1, 2, 1, 0] : odd ? [-1, 1, 0, 2, -2, 1, 2, 0] : [-1, 0, 1, 2, -2, 1, 0, 2];
      fingers.forEach((f, i) => put(band.chords, e + i, f < 0 ? 4 : 3, f === -1 ? root : f === -2 ? other : now(i)[f], (f < 0 ? 0.36 : i % 2 ? 0.2 : 0.25) * force));
    }
    if (band.comp === 'roll') {
      const root = nearest(chord.bass, 43);
      const wide = [root, nearest(chord.tones[2], root + 7), v1[0], v1[1], v1[2], v1[1]];
      wide.forEach((k, i) => (later === chord || i < 4) && put('piano', e + i, i ? 3 : 7, k, (i ? 0.17 : 0.3) * force, 0.02));
      if (later !== chord) [nearest(later.bass, 43), v2[0], v2[1], v2[2]].forEach((k, i) => put('piano', e + 4 + i, 3, k, (i ? 0.17 : 0.26) * force, 0.02));
    }
    if (band.comp === 'waltz') {
      chords(2, 1.3, 0.85);
      chords(4, 1.1, 0.72);
    }
    if (band.comp === 'march') {
      chords(2, 0.8, 0.8);
      chords(6, 0.8, 0.86);
      if (odd && !thin) chords(7, 0.6, 0.5);
    }
    if (band.comp === 'swing') {
      const hits = odd ? [3, 6] : [0, 3];
      hits.forEach((i) => chords(i, i === 0 ? 2.4 : 1.5, i % 2 ? 0.75 : 0.62));
    }
    if (band.comp === 'bossa') (odd ? [1, 4, 6] : [0, 3, 6]).forEach((i) => chords(i, 1.6, i ? 0.72 : 0.82));

    if (band.bass === 'root') {
      bass(0, per === 6 ? 3.4 : 3, low);
      if (per === 8) bass(4, 2.6, lowLater, 0.86);
      else if (later !== chord) bass(4, 1.6, lowLater, 0.8);
      // A step towards the next chord now and then.
      if (per === 8 && !thin && odd) bass(7, 0.9, nearest(next.bass, low) + (rng() < 0.5 ? -1 : 2), 0.6);
    }
    if (band.bass === 'walk') {
      const goal = nearest(next.bass, low);
      const walk = later === chord ? [low, nearest(chord.tones[1], low + 2), nearest(chord.tones[2], low + 4), goal + (goal > low ? -1 : 1)] : [low, nearest(chord.tones[2], low + 3), lowLater, goal + (goal > lowLater ? -1 : 1)];
      if (thin || opening) {
        bass(0, 3.6, walk[0]);
        bass(4, 3.2, walk[2], 0.9);
      } else walk.forEach((k, i) => bass(i * 2, 1.85, k, i % 2 ? 0.88 : 1));
    }
    if (band.bass === 'bossa') {
      bass(0, 2.8, low);
      bass(3, 0.9, lowLater, 0.62);
      bass(4, 2.8, lowLater, 0.9);
      bass(7, 0.9, nearest(next.bass, low), 0.62);
    }

    if (!opening && !thin && band.under && force > 1) now(0).slice(1).forEach((k) => put(band.under!, e, per * 1.02, k, 0.15 * force));
    drums(e, odd, thin || opening, force);
  }

  function drums(e: number, odd: number, thin: boolean, force: number) {
    const hit = (inst: Drum, i: number, gain: number) => put(inst, e + i, 0.2, 0, gain * force, 0.007);
    if (band.beat === 'none') return;
    if (thin) {
      if (band.beat === 'swing') [2, 6].forEach((i) => hit('hat', i, 0.12));
      if (band.beat === 'bossa') for (let i = 0; i < 8; i++) hit('shaker', i, i % 2 ? 0.05 : 0.09);
      return;
    }
    if (band.beat === 'soft') {
      hit('kick', 0, 0.3);
      if (odd) hit('kick', 5, 0.18);
      [2, 6].forEach((i) => hit('brush', i, 0.16));
      for (let i = 0; i < 8; i++) hit('shaker', i, i % 2 ? 0.06 : 0.1);
    }
    if (band.beat === 'waltz') {
      hit('kick', 0, 0.24);
      [2, 4].forEach((i) => hit('brush', i, i === 2 ? 0.12 : 0.09));
    }
    if (band.beat === 'swing') {
      // The brush goes round on the skin, and the cymbal says ting, ting-a-ting.
      [0, 4].forEach((i) => hit('swish', i, 0.13));
      [2, 6].forEach((i) => hit('hat', i, 0.15));
      [0, 2, 3, 4, 6, 7].forEach((i) => hit('brush', i, i % 2 ? 0.05 : 0.08));
      if (odd) hit('kick', 7, 0.1);
    }
    if (band.beat === 'bossa') {
      for (let i = 0; i < 8; i++) hit('shaker', i, i % 2 ? 0.06 : 0.11);
      (odd ? [2, 5] : [0, 3, 6]).forEach((i) => hit('rim', i, 0.14));
      [0, 4].forEach((i) => hit('kick', i, 0.2));
      [3, 7].forEach((i) => hit('kick', i, 0.1));
    }
    if (band.beat === 'march') {
      [0, 4].forEach((i) => hit('kick', i, 0.32));
      [2, 6].forEach((i) => hit('brush', i, 0.2));
      if (odd) [5, 7].forEach((i) => hit('brush', i, 0.1));
    }
  }
}

const mid = (v: Voice) => (v.low + v.high) / 2;
const LEAD = 0.5;
const COMP = 0.24;
const BASS = 0.5;

/** 「アコーディオン、ギター、ベース」: who is heard in it, the one with the tune first. */
export const playersOf = (tune: Asked): string => playersIn(writeTune(tune));
export function playersIn(notes: readonly MusicNote[]): string {
  const loud = new Map<Player, number>();
  for (const n of notes) if (n.inst in NAMES) loud.set(n.inst as Player, Math.max(loud.get(n.inst as Player) ?? 0, n.gain * (n.inst === 'bass' ? 0.1 : 1)));
  return [...loud].sort((a, b) => b[1] - a[1]).map(([p]) => NAMES[p]).join('、');
}
