import { MARGIN, clamp01, clear, ease, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { person, type Figure } from './figures';
import { bystander, type Habit } from './crowd';
import { trip } from './gait';
import { TAU, box, disc, poly, type Ctx } from './kit';
import { pane } from './lucia-props';
import { finger, glints, palm, rain, sheet } from './ravi-props';
import { figure } from './minjun-props';
import { GILSON_MOVES, withMoves, withNear, GILSON_NEAR } from './moves';
import { withFaces } from './closeup';
import { GILSON_FACES } from './gilson-faces';
import {
  CORAL, CREAM, DARKWOOD, HALL, INK, LOOKS, MANGO, MAUVE, NIGHT, SAND, SEA, TEAL, TRUCK, WOOD,
  crown, extra, glassPhone, hall, hammer, hand, jump, passer, price, roll, saloon, seat, stand, street, topOf, truck, van, wheels,
} from './gilson-props';

/**
 * ジルソン・アマラル (1977–2038), who talked prices up. The line of his film is a price: flat, and one step higher each
 * time somebody calls more. It comes down where he is told the truth (a nurse with the real weight, seven goals), and
 * when his own voice is gone other people make the steps. On the last night it goes on climbing without him.
 */
const wide = (v: View) => v.hw + MARGIN;
const wall = (ctx: Ctx, v: View, bottom: number, colour: string) => { ctx.fillStyle = colour; ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + bottom); };
/** A mouth that calls, between two moments. */
const calls = (t: number, from: number, to: number, pace = 9) => (t > from && t < to ? 0.25 + 0.6 * Math.abs(Math.sin((t - from) * pace)) : 0);
/** Up or down around a list of moments. */
const during = (t: number, times: readonly number[], len: number) => Math.max(0, ...times.map((s) => ramp(t, s - 0.12, s + 0.06) * (1 - ramp(t, s + len, s + len + 0.25))));

const ROLLS = [2.6, 3.7, 4.8] as const;
const TRUCKS = [-305, 0, 305] as const;
/** The three trucks as he writes them down, and as they stand in the yard twenty-two years later: the same outline. */
const threeTrucks = (v: View, y: number, up: number, k: (i: number) => number): Pt[] => {
  const out: Pt[] = [[-wide(v), y]];
  TRUCKS.forEach((x, i) => { const g = y - up * i; const q = k(i); out.push([x - 150, i ? g + up : g], [x - 150, g], ...TRUCK.map(([px, py]) => [x + px * 1.06, g + py * 1.06 * q] as Pt)); });
  return [...out, [wide(v), y - up * 2]];
};

/** The beach at Santos, three times: the shore, and the two lines that make a piece of it somebody's. */
const SHORE = 74;
const furrow = (side: 1 | -1, k: number): Pt[] => Array.from({ length: 9 }, (_, i) => { const q = (i / 8) * k; return [side * (112 + 150 * q) + Math.sin(i * 1.9) * 5 * k, SHORE + 128 * q] as Pt; });
const plot = (v: View, a: number, b: number): Pt[] => {
  const [l, r] = [furrow(-1, a), furrow(1, b)];
  return [[-wide(v), SHORE], ...l, ...l.toReversed(), ...r, ...r.toReversed(), [wide(v), SHORE]];
};
function beach(ctx: Ctx, t: number, a: number, v: View, k: { sea: string; far: string; light: string }) {
  ctx.globalAlpha = a;
  poly(ctx, [[-wide(v), -86], [-560, -170], [-360, -118], [-190, -190], [30, -96], [210, -86], [wide(v), -120], [wide(v), 10], [-wide(v), 10]], k.far);
  for (let i = 0; i < 9; i++) box(ctx, 250 + i * 62, -86 - 60 - rand(i) * 90, 44, 150 + rand(i) * 90, 1, clear('#fff3df', 0.55));
  box(ctx, -wide(v), -20, wide(v) * 2, SHORE + 20, 0, k.sea); ctx.save(); ctx.beginPath(); ctx.rect(-wide(v), -20, wide(v) * 2, SHORE + 20); ctx.clip(); glints(ctx, t, a, v, -20, k.light, 90); ctx.restore(); ctx.globalAlpha = a;
  ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.moveTo(-wide(v), SHORE - 9); for (let x = -wide(v); x <= wide(v); x += 24) ctx.lineTo(x, SHORE - 10 + Math.sin(x / 50 + t * 1.1) * 4); ctx.lineTo(wide(v), SHORE + 6); ctx.lineTo(-wide(v), SHORE + 6); ctx.fill();
  poly(ctx, [[-wide(v), SHORE + 6], [wide(v), SHORE + 6], [wide(v), SHORE + 40], [-wide(v), SHORE + 40]], '#d9ae72');
}
const DAY = { sea: SEA, far: '#5f9a86', light: '#d3f1ea' };

/** Seats in the hall, and who is in them; everybody looks to `face`. */
function row(ctx: Ctx, t: number, seats: readonly { x: number; i: number; up?: number; does?: readonly Habit[] }[], y: number, face: 1 | -1, h = 340) {
  for (const { x, i, up = 0, does } of seats) {
    ctx.save(); if (face < 0) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); } seat(ctx, x, y - 2); ctx.restore();
    bystander(ctx, t, { ...extra(i), x, y, h: h + (i % 3) * 14, sit: true, chair: 20, face, near: [lerp(17, 13, up), lerp(-10, -73, up)], far: [18, -8], nod: -0.06, t }, does);
  }
}
/** Two rooms and a telephone between them: his at night, his mother's. */
function twoRooms(ctx: Ctx, a: number, v: View, y: number, his: string, hers: string) {
  ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - MARGIN, wide(v), v.hh + MARGIN + y, 0, his); box(ctx, 0, -v.hh - MARGIN, wide(v), v.hh + MARGIN + y, 0, hers); box(ctx, 0, y, wide(v), 900, 0, '#a5613f');
  pane(ctx, -420, -300, 190, 220, '#141230', '#4a3a5e', () => { for (let i = 0; i < 26; i++) box(ctx, -420 + rand(i) * 180, -240 + rand(i + 9) * 150, 9, 11, 1, i % 3 ? '#e9b765' : '#5c5480'); });
  box(ctx, 250, -270, 180, 130, 3, '#8d4a3a'); box(ctx, 260, -260, 160, 110, 1, '#f1dcae'); poly(ctx, [[260, -150], [320, -220], [356, -180], [384, -206], [420, -150]], TEAL);
  for (let i = 0; i < 9; i++) box(ctx, 40 + i * 110, -v.hh - MARGIN, 26, v.hh + MARGIN + y, 0, 'rgba(255,240,215,0.14)');
  box(ctx, -6, -v.hh - MARGIN, 12, 2600, 0, CREAM);
}

const SHOES = [2.5, 6] as const;
/** What he calls in the corridor when his daughter is born, and what the nurse says. */
export const WEIGHTS = [[2.4, 3200], [3.3, 3300], [4.2, 3350]] as const;
const TOLD = 5.7;
/** The minutes of the seven goals of that afternoon; they fall in the scene as they fell in the match. */
export const GOALS = [11, 23, 24, 26, 29, 69, 79].map((m) => 1.95 + (m / 79) * 3.9);
const SOLD = [2.3, 3.6, 5] as const;
const BANGS = [2.7, 4.2, 5.7] as const;
const HANDS = [2.6, 3.4, 5.9, 6.6] as const;
/** From three trucks to eleven, at the wake: when each one more is said. */
export const MORE = [3.2, 3.9, 4.6, 5.3, 6, 6.7, 7.4, 8.1] as const;
const FLEET = Array.from({ length: 11 }, (_, i) => -410 + i * 82);
/** The eight at the wake, left to right: what each does when it is not their turn to add a truck. */
const AT_THE_WAKE: readonly (readonly Habit[])[] = [
  [['whisper', 0.4, 2.5], ['watch', 7.1, 9]], [['listen', 0.6, 2.5]], [['dab', 6.6, 8.8]], [['cup', 4.3, 7]],
  [['arms', 3.6, 6]], [['peer', 2.3, 4]], [['whisper', 9, 11.4]], [['listen', 9.2, 11.4]],
];

/** The other three beds, between the times they call. */
const IN_THE_WARD: readonly (readonly Habit[])[] = [[['peer', 4.2, 5.8]], [['yawn', 0.3, 1.9]], [['doze', 0.6, 4.6], ['listen', 7.3, 9.2]]];

