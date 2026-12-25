/**
 * The flat of 「家電の局」, seen from the side: from the closet with the electric fan to the washing machine. Nobody is ever
 * in it. The camera goes to whoever speaks. What lies under the sofa is there from the first minute; no words say so.
 */
import { jst } from '../clock';
import { drawTown } from '../draw';
import { TAU, penOn, shade, type Pen } from '../kasa/pen';
import { formsOn, litPen, type Forms } from '../near';
import type { Slot } from '../schedule';
import { isLate, type Kaden } from './plan';
import type { Sign } from './words';

const W = 2600;
const H = 860;
const FLOOR = 640;
/** Where each of them stands (the middle of it), for the camera. */
const AT: Record<Exclude<Sign, '客'>, number> = { 扇: 190, プ: 420, ル: 420, テ: 690, 時: 690, リ: 1080, 掃: 850, こ: 1470, ポ: 1760, 炊: 1880, レ: 2020, 冷: 2210, 洗: 2440, 体: 2440 };
const BAND: readonly Sign[] = ['炊', 'レ', '洗', '冷', 'ポ'];
const LULLABY: readonly Sign[] = ['冷', '炊'];

interface View { room?: HTMLCanvasElement; key: string; town?: HTMLCanvasElement; townAt: number; x: number; last: number }
const views = new WeakMap<object, View>();

/** The light of the room: the window by day, the lamp in the evening, at night only the small lamps of the machines. */
function lightOf(sec: number) {
  const { hour, minute } = jst(sec);
  const h = hour + minute / 60;
  if (isLate(hour)) return { wash: 'rgb(91,101,156)', dark: 1, lamp: false };
  if (h < 7) return { wash: 'rgb(169,165,191)', dark: 0.5, lamp: false };
  if (h >= 16.5) return { wash: 'rgb(255,233,200)', dark: 0.25, lamp: true };
  return { wash: 'rgb(255,253,244)', dark: 0, lamp: false };
}

export function drawKaden(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, slot: Slot & { kaden: Kaden }, speaker: Sign | undefined, still = false, words = 0): void {
  if (!width || !height || typeof document === 'undefined') return;
  // On an upright picture the room keeps its height, and there is more ceiling and floor.
  const s = Math.max(height * (1 - words) / H, width / W);
  const seen = width / s;
  const t = still ? 0 : sec;
  const { wash, dark, lamp } = lightOf(sec);
  const view = views.get(ctx.canvas) ?? { key: '', townAt: -1, x: AT.冷, last: 0 };
  views.set(ctx.canvas, view);

  // ---- The camera ----
  const music = sec - slot.start >= slot.tune.at;
  const place = speaker && speaker !== '客' ? AT[speaker] : speaker === '客' ? guestAt(slot.title) : undefined;
  const dt = Math.min(0.2, Math.max(0, sec - view.last));
  const fresh = view.last === 0 || Math.abs(sec - view.last) > 5;
  view.last = sec;
  let goal = view.x;
  // Two who talk in turn both stay in the picture where that is possible.
  if (place !== undefined && Math.abs(place - view.x) > seen * 0.27) goal = place;
  if (music) goal = 1880 + Math.sin((t - slot.start) * 0.09) * 620;
  const [from, to] = [seen / 2, W - seen / 2];
  const within = (x: number) => (from > to ? W / 2 : Math.max(from, Math.min(to, x)));
  view.x = within(fresh || still ? (place ?? goal) : view.x + (within(goal) - view.x) * (1 - Math.exp(-dt * (music ? 0.6 : 2.6))));
  const left = view.x - seen / 2;

  // ---- What stands still, on a sheet as wide as the flat ----
  const key = `${wash}|${lamp}|${width}x${height}`;
  if (view.key !== key || !view.room) {
    const room = view.room ?? document.createElement('canvas');
    room.width = Math.round(W * s);
    room.height = height;
    const own = room.getContext('2d');
    if (own) {
      own.setTransform(s, 0, 0, s, 0, 0);
      own.lineCap = 'round';
      own.lineJoin = 'round';
      paintRoom(litPen(own, wash), penOn(own), height / s, lamp, dark);
    }
    view.room = room;
    view.key = key;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // The town behind the window; four pictures a second are enough for snow that small.
  const pane = view.town ?? (view.town = document.createElement('canvas'));
  const [pw, ph] = [Math.max(2, Math.round(300 * s)), Math.max(2, Math.round(250 * s))];
  if (pane.width !== pw || pane.height !== ph || view.townAt < 0 || Math.abs(sec - view.townAt) > 0.25) {
    if (pane.width !== pw) pane.width = pw;
    if (pane.height !== ph) pane.height = ph;
    view.townAt = sec;
    const own = pane.getContext('2d');
    if (own) drawTown(own, pw, ph, sec, { title: '', start: sec, sky: slot.sky, lines: [] }, false, still, { x: 900, y: 560, zoom: 1.3, bare: true });
  }
  ctx.fillStyle = '#1d2030';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(pane, (1320 - left) * s, 180 * s);
  ctx.drawImage(view.room, -left * s, 0);

  // ---- The machines ----
  ctx.setTransform(s, 0, 0, s, -left * s, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pen = litPen(ctx, wash);
  const raw = penOn(ctx);
  const f = formsOn(pen, lamp ? -1 : 1);
  const voice = 0.55 + 0.45 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1));
  const players = slot.kaden.late ? LULLABY : BAND;
  const beat = Math.abs(Math.sin((t - slot.start - slot.tune.at) * Math.PI * (slot.kaden.late ? 1.4 : 2.1)));
  const states = (Object.keys(AT) as Exclude<Sign, '客'>[]).map((sign) => ({ sign, on: speaker === sign ? voice : 0, up: still ? 0 : music && players.includes(sign) ? beat * 9 : speaker === sign ? voice * 3 : 0 }));
  for (const { sign, on, up } of states) {
    if (Math.abs(AT[sign] - view.x) > seen / 2 + 260) continue;
    const x = AT[sign];
    // Whoever speaks stands in a light of their own.
    if (on && sign !== 'リ') raw.glow(x, LAMP_Y[sign], 230, '255,226,120', (0.2 + dark * 0.3) * (0.7 + on * 0.3));
    ctx.save();
    ctx.translate(0, -up);
    MACHINES[sign]({ pen, raw, f, x, on, t, dark, slot });
    ctx.restore();
    if (on && sign !== 'リ') mark(raw, x, TOP[sign], on, t);
  }
  if (speaker === '客' && place !== undefined) mark(raw, place, 130, voice, t);
}

