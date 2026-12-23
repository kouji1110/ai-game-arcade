/**
 * The two places of 「傘を、お返しします」: the station's desk before its window, and the up platform. Each half is
 * 360 wide and 540 high; on a wider or taller screen there is more sky and more wall.
 */
import { clamp01, lerp } from '../../film/engine';
import { lightAt } from '../draw';
import { mulberry } from '../rng';
import { blend, lit, shade, type Dot, type Pen } from './pen';
import type { KasaSky } from './script';
import { BLUE, GREEN, pole } from './umbrella';

export interface Air {
  t: number;
  sky: KasaSky;
  /** 0 by day, 1 at night. */
  dark: number;
  top: string;
  low: string;
  /** A thing far off, sunk into the hour and the weather. */
  far(colour: string, k?: number): string;
}
export function airAt(hour: number, sky: KasaSky, t: number): Air {
  const light = lightAt(hour);
  const grey = { clear: 0, wind: 0.42, cloud: 0.66, snow: 0.78, sleet: 0.86 }[sky];
  const night = light.dark > 0.5;
  const top = blend(light.sky, night ? '#1d2436' : sky === 'sleet' ? '#8b98a6' : '#a9b6c2', grey);
  const low = blend(light.low, night ? '#313a50' : sky === 'sleet' ? '#b4bec6' : '#dbe1e5', grey);
  const mist = night ? '#1a2240' : '#b9c5cf';
  return {
    t, sky, dark: light.dark, top, low,
    far: (c, k = 0.7) => blend(blend(c, mist, grey * 0.36), '#111936', light.dark * k),
  };
}
const LAMP = '255,214,140';
const WINDOW = '#ffd982';

/** From left to right far beyond both edges, so that a wide screen has no end of the world. */
const [L, R] = [-160, 520];

function heavens(p: Pen, a: Air, high: number, floor: number): void {
  const g = p.ctx.createLinearGradient(0, high, 0, floor);
  g.addColorStop(0, a.top);
  g.addColorStop(1, a.low);
  p.ctx.fillStyle = g;
  p.ctx.fillRect(L, high, R - L, floor - high);
  const calm = a.sky === 'clear';
  if (a.dark > 0.55 && (calm || a.sky === 'wind')) {
    const r = mulberry(41);
    for (let i = 0; i < 46; i++) {
      const [x, y, size] = [L + r() * (R - L), high + r() * (floor - high) * 0.7, 0.8 + r() * 1.1];
      p.ctx.globalAlpha = (a.dark - 0.5) * (0.6 + 0.4 * Math.sin(a.t * 1.7 + i * 2.1));
      p.oval(x, y, size, size, '#ffffff');
    }
    p.ctx.globalAlpha = 1;
  }
  if (calm) return;
  // Clouds: long flat ones, or torn by the wind
  const r = mulberry(a.sky === 'wind' ? 12 : 5);
  const drift = a.t * (a.sky === 'wind' ? 34 : 2.2);
  const span = R - L + 260;
  for (let i = 0; i < 9; i++) {
    const w = 90 + r() * 120;
    const h = a.sky === 'wind' ? 7 + r() * 8 : 14 + r() * 18;
    const x = L - 130 + ((((r() * span + drift * (0.6 + r() * 0.8)) % span) + span) % span);
    const y = high + 14 + (i / 9) * (floor - high) * 0.62 + r() * 12;
    p.ctx.globalAlpha = 0.5;
    p.blob([[x - w / 2, y + h * 0.3], [x - w * 0.2, y - h * 0.5], [x + w * 0.16, y - h * 0.62], [x + w / 2, y + h * 0.1], [x + w * 0.2, y + h * 0.5], [x - w * 0.3, y + h * 0.55]], i % 2 ? blend(a.low, '#ffffff', a.dark > 0.5 ? 0.04 : 0.3) : blend(a.top, '#5f6b7c', 0.22));
  }
  p.ctx.globalAlpha = 1;
}

