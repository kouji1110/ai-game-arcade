/**
 * The picture of 「町の音楽会」: the hall as one sees it from a seat in the fourth row. The heads before one are the audience.
 * Everything that moves on the stage follows the notes of acts.ts: a hand goes down where a note is, a bow turns with it.
 * The sheet is 700 high; as much of its width is seen as the window has, and the narrow one looks where something happens.
 */
import { clamp01, lerp } from '../../film/engine';
import { jst } from '../clock';
import { TAU, blend, lit, penOn, shade, type Dot, type Pen } from '../kasa/pen';
import type { Inst, MusicNote, Player } from '../music';
import { formsOn, person, still, type Forms, type Look } from '../near';
import { mulberry } from '../rng';
import { BOOTS, HIGHEST, HOMEWARD, LOWEST, metresBetween, waterAt, type Act, type Cue } from './acts';
import { mochiFocus, mochiPiece, mochiScenery } from './draw-mochi';
import { hallFocus, hallScenery, stageMore } from './draw-more';
import { CLAP, CURTAIN, LEAVING, partAt, type Moment, type Part } from './show';
import { DOORS } from './times';

const H = 700;
export const FLOOR = 452;
export const STAGE = [70, 930] as const;
export const smooth = (k: number) => clamp01(k) ** 2 * (3 - 2 * clamp01(k));
export const between = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

/* ---- who plays ---- */
export const BAND: Record<string, { x: number; look: Look }> = {
  piano: { x: 204, look: { coat: '#3a4a78', hair: 'bob', tone: '#33241f' } },
  flute: { x: 354, look: { coat: '#d98a6a', hair: 'bun', tone: '#6b3f28' } },
  clarinet: { x: 446, look: { coat: '#4f7f6b', hair: 'short', tone: '#8d8f96', glasses: true } },
  strings: { x: 544, look: { coat: '#b8546a', hair: 'bob', tone: '#b98545' } },
  guitar: { x: 646, look: { coat: '#c9a24a', hair: 'cap', tone: '#7d3b3b' } },
  bass: { x: 724, look: { coat: '#5b5f78', hair: 'bald', tone: '#d8d3c8' } },
};
const HOST_LOOK: Look = { coat: '#7a6aa0', hair: 'bun', tone: '#2f2622', scarf: '#f0c75a' };
const KETTLE_LOOK: Look = { coat: '#7fa0b8', hair: 'hat', tone: '#8a6a4a' };
const GROUND: Record<string, readonly [string, string]> = {
  mochi: ['#e8c06a', '#f6e2b4'], kagami: ['#5a6fa8', '#c9d3e6'], hae: ['#cf8796', '#f2d9c6'], mekuri: ['#3f8f8a', '#cfe3cf'],
  haydn: ['#8fc0c4', '#d8e3cf'], bucho: ['#c8503c', '#e9a45c'], toshi: ['#27305e', '#7a5a86'], piano: ['#e4d3a8', '#c79a6a'], boots: ['#4f8a62', '#b5cf8a'],
  phone: ['#3c3f74', '#8d6f9e'], kaeru: ['#dd8a52', '#f0c98a'], uta: ['#7fb0cf', '#f1dcb0'], yoru: ['#1f2a4c', '#3c4a72'], hotaru: ['#35506a', '#a58a7a'],
};

type Hit = { note: MusicNote; since: number; n: number } | undefined;
/** The last note somebody has begun, and how long ago. */
function hitOf(act: Act, inst: Inst, t: number): Hit {
  let found: Hit;
  let n = 0;
  for (const note of act.notes) {
    if (note.at > t) break;
    if (note.inst !== inst) continue;
    n++;
    found = { note, since: t - note.at, n };
  }
  return found;
}
/** 1 the moment something is struck, then quickly less. */
export const knock = (h: Hit, fast = 7) => (h ? Math.exp(-h.since * fast) : 0);
const sounding = (h: Hit) => !!h && h.since < h.note.len + 0.12;
export const cueBefore = (act: Act, kind: Cue['kind'], t: number, who?: Player) => act.cues.findLast((c) => c.kind === kind && c.at <= t && (!who || c.who === who));
export const cueOf = (act: Act, kind: Cue['kind'], who?: Player) => act.cues.find((c) => c.kind === kind && (!who || c.who === who));

/* ---- figures ---- */
interface Pose {
  /** Elbow and hand of the arm on our left and on our right, from the middle of the face. */
  arms?: readonly (readonly [Dot, Dot] | undefined)[];
  lean?: number;
  /** Seconds of walking, or nothing: standing. */
  walk?: number;
  eyes?: 'open' | 'shut';
  mouth?: number;
  /** Turned away from us. */
  back?: boolean;
  /** Before the arms: an instrument that is held. */
  hold?: () => void;
  /** After them. */
  after?: () => void;
}
/** From head to shoes, 146 high at `k` 1; `y` is the floor. */
export function folk(pen: Pen, f: Forms, x: number, y: number, k: number, look: Look, pose: Pose = {}): void {
  const step = pose.walk === undefined ? 0 : Math.sin(pose.walk * 9);
  pen.oval(x, y + 2, 34 * k, 6 * k, 'rgba(30,16,20,0.28)');
  pen.at(x, y - (146 + Math.abs(step) * 3) * k, pose.lean ?? 0, () => {
    for (const e of [-1, 1]) {
      const reach = step * e * 15;
      f.limb([[e * 10, 82], [e * 11 + reach * 0.5, 112], [e * 11 + reach, 140]], '#3b3440', 13);
      f.form([[e * 11 + reach - 8, 138], [e * 11 + reach + 7, 138], [e * 11 + reach + 12, 146], [e * 11 + reach - 10, 146]], '#241d22', 1, 0);
    }
    const reach = () => pose.arms?.forEach((arm, i) => {
      if (!arm) return;
      const e = i ? 1 : -1;
      f.limb([[e * 23, 38], arm[0], arm[1]], look.coat, 13);
      f.ball(arm[1][0], arm[1][1], 6.4, 6, look.skin ?? '#ecc4a0');
    });
    // Seen from behind, the arms are on the far side.
    if (pose.back) {
      reach();
      behind(pen, f, look);
    }
    else person(pen, f, 0, 0, 1, look, pose.eyes ?? 'open', 92, pose.mouth ?? 0);
    pose.hold?.();
    if (!pose.back) reach();
    pose.after?.();
  }, k);
}
/** Somebody's back. */
function behind(pen: Pen, f: Forms, look: Look): void {
  f.form([[-27, 96, 1], [-29, 48], [-21, 27], [-8, 21], [8, 21], [21, 27], [29, 48], [27, 96, 1]], look.coat, 9, 2);
  pen.line([[0, 60], [0, 96]], shade(look.coat, 0.3), 2);
  pen.poly([[-7, 10], [7, 10], [8, 25], [-8, 25]], shade('#ecc4a0', 0.2));
  for (const e of [-19, 19]) pen.oval(e, 1, 3.6, 5, '#d9ac88');
  f.form(look.hair === 'bob' ? [[-23, -4], [-18, -21], [0, -28], [18, -21], [23, -4], [24, 20], [10, 26], [-10, 26], [-24, 20]] : [[-19, 4], [-20, -14], [-10, -26], [6, -27], [19, -15], [19, 4], [8, 14], [-8, 14]], look.tone, 6, 1.6);
}