const shots: Shot[] = [
  {
    id: 'title', dur: 6.5, caption: '',
    sky: '#2d5f74', ground: '#b5623f', groundY: 214, ink: MANGO, width: 9,
    glow: { x: -40, y: -120, r: 620, colour: '#ffd79a', a: 0.35 },
    line: (t, v) => price(v, -120, [[-250, 74 * jump(t, 2.1)], [0, 74 * jump(t, 2.8)], [250, 74 * jump(t, 3.5)]]),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; street(ctx, v, 214); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; box(ctx, -62, 196, 124, 70, 4, WOOD); box(ctx, -62, 218, 124, 6, 0, DARKWOOD);
      person(ctx, { ...LOOKS.father, x: 0, y: 200, h: 390, face: 1, near: [15, -100 + Math.sin(t * 5) * 2], far: [20, -62], nod: -0.12, sing: calls(t, 1.8, 5.8, 8), t });
    },
  },
  {
    id: 'born', age: 0, dur: 8.5, caption: 'サンパウロの布の町で生まれる。\n「男だ、男だ」。布が三巻多く売れた。', enter: [0, 0],
    sky: '#2d5f74', ground: '#b5623f', groundY: 214, ink: MANGO, width: 9,
    glow: { x: -40, y: -120, r: 620, colour: '#ffd79a', a: 0.35 },
    line: (t, v) => price(v, -196, ROLLS.map((s, i) => [40 + i * 145, 58 * jump(t, s)] as const)),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; street(ctx, v, 214); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; box(ctx, -322, 196, 124, 70, 4, WOOD); box(ctx, -322, 218, 124, 6, 0, DARKWOOD);
      const throws = during(t, ROLLS.map((s) => s - 0.55), 0.4);
      person(ctx, { ...LOOKS.father, x: -260, y: 200 - 44 * throws, h: 390, face: 1, near: [lerp(16, 24, throws), lerp(-70, -112, throws)], far: [lerp(20, 30, throws), lerp(-52, -84, throws)], nod: lerp(0.06, -0.2, throws), sing: calls(t, 1.4, 7.6, 7), smile: 1, t });
      for (const [i, s] of ROLLS.entries()) {
        const x = 40 + i * 145; const k = clamp01((t - s + 0.6) / 0.62); const own = [CORAL, '#f6c453', '#d98ab0'][i]!;
        const look = extra([1, 12, 17][i]!); const has = ramp(t, s - 0.2, s + 0.1);
        const carry = () => { if (k > 0) roll(ctx, lerp(-160, x + 14, k), lerp(-130, 262 - (372 + i * 12) * 0.82, k) - Math.sin(k * Math.PI) * 120, lerp(-1.4, -0.2, ease(k)) - (1 - k) * 4, own, 0.92); };
        // Once it lies on the shoulder it is behind the face.
        if (k >= 1) carry();
        person(ctx, { ...look, x, y: 262 + (i % 2) * 8, h: 372 + i * 12, face: -1, near: [lerp(10, 9, has), lerp(-42, -84, has)], far: [8, -42], nod: lerp(-0.12, 0.06, has), smile: lerp(0, 1, has), t });
        if (k < 1) carry();
      }
    },
  },
  {
    id: 'shoes', age: 4, dur: 8, caption: '靴を見て、買う人かどうか当てる。\n父より当たった。', enter: [0, 420],
    sky: '#f0b96a', ground: '#c9764a', groundY: 196, ink: CREAM, width: 8,
    glow: { x: 240, y: 0, r: 560, colour: '#fff1c4', a: 0.8 },
    line: (t, v) => price(v, -196, [[30, 52 * jump(t, SHOES[0] + 0.7)], [300, 52 * jump(t, SHOES[1] + 0.5)]]),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -wide(v), -200, wide(v) * 2, 396, 0, '#f3c57c'); for (let i = 0; i < 14; i++) box(ctx, -wide(v) + i * 190, -200, 120, 330, 0, 'rgba(180,90,60,0.12)'); box(ctx, -wide(v), 116, wide(v) * 2, 80, 0, '#d99a62');
      const one = trip(t, [0.4, 2.3], [560, 70], 840, 13.5); passer(ctx, one.x, 214, -1, one.walk, one.going, undefined, '#b9774e', CORAL, 3.4);
      const two = trip(t, [3.2, 5.7], [980, -940], 840, 13.5); if (t > 3) passer(ctx, two.x, 190, -1, two.walk, two.going, '#5d6f7f', '', '#3b2c2a');
      const three = trip(t, [4.1, 5.8], [860, 330], 840, 13.5); if (t > 4) passer(ctx, three.x, 220, -1, three.walk, three.going, '#7a5a86', '', '#2f6f56');
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // The board overhead, and the sheets that hang down from it.
      box(ctx, -wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN - 262, 0, '#4a2b26');
      const n = Math.ceil(wide(v) / 110); for (let i = -n; i <= n; i++) { ctx.fillStyle = ['#e9ded0', TEAL, '#f4ecdf', '#d98ab0'][((i % 4) + 4) % 4]!; ctx.beginPath(); ctx.moveTo(i * 110 - 55, -270); ctx.lineTo(i * 110 + 55, -270); ctx.quadraticCurveTo(i * 110 + 58, -206, i * 110 + Math.sin(t * 1.3 + i) * 3, -200); ctx.quadraticCurveTo(i * 110 - 58, -206, i * 110 - 55, -270); ctx.fill(); }
      box(ctx, -wide(v), -286, wide(v) * 2, 26, 0, '#6d4330'); box(ctx, -470, -270, 34, 760, 0, '#5a3527');
      const points = during(t, SHOES, 1.1);
      person(ctx, { ...LOOKS.tiny, x: -290, y: 262, h: 350, sit: true, face: 1, near: [lerp(13, 29, points), lerp(-14, -26, points)], far: [17, -9], nod: lerp(0.1, -0.05, points), smile: lerp(0.1, 1, points), tone: '#2a1326', dim: 0.24, t });
    },
  },
  {
    id: 'essay', age: 8, dur: 9, caption: '「おじさんはトラックを三台持っている」\nそんなおじさんは、いない。',
    sky: '#7a4a34', ground: '#6a3d2a', groundY: 340, ink: INK, width: 7,
    line: (t, v) => threeTrucks(v, 90, 44, (i) => ramp(t, 1.7 + i * 1.05, 2.3 + i * 1.05)),
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 900, '#8a5439'); for (let i = 0; i < 9; i++) box(ctx, -wide(v), -480 + i * 118, wide(v) * 2, 4, 0, 'rgba(40,16,16,0.2)');
      sheet(ctx, 0, -70, 960, 560, 0.01, '#fbf4e2'); for (let i = 0; i < 4; i++) box(ctx, -440, -316 + i * 46, 880, 3, 0, '#a9c4d6'); box(ctx, -404, -346, 3, 546, 0, '#e39a94');
      for (let r = 0; r < 3; r++) for (let i = 0, x = -384; x < 380 - r * 190; i++) { const w = 24 + rand(r * 40 + i) * 58; ctx.strokeStyle = '#4a4470'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, -282 + r * 46); for (let j = 1; j <= 6; j++) ctx.lineTo(x + (w * j) / 6, -282 + r * 46 - (j % 2 ? 13 : 1)); ctx.stroke(); x += w + 17; }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      for (const [i, x] of TRUCKS.entries()) { ctx.globalAlpha = a * ramp(t, 2.2 + i * 1.05, 2.5 + i * 1.05); wheels(ctx, x, 90 - i * 44, 1.06, INK, '#fbf4e2'); }
      ctx.globalAlpha = a;
      // The flower that says very good: five loops round a spiral, in the teacher's red.
      const k = clamp01((t - 5.7) / 1.3);
      if (k > 0) { ctx.strokeStyle = '#d8382f'; ctx.lineWidth = 9; ctx.beginPath(); for (let i = 0; i <= 150 * k; i++) { const q = i / 150; const g = q * TAU * 3.6 - 1.2; const r = q < 0.45 ? 14 + q * 118 : 86 + 24 * Math.abs(Math.sin((g * 7) / 4)); ctx.lineTo(330 + Math.cos(g) * r, -196 + Math.sin(g) * r); } ctx.stroke(); }
      const away = ramp(t, 4.9, 5.6); const i = Math.min(2, Math.max(0, Math.floor((t - 1.6) / 1.05))); const q = clamp01((t - 1.6 - i * 1.05) / 0.85);
      finger(ctx, TRUCKS[i]! + lerp(-125, 128, q) + away * 420, 90 - i * 44 - Math.sin(q * Math.PI) * 118 + away * 420, 0.86, LOOKS.boy.skin, LOOKS.boy.robe, 0.84, true);
    },
  },
  {
    id: 'crowns', age: 16, dur: 8, caption: '国に王さまを置くか、投票の日。\n紙の王冠を売った。',
    sky: '#8fc7c2', ground: '#cfa77a', groundY: 210, ink: CORAL, width: 8,
    glow: { x: -300, y: -300, r: 620, colour: '#fff3c9', a: 0.7 },
    line: (t, v) => price(v, -186, [2.5, 3.6, 4.7].map((s, i) => [-30 + i * 165, 52 * jump(t, s)] as const)),
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; box(ctx, -wide(v), -150, wide(v) * 2, 360, 0, '#e9d6b2'); box(ctx, -wide(v), -164, wide(v) * 2, 18, 0, '#b96b4a'); box(ctx, -wide(v), 150, wide(v) * 2, 60, 0, '#a7c0a4');
      for (let i = -9; i <= 9; i++) if (Math.abs(i * 130 - 340) > 90) { box(ctx, i * 130 - 34, -96, 68, 112, 3, '#6fa3a3'); box(ctx, i * 130 - 2, -96, 4, 112, 0, '#e9d6b2'); }
      box(ctx, 262, -120, 156, 330, 4, '#4a3344'); box(ctx, 276, -106, 128, 316, 2, '#2c1f33'); box(ctx, 230, -150, 220, 34, 3, CREAM); for (let i = 0; i < 5; i++) box(ctx, 250 + i * 38, -140, 27, 14, 1, i % 2 ? '#3f8f5a' : '#e5b93f');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const gives = during(t, [2.3, 3.4, 4.5], 0.35);
      box(ctx, -372, 120, 190, 14, 3, WOOD); for (const x of [-360, -202]) box(ctx, x, 132, 10, 132, 1, DARKWOOD);
      const left = 3 - [2.5, 3.6, 4.7].filter((s) => t > s - 0.35).length;
      const bow = during(t, [2.65, 3.75, 4.85], 0.25);
      person(ctx, { ...LOOKS.teen, x: -270, y: 262, h: 392, face: 1, rise: 1 - 0.35 * bow, lean: 0.55 * bow, near: [lerp(lerp(16, 30, gives), 34, bow), lerp(lerp(-60, -88, gives), -40, bow)], far: [lerp(20, -12, bow), lerp(-46, -40, bow)], nod: lerp(-0.06, 0.2, bow), sing: calls(t, 1.4, 6.8, 9), smile: 1, t });
      for (let i = 0; i < 3 + left; i++) crown(ctx, -340 + i * 26, 118, 58, (rand(i) - 0.5) * 0.3);
      for (const [i, s] of [2.5, 3.6, 4.7].entries()) {
        const x = -30 + i * 165; const h = 380 + [6, -14, 18][i]!; const who = extra([9, 3, 14][i]!); const [cx, cy] = topOf(x, 264, h, 1);
        person(ctx, { ...who, head: i === 2 ? 'short' : who.head, x, y: 264, h, face: t > s + 0.5 ? 1 : -1, turn: Math.abs(lerp(-1, 1, ramp(t, s + 0.35, s + 0.65))), near: [12, lerp(-44, -86, during(t, [s - 0.1], 0.4))], nod: 0, smile: ramp(t, s, s + 0.3), t });
        const k = ramp(t, s - 0.4, s); if (k > 0) crown(ctx, lerp(-150, cx, k), lerp(-90, cy + 9, k) - Math.sin(k * Math.PI) * 60, 66, lerp(-0.6, (i - 1) * 0.07, k));
      }
    },
  },
  {
    id: 'grandmother', age: 19, dur: 9.4, caption: '「前の持ち主のおばあさんに会わせます」\n自分の祖母を借りに行った。',
    sky: '#5f7387', ground: '#59616f', groundY: 204, ink: '#cfe6ea', width: 6,
    line: (t, v) => price(v, -206, [[-60, 60 * jump(t, 3.1)]]),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -wide(v), -130, wide(v) * 2, 334, 0, '#76899b'); for (let i = -8; i <= 8; i++) box(ctx, i * 130, -130, 5, 334, 0, 'rgba(30,30,50,0.2)');
      for (let i = -9; i <= 9; i++) { ctx.fillStyle = i % 2 ? CORAL : '#f6c453'; ctx.beginPath(); ctx.moveTo(i * 90 - 26, -300); ctx.lineTo(i * 90 + 26, -300); ctx.lineTo(i * 90, -254); ctx.fill(); }
      saloon(ctx, 610, 190, 0.8, '#8d4f4a'); saloon(ctx, -780, 190, 0.8, '#5b7d8f', -1); rain(ctx, t, a, -wide(v), -v.hh - 40, wide(v) * 2, v.hh + 330, 150, '#dcecf0');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      saloon(ctx, -210, 244, 1.02, '#f4efe4', -1, () => {
        // In the car it rains as well.
        for (let i = 0; i < 7; i++) { const q = (t * 1.5 + rand(i)) % 1; box(ctx, -80 + i * 27, -154 + q * 62, 4, 9, 2, '#f4ffff'); }
      });
      person(ctx, { ...LOOKS.client, x: -10, y: 268, h: 392, face: t > 4.4 ? 1 : -1, turn: Math.abs(lerp(-1, 1, ramp(t, 4.2, 4.6))), near: t < 4.2 ? [24, -66] : [10, -44], nod: 0, smile: -0.8, sing: calls(t, 1.7, 2.6, 7), t });
      const go = trip(t, [3.4, 5.4], [640, 300], 400, 12); const his = trip(t, [3.4, 5.4], [505, 165], 400, 13.5);
      if (t > 3.2) person(ctx, { ...LOOKS.grandmother, x: go.x, walk: go.walk, going: go.going, y: 262, h: 358, face: -1, near: [11, -40], nod: 0.02, smile: -0.1, t });
      if (t > 3.2) person(ctx, { ...LOOKS.young, look: { ...LOOKS.young.look, beard: undefined }, x: his.x, walk: his.walk, going: his.going, y: 268, h: 398, face: -1, near: [lerp(10, 22, ramp(t, 5.4, 5.8)), lerp(-44, -62, ramp(t, 5.4, 5.8))], far: [-14, -58], nod: -0.05, sing: calls(t, 5.4, 6.2, 9) + calls(t, 8, 9, 9), smile: 1, t });
      if (t > 3.2) { const [bx] = [go.x - 40]; box(ctx, bx - 26, 122, 52, 40, 6, '#5a2f3a'); ctx.strokeStyle = '#5a2f3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(bx, 122, 15, Math.PI, 0); ctx.stroke(); }
    },
  },
  {
    id: 'point', age: 23, dur: 9, caption: '競りで、手を上げた客を指さす。\n帽子を直しただけの祖母だった。',
    sky: HALL, ground: '#2b1f38', groundY: 214, ink: MANGO, width: 8,
    line: (t, v) => price(v, -244, [[-150, 40 * jump(t, 2)], [20, 40 * jump(t, 2.6)], [190, 40 * jump(t, 3.7)]]),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; hall(ctx, v, 214); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const bid = ramp(t, 3, 3.4) * (1 - ramp(t, 6.4, 7)); const p = ramp(t, 3.55, 3.7) * (1 - ramp(t, 6.8, 7.4));
      row(ctx, t, [{ x: 420, i: 6 }, { x: 560, i: 10, does: [['peer', 0.4, 2.6]] }, { x: 700, i: 4 }, { x: 60, i: 11, up: during(t, [1.8], 0.4), does: [['scratch', 7.1, 8.9]] }], 196, -1, 320);
      seat(ctx, 262, 232, '#8f7aa8'); person(ctx, { ...LOOKS.grandmother, x: 240, y: 236, h: 368, sit: true, chair: 18, face: -1, near: [lerp(16, 12, bid), lerp(-10, -58, bid)], far: [18, -9], nod: -0.03, t });
      row(ctx, t, [{ x: 400, i: 13, up: during(t, [2.4], 0.4), does: [['listen', 6.5, 8.8]] }, { x: 540, i: 2, does: [['whisper', 6.3, 8.8]] }, { x: 680, i: 8, does: [['fan', 0.2, 2.9]] }], 248, -1, 350);
      person(ctx, { ...LOOKS.young, x: -270, y: 266, h: 412, face: 1, near: [lerp(18, 34, p), lerp(-58, -76, p)], far: [8, -40], lean: 0.05 * p, nod: -0.05, sing: calls(t, 1.6, 4.2, 10), t });
    },
  },
  {
    id: 'sea', age: 26, dur: 8.6, caption: '海に入らない一人に、\nその海を十二レアルで売った。', enter: [0, -420],
    sky: '#9fd6da', ground: SAND, groundY: SHORE + 30, ink: '#8a5a35', width: 9,
    glow: { x: 260, y: -330, r: 660, colour: '#fff7d2', a: 0.8 },
    line: (t, v) => plot(v, ramp(t, 2.4, 3.3), ramp(t, 3.7, 4.6)),
    under: (ctx, t, a, v) => {
      beach(ctx, t, a, v, DAY);
      // Twelve of the thirteen are in the water.
      for (let i = 0; i < 12; i++) { const x = [-478, -436, -392, -350, -146, -104, -62, -18, 24, 132, 176, 222][i]!; const y = 4 + rand(i + 7) * 46 + Math.sin(t * 1.6 + i) * 4; const e = extra(i); disc(ctx, x, y - 17, 11, e.hair!); disc(ctx, x + 2, y - 14, 9, e.skin!); box(ctx, x - 13, y - 5, 26, 10, 5, e.robe); if (i % 3 === 0) { ctx.strokeStyle = e.skin!; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 9, y - 2); ctx.lineTo(x + 20, y - 24 + Math.sin(t * 5 + i) * 6); ctx.stroke(); } }
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; if (v.hw > 600) palm(ctx, -720, 260, 560, t, '#2f7a54'); ctx.globalAlpha = a; van(ctx, 400, 210, 0.92);
      // The one who stays dry sits by himself, and stands up when the sea is his; the seller writes the receipt on his knee.
      const up = ramp(t, 4.6, 5.3); const sweep = ramp(t, 2.1, 2.5) * (1 - ramp(t, 4.9, 5.3)); const down = ramp(t, 5.3, 5.8) * (1 - ramp(t, 6.8, 7.2)); const gives = ramp(t, 7.1, 7.5); const took = t > 7.6;
      const paper = (x: number, y: number) => () => { ctx.save(); ctx.translate(x, y); ctx.rotate(0.1); box(ctx, -22, -40, 44, 60, 1, '#fffaf0'); for (let i = 0; i < 4; i++) box(ctx, -15, -30 + i * 12, 22 + (i % 2) * 7, 3, 0, '#8d7f96'); ctx.restore(); };
      person(ctx, { ...LOOKS.toribio, x: 66, y: 256, h: 372, face: -1, rise: up, near: [lerp(14, 30, took ? 1 : gives), lerp(-24, -50, up)], far: [12, lerp(-22, -44, up)], nod: lerp(0.3, 0, up), smile: lerp(-0.3, 0.5, ramp(t, 5, 5.6)), hold: took ? paper(-50, 70) : undefined, t });
      const writes = down * (t > 5.7 && t < 6.8 ? Math.sin(t * 16) * 2 : 0);
      person(ctx, { ...LOOKS.young, x: -230, y: 268, h: 412, face: 1, rise: 1 - 0.75 * down, lean: -0.14 * sweep + 0.25 * down,
        near: [lerp(lerp(lerp(20, 31, sweep), 24 + writes, down), 30, gives), lerp(lerp(lerp(-50, -88, sweep), -30, down), -50, gives)],
        far: [lerp(lerp(16, -27, sweep), 16, down), lerp(lerp(-48, -76, sweep), -30, down)], nod: -0.14 * sweep + 0.25 * down, sing: calls(t, 1.6, 5.4, 9), smile: 1, grip: 0.8, hold: t > 5.5 && !took ? paper(-230 + lerp(24 + writes, 30, gives) * 4.12, 268 + lerp(-30, -50, gives) * 4.12) : undefined, t });
    },
  },
  {
    id: 'claudia', age: 26, dur: 8.8, caption: 'のちの妻が、車を買いに来る。\nうしろの手は、見なかったことにした。',
    sky: HALL, ground: '#2b1f38', groundY: 214, ink: MANGO, width: 8,
    line: (t, v) => price(v, -262, [[-140, 44 * jump(t, 1.9)], [40, 44 * jump(t, 2.7)]]),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; hall(ctx, v, 214); saloon(ctx, 60, 184, 0.72, TEAL); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const bang = clamp01((t - 5.9) / 0.14); const look = ramp(t, 3.6, 3.9) * (1 - ramp(t, 5.2, 5.5));
      person(ctx, { hold: () => { hammer(ctx, -330 + 90, lerp(-196, 2, bang), lerp(0.9, 1.52, bang), 0.8); }, ...LOOKS.young, x: -330, y: 184, h: 400, face: 1, near: [lerp(13, 10, bang), lerp(-87, -45, bang)], far: [14, -58], nod: lerp(-0.02, -0.3, look), sing: calls(t, 1.6, 3.4, 10), smile: 0.6, t });
      stand(ctx, -330, 226, 1); 
      if (bang > 0 && t < 6.4) { ctx.strokeStyle = clear(CREAM, 1 - (t - 5.9) * 2); ctx.lineWidth = 5; for (let i = 0; i < 5; i++) { const g = -0.35 - i * 0.6; ctx.beginPath(); ctx.moveTo(-268 + Math.cos(g) * 66, 24 + Math.sin(g) * 54); ctx.lineTo(-268 + Math.cos(g) * 96, 24 + Math.sin(g) * 80); ctx.stroke(); } }
      const up = ramp(t, 3, 3.4) * (1 - ramp(t, 6.4, 6.9));
      row(ctx, t, [{ x: 430, i: 11, up, does: [['listen', 7.1, 8.8]] }, { x: 300, i: 3, does: [['fan', 0.2, 2.6], ['watch', 6.7, 8.8]] }, { x: 570, i: 6, does: [['count', 0.6, 2.8], ['whisper', 6.9, 8.8]] }], 214, -1, 330);
      person(ctx, { ...LOOKS.claudia, x: 130, y: 266, h: 398, face: -1, near: [lerp(8, 13, ramp(t, 1.6, 2)), lerp(-44, -104, ramp(t, 1.6, 2) * (1 - ramp(t, 6.2, 6.8)))], nod: -0.08, smile: lerp(-0.3, 0.6, ramp(t, 6.1, 6.6)), t });
    },
  },
  {
    id: 'weight', age: 28, dur: 9, caption: '', silent: '娘が生まれる。体重を競りのように上げて、看護師に直される',
    sky: '#bfe0d8', ground: '#7faea4', groundY: 214, ink: CORAL, width: 8,
    line: (t, v) => { const down = ramp(t, TOLD, TOLD + 0.35); const [a, b, c] = WEIGHTS.map(([s]) => jump(t, s)) as [number, number, number]; return price(v, -168, [[-300, 62 * a], [-150, 62 * b], [0, 34 * c], [168, -(158 + 40) * down]]); },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 214, '#cfe8df'); box(ctx, -wide(v), 70, wide(v) * 2, 144, 0, '#8fc0b4'); box(ctx, -wide(v), 62, wide(v) * 2, 10, 0, '#5f9a90');
      const open = ramp(t, 4.9, 5.4); box(ctx, 296, -110, 176, 324, 3, '#4f8a80'); box(ctx, 306, -100, 156, 314, 1, '#fff6d8'); box(ctx, 306 + open * 132, -100, 156 - open * 132, 314, 1, '#e9f3ee');
      for (const [i, [s, g]] of WEIGHTS.entries()) { ctx.globalAlpha = a * ramp(t, s, s + 0.2); figure(ctx, String(g), [-225, -75, 84][i]!, [-246, -308, -342][i]!, 40, INK); }
      ctx.globalAlpha = a * ramp(t, TOLD, TOLD + 0.3); figure(ctx, '3100', 300, -144, 46, CORAL); ctx.globalAlpha = a;
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const stop = ramp(t, TOLD, TOLD + 0.3);
      // He jumps with every higher number, and comes down on his heels when he hears the real one.
      const hop = Math.max(0, ...WEIGHTS.map(([s], i) => Math.sin(Math.PI * clamp01((t - s + 0.15) / 0.6)) * (26 + i * 20))); const sunk = ramp(t, TOLD + 0.1, TOLD + 0.5);
      box(ctx, -430, 158, 230, 16, 4, '#5f9a90'); for (const x of [-416, -224]) box(ctx, x, 172, 10, 90, 1, '#39615a');
      person(ctx, { ...LOOKS.cousin, x: -330, y: 162, h: 398, sit: true, chair: 23, face: 1, near: [19, -11], far: [20, -10], nod: 0.06, smile: -0.1, t });
      const w = during(t, WEIGHTS.map(([s]) => s), 0.35);
      person(ctx, { ...LOOKS.young, x: -80, y: 266 - hop, h: 410, rise: 1 - 0.85 * sunk, lean: 0.3 * sunk, face: t > TOLD - 0.1 ? 1 : -1, turn: Math.abs(lerp(-1, 1, ramp(t, TOLD - 0.3, TOLD + 0.1))), near: [lerp(lerp(20, 14, w), 15, sunk), lerp(lerp(-74, -106, w), -22, sunk)], far: [lerp(16, 12, sunk), lerp(-66, -20, sunk)], nod: lerp(-0.05, 0.3, sunk) - 0.45 * ramp(t, 7.4, 7.9), sing: stop > 0.4 ? 0.1 : calls(t, 1.7, 4.9, 10), smile: lerp(0.8, 1, ramp(t, 6.4, 6.9)), t });
      const go = trip(t, [4.9, 5.7], [380, 285], 380, 12); if (t > 5) person(ctx, { ...LOOKS.nurse, x: go.x, walk: go.walk, going: go.going, y: 262, h: 384, face: -1, near: [15, -52], far: [17, -50], nod: 0.04, sing: calls(t, TOLD, TOLD + 0.8, 7), t });
    },
  },
  {
    id: 'three', age: 30, dur: 9, caption: 'トラックが本当に三台そろう。\n「どの嘘？」と母が言った。', enter: [0, -420],
    sky: '#4a3a6e', ground: '#33284a', groundY: 150, ink: MANGO, width: 8,
    glow: { x: 0, y: -40, r: 620, colour: '#f59a6a', a: 0.5 },
    // The very line he drew in the essay.
    line: (_, v) => threeTrucks(v, 90, 44, () => 1),
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; for (let i = 0; i < 26; i++) { const x = -wide(v) + i * 104; const h = 130 + rand(i) * 200; box(ctx, x, 60 - h, 92, h + 100, 0, '#3a2d5c'); for (let j = 0; j < 7; j++) if (rand(i * 9 + j) < 0.5) box(ctx, x + 14 + (j % 3) * 24, 76 - h + j * 24, 11, 13, 0, '#f2b45f'); }
      TRUCKS.forEach((x, i) => { const left = i ? x - 152 : -wide(v); poly(ctx, [[left, 109 - i * 44], [wide(v), 109 - i * 44], [wide(v), 900], [left, 900]], ['#4b3d63', '#54456e', '#5d4d79'][i]!); truck(ctx, x, 90 - i * 44, 1.06, '#f4efe6'); });
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const ask = t > 2.2 && t < 4.4;
      // He asks standing as large as he can; after his mother's answer he is down on his heels among his trucks. (The change is under her face.)
      const low = t > 6.5 ? 1 : 0;
      person(ctx, { ...LOOKS.young, x: -120, y: 270, h: 380, face: 1, call: true, rise: 1 - 0.95 * low, lean: low ? -0.08 : -0.12, near: low ? [7, -53] : [7, -84], far: low ? [20, -24] : [-12, -50], nod: low ? -0.28 : -0.14, sing: ask ? calls(t, 2.2, 4.4, 8) : 0, smile: 1, tone: NIGHT, dim: 0.12, t });
    },
  },
  {
    id: 'sold', age: 32, dur: 8.2, caption: '三台とも、自分の競りで売る。\n妻と娘は、別の家で暮らす。',
    sky: HALL, ground: '#2b1f38', groundY: 214, ink: MANGO, width: 8,
    line: (t, v) => price(v, -236, SOLD.map((s, i) => [-60 + i * 160, 42 * jump(t, s - 0.2)] as const)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; hall(ctx, v, 214, HALL, 0.7);
      SOLD.forEach((s, i) => { const k = clamp01((t - s) / 1.5) ** 2; const x = -90 + i * 240; if (k < 1) truck(ctx, x + k * 1400, 150, 0.95, '#f4efe6'); });
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const bang = during(t, SOLD, 0.1);
      person(ctx, { hold: () => { hammer(ctx, -250, lerp(-196, 2, bang), lerp(0.9, 1.52, bang), 0.8); }, ...LOOKS.young, x: -340, y: 184, h: 400, face: 1, near: [lerp(13, 10, bang), lerp(-87, -45, bang)], far: [14, -58], nod: 0.02, sing: calls(t, 1.6, 5.2, 10), smile: -0.2, t });
      stand(ctx, -340, 226, 1); 
      row(ctx, t, [{ x: -60, i: 6, up: during(t, [1.9], 0.4), does: [['count', 3, 5.6]] }, { x: 80, i: 9, up: during(t, [3.2], 0.4), does: [['watch', 0.3, 2.4], ['listen', 6.3, 8.2]] }, { x: 220, i: 11, up: during(t, [4.6], 0.4), does: [['read', 0.8, 3.6], ['whisper', 6.1, 8.2]] }], 300, -1, 300);
      person(ctx, { ...LOOKS.claudia, x: 400, y: 262, h: 392, face: -1, near: [15, -96 + Math.sin(t * 5) * 3], far: [10, -48], nod: 0, smile: -0.5, t });
      person(ctx, { ...LOOKS.bia5, x: 330, y: 268, h: 216, face: -1, near: [15, -84 + Math.sin(t * 5 + 1) * 3], nod: -0.1, smile: 0.7, t });
      box(ctx, 436, 206, 92, 62, 8, '#8d4a3a'); box(ctx, 466, 194, 32, 14, 6, '#5a2f28');
    },
  },
  {
    id: 'kept', age: 33, dur: 9.4, caption: '海を買った人から手紙。「しばらく\n使ってください」。娘は水をくんだ。',
    sky: '#f4c98f', ground: SAND, groundY: SHORE + 30, ink: '#8a5a35', width: 9,
    glow: { x: -240, y: -180, r: 660, colour: '#fff3c4', a: 0.8 },
    line: (t, v) => plot(v, ramp(t, 1.6, 2.4), ramp(t, 1.9, 2.7)),
    under: (ctx, t, a, v) => beach(ctx, t, a, v, { sea: '#4a97a0', far: '#8a8f80', light: '#fff0cd' }),
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; if (v.hw > 600) palm(ctx, -720, 260, 560, t, '#3f7a54'); ctx.globalAlpha = a;
      // Down at her height with the letter; then up and after her with a hand out, and no further than his line.
      const up = t > 4.6 ? 1 : 0; const after = ramp(t, 6.6, 7.2);
      const hx = lerp(lerp(27, 14, up), 12, after); const hy = lerp(-34, -48, up);
      person(ctx, { ...LOOKS.young, x: lerp(-270, -215, after), y: 266, h: 412, face: 1, rise: up ? 1 : 0.2, lean: lerp(up ? 0 : 0.2, 0.34, after), near: [hx, hy], far: [lerp(14, 36, after), lerp(-30, -72, after)], nod: lerp(up ? 0.1 : 0.14, -0.12, after), sing: calls(t, 1.7, 2.9, 8) + calls(t, 6.9, 8.6, 9), smile: lerp(0.8, -0.2, after), grip: 0.8,
        hold: () => { const x = lerp(-270, -215, after) + hx * 4.12; const y = 266 + hy * 4.12; ctx.save(); ctx.translate(x + 8, y - 14); ctx.rotate(-0.1); box(ctx, -24, -32, 48, 64, 1, '#fffaf0'); for (let i = 0; i < 4; i++) box(ctx, -16, -22 + i * 12, 30 - (i % 2) * 8, 3, 0, '#4a4470'); ctx.restore(); }, t });
      const go = trip(t, [5.9, 7], [-90, 40], 236, 12); const dip = ramp(t, 7, 7.4) * (1 - ramp(t, 8.1, 8.5));
      person(ctx, { ...LOOKS.bia5, x: go.x, walk: go.walk, going: go.going, y: lerp(250, 142, ramp(t, 5.9, 7)), h: lerp(236, 204, ramp(t, 5.9, 7)), face: t > 5.8 ? 1 : -1, near: [lerp(16, 21, dip), lerp(-46, -22, dip)], lean: dip * 0.45, nod: t < 5.8 ? -0.3 : 0.1, sing: t > 3.1 && t < 3.6 ? 0.6 : 0, smile: 0.4, t });
      if (t > 6) { const bx = go.x + lerp(34, 44, dip); const by = lerp(lerp(136, 46, ramp(t, 5.9, 7)), 82, dip); ctx.globalAlpha = a * 0.85; box(ctx, bx - 8, by - 26, 16, 36, 5, '#bfe6e2'); box(ctx, bx - 4, by - 36, 8, 12, 2, '#bfe6e2'); if (t > 7.5) box(ctx, bx - 6, by - 14, 12, 22, 3, SEA); ctx.globalAlpha = a; }
    },
  },
  {
    id: 'seven', age: 37, dur: 7.8, caption: '「一点取られるごとに、一割まける」\n七点、取られた。',
    sky: HALL, ground: '#2b1f38', groundY: 214, ink: MANGO, width: 8,
    line: (t, v) => price(v, -392, GOALS.map((s, i) => [-330 + i * 110, -36 * jump(t, s)] as const)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; hall(ctx, v, 214, '#33284a', 0.35);
      // The match on the wall of the hall.
      box(ctx, -214, -160, 428, 252, 10, '#120d1a'); box(ctx, -202, -148, 404, 228, 3, '#3f9a55'); for (let i = 0; i < 6; i += 2) box(ctx, -202 + i * 67, -148, 67, 228, 0, '#48a860'); ctx.strokeStyle = '#eafbe9'; ctx.lineWidth = 4; ctx.strokeRect(116, -92, 86, 116); ctx.strokeRect(164, -62, 38, 56); ctx.beginPath(); ctx.moveTo(0, -148); ctx.lineTo(0, 80); ctx.stroke();
      const last = GOALS.findLast((s) => t > s - 0.3); const k = last === undefined ? 0 : clamp01((t - last + 0.3) / 0.3); disc(ctx, lerp(40, 190, k), lerp(20, -34, k) - Math.sin(k * Math.PI) * 26, 8, '#ffffff');
      for (let i = 0; i < 9; i++) { const x = -150 + ((i * 47 + Math.sin(t * 1.3 + i) * 26) % 330); const y = -110 + (i % 4) * 44 + Math.cos(t + i) * 8; box(ctx, x, y, 10, 20, 4, i % 2 ? '#f7d23e' : '#2b2b33'); disc(ctx, x + 5, y - 5, 5, '#c08a60'); }
      figure(ctx, String(GOALS.filter((s) => t > s).length), -154, -96, 66, CREAM);
      // A pale floor, so that dark trousers can be seen when somebody goes down.
      box(ctx, -wide(v), 214, wide(v) * 2, 900, 0, '#8d74a4');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const sad = ramp(t, 2.8, 3.8);
      for (const [i, x] of [-420, -250, 270, 440].entries()) {
        const fan: Figure = { ...extra(i * 3 + 1), robe: '#f3cf3c', trim: '#3f9a55', cut: 'trousers', legs: '#2f4f8a', x, y: 268, h: 372 + (i % 2) * 16, face: x < 0 ? 1 : -1, near: [lerp(12, 5, sad), lerp(-60, -90, sad)], far: [lerp(14, 8, sad), lerp(-60, -92, sad)], nod: lerp(-0.1, 0.2, sad), smile: -1, t };
        // Two take their heads in their hands, each a moment apart; one folds the arms, one looks at the time.
        const own = ramp(t, [2.8, 3.1, 2.5, 3.4][i]!, [3.8, 3.9, 3.3, 4.6][i]!);
        if (i === 0 || i === 3) person(ctx, { ...fan, near: [lerp(12, 5, own), lerp(-60, -90, own)], far: [lerp(14, 8, own), lerp(-60, -92, own)], nod: lerp(-0.1, 0.2, own) });
        else bystander(ctx, t, { ...fan, near: [lerp(12, 8, own), lerp(-60, -46, own)], far: [lerp(14, 6, own), lerp(-60, -46, own)], nod: lerp(-0.1, 0.16, own) }, i === 1 ? [['arms', 3.4, 7.8]] : [['watch', 5.6, 7.8]]);
      }
      // He starts as high as the price, and goes down one step with every goal, to his heels with his head in his hands.
      const gone = GOALS.reduce((n, s) => n + ramp(t, s - 0.05, s + 0.15), 0) / GOALS.length; const drop = 32 * 0.95 * gone; const held = ramp(gone, 0.7, 1);
      person(ctx, { ...LOOKS.mid, x: -128, y: 270, h: 408, face: 1, rise: 1 - 0.95 * gone, lean: lerp(-0.08, 0.34, gone), near: [lerp(lerp(24, 16, gone), 9, held), lerp(lerp(-104, -40 - drop, ramp(gone, 0, 0.6)), -86 + drop, held)], far: [lerp(lerp(22, 12, gone), 2, held), lerp(lerp(-50, -36, gone), -87 + drop, held)], nod: lerp(-0.16, 0.36, gone), sing: calls(t, 1.3, 3.2, 10), smile: lerp(1, -0.9, ramp(gone, 0, 0.35)), t });
    },
  },
  {
    id: 'hoarse', age: 39, dur: 8, caption: '声がかれて、もどらない。\n台には、二十四歳の男が立った。',
    sky: HALL, ground: '#2b1f38', groundY: 214, ink: MANGO, width: 8,
    // His own half stays flat.
    line: (t, v) => price(v, -150, [2, 2.8, 3.6, 4.4, 5.2].map((s, i) => [70 + i * 86, 46 * jump(t, s)] as const)),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; hall(ctx, v, 214, HALL, 0.8); const n = Math.floor((t - 1.6) / 0.8); saloon(ctx, 40 + ((t - 1.6) % 0.8) * 1100, 176, 0.56, ['#f4efe4', TEAL, CORAL, '#d9b04c', '#8aa0a8'][((n % 5) + 5) % 5]!); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const bang = during(t, [2, 2.8, 3.6, 4.4, 5.2, 6, 6.8], 0.08);
      person(ctx, { hold: () => { hammer(ctx, 250, lerp(-196, 2, bang), lerp(-0.9, -1.52, bang), 0.8); }, ...LOOKS.rival, x: 340, y: 184, h: 408, face: -1, near: [lerp(13, 10, bang), lerp(-87, -45, bang)], far: [14, -58], sing: calls(t, 1.6, 7.8, 13), t });
      stand(ctx, 340, 226, -1); 
      seat(ctx, -282, 232, '#8f7aa8'); person(ctx, { ...LOOKS.mid, trim: '#d8d2c4', x: -300, y: 236, h: 404, sit: true, chair: 20, face: 1, near: [18, -10], far: [19, -9], nod: 0.05, smile: -0.7, t });
      ctx.save(); ctx.translate(-298, 60); box(ctx, -28, -9, 58, 22, 10, '#e9ded0'); box(ctx, 6, 4, 17, 52, 6, '#d8cbb8'); ctx.restore();
    },
  },
  {
    id: 'machine', age: 48, dur: 9, caption: 'むかしの声の機械で、母に電話する。\n母は「あら、ジルソン」と言った。',
    sky: '#2b2346', ground: '#2a2038', groundY: 214, ink: MANGO, width: 8,
    line: (t, v) => price(v, -110, [2, 2.35, 2.7].map((s, i) => [-150 + i * 50, 34 * jump(t, s)] as const)),
    under: (ctx, _, a, v) => twoRooms(ctx, a, v, 214, '#3a3059', '#e9b48a'),
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const on = calls(t, 1.9, 3.4, 6) + 0.25;
      person(ctx, { ...LOOKS.late, hair: '#6b5f5c', look: { ...LOOKS.late.look, lines: 0.55 }, x: -330, y: 180, h: 404, sit: true, chair: 21, face: 1, near: [22, -14], far: [24, -13], nod: 0.12, smile: -0.2, tone: NIGHT, dim: 0.14, t });
      box(ctx, -210, 118, 170, 14, 4, WOOD); for (const x of [-196, -64]) box(ctx, x, 130, 12, 134, 1, DARKWOOD);
      glassPhone(ctx, -126, 62, 0.94, 0.06, on, t);
      person(ctx, { ...LOOKS.oldMother, x: 230, y: 180, h: 366, sit: true, face: -1, call: true, near: [7, -48], far: [18, -8], nod: 0, sing: calls(t, 3.6, 4.2, 7) + calls(t, 6.8, 8.6, 6), smile: 1, t }); box(ctx, 160, 180, 150, 90, 14, TEAL); box(ctx, 286, 40, 32, 230, 14, '#17676d');
    },
  },
  {
    id: 'cold', age: 53, dur: 9, caption: '6月の南は冬。王冠が売れない。\n「耳があたたかい」で、百四十こ。',
    sky: '#27365c', ground: '#2c3350', groundY: 214, ink: '#ffe9b0', width: 7,
    glow: { x: 0, y: -170, r: 520, colour: '#fff6d6', a: 0.6 },
    line: (t, v) => price(v, -300, [3.6, 4.5, 5.4].map((s, i) => [-10 + i * 160, 38 * jump(t, s)] as const)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; ctx.fillStyle = '#4a5a86'; ctx.beginPath(); ctx.ellipse(0, 120, 690, 250, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = '#5f709e'; for (let i = -9; i <= 9; i++) box(ctx, i * 66 - 13, -90 + (i * i) * 1.7, 26, 210, 2, '#36446e'); box(ctx, -wide(v), 116, wide(v) * 2, 98, 0, '#3a4670'); box(ctx, -wide(v), 214, wide(v) * 2, 900, 0, '#8791bd');
      const cheer = during(t, [6.2], 0.9); for (const x of [-430, -230, 230, 430]) { box(ctx, x - 5, -300, 10, 240, 0, '#2b3558'); box(ctx, x - 36, -322, 72, 30, 3, cheer > 0.4 ? '#ffffff' : '#ffeeb8'); ctx.fillStyle = clear('#fff3c9', 0.16 + cheer * 0.14); poly(ctx, [[x - 30, -294], [x + 30, -294], [x + 150, 0], [x - 150, 0]], ctx.fillStyle as string); }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const ears = ramp(t, 2.9, 3.3) * (1 - ramp(t, 5.7, 6.1));
      // Huddled on his heels beside what nobody buys; then he has it, jumps up and dances it with his hands on his ears.
      const huddle = 1 - ramp(t, 2.5, 2.9); const hop = ears * Math.abs(Math.sin((t - 2.9) * 5.2)) * 30; const shiver = huddle * Math.sin(t * 34) * 3;
      person(ctx, { ...LOOKS.late, hair: '#7d716d', trim: CORAL, x: -270 + shiver, y: 266 - hop, h: 404, face: 1, rise: 1 - 0.9 * huddle, lean: 0.3 * huddle + Math.sin((t - 2.9) * 5.2) * 0.12 * ears, near: [lerp(lerp(20, 6, ears), 13, huddle), lerp(lerp(-56, -88, ears), -48, huddle)], far: [lerp(lerp(18, 8, ears), 11, huddle), lerp(lerp(-50, -88, ears), -46, huddle)], nod: 0.28 * huddle, sing: calls(t, 3, 5.6, 9), smile: lerp(0.8, -0.6, huddle), t });
      const [gx, gy] = topOf(-270 + shiver, 266 - hop, 404, 1); crown(ctx, gx + huddle * 40, gy + 13 + huddle * 125, 74, huddle * 0.3); for (let i = 0; i < 4; i++) crown(ctx, -372 + i * 5, 96 - i * 17, 60, 0.2);
      for (const [i, s] of [3.6, 4.5, 5.4].entries()) {
        const x = -10 + i * 160; const h = 374 + [8, -12, 14][i]!; const who = extra([5, 1, 4][i]!); const cold = 1 - ramp(t, s, s + 0.3); const [cx, cy] = topOf(x, 264, h, -1);
        person(ctx, { ...who, robe: ['#4f8fc0', '#2f5f8a', '#6fa8cf'][i]!, trim: '#eaf3fa', bare: false, cut: 'trousers', legs: '#2a2f45', x, y: 264, h, face: -1, near: [lerp(12, 9, cold), lerp(-46, -62, cold)], far: [lerp(10, 11, cold), lerp(-44, -62, cold)], nod: lerp(-0.04, 0.12, cold), smile: lerp(1, -0.5, cold), t });
        const k = ramp(t, s - 0.5, s); if (k > 0) crown(ctx, lerp(-180, cx, k), lerp(-60, cy + 13, k) - Math.sin(k * Math.PI) * 80, 72, lerp(-0.8, 0, k));
      }
      for (const [i, x] of [-218, -40, 118, 280].entries()) { const q = (t * 0.55 + i * 0.27) % 1; ctx.globalAlpha = a * 0.4 * (1 - q); disc(ctx, x + (i ? -1 : 1) * q * 46, -98 - q * 22, 7 + q * 15, '#eef4ff'); } ctx.globalAlpha = a;
    },
  },
  {
    id: 'sister', age: 54, dur: 8.6, caption: '台の上は妹だった。「前の持ち主は」\nと言いかけると、ハンマーが鳴る。',
    sky: HALL, ground: '#2b1f38', groundY: 214, ink: MANGO, width: 8,
    // Each time he starts, his step comes up; each time it is knocked flat.
    line: (t, v) => { const up = Math.max(0, ...BANGS.map((s) => ramp(t, s - 0.75, s - 0.05) * (1 - ramp(t, s, s + 0.12)))); return price(v, -240, [[-390, 92 * up], [-190, -92 * up]]); },
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; hall(ctx, v, 214); saloon(ctx, 20, 182, 0.7, '#d9b04c'); box(ctx, -wide(v), 214, wide(v) * 2, 900, 0, '#8d74a4'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const bang = during(t, BANGS, 0.12); const tries = Math.max(0, ...BANGS.map((s) => (t > s - 0.75 && t < s ? 1 : 0)));
      // He comes up off his stool to say it, and the hammer drives him down like a nail.
      const up = Math.max(0, ...BANGS.map((s) => ramp(t, s - 0.75, s - 0.2) * (1 - ramp(t, s, s + 0.14)))); const drop = 20 * (1 - up);
      box(ctx, -330, 180, 82, 13, 4, '#8f7aa8'); for (const x of [-322, -264]) box(ctx, x, 192, 9, 76, 2, '#241a30');
      person(ctx, { hold: () => { hammer(ctx, 250, lerp(-190, 2, bang), lerp(-0.9, -1.52, bang), 0.8); }, ...LOOKS.sister, x: 340, y: 184, h: 392, face: -1, near: [lerp(13, 10, bang), lerp(-87, -45, bang)], far: [14, -58], nod: 0.02, smile: bang ? 0.2 : 0, t });
      stand(ctx, 340, 226, -1); 
      if (bang > 0.3) { ctx.strokeStyle = clear(CREAM, bang); ctx.lineWidth = 5; for (let i = 0; i < 5; i++) { const g = -0.35 - i * 0.6; ctx.beginPath(); ctx.moveTo(278 + Math.cos(g) * 66, 24 + Math.sin(g) * 54); ctx.lineTo(278 + Math.cos(g) * 96, 24 + Math.sin(g) * 80); ctx.stroke(); } }
      row(ctx, t, [{ x: -80, i: 6, does: [['yawn', 0.3, 1.9], ['count', 3, 5.2]] }, { x: 60, i: 3, does: [['whisper', 6.4, 8.6]] }, { x: 180, i: 8, does: [['fan', 0.4, 2.1], ['listen', 6.6, 8.6]] }], 246, 1, 336);
      person(ctx, { ...LOOKS.late, x: -290, y: 268, h: 406, face: 1, rise: 1 - drop / 32, lean: lerp(0.2, -0.04, up), near: [lerp(18, 26, up), lerp(-24, -100, up)], far: [lerp(14, 20, up), lerp(-22, -52, up)], nod: lerp(0.24, -0.14, up), sing: tries ? 0.25 + 0.5 * Math.abs(Math.sin(t * 11)) : 0, smile: tries ? 1 : -0.6, t });
    },
  },
  {
    id: 'board', age: 58, dur: 7.8, caption: '声の出るところを手術で取る。\n白い板に、まず「いくら」と書いた。',
    sky: '#c3dcd8', ground: '#86aba6', groundY: 214, ink: '#5f8f8a', width: 7,
    line: (_, v) => price(v, -262, []),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; wall(ctx, v, 214, '#d5e9e4'); box(ctx, -wide(v), 90, wide(v) * 2, 124, 0, '#a5c9c2'); pane(ctx, 200, -210, 210, 230, '#f7dca6', '#7da9a3', () => { for (let i = 0; i < 6; i++) box(ctx, 206 + i * 36, -90 + rand(i) * 50, 30, 160, 0, '#d79f78'); }); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, -440, -20, 18, 250, 6, '#6f9a96'); box(ctx, -430, 176, 560, 60, 14, '#f5f8f4'); box(ctx, -408, 40, 110, 140, 22, '#ffffff');
      const wr = ramp(t, 1.8, 2.2);
      person(ctx, { ...LOOKS.old, robe: '#bfe0da', trim: '#ffffff', x: -230, y: 192, h: 404, sit: true, face: 1, near: [lerp(18, 27, wr), lerp(-18, -30, wr) + (t < 4 ? Math.sin(t * 13) * 1.2 * wr : 0)], far: [27, -13], nod: lerp(0.22, 0, ramp(t, 4.2, 4.6)), smile: lerp(-0.4, 0.4, ramp(t, 4.4, 4.9)), t });
      box(ctx, -248, 14, 50, 18, 8, '#ffffff'); poly(ctx, [[-430, 190], [-260, 172], [130, 184], [150, 262], [-430, 262]], '#e8f0ec');
      ctx.save(); ctx.translate(-88, 92); ctx.rotate(-0.07); box(ctx, -92, -62, 184, 124, 6, '#5f6f77'); box(ctx, -84, -54, 168, 108, 3, '#ffffff'); ctx.save(); ctx.beginPath(); ctx.rect(-84, -54, 168 * clamp01((t - 2) / 1.9), 108); ctx.clip(); hand(ctx, 'Quanto?', 0, 13, 41, INK); ctx.restore(); ctx.restore();
      person(ctx, { ...LOOKS.nurse, x: 270, y: 264, h: 388, face: -1, near: [14, -48], far: [16, -46], nod: lerp(0.02, 0.18, ramp(t, 4.4, 5)), smile: lerp(0.1, 0.9, ramp(t, 5.4, 6)), t });
    },
  },
  {
    id: 'breath', age: 59, dur: 9.8, caption: '母は「機械じゃないほうとかわって」\nと言う。息を吐いた。母は切らなかった。',
    sky: '#2b2346', ground: '#2a2038', groundY: 214, ink: '#ffd9a0', width: 7,
    // No steps: only what goes in and out.
    line: (t, v) => { const k = ramp(t, 4.4, 5.2); return Array.from({ length: 121 }, (_, i) => { const x = lerp(-wide(v), wide(v), i / 120); return [x, -110 + Math.sin(x / 105 - t * 1.7) * 17 * k * Math.exp(-(((x + 40) / 420) ** 2))] as Pt; }); },
    under: (ctx, _, a, v) => twoRooms(ctx, a, v, 214, '#332a50', '#c98f74'),
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const take = ramp(t, 3.6, 4.2);
      person(ctx, { ...LOOKS.old, x: -300, y: 180, h: 398, sit: true, chair: 21, face: 1, call: take > 0.5, near: take > 0.5 ? [7, -48] : [lerp(24, 16, take), lerp(-15, -34, take)], far: [22, -11], nod: lerp(0.14, 0.2, take), sing: take > 0.6 ? 0.1 + 0.12 * Math.max(0, Math.sin(t * 1.7)) : 0, tone: NIGHT, dim: 0.16, t });
      box(ctx, -320, 0, 48, 16, 7, '#e9e2d6'); box(ctx, -196, 118, 150, 14, 4, WOOD); for (const x of [-184, -68]) box(ctx, x, 130, 12, 134, 1, DARKWOOD);
      if (take < 0.5) glassPhone(ctx, -118, 62, 0.94, 0.06, calls(t, 1.6, 2.8, 6), t);
      person(ctx, { ...LOOKS.oldMother, x: 230, y: 180, h: 352, sit: true, face: -1, call: true, near: [7, -48], far: [18, -8], nod: 0.04, sing: calls(t, 2.9, 3.6, 6), smile: lerp(0, 0.8, ramp(t, 5.6, 6.6)), tone: '#5a2f3a', dim: 0.1, t }); box(ctx, 160, 180, 150, 90, 14, TEAL); box(ctx, 286, 40, 32, 230, 14, '#17676d');
    },
  },
  {
    id: 'outside', age: 60, dur: 8.4, caption: '', silent: 'むかし売った海に線を引く。孫は線の外から水に入る',
    sky: '#b8dfe0', ground: SAND, groundY: SHORE + 30, ink: '#8a5a35', width: 9,
    glow: { x: 200, y: -330, r: 660, colour: '#fffbe0', a: 0.8 },
    line: (t, v) => plot(v, ramp(t, 1.9, 2.9), ramp(t, 4.1, 5.1)),
    under: (ctx, t, a, v) => beach(ctx, t, a, v, { ...DAY, sea: '#3b9aa6' }),
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; if (v.hw > 600) palm(ctx, -720, 260, 560, t, '#2f7a54'); ctx.globalAlpha = a;
      person(ctx, { ...LOOKS.bia, look: { ...LOOKS.bia.look, lines: 0.2 }, x: -350, y: 262, h: 384, face: 1, near: [11, -46], far: [10, -46], nod: 0.02, smile: 0.7, t });
      const go = trip(t, [2.7, 4.1], [-205, 262], 396, 13.5); const drag = during(t, [1.9, 4.1], 0.8);
      const splash = trip(t, [4.4, 6.6], [330, 400], 190, 11); const wet = ramp(t, 6, 6.8);
      ctx.save(); ctx.beginPath(); ctx.rect(-wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + lerp(400, 60, wet > 0 ? 1 : 0)); ctx.clip(); person(ctx, { ...LOOKS.granddaughter, x: splash.x, walk: splash.walk, going: splash.going, y: lerp(222, 76, ramp(t, 4.4, 6.6)), h: lerp(186, 150, ramp(t, 4.4, 6.6)), face: 1, near: [17, -62], far: [-6, -62], nod: -0.1, smile: 1, sing: calls(t, 6, 8.2, 5) * 0.7, t }); ctx.restore();
      if (wet > 0) for (let i = 0; i < 9; i++) { const q = (t * 1.3 + rand(i)) % 1; disc(ctx, splash.x + (rand(i + 4) - 0.5) * 110 * (0.4 + q), 58 - Math.sin(q * Math.PI) * 42, 5 * (1 - q) + 1, '#f2ffff'); }
      // The line drawn, he lets himself down on his side of it and watches.
      const rest = ramp(t, 5.3, 6.3);
      person(ctx, { ...LOOKS.old, head: 'hat', cloth: MAUVE, x: go.x + drag * 10, walk: go.walk, going: go.going, y: 262, h: 396, face: 1, rise: 1 - 0.96 * rest, near: [lerp(12, 24, rest), lerp(-44, -30, rest)], far: [lerp(8, 18, rest), lerp(-44, -26, rest)], lean: -0.04 * drag - 0.1 * rest, nod: lerp(0.16, -0.02, ramp(t, 5.4, 5.8)), smile: 0.7, t });
    },
  },
  {
    id: 'ward', age: 61, dur: 9.2, caption: 'むかしの競りの録画を、病室で見る。\n売れのこっていた車が、一台売れた。',
    sky: '#9fb9c4', ground: '#6f8f98', groundY: 214, ink: MANGO, width: 8,
    line: (t, v) => price(v, -262, HANDS.map((s, i) => [-40 + i * 128, 34 * jump(t, s)] as const)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 214, '#b4cbd0'); box(ctx, -wide(v), 80, wide(v) * 2, 134, 0, '#8fb0b6');
      box(ctx, -440, -236, 300, 196, 12, '#17131f'); ctx.save(); ctx.beginPath(); ctx.rect(-428, -224, 276, 172); ctx.clip(); box(ctx, -428, -224, 276, 172, 0, '#6a4b7d'); ctx.translate(-300, -20); ctx.scale(0.62, 0.62); van(ctx, 130, 10, 0.56);
      person(ctx, { ...LOOKS.young, x: -110, y: 60, h: 330, face: 1, near: [28, -74 + Math.sin(t * 7) * 4], far: [14, -58], sing: calls(t, 0, 9, 10), t }); ctx.restore(); ctx.globalAlpha = a * 0.18; for (let i = 0; i < 14; i++) box(ctx, -428, -224 + i * 12.4, 276, 4, 0, '#ffffff'); ctx.globalAlpha = a;
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      for (const [i, x] of [40, 200, 360].entries()) {
        const up = during(t, [HANDS[i]!, ...(i === 1 ? [HANDS[3]] : [])], 0.9); const who = extra([6, 4, 7][i]!);
        box(ctx, x - 62, 172, 156, 50, 10, '#f5f8f4'); const bed: Figure = { ...who, robe: '#dcebe6', trim: '#ffffff', x, y: 184, h: 330, sit: true, face: -1, near: [lerp(16, 12, up), lerp(-10, -72, up)], far: [18, -8], nod: -0.05, smile: lerp(-0.4, 0.8, up), sing: up > 0.5 ? 0.3 : 0, t };
        bystander(ctx, t, bed, IN_THE_WARD[i]); box(ctx, x - 66, 178, 150, 46, 10, '#7fa7b4');
      }
      const p = ramp(t, 2.3, 2.6);
      box(ctx, -330, 184, 230, 60, 12, '#f5f8f4'); person(ctx, { ...LOOKS.old, robe: '#dcebe6', trim: '#ffffff', x: -210, y: 200, h: 392, sit: true, face: 1, near: [lerp(18, 34, p), lerp(-10, -40, p)], far: [19, -8], nod: -0.04, smile: 1, t }); box(ctx, -232, 24, 46, 16, 7, '#ffffff'); box(ctx, -330, 196, 236, 60, 12, '#7fa7b4');
    },
  },
  {
    id: 'wake', age: 61, dur: 11.4, caption: '9月、亡くなる。通夜では、持っていた\nトラックが三台から十一台まであった。', enter: [0, -420],
    sky: '#1b1636', ground: '#171128', groundY: 236, ink: MANGO, width: 7,
    glow: { x: 0, y: 200, r: 560, colour: '#f2a35a', a: 0.4 },
    line: (t, v) => price(v, -66, MORE.map((s, i) => [FLEET[i + 3]! - 41, 33 * jump(t, s)] as const)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; for (let i = 0; i < 70; i++) { ctx.globalAlpha = a * (0.3 + 0.5 * Math.abs(Math.sin(t * 0.7 + i))); disc(ctx, lerp(-v.hw - 60, v.hw + 60, rand(i)), -v.hh + rand(i + 60) * (v.hh + 150), 1.4 + rand(i + 9) * 1.8, '#e9def5'); }
      ctx.globalAlpha = a;
      FLEET.forEach((x, i) => { const s = i < 3 ? 1.4 + i * 0.3 : MORE[i - 3]!; const k = ramp(t, s, s + 0.4); if (k <= 0) return; ctx.globalAlpha = a * k; truck(ctx, x, -75 - Math.max(0, i - 2) * 33 - (1 - k) * 60, 0.32, '#f6f0e4'); }); ctx.globalAlpha = a;
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const folk: readonly [number, Partial<Figure> & Pick<Figure, 'robe' | 'trim' | 'head'>, number][] = [[-420, extra(6), 360], [-300, LOOKS.cousin, 384], [-180, extra(9), 350], [-60, extra(4), 376], [70, extra(8), 362], [190, LOOKS.sister, 372], [310, extra(12), 380], [430, { ...LOOKS.toribio, head: 'grey', hair: '#8d8480' }, 356]];
      folk.forEach(([x, who, h], i) => { const mine = MORE.filter((_, j) => [3, 0, 6, 2, 4, 1, 7, 5][j] === i); const says = during(t, mine, 0.45); const up = says * 0.9; bystander(ctx, t, { ...who, x, y: 268, h: h * 0.78, face: x < 0 ? 1 : -1, near: [lerp(13, 15, up), lerp(-54, -86, up)], far: [9, -44], nod: says ? -0.14 : 0.06, sing: says > 0.4 ? 0.3 + 0.4 * Math.abs(Math.sin(t * 9)) : 0, smile: ramp(t, 5, 7), tone: '#1a1030', dim: 0.24, t }, AT_THE_WAKE[i]); });
    },
  },
  {
    id: 'end', dur: 8, caption: '',
    sky: '#2d5f74', ground: '#b5623f', groundY: 214, ink: MANGO, width: 9,
    glow: { x: -40, y: -120, r: 620, colour: '#ffd79a', a: 0.35 },
    line: (t, v) => price(v, -120, [2.4, 3.2, 4, 4.8].map((s, i) => [-60 + i * 130, 56 * jump(t, s)] as const)),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; street(ctx, v, 214); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; box(ctx, -62, 196, 124, 70, 4, WOOD); box(ctx, -62, 218, 124, 6, 0, DARKWOOD);
      person(ctx, { ...LOOKS.father, x: -240, y: 266, h: 396, face: 1, near: [12, -50], far: [10, -48], nod: 0.04, smile: 1, t });
      const up = during(t, [2.4, 3.2, 4, 4.8], 0.3);
      person(ctx, { ...LOOKS.boy, x: 0, y: 200, h: 274, face: 1, near: [15, lerp(-74, -94, up)], far: [17, -60], nod: -0.12, sing: calls(t, 2, 6.4, 8), smile: 1, t });
    },
  },
];