interface House { x: number; w: number; h: number; lit: boolean[]; roof: number }
function row(seed: number, from: number, to: number, low: number, high: number): House[] {
  const r = mulberry(seed);
  const out: House[] = [];
  for (let x = from; x < to; ) {
    const w = 24 + r() * 30;
    out.push({ x, w, h: low + r() * (high - low), lit: [r() < 0.5, r() < 0.4, r() < 0.3], roof: r() });
    x += w + 1 + r() * 5;
  }
  return out;
}
const FAR_TOWN = row(31, L, R, 16, 40);
const STREET = row(77, L, R, 34, 62);
function houses(p: Pen, a: Air, list: readonly House[], ground: number, wall: string, roof: string): void {
  for (const h of list) {
    p.rect(h.x, ground - h.h, h.w, h.h + 2, a.far(blend(wall, '#8f9aa8', h.roof * 0.3)));
    if (h.roof < 0.7) p.poly([[h.x - 3, ground - h.h], [h.x + h.w * 0.5, ground - h.h - 8 - h.roof * 10], [h.x + h.w + 3, ground - h.h]], a.far(roof));
    else p.rect(h.x - 1, ground - h.h - 3, h.w + 2, 4, a.far(roof));
    h.lit.forEach((on, i) => {
      const y = ground - h.h + 7 + i * 13;
      if (y < ground - 8) p.rect(h.x + 5 + ((i * 9) % Math.max(6, h.w - 14)), y, 6, 6.5, a.dark > 0.3 && on ? WINDOW : a.far('#7e8b99', 0.8));
    });
  }
}

/** 3番バス, its wheels on `y`; `load` is what looks out of its window. */
export function bus(p: Pen, a: Air, x: number, y: number, way: 1 | -1, load?: () => void): void {
  p.at(x, y, 0, () => {
    p.ctx.scale(way * 1.4, 1.4);
    if (load) load();
    p.rect(-35, -31, 72, 27, a.far('#f0e6cf', 0.45), 5);
    p.rect(-35, -15, 72, 11, a.far('#c9582f', 0.45), 2);
    for (let i = 0; i < 4; i++) p.rect(-30 + i * 15, -27, 12, 10, a.dark > 0.3 ? WINDOW : '#a9c3d2', 1.5);
    p.rect(30, -27, 7, 14, a.dark > 0.3 ? '#ffe9b4' : '#a9c3d2', 1.5);
    for (const wx of [-22, 22]) {
      p.oval(wx, -3, 6.5, 6.5, '#23242c');
      p.oval(wx, -3, 2.6, 2.6, '#9aa1ae');
    }
    p.ctx.scale(way, 1);
    p.oval(way * 6, -9.5, 5.4, 4.6, '#fffaf0');
    p.text('3', way * 6, -6.2, 8.5, '#22222a');
  });
  if (a.dark > 0.3) p.glow(x + way * 56, y - 14, 36, LAMP, 0.55);
}

function snowOn(p: Pen, a: Air, pts: readonly Dot[], w: number): void {
  if (a.sky === 'snow') p.flow(pts, blend('#ffffff', '#5a6a96', a.dark * 0.35), w);
}

/** Where the bus is, which way it goes, and what looks out of its window. */
export interface Bus { x: number; way: 1 | -1; load?: 'broom' | 'new' }
const loadOf = (p: Pen, b: Bus) => b.load && (() => p.at(-12, -24, -1.02, () => pole(p, b.load!, -46, 6), 0.62));

export interface Platform {
  /** The day of the month on the calendar. */
  date: number;
  week: string;
  /** Seconds since she put today's page on, where that is shown. */
  page?: number;
  /** The cloth lies over the railing of the bridge, 0 to 1. */
  caught: number;
  /** The hut is speaking. */
  hut: boolean;
  /** The broom still has its stick. */
  broom: boolean;
  /** The train: 0 not here, 1 stands at the platform; `leaving` 0 to 1. */
  train: number;
  leaving: number;
  bus?: Bus;
  /** She has gone, with her case: the receiver hangs down by its cord. */
  hanging: boolean;
}

