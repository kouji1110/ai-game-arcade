/**
 * 「一生のムービー」: a finished life as a short film that plays by itself (owner, 2026-12-22: nobody
 * wants to be quizzed about a stranger's life, but they may like to watch one).
 *
 * One line runs through the whole film. Each shot gives the line a shape, and between shots the line
 * flows from one shape into the next, so the life reads as one unbroken stroke. Everything here is a
 * pure function of the film's time: seeking, pausing and the poster all draw the same picture.
 *
 * Coordinates: (0,0) is the middle, and at least ±500 is visible both ways. Captions sit at the
 * bottom, so pictures keep to about y -400…230.
 */
import type { AirMix } from './ambience';

export type Pt = readonly [number, number];
export type Rgb = readonly [number, number, number];

export interface View {
  /** Half the visible width and height, 500 or more. */
  hw: number;
  hh: number;
}

export interface Cam {
  x: number;
  y: number;
  zoom: number;
}

export interface Shot {
  id: string;
  /** Age in this shot; the counter runs from the shot before. Title and end cards have none. */
  age?: number;
  /** Seconds, including the flow from the shot before. */
  dur: number;
  caption: string;
  /** What happens in a scene that is shown without a word: only for the list of scenes under the film. */
  silent?: string;
  /** Sky, ground colour and where the ground starts (y). */
  sky: string;
  ground: string;
  groundY: number;
  /** Where the camera looks; it closes in slowly when not given. */
  cam?: (t: number, view: View) => Cam;
  /** Where the scene comes in from, against the one before, which leaves the other way: from the right when not given.
   * [0, 0] is the same place at another time: nothing moves, one is seen through the other. */
  enter?: Pt;
  /** The camera stays and the place goes on: the scene is there at once, whole, and hides its own change (照代: a night goes by). */
  stays?: true;
  /** Where the light comes from. */
  glow?: { x: number; y: number; r: number; colour: string; a: number };
  /** The line's colour and width. */
  ink: string;
  width: number;
  /** The line's shape `t` seconds into the shot. */
  line: (t: number, view: View) => Pt[];
  /** A gap in the line, as [middle 0–1, half width 0–1]. */
  gap?: (t: number) => readonly [number, number] | undefined;
  /** What is drawn under and over the line; `a` fades it in and out. */
  under?: (ctx: CanvasRenderingContext2D, t: number, a: number, view: View) => void;
  over?: (ctx: CanvasRenderingContext2D, t: number, a: number, view: View) => void;
  /** A cut to one face as large as the screen and back again (closeup.ts), inside the shot; its picture fills the view. */
  close?: readonly Close[];
}

export interface Close {
  from: number;
  to: number;
  /** Whose face fills the picture, when it is not the person the film is about: it stands where the age does, so that nobody takes one for the other. */
  who?: string;
  /** `t` is the time in the shot, `k` 0–1 how far the cut has run. */
  draw: (ctx: CanvasRenderingContext2D, t: number, k: number, view: View) => void;
}


export interface Note {
  /** Film time in seconds. */
  at: number;
  kind: 'pluck' | 'hum' | 'pip' | 'cut' | 'bell' | 'knock';
  hz: number;
  len: number;
  gain: number;
}

export interface Film {
  /** The air of the place in a shot, by the shot's id (ambience.ts). */
  air?: Readonly<Record<string, AirMix>>;
  slug: string;
  title: string;
  /** One line for the card that leads to the film. */
  pitch: string;
  born: number;
  /** What a visitor should know before it begins (under the button). */
  before?: string;
  /** The colour of the name on the first and last card, where the ground is too dark for the usual brown. */
  card?: string;
  shots: readonly Shot[];
  notes: readonly Note[];
}