/** The tortoise beside his triangle, looking to the left. `up` 0–1: how far the arm is raised. */
export function tortoise(pen: Pen, f: Forms, x: number, y: number, k: number, up: number, ring: number, stand = true): void {
  pen.oval(x - 14 * k, y + 2, 78 * k, 8 * k, 'rgba(30,16,20,0.3)');
  pen.at(x, y, 0, () => {
    // The stand, and the triangle that swings after it was struck
    if (stand) {
    pen.line([[-92, 0], [-92, -112], [-66, -112]], '#4a4450', 4);
    pen.line([[-108, 0], [-76, 0]], '#4a4450', 4);
    pen.at(-66, -110, Math.sin(ring * 14) * 0.24 * Math.exp(-ring * 1.1), () => {
      pen.line([[0, 0], [0, 10]], '#d8d3c8', 1.4);
      pen.ctx.lineJoin = 'round';
      pen.line([[13, 37], [0, 10], [-17, 40], [14, 40]], '#dfe6ea', 3.6);
    });
    // The sound of it, for those who only see it
    if (ring < 1.8) for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2;
      const r = 34 + ring * 30;
      pen.line([[-66 + Math.cos(a) * r, -84 + Math.sin(a) * r], [-66 + Math.cos(a) * (r + 13), -84 + Math.sin(a) * (r + 13)]], `rgba(255,240,180,${(1 - ring / 1.8).toFixed(2)})`, 3.4);
    }
    }
    const skin = '#93a262';
    for (const lx of [-26, 30]) f.form([[lx - 12, -22], [lx - 14, 0], [lx + 12, 0], [lx + 11, -22]], skin, 4, 0);
    f.form([[44, -12], [62, -5], [66, 0], [42, -3]], skin, 2, 0);
    // The arm, with the beater when there is something to beat
    const hand: Dot = [lerp(-58, -48, up), lerp(-20, -62, up)];
    f.limb([[-30, -26], [-48, lerp(-14, -34, up)], hand], skin, 13);
    if (stand) pen.line([[hand[0] + 6, hand[1] + 6], [hand[0] - lerp(15, 22, up), hand[1] - lerp(-4, 17, up)]], '#e9e2cf', 3);
    f.limb([[-34, -34], [-46, -52], [-46, -70]], skin, 16);
    f.form([[-32, -72], [-36, -86], [-50, -90], [-64, -84], [-68, -74], [-62, -65], [-46, -61], [-34, -64]], skin, 5, 1.6);
    pen.oval(-55, -78, 4.6, 4.8, '#c9c98e');
    pen.oval(-56, -78, 3.2, 3.9, '#15160c');
    pen.oval(-57, -79.6, 1.1, 1.1, '#ffffff');
    pen.flow([[-66, -70], [-58, -68], [-50, -69]], '#4f5a30', 1.8);
    const dome: Dot[] = [[-46, -14, 1], [-42, -34], [-26, -54], [4, -62], [34, -54], [50, -34], [56, -14, 1]];
    f.form(dome, '#66753c', 8, 0);
    pen.within(dome, () => {
      for (const [px, py, w] of [[-24, -46, 11], [4, -53, 13], [32, -46, 11], [-32, -26, 11], [-9, -29, 13], [18, -29, 13], [42, -26, 11]] as const) {
        const hex = (q: number): Dot[] => [[-0.55, -1], [0.55, -1], [1, 0], [0.55, 1], [-0.55, 1], [-1, 0]].map(([a, b]) => [px + a * w * q, py + b * w * 0.86 * q, 1] as const);
        pen.poly(hex(1), '#8d9a55');
        pen.poly(hex(0.68), '#a8b06c');
        pen.poly(hex(0.32), '#6f7338');
      }
    });
    f.form([[-48, -17], [4, -21], [57, -17], [57, -9], [4, -7], [-48, -9]], '#8f8246', 3, 1.2);
  }, k);
}

/* ---- instruments ---- */
const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** Where a key lies on a keyboard from `x` to `x + w` that reaches from `low` to `high`. */
export const keyX = (key: number, x: number, w: number, low: number, high: number) => x + ((key - low + 0.5) / (high - low + 1)) * w;
interface Keyboard { x: number; w: number; y: number; low: number; high: number }
export function keyboard(pen: Pen, f: Forms, b: Keyboard, act: Act | undefined, t: number, tall: number): void {
  const { x, w, y, low, high } = b;
  pen.oval(x + w / 2, FLOOR + 4, w * 0.55, 9, 'rgba(30,16,20,0.3)');
  for (const lx of [x + 4, x + w - 16]) pen.rect(lx, y + 10, 12, FLOOR - y - 8, '#17131a');
  f.form([[x - 10, y - tall, 1], [x + w + 10, y - tall, 1], [x + w + 10, y + 2, 1], [x - 10, y + 2, 1]], '#2a222c', 6, 2);
  pen.rect(x - 14, y - tall - 6, w + 28, 8, '#3d323e', 2);
  pen.line([[x, y - tall + 14], [x + w, y - tall + 14]], '#483b48', 2);
  pen.rect(x - 10, y, w + 20, 28, '#17131a', 2);
  const down = new Map<number, number>();
  if (act) for (const n of act.notes) if (n.inst === 'piano' && n.at <= t && t < n.at + Math.max(0.22, n.len * 0.8)) down.set(n.key, n.at);
  const whites = Array.from({ length: high - low + 1 }, (_, i) => low + i).filter((k) => WHITE.includes(k % 12));
  const kw = w / whites.length;
  whites.forEach((k, i) => pen.rect(x + i * kw, y + (down.has(k) ? 6 : 3), kw - Math.min(1, kw * 0.12), 21, down.has(k) ? '#f7d23e' : '#f4eee0', 1));
  whites.forEach((k, i) => {
    if (i < whites.length - 1 && !WHITE.includes((k + 1) % 12)) pen.rect(x + (i + 1) * kw - kw * 0.3, y + 3, kw * 0.6, 12, down.has(k + 1) ? '#c39a12' : '#17131a');
  });
}
export const ORDINARY: Keyboard = { x: 114, w: 180, y: 366, low: 33, high: 96 };
const LONG: Keyboard = { x: 112, w: 730, y: 366, low: LOWEST, high: HIGHEST };

export function pianist(pen: Pen, f: Forms, act: Act, t: number, b: Keyboard, x = b.x + b.w / 2, eyes?: number): void {
  const look = BAND.piano.look;
  pen.rect(x - 26, FLOOR - 44, 52, 8, '#6b3a34', 3);
  for (const e of [-20, 16]) pen.rect(x + e, FLOOR - 38, 5, 40, '#4a2a28');
  const now = act.notes.filter((n) => n.inst === 'piano' && n.at <= t && t < n.at + 0.5);
  const h = hitOf(act, 'piano', t);
  const middle = 62;
  const left = now.filter((n) => n.key < middle).at(-1);
  const right = now.filter((n) => n.key >= middle).at(-1);
  const top = FLOOR + 8 - 146 * 0.86;
  const reach = (n: MusicNote | undefined, e: number): readonly [Dot, Dot] => {
    const to = n ? Math.max(-62, Math.min(62, (keyX(n.key, b.x, b.w, b.low, b.high) - x) / 0.86)) : e * 26;
    const y = (b.y + 6 - top) / 0.86 - (n ? 0 : 9);
    return [[e * 40, 52], [to, y]];
  };
  pen.at(0, 0, 0, () => {
    // Arms first: they are on the far side of the back.
    pen.at(x, top, Math.sin(t * 0.9) * 0.02, () => {
      for (const [n, e] of [[left, -1], [right, 1]] as const) {
        const [elbow, hand] = reach(n, e);
        f.limb([[e * 22, 38], elbow, hand], look.coat, 13);
        f.ball(hand[0], hand[1], 6.4, 5.4, '#ecc4a0');
      }
      if (eyes) person(pen, f, 0, 0, 1, look, 'open', 72);
      else behind(pen, f, look);
    }, 0.86);
    pen.rect(x - 24, FLOOR - 48, 48, 12, '#8a4a40', 5);
  });
  void h;
}