const DECK = 318;
/** Everything beyond the platform. */
export function beyond(p: Pen, a: Air, q: Platform, high: number): void {
  heavens(p, a, high, 330);
  p.blob([[L, 330, 1], [L, 262], [-60, 236], [40, 258], [130, 222], [230, 250], [330, 214], [430, 250], [R, 236], [R, 330, 1]], a.far(a.sky === 'snow' ? '#c5d0d8' : '#8ea3ab', 0.66));
  p.blob([[L, 330, 1], [L, 290], [-40, 268], [60, 288], [170, 262], [280, 284], [400, 262], [R, 284], [R, 330, 1]], a.far(a.sky === 'snow' ? '#a9b7bd' : '#6d8583', 0.7));
  houses(p, a, FAR_TOWN, 326, '#dcd5c8', '#6d6a76');
  // The river, with the light of the sky in it
  p.rect(L, 326, R - L, 76, blend(a.low, a.dark > 0.5 ? '#0d1430' : '#6f93a8', 0.45));
  const r = mulberry(8);
  for (let i = 0; i < 30; i++) {
    const [x, y, w] = [L + r() * (R - L), 344 + r() * 52, 14 + r() * 40];
    p.line([[x + Math.sin(a.t * 0.8 + i) * 4, y], [x + w + Math.sin(a.t * 0.8 + i) * 4, y]], blend(a.low, '#ffffff', a.dark > 0.5 ? 0.1 : 0.45), 1.3);
  }
  // The bridge: the left half green, the right half blue
  const SEAM = 96;
  for (const x of [-120, -28, 60, 152, 244, 336, 430]) {
    p.rect(x - 6, DECK + 8, 12, 58, a.far('#8b919c'));
    p.rect(x - 9, DECK + 60, 18, 7, a.far('#737985'));
  }
  if (q.bus) bus(p, a, q.bus.x, DECK, q.bus.way, loadOf(p, q.bus) || undefined);
  const span = (from: number, to: number, colour: string) => {
    const c = a.far(colour, 0.52);
    p.rect(from, DECK, to - from, 14, c);
    p.rect(from, DECK + 11, to - from, 4, shade(c, 0.3));
    p.rect(from, DECK - 23, to - from, 4.4, c);
    p.rect(from, DECK - 11, to - from, 2.4, c);
    for (let x = from + 5; x < to; x += 13) p.rect(x, DECK - 21, 2.8, 22, c);
    snowOn(p, a, [[from, DECK - 24], [to, DECK - 24]], 3);
  };
  span(L, SEAM, GREEN);
  span(SEAM, R, BLUE);
  if (q.caught > 0) {
    // Over the railing, green on green and blue on blue: only its folds show, and then hardly those.
    const seen = 1 - q.caught;
    const [g, b] = [a.far(GREEN, 0.52), a.far(BLUE, 0.52)];
    const sag = Math.sin(a.t * 4) * 1.4;
    p.blob([[SEAM - 34, DECK - 24, 1], [SEAM, DECK - 25, 1], [SEAM, DECK + 4 + sag, 1], [SEAM - 16, DECK + 1], [SEAM - 33, DECK + 5 + sag, 1]], blend(g, lit(GREEN, 0.5), seen));
    p.blob([[SEAM, DECK - 25, 1], [SEAM + 35, DECK - 24, 1], [SEAM + 34, DECK + 3 - sag, 1], [SEAM + 17, DECK + 7], [SEAM, DECK + 4 + sag, 1]], blend(b, lit(BLUE, 0.5), seen));
    p.flow([[SEAM - 22, DECK - 22], [SEAM - 20, DECK - 6], [SEAM - 23, DECK + 1]], shade(g, 0.16), 1.6);
    p.flow([[SEAM + 14, DECK - 22], [SEAM + 17, DECK - 8], [SEAM + 15, DECK + 3]], shade(b, 0.16), 1.6);
  }
  // The 観測小屋 at the foot of the bridge
  p.rect(262, DECK - 30, 34, 32, a.far('#efe7d6', 0.6));
  p.poly([[256, DECK - 29], [279, DECK - 47], [302, DECK - 29]], a.far('#8a4a3a', 0.6));
  p.rect(271, DECK - 21, 15, 12, q.hut || a.dark > 0.3 ? '#ffe08a' : a.far('#7d919c'), 1);
  if (q.hut) p.glow(278, DECK - 15, 46, '255,226,110', 0.75);
  const turn = a.t * (a.sky === 'wind' ? 9 : 1.3);
  p.line([[279, DECK - 46], [279, DECK - 64]], a.far('#4a4f5a'), 2);
  for (let i = 0; i < 3; i++) p.oval(279 + Math.cos(turn + i * 2.1) * 10, DECK - 64 + Math.sin(turn + i * 2.1) * 2.6, 2.6, 2.6, a.far('#59606e'));

  // The near bank and the up line, where nothing has passed for seven years
  p.blob([[L, 440, 1], [L, 398], [-20, 391], [90, 397], [210, 390], [330, 398], [R, 392], [R, 440, 1]], a.far(a.sky === 'snow' ? '#dfe6ea' : '#a39a6e'));
  p.rect(L, 426, R - L, 48, a.far(a.sky === 'snow' ? '#d3dbe0' : '#8d8478'));
  for (let x = L; x < R; x += 22) p.poly([[x, 442], [x + 12, 442], [x + 9, 462], [x - 5, 462]], a.far('#5e5048'));
  p.rect(L, 440, R - L, 4.4, a.far('#9a6a4c'));
  p.rect(L, 440, R - L, 1.4, a.far('#d6a988'));
  p.rect(L, 456, R - L, 5.4, a.far('#8a5a40'));
  p.rect(L, 456, R - L, 1.6, a.far('#d6a988'));
  const w = mulberry(3);
  for (let i = 0; i < 44; i++) {
    const x = L + w() * (R - L);
    const [y, h] = [448 + w() * 20, 11 + w() * 17];
    const bend = (a.sky === 'wind' ? -13 - 5 * Math.sin(a.t * 7 + i) : Math.sin(a.t * 0.9 + i) * 1.4) + (w() - 0.5) * 8;
    p.flow([[x, y], [x + bend * 0.35, y - h * 0.6], [x + bend, y - h]], a.far(i % 3 ? '#a99f66' : '#7f8350'), 1.7);
  }
  if (q.train > 0) train(p, a, lerp(620, 0, q.train) - q.leaving * q.leaving * 900);
}

