/**
 * The instruments of the town's bands, worked out from how they sound rather than recorded: a string
 * that is plucked and loses its brightness, a bar that is struck, reeds and a flute with their own
 * overtones. What is struck or plucked becomes a short sample here (a few milliseconds of work each,
 * kept while the radio plays); what is blown or bowed is played live from its overtones.
 */
import type { Drum, Player } from './music';

/** Samples a second: enough for a small radio, and half the work. */
export const RATE = 24000;

const noise = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s / 2147483647) * 2 - 1;
  };
};
const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);

/** Brings the loudest moment to 1 and fades the last bit out. */
function finish(out: Float32Array): Float32Array {
  let top = 0;
  for (const v of out) top = Math.max(top, Math.abs(v));
  const fade = Math.min(out.length, RATE * 0.08);
  for (let i = 0; i < out.length; i++) out[i] *= (1 / (top || 1)) * Math.min(1, (out.length - i) / fade);
  return out;
}

/** A plucked string: a burst of noise goes round and round and gets duller each time. */
function string(key: number, secs: number, soft: number, dull: number, ring: number, where: number): Float32Array {
  const f = hz(key);
  const out = new Float32Array(Math.round(secs * RATE));
  const size = RATE / f;
  const n = Math.ceil(size) + 2;
  const line = new Float32Array(n);
  const rnd = noise(key * 7919 + 3);
  // The finger: soft flesh gives a rounder start; plucked at `where` of the length.
  let a = 0;
  let b = 0;
  const start = new Float32Array(Math.ceil(size));
  for (let i = 0; i < start.length; i++) {
    a += (rnd() - a) * soft;
    b += (a - b) * soft;
    start[i] = b;
  }
  const mean = start.reduce((x, y) => x + y, 0) / start.length;
  const gap = Math.max(1, Math.round(start.length * where));
  for (let i = 0; i < start.length; i++) line[i] = start[i] - mean - (start[(i + gap) % start.length] - mean) * 0.8;
  // Lost on every round, so that it rings for `ring` seconds.
  const keep = 10 ** (-3 / (ring * f));
  const delay = size - dull;
  let w = start.length % n;
  let last = 0;
  let body = 0;
  let body2 = 0;
  for (let i = 0; i < out.length; i++) {
    let r = w - delay;
    if (r < 0) r += n;
    const at = Math.floor(r);
    const x = line[at] + (line[(at + 1) % n] - line[at]) * (r - at);
    const y = keep * ((1 - dull) * x + dull * last);
    last = x;
    line[w] = y;
    w = (w + 1) % n;
    // The box under the string: slow to move, so it favours what is low.
    body += (y - body) * 0.09;
    body2 += (body - body2) * 0.03;
    out[i] = y + (body - body2) * 1.1;
  }
  return finish(out);
}