export function bandsman(pen: Pen, f: Forms, who: Player, act: Act, t: number, x: number, walk?: number, bow = 0): void {
  const { look } = BAND[who];
  const h = hitOf(act, who, t);
  const on = sounding(h) && walk === undefined;
  const k = 0.92;
  const sway = on ? Math.sin(t * 2.1 + x) * 0.035 : 0;
  const lean = sway + bow * 0.24;
  const base: Pose = { lean, walk };
  const beat = knock(h);
  if (who === 'flute')
    return folk(pen, f, x, FLOOR, k, look, { ...base, eyes: on ? 'shut' : 'open', arms: walk === undefined ? [[[-20, 40], [14, 18 - beat * 2]], [[44, 44], [36, 15 + beat * 2]]] : [[[-34, 60], [-30, 84]], [[34, 60], [30, 80]]], hold: () => pen.line(walk === undefined ? [[-7, 12.5], [54, 9]] : [[24, 88], [52, 46]], '#dbe3e8', 4.4) });
  if (who === 'clarinet')
    return folk(pen, f, x, FLOOR, k, look, { ...base, arms: walk === undefined ? [[[-34, 56], [1, 40 - beat * 2]], [[36, 62], [7, 58 + beat * 2]]] : undefined, hold: () => {
      const [a, b]: Dot[] = walk === undefined ? [[0, 14], [11, 80]] : [[26, 40], [34, 104]];
      pen.line([a, b], '#1d181d', 6);
      pen.poly([[b[0] - 4, b[1] - 4], [b[0] + 4, b[1] - 6], [b[0] + 10, b[1] + 9], [b[0] - 8, b[1] + 11]], '#1d181d');
      for (const q of [0.35, 0.5, 0.65, 0.8]) pen.oval(lerp(a[0], b[0], q) + 1, lerp(a[1], b[1], q), 2, 1.6, '#d8d3c8');
    } });
  if (who === 'strings') {
    const draw = h ? (h.n % 2 ? 1 : -1) * Math.cos(Math.min(1, h.since / Math.max(0.2, h.note.len)) * Math.PI) : 0.4;
    const hand: Dot = [-6 + draw * 20, 52 + draw * 8];
    return folk(pen, f, x, FLOOR, k, look, { ...base, eyes: on ? 'shut' : 'open', hold: () => {
      if (walk !== undefined) return;
      pen.at(20, 28, 0.24, () => {
        f.form([[-15, 0], [-10, -11], [2, -7], [14, -9], [19, 0], [14, 9], [2, 7], [-10, 11]], '#a5562c', 3, 1.4);
        pen.line([[14, 0], [44, -2]], '#2b1a14', 4);
        pen.line([[-8, 0], [44, -2]], '#ead9b8', 0.9);
      });
    }, arms: walk === undefined ? [[[-34, 56], hand], [[50, 58], [58, 38]]] : undefined, after: () => {
      if (walk === undefined) pen.line([hand, [hand[0] + 58, hand[1] - 42]], '#f1ead9', 2.2);
    } });
  }
  if (who === 'guitar')
    return folk(pen, f, x, FLOOR, k, look, { ...base, hold: () => pen.at(walk === undefined ? -4 : 26, 62, walk === undefined ? -0.36 : -1.3, () => {
      f.form([[-34, 0], [-28, -17], [-10, -13], [6, -14], [17, 0], [6, 14], [-10, 13], [-28, 17]], '#d49a4e', 5, 1.6);
      pen.oval(-6, 0, 6, 6, '#3a2018');
      pen.rect(12, -3.4, 54, 6.8, '#4a2a20');
      pen.rect(62, -6, 15, 12, '#6b3a28', 2);
      pen.line([[-24, 0], [70, 0]], '#f1ead9', 1);
    }), arms: walk === undefined ? [[[-38, 60], [-14, 62 + beat * 11]], [[46, 58], [40, 44]]] : undefined });
  // The double bass, larger than its player
  return folk(pen, f, x, FLOOR, k, look, { ...base, hold: () => pen.at(walk === undefined ? 34 : 30, 96, walk === undefined ? -0.12 : -0.3, () => {
    pen.line([[0, 46], [0, 60]], '#2b1a14', 3);
    f.form([[-30, 26], [-32, 4], [-19, -14], [-24, -34], [-9, -50], [9, -50], [24, -34], [19, -14], [32, 4], [30, 26], [12, 46], [-12, 46]], '#8a4526', 7, 2);
    for (const e of [-13, 13]) pen.flow([[e - 2, -14], [e + 2, -4], [e - 2, 8]], '#2b1a14', 2.4);
    pen.rect(-3.4, -134, 6.8, 92, '#2b1a14');
    pen.oval(0, -138, 6, 8, '#6b3a28');
    const wide = Math.sin((h?.since ?? 9) * 70) * 2.4 * beat;
    for (const s of [-2, 2]) pen.flow([[s, -130], [s + wide, -20], [s, 22]], '#ead9b8', 1);
  }), arms: walk === undefined ? [[[-16, 66], [28, 70 + beat * 8]], [[52, 26], [46, 2]]] : [[[-8, 60], [22, 70]], undefined] });
}

/* ---- the long piano: where the player is ---- */
const strideOf = (act: Act) => act.notes.filter((n) => n.inst === 'piano' && n.at < (cueOf(act, 'ting')?.at ?? Infinity));
/** The runner's place at `t`, how fast that is, and whether on the chair. */
export function runner(act: Act, t: number): { x: number; kmh: number; to: number; chair: boolean } {
  const own = strideOf(act);
  const i = own.findLastIndex((n) => n.at <= t);
  const place = (key: number) => keyX(key, LONG.x, LONG.w, LONG.low, LONG.high);
  const chair = !!cueBefore(act, 'chair', t) && !cueBefore(act, 'stop', t);
  if (i < 0) return { x: lerp(500, place(own[0].key), between(t, -2.4, -0.2)), kmh: 0, to: -1, chair };
  const a = own[i];
  const b = own[i + 1];
  if (!b) return { x: lerp(place(a.key), place(a.key) + 250, between(t, a.at + 0.5, a.at + 2.7)), kmh: 0, to: 1, chair };
  const stay = Math.min(0.09, (b.at - a.at) * 0.2);
  const k = clamp01((t - a.at - stay) / (b.at - a.at - stay * 1.4));
  return { x: lerp(place(a.key), place(b.key), b.at - a.at > 1.2 ? smooth(k) : k), kmh: (metresBetween(a.key, b.key) / (b.at - a.at)) * 3.6, to: Math.sign(b.key - a.key), chair };
}

/* ---- the audience ---- */
interface Seat { row: number; x: number; y: number; k: number; hair: number; tone: string; coat: string; comes: number; goes: number; n: number }
const SEATS: Seat[] = (() => {
  const rng = mulberry(20261225);
  const out: Seat[] = [];
  const tones = ['#2e2420', '#54382a', '#8c8a88', '#c9c3b8', '#6e4a2c', '#3a3036'];
  const coats = ['#6f4a55', '#465a70', '#6b6a4a', '#7d5a3c', '#4a4a62', '#80604e'];
  ([[18, 548, 0.56], [13, 600, 0.8], [9, 672, 1.2]] as const).forEach(([many, y, k], row) => {
    for (let i = 0; i < many; i++) {
      const x = 500 + (i - (many - 1) / 2) * (1180 / many) + (rng() - 0.5) * 12;
      // Your own place, in the row behind, is free of heads before it.
      out.push({ row, x, y: y + rng() * 8, k, hair: Math.floor(rng() * 6), tone: tones[Math.floor(rng() * 6)], coat: coats[Math.floor(rng() * 6)], comes: rng() ** 0.7, goes: rng(), n: out.length });
    }
  });
  return out;
})();
/** Whose telephone it is, and who falls asleep. */
const CALLER = 18 + 5;
const SLEEPER = 18 + 8;