/** Seconds the line takes to flow into a new shape. */
export const FLOW = 1.8;
/** Points in the line. */
export const POINTS = 640;
/** How far past the edges scenes are drawn, for the camera to move in. */
export const MARGIN = 420;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
/** 0→1 between seconds `from` and `to`, eased. */
export const ramp = (t: number, from: number, to: number) => ease((t - from) / (to - from));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The same number for the same seed, 0–1. */
export function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function rgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, k: number): string {
  const [p, q] = [rgb(a), rgb(b)];
  return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], k))).join(',')})`;
}

/** `n` points evenly spaced along a path, so any two shapes can flow into each other. */
export function resample(path: readonly Pt[], n = POINTS): Pt[] {
  const at = [0];
  for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = at[at.length - 1];
  const out: Pt[] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const d = (total * i) / (n - 1);
    while (j < path.length - 1 && at[j] < d) j++;
    const span = at[j] - at[j - 1] || 1;
    const k = clamp01((d - at[j - 1]) / span);
    out.push([lerp(path[j - 1][0], path[j][0], k), lerp(path[j - 1][1], path[j][1], k)]);
  }
  return out;
}

/** From shape `a` to shape `b`; the change runs along the line from its start to its end. */
export function flow(a: readonly Pt[], b: readonly Pt[], k: number): Pt[] {
  if (k >= 1) return [...b];
  const n = b.length;
  return b.map((p, i) => {
    const e = ease(k * 1.7 - (i / n) * 0.7);
    return [lerp(a[i][0], p[0], e), lerp(a[i][1], p[1], e)] as Pt;
  });
}

export const filmLength = (film: Film) => film.shots.reduce((n, s) => n + s.dur, 0);

/** Which shot is on at film time `t`, and how far into it. */
export function shotAt(film: Film, t: number): { index: number; local: number } {
  let left = Math.max(0, t);
  for (let i = 0; i < film.shots.length - 1; i++) {
    if (left < film.shots[i].dur) return { index: i, local: left };
    left -= film.shots[i].dur;
  }
  const index = film.shots.length - 1;
  return { index, local: Math.min(left, film.shots[index].dur) };
}

/** Film time at which each shot starts. */
export function shotStarts(film: Film): number[] {
  let at = 0;
  return film.shots.map((s) => (at += s.dur) - s.dur);
}

/** The moment that stands for a shot in the row of its scenes: the face in it, if there is one, else late, when all of it is drawn. */
export const stillOf = (shot: Shot): number => {
  const c = shot.close?.[0];
  return c ? lerp(c.from, c.to, 0.72) : shot.dur * 0.72;
};

/** The age on the counter: it runs up while the line flows. Undefined on the title and end cards. */
export function ageAt(film: Film, t: number): number | undefined {
  const { index, local } = shotAt(film, t);
  const age = film.shots[index].age;
  if (age === undefined) return undefined;
  const before = film.shots.slice(0, index).findLast((s) => s.age !== undefined)?.age ?? age;
  return Math.round(lerp(before, age, ramp(local, 0, FLOW)));
}

/**
 * A caption in pieces that must not be broken inside: a line may turn only after 、。」 or where
 * kana gives way to a new word in kanji, katakana or a bracket.
 */
export const phrases = (text: string): string[] => text.split(/(?<=[、。！？」])(?![」、。])|(?<=[ぁ-ん])(?<![おご]|となり(?=町))(?=[一-龥々ァ-ヴ「0-9])(?!目)/u).filter(Boolean);

/** How much of the caption is to be seen, 0–1: it comes with the scene, stays as long as reading takes, and leaves the picture alone for the rest. */
export function captionAt(shot: Shot, local: number): number {
  const letters = [...shot.caption.replace('\n', '')].length;
  const until = Math.min(shot.dur, FLOW * 0.6 + 1.6 + letters / 5);
  return Math.min(1, Math.max(0, (local - FLOW * 0.6) / 0.6), Math.max(0, (until - local) / 0.4));
}

/** "1:52" */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function strokeLine(ctx: CanvasRenderingContext2D, pts: readonly Pt[], from: number, to: number) {
  ctx.beginPath();
  for (let i = from; i <= to; i++) {
    if (i === from) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.stroke();
}

const camOf = (shot: Shot, t: number, view: View): Cam => shot.cam?.(t, view) ?? { x: 0, y: 0, zoom: 1.02 + 0.07 * ease(t / shot.dur) };
/** Fades a colour out to nothing without passing through grey. */
export const clear = (hex: string, a: number) => `rgba(${rgb(hex).join(',')},${a})`;

let spare: CanvasRenderingContext2D | null | undefined;
/** An empty canvas of this size, always the same one; null where there is no page (the tests). */
function sheetFor(w: number, h: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  spare ??= document.createElement('canvas').getContext('2d');
  if (!spare) return null;
  if (spare.canvas.width !== w || spare.canvas.height !== h) [spare.canvas.width, spare.canvas.height] = [w, h];
  spare.setTransform(1, 0, 0, 1, 0, 0);
  spare.globalAlpha = 1;
  spare.clearRect(0, 0, w, h);
  spare.lineCap = 'round';
  spare.lineJoin = 'round';
  return spare;
}

/** Draws the film at time `t` on a canvas of `w`×`h` pixels. `grain` is a tile of paper texture. */
export function drawFilm(ctx: CanvasRenderingContext2D, film: Film, t: number, w: number, h: number, grain?: CanvasPattern | null): void {
  const { index, local } = shotAt(film, t);
  const shot = film.shots[index];
  const prev = film.shots[index - 1];
  const scale = Math.min(w, h) / 1000;
  const view: View = { hw: w / 2 / scale, hh: h / 2 / scale };
  const k = prev ? clamp01(local / FLOW) : 1;
  const c = ease(k);
  const from = prev ?? shot;
  const fromT = prev ? prev.dur + local : local;
  // The camera travels along the line: the old scene leaves on one side, the new one comes from the other.
  const [slideX, slideY] = shot.enter ?? [420, 0];
  /** The picture is nearly in its place before it can be seen: half in, cut at the edge, it looked like an accident. */
  const come = prev ? ease(local / 1.15) : 1;
  const camA = camOf(from, fromT, view);
  const camB = camOf(shot, local, view);
  const place = (cam: Cam, away: number, on = ctx) => {
    const z = scale * cam.zoom;
    on.setTransform(z, 0, 0, z, w / 2 - (cam.x - away * slideX) * z, h / 2 - (cam.y - away * slideY) * z);
  };
  const cam: Cam = { x: lerp(camA.x, camB.x, c), y: lerp(camA.y, camB.y, c), zoom: lerp(camA.zoom, camB.zoom, c) };

  ctx.globalAlpha = 1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  place(cam, 0);
  const X = view.hw + MARGIN;
  const Y = view.hh + MARGIN;
  const gy = lerp(from.groundY, shot.groundY, c);
  const sky = ctx.createLinearGradient(0, -view.hh, 0, gy);
  sky.addColorStop(0, mix(from.sky, shot.sky, c).replace(/\d+/g, (n) => String(Math.round(Number(n) * 0.84))));
  sky.addColorStop(1, mix(from.sky, shot.sky, c));
  ctx.fillStyle = sky;
  ctx.fillRect(-X, -Y, X * 2, Y * 2);
  const glow = (s: Shot, a: number, away: number) => {
    if (!s.glow || a <= 0) return;
    const { r, colour } = s.glow;
    const x = s.glow.x + away * slideX;
    const y = s.glow.y + away * slideY;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, clear(colour, s.glow.a * a));
    g.addColorStop(1, clear(colour, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  if (prev) glow(prev, 1 - c, -c);
  glow(shot, prev ? c : 1, (1 - come) * 0.6);
  const soil = ctx.createLinearGradient(0, gy, 0, view.hh);
  soil.addColorStop(0, mix(from.ground, shot.ground, c));
  soil.addColorStop(1, mix(from.ground, shot.ground, c).replace(/\d+/g, (n) => String(Math.round(Number(n) * 0.72))));
  ctx.fillStyle = soil;
  ctx.fillRect(-X, gy, X * 2, Y * 2);

  // At the same place one is seen through the other; elsewhere the old scene is gone before the new one comes.
  const same = !slideX && !slideY;
  // The line alone is in the picture only for a breath: it used to be more than a second in every scene.
  const out = prev && !shot.stays ? 1 - ramp(local, 0.05, same ? 0.8 : 0.6) : 0;
  const inn = shot.stays ? 1 : prev ? ramp(local, 0.45, same ? 1.5 : 1.2) : ramp(local, 0.1, 1);
  const layer = (name: 'under' | 'over') => {
    for (const [s, at, a, eye, away] of [[prev, fromT, out, camA, -c], [shot, local, inn, camB, (1 - come) * 0.6]] as const) {
      if (!s?.[name] || a <= 0) continue;
      // Half there, a scene is laid on as one sheet: limb by limb the parts of a body would show through each other.
      const sheet = a < 1 ? sheetFor(w, h) : null;
      const c2 = sheet ?? ctx;
      c2.save();
      place(eye, away, c2);
      c2.globalAlpha = sheet ? 1 : a;
      s[name]!(c2, at, sheet ? 1 : a, view);
      c2.restore();
      if (!sheet) continue;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = a;
      ctx.drawImage(sheet.canvas, 0, 0);
      ctx.restore();
    }
  };
  layer('under');

  place(cam, 0);
  const shape = resample(shot.line(local, view));
  const pts = prev && k < 1 ? flow(resample(prev.line(fromT, view)), shape, k) : shape;
  ctx.globalAlpha = 1;
  const width = lerp(from.width, shot.width, c);
  const gap = shot.gap?.(local);
  const draw = () => {
    if (gap && gap[1] > 0) {
      ctx.lineCap = 'butt';
      strokeLine(ctx, pts, 0, Math.max(1, Math.floor((gap[0] - gap[1]) * (POINTS - 1))));
      strokeLine(ctx, pts, Math.min(POINTS - 2, Math.ceil((gap[0] + gap[1]) * (POINTS - 1))), POINTS - 1);
    } else strokeLine(ctx, pts, 0, POINTS - 1);
  };
  // A soft shadow under the tape, then the tape, then the light along it when it is seen close.
  ctx.save();
  ctx.translate(width * 0.12, width * 0.3 + 3);
  ctx.strokeStyle = 'rgba(20,8,20,0.16)';
  ctx.lineWidth = width * 1.05;
  draw();
  ctx.restore();
  ctx.strokeStyle = mix(from.ink, shot.ink, c);
  ctx.lineWidth = width;
  draw();
  if (width > 24) {
    ctx.save();
    ctx.translate(0, -width * 0.22);
    ctx.strokeStyle = 'rgba(255,225,180,0.2)';
    ctx.lineWidth = width * 0.16;
    draw();
    ctx.restore();
  }
  layer('over');
  for (const c of shot.close ?? []) {
    // A plain cut: a face half seen through would show how it is put together.
    if (local < c.from || local >= c.to) continue;
    ctx.save();
    // A little high, so that the words below do not lie on the chin.
    place({ x: 0, y: view.hh > view.hw ? 95 : 42, zoom: 1 }, 0);
    ctx.globalAlpha = 1;
    c.draw(ctx, local, clamp01((local - c.from) / (c.to - c.from)), view);
    ctx.restore();
  }

  // The lens: darker corners and a paper grain that shimmers a few times a second.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  const v = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.56);
  v.addColorStop(0, 'rgba(24,8,24,0)');
  v.addColorStop(1, 'rgba(24,8,24,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  if (grain) {
    const tick = Math.floor(t * 8);
    ctx.save();
    ctx.translate(-rand(tick) * 200, -rand(tick + 0.5) * 200);
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, w + 200, h + 200);
    ctx.restore();
  }
}