interface Partial {
  ratio: number;
  gain: number;
  /** Seconds until it is a thousandth. */
  fade: number;
}
/** Overtones that die away each in its own time. */
function struck(key: number, secs: number, parts: readonly Partial[], knock: number, wave = 0): Float32Array {
  const f = hz(key);
  const out = new Float32Array(Math.round(secs * RATE));
  for (const p of parts) {
    const w = (2 * Math.PI * f * p.ratio) / RATE;
    if (w > Math.PI * 0.92) continue;
    // A sine by two multiplications: each value from the two before it.
    const lose = 10 ** (-3 / (p.fade * RATE));
    const c = 2 * lose * Math.cos(w);
    const d = lose * lose;
    let y1 = 0;
    let y2 = (-p.gain * Math.sin(w)) / lose;
    for (let i = 0; i < out.length; i++) {
      const y = c * y1 - d * y2;
      out[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  const rnd = noise(key * 31 + 7);
  let soft = 0;
  for (let i = 0; i < RATE * 0.03; i++) {
    soft += (rnd() - soft) * 0.25;
    out[i] += soft * knock * (1 - i / (RATE * 0.03));
  }
  // The start is not a click: a hammer takes a moment.
  const rise = RATE * 0.0015;
  for (let i = 0; i < rise; i++) out[i] *= i / rise;
  if (wave) for (let i = 0; i < out.length; i++) out[i] *= 1 - wave * (0.5 - 0.5 * Math.cos((2 * Math.PI * 4.6 * i) / RATE));
  return finish(out);
}

/** A piano with felt between the hammers and the strings, two strings a note, not quite in tune. */
function piano(key: number): Float32Array {
  const f = hz(key);
  const parts: Partial[] = [];
  const long = Math.max(1.6, 6.5 - (key - 40) * 0.075);
  for (let k = 1; k <= 14; k++) {
    const ratio = k * Math.sqrt(1 + 0.0004 * k * k);
    const bright = Math.exp((-k * f) / 2100) / k ** 0.55;
    const gain = bright * (0.25 + Math.abs(Math.sin((Math.PI * k) / 7.6)));
    const fade = long / (1 + 0.32 * (k - 1));
    parts.push({ ratio: ratio * 0.9997, gain, fade: fade * 0.55 }, { ratio: ratio * 1.0004, gain: gain * 0.6, fade });
  }
  return struck(key, Math.min(3.4, long * 0.8), parts, 0.1);
}

export const isSampled = (p: Player) => ['piano', 'guitar', 'bass', 'vibes', 'box', 'marimba', 'epiano'].includes(p);
export function sampleOf(p: Player, key: number): Float32Array {
  if (p === 'guitar') return string(key, 2.6, 0.5, 0.38, Math.max(1.4, 4.4 - (key - 45) * 0.06), 0.18);
  if (p === 'bass') return string(key, 2.2, 0.16, 0.5, 3.4, 0.3);
  if (p === 'vibes') return struck(key, 3, [{ ratio: 1, gain: 1, fade: 4.4 }, { ratio: 4, gain: 0.16, fade: 1.3 }, { ratio: 10, gain: 0.04, fade: 0.2 }], 0.03, 0.32);
  if (p === 'box') return struck(key, 2, [{ ratio: 1, gain: 1, fade: 2.6 }, { ratio: 2.003, gain: 0.1, fade: 1.2 }, { ratio: 5.42, gain: 0.16, fade: 0.35 }], 0.1);
  if (p === 'marimba') return struck(key, 1, [{ ratio: 1, gain: 1, fade: 1.1 }, { ratio: 3.93, gain: 0.26, fade: 0.28 }, { ratio: 9.4, gain: 0.07, fade: 0.08 }], 0.12);
  // An electric piano: a tine beside a tone bar, with a little ring at the start and a slow tremble.
  if (p === 'epiano') return struck(key, 3, [{ ratio: 1, gain: 1, fade: 4.6 }, { ratio: 2, gain: 0.2, fade: 2.4 }, { ratio: 3, gain: 0.07, fade: 1.4 }, { ratio: 14.2, gain: 0.05, fade: 0.25 }], 0.03, 0.2);
  return piano(key);
}

/** The drums: no pitch, only a shape. */
export function drumOf(d: Drum): Float32Array {
  const [secs, low, high, attack, fall] = {
    brush: [0.22, 0.12, 0.62, 0.002, 26],
    swish: [0.5, 0.1, 0.45, 0.14, 7],
    shaker: [0.1, 0.5, 0.95, 0.012, 55],
    hat: [0.3, 0.6, 0.98, 0.001, 20],
    rim: [0.09, 0.05, 0.5, 0.0005, 80],
    kick: [0.3, 0, 0.1, 0.002, 16],
  }[d];
  const out = new Float32Array(Math.round(secs * RATE));
  const rnd = noise(d.length * 977 + d.charCodeAt(0));
  let a = 0;
  let b = 0;
  let turn = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const x = rnd();
    a += (x - a) * high;
    b += (a - b) * low;
    const shape = Math.min(1, t / attack) * Math.exp(-Math.max(0, t - attack) * fall);
    let y = a - b;
    if (d === 'rim') y = y * 0.35 + Math.sin(2 * Math.PI * 1680 * t) * 0.6 + Math.sin(2 * Math.PI * 620 * t) * 0.5;
    if (d === 'kick') {
      turn += (2 * Math.PI * (48 + 70 * Math.exp(-t * 42))) / RATE;
      y = Math.sin(turn) + a * 0.3 * Math.exp(-t * 200);
    }
    out[i] = y * shape;
  }
  return finish(out);
}

/** Blown and bowed: the strength of the overtones, and how the note begins, moves and ends. */
export interface Blown {
  overtones: readonly number[];
  /** Cents between two of them sounding together (0: only one). */
  apart: number;
  attack: number;
  release: number;
  /** Cents of vibrato, and how often a second. */
  sway: number;
  rate: number;
  /** Air in the sound. */
  breath: number;
  gain: number;
}
export const BLOWN: { readonly [P in Player]?: Blown } = {
  clarinet: { overtones: [1, 0.03, 0.42, 0.03, 0.2, 0.04, 0.1, 0.03, 0.05, 0.02, 0.02], apart: 0, attack: 0.045, release: 0.07, sway: 9, rate: 4.8, breath: 0.012, gain: 0.52 },
  flute: { overtones: [1, 0.34, 0.12, 0.05, 0.02], apart: 0, attack: 0.06, release: 0.09, sway: 14, rate: 5.1, breath: 0.05, gain: 0.5 },
  accordion: { overtones: [1, 0.62, 0.5, 0.36, 0.28, 0.2, 0.15, 0.11, 0.08, 0.06, 0.04, 0.03], apart: 13, attack: 0.035, release: 0.06, sway: 0, rate: 5, breath: 0, gain: 0.27 },
  melodica: { overtones: [1, 0.5, 0.42, 0.24, 0.2, 0.12, 0.1, 0.06, 0.04, 0.03], apart: 4, attack: 0.03, release: 0.05, sway: 7, rate: 5.4, breath: 0.012, gain: 0.32 },
  // A rice cake pulled long: like a saw or a rubber band, with a wide sway.
  mochi: { overtones: [1, 0.46, 0.2, 0.16, 0.07, 0.05, 0.02], apart: 5, attack: 0.05, release: 0.1, sway: 16, rate: 5.6, breath: 0, gain: 0.5 },
  strings: { overtones: [1, 0.5, 0.33, 0.22, 0.14, 0.09, 0.05, 0.03], apart: 9, attack: 0.38, release: 0.5, sway: 8, rate: 4.4, breath: 0, gain: 0.4 },
};

/** The room: a small hall, brighter at first and darker as it dies. Left and right are not the same. It has to have the rate of the output (`rate`). */
export function roomOf(side: number, rate: number, secs = 1.5): Float32Array {
  const out = new Float32Array(Math.round(secs * rate));
  const rnd = noise(101 + side * 57);
  let a = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    a += (rnd() - a) * (0.75 * Math.exp(-t * 2.6) + 0.08);
    out[i] = t < 0.012 ? 0 : a * Math.exp(-t * 4.4);
  }
  // The nearest walls.
  [[0.017, 0.5], [0.026, -0.36], [0.041, 0.3]].forEach(([t, g], i) => (out[Math.round((t + side * 0.004 * (i + 1)) * rate)] += g));
  return out;
}
