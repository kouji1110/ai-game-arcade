/**
 * The air of a place under a film: river, snowy night, telephone exchange, sea, a room with a tape running. No files: each layer is a
 * loop worked out here sample by sample from a seeded noise, so it is the same every time. This part
 * is pure; sound.ts plays it. A film says which shot has what (`Film.air`), nothing else is needed.
 */
import { clamp01, ease, rand } from './engine';

export type AirLayer = 'river' | 'snow' | 'hum' | 'relays' | 'sea' | 'tape' | 'insects';
export const AIR_LAYERS: readonly AirLayer[] = ['river', 'snow', 'hum', 'relays', 'sea', 'tape', 'insects'];
/** How loud each layer is in a shot, 0–1. A layer left out is silent. */
export type AirMix = Readonly<Partial<Record<AirLayer, number>>>;
/** One entry per shot: when it starts and what is heard in it. */
export type AirPlan = readonly { from: number; mix: AirMix }[];

/** Seconds one place takes to give way to the next, while the picture flows. */
export const AIR_FADE = 1.4;

export function airPlan(film: { shots: readonly { id: string; dur: number }[]; air?: Readonly<Record<string, AirMix>> }): AirPlan {
  let at = 0;
  return film.shots.map((s) => ({ from: (at += s.dur) - s.dur, mix: film.air?.[s.id] ?? {} }));
}

const indexAt = (plan: AirPlan, t: number) => Math.max(0, plan.findLastIndex((p) => p.from <= t));

/** The level of one layer at film time `t`, crossfading at the start of each shot. */
export function airAt(plan: AirPlan, layer: AirLayer, t: number): number {
  if (!plan.length) return 0;
  const i = indexAt(plan, t);
  const now = plan[i].mix[layer] ?? 0;
  const before = i ? (plan[i - 1].mix[layer] ?? 0) : 0;
  return before + (now - before) * ease(clamp01((t - plan[i].from) / AIR_FADE));
}

/** Film time at which the unbroken run of a layer heard at `t` began: its loop is counted from there. */
export function airSince(plan: AirPlan, layer: AirLayer, t: number): number {
  let i = indexAt(plan, t);
  // In the fade after its last shot the layer still belongs to the run before.
  if (!plan[i]?.mix[layer] && i) i--;
  while (i && plan[i - 1].mix[layer]) i--;
  return plan[i]?.from ?? 0;
}

export const AIR_RATE = 24000;

/** A one-pole low-pass run twice round the loop, so that the end meets the start without a click. */
function low(x: Float32Array, hz: number): Float32Array {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / AIR_RATE);
  const out = new Float32Array(x.length);
  let y = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < x.length; i++) out[i] = y += k * (x[i] - y);
  return out;
}
const band = (x: Float32Array, from: number, to: number) => {
  const top = low(low(x, to), to);
  const floor = low(top, from);
  return top.map((v, i) => v - floor[i]);
};

function noise(length: number, seed: number): Float32Array {
  let s = seed >>> 0;
  // A plain loop: `Float32Array.from` took most of the wait after the click on 「再生」.
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    s = (s + 0x6d2b79f5) >>> 0;
    let v = Math.imul(s ^ (s >>> 15), s | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    out[i] = ((v ^ (v >>> 14)) >>> 0) / 2147483648 - 1;
  }
  return out;
}

const rms = (x: Float32Array) => Math.sqrt(x.reduce((n, v) => n + v * v, 0) / x.length) || 1;
const scaled = (x: Float32Array, level: number) => {
  const k = level / rms(x);
  return x.map((v) => v * k);
};

/** A slow uneven swell between `floor` and 1, meeting itself at the ends of the loop. */
function swell(length: number, points: number, floor: number, seed: number): Float32Array {
  const heights = Array.from({ length: points }, (_, j) => rand(seed + j));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const at = (i / length) * points;
    const j = Math.floor(at);
    const a = heights[j];
    out[i] = floor + (1 - floor) * (a + (heights[(j + 1) % points] - a) * ease(at - j));
  }
  return out;
}