/** One old carriage, its door open where the platform is free. */
function train(p: Pen, a: Air, x: number): void {
  p.ctx.save();
  p.ctx.translate(x, 0);
  const inside = a.dark > 0.2 ? '#ffe3a3' : '#e9dcc0';
  p.rect(-150, 276, 640, 180, a.far('#efe4cc', 0.42), 10);
  p.rect(-150, 382, 640, 50, a.far('#2f6f73', 0.42));
  p.rect(-150, 376, 640, 6, a.far('#c79b4c', 0.42));
  p.rect(-150, 284, 640, 7, a.far('#cfc2a6', 0.5));
  for (let i = -2; i < 6; i++) {
    if (i === 0) continue;
    const wx = 30 + i * 84;
    p.rect(wx, 304, 66, 56, a.far('#8d8371', 0.45), 5);
    p.rect(wx + 4, 308, 58, 48, inside, 3);
    p.rect(wx + 32, 308, 3, 48, a.far('#8d8371', 0.45));
    p.rect(wx + 4, 340, 58, 16, blend(inside, '#8a3d33', 0.5));
  }
  p.rect(28, 296, 64, 138, a.far('#8d8371', 0.45), 4);
  // The door is open: a pole, a strap to hold, the window on the other side
  p.rect(33, 301, 54, 133, blend(inside, '#ffffff', 0.25), 2);
  p.rect(41, 316, 38, 40, a.far('#9fc0cf', 0.6), 3);
  p.rect(33, 380, 54, 40, blend(inside, '#8a3d33', 0.5));
  p.rect(33, 420, 54, 14, blend(inside, '#6d6456', 0.5));
  p.rect(74, 301, 2.6, 120, '#a39a86');
  p.rect(48, 301, 1.8, 14, '#6d6456');
  p.arc(49, 320, 5, 0, 7, '#6d6456', 2);
  p.rect(18, 301, 13, 133, a.far('#d9cdb0', 0.45), 2);
  if (a.dark > 0.2) p.glow(60, 380, 130, LAMP, 0.4);
  p.rect(-150, 432, 640, 12, a.far('#3b3d47', 0.5));
  p.ctx.restore();
}

/** A block of pages. It is as thick as the days before the 14th, here and there. */
export function calendar(p: Pen, x: number, y: number, date: number, week: string, page?: number): void {
  const thick = 14 - date;
  p.rect(x - 24, y - 10, 48, 11, '#7b5b40', 2);
  for (let i = thick; i > 0; i--) p.rect(x - 22 - i * 0.95, y + i * 1.55, 44, 50, i % 2 ? '#cfc6b2' : '#f1eadb', 1);
  const sheetAt = (d: number, w: string) => {
    p.rect(x - 22, y, 44, 50, '#fffdf7', 1);
    p.rect(x - 22, y, 44, 8, w === '日' || d === 11 ? '#b9584c' : '#59606e', 1);
    p.text(String(d), x, y + 35, 29, w === '日' || d === 11 ? '#b03f33' : '#1d1d24');
    p.text(w, x, y + 46.5, 9, '#6d6a70');
  };
  if (page !== undefined && page < 1.5) {
    // This morning's page goes on top of yesterday's, which was tomorrow's.
    sheetAt(date + 1, '日月火水木金土'[('日月火水木金土'.indexOf(week) + 1) % 7]);
    const k = clamp01(page / 1.3);
    p.ctx.save();
    p.ctx.translate(0, y);
    p.ctx.transform(1, 0, (1 - k) * -0.5, 0.12 + 0.88 * k, 0, 0);
    p.ctx.translate(0, -y);
    sheetAt(date, week);
    p.ctx.restore();
  } else sheetAt(date, week);
}