/** Over whoever speaks: the sound of the voice in a small black bubble, plain to see by day as well. */
function mark(raw: Pen, x: number, y: number, on: number, t: number) {
  const top = Math.max(44, y - 40);
  raw.poly([[x - 9, top + 20], [x + 9, top + 20], [x, top + 36]], '#14151b');
  raw.rect(x - 44, top - 24, 88, 46, '#14151b', 23);
  for (let i = 0; i < 5; i++) {
    const h = 7 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 21 * on;
    raw.rect(x + (i - 2) * 13 - 3.5, top - 1 - h / 2, 7, h, '#ffe500', 3.5);
  }
}
/** The upper edge of each. */
const TOP: Record<Exclude<Sign, '客'>, number> = { 扇: 378, プ: 455, ル: 378, テ: 372, 時: 186, リ: 690, 掃: 706, こ: 566, ポ: 398, 炊: 436, レ: 424, 冷: 166, 洗: 402, 体: 726 };

/** Guests have no place of their own: they speak from the fridge, the closet or the shelf, wherever the programme is. */
const guestAt = (title: string): number => (title === '押し入れのお店' ? AT.扇 : title === 'スマホの充電器' ? AT.テ : title === 'おことわりの回' ? AT.レ : AT.冷);

/** How high the middle of each is. */
const LAMP_Y: Record<Exclude<Sign, '客'>, number> = { 扇: 470, プ: 520, ル: 420, テ: 460, 時: 250, リ: 690, 掃: 712, こ: 640, ポ: 470, 炊: 490, レ: 470, 冷: 420, 洗: 520, 体: 730 };