/** Adds a short sound into the loop at `at` seconds, wrapping round its end. */
function put(out: Float32Array, at: number, seconds: number, wave: (s: number, k: number, i: number) => number) {
  const start = Math.round(at * AIR_RATE);
  const n = Math.round(seconds * AIR_RATE);
  for (let i = 0; i < n; i++) out[(start + i) % out.length] += wave(i / AIR_RATE, i / n, i);
}
const sine = (hz: number, s: number) => Math.sin(2 * Math.PI * hz * s);

/** Water going by: a low wash that rises and falls, and now and then a small lap on the bank. */
function river(): Float32Array {
  const n = 23 * AIR_RATE;
  const wash = scaled(band(noise(n, 11), 140, 520), 0.017);
  const slow = swell(n, 9, 0.35, 40);
  const ripple = swell(n, 71, 0.45, 90);
  const out = wash.map((v, i) => v * slow[i] * ripple[i]);
  const glint = scaled(band(noise(n, 12), 900, 1900), 0.0021);
  const slower = swell(n, 23, 0.1, 140);
  for (let i = 0; i < n; i++) out[i] += glint[i] * slower[i];
  const water = scaled(low(band(noise(n, 13), 260, 900), 1100), 1);
  for (let at = 0.5, i = 0; at < 22.4; at += 1.3 + rand(i + 7) * 2.2, i++) {
    const loud = 0.012 + rand(i + 31) * 0.016;
    const from = Math.round(at * AIR_RATE);
    put(out, at, 0.28 + rand(i + 61) * 0.25, (_, k, j) => water[(from + j) % n] * loud * Math.sin(Math.PI * k ** 0.6) ** 2);
    // The hollow sound under the bank, a little after.
    const pitch = 230 + rand(i + 91) * 160;
    put(out, at + 0.17, 0.11, (s, k) => sine(pitch * (1 + k * 0.45), s) * 0.013 * Math.sin(Math.PI * k) ** 2);
  }
  return out;
}

/** A night with snow on everything: hardly any wind, nothing high, and one tram a long way off. */
function snowNight(): Float32Array {
  const n = 29 * AIR_RATE;
  const wind = scaled(band(noise(n, 21), 90, 270), 0.0064);
  const slow = swell(n, 8, 0.3, 200);
  const out = wind.map((v, i) => v * slow[i]);
  const rails = low(low(noise(n, 22), 190), 190);
  const rumble = scaled(rails, 0.0072);
  put(out, 1.8, 6, (s, k, i) => (rumble[i] + sine(98, s) * 0.0022 + sine(147, s) * 0.0016) * Math.sin(Math.PI * k) ** 3);
  // Its wheels over two joints in the line.
  for (const at of [4.45, 4.68, 5.6, 5.83]) put(out, at, 0.07, (s, k) => sine(170, s) * 0.006 * (1 - k) ** 3 * Math.min(1, k * 12));
  return out;
}

/** The room of the exchange: mains hum from the racks and the air of a room with people at work. */
function hum(): Float32Array {
  const n = 8 * AIR_RATE;
  const room = scaled(band(noise(n, 31), 120, 700), 0.0036);
  return room.map((v, i) => {
    const s = i / AIR_RATE;
    // Buenos Aires mains, 50 Hz and its overtones; whole cycles in the loop.
    return v + sine(100, s) * 0.0045 + sine(150, s) * 0.002 + sine(200, s) * 0.0013 + sine(300, s) * 0.0008;
  });
}