interface Feel { up: number; droop: number; turn: number; sway: number; clap: number; candle: boolean; glow: number; stand: number; phone: boolean }
function feelOf(s: Seat, part: Part | undefined, m: number, t: number, scold: number): Feel {
  const o: Feel = { up: Math.sin(t * 0.7 + s.n) * 0.6, droop: 0, turn: 0, sway: 0, clap: 0, candle: false, glow: 0, stand: 0, phone: false };
  if (scold > 0 && s.n % 3 !== 1) o.turn = between(scold, 0.05 + (s.n % 5) * 0.07, 0.4 + (s.n % 5) * 0.07) * (1 - between(scold, 1.9, 2.4));
  const act = part?.act;
  if (!act || !part) return o;
  const late = m - act.len;
  if (late > 0 && late < CLAP) o.clap = 1 - between(late, CLAP - 1.6, CLAP);
  if (act.id === 'haydn') {
    const [one, two] = act.cues.filter((c) => c.kind === 'bang').map((c) => c.at);
    const shock = Math.max(...[one, two].map((b) => (m >= b ? Math.exp(-(m - b) * 3.2) * Math.abs(Math.cos((m - b) * 9)) : 0)));
    o.up -= shock * (s.n === SLEEPER ? 74 : 16 + (s.n % 4) * 8);
    const down = act.cues.filter((c) => c.kind === 'duck').some((c) => m > c.at - 0.6 + (s.n % 5) * 0.12 && m < c.at + 2.2);
    if (down) o.droop = Math.max(o.droop, 0.55);
    if (s.n === SLEEPER) o.droop = m < one ? between(m, 8, 17) : m < two ? (m > one + 5 ? between(m, two - 6, two - 1) * 0.8 : 0) : between(m, two + 8, two + 14);
  }
  if (act.id === 'phone') {
    const rings = act.cues.filter((c) => c.kind === 'ring').map((c) => c.at);
    const dance = rings[3];
    if (s.n === CALLER) {
      o.glow = m > rings[0] + 0.8 ? 1 : 0;
      o.droop = m > rings[0] && m < rings[2] + 2 ? 0.45 + Math.sin(m * 11) * 0.07 : 0;
      o.stand = between(m, dance - 1, dance - 0.1) * (1 - between(m, dance + 7, dance + 8)) + (m >= act.len ? 1 - between(late, 5, 6) : 0);
      o.phone = o.stand > 0;
    } else if (m > rings[1] && m < rings[2] + 3.4) o.turn = between(m, rings[1] + (s.n % 6) * 0.12, rings[1] + 0.5 + (s.n % 6) * 0.12) * (Math.abs(s.x - 500) < 700 ? 1 : 0);
    if (m > dance - 14 && late < 0) o.sway = Math.sin(m * 3.74) * 5;
  }
  if (act.id === 'bucho' || act.id === 'toshi') {
    const stop = cueOf(act, 'stop')!.at;
    const ting = cueOf(act, 'ting')!.at;
    // Everybody leans forward to see better.
    if (m > stop && m < ting) o.up -= between(m, stop + 1 + (s.n % 5) * 0.4, stop + 3 + (s.n % 5) * 0.4) * 13;
  }
  if (act.id === 'hae') {
    const bang = cueBefore(act, 'bang', m);
    if (bang) o.up -= Math.exp(-(m - bang.at) * 3.2) * Math.abs(Math.cos((m - bang.at) * 9)) * (12 + (s.n % 4) * 7);
    // They lean forward while somebody creeps up to it.
    const sits = cueBefore(act, 'land', m);
    if (sits && m < sits.at + 6.5 && !(bang && bang.at > sits.at)) o.up -= between(m, sits.at + 1.6 + (s.n % 5) * 0.3, sits.at + 3 + (s.n % 5) * 0.3) * 11;
  }
  if (act.id === 'uta' && late < 0) o.sway = Math.sin(m * 2.93) * 7;
  if (act.id === 'yoru') {
    o.candle = m > 1 + (s.n % 9) * 0.35;
    if (late < 0) o.sway = Math.sin(m * 1.69) * 6;
  }
  if (act.id === 'hotaru' && late < 0) o.sway = Math.sin(m * 1.3) * 5;
  return o;
}
/** Somebody's head and shoulders from behind; `dark` 0 with the lamps of the hall on, 1 while it is played. */
function head(pen: Pen, s: Seat, o: Feel, dark: number, glow: string, t: number, x = s.x, bob = 0): void {
  const ink = '#0d0a10';
  const hair = blend(s.tone, ink, dark * 0.9);
  const coat = blend(s.coat, ink, dark * 0.86);
  const edge = blend(blend(s.tone, '#fff0d0', 0.5), glow, dark * 0.8);
  const { ctx } = pen;
  pen.at(x + o.sway * s.k, s.y + (o.up - o.stand * 62 + bob) * s.k, 0, () => {
    pen.blob([[-46, 130, 1], [-44, 54], [-30, 34], [-10, 26], [10, 26], [30, 34], [44, 54], [46, 130, 1]], coat);
    pen.flow([[-44, 56], [-30, 35], [-11, 27]], edge, 1.6);
    pen.flow([[11, 27], [30, 35], [44, 56]], edge, 1.6);
    ctx.save();
    ctx.translate(o.droop * 13, o.droop * 22);
    ctx.rotate(o.droop * 0.42);
    for (const e of [-20, 20]) pen.oval(e, 3, 4, 6, blend('#d9ac88', ink, dark * 0.82));
    const cut: Dot[] = s.hair === 1 ? [[-24, 0], [-19, -20], [0, -27], [19, -20], [24, 0], [25, 24], [10, 31], [-10, 31], [-25, 24]] : [[-20, 6], [-21, -13], [-11, -25], [6, -26], [20, -14], [20, 6], [9, 19], [-9, 19]];
    const bald = s.hair === 4;
    pen.blob(cut, bald ? blend('#d9ac88', ink, dark * 0.84) : hair);
    if (bald) pen.blob([[-20, 5, 1], [-11, 9], [11, 9], [20, 5, 1], [17, 14], [8, 19], [-8, 19], [-17, 14]], hair);
    if (s.hair === 2) pen.oval(2, -29, 10, 9, hair);
    if (s.hair === 3) {
      pen.blob([[-22, -6, 1], [-19, -25], [0, -34], [19, -25], [22, -6, 1]], blend('#8c4a48', ink, dark * 0.86));
      pen.oval(0, -35, 6, 6, blend('#d8b0a0', ink, dark * 0.8));
    }
    pen.flow(cut.slice(1, 5).map(([a, b]) => [a, b] as const), edge, 1.7);
    if (o.turn > 0.05) {
      // A face that looks back at you
      const face = blend('#ecc4a0', ink, dark * 0.4);
      ctx.globalAlpha = Math.min(1, o.turn * 1.6);
      pen.blob([[-17, -8], [-9, -15], [9, -15], [17, -8], [14, 11], [5, 19], [-5, 19], [-14, 11]], face);
      for (const e of [-7, 7]) {
        pen.oval(e, -1, 4, 4.4, '#f6f0e4');
        pen.oval(e + (x < 500 ? 0.8 : -0.8), 0.4, 2, 2.6, ink);
        pen.line([[e - 4.6, -8 - (e < 0 ? 1.6 : -1.6)], [e + 4.6, -8 + (e < 0 ? 1.6 : -1.6)]], hair, 1.8);
      }
      pen.line([[-4, 11], [4, 11]], '#7c3f36', 1.8);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (o.clap > 0.1) {
      const open = Math.abs(Math.sin(t * (8 + (s.n % 4)) + s.n)) * 13;
      for (const e of [-1, 1]) pen.oval((s.x < 500 ? 34 : -34) + e * (4 + open * 0.6), 4 - (s.n % 3) * 8, 5.4, 11, blend('#ecc4a0', ink, dark * 0.62), e * 0.16 + (s.x < 500 ? -0.5 : 0.5));
    }
    if (o.candle) {
      const wave = Math.sin(t * 7 + s.n * 2) * 1.2;
      pen.rect(27, -36, 5, 24, blend('#f4eee0', ink, 0.3), 1);
      pen.glow(29.5, -44, 54, '255,190,90', 0.5);
      pen.blob([[29.5 + wave, -56], [33, -45], [29.5, -38], [26, -45]], '#ffd98a');
    }
    if (o.phone) {
      pen.line([[24, 40], [33, -14]], coat, 14);
      pen.glow(34, -34, 76, '190,220,255', 0.55);
      pen.rect(25, -52, 19, 34, '#cfe4ff', 3);
    } else if (o.glow) pen.glow(0, 52, 70, '190,220,255', 0.42);
  }, s.k);
}

/* ---- the room ---- */
function room(ctx: CanvasRenderingContext2D, scale: number, left: number, right: number, act: Act | undefined, dusk: number): void {
  const pen = penOn(ctx);
  ctx.setTransform(scale, 0, 0, scale, -left * scale, 0);
  // Walls of wood, darker towards the sides
  const wall = ctx.createLinearGradient(left, 0, right, 0);
  const wood = blend('#8a5a3a', '#140e14', 0.3 + dusk * 0.5);
  const far = blend('#4d3226', '#0c090e', 0.3 + dusk * 0.5);
  wall.addColorStop(0, far);
  wall.addColorStop(0.5, wood);
  wall.addColorStop(1, far);
  ctx.fillStyle = wall;
  ctx.fillRect(left, 0, right - left, H);
  for (let x = Math.floor(left / 34) * 34; x < right; x += 34) pen.rect(x, 0, 1.6, 500, 'rgba(0,0,0,0.22)');
  const [high, low] = GROUND[act?.id ?? ''] ?? ['#4a4048', '#5c4c48'];
  const back = ctx.createLinearGradient(0, 60, 0, 400);
  back.addColorStop(0, high);
  back.addColorStop(1, low);
  ctx.fillStyle = back;
  ctx.fillRect(STAGE[0], 60, STAGE[1] - STAGE[0], 340);
  if (act) scenery(pen, act.id);
  // Boards that run towards us
  pen.poly([[STAGE[0] + 24, 396], [STAGE[1] - 24, 396], [STAGE[1], 476], [STAGE[0], 476]], '#b98553');
  ctx.save();
  ctx.beginPath();
  ctx.rect(STAGE[0], 396, STAGE[1] - STAGE[0], 80);
  ctx.clip();
  for (let i = -14; i <= 14; i++) pen.line([[500 + i * 31, 396], [500 + i * 38, 476]], '#96683f', 1.4);
  const edge = ctx.createLinearGradient(0, 396, 0, 476);
  edge.addColorStop(0, 'rgba(40,16,20,0.34)');
  edge.addColorStop(0.4, 'rgba(40,16,20,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(STAGE[0], 396, STAGE[1] - STAGE[0], 80);
  ctx.restore();
}
/** What is painted on the cloth at the back. */
function scenery(pen: Pen, id: Act['id']): void {
  const { ctx } = pen;
  ctx.save();
  ctx.beginPath();
  ctx.rect(STAGE[0], 60, STAGE[1] - STAGE[0], 340);
  ctx.clip();
  if (id === 'haydn') for (const [x, y, k] of [[180, 150, 1.2], [470, 118, 0.9], [760, 170, 1.4]] as const) for (const [dx, dy, r] of [[-34, 6, 22], [0, -6, 32], [36, 4, 24]] as const) pen.oval(x + dx * k, y + dy * k, r * k * 1.3, r * k * 0.8, 'rgba(255,252,238,0.75)');
  if (id === 'bucho') for (let i = 0; i < 24; i += 2) pen.poly([[500, 410], [500 + Math.cos((i / 24) * Math.PI) * 900, 410 - Math.sin((i / 24) * Math.PI) * 900], [500 + Math.cos(((i + 1) / 24) * Math.PI) * 900, 410 - Math.sin(((i + 1) / 24) * Math.PI) * 900]], 'rgba(255,214,130,0.28)');
  if (id === 'piano') for (let i = 0; i < 9; i++) pen.rect(STAGE[0] + 20 + i * 96, 96 + ((i * 37) % 60), 60, 330, 'rgba(160,104,64,0.24)');
  if (id === 'boots') {
    pen.flow([[60, 330], [250, 300], [460, 340], [700, 290], [940, 330]], 'rgba(210,235,220,0.55)', 46);
    for (let i = 0; i < 26; i++) pen.line([[84 + i * 34, 392], [80 + i * 34 + ((i * 13) % 17), 330 - ((i * 29) % 46)]], '#2f5f42', 4);
  }
  if (id === 'phone' || id === 'yoru' || id === 'toshi') {
    const rng = mulberry(id.length * 31);
    for (let i = 0; i < 90; i++) pen.oval(STAGE[0] + rng() * 860, 66 + rng() * 250, 1 + rng() * 1.6, 1 + rng() * 1.6, `rgba(255,246,214,${(0.3 + rng() * 0.6).toFixed(2)})`);
    if (id === 'phone') pen.oval(742, 146, 38, 38, '#f3e6b8');
  }
  if (id === 'mochi') mochiScenery(pen);
  if (id === 'hae') hallScenery(pen);
  if (id === 'kaeru') pen.oval(500, 372, 118, 118, '#f6e2a8');
  // The town, with its bridge in two colours
  if (id === 'uta' || id === 'yoru' || id === 'hotaru' || id === 'kaeru' || id === 'toshi') {
    const c = id === 'yoru' || id === 'toshi' ? '#141a34' : id === 'uta' ? '#5b7f86' : id === 'kaeru' ? '#8a4a36' : '#26384c';
    const rng = mulberry(5);
    pen.flow([[60, 330], [240, 250], [430, 320], [640, 236], [950, 330], [950, 420]], blend(c, '#ffffff', 0.18), 3);
    for (let x = 80; x < 930; x += 46) {
      if (x > 420 && x < 580) continue;
      const h = 40 + rng() * 60;
      pen.rect(x, 396 - h, 42, h, c);
      pen.poly([[x - 5, 397 - h], [x + 21, 378 - h], [x + 47, 397 - h]], c);
      for (let w = 0; w < 2; w++) if (rng() > 0.4) pen.rect(x + 9 + w * 15, 410 - h, 8, 10, '#f3d27a');
    }
    // The bridge of the town: rail, posts and road, half of it green and half blue
    for (const [e, colour] of [[-1, '#4f9a6a'], [1, '#4a7fb8']] as const) {
      const over = (x: number, up: number): Dot => [500 + e * x, 352 + (x / 84) ** 2 * 34 - up];
      for (const x of [14, 36, 58, 80]) pen.line([over(x, 0), over(x, 24)], colour, 4);
      pen.flow([0, 28, 56, 84].map((x) => over(x, 24)), colour, 5);
      pen.flow([0, 28, 56, 84].map((x) => over(x, 0)), colour, 11);
    }
  }
  ctx.restore();
}
/** The frame of the stage, with the name and the clock of the hall. It hangs before everything else. */
function frame(pen: Pen, left: number, right: number, sec: number, dusk: number, feet: number): void {
  const wood = blend('#7a4c30', '#120c12', 0.16 + dusk * 0.46);
  const rim = blend('#d9ab5c', '#241812', 0.12 + dusk * 0.4);
  for (const [a, b] of [[left, STAGE[0]], [STAGE[1], right]] as const) if (b > a) pen.rect(a === left ? Math.max(left, STAGE[0] - 34) : STAGE[1], 0, 34, 482, wood);
  pen.rect(Math.max(left, STAGE[0] - 34), 0, Math.min(right, STAGE[1] + 34) - Math.max(left, STAGE[0] - 34), 62, wood);
  pen.line([[STAGE[0], 482], [STAGE[0], 62], [STAGE[1], 62], [STAGE[1], 482]], rim, 4);
  const name = [...'となり町公民館'];
  name.forEach((c, i) => pen.text(c, 500 + (i - (name.length - 1) / 2) * 40, 42, 28, rim));
  const { hour, minute } = jst(sec);
  pen.oval(716, 31, 23, 23, rim);
  pen.oval(716, 31, 20, 20, blend('#f4eee0', '#2a2024', dusk * 0.34));
  const hand = (turn: number, long: number, w: number) => pen.line([[716, 31], [716 + Math.sin(turn * TAU) * long, 31 - Math.cos(turn * TAU) * long]], '#241a1c', w);
  hand(((hour % 12) + minute / 60) / 12, 10, 3.4);
  hand(minute / 60, 16, 2.2);
  // The front of the stage and its lamps
  pen.rect(left, 474, right - left, 60, blend('#5d3b2a', '#0e0a0e', 0.24 + dusk * 0.5));
  pen.rect(STAGE[0] - 34, 472, STAGE[1] - STAGE[0] + 68, 8, blend('#c99a62', '#1a1216', dusk * 0.3));
  for (let x = STAGE[0] + 30; x < STAGE[1]; x += 80) {
    pen.rect(x - 10, 466, 20, 9, '#2a2126', 3);
    pen.glow(x, 466, 70, '255,222,160', 0.34 * feet);
  }
}
/** Two halves of cloth, one green and one blue. `shut` 1 is closed. */
function curtain(pen: Pen, shut: number, t: number): void {
  const { ctx } = pen;
  const wide = lerp(34, 436, shut);
  for (const [side, colour] of [[0, '#2f7a56'], [1, '#2d5f9a']] as const) {
    const folds = 13;
    const w = wide / folds;
    const from = side ? STAGE[1] - wide : STAGE[0];
    for (let i = 0; i < folds; i++) {
      const x = from + i * w;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, shade(colour, 0.5));
      g.addColorStop(0.42, lit(colour, 0.12));
      g.addColorStop(1, shade(colour, 0.42));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, 58);
      ctx.lineTo(x + w + 0.6, 58);
      const hem = 470 + Math.sin(t * 0.8 + i) * 1.6;
      ctx.lineTo(x + w + 0.6, hem);
      ctx.quadraticCurveTo(x + w / 2, hem + 6, x, hem);
      ctx.fill();
    }
    pen.rect(from, 452, wide, 7, '#d9ab5c');
    pen.rect(from, 462, wide, 2.4, '#d9ab5c');
  }
  // The short one that always hangs
  for (let i = 0; i < 20; i++) {
    const x = STAGE[0] + i * 43;
    pen.blob([[x, 56, 1], [x + 43, 56, 1], [x + 41, 78], [x + 21.5, 94], [x + 2, 78]], i < 10 ? '#276849' : '#264f82');
    pen.flow([[x + 2, 78], [x + 21.5, 94], [x + 41, 78]], '#d9ab5c', 3);
  }
}