function paintRoom(pen: Pen, raw: Pen, deep: number, lamp: boolean, dark: number) {
  const { ctx } = pen;
  const f = formsOn(pen, lamp ? -1 : 1);
  // Wall and floor; the kitchen has tiles, the washroom its own wall
  pen.rect(0, 0, 1660, FLOOR, '#e7d9bd');
  for (let x = 30; x < 1660; x += 62) pen.rect(x, 0, 26, FLOOR, '#eadec5');
  pen.rect(1660, 0, 640, FLOOR, '#bfd6cf');
  for (let y = 330; y < 530; y += 40) for (let x = 1660; x < 2300; x += 40) pen.rect(x + 2, y + 2, 36, 36, (x / 40 + y / 40) % 5 < 1 ? '#f6f3e6' : '#dcebe4', 3);
  pen.rect(2300, 0, 300, FLOOR, '#a9bfd6');
  pen.rect(0, FLOOR, 1660, deep, '#b9834f');
  for (let y = FLOOR + 34, i = 0; y < deep; y += 40 + i * 7, i++) {
    pen.line([[0, y], [1660, y]], '#9c6a3c', 3);
    for (let x = (i % 2) * 190 + 60; x < 1660; x += 380) pen.line([[x, y], [x, y + 40 + (i + 1) * 7]], '#9c6a3c', 3);
  }
  pen.rect(1660, FLOOR, 640, deep, '#d9cdb4');
  for (let x = 1740; x < 2300; x += 80) pen.line([[x, FLOOR], [x, deep]], '#c3b598', 3);
  for (let y = FLOOR + 50; y < deep; y += 62) pen.line([[1660, y], [2300, y]], '#c3b598', 3);
  pen.rect(2300, FLOOR, 300, deep, '#8fa9c2');
  pen.rect(0, FLOOR - 16, 2300, 16, '#8a6242');
  pen.rect(2300, FLOOR - 16, 300, 16, '#6f8aa6');
  pen.rect(2288, 0, 24, FLOOR + 40, '#8a6242');
  pen.rect(1650, 0, 18, FLOOR, '#8a6242');

  // The closet: one door open a hand's width more than it should be
  pen.rect(50, 90, 290, 556, '#7a5537');
  pen.rect(62, 102, 266, 540, '#2f2530');
  pen.rect(62, 330, 266, 12, '#8a6242');
  f.form([[80, 330, 1], [78, 262], [130, 250], [204, 256], [212, 330, 1]], '#c9707a', 8, 2);
  f.form([[88, 262, 1], [92, 214], [150, 204], [200, 214], [206, 262, 1]], '#7a9ac0', 8, 2);
  // The box of the green juice, never opened, and half of a machine for the stomach
  pen.rect(226, 236, 84, 94, '#6f9b4c');
  pen.rect(226, 256, 84, 12, '#f4efd9');
  pen.text('青汁', 268, 306, 28, '#f4efd9');
  pen.line([[92, 640], [92, 470], [140, 440]], '#59616e', 12);
  pen.line([[80, 560], [122, 560]], '#d2523c', 16);
  pen.rect(270, 102, 96, 548, '#efe3c8');
  pen.rect(278, 110, 80, 532, '#f7efdc');
  pen.oval(292, 380, 9, 14, '#7a5537');

  // The shelf of printer and router
  pen.rect(338 + 20, 588, 130, 60, '#a06d43');
  pen.rect(352, 580, 142, 14, '#c08a58');
  pen.line([[378, 640], [378, 690]], '#7a5030', 9);
  pen.line([[468, 640], [468, 690]], '#7a5030', 9);
  pen.rect(366, 634, 118, 14, '#c08a58');

  // The television's stand and what hangs behind it: five years of cords
  for (const [i, c] of ['#2b2d36', '#4a4e5c', '#2b2d36', '#d8d3c5'].entries()) pen.flow([[560 + i * 30, 560], [530 + i * 60, 640 + i * 6], [600 + i * 22, 660 - i * 9], [520 + i * 50, 700], [540 + i * 40, 672]], c, 5);
  pen.rect(530, 604, 330, 22, '#c08a58');
  pen.rect(540, 626, 12, 78, '#8f6038');
  pen.rect(838, 626, 12, 78, '#8f6038');
  pen.rect(540, 668, 310, 12, '#a06d43');
  for (const [i, c] of ['#c4532d', '#46518c', '#e3d6b4', '#5d7a4a', '#d9a441'].entries()) pen.rect(596 + i * 22, 630 + (i % 2) * 5, 18, 38 - (i % 2) * 5, c);

  // Sofa. Under it: dust, a coin, and somebody with many buttons.
  pen.rect(920, 716, 330, 30, '#6d4526');
  pen.rect(920, 678, 330, 48, '#33211f');
  for (const x of [968, 1002, 1150, 1190]) pen.oval(x, 716, 13, 7, '#8d857c');
  pen.oval(1026, 719, 7, 4, '#d9b24a');
  f.form([[904, 640, 1], [900, 470], [930, 428], [1090, 420], [1236, 428], [1266, 470], [1262, 640, 1]], '#3f7f78', 14, 3);
  f.form([[930, 612], [938, 552], [1080, 546], [1082, 612]], '#4d948c', 9, 3);
  f.form([[1088, 612], [1088, 546], [1230, 552], [1238, 612]], '#4d948c', 9, 3);
  pen.rect(914, 606, 338, 78, '#357069', 12);
  f.form([[888, 700, 1], [882, 560], [902, 530], [934, 536], [944, 570], [944, 700, 1]], '#4a8f87', 7, 3);
  f.form([[1224, 700, 1], [1224, 570], [1234, 536], [1266, 530], [1286, 560], [1280, 700, 1]], '#4a8f87', 7, 3);
  f.form([[960, 560], [975, 500], [1040, 494], [1050, 556]], '#e8b04a', 7, 2);
  pen.rect(900, 698, 20, 30, '#5a3a20');
  pen.rect(1248, 698, 20, 30, '#5a3a20');

  // The window with its curtains: the glass is a hole, the town is painted behind
  pen.rect(1300, 160, 340, 290, '#8a6242');
  ctx.clearRect(1320, 180, 300, 250);
  pen.rect(1466, 180, 8, 250, '#8a6242');
  pen.rect(1320, 300, 300, 7, '#8a6242');
  for (const side of [-1, 1]) {
    const x = 1470 + side * 176;
    f.form([[x - 34, 146, 1], [x + 34, 146, 1], [x + 30, 300], [x + 38, 470, 1], [x - 38, 470, 1], [x - 30, 300]], '#d98a5c', 9, 3);
    for (const d of [-14, 6, 22]) pen.line([[x + d, 156], [x + d + 3, 462]], shade('#d98a5c', 0.14), 3);
  }
  pen.rect(1262, 138, 416, 12, '#6d4a2c', 6);

  // The calendar
  pen.rect(1080, 190, 110, 138, '#f7f1e0');
  pen.rect(1080, 190, 110, 34, '#c4402c');
  for (let i = 0; i < 28; i++) pen.rect(1090 + (i % 7) * 13.6, 236 + Math.floor(i / 7) * 21, 7, 8, i % 7 === 0 ? '#c4402c' : '#8d8674');

  // Kitchen: counter, cupboard, sink
  pen.rect(1676, 60, 430, 170, '#8a5a36', 6);
  for (const x of [1686, 1829, 1972]) {
    pen.rect(x, 70, 130, 150, '#a9754a', 5);
    pen.oval(x + 114, 200, 6, 6, '#e8d9b5');
  }
  pen.rect(1676, 552, 432, 22, '#f0ead9', 4);
  pen.rect(1684, 574, 416, 146, '#8a5a36');
  for (const x of [1694, 1830, 1966]) {
    pen.rect(x, 586, 126, 120, '#a9754a', 5);
    pen.rect(x + 40, 598, 46, 8, '#e8d9b5', 4);
  }
  pen.rect(1684, 712, 416, 16, '#4a3222');
  // Three mugs for one person
  for (const [i, c] of ['#c4532d', '#f1e6cc', '#46518c'].entries()) {
    pen.rect(1700 + i * 44, 268, 28, 30, c, 4);
    pen.arc(1700 + i * 44 + 29, 283, 8, -1.4, 1.4, c, 5);
  }
  pen.rect(1686, 298, 146, 9, '#6d4a2c');
  // Washroom: a shelf with towels, a single grey sock over its edge
  pen.rect(2350, 236, 210, 12, '#f4efe2');
  for (const [i, c] of ['#f4efe2', '#e0a5a0', '#f0d27c'].entries()) f.form([[2360 + i * 66, 236, 1], [2360 + i * 66, 200], [2418 + i * 66, 200], [2418 + i * 66, 236, 1]], c, 5, 2);
  f.form([[2372, 240, 1], [2394, 240, 1], [2392, 284], [2408, 298], [2400, 308], [2374, 300]], '#8b8f98', 4, 2);
  if (lamp) {
    raw.glow(1470, 60, 900, '255,214,140', 0.24);
    pen.line([[1470, 0], [1470, 46]], '#5a4632', 4);
    raw.poly([[1400, 98], [1428, 46], [1512, 46], [1540, 98]], '#f3dfae');
    raw.oval(1470, 98, 70, 9, '#fff6d8');
    raw.glow(1980, 250, 520, '255,226,170', 0.16);
  }
  if (dark === 1) raw.glow(1470, 640, 420, '150,175,235', 0.13);
}

