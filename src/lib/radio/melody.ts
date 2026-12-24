/**
 * Writes a melody of eight bars over a round: an idea of two bars, the same idea once more a step
 * away, something else, and a close. The pitches are not drawn by lot: of all the ways through the
 * scale the one is taken that sings best (small steps, chord tones where the beat falls, a leap
 * answered by a step back, one highest place).
 */
import type { Chord, Round } from './harmony';

export interface Sung {
  /** Eighths from the start of the eight bars. */
  at: number;
  len: number;
  key: number;
}
export type Rng = () => number;

/** Two bars in eighths: x begins a note, - holds it, . rests. */
export const CELLS = {
  4: {
    calm: ['x---x-x-x-----..', 'x-xxx---x---....', '..x-x-x-x-------', 'x-----x-x-----..', 'x---x---x-x-x-..'],
    lively: ['x-xxx-x-x-xxx---', 'x-x-xxx-x---x-..', '.xxxx-x-x-----..', 'xxx-x-x-x-x-x...', 'x-x-x-xxx---x-..'],
    lazy: ['x--x--x-x-----..', 'x--x---xx-----..', '.x-xx--x--x-....', 'x--xx-x-------..', '..x--x-xx----...'],
    // Few notes and long breaths: 「喫茶」 late at night.
    late: ['x-----x-x-------', '..x---x---------', 'x---x-----......', '....x-x-x-------', 'x-------x---....'],
    close: ['x-x-x-x-x-------', 'x--xx-x-x-------', 'x-xxx---x-------'],
  },
  3: {
    calm: ['x---x-x-----', 'x---x-x---..', 'x-----x---x-', '..x-x-x-----'],
    lively: ['x-x-x-x---x-', 'x-xxx-x-----', '..x-x-x---x-', 'x-x-x-x-x-..'],
    late: ['x-----x-----', '..x---x-----', 'x---x-------'],
    lazy: ['x---x-x-----', '..x-x-x---x-', 'x-----x-x-..'],
    close: ['x-x-x-x-----', 'x---x-x-----'],
  },
} as const;
export type Feel = 'calm' | 'lively' | 'lazy' | 'late';

const mod = (n: number) => ((n % 12) + 12) % 12;
const readCell = (cell: string) => {
  const out: { at: number; len: number }[] = [];
  [...cell].forEach((c, i) => {
    if (c === 'x') out.push({ at: i, len: 1 });
    else if (c === '-') out[out.length - 1].len++;
  });
  return out;
};

export const chordAt = (round: Round, eighth: number, perBar: number): Chord => {
  const bar = round[Math.floor(eighth / perBar) % round.length];
  return bar.length > 1 && eighth % perBar >= (perBar === 6 ? 4 : perBar / 2) ? bar[1] : bar[0];
};

/** What moving by so many semitones costs. */
const LEAP = [0.9, 0.1, 0, 0.25, 0.3, 0.4, 5, 0.7, 1.4, 1.6, 6, 7, 1.6];
const leap = (n: number) => LEAP[Math.abs(n)] ?? 9;

interface Wish {
  at: number;
  len: number;
  chord: Chord;
  /** The pitch it would like to be, and how badly. */
  near: number;
  pull: number;
  /** Only these pitch classes, when it has to come to rest. */
  only?: readonly number[];
}