/* ---- what happens in each piece ---- */
function stage(pen: Pen, f: Forms, part: Part, act: Act, t: number): void {
  const late = t - act.len;
  const bow = late > 0.4 ? Math.max(0, Math.sin(clamp01((late - 0.6) / 1.8) * Math.PI)) + Math.max(0, Math.sin(clamp01((late - 3.4) / 1.8) * Math.PI)) : 0;
  const { id } = act;
  void part;
  if (id === 'piano') return longPiano(pen, f, act, t, bow);
  if (id === 'boots') return bootBand(pen, f, act, t, bow);
  if (id === 'mochi') return mochiPiece(pen, f, act, t, bow);
  if (id === 'kagami' || id === 'hae' || id === 'mekuri') return stageMore(pen, f, act, t, bow);
  const alone = id === 'phone';
  const homeward = id === 'kaeru';
  /** Those who have not gone yet, or have come. */
  const order: Player[] = ['piano', 'flute', 'clarinet', 'strings', 'guitar', 'bass'];
  if (!(homeward && t > (cueOf(act, 'leave', 'piano')?.at ?? 0) + 2.4)) {
    keyboard(pen, f, ORDINARY, act, t, 74);
  } else keyboard(pen, f, ORDINARY, undefined, t, 74);
  for (const who of order) {
    const { x } = BAND[who];
    if (homeward) {
      const gone = cueOf(act, 'leave', who)!.at;
      const slow = who === 'bass' ? 120 : 150;
      // A lamp of their own beside everybody; whoever goes puts it out.
      const lamp = t < gone + 0.5;
      pen.line([[x + 38, FLOOR + 4], [x + 38, FLOOR - 128]], '#4a3a34', 3);
      pen.poly([[x + 26, FLOOR - 118], [x + 50, FLOOR - 118], [x + 45, FLOOR - 136], [x + 31, FLOOR - 136]], lamp ? '#ffe9a8' : '#6b5a4c');
      if (lamp) pen.glow(x + 38, FLOOR - 120, 120, '255,214,130', 0.42);
      const away = t - gone - 1.3;
      if (away > 0) {
        const to = x + away * slow;
        if (to < 1010) {
          if (who === 'piano') folk(pen, f, to, FLOOR, 0.88, BAND.piano.look, { walk: away });
          else bandsman(pen, f, who, act, -9, to, away);
        }
        continue;
      }
      if (t > gone && who !== 'piano') {
        bandsman(pen, f, who, act, t, x, undefined, Math.sin(clamp01((t - gone) / 1.2) * Math.PI));
        continue;
      }
    }
    if (alone && who !== 'piano') {
      // Out of the wings, one after another
      const comes = cueOf(act, 'join', who)?.at ?? 0;
      const k = clamp01((t - comes + 3.2) / 2.4);
      if (k <= 0) continue;
      const from = 990;
      bandsman(pen, f, who, act, t, lerp(from, x, k), k < 1 ? k * 3 : undefined, bow);
      continue;
    }
    if (who === 'piano') {
      const stop = alone ? cueOf(act, 'stop')!.at : Infinity;
      pianist(pen, f, act, t, ORDINARY, undefined, (t > stop + 1.4 && t < stop + 7.2) || late > 0.6 ? 1 : 0);
    } else bandsman(pen, f, who, act, t, x, undefined, bow);
  }
  const ting = cueOf(act, 'ting')?.at;
  // The arm goes up all through the piece, too slowly to be seen.
  const up = ting === undefined ? 0 : t < ting ? 0.04 + 0.96 * clamp01(t / (ting - 0.2)) ** 1.5 : Math.exp(-(t - ting) * 5) * 0.5 + 0.4;
  if (id !== 'phone') tortoise(pen, f, 850, FLOOR + 4, 0.72, up, ting !== undefined && t >= ting ? t - ting : 99);
}