/** The platform itself, and what stands on it behind her. */
export function platform(p: Pen, a: Air, q: Platform): void {
  const floor = a.sky === 'snow' ? '#eef1f4' : a.sky === 'sleet' ? '#8f979f' : '#c3bfb6';
  p.rect(L, 466, R - L, 240, floor);
  p.rect(L, 466, R - L, 5, blend(floor, '#ffffff', 0.55));
  p.rect(L, 471, R - L, 3, shade(floor, 0.24));
  if (a.sky !== 'snow') {
    for (let x = L; x < R; x += 34) p.rect(x, 482, 26, 4.6, '#efe9d9');
    p.flow([[20, 540], [44, 522], [38, 508], [70, 490]], shade(floor, 0.18), 1.4);
    p.flow([[196, 540], [214, 528], [260, 531]], shade(floor, 0.18), 1.4);
  } else for (const [x, y] of [[150, 512], [166, 519], [184, 511], [130, 521]]) p.oval(x, y, 6.5, 2.8, '#c5ced8', 0.2);
  if (a.sky === 'sleet') for (const [x, y, w] of [[70, 520, 46], [286, 530, 34], [180, 534, 26]]) p.oval(x, y, w, 5, blend(a.low, '#ffffff', 0.2));

  // The bench, with her case
  for (const x of [16, 100]) {
    p.rect(x, 476, 6, 34, '#5a4032', 1.5);
    p.rect(x - 7, 506, 20, 5, '#5a4032', 1.5);
  }
  p.rect(2, 470, 118, 7, '#9b704d', 2);
  p.rect(2, 479, 118, 5.4, '#83593b', 2);
  p.rect(2, 470, 118, 2, '#c39671', 1);
  if (!q.hanging) {
    p.rect(34, 430, 60, 40, '#6f4630', 6);
    p.rect(34, 430, 60, 13, '#875a40', 6);
    p.rect(34, 446, 60, 3, '#4e2f20');
    p.rect(46, 430, 5, 40, '#4e2f20');
    p.rect(77, 430, 5, 40, '#4e2f20');
    p.arc(64, 430, 9, Math.PI, 0, '#4e2f20', 4);
    p.rect(58, 452, 13, 11, '#e7d9b4', 1);
    snowOn(p, a, [[37, 429], [91, 429]], 5);
  }
  snowOn(p, a, [[4, 469], [30, 468]], 5);

  // The post with its lamp, the board, the calendar and the telephone
  p.rect(306, -400, 30, 900, '#efe6d3');
  p.rect(306, -400, 8, 900, '#cfc4ad');
  p.rect(306, 430, 30, 70, '#7d5a41');
  p.rect(306, 430, 8, 70, '#634531');
  p.rect(300, 496, 42, 10, '#8d8a86', 2);
  p.flow([[308, 22], [290, 14], [272, 24]], '#59606e', 5);
  p.blob([[252, 46, 1], [260, 30], [272, 24], [284, 30], [292, 46, 1]], '#3f6d74');
  p.rect(252, 45, 40, 3.4, '#e8e2d2', 1.5);
  p.oval(272, 49, 9, 6.5, a.dark > 0.25 ? '#fff3c9' : '#e6e1d4');
  p.rect(298, 72, 46, 66, '#5d6472', 3);
  p.rect(300, 74, 42, 62, '#fbfaf5', 2);
  p.text('上', 321, 100, 23, '#1d1d24');
  p.text('り', 321, 126, 23, '#1d1d24');
  calendar(p, 322, 222, q.date, q.week, q.page);
  telephone(p, a, q);
  if (q.broom) {
    p.at(352, 498, -0.055, () => {
      pole(p, 'broom', -226, -40);
      brush(p);
    });
  } else p.at(346, 512, 1.32, () => brush(p));
  snowOn(p, a, [[255, 32], [272, 22], [289, 31]], 4);
}
/** The twigs of a bamboo broom, bound with wire; the stick goes in at the top. */
function brush(p: Pen): void {
  for (let i = -7; i <= 7; i++) p.flow([[i * 0.7, -52], [i * 1.6, -26], [i * 2.7 + (i % 2) * 2, 8 + (i % 3) * 2]], i % 2 ? '#8b7340' : '#b3985a', 2.2);
  for (const y of [-49, -44, -39]) p.line([[-6.4, y], [6.4, y - 1.4]], '#6b6f7a', 2.2);
}