/** The cheapest way through all the wishes, from the note before (Viterbi). */
function sing(wishes: readonly Wish[], before: number | undefined, low: number, high: number): number[] {
  const strong = (w: Wish) => w.at % 4 === 0 || w.len >= 3;
  const cost = (w: Wish, key: number) => {
    const pc = mod(key);
    if (w.only && !w.only.includes(pc)) return 40;
    const place = w.chord.tones.indexOf(pc);
    const third = mod(w.chord.tones[1] + 1);
    // Just above the third of a chord that wants to stay open: it rubs, and more so the longer it lasts.
    const rub = place < 0 && pc === third && strong(w) ? 4 : 0;
    return (place >= 0 ? (place === 3 ? 0.25 : 0) : strong(w) ? 1.8 : 0.1) + rub + Math.abs(key - w.near) * w.pull;
  };
  const step = (from: Wish | undefined, a: number, to: Wish, b: number) => {
    const far = Math.abs(a - b) > 2;
    const loose = from && !from.chord.tones.includes(mod(a));
    return leap(a - b) + (far && loose ? 2.5 : 0) + (far && !to.chord.tones.includes(mod(b)) ? 1.5 : 0);
  };
  let paths: { cost: number; keys: number[] }[] = [];
  wishes.forEach((w, i) => {
    const next: typeof paths = [];
    for (let key = low; key <= high; key++) {
      if (!w.chord.scale.includes(mod(key))) continue;
      const here = cost(w, key);
      if (!i) {
        next.push({ cost: here + (before === undefined ? 0 : leap(before - key) * 0.6), keys: [key] });
        continue;
      }
      let best: (typeof paths)[number] | undefined;
      let least = Infinity;
      for (const p of paths) {
        const a = p.keys[p.keys.length - 1];
        const b = p.keys[p.keys.length - 2];
        // After a leap a melody likes to turn round; three of the same note in a row are dull.
        const turn = b === undefined ? 0 : (Math.abs(a - b) > 4 && (a - b) * (key - a) > 0 ? 1.6 : 0) + (a === b && a === key ? 2 : 0);
        const c = p.cost + step(wishes[i - 1], a, w, key) + turn;
        if (c < least) {
          least = c;
          best = p;
        }
      }
      if (best) next.push({ cost: least + here, keys: [...best.keys, key] });
    }
    paths = next;
  });
  return paths.reduce((a, b) => (b.cost < a.cost ? b : a)).keys;
}

export interface Voice {
  low: number;
  high: number;
}
export interface Plan {
  perBar: 6 | 8;
  feel: Feel;
  round: Round;
  voice: Voice;
  rng: Rng;
  /** Say this again: the same rhythm and, where the chords allow it, the same notes, for four bars. */
  again?: readonly Sung[];
  /** Pitch classes it may close on. */
  close: readonly number[];
  /** Semitones above the middle of the voice where this part likes to be. */
  lift?: number;
}

const pick = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)];

export function writeMelody(plan: Plan): Sung[] {
  const { perBar, feel, round, voice, rng, again, close } = plan;
  const cells = CELLS[perBar === 6 ? 3 : 4];
  const one = readCell(pick(cells[feel], rng));
  const two = readCell(pick(cells[feel].filter((c) => readCell(c).length !== one.length || c.indexOf('x') > 0).concat(cells[feel][0]), rng));
  const shapes = [one, one, two, readCell(feel === 'late' ? cells.late[0] : pick(cells.close, rng))];
  const middle = (voice.low + voice.high) / 2 + (plan.lift ?? 0);
  // Where the line is heading in each of the four cells; the third is the summit.
  const heights = [-2 + rng() * 2, 0 + rng() * 2, 3 + rng() * 2, -2];
  const lean = pick([-3, -2, 2, 3], rng);
  const out: Sung[] = [];
  shapes.forEach((shape, c) => {
    const from = c * perBar * 2;
    const old = again?.filter((n) => n.at >= from && n.at < from + perBar * 2);
    const copy = old?.length && c < 2 ? old : undefined;
    const beats = copy ? copy.map((n) => ({ at: n.at - from, len: n.len })) : shape;
    // The second cell is the first one moved to where its chord is.
    const first = c === 1 && !copy ? out.slice(0, one.length) : undefined;
    const moved = first ? Math.round((heights[1] - heights[0]) / 1.5) : 0;
    const wishes = beats.map(({ at, len }, i): Wish => ({
      at: from + at,
      len,
      chord: chordAt(round, from + at, perBar),
      near: copy ? copy[i].key : first ? first[i].key + moved : middle + heights[c] + lean * (i / beats.length - 0.5) * (c % 2 ? -1 : 1) + (rng() - 0.5) * 8,
      pull: copy ? 1.2 : first ? 0.55 : 0.34,
      ...(c === 3 && i === beats.length - 1 && { only: close }),
    }));
    const keys = sing(wishes, out[out.length - 1]?.key, voice.low, voice.high);
    beats.forEach(({ at, len }, i) => out.push({ at: from + at, len, key: keys[i] }));
  });
  return out;
}