function longPiano(pen: Pen, f: Forms, act: Act, t: number, bow: number): void {
  keyboard(pen, f, LONG, act, t, 62);
  const { x, kmh, to, chair } = runner(act, t);
  const h = hitOf(act, 'piano', t);
  const down = knock(h, 9);
  const running = t > 0 && t < act.len - 3 && kmh > 3;
  const top = cueOf(act, 'ting')!.at;
  const own = strideOf(act);
  const end = own[own.length - 1];
  // The last key: he runs, and gives up half way.
  const tired = t > end.at + 2.2;
  const lean = running ? to * Math.min(0.42, kmh / 110) : 0;
  if (chair) {
    // Somebody pushes from behind; which side that is changes with every note.
    folk(pen, f, x - to * 58, FLOOR + 6, 0.8, KETTLE_LOOK, { walk: t * 1.4, lean: to * 0.34, arms: [[[to * 26, 52], [to * 48, 60]], [[to * 34, 48], [to * 50, 56]]] });
    pen.rect(x - 24, FLOOR - 40, 48, 9, '#c8503c', 4);
    pen.line([[x, FLOOR - 34], [x, FLOOR - 8]], '#4a4450', 5);
    for (const e of [-20, 0, 20]) pen.oval(x + e, FLOOR + 1, 5, 5, '#241d22');
    pen.line([[x - 20, FLOOR - 4], [x + 20, FLOOR - 4]], '#4a4450', 4);
  }
  if (running && kmh > 30) for (let i = 1; i < 5; i++) pen.line([[x - to * (46 + i * 16), FLOOR - 26 * i], [x - to * (80 + i * 34), FLOOR - 26 * i]], 'rgba(255,248,226,0.6)', 2.4);
  const look = BAND.piano.look;
  if (t > act.len - 0.2 || t < -1) folk(pen, f, x, FLOOR + 4, 0.84, look, { lean: bow * 0.24 });
  else if (tired) folk(pen, f, x, FLOOR + 4, 0.84, look, { lean: 0.32, eyes: 'open', arms: [[[-34, 62], [-20, 84]], [[60, 44], [86, 40]]], mouth: 0.8 });
  else
    folk(pen, f, x, FLOOR + (chair ? -12 : 4), 0.84, look, { back: true, lean, walk: running && !chair ? t * Math.min(3, 1 + kmh / 24) : undefined, arms: [[[-34, 54], [-14 + to * 10, 72 - (1 - down) * 16]], [[34, 54], [14 + to * 10, 72 - (1 - down) * 16]]] });
  // Who has been sitting at the right end all the time
  const press = t >= top ? Math.exp(-(t - top) * 2) : 0;
  pen.rect(846, FLOOR - 24, 58, 34, '#8a4a40', 3);
  pen.rect(842, FLOOR - 28, 66, 7, '#a55c4e', 3);
  tortoise(pen, f, 876, FLOOR - 28, 0.6, 1 - press, 99, false);
}