function telephone(p: Pen, a: Air, q: Platform): void {
  const c = '#e88aa4';
  p.rect(262, 378, 60, 6, '#8a6a4c', 2);
  p.poly([[300, 384], [310, 384], [310, 404]], '#6f5239');
  p.blob([[268, 378, 1], [270, 340], [276, 326], [308, 326], [312, 340], [314, 378, 1]], shade(c, 0.3));
  p.blob([[266, 377, 1], [269, 341], [275, 328], [304, 327], [308, 340], [310, 377, 1]], c);
  p.oval(288, 355, 14.5, 14.5, '#fff6ee');
  for (let i = 0; i < 9; i++) p.oval(288 + Math.cos(i * 0.62 - 0.6) * 10, 355 + Math.sin(i * 0.62 - 0.6) * 10, 2.1, 2.1, '#5b3f4a');
  p.oval(288, 355, 4.4, 4.4, c);
  p.rect(280, 331, 16, 3.4, '#5b3f4a', 1.5);
  p.flow([[270, 344], [276, 331], [290, 329]], '#ffc9d6', 2.2);
  // The cradle; the cord goes to her ear, or hangs
  p.rect(262, 333, 9, 4, '#5b3f4a', 1.5);
  if (q.hanging) {
    const s = Math.sin(a.t * 1.6) * 7;
    p.flow([[269, 366], [258, 384], [252 + s, 418]], '#26232c', 3);
    p.at(252 + s, 430, 0.9 + s * 0.02, () => {
      p.flow([[-3, -13], [-6, 0], [2, 13]], '#26232c', 8);
      p.oval(0, -14, 7, 5, '#26232c', 0.4);
      p.oval(6, 15, 6, 5, '#26232c', -0.4);
    });
  }
  if (a.dark > 0.3) p.glow(288, 340, 24, '255,240,220', 0.16);
}
/** The cord from the pink telephone to the receiver at her ear; curled. */
export function cordTo(p: Pen, [x, y]: Dot, t: number): void {
  const pts: Dot[] = [];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    const sag = Math.sin(k * Math.PI) * 30;
    pts.push([lerp(271, x, k) + Math.cos(i * 1.75) * 2, lerp(368, y, k) + sag + Math.sin(i * 1.75) * 2 + Math.sin(t * 1.1) * k]);
  }
  p.flow(pts, '#26232c', 1.7);
}

/** The town through the station's window: the street of 3番バス and the house with three floors. */
export function outside(p: Pen, a: Air, q: { bus?: Bus; half: boolean; kohaku: boolean; metan: boolean }, high: number): void {
  heavens(p, a, high, 330);
  p.blob([[L, 330, 1], [L, 250], [20, 232], [120, 256], [220, 226], [330, 250], [R, 236], [R, 330, 1]], a.far(a.sky === 'snow' ? '#c5d0d8' : '#8ea3ab', 0.66));
  houses(p, a, STREET, 316, '#e2d8c6', '#5f6474');
  // The house of the 1st and the 3rd floor
  const [hx, hw] = [118, 74];
  p.rect(hx, 226, hw, 92, a.far('#e6dcc9', 0.6));
  p.rect(hx - 4, 220, hw + 8, 8, a.far('#5b4a45', 0.6), 2);
  snowOn(p, a, [[hx - 3, 219], [hx + hw + 3, 219]], 4);
  const pane = (y: number, colour: string | undefined, on: boolean) => {
    const w = hw - 26;
    p.rect(hx + 11, y, w + 4, 21, a.far('#7a6a58', 0.6), 1.5);
    p.rect(hx + 13, y + 2, w, 17, colour ? (on || a.dark > 0.3 ? '#ffe3a0' : '#93a7b4') : a.far('#4c5563', 0.7));
    if (colour) {
      p.rect(hx + 13, y + 2, w * 0.34, 17, a.far(colour, 0.45));
      if (!q.half) p.rect(hx + 13 + w * 0.66, y + 2, w * 0.34, 17, a.far(colour, 0.45));
    }
    if (on) p.glow(hx + 37, y + 10, 42, '255,222,130', 0.6);
  };
  pane(233, BLUE, q.metan);
  pane(262, undefined, false);
  pane(291, GREEN, q.kohaku);
  p.rect(L, 316, R - L, 40, a.far(a.sky === 'snow' ? '#e3e9ed' : '#a8a49d'));
  p.rect(L, 316, R - L, 3, a.far('#d9d4ca'));
  if (q.bus) bus(p, a, q.bus.x, 334, q.bus.way, loadOf(p, q.bus) || undefined);
}

