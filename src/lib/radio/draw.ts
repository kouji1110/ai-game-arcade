/**
 * The town the radio talks about, from across the river: the bridge that is half green and half blue, the
 * station clock that runs three minutes fast, the shirt on the flagpole, the tortoise. The page does not
 * explain them; the letters and the notices do.
 *
 * What stands still (hills, houses, lights) is painted once a minute on a sheet of its own (draw-houses.ts), with the
 * sky behind it and whatever moves in front. The river shows the same sheet upside down.
 */
import { clamp01, lerp, rgb } from '../film/engine';
import { jst, type Sky } from './clock';
import { paintHouses } from './draw-houses';
import { mulberry } from './rng';
import type { Slot } from './schedule';

/** The sheet with the town on it, in its own units; WATER is where the river begins. */
export const W = 1600;
export const WATER = 742;
const H = 900;

/** Blends two colours, each `#rrggbb` or the `rgb(…)` this returns, so blends can be blended again. */
export function mix(a: string, b: string, k: number): string {
  const parts = (c: string) => (c.startsWith('#') ? rgb(c) : (c.match(/\d+/g) ?? []).map(Number));
  const x = parts(a);
  const y = parts(b);
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`;
}
const see = (color: string, alpha: number) => `rgba(${(color.startsWith('#') ? rgb(color) : (color.match(/\d+/g) ?? []).map(Number)).join(',')},${alpha.toFixed(3)})`;

interface Light {
  sky: string;
  low: string;
  /** 0 by day, 1 at night. */
  dark: number;
  /** The colour of the light everything stands in. */
  wash: string;
}
const LIGHTS: readonly (readonly [number, string, string, number, string])[] = [
  [0, '#0a1130', '#26325f', 1, '#46548f'], [4.5, '#141c44', '#3d4076', 1, '#4d5894'], [6, '#5f6fae', '#f3a988', 0.55, '#a893b4'],
  [7.5, '#8fc3ea', '#fbe3c0', 0.05, '#ffeed8'], [12, '#74b9ec', '#d8eefb', 0, '#ffffff'], [15, '#7fb8e6', '#f7e4c0', 0, '#fff1d8'],
  [16.8, '#6d84bd', '#fba568', 0.35, '#eeb09c'], [18.2, '#2b3470', '#b0607a', 0.8, '#7b6fa6'], [20, '#10183c', '#303b70', 1, '#4c5a96'],
  [24, '#0a1130', '#26325f', 1, '#46548f'],
];
export function lightAt(hour: number): Light {
  const i = Math.max(1, LIGHTS.findIndex(([h]) => h >= hour));
  const [h0, s0, l0, d0, w0] = LIGHTS[i - 1];
  const [h1, s1, l1, d1, w1] = LIGHTS[i];
  const k = clamp01((hour - h0) / (h1 - h0));
  return { sky: mix(s0, s1, k), low: mix(l0, l1, k), dark: lerp(d0, d1, k), wash: mix(w0, w1, k) };
}

/** Brushes: every colour goes through the light of the hour, and far things sink into the haze. */
export interface Pen {
  ctx: CanvasRenderingContext2D;
  c: (hex: string, haze?: number) => string;
  rect: (x: number, y: number, w: number, h: number, fill: string) => void;
  shape: (fill: string, points: readonly (readonly [number, number])[]) => void;
  disc: (x: number, y: number, r: number, fill: string) => void;
  line: (points: readonly (readonly [number, number])[], stroke: string, w: number) => void;
  /** A round light, brightest in its middle. */
  glow: (x: number, y: number, r: number, color: string, alpha: number) => void;
}
export interface Scene {
  hour: number;
  sky: Sky;
  /** 0 by day, 1 at night. */
  dark: number;
  /** How much snow lies: 0 to 1. */
  cover: number;
}

export function penOn(ctx: CanvasRenderingContext2D, wash: string, low: string): Pen {
  const by = (wash.match(/\d+/g) ?? []).map(Number);
  const c = (hex: string, haze = 0) => {
    const lit = `rgb(${rgb(hex).map((v, i) => Math.round((v * by[i]) / 255)).join(',')})`;
    return haze ? mix(lit, low, haze) : lit;
  };
  const path = (points: readonly (readonly [number, number])[]) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  return {
    ctx, c,
    rect: (x, y, w, h, fill) => {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
    },
    shape: (fill, points) => {
      ctx.fillStyle = fill;
      path(points);
      ctx.closePath();
      ctx.fill();
    },
    disc: (x, y, r, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    },
    line: (points, stroke, w) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w;
      path(points);
      ctx.stroke();
    },
    glow: (x, y, r, color, alpha) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, see(color, alpha));
      g.addColorStop(0.35, see(color, alpha * 0.4));
      g.addColorStop(1, see(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    },
  };
}

/** Painted sheets, one a canvas: a page has one or two. */
const sheets = new WeakMap<object, { key: string; sheet: HTMLCanvasElement }>();
function sheetFor(owner: object, scale: number, key: string, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement | undefined {
  if (typeof document === 'undefined') return undefined;
  const there = sheets.get(owner);
  const wide = Math.round(Math.min(2800, W * scale));
  const full = `${key}|${wide}`;
  if (there?.key === full) return there.sheet;
  const sheet = there?.sheet ?? document.createElement('canvas');
  sheet.width = wide;
  sheet.height = Math.round((WATER * wide) / W);
  const ctx = sheet.getContext('2d');
  if (!ctx) return undefined;
  ctx.setTransform(wide / W, 0, 0, wide / W, 0, 0);
  paint(ctx);
  sheets.set(owner, { key: full, sheet });
  return sheet;
}

/** The light and the colours of the air at a moment, for every picture that has the town in it. */
export function outdoors(sec: number, sky: Sky) {
  const { hour: hh, minute, month } = jst(sec);
  const hour = hh + minute / 60;
  const light = lightAt(hour);
  const { dark } = light;
  const grey = sky === 'clear' || sky === 'wind' ? 0 : sky === 'snow' ? 0.35 : 0.55;
  const winter = month === 12 || month <= 2;
  const scene: Scene = { hour, sky, dark, cover: sky === 'snow' ? 1 : winter ? 0.4 : 0 };
  return {
    hour, winter, light, grey, scene,
    top: mix(light.sky, dark > 0.5 ? '#1c2440' : '#a9b2bc', grey),
    low: mix(light.low, dark > 0.5 ? '#3a4366' : '#dbe0e4', grey),
    wash: mix(light.wash, dark > 0.5 ? '#56618f' : '#e3e8ee', grey * 0.6),
  };
}

/** Where one looks from close by: the microphones of 「町の音」. */
export interface Near {
  x: number;
  y: number;
  zoom: number;
  /** No microphone stands there: somebody only looks out of a window. */
  bare?: boolean;
}

export function drawTown(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, slot: Pick<Slot, 'title' | 'start' | 'sky' | 'lines'>, on: boolean, still = false, near?: Near): void {
  if (!width || !height) return;
  const { sky } = slot;
  const { hour, winter, light, grey, top, low, wash, scene } = outdoors(sec, sky);
  const { dark } = light;
  const pen = penOn(ctx, wash, low);
  const { c, rect, shape, disc, line, glow } = pen;
  const t = still ? 0 : sec;

  // The frame: a tall one shows more sky and more river, and looks slowly from one end of the town to the other.
  const tall = Math.max(H, Math.min(1420, H + (height / width - H / W) * 420));
  const zoom = near?.zoom ?? 1;
  const scale = Math.max(width / W, height / tall) * zoom;
  const seen = { w: width / scale, h: height / scale };
  const over = (tall - H) * 0.42;
  const pan = still ? 0.56 : 0.5 + 0.5 * Math.sin(sec / 16);
  const left = near ? Math.max(0, Math.min(W - seen.w, near.x - seen.w / 2)) : (W - seen.w) * pan;
  const up = near ? near.y - seen.h * 0.46 : -over + (tall - seen.h) * 0.62;
  const foot = up + seen.h;
  ctx.setTransform(scale, 0, 0, scale, -left * scale, -up * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Sky
  const g = ctx.createLinearGradient(0, Math.min(up, 0), 0, 560);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mix(top, low, 0.45));
  g.addColorStop(1, low);
  rect(left, up, seen.w, WATER - up, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(left, up, seen.w, WATER - up);
  if (dark > 0.6 && !grey) {
    const r = mulberry(9);
    for (let i = 0; i < 150; i++) {
      const x = r() * W;
      const y = -520 + r() * 900;
      const size = 0.8 + r() * r() * 2.4;
      ctx.globalAlpha = (0.35 + 0.55 * r()) * (dark - 0.6) * 2.5 * (0.7 + 0.3 * Math.sin(t * 1.3 + i));
      disc(x, y, size, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }
  // Sun from 6 to 18, moon from 18 to 6, both left to right.
  const day = hour >= 6 && hour < 17.4;
  const run = day ? (hour - 6) / 11.4 : ((hour + 24 - 17.4) % 24) / 12.6;
  const sx = lerp(260, 1340, run);
  const sy = 400 - Math.sin(run * Math.PI) * (260 + over * 0.6);
  const veil = grey ? 0.4 : 1;
  glow(sx, sy, day ? 420 : 260, day ? mix('#fff0c0', light.low, 0.35) : '#b9c6ff', (day ? 0.75 : 0.4) * veil);
  ctx.globalAlpha = veil;
  if (day) disc(sx, sy, 44, '#fffbe6');
  else {
    ctx.fillStyle = '#fbf6dd';
    ctx.beginPath();
    ctx.arc(sx, sy, 36, -1.2, 1.2, true);
    ctx.arc(sx + 28, sy, 37, 2.0, Math.PI * 2 - 2.0);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Clouds: long flat ones, lit from below at the ends of the day
  const clouds = sky === 'clear' ? 3 : sky === 'wind' ? 5 : 9;
  const r = mulberry(41);
  for (let i = 0; i < clouds; i++) {
    const wide = 150 + r() * 230;
    const y = 60 - over * 0.5 + r() * (250 + over * 0.5);
    const speed = (sky === 'wind' ? 22 : 4) * (0.6 + r() * 0.8);
    const x = ((r() * (W + 800) + t * speed) % (W + 800)) - 500;
    const body = mix(mix(top, low, 0.5), dark > 0.5 ? '#8a94c4' : '#ffffff', dark > 0.5 ? 0.16 : 0.72);
    ctx.globalAlpha = grey ? 0.7 : 0.85;
    for (let j = 0; j < 5; j++) {
      const k = (j + 0.5) / 5;
      const hump = Math.sin(k * Math.PI) * (22 + r() * 26);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(x + wide * k, y, wide * 0.17, 9 + hump, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = mix(body, light.low, 0.45);
    ctx.beginPath();
    ctx.ellipse(x + wide / 2, y, wide * 0.52, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The town itself
  const key = `${Math.floor(sec / 60)}|${sky}`;
  const sheet = sheetFor(ctx.canvas ?? ctx, scale, key, (own) => paintHouses(penOn(own, wash, low), scene));
  if (sheet) ctx.drawImage(sheet, 0, 0, W, WATER);
  else paintHouses(pen, scene);

  // Smoke from three stoves, mornings and evenings
  if (winter || hour < 9 || hour > 16) {
    for (const [i, [x, y]] of ([[356, 452], [742, 470], [1390, 598]] as const).entries()) {
      for (let j = 0; j < 7; j++) {
        const k = (t * 0.07 + j / 7 + i * 0.3) % 1;
        ctx.globalAlpha = (1 - k) * 0.2;
        disc(x + Math.sin(t * 0.3 + j) * 8 * k + (sky === 'wind' ? 90 : 26) * k * k, y - k * 110, 5 + k * 20, mix(low, '#ffffff', 0.45));
      }
    }
    ctx.globalAlpha = 1;
  }

  // The bell of the bakery
  const ringing = slot.title === 'パン屋の鐘' || slot.title === '防災訓練';
  ctx.save();
  ctx.translate(970, 522);
  ctx.rotate(ringing ? Math.sin(t * 9) * 0.45 : Math.sin(t * 0.8) * 0.04);
  shape(c('#e7b93c'), [[-15, 26], [-10, 6], [-5, -1], [5, -1], [10, 6], [15, 26]]);
  disc(0, 29, 5, c('#8a6a1c'));
  ctx.restore();

  // The station clock, three minutes fast
  const lit = dark > 0.3;
  if (lit) glow(1185, 434, 130, '#ffe9b0', 0.5);
  disc(1185, 434, 45, c('#39404f'));
  disc(1185, 434, 38, lit ? '#fff4d2' : c('#fbfbf7'));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line([[1185 + Math.sin(a) * 31, 434 - Math.cos(a) * 31], [1185 + Math.sin(a) * 34, 434 - Math.cos(a) * 34]], '#5a5f6b', i % 3 ? 1.5 : 3);
  }
  const fast = hour * 60 + 3;
  const hand = (turn: number, len: number, w: number) =>
    line([[1185, 434], [1185 + Math.sin(turn * Math.PI * 2) * len, 434 - Math.cos(turn * Math.PI * 2) * len]], '#0f1014', w);
  hand(fast / 720, 19, 5.5);
  hand(fast / 60, 29, 3.5);

  // The shirt on the flagpole
  const flying = hour >= 7 && hour < 17;
  const fy = flying ? 366 : 560;
  const flap = Math.sin(t * (sky === 'wind' ? 7 : 2.2)) * 7;
  shape(c('#f3f4f6'), [[310, fy], [342, fy + 8 + flap * 0.4], [384, fy + 2 + flap], [388, fy + 26 + flap], [366, fy + 26 + flap], [366, fy + 78 + flap], [318, fy + 74], [318, fy + 24], [310, fy + 24]]);
  for (let i = 0; i < 4; i++) line([[320, fy + 20 + i * 15], [364, fy + 22 + i * 15 + flap * 0.8]], c('#c4261a'), 5);

  // The little windmill of the 観測小屋
  ctx.save();
  ctx.translate(1393, 566);
  line([[0, 26], [0, -14]], c('#3c4150'), 4);
  const spin = t * (sky === 'wind' ? 6 : 1.4);
  for (let i = 0; i < 3; i++) {
    const a = spin + (i / 3) * Math.PI * 2;
    line([[0, -14], [Math.cos(a) * 24, -14 + Math.sin(a) * 7]], c('#3c4150'), 2.5);
    disc(Math.cos(a) * 24, -14 + Math.sin(a) * 7, 6, c('#d2321f'));
  }
  ctx.restore();

  // Somebody fishing in the pool
  if (hour > 6 && hour < 22) {
    const dip = Math.sin(t * 1.7) * 2;
    shape(c('#5a7a4a'), [[420, 672], [424, 636], [446, 636], [452, 672]]);
    disc(435, 626, 11, c('#e8c3a0'));
    shape(c('#e0c37a'), [[414, 624], [435, 606], [456, 624]]);
    line([[446, 646], [516, 614]], c('#7a583a'), 3);
    line([[516, 614], [518, 668 + dip]], see('#ffffff', 0.5), 1.2);
    disc(518, 668 + dip, 4, c('#e0301e'));
  }

  // Two people waiting where the colours of the bridge meet (not at night)
  if (hour > 8 && hour < 21) {
    for (const [x, coat, scarf] of [[876, '#c4532d', '#f1e6d2'], [922, '#46518c', '#e0b32f']] as const) {
      const breath = Math.sin(t * 1.6 + x) * 0.8;
      shape(c(coat), [[x - 11, 684], [x - 8, 644 + breath], [x + 8, 644 + breath], [x + 11, 684]]);
      rect(x - 8, 640 + breath, 16, 6, c(scarf));
      disc(x, 630 + breath, 11, c('#e8c3a0'));
      ctx.fillStyle = c('#2e2a2c');
      ctx.beginPath();
      ctx.arc(x, 628 + breath, 12, Math.PI, 0);
      ctx.fill();
    }
  }

  // The tortoise walks along the river wall, a round about every hour
  const tx = 120 + ((sec % 3600) / 3600) * 1360;
  const nod = Math.sin(t * 2) * 1.6;
  rect(tx - 18, 682, 11, 9, c('#93a463'));
  rect(tx + 9, 682, 11, 9, c('#93a463'));
  disc(tx + 29, 674 + nod, 8.5, c('#93a463'));
  disc(tx + 32, 672 + nod, 1.6, c('#20242c'));
  ctx.fillStyle = c('#5d6b3a');
  ctx.beginPath();
  ctx.ellipse(tx, 684, 27, 24, 0, Math.PI, 0);
  ctx.fill();
  for (const dx of [-13, 0, 13]) shape(c('#7a8a4e'), [[tx + dx - 5, 680], [tx + dx - 3, 668 + Math.abs(dx) * 0.4], [tx + dx + 3, 668 + Math.abs(dx) * 0.4], [tx + dx + 5, 680]]);

  // The mast: a red lamp, and rings while the radio is heard
  const say = slot.lines.some((l) => sec - slot.start >= l.at && sec - slot.start < l.at + l.len);
  glow(240, 268, on ? 90 : 46, on ? '#ffe500' : '#ff5a3c', on ? 0.7 : 0.25 + 0.3 * (Math.sin(t * 2) > 0 ? 1 : 0));
  disc(240, 268, 8, on ? '#ffe500' : '#e0452f');
  if (on) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.4 + i / 3) % 1;
      ctx.globalAlpha = (1 - k) * (say ? 0.8 : 0.3);
      ctx.strokeStyle = '#ffe500';
      ctx.lineWidth = 4 - k * 2.5;
      for (const side of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(240, 268, 20 + k * 130, side - 0.7, side + 0.7);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // The river: the sky's colours, and the town upside down in it, broken by the current
  const deep = mix(c('#4d8ba6'), dark > 0.5 ? '#0d1536' : '#2f6f8f', 0.45);
  const water = ctx.createLinearGradient(0, WATER, 0, WATER + 330);
  water.addColorStop(0, mix(deep, low, 0.42));
  water.addColorStop(1, deep);
  ctx.fillStyle = water;
  ctx.fillRect(left, WATER, seen.w, Math.max(1, foot - WATER));
  if (sheet) {
    const k = sheet.width / W;
    const STEP = 5;
    for (let y = 0; y < foot - WATER; y += STEP) {
      // Farther from the wall the picture is longer and more broken.
      const from = WATER - 4 - y * 1.25;
      if (from < 60) break;
      const sway = Math.sin(y * 0.21 + t * 1.5) * (1 + y * 0.028) + Math.sin(y * 0.07 - t * 0.8) * (1 + y * 0.02);
      ctx.globalAlpha = Math.max(0, 0.72 - y * 0.0016);
      ctx.drawImage(sheet, 0, Math.max(0, (from - STEP * 1.25) * k), sheet.width, STEP * 1.25 * k, sway, WATER + y, W, STEP + 0.6);
    }
    ctx.globalAlpha = 1;
  }
  const glint = mix(low, '#ffffff', 0.5);
  const waves = mulberry(5);
  for (let i = 0; i < 46; i++) {
    const depth = waves();
    const y = WATER + 8 + depth * depth * 420;
    const len = 18 + waves() * 46 * (0.6 + depth);
    const x = ((waves() * (W + 200) - t * (7 + depth * 12)) % (W + 200) + W + 200) % (W + 200) - 100;
    ctx.globalAlpha = (0.12 + 0.2 * waves()) * (0.6 + 0.4 * Math.sin(t + i));
    rect(x, y, len, 1.6 + depth * 1.6, glint);
  }
  ctx.globalAlpha = 1;

  // Reeds on our own side, dark against the water
  const reeds = mulberry(77);
  const reed = mix(c('#3e4a34'), '#0b1020', 0.45 + dark * 0.2);
  for (let i = 0; i < 58; i++) {
    const side = i % 2;
    const x = left + (side ? seen.w - reeds() * reeds() * seen.w * 0.3 : reeds() * reeds() * seen.w * 0.3);
    const tip = 46 + reeds() * 96;
    const lean = (reeds() - 0.5) * 34 + Math.sin(t * (sky === 'wind' ? 3 : 1) + i) * (sky === 'wind' ? 12 : 4);
    ctx.strokeStyle = reed;
    ctx.lineWidth = 2.4 + reeds() * 2;
    ctx.beginPath();
    ctx.moveTo(x, foot + 6);
    ctx.quadraticCurveTo(x, foot - tip * 0.6, x + lean, foot - tip);
    ctx.stroke();
    if (i % 5 === 0) line([[x + lean, foot - tip], [x + lean * 1.1, foot - tip - 20]], mix(reed, c('#8a6a48'), 0.6), 7);
  }

  if (near && !near.bare) microphone(pen, near, t);
  weather(pen, { left, up, foot, w: seen.w }, sky, t, low);
}

/** The foot of the picture in shadow, for words that stand on it. */
export function shadeFor(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, height * 0.5, 0, height);
  g.addColorStop(0, 'rgba(8,11,26,0)');
  g.addColorStop(0.45, 'rgba(8,11,26,0.62)');
  g.addColorStop(1, 'rgba(8,11,26,0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, height * 0.5, width, height * 0.5);
}

/** The microphone of 「町の音」, in its grey fur against the wind. */
function microphone({ ctx, c, line }: Pen, { x, y }: Near, t: number) {
  const mx = x + 74;
  const my = y + 22;
  line([[mx, my], [mx, my + 130]], c('#2a2d36'), 6);
  line([[mx - 34, my + 172], [mx, my + 124], [mx + 34, my + 172]], c('#2a2d36'), 5);
  ctx.fillStyle = c('#a7a9b0');
  ctx.beginPath();
  ctx.ellipse(mx - 10, my - 8, 42, 24, -0.22, 0, Math.PI * 2);
  ctx.fill();
  const fur = mulberry(3);
  for (let i = 0; i < 90; i++) {
    const a = fur() * Math.PI * 2;
    const k = 0.35 + fur() * 0.7;
    const fx = mx - 10 + Math.cos(a) * 42 * k;
    const fy = my - 8 + Math.sin(a) * 24 * k - Math.cos(a) * 8 * k;
    const blow = Math.sin(t * 2 + i) * 2;
    line([[fx, fy], [fx + Math.cos(a) * 9 + 3 + blow, fy + Math.sin(a) * 9 + 3]], c(['#c9cad0', '#8b8d96', '#b4b6bd'][i % 3]), 2);
  }
}

function weather({ ctx, disc, line, rect }: Pen, f: { left: number; up: number; foot: number; w: number }, sky: Sky, t: number, low: string) {
  const high = f.foot - f.up;
  const wrap = (v: number, by: number) => ((v % by) + by) % by;
  if (sky === 'rain') {
    for (let i = 0; i < 150; i++) {
      const near = 0.5 + ((i * 7) % 10) / 10;
      const x = f.left + wrap(i * 97.3, f.w);
      const y = f.up + wrap(i * 53 + t * 900 * near, high + 60) - 30;
      ctx.globalAlpha = 0.2 + near * 0.2;
      line([[x, y], [x - 6 * near, y + 30 * near]], '#e6f0f8', 1 + near);
    }
  } else if (sky === 'snow') {
    // Three depths: dust, flakes, and a few large soft ones close by
    for (let i = 0; i < 190; i++) {
      const near = i < 110 ? 0.5 : i < 176 ? 1 : 2.6;
      const x = f.left + wrap(i * 131.7 + Math.sin(t * 0.7 + i) * 20 * near + t * 6 * near, f.w + 40) - 20;
      const y = f.up + wrap(i * 71.3 + t * (26 + (i % 5) * 6) * near, high + 40) - 20;
      ctx.globalAlpha = near > 2 ? 0.28 : near < 1 ? 0.6 : 0.9;
      disc(x, y, (1.7 + (i % 3) * 0.7) * near, '#ffffff');
    }
  } else if (sky === 'fog') {
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = 0.2;
      rect(f.left, 300 + i * 74 + Math.sin(t * 0.12 + i) * 18, f.w, 70, low);
    }
  }
  ctx.globalAlpha = 1;
}