function bootBand(pen: Pen, f: Forms, act: Act, t: number, bow: number): void {
  const x0 = 248;
  const gap = 68;
  const spill = cueOf(act, 'spill')!.at;
  const kettle = t > spill + 1.6;
  const at = (n: MusicNote) => x0 + BOOTS.reduce((best, k, i) => (Math.abs(k - (n.inst === 'vibes' ? BOOTS[2] : n.key)) < Math.abs(BOOTS[best] - (n.inst === 'vibes' ? BOOTS[2] : n.key)) ? i : best), 0) * gap;
  const mine = act.notes.filter((n) => n.inst === 'marimba' || n.inst === 'vibes');
  const bentE = (n: MusicNote) => (n.key > 75 && n.key < 77 && n.inst === 'marimba' && n.key !== BOOTS[3] ? x0 + 2 * gap : at(n));
  bandsman(pen, f, 'guitar', act, t, 146, undefined, bow);
  bandsman(pen, f, 'bass', act, t, 806, undefined, bow);
  // Two behind the table: one for the low boots, one for the high ones
  for (const [px, look, low] of [[x0 + 1.2 * gap, { coat: '#d9b23c', hair: 'child', tone: '#4a3028' }, true], [x0 + 5.6 * gap, { coat: '#e2e4e0', hair: 'bun', tone: '#a7a2a0', glasses: true }, false]] as const) {
    const notes = mine.filter((n) => (bentE(n) < x0 + 3.5 * gap) === low);
    const i = notes.findLastIndex((n) => n.at <= t);
    const [a, b] = [notes[i], notes[i + 1]];
    const y = 126;
    const home = 0;
    const fromX = a ? (bentE(a) - px) / 0.9 : home;
    const toX = b ? (bentE(b) - px) / 0.9 : fromX;
    const wait = a && b ? b.at - a.at : 1;
    const k = a ? smooth(clamp01((t - a.at - 0.08) / Math.max(0.1, Math.min(0.5, wait) - 0.1))) : 0;
    const hx = lerp(fromX, toX, k);
    const since = a ? t - a.at : 9;
    const until = b ? b.at - t : 9;
    const high = Math.min(1, since * 5, until * 7);
    const hand: Dot = [hx * 0.72, y - 62 - high * 22];
    folk(pen, f, px, FLOOR + 4, 0.9, look, { lean: bow * 0.24 + hx * 0.0008, mouth: 0, arms: [[[hand[0] * 0.5 - 28, 58], [hand[0] - 5, hand[1] + 4]], [[hand[0] * 0.5 + 28, 58], hand]], after: () => {
      pen.line([hand, [hx, y - 46 - high * 20]], '#dfe3e6', 3.4);
      pen.oval(hx, y - 45 - high * 20, 6, 4.4, '#eef1f3');
    } });
  }
  // The table and the boots, all of them for the left foot
  pen.rect(x0 - 46, FLOOR - 40, gap * 7 + 92, 10, '#e7dcc4', 3);
  pen.rect(x0 - 40, FLOOR - 31, gap * 7 + 80, 34, '#a8432f');
  for (let i = 0; i < 14; i++) pen.line([[x0 - 30 + i * 42, FLOOR - 30], [x0 - 34 + i * 42, FLOOR + 3]], '#8c3425', 2);
  const colours = ['#d95b43', '#f0c23c', '#3f8f6d', '#4a7fc0', '#e8e4da', '#8a5fa8', '#dd7fa0', '#3a3f58'];
  BOOTS.forEach((_, i) => {
    const x = x0 + i * gap;
    const last = mine.findLast((n) => n.at <= t && Math.abs(bentE(n) - x) < 1);
    const shake = last ? Math.exp(-(t - last.at) * 8) : 0;
    const water = i === 2 ? waterAt(t, act.cues) : 1;
    const fell = i === 2 ? between(t, spill, spill + 0.3) : 0;
    if (i === 2 && kettle) {
      // The kettle, brought in its place
      pen.at(x, FLOOR - 40, Math.sin(t * 40) * 0.05 * shake, () => {
        pen.arc(0, -36, 21, Math.PI, TAU, '#3a3438', 4);
        f.form([[-24, 0], [-27, -20], [-15, -36], [15, -36], [27, -20], [24, 0]], '#c99a3a', 6, 2);
        f.form([[22, -24], [38, -38], [43, -34], [26, -10]], '#c99a3a', 3, 1);
        pen.oval(0, -37, 6, 4, '#3a3438');
      });
      return;
    }
    pen.at(x + fell * 18, FLOOR - 40, Math.sin(t * 40) * 0.06 * shake + fell * 1.45, () => {
      const c = colours[i];
      const boot: Dot[] = [[-13, -62, 1], [15, -62, 1], [14, -26], [16, 0, 1], [-28, 0, 1], [-31, -12], [-20, -21], [-13, -30]];
      f.form(boot, c, 6, 2);
      pen.rect(-32, -4, 49, 5, shade(c, 0.45), 2);
      pen.oval(1, -62, 14, 4.4, shade(c, 0.5));
      // How much water is in it: a line outside, and the water itself when it is too full
      const high = lerp(-24, -58, clamp01(water / 1.45));
      pen.line([[-11, high], [13, high]], 'rgba(255,255,255,0.75)', 2);
      if (i === 2 && water > 1.2) pen.oval(1, -62, 13, 4, '#bfe3ee');
      if (shake > 0.05) for (const e of [-1, 1]) pen.line([[e * 22, -66 - shake * 6], [e * 28, -72 - shake * 8]], '#fff6d8', 2);
    });
    if (i === 2 && t < spill && water < 1.4 && !fell) {
      const drip = (t * 1.7) % 1;
      pen.oval(x - 20, FLOOR - 40 + drip * 38, 2.4, 3.6, '#cfeaf2');
      pen.oval(x - 20, FLOOR + 8, 8 + clamp01(t / 20) * 20, 3.4, 'rgba(190,226,236,0.75)');
    }
  });
  if (t > spill) pen.oval(x0 + 2 * gap - 4, FLOOR + 10, 26 + between(t, spill, spill + 0.8) * 70, 7, 'rgba(190,226,236,0.78)');
  // Whoever pours, and later carries the kettle in
  const pour = cueBefore(act, 'refill', t + 1.6)?.at;
  const show = pour !== undefined && t < pour + 4.4 ? [pour - 1.6, pour + 4.4] : t > spill && t < spill + 5 ? [spill, spill + 4] : undefined;
  if (show) {
    const inn = Math.min(between(t, show[0], show[0] + 1.3), 1 - between(t, show[1] - 1.2, show[1]));
    const x = lerp(40, x0 + 2 * gap - 66, inn);
    const carries = pour !== undefined && t < pour + 4.4;
    const tip = carries ? between(t, pour + 0.3, pour + 0.8) * (1 - between(t, pour + 2.4, pour + 2.8)) : 0;
    folk(pen, f, x, FLOOR + 14, 0.92, KETTLE_LOOK, { walk: inn > 0 && inn < 1 ? t : undefined, arms: [[[-32, 58], [-22, 78]], carries || !kettle ? [[40, 40], [52, 14]] : [[34, 58], [28, 80]]], after: () => {
      if (!carries && kettle) return;
      pen.at(56, 12, tip * 0.7, () => {
        f.form([[-20, 12], [-22, -4], [-12, -18], [12, -18], [22, -4], [20, 12]], '#c99a3a', 5, 1.6);
        f.form([[18, -6], [32, -18], [36, -14], [22, 6]], '#c99a3a', 2, 1);
        pen.arc(0, -16, 17, Math.PI, TAU, '#3a3438', 3.4);
      });
      if (tip > 0.8) pen.flow([[93, 12], [102, 20], [105, 52]], '#cfeaf2', 4);
    } });
  }
}

/** Where a narrow window looks. */
function focusOf(part: Part | undefined, m: number): number {
  const act = part?.act;
  if (!part || !act || m < -1.5) return 500;
  if (act.id === 'piano') return m > cueOf(act, 'ting')!.at - 1.6 ? 760 : lerp(500, runner(act, m).x, 0.8);
  if (act.id === 'boots') return 500;
  if (act.id === 'mochi') return mochiFocus(act, m);
  if (act.id === 'kagami' || act.id === 'hae' || act.id === 'mekuri') return hallFocus(act, m);
  const ting = cueOf(act, 'ting')?.at;
  if (ting !== undefined && m > (cueOf(act, 'stop')?.at ?? ting - 6) + 0.6 && m < act.len) return 800;
  if (act.id === 'kaeru') {
    const next = HOMEWARD.map(([who]) => ({ x: BAND[who].x, at: cueOf(act, 'leave', who)!.at })).find((p) => m < p.at + 3);
    return next && m > next.at - 1.5 ? next.x + 90 : 540;
  }
  if (act.id === 'phone') {
    const rings = act.cues.filter((c) => c.kind === 'ring').map((c) => c.at);
    return m < rings[0] ? 330 : m < rings[2] + 3 ? 430 : m < rings[3] - 8 ? 380 : 520;
  }
  const lead = act.notes.findLast((n) => n.at <= m && n.gain > 0.28 && n.inst in BAND && n.inst !== 'bass');
  return lead ? lerp(500, BAND[lead.inst].x, 0.4) : 500;
}