/** Relays closing in small irregular groups, and now and then a plug pushed home. Never a ring. */
function relays(): Float32Array {
  const n = 19 * AIR_RATE;
  const out = new Float32Array(n);
  const spark = band(noise(n, 41), 1400, 4200);
  let k = 0;
  for (let at = 0.35, g = 0; at < 18.2; at += 0.55 + rand(g + 3) * 1.5, g++) {
    const many = 2 + Math.floor(rand(g + 17) * 5);
    for (let c = 0, when = at; c < many; c++, k++, when += 0.035 + rand(k + 5) * 0.11) {
      const loud = 0.022 + rand(k + 23) * 0.026;
      const ring = 1500 + rand(k + 29) * 900;
      const from = Math.round(when * AIR_RATE);
      put(out, when, 0.012, (s, p, i) => (spark[(from + i) % n] * 2.2 + sine(ring, s) * 0.5) * loud * (1 - p) ** 4 * Math.min(1, i / 8));
    }
  }
  for (let at = 1.1, i = 0; at < 18.4; at += 2.1 + rand(i + 51) * 1.9, i++) {
    const pitch = 310 + rand(i + 57) * 180;
    put(out, at, 0.035, (s, p, j) => sine(pitch, s) * 0.028 * (1 - p) ** 3 * Math.min(1, j / 24));
    put(out, at + 0.06, 0.02, (s, p, j) => sine(pitch * 2.3, s) * 0.012 * (1 - p) ** 3 * Math.min(1, j / 24));
  }
  return out;
}

/** Open water at night: four swells of unequal length, each with a little foam at its end. */
function sea(): Float32Array {
  const n = 27 * AIR_RATE;
  const deep = scaled(band(noise(n, 51), 90, 420), 0.011);
  const slow = swell(n, 7, 0.4, 300);
  const out = deep.map((v, i) => v * slow[i] * 0.6);
  const body = scaled(band(noise(n, 52), 160, 800), 0.017);
  const foam = scaled(band(noise(n, 53), 1100, 3600), 0.0042);
  for (const [at, long, loud] of [[0.8, 6.4, 1], [7.9, 5.6, 0.75], [13.6, 7, 0.95], [20.7, 5.4, 0.7]]) {
    const from = Math.round(at * AIR_RATE);
    put(out, at, long, (_, k, i) => {
      const j = (from + i) % n;
      // Comes in slowly, falls, and draws back.
      const crest = Math.sin(Math.PI * k ** 1.5) ** 2;
      const late = Math.sin(Math.PI * k ** 3) ** 2;
      return (body[j] * crest + foam[j] * late) * loud;
    });
  }
  return out;
}

/** A studio with a tape running: its hiss, the motor, and one tick at each turn of the reel. */
function tape(): Float32Array {
  const n = 12 * AIR_RATE;
  const hiss = scaled(band(noise(n, 61), 1500, 6000), 0.0021);
  const room = scaled(band(noise(n, 62), 110, 420), 0.0018);
  const out = hiss.map((v, i) => v + room[i] + sine(100, i / AIR_RATE) * 0.0014);
  for (let i = 0; i < 10; i++) put(out, 0.4 + i * 1.2, 0.05, (s, k) => sine(420, s) * 0.0045 * (1 - k) ** 3 * Math.min(1, k * 14));
  return out;
}

/** A warm night outside: three crickets, each with a pitch and a pace of its own. */
function insects(): Float32Array {
  const n = 24 * AIR_RATE;
  const out = scaled(band(noise(n, 71), 100, 330), 0.0026);
  for (const [first, every, hz, loud, pulses] of [[0.3, 1, 4150, 0.0042, 3], [0.7, 1.5, 3720, 0.0028, 4], [1.1, 2, 4480, 0.0019, 6]]) {
    for (let at = first, c = 0; at < 23.2; at += every, c++) {
      // Now and then one of them stops to listen.
      if (rand(c + hz) < 0.16) continue;
      for (let p = 0; p < pulses; p++) put(out, at + p * 0.046, 0.034, (s, k) => sine(hz, s) * loud * Math.sin(Math.PI * k) ** 2);
    }
  }
  return out;
}

/** The loop of one layer, mono at AIR_RATE. */
export const airLoop = (layer: AirLayer): Float32Array => ({ river, snow: snowNight, hum, relays, sea, tape, insects })[layer]();