interface Do { pen: Pen; raw: Pen; f: Forms; x: number; on: number; t: number; dark: number; slot: Slot & { kaden: Kaden } }
/** A row of small lamps that goes up and down with the voice. */
function meter(raw: Pen, x: number, y: number, on: number, t: number, colour = '#ffe25a', off = '#3a3c46', many = 5) {
  for (let i = 0; i < many; i++) {
    const h = on ? 5 + Math.abs(Math.sin(t * 9 + i * 1.9)) * 15 * on : 4;
    raw.rect(x + (i - (many - 1) / 2) * 10 - 3, y - h / 2, 6, h, on ? colour : off, 3);
  }
}

const MACHINES: Record<Exclude<Sign, '客'>, (d: Do) => void> = {
  扇({ pen, raw, f, x, on, t }) {
    // Its head turns while it speaks; the plastic bag of last summer is still over the blades.
    const turn = on ? Math.sin(t * 0.8) * 26 : -8;
    pen.oval(x, 634, 58, 13, '#4b6f8f');
    pen.line([[x, 628], [x, 520]], '#7fa3bd', 14);
    pen.oval(x + turn * 0.3, 460, 72, 72, '#d5e3ea');
    pen.oval(x + turn * 0.6, 460, 62, 62, '#6f8fa8');
    for (let i = 0; i < 3; i++) pen.at(x + turn * 0.7, 460, (i / 3) * TAU + 0.4, () => pen.oval(0, -30, 19, 30, '#a9cbe0'));
    for (let i = 0; i < 12; i++) pen.line([[x + turn * 0.8, 460], [x + turn * 0.6 + Math.cos((i / 12) * TAU) * 64, 460 + Math.sin((i / 12) * TAU) * 64]], '#eef5f7', 2);
    f.ball(x + turn, 460, 15, 15, '#e06a4a');
    pen.flow([[x - 70, 420], [x - 20, 382], [x + 50, 392], [x + 80, 440]], 'rgba(255,255,255,0.5)', 5);
    meter(raw, x, 604, on, t, '#9fe0ff');
  },
  プ({ pen, raw, f, x, on, t }) {
    f.form([[x - 62, 580, 1], [x - 66, 520], [x - 50, 498], [x + 50, 498], [x + 66, 520], [x + 62, 580, 1]], '#e9e6df', 8, 3);
    pen.rect(x - 44, 542, 88, 12, '#4b4c55', 5);
    // No paper in the tray, and a lamp that says so
    pen.poly([[x - 40, 498], [x + 40, 498], [x + 48, 462], [x - 48, 462]], '#cfcbc0');
    raw.oval(x + 46, 524, 5, 5, Math.sin(t * 4) > 0 ? '#ff7a4a' : '#6b3b30');
    if (on) meter(raw, x - 16, 524, on, t, '#ff9a6a');
  },
  ル({ pen, raw, f, x, on, t }) {
    for (const d of [-30, 30]) pen.line([[x + d, 456], [x + d * 1.5, 388]], '#2f323d', 7);
    f.form([[x - 50, 474, 1], [x - 46, 446], [x + 46, 446], [x + 50, 474, 1]], '#3a3e4c', 5, 2);
    // It cannot stop this, not even at night
    for (let i = 0; i < 5; i++) raw.oval(x - 30 + i * 15, 461, 4, 4, Math.sin(t * (on ? 17 : 5) + i * 2.3) > (on ? -0.3 : 0.2) ? '#7dff9a' : '#24502f');
    if (on) for (const r of [28, 48, 68]) raw.arc(x, 416, r, -2.3, -0.85, `rgba(125,255,154,${(on * (90 - r) / 90).toFixed(2)})`, 5);
  },
  テ({ pen, raw, x, on, t }) {
    pen.rect(x - 34, 582, 68, 22, '#1c1d24', 4);
    pen.rect(x - 156, 380, 312, 204, '#24262f', 10);
    pen.rect(x - 146, 390, 292, 180, '#0f1016', 4);
    pen.poly([[x - 120, 390], [x - 40, 390], [x - 104, 570], [x - 146, 570], [x - 146, 460]], 'rgba(255,255,255,0.05)');
    // It does not come on. It has only this one red lamp to speak with.
    raw.oval(x + 130, 577, 4 + on * 3, 4 + on * 3, on ? '#ff5a45' : '#b8352a');
    if (on) {
      raw.glow(x + 130, 577, 70, '255,80,60', 0.5 * on);
      raw.flow(Array.from({ length: 21 }, (_, i) => [x - 110 + i * 11, 480 + Math.sin(i * 1.2 + t * 11) * 17 * on * Math.sin((i / 20) * Math.PI)] as const), 'rgba(255,110,90,0.34)', 4);
    }
  },
  時({ pen, raw, f, x, on }) {
    f.ball(x, 250, 66, 66, '#8a5a36');
    pen.oval(x, 250, 55, 55, on ? '#fffbe8' : '#f3ebd6');
    for (let i = 0; i < 12; i++) pen.at(x, 250, (i / 12) * TAU, () => pen.rect(-2, -49, 4, i % 3 ? 7 : 12, '#4a3a2c'));
    const hand = (turn: number, len: number, w: number) => pen.line([[x, 250], [x + Math.sin(turn) * len, 250 - Math.cos(turn) * len]], '#2a2226', w);
    hand(((10 + 8 / 60) / 12) * TAU, 28, 7);
    hand((8 / 60) * TAU, 42, 5);
    pen.oval(x, 250, 5, 5, '#c4402c');
    if (on) raw.arc(x, 250, 74 + on * 5, 0, TAU, 'rgba(255,226,90,0.8)', 4);
  },
  リ({ pen, raw, on, t }) {
    // In the shadow, half behind the dust
    pen.at(1078, 712, -0.1, () => {
      pen.rect(-34, -7, 68, 13, on ? '#6a6e7e' : '#4c4f5b', 5);
      for (let i = 0; i < 9; i++) pen.oval(-24 + i * 6, -1 + (i % 2) * 3, 2, 2, ['#e06a4a', '#8fb4d8', '#e8c34a'][i % 3]);
    });
    if (on) {
      raw.oval(1044, 714, 4, 4, '#ff6a5a');
      raw.glow(1048, 712, 90, '255,120,90', 0.55 * on * (Math.sin(t * 13) > -0.4 ? 1 : 0.4));
    }
  },
  掃({ pen, raw, f, on, t, slot }) {
    // On its charger, or on its way when there is news of the road; round the sofa, never under it
    const out = slot.kaden.show === 'road';
    const x = 850 + (out ? Math.sin((t - slot.start) * 0.35) * 120 : 0);
    pen.rect(866, 672, 26, 40, '#e3e0d6', 5);
    pen.oval(x, 762, 74, 13, 'rgba(30,16,20,0.3)');
    f.form([[x - 70, 752], [x - 62, 726], [x, 716], [x + 62, 726], [x + 70, 752], [x, 764]], '#3b3e4b', 9, 3);
    pen.oval(x, 727, 44, 10, '#565a6b');
    raw.oval(x, 726, 9, 4, on ? '#ffe25a' : '#8fd8ff');
    meter(raw, x, 746, on, t);
  },
  こ({ pen, raw, f, x, on }) {
    pen.oval(x, 786, 250, 22, 'rgba(30,16,20,0.24)');
    f.form([[x - 150, 640, 1], [x + 150, 640, 1], [x + 196, 700], [x + 242, 790, 1], [x - 242, 790, 1], [x - 196, 700]], '#b8433a', 16, 4);
    for (let i = -3; i <= 3; i++) {
      pen.line([[x + i * 40, 652], [x + i * 62, 784]], '#d86a52', 6);
      if (Math.abs(i) < 3) pen.oval(x + i * 58, 742, 11, 11, '#f0c45a');
    }
    pen.rect(x - 176, 616, 352, 24, '#a8733f', 7);
    pen.rect(x - 176, 616, 352, 9, '#c79258', 5);
    for (const [i, d] of [-14, 14, 0].entries()) f.ball(x + 60 + d, 606 - (i === 2 ? 20 : 0), 15, 13, '#ee9330');
    pen.oval(x + 60, 616, 44, 8, '#6d4a2c');
    // Warm from inside: how it speaks
    if (on) raw.glow(x, 772, 260, '255,120,60', 0.3 + on * 0.35);
  },
  ポ({ pen, raw, f, x, on, t }) {
    f.form([[x - 42, 552, 1], [x - 46, 490], [x - 34, 444], [x + 34, 444], [x + 46, 490], [x + 42, 552, 1]], '#d9e4df', 9, 3);
    pen.oval(x, 444, 34, 9, '#4d948c');
    pen.poly([[x - 40, 470], [x - 62, 460], [x - 58, 478], [x - 40, 490]], '#c2d0ca');
    pen.arc(x, 438, 34, Math.PI, TAU, '#4d948c', 8);
    for (let i = 0; i < 5; i++) pen.oval(x + Math.cos(i * 1.26) * 13, 502 + Math.sin(i * 1.26) * 13, 8, 8, '#e78f8a');
    pen.oval(x, 502, 6, 6, '#f0c45a');
    raw.oval(x + 24, 536, 4, 4, on ? '#ffb03a' : '#7dd18a');
    if (on) steam(raw, x - 58, 456, t, on);
  },
  炊({ pen, raw, f, x, on, t }) {
    f.form([[x - 58, 552, 1], [x - 64, 508], [x - 52, 474], [x + 52, 474], [x + 64, 508], [x + 58, 552, 1]], '#f3eee2', 9, 3);
    pen.flow([[x - 60, 496], [x, 502], [x + 60, 496]], '#c9c0ac', 4);
    pen.arc(x, 478, 30, Math.PI, TAU, '#c9c0ac', 7);
    pen.rect(x - 34, 512, 68, 28, '#2f3a34', 6);
    if (on) meter(raw, x, 526, on, t, '#a8f0b8');
    else {
      raw.text('予約', x, 523, 11, '#a8f0b8');
      raw.text('6:30', x, 537, 15, '#a8f0b8');
    }
    if (on) steam(raw, x + 26, 470, t, on);
  },
  レ({ pen, raw, x, on, t }) {
    pen.rect(x - 84, 542, 168, 10, '#f1ead6');
    pen.rect(x - 84, 538, 168, 5, '#c4532d');
    pen.rect(x - 80, 430, 160, 108, '#c94f3a', 10);
    pen.rect(x - 70, 442, 106, 84, '#2b2226', 6);
    raw.rect(x - 64, 448, 94, 72, on ? '#ffcf70' : '#4a3b36', 5);
    // The plate goes round, with yesterday's curry on it
    pen.oval(x - 17, 508, 34, 7, '#f7f1e0');
    pen.oval(x - 17 + (on ? Math.sin(t * 2) * 8 : 0), 503, 17, 5, '#a8692c');
    for (let i = 0; i < 4; i++) pen.oval(x + 58, 456 + i * 18, 7, 6, i === 3 ? '#e8a090' : '#f7f1e0');
    if (on) meter(raw, x - 17, 474, on, t, '#c4402c');
  },
  冷({ pen, raw, f, x, on, t, slot }) {
    const open = slot.kaden.show === 'weather' && on + (t - slot.start) > 0 && t - slot.start < slot.tune.at;
    f.form([[x - 92, 742, 1], [x - 92, 184, 1], [x - 84, 176, 1], [x + 84, 176, 1], [x + 92, 184, 1], [x + 92, 742, 1]], '#dfe7e4', 12, 3);
    if (!open) {
      pen.rect(x - 84, 186, 168, 352, '#eef3ef', 8);
      pen.rect(x - 84, 548, 168, 184, '#eef3ef', 8);
      pen.rect(x - 74, 330, 9, 130, '#9fb0ac', 4);
      pen.rect(x - 40, 564, 80, 9, '#9fb0ac', 4);
      // What people stick on fridges: the days of the rubbish, a tortoise
      pen.rect(x - 14, 234, 62, 78, '#fff8dc');
      pen.rect(x - 6, 246, 46, 5, '#c4532d');
      for (let i = 0; i < 4; i++) pen.rect(x - 6, 260 + i * 11, 34 + (i % 2) * 12, 4, '#a39a86');
      pen.oval(x + 20, 366, 20, 13, '#6f8f4a');
      pen.oval(x + 43, 366, 8, 6, '#a9b56a');
    } else {
      raw.rect(x - 80, 190, 160, 344, '#fff7dc', 6);
      raw.glow(x, 370, 340, '255,244,205', 0.5);
      for (const y of [272, 356, 442]) raw.rect(x - 80, y, 160, 5, '#c9d8d6');
      // The pudding with its name on it; mustard; the half onion; a cabbage for one
      raw.poly([[x - 54, 270], [x - 12, 270], [x - 19, 236], [x - 47, 236]], '#f2cf63');
      raw.poly([[x - 21, 242], [x - 45, 242], [x - 47, 234], [x - 19, 234]], '#7a4320');
      raw.rect(x - 50, 250, 34, 13, '#ffffff');
      raw.rect(x - 46, 255, 26, 3, '#33303a');
      raw.rect(x + 14, 216, 26, 54, '#ffffff', 4);
      raw.rect(x + 14, 236, 26, 14, '#5f8fc4');
      raw.rect(x + 48, 230, 22, 40, '#8b2f2a', 4);
      raw.oval(x - 36, 338, 25, 18, '#efe4d0');
      raw.arc(x - 36, 338, 16, 0, TAU, '#cbb8d0', 3);
      raw.arc(x - 36, 338, 8, 0, TAU, '#cbb8d0', 3);
      raw.rect(x + 8, 330, 56, 26, '#f0c23c', 3);
      raw.oval(x - 4, 406, 66, 32, '#dfe9b8');
      raw.oval(x + 38, 402, 34, 28, '#8fb456');
      raw.oval(x - 22, 408, 40, 22, '#f7f7e2');
      for (let i = 0; i < 24; i++) raw.at(x - 66 + (i % 8) * 18, 470 + Math.floor(i / 8) * 22, (i % 3) * 0.3 - 0.3, () => raw.rect(-6, -8, 12, 17, i % 5 ? '#f0b52c' : '#e8df60', 2));
      pen.poly([[x + 84, 186], [x + 168, 168], [x + 168, 556], [x + 84, 538]], '#cdd8d4');
      pen.poly([[x + 90, 200], [x + 158, 186], [x + 158, 540], [x + 90, 526]], '#f3f7f2');
      for (const y of [290, 390, 490]) pen.poly([[x + 92, y], [x + 156, y - 3], [x + 156, y + 26], [x + 92, y + 24]], '#c3dbe0');
      pen.rect(x - 84, 548, 168, 184, '#eef3ef', 8);
      pen.rect(x - 40, 564, 80, 9, '#9fb0ac', 4);
    }
    raw.rect(x - 32, 580, 64, 26, '#22303a', 6);
    if (on) meter(raw, x, 593, on, t, '#9fe8ff');
    else raw.text('3℃', x, 600, 19, '#9fe8ff');
  },
  洗({ pen, raw, f, x, on, t }) {
    const shake = on ? Math.sin(t * 31) * 1.6 : 0;
    f.form([[x - 96 + shake, 712, 1], [x - 96 + shake, 420, 1], [x - 86 + shake, 410, 1], [x + 86 + shake, 410, 1], [x + 96 + shake, 420, 1], [x + 96 + shake, 712, 1]], '#f0f0ea', 12, 3);
    pen.rect(x - 86 + shake, 422, 172, 44, '#cfd8dd', 6);
    raw.rect(x - 20 + shake, 430, 78, 28, '#22303a', 5);
    if (on) meter(raw, x + 19, 444, on, t, '#ffd0e4');
    else raw.text('0:00', x + 19, 451, 19, '#ffd0e4');
    pen.oval(x - 56 + shake, 444, 14, 14, '#8fa1aa');
    pen.oval(x + shake, 580, 76, 76, '#9fb0b8');
    pen.oval(x + shake, 580, 62, 62, '#2c3a48');
    // What goes round: shirts, and one grey sock
    const turn = on ? t * 4.4 : 0.7;
    for (const [i, c] of ['#d9e4ea', '#c4532d', '#46518c', '#e8b04a'].entries()) pen.at(x + shake, 580, turn + i * 1.57, () => pen.oval(0, 34, 27, 17, c));
    pen.at(x + shake, 580, turn + 0.7, () => pen.oval(0, 48, 13, 6, '#8b8f98'));
    pen.flow([[x - 44 + shake, 552], [x - 24 + shake, 534], [x + 4 + shake, 528]], 'rgba(255,255,255,0.6)', 7);
  },
  体({ pen, raw, f, x, on, t }) {
    pen.oval(x - 10, 776, 96, 11, 'rgba(20,24,40,0.3)');
    f.form([[x - 100, 766], [x - 78, 736], [x - 10, 730], [x + 58, 736], [x + 80, 766], [x - 10, 776]], '#f7f6f0', 5, 2);
    pen.rect(x - 38, 738, 56, 17, '#22303a', 5);
    if (on) meter(raw, x - 10, 747, on * 0.6, t, '#ffffff', '#ffffff', 4);
    else raw.text('0.0', x - 10, 752, 14, '#d5e4ea');
  },
};

function steam(raw: Pen, x: number, y: number, t: number, on: number) {
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.5 + i / 3) % 1;
    raw.oval(x + Math.sin(k * 5 + i) * 10, y - k * 70, 7 + k * 17, 6 + k * 14, `rgba(255,255,255,${(0.42 * (1 - k) * on).toFixed(2)})`);
  }
}