export interface Look3 {
  sec: number;
  moment: Moment;
  /** Seconds since the visitor pressed 拍手, and whether it was the wrong moment. */
  clap?: number;
  scold?: number;
  still?: boolean;
}
const eyes = new WeakMap<object, { x: number; at: number }>();
export function drawHall(ctx: CanvasRenderingContext2D, width: number, height: number, { sec, moment, clap = 99, scold = 0, still: calm = false }: Look3): void {
  const { phase, t, concert } = moment;
  const pt = phase === 'show' ? partAt(concert, t) : undefined;
  const inPart = pt ? t - pt.at : 0;
  const m = pt ? inPart - pt.music : -99;
  const act = pt?.act;
  const scale = height / H;
  const seen = width / scale;
  // The camera of a narrow window goes gently.
  const want = Math.max(STAGE[0] - 30 + seen / 2, Math.min(STAGE[1] + 30 - seen / 2, focusOf(pt, m)));
  const owner = ctx.canvas ?? ctx;
  const was = eyes.get(owner);
  const rest = seen > STAGE[1] - STAGE[0] + 60 ? 500 : want;
  const cx = !was || Math.abs(sec - was.at) > 1 || calm ? rest : was.x + (rest - was.x) * (1 - Math.exp(-(sec - was.at) * 2.6));
  eyes.set(owner, { x: cx, at: sec });
  const left = cx - seen / 2;
  const right = cx + seen / 2;
  const pen = penOn(ctx);
  const f = formsOn(pen, -1);
  ctx.lineCap = 'round';

  // How dark the hall is, and how far the curtain is shut
  const dusk = phase === 'ghost' ? 0.95 : phase === 'doors' ? 0 : phase === 'leaving' ? 0 : pt?.id === 'opening' ? between(inPart, 0.2, 3) : pt?.id === 'goodbye' ? 1 - between(inPart, 1, 5) : 1;
  const opens = pt?.act ? pt.music - 0.6 - CURTAIN : 0;
  const shut = phase === 'ghost' ? 0 : phase !== 'show' || !pt?.act ? 1 : inPart < pt.clap + 3 ? 1 - between(inPart, opens, opens + CURTAIN) : between(inPart, pt.len - CURTAIN, pt.len - 0.1);

  const world = () => ctx.setTransform(scale, 0, 0, scale, -left * scale, 0);
  if (seen > STAGE[1] - STAGE[0] + 60) still(ctx, width, height, `${act?.id}|${Math.round(dusk * 12)}|${Math.round(left)}`, (own) => room(own, scale, left, right, act, dusk), 'hall');
  else room(ctx, scale, left, right, act, dusk);
  world();

  if (phase === 'ghost') ghost(pen, f, calm ? 0 : sec);
  if (act && pt && shut < 1) {
    // For the night song and the way home the light on the stage goes too.
    const night = act.id === 'yoru' ? 0.5 * between(m, -0.5, 2) * (1 - between(m, act.len, act.len + 2)) : act.id === 'kaeru' ? 0.1 + 0.52 * clamp01(act.cues.filter((c) => c.kind === 'leave').reduce((n, c) => n + between(m, c.at + 0.4, c.at + 1.2), 0) / 6) * (1 - between(m, act.len, act.len + 1.5)) : 0;
    if (night > 0.02) {
      ctx.fillStyle = `rgba(14,12,34,${night.toFixed(3)})`;
      ctx.fillRect(STAGE[0], 60, STAGE[1] - STAGE[0], 420);
    }
    // Whoever walks off is gone behind the frame.
    ctx.save();
    ctx.beginPath();
    ctx.rect(STAGE[0], 60, STAGE[1] - STAGE[0], 440);
    ctx.clip();
    stage(pen, f, pt, act, m);
    ctx.restore();
    if (night > 0.02) {
      ctx.fillStyle = `rgba(14,12,34,${(night * 0.5).toFixed(3)})`;
      ctx.fillRect(STAGE[0], 60, STAGE[1] - STAGE[0], 420);
      const last = cueOf(act, 'leave', 'bass')?.at;
      if (last !== undefined && m > last + 3) pen.glow(830, 392, 130, '255,232,180', 0.36);
    }
    if (act.id === 'bucho' || act.id === 'toshi') {
      const stop = cueOf(act, 'stop')!.at;
      // One spotlight for the soloist, while everything waits
      const on = between(m, stop + 0.4, stop + 1.6) * (1 - between(m, act.len - 2.2, act.len - 1.6));
      if (on > 0.01) {
        ctx.fillStyle = `rgba(16,10,26,${(on * 0.6).toFixed(3)})`;
        ctx.beginPath();
        ctx.rect(STAGE[0], 60, STAGE[1] - STAGE[0], 420);
        ctx.ellipse(826, 414, 104, 92, 0, 0, TAU, true);
        ctx.fill();
        pen.poly([[766, 60], [780, 60], [922, 420], [730, 420]], `rgba(255,240,190,${(on * 0.1).toFixed(3)})`);
      }
    }
    if (act.id === 'haydn') {
      const bang = cueBefore(act, 'bang', m);
      const flash = bang ? Math.exp(-(m - bang.at) * 6) : 0;
      if (flash > 0.03) {
        ctx.fillStyle = `rgba(255,246,214,${(flash * 0.5).toFixed(3)})`;
        ctx.fillRect(STAGE[0], 60, STAGE[1] - STAGE[0], 420);
      }
    }
  }
  if (phase !== 'ghost') curtain(pen, shut, calm ? 0 : sec);
  // The woman of the hall before the curtain
  if (phase === 'show' && pt && pt.lines.length) {
    const last = pt.lines[pt.lines.length - 1];
    const end = last.at + last.len + 0.2;
    const line = pt.lines.find((l) => inPart >= l.at && inPart < l.at + l.len);
    if (inPart < end + 2.2) {
      const come = between(inPart, 0, 1.5);
      const go = between(inPart, end, end + 2.1);
      const x = lerp(lerp(cx > 500 ? right + 40 : left - 40, 500, come), left - 60, go);
      pen.glow(500, 380, 170, '255,240,200', 0.3 * come * (1 - go));
      folk(pen, f, x, 468, 1, HOST_LOOK, { walk: (come > 0 && come < 1) || go > 0 ? inPart : undefined, mouth: line ? 0.3 + 0.7 * Math.abs(Math.sin(inPart * 11)) : 0, arms: [[[-34, 58], [-14, 72]], [[34, 58], [14, 72]]], after: () => pen.rect(-15, 58, 30, 22, '#f4eee0', 2) });
    }
  }
  frame(pen, left, right, sec, dusk, phase === 'ghost' ? 0 : 0.4 + 0.6 * dusk);

  // Everybody before one
  const glow = act ? blend(GROUND[act.id][1], '#ffe6b0', 0.4) : '#8f7a5a';
  for (const [row, y, k] of [[0, 548, 0.56], [1, 600, 0.8], [2, 672, 1.2]] as const) {
    for (let x = left - 60; x < right + 60; x += 74 * k) pen.rect(x, y + 34 * k, 66 * k, 90, blend('#8c3a3a', '#0d0a10', 0.3 + dusk * 0.58), 12 * k);
    for (const s of SEATS) {
      if (s.row !== row || s.x < left - 80 || s.x > right + 80) continue;
      let x = s.x;
      let bob = 0;
      if (phase === 'ghost') continue;
      if (phase === 'doors') {
        const arrives = -DOORS + 20 + s.comes * (DOORS - 60);
        if (t < arrives) continue;
        const k2 = clamp01((t - arrives) / 9);
        x = lerp(s.x < 500 ? left - 90 : right + 90, s.x, k2);
        bob = k2 < 1 ? -44 + Math.abs(Math.sin(t * 5)) * 6 : 0;
      }
      if (phase === 'leaving') {
        const k2 = clamp01((t - concert.len - 6 - s.goes * (LEAVING - 40)) / 10);
        if (k2 >= 1) continue;
        x = lerp(s.x, s.x < 500 ? left - 90 : right + 90, k2);
        bob = k2 > 0 ? -44 + Math.abs(Math.sin(t * 5)) * 6 : 0;
      }
      head(pen, s, feelOf(s, pt, m, calm ? 0 : sec, scold), dusk, glow, sec, x, bob);
    }
  }
  if (clap < 1.4) {
    // One's own hands
    const open = Math.abs(Math.sin(clap * 13)) * 34 * (1 - clap / 2);
    const rise = Math.min(1, clap * 6, (1.4 - clap) * 5);
    for (const e of [-1, 1]) pen.at(cx + e * (26 + open), 700 - rise * 74, e * 0.3, () => {
      f.limb([[e * 34, 150], [e * 20, 84], [0, 30]], '#3b4a5c', 46);
      f.form([[-22, 34], [-24, 0], [-16, -44], [0, -58], [16, -44], [22, 0], [20, 34]], '#e2b890', 9, 2);
      for (const q of [-8, 2, 11]) pen.line([[q, -46], [q * 0.9, -8]], '#c4946c', 2);
    });
  }
}
/** Nobody is here. Theatres leave one lamp burning on the stage, so that the last to go and the first to come can see. */
function ghost(pen: Pen, f: Forms, t: number): void {
  const { ctx } = pen;
  ctx.fillStyle = 'rgba(10,8,18,0.72)';
  ctx.fillRect(STAGE[0], 60, STAGE[1] - STAGE[0], 420);
  pen.glow(500, 292, 330, '255,214,140', 0.62 + Math.sin(t * 2.3) * 0.02);
  pen.oval(500, FLOOR + 6, 170, 17, 'rgba(255,220,150,0.2)');
  pen.line([[500, FLOOR + 6], [500, 306]], '#2a2228', 5);
  pen.line([[476, FLOOR + 8], [524, FLOOR + 8]], '#2a2228', 6);
  pen.oval(500, 292, 13, 16, '#fff3cf');
  for (const e of [-1, 0, 1]) pen.flow([[500 + e * 14, 310], [500 + e * 19, 292], [500 + e * 9, 272]], '#4a3a30', 2);
  // Somebody is already waiting for his turn.
  tortoise(pen, f, 690, FLOOR + 6, 0.78, 0.04, 99);
}