export interface Desk {
  date: number;
  week: string;
  /** Somebody is on the line. */
  line: boolean;
  /** The clamp holds nothing. */
  empty: boolean;
}
/** The room round the window. */
export function room(p: Pen, a: Air, q: Desk, high: number): void {
  const wall = '#7d8d85';
  const [x0, x1, y0, y1] = [60, 300, 22, 336];
  const { ctx } = p;
  ctx.fillStyle = wall;
  ctx.beginPath();
  ctx.rect(L, high, R - L, 460 - high);
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.fill('evenodd');
  for (let x = L; x < R; x += 40) if (x < x0 - 12 || x > x1 + 12) p.rect(x, high, 1.4, 460 - high, shade(wall, 0.14));
  p.rect(L, 352, R - L, 6, shade(wall, 0.2));
  p.rect(L, 358, R - L, 102, shade(wall, 0.32));
  const frame = '#e4d8c0';
  p.rect(x0 - 11, y0 - 11, x1 - x0 + 22, 11, frame, 2);
  p.rect(x0 - 11, y0 - 11, 11, y1 - y0 + 14, frame, 2);
  p.rect(x1, y0 - 11, 11, y1 - y0 + 14, frame, 2);
  p.rect(x0 - 17, y1, x1 - x0 + 34, 11, lit(frame, 0.4), 2);
  p.rect(x0 - 17, y1 + 9, x1 - x0 + 34, 5, shade(frame, 0.32), 1);
  p.rect(x0, y0 + 74, x1 - x0, 4.6, shade(frame, 0.08));
  p.rect(x0, y0, x1 - x0, 3, shade(frame, 0.35));
  calendar(p, 331, 222, q.date, q.week);
}
/** The desk in front, and what lies on it. */
export function desk(p: Pen, a: Air, q: Desk): void {
  const wood = '#a87449';
  p.rect(L, 446, R - L, 28, lit(wood, 0.12));
  p.rect(L, 446, R - L, 2.4, lit(wood, 0.5));
  const r = mulberry(6);
  for (let i = 0; i < 16; i++) {
    const [x, y, w] = [L + r() * (R - L), 451 + r() * 20, 40 + r() * 90];
    p.line([[x, y], [x + w, y + 1]], shade(wood, 0.12), 1);
  }
  p.rect(L, 474, R - L, 240, shade(wood, 0.36));
  p.rect(L, 474, R - L, 5, shade(wood, 0.16));

  // The three sliders. Number 2 is still down.
  p.rect(98, 488, 156, 200, '#1e2029', 6);
  p.rect(98, 488, 156, 3, '#3c404d', 2);
  ['1', '2', '3'].forEach((n, i) => {
    const x = 132 + i * 46;
    p.text(n, x - 15, 508, 13, '#a2a5b1');
    p.rect(x - 2, 497, 4, 60, '#07080b', 2);
    p.rect(x - 10, i === 1 ? 530 : i ? 514 : 500, 20, 11, '#e8e9ee', 3);
  });

  // The stand for a microphone that holds the pole
  p.rect(290, 450, 40, 8, '#3d414d', 3);
  p.rect(307, 352, 6, 100, '#59606e');
  p.rect(308, 352, 1.8, 100, '#9aa3b5');
  p.line([[310, 362], [HOLDX + 9, 374]], '#59606e', 6);
  p.line([[310, 361], [HOLDX + 9, 373]], '#9aa3b5', 1.8);
  p.oval(310, 362, 7.5, 7.5, '#3d414d');
  p.oval(309, 361, 3, 3, '#9aa3b5');
  if (q.empty) for (const s of [1, -1]) p.flow([[HOLDX + 9, 374], [HOLDX, 374 + s * 9], [HOLDX - 10, 374 + s * 6]], '#3d414d', 5);

  // The telephone
  p.blob([[112, 454, 1], [117, 436], [127, 428], [167, 428], [177, 436], [182, 454, 1]], '#3d414d');
  p.oval(147, 441, 10, 8.5, '#d9dce4');
  p.oval(147, 441, 3, 2.6, '#3d414d');
  for (let i = 0; i < 8; i++) p.oval(147 + Math.cos(i * 0.78) * 6.6, 441 + Math.sin(i * 0.78) * 5.6, 1.1, 1, '#3d414d');
  p.oval(170, 443, 3.6, 3.6, q.line ? '#ffe14a' : '#6a6e7b');
  if (q.line) p.glow(170, 443, 26, '255,225,74', 0.75);
  p.rect(134, 422, 26, 8, '#2b2e38', 2);
  p.flow([[120, 420], [147, 414], [174, 420]], '#565b6a', 8);
  p.oval(118, 423, 9, 6, '#565b6a', -0.2);
  p.oval(176, 423, 9, 6, '#565b6a', 0.2);
  p.flow([[126, 416], [147, 411.5], [166, 415]], '#8d93a3', 1.8);
}
const HOLDX = 243;
/** The jaws of the clamp close over the pole. */
export function jaws(p: Pen): void {
  p.at(HOLDX, 374, -0.285, () => {
    p.rect(-9, -8, 20, 16, '#3d414d', 4);
    p.rect(-7, -6, 6, 12, '#7d8696', 2);
    p.oval(11, 0, 4.4, 4.4, '#9aa3b5');
  });
}
export function curtains(p: Pen, k: number): void {
  if (k <= 0) return;
  p.ctx.globalAlpha = Math.min(1, k * 2);
  const fold = (x: number, colour: string, up: number) => {
    for (let i = 0; i < 4; i++) p.rect(x + (i % 2) * 2, 443 - i * 6.5 + up, 46, 7.4, i % 2 ? shade(colour, 0.2) : colour, 3);
  };
  fold(18, GREEN, 26);
  fold(70, BLUE, 26);
  p.ctx.globalAlpha = 1;
}