/** The tune climbs with the price: a major scale that leans forward, as a man does who will not let you go home. */
const A2 = 110;
const hz = (semis: number) => A2 * 2 ** (semis / 12);
const SCALE = [12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36] as const;
/** Two beats to a bar; the small drum says long, long, short-short. */
const BAR = 1.2;
const DRUM = [0, 0.375, 0.75, 1.05] as const;

function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const at = (id: string) => starts[shots.findIndex((s) => s.id === id)]!;
  const long = (id: string) => shots.find((s) => s.id === id)!.dur;
  const inside = (t: number, ...ids: string[]) => ids.some((id) => t >= at(id) && t < at(id) + long(id));
  const notes: Note[] = [];
  const steps = (id: string, times: readonly number[], first = 0, way = 1, gain = 0.14) => times.forEach((s, i) => {
    const n = SCALE[Math.max(0, Math.min(SCALE.length - 1, first + i * way))]!;
    notes.push({ at: at(id) + s, kind: 'pluck', hz: hz(12 + n), len: 1.3, gain }, { at: at(id) + s + 0.09, kind: 'pluck', hz: hz(n), len: 0.7, gain: gain * 0.4 });
  });
  const bang = (id: string, times: readonly number[], gain = 0.12) => times.forEach((s) => notes.push({ at: at(id) + s, kind: 'knock', hz: 210, len: 0.12, gain }));
  steps('title', [2.1, 2.8, 3.5]); steps('born', ROLLS); steps('shoes', [3.2, 6.5], 1); steps('essay', [1.8, 2.85, 3.9]); notes.push({ at: at('essay') + 6.9, kind: 'bell', hz: hz(36), len: 2.4, gain: 0.1 });
  steps('crowns', [2.5, 3.6, 4.7], 2); steps('grandmother', [3.1], 3); steps('point', [2, 2.6, 3.7], 2); steps('sea', [3.3, 4.6], 3); steps('claudia', [1.9, 2.7], 2); bang('claudia', [5.92]);
  steps('weight', WEIGHTS.map(([s]) => s), 3); notes.push({ at: at('weight') + TOLD, kind: 'pluck', hz: hz(12), len: 1.6, gain: 0.16 });
  steps('three', [2, 2.3, 2.6]); steps('sold', SOLD.map((s) => s - 0.2), 2); bang('sold', SOLD); steps('kept', [2.4, 2.7], 3, 1, 0.08);
  steps('seven', GOALS, 8, -1, 0.12); steps('hoarse', [2, 2.8, 3.6, 4.4, 5.2], 2, 1, 0.09); bang('hoarse', [2, 2.8, 3.6, 4.4, 5.2, 6, 6.8], 0.06);
  steps('machine', [2, 2.35, 2.7], 2, 1, 0.1); steps('cold', [3.6, 4.5, 5.4], 1); bang('sister', BANGS, 0.14); BANGS.forEach((s) => notes.push({ at: at('sister') + s - 0.6, kind: 'pluck', hz: hz(31), len: 0.35, gain: 0.08 }));
  // The night of the breath has one low note, twice.
  for (const s of [4.8, 7.4]) notes.push({ at: at('breath') + s, kind: 'hum', hz: 110, len: 2.2, gain: 0.05 });
  steps('outside', [2.9, 5.1], 3, 1, 0.1); steps('ward', HANDS, 1); bang('ward', [7.3], 0.08); steps('wake', MORE, 0, 1, 0.13); steps('end', [2.4, 3.2, 4, 4.8], 0); notes.push({ at: at('end') + 6.6, kind: 'pluck', hz: hz(24), len: 2.2, gain: 0.13 });

  const still = ['board', 'breath']; const thin = ['kept', 'hoarse', 'machine', 'ward', 'wake', 'outside'];
  const chords = [[0, 7, 16], [-3, 7, 12], [2, 9, 17], [-5, 5, 11]] as const;
  for (let i = 0; 0.6 + i * BAR < at('end') + 6; i++) {
    const t = 0.6 + i * BAR; if (inside(t, ...still)) continue;
    const low = inside(t, ...thin); const c = chords[(i >> 1) % 4]!;
    notes.push({ at: t, kind: 'pluck', hz: hz(c[0]), len: 0.9, gain: 0.08 }, { at: t + BAR * 0.375, kind: 'pluck', hz: hz(c[1]), len: 0.6, gain: 0.045 }, { at: t + BAR * 0.75, kind: 'pluck', hz: hz(c[2]), len: 0.6, gain: 0.04 });
    if (!low) for (const [j, d] of DRUM.entries()) notes.push({ at: t + d, kind: 'knock', hz: j % 2 ? 620 : 480, len: 0.04, gain: j ? 0.016 : 0.026 });
  }
  return notes.toSorted((x, y) => x.at - y.at);
}

export const gilson: Film = {
  slug: 'gilson-amaral', title: 'ジルソンの61年', pitch: 'よくしゃべる競り人の一生。だれかが値を上げるたびに、線が1段あがります。', born: 1977, card: CREAM,
  shots: withFaces(withNear(withMoves(shots, GILSON_MOVES), GILSON_NEAR), GILSON_FACES), notes: score(),
  air: { sea: { sea: 0.9 }, kept: { sea: 0.9 }, outside: { sea: 0.9 }, grandmother: { river: 0.5 }, hoarse: { hum: 0.3 }, machine: { hum: 0.3 }, breath: { insects: 0.3 }, wake: { insects: 0.5 } },
};