const FLAKES = (() => {
  const r = mulberry(19);
  return Array.from({ length: 92 }, () => [r(), r(), r()] as const);
})();
/** What falls and blows. `x0`…`x1` is the part it is seen in, `under` the shelter of the umbrella. */
export function weather(p: Pen, a: Air, box: readonly [number, number, number, number], under?: (x: number, y: number) => boolean): void {
  const [x0, x1, y0, y1] = box;
  const [w, h] = [x1 - x0, y1 - y0];
  const { ctx } = p;
  const wrap = (v: number, n: number) => ((v % n) + n) % n;
  if (a.sky === 'snow') {
    FLAKES.forEach(([fx, fy, z], i) => {
      const x = x0 + wrap(fx * w + Math.sin(a.t * 0.6 + i) * 14, w);
      const size = 1.1 + z * 2.4;
      p.oval(x, y0 + wrap(fy * h + a.t * (18 + z * 34), h), size, size, i % 4 ? '#ffffff' : '#eaf0f6');
    });
  } else if (a.sky === 'sleet') {
    ctx.globalAlpha = 0.72;
    FLAKES.forEach(([fx, fy, z], i) => {
      const drop = i % 5 > 1;
      const y = y0 + wrap(fy * h + a.t * (drop ? 300 + z * 90 : 90 + z * 50), h);
      const x = x0 + wrap(fx * w - (y - y0) * 0.16, w);
      if (under?.(x, y)) return;
      if (drop) p.line([[x, y], [x - 2.4, y + 14]], '#dfe8ef', 1.5);
      else p.oval(x, y, 1.4 + z * 1.4, 1.4 + z * 1.4, '#ffffff');
    });
    ctx.globalAlpha = 1;
  } else if (a.sky === 'wind') {
    for (let i = 0; i < 7; i++) {
      const k = (a.t * (0.5 + (i % 3) * 0.13) + i * 0.29) % 1;
      const [x, y] = [x1 + 60 - k * (w + 160), y0 + 40 + ((i * 71) % (h - 120)) + Math.sin(k * 6 + i) * 16];
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.6;
      p.flow([[x, y], [x + 34, y + 5], [x + 74, y - 3]], '#ffffff', 1.8);
      p.at(x + 20, y + 26, a.t * 5 + i, () => p.blob([[-6, 0], [0, -3], [7, 0], [0, 3]], '#a8743c'));
      ctx.globalAlpha = 1;
    }
  }
}
