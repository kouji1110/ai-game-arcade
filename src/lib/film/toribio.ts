import { clamp01, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { person } from './figures';
import { trip } from './gait';
import { box, disc, poly, type Ctx } from './kit';
import { withFaces } from './closeup';
import { TORIBIO_ENTER, TORIBIO_MOVES, withMoves } from './moves';
import { TORIBIO_FACES } from './toribio-faces';
import {
  BLUE, DAY, DUSK, EARTH, GREEN, INK, LOOKS, NIGHT, PALE, SNOW, STONE, at, barge, bobbin, bus, chair, door, extra, gauge, ground, lake, loosen, machine, market, orb, peaks, plot, rod, sheet, shoe, sky, slack, stars, tight, water, wide, yard,
} from './toribio-props';

/**
 * トリビオ・コンドリ (1980–2058), who waits when he is told to. The line is a thread from his hand to whoever said it: tight as long as he
 * waits, slack when they come. Nobody says so on the page beyond "watch the thread". By the lake, at the end, it is the water itself.
 */
const talk = (t: number, from: number, to: number, pace = 8) => (t > from && t < to ? 0.2 + 0.5 * Math.abs(Math.sin((t - from) * pace)) : 0);
const reach = (t: number, from: number, to: number, a: Pt, b: Pt): Pt => { const k = ramp(t, from, to); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
/** 0–1–0 between two moments. */
const during = (t: number, a: number, b: number, edge = 0.4) => ramp(t, a, a + edge) * (1 - ramp(t, b, b + edge));
/** Days that fly by from `from` on: which one, how far it is, and whether it is night. */
const days = (t: number, from: number, each: number) => { const n = Math.max(0, (t - from) / each); const k = n % 1; return { n: Math.floor(n), k: (k * 2) % 1, night: t > from && k >= 0.5 }; };
const LAND = { sky: DAY, ground: EARTH, groundY: 200, ink: INK, width: 7 } as const;
const ROOM = { sky: '#8aa97c', ground: '#35573a', groundY: 214, ink: SNOW, width: 7 } as const;
const LEG = 13.5;

/** The child sits here in `market`; his grandchild in `behind`. */
const SPOT = { x: -210, y: 226, h: 205 } as const;
const LAP: Pt = [15, -13];
const AWAY = 1500;

/** The gate post, the sheet and the people who pull at it, on the stage of the school. */
const FLOOR = 152;
const cloth = (x0: number, x1: number, lump: number, t: number, wave: number, y0 = 40, y1 = 40): Pt[] => Array.from({ length: 60 }, (_, i) => { const x = lerp(x0, x1, i / 59); const d = (x - lump) / 62; const hump = 96 * Math.exp(-d * d); const y = lerp(y0, y1, i / 59) + 52 * Math.sin((i / 59) * Math.PI); return [x, Math.min(y, FLOOR - 24 - hump) - Math.max(0, wave) * 13 * Math.sin(x / 30 - t * 7)] as Pt; });

/** The beach of `sea` and of `under`: how far the water has come, 0–1. */
const tide = (t: number) => 0.5 - 0.5 * Math.cos(t * 1.9);
const edgeOf = (t: number, high = 0) => 130 - high - tide(t) * 92;
function beach(ctx: Ctx, v: View, t: number, high = 0) {
  sky(ctx, v, DAY); box(ctx, -wide(v), 40, wide(v) * 2, 1300, 0, BLUE); for (let i = 0; i < 30; i++) { const x = (rand(i) * 2 - 1) * wide(v) + Math.sin(t + i) * 12; const y = 56 + (i % 6) * 26; poly(ctx, [[x - 40, y], [x, y - 7], [x + 40, y], [x, y - 1]], SNOW); }
  // Rollers from the horizon, one behind the other.
  for (const q of [0, 0.5]) { const k = (t * 0.302 + q) % 1; const y = 60 + k * 90; ctx.strokeStyle = SNOW; ctx.lineWidth = 4 + k * 9; ctx.beginPath(); for (let x = edgeOf(t, high) + 60 - k * 60; x < wide(v); x += 16) { const w = y + Math.sin(x / 40 + q * 9) * 5; if (x === edgeOf(t, high) + 60 - k * 60) ctx.moveTo(x, w); else ctx.lineTo(x, w); } ctx.stroke(); }
  const e = edgeOf(t, high); ctx.fillStyle = '#8fb47c'; ctx.beginPath(); ctx.moveTo(-wide(v), 34); ctx.lineTo(e - 160, 40); ctx.quadraticCurveTo(e - 40, 90, e, 190); ctx.quadraticCurveTo(e + 40, 280, e + 30, 1300); ctx.lineTo(-wide(v), 1300); ctx.fill();
  ctx.strokeStyle = SNOW; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(e - 160, 41); ctx.quadraticCurveTo(e - 40, 90, e, 190); ctx.quadraticCurveTo(e + 40, 280, e + 30, 420); ctx.stroke();
}
/** He goes back one step when the water comes, and forward one when it leaves. */
const shy = (t: number) => { const k = clamp01(0.5 + (tide(t) - 0.5) * 1.8); return { x: lerp(0, -58, k), going: clamp01(1 - Math.abs(k - 0.5) * 2) * 0.9, walk: k * Math.PI }; };

/** The corridor with the door that stands ajar; `corridor` and `again` are the same place. */
const HALL = { x: 170, w: 170, h: 380, floor: 206 } as const;
function hall(ctx: Ctx, v: View, open: number, inside: () => void, paper: boolean) {
  sky(ctx, v, PALE); box(ctx, -wide(v), 40, wide(v) * 2, 170, 0, '#4d7a48'); box(ctx, -wide(v), 34, wide(v) * 2, 8, 0, SNOW); box(ctx, -wide(v), HALL.floor, wide(v) * 2, 1200, 0, '#3d6645'); for (let i = -9; i < 10; i++) poly(ctx, [[i * 170, HALL.floor], [i * 170 + 8, HALL.floor], [i * 250 + 12, 460], [i * 250, 460]], '#4d7a48');
  door(ctx, HALL.x, HALL.floor, HALL.w, HALL.h, open, () => { box(ctx, HALL.x, -300, HALL.w, 600, 0, '#ffedbd'); inside(); }, '#35573a');
  if (paper) { box(ctx, HALL.x - 92, -120, 62, 78, 2, INK); box(ctx, HALL.x - 88, -116, 54, 70, 1, SNOW); for (let i = 0; i < 4; i++) box(ctx, HALL.x - 80, -104 + i * 14, i === 3 ? 22 : 38, 5, 0, INK); }
}
const clockFace = (ctx: Ctx, x: number, y: number, r: number, hours: number) => { disc(ctx, x, y, r + 7, INK); disc(ctx, x, y, r, SNOW); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; disc(ctx, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, 3, INK); } for (const [len, w, turn] of [[0.5, 9, hours / 12], [0.74, 6, hours]] as const) { const a = turn * Math.PI * 2 - Math.PI / 2; rod(ctx, [x, y], [x + Math.cos(a) * r * len, y + Math.sin(a) * r * len], w, INK); } };
const bench = (ctx: Ctx, x: number, y: number, w: number) => { box(ctx, x - w / 2, y - 84, w, 12, 2, INK); for (const q of [-w / 2 + 12, w / 2 - 22]) box(ctx, x + q, y - 84, 10, 84, 0, INK); };
const bundle = (ctx: Ctx, x: number, y: number, s: number) => { ctx.fillStyle = BLUE; ctx.beginPath(); ctx.ellipse(x, y, 44 * s, 34 * s, 0, 0, 7); ctx.fill(); poly(ctx, [[x - 12 * s, y - 28 * s], [x - 34 * s, y - 60 * s], [x, y - 40 * s], [x + 30 * s, y - 62 * s], [x + 12 * s, y - 28 * s]], BLUE); rod(ctx, [x - 14 * s, y - 32 * s], [x + 14 * s, y - 32 * s], 6 * s, SNOW); rod(ctx, [x - 30 * s, y - 4 * s], [x + 6 * s, y + 10 * s], 5 * s, SNOW); };
const bubble = (ctx: Ctx, x: number, y: number, k: number) => { for (let i = 0; i < 3; i++) if (k > i / 3) disc(ctx, x + i * 20, y, 7, INK); };

const shots: Shot[] = [
  {
    id: 'title', dur: 6.5, caption: '', ...LAND, line: (t) => { const x = lerp(40, 190, clamp01(t / 6.5)); return loosen(at(-330, 176, 176, 1, [17, -50]), [x - 170, 92 + Math.sin(t) * 3], 1 - ramp(t, 1.5, 3.4), 62, t, 300); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); peaks(ctx, v, 40, 1.1); lake(ctx, v, 44, t, 4, { edge: true }); const x = lerp(40, 190, clamp01(t / 6.5)); const y = 112 + Math.sin(t) * 3; barge(ctx, x, y, 0.82, () => bus(ctx, x + 6, y - 28, 0.86)); },
    over: (ctx, t, a, v) => { ctx.globalAlpha = a; poly(ctx, [[-wide(v), 1300], [-wide(v), 160], [-250, 172], [-190, 230], [-170, 1300]], EARTH); person(ctx, { ...LOOKS.boy, side: true, x: -330, y: 180, h: 176, face: 1, near: [17, -50], far: [14, -46], smile: 0.4, t }); },
  },
  {
    id: 'market', age: 3, dur: 11, caption: '「ここで待ってて」\n母は、夕方まで忘れていた。', ...LAND, ink: SNOW,
    line: (t) => { const hand = at(SPOT.x, SPOT.y, SPOT.h, 1, LAP); const m = t < 8 ? trip(t, [2.2, 4.4], [-60, 860], 356).x : trip(t, [8.2, 9.7], [860, -70], 356).x; return loosen(hand, [Math.min(m + (t < 8 ? -20 : -40), AWAY), 96], t < 2.8 ? 1 - ramp(t, 2.3, 2.8) : ramp(t, 8.3, 9.6), 120, t, 224); },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const late = ramp(t, 5, 7.8); const wall = late > 0.75 ? '#3a5a36' : late > 0.35 ? DUSK : '#dfe6c6'; sky(ctx, v, late > 0.75 ? NIGHT : late > 0.35 ? PALE : DAY); if (late > 0.75) stars(ctx, v, -200); market(ctx, v, wall, late > 0.6 ? 1 : 0); ground(ctx, v, 150, late > 0.75 ? '#3d6645' : EARTH);
      // They pass behind him; each leaves a coin.
      for (let i = 0; i < 9; i++) { const from = 4 + i * 0.4; const way = i % 2 ? 1 : -1; const p = trip(t, [from, from + 1.7], [-900 * way, 900 * way], 300, LEG); if (t < from || t > from + 1.7) continue; person(ctx, { ...extra(i + 2), side: true, x: p.x, walk: p.walk, going: p.going, y: 168, h: 292 + (i % 3) * 16, face: way as 1 | -1, t }); }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const leaving = trip(t, [2.2, 4.4], [-60, 860], 356); const back = trip(t, [8.2, 9.7], [860, -70], 356); const m = t < 8 ? leaving : back;
      person(ctx, { ...LOOKS.child, side: true, x: SPOT.x, y: SPOT.y - 6, h: SPOT.h, sit: true, face: 1, near: LAP, far: [13, -12], nod: 0, smile: t > 9.4 ? 0.8 : 0.1, t });
      const coins = Math.min(11, Math.floor(ramp(t, 4.6, 7.8) * 11.5)); for (let i = 0; i < coins; i++) disc(ctx, SPOT.x + 44 + (i % 4) * 15 - Math.floor(i / 4) * 4, SPOT.y - 6 - Math.floor(i / 4) * 9, 8, i % 2 ? SNOW : '#ffe9b0');
      person(ctx, { ...LOOKS.mother, x: m.x, walk: m.walk, going: m.going, y: 236, h: 356, face: t < 2.2 || t > 8 ? -1 : 1, near: t < 2.2 ? [16, -36] : t > 9.3 ? [27, -34] : [12, -44], lean: t < 2.2 ? 0.2 : t > 8.2 ? 0.14 + 0.16 * ramp(t, 9.4, 9.8) : 0.05, sing: t < 2.2 ? talk(t, 0.9, 2) : talk(t, 9.7, 10.6), t });
    },
  },
  {
    id: 'play', age: 7, dur: 10.5, caption: '国は昔、海をなくした。\n学校の芝居で、海の役をもらう。', ...LAND, ink: SNOW, width: 8,
    line: (t) => { const rip = t > 7.1; const pull = ramp(t, 4, 4.6); const calm = 1 - pull; if (!rip) return cloth(-250, 262 + Math.sin(t * 9) * 4 * pull, lerp(-40, 10, during(t, 4.6, 5.6)), t, calm, lerp(50, 44, pull), lerp(50, 44, pull)); const g = ramp(t, 7.1, 7.5); return cloth(-250, -20 - g * 30, -90, t, 0.2, 44, 110); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; yard(ctx, v); for (let i = 0; i < 9; i++) { const x = -760 + i * 190; if (Math.abs(x) > v.hw + 80) continue; const up = t > 5 && t < 7 ? Math.max(0, Math.sin(t * 9 + i)) * 12 : 0; ctx.save(); ctx.beginPath(); ctx.rect(-2000, -900, 4000, 900 - 112); ctx.clip(); person(ctx, { ...extra(i * 3 + 1), x, y: 96 - up, h: 300, face: x > 0 ? -1 : 1, near: up > 3 ? [10, -104] : [8, -40], sing: t > 5 && t < 7 ? 0.6 : 0, t }); ctx.restore(); } },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const rip = t > 7.1; const pull = ramp(t, 4, 4.6); const tug = pull * (1 - ramp(t, 7.05, 7.15)); const fall = ramp(t, 7.1, 7.5); const j = Math.sin(t * 9) * 5 * tug;
      const help = trip(t, [5, 6.2], [-900, -330], 360, LEG);
      if (rip) { person(ctx, { ...LOOKS.boy, x: -92, y: 164, h: 214, face: 1, near: [-10, -48], far: [12, -50], smile: -0.2, t }); for (let i = 0; i < 9; i++) rod(ctx, [-104 + i * 5, -30 + Math.abs(i - 4) * 3], [-124 + i * 11, -62 + Math.abs(i - 4) * 9], 6, '#17100f'); }
      const top = shots[2]!.line(t, v); if (rip) { ctx.save(); ctx.beginPath(); ctx.rect(-400, 58, 420, 200); ctx.clip(); sheet(ctx, top, FLOOR + 10); ctx.restore(); const x = lerp(262, 330, fall); poly(ctx, [[x - 210, 120], [x - 60, 104 + fall * 20], [x + 30, 70 + fall * 60], [x + 50, FLOOR + 14], [x - 230, FLOOR + 14], [x - 190, 140]], BLUE); rod(ctx, [x - 150, 134], [x - 40, 126], 5, SNOW); } else sheet(ctx, top, FLOOR + 10);
      // Two enemies with paper hats, and those who will not let the sea go.
      [0, 1].forEach((i) => { const x = 292 + i * 92 + j + fall * 70; ctx.save(); if (fall > 0) { ctx.translate(x, 170); ctx.rotate(fall * 0.9); ctx.translate(-x, -170); } person(ctx, { ...extra(40 + i * 2), head: 'flat', cloth: INK, cut: 'trousers', robe: '#22232c', grown: 0.35, x, y: 170, h: 236, face: -1, near: [21, -46], far: [19, -42], lean: -0.34 * tug, sing: during(t, 4.4, 7.1) * 0.5, smile: -0.8, t }); ctx.restore(); });
      if (t > 4.9) { const h = help; person(ctx, { ...LOOKS.father, x: h.x - j, walk: h.walk, going: h.going, y: 196, h: 372, face: 1, near: t > 6 ? [20, -40] : [9, -42], far: t > 6 ? [18, -38] : undefined, lean: -0.28 * ramp(t, 6, 6.3) * (1 - fall), t }); person(ctx, { ...LOOKS.grandma, x: h.x - 118 - j, walk: h.walk, going: h.going, y: 210, h: 322, face: 1, near: [22, -48], lean: -0.2 * ramp(t, 6, 6.3) * (1 - fall), sing: during(t, 5.8, 7) * 0.6, t }); }
      if (t <= 4.9) rod(ctx, [-256, 40], [-256, 160], 10, INK);
    },
  },
  {
    id: 'leave', age: 14, dur: 9, caption: '「すぐ帰る」と、母。\n荷物は、青い布で包んだ。', ...LAND, ink: SNOW,
    line: (t) => { const x = lerp(60, 900, ramp(t, 1.6, 8.6)); return loosen(at(-300, 216, 338, 1, [16, -52]), [Math.min(x - 40, AWAY), 12], 1 - ramp(t, 1.5, 2.6), 90, t, 300); },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; sky(ctx, v, DAY); peaks(ctx, v, 40, 1.1); lake(ctx, v, 46, t, 4, { edge: true }); const x = lerp(60, 900, ramp(t, 1.6, 8.6)); const y = 150 + Math.sin(t * 1.3) * 3;
      barge(ctx, x, y, 1.18, () => { bus(ctx, x, y - 40, 1.3, 1, GREEN); const [wx, wy] = [x - 60, y - 40 - 98 * 1.3]; box(ctx, wx - 70, wy - 34, 120, 62, 5, '#ffe9b0'); ctx.save(); ctx.beginPath(); ctx.rect(wx - 70, wy - 90, 120, 118); ctx.clip(); person(ctx, { ...LOOKS.mother, x: wx - 20, y: wy + 118, h: 210, face: -1, near: [8, -52], t }); bundle(ctx, wx + 26, wy + 12, 0.72); ctx.restore(); }); person(ctx, { ...LOOKS.father, x: x + 214, y: y - 38, h: 250, face: 1, near: [16, -60], far: [18, -48], t }); rod(ctx, [x + 250, y - 200], [x + 236, y + 60], 8, INK);
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; poly(ctx, [[-wide(v), 1300], [-wide(v), 176], [-210, 190], [-130, 260], [-110, 1300]], EARTH); person(ctx, { ...LOOKS.nelly, side: true, x: -420, y: 226, h: 250, face: 1, near: t < 4 ? [12, -78 + Math.sin(t * 9) * 5] : [6, -40], smile: -0.5, t }); person(ctx, { ...LOOKS.teen, side: true, x: -300, y: 216, h: 338, face: 1, near: [16, -52], far: [5, -40], smile: -0.2, t });
    },
  },
  {
    id: 'shoes', age: 19, dur: 9, caption: '兵役で。「次の命令があるまで、\n靴をみがいておけ」', ...LAND, ink: SNOW,
    line: (t) => { const m = trip(t, [2.6, 4.4], [230, 940], 392, LEG); return loosen(at(-150, 132, 372, 1, [18, -22]), [Math.min(m.x - 34, AWAY), 60], 1 - ramp(t, 2.4, 3), 80, t, 214); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; const d = days(t, 4.4, 1.05); sky(ctx, v, d.night ? NIGHT : PALE); if (d.night) stars(ctx, v, -40); if (t > 4.4) orb(ctx, d.k, d.night); peaks(ctx, v, -34, 0.9); lake(ctx, v, -30, t, 4, { edge: true }); ground(ctx, v, 128, d.night ? '#3d6645' : '#4d7a48'); rod(ctx, [-392, 170], [-392, -330], 11, INK); poly(ctx, [[-386, -326], [-270, -316 + Math.sin(t * 3) * 6], [-280, -240 + Math.sin(t * 3 + 1) * 6], [-386, -250]], BLUE); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const m = trip(t, [2.6, 4.4], [230, 940], 392, LEG); const rub = Math.sin(t * 12) * 3;
      box(ctx, -194, 132, 86, 90, 3, INK); box(ctx, -188, 138, 74, 80, 2, SNOW); box(ctx, -188, 166, 74, 6, 0, INK); person(ctx, { ...LOOKS.man, side: true, x: -150, y: 132, h: 372, sit: true, chair: 24, face: 1, near: [18 + rub * 0.4, -22], far: [23, -19], nod: t < 2.8 ? -0.12 : 0.24, hold: () => shoe(ctx, -76, 74, 1.5, ramp(t, 4.4, 8), t), t }); shoe(ctx, -28, 222, 1.5, ramp(t, 5, 8.4), t + 1);
      person(ctx, { ...LOOKS.sergeant, side: true, x: m.x, walk: m.walk, going: m.going, y: 224, h: 396, face: t < 2.6 ? -1 : 1, near: t < 2.4 ? [26, -50] : undefined, sing: talk(t, 0.8, 2.3), smile: -0.6, t });
    },
  },
  {
    id: 'sew', age: 21, dur: 7.4, caption: 'ブラジルで、水着を縫う。\n海で着る物だと教わる。', ...ROOM, width: 6,
    line: (t) => { const [x, y] = bobbin(-10, 62, 1.25); return [[-900, -330], [x, -330 + Math.sin(t * 3) * 6], [x, y], [24, -50], [-4, -52 + Math.sin(t * 40) * 4], [-6, 60], ...slack([-6, 60], [-150, 74], 60, 300)]; },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, '#6d9160'); for (const x of [-420, -140, 140, 420]) { box(ctx, x - 60, -260, 120, 170, 2, INK); box(ctx, x - 54, -254, 108, 158, 0, '#35573a'); for (let i = 0; i < 4; i++) box(ctx, x - 54, -240 + i * 40, 108, 9, 0, GREEN); } for (let i = -4; i < 5; i++) { const x = i * 230 + 60; person(ctx, { ...extra(i * 2 + 20), side: true, x: x - 78, y: 40, h: 250, sit: true, face: 1, near: [22, -22], far: [20, -20], nod: 0.24, t }); machine(ctx, x, 6, 0.62, t + i); box(ctx, x - 60, 12, 190, 8, 0, INK); } box(ctx, -wide(v), 110, wide(v) * 2, 1200, 0, '#3d6645'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const up = ramp(t, 4, 4.8); machine(ctx, -10, 70, 1.25, t < 4 ? t : 4); box(ctx, -470, 80, 900, 16, 2, SNOW); box(ctx, -470, 96, 900, 9, 0, INK); for (let i = 0; i < 9; i++) box(ctx, 250 + Math.sin(i * 3) * 6, 68 - i * 13, 120, 12, 5, i % 2 ? BLUE : SNOW);
      chair(ctx, -200, 228, 86, 1); const swim = (x: number, y: number, s: number) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.moveTo(-34, -70); ctx.quadraticCurveTo(-26, -34, 0, -34); ctx.quadraticCurveTo(26, -34, 34, -70); ctx.lineTo(46, -70); ctx.quadraticCurveTo(28, 0, 46, 40); ctx.quadraticCurveTo(14, 44, 0, 74); ctx.quadraticCurveTo(-14, 44, -46, 40); ctx.quadraticCurveTo(-28, 0, -46, -70); ctx.fill(); for (const q of [-8, 8, 24]) box(ctx, -31, q, 62, 5, 0, SNOW); ctx.restore(); };
      person(ctx, { ...LOOKS.man, side: true, x: -190, y: 142, h: 384, sit: true, chair: 23, face: 1, near: reach(t, 4, 4.8, [32, -20], [27, -48]), far: reach(t, 4, 4.8, [28, -18], [25, -46]), nod: lerp(0.2, -0.06, up), lean: 0.08, smile: 0, hold: () => swim(lerp(-78, -54, up), lerp(70, -66, up), 1.15), t }); if (up < 0.2) poly(ctx, [[-110, 78], [-60, 58], [-4, 66], [30, 80]], BLUE);
    },
  },
  {
    id: 'sea', age: 23, dur: 10.6, caption: 'はじめての海を、一口買う。\n「配達、一日に二回」', ...LAND, width: 7,
    line: (t, v) => { const s = shy(t); const hand = at(-90 + s.x, 214, 372, 1, reach(t, 3.6, 4.2, [8, -40], [20, -60])); return loosen(hand, [wide(v), 36], 1 - ramp(t, 4.4, 6), 190, t, 210); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; beach(ctx, v, t); plot(ctx, ramp(t, 4.6, 5.4)); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const s = shy(t); const give = ramp(t, 3, 3.8); box(ctx, -420, 168, 130, 66, 3, INK); box(ctx, -414, 174, 118, 54, 2, GREEN);
      person(ctx, { ...LOOKS.gilson, side: true, x: -356, y: 170, h: 366, face: 1, near: t < 2.8 ? [14, -92 + Math.sin(t * 9) * 5] : t < 4.4 ? [lerp(16, 33, give), -54] : reach(t, 4.4, 4.9, [33, -54], [9, -44]), sing: talk(t, 0.6, 3.4, 11), smile: 0.8, hold: t > 2.8 && t < 4 ? () => box(ctx, -356 + lerp(16, 33, give) * 3.66, 170 - 54 * 3.66 - 18, 52, 32, 1, SNOW) : undefined, t });
      person(ctx, { ...LOOKS.man, side: true, x: -90 + s.x, y: 214, h: 372, face: 1, walk: s.walk, going: s.going, stride: 6, near: reach(t, 3.6, 4.2, [8, -40], [20, -60]), far: t < 2.8 ? [5, -112] : t < 4.2 ? [-20, -58] : t > 8.7 ? [-27, -72] : undefined, nod: 0.02, smile: 0.2, t }); shoe(ctx, -92 + s.x, 218, 1.05, 1, t);
    },
  },
  {
    id: 'stairs', age: 24, dur: 10.4, caption: '四年ぶんの給金は、\n「もう少し待ってくれ」', ...LAND, ink: SNOW,
    line: (t) => loosen(t < 9 ? at(60, 122, 372, -1, [15, -14]) : at(60, 122, 372, 1, [15, -30]), [206, -44], t < 2 ? 1 - ramp(t, 1.4, 2) : ramp(t, 8.5, 9.1), 60, t, 118),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const d = days(t, 3.6, 1.25); const night = d.night && t < 8.4; sky(ctx, v, night ? '#34588f' : GREEN); for (let r = 0; r < 15; r++) for (let i = -10; i < 11; i++) box(ctx, i * 118 + (r % 2) * 59, -560 + r * 52, 112, 46, 1, night ? '#3d6645' : '#8fb77b'); ground(ctx, v, 206, night ? '#3d6645' : '#4d7a48');
      const open = t < 2 ? 1 - ramp(t, 1.5, 1.9) : ramp(t, 8.3, 8.8); door(ctx, 190, 62, 150, 330, open, () => { box(ctx, 190, -300, 150, 400, 0, '#ffedbd'); person(ctx, { ...LOOKS.boss, x: 270, y: 66, h: 324, face: -1, near: t > 8 ? [26, -56] : [20, -74 + Math.sin(t * 7) * 4], sing: talk(t, 0.4, 1.5) || talk(t, 9, 10), smile: t < 2 ? 0.8 : -0.8, t }); }, '#22352a'); for (let i = 0; i < 3; i++) box(ctx, 130 - i * 74, 62 + i * 50, 330 + i * 74, 200, 0, i % 2 ? STONE : SNOW), box(ctx, 130 - i * 74, 62 + i * 50, 330 + i * 74, 9, 0, INK);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; if (t > 8.7) { box(ctx, 160, -128, 62, 38, 2, INK); box(ctx, 163, -125, 56, 32, 1, SNOW); poly(ctx, [[163, -125], [191, -104], [219, -125]], PALE); }
      person(ctx, { ...LOOKS.man, side: t < 9, x: 60, y: 122, h: 372, sit: true, chair: 22, face: t < 9 ? -1 : 1, near: t < 9 ? [15, -14] : reach(t, 9, 9.4, [15, -30], [27, -60]), far: [16, -13], nod: -0.05, smile: 0, t }); shoe(ctx, -24, 208, 1.1, 1, t);
      // Shop people come for their cloth, take him for an official, and turn round.
      for (let i = 0; i < 4; i++) { const from = 2.6 + i * 1.4; const h = 330 + (i % 2) * 24; const stop = -330 + (i % 2) * 30; const come = trip(t, [from, from + 0.9], [-1000, stop], h, LEG); const go = trip(t, [from + 1.25, from + 2], [stop, -1000], h, LEG); if (t < from || t > from + 2) continue; const away = t > from + 1.25; const w = away ? go : come; person(ctx, { ...extra(i * 5 + 3), side: true, x: w.x, walk: w.walk, going: w.going, y: 232, h, face: away ? -1 : 1, near: away ? [16, -88] : [12, -44], lean: away ? 0.12 : -0.14 * ramp(t, from + 0.8, from + 1), sing: t > from + 0.85 && t < from + 1.3 ? 0.8 : 0, t }); }
    },
  },
  {
    id: 'bench', age: 25, dur: 11.4, caption: 'となりに、女の人がすわる。\nひざの荷物は、青い布。', ...ROOM, ink: SNOW,
    // Round the world, from his hand to hers.
    line: (t) => { const his = t < 9 ? at(150, 126, 372, 1, [17, -20]) : at(150, 126, 372, -1, [22, -40]); const c = trip(t, [1.4, 2.7], [-900, -170], 348).x; const hers = t < 2.9 ? at(c, 216, 348, 1, [15, -46]) : t < 9 ? at(-150, 128, 348, 1, [19, -20]) : at(-150, 128, 348, 1, [24, -44]); return t < 9 ? [...tight(his, [2300, 40], t), [2300, 2400], [-2300, 2400], ...tight([-2300, 40], [hers[0] - 60, hers[1]], t)] : slack(hers, his, 74 * ramp(t, 9, 9.6), 300); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, '#6d9160'); box(ctx, -wide(v), -300, wide(v) * 2, 250, 0, '#35573a'); for (let i = -4; i < 5; i++) { const x = (((i * 420 - Math.floor(t / 1.6) * 0 + 2100) % 3780) + 3780) % 3780 - 1890; bus(ctx, x, -56, 1.05, 1, i % 2 ? SNOW : PALE); } for (let i = -5; i < 6; i++) box(ctx, i * 300 - 10, -420, 20, 640, 0, INK); clockFace(ctx, 0, -262, 40, 3 + t * 0.06); box(ctx, -wide(v), 206, wide(v) * 2, 1200, 0, '#3d6645'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const known = ramp(t, 9.1, 9.6); bench(ctx, 0, 214, 560); const come = trip(t, [1.4, 2.7], [-900, -170], 348);
      if (t < 2.9) person(ctx, { ...LOOKS.motherLate, side: true, x: come.x, walk: come.walk, going: come.going, y: 216, h: 348, face: 1, near: [15, -46], hold: () => bundle(ctx, come.x + 62, 62, 0.95), t });
      else person(ctx, { ...LOOKS.motherLate, side: known < 0.5, x: -150, y: 128, h: 348, sit: true, chair: 25, face: 1, near: known > 0.5 ? [24, -44] : [19, -20], far: [17, -20], sing: talk(t, 9.7, 10.8, 6), smile: known, hold: () => bundle(ctx, -84, 70, 0.95), t });
      person(ctx, { ...LOOKS.man, side: known < 0.5, x: 150, y: 126, h: 372, sit: true, chair: 24, face: known > 0.5 ? -1 : 1, near: known > 0.5 ? [22, -40] : [17, -20], far: [15, -18], smile: known * 0.8, t });
    },
  },
  {
    id: 'seam', age: 26, dur: 9.4, caption: '', silent: '裂けて半分ずつになっていた青いシーツを、ミシンで縫い合わせる。海は、十九年ぶりに元の大きさになった', ...ROOM, width: 9,
    line: (t) => { const up = ramp(t, 4.6, 6.4); if (up <= 0) { const [x, y] = bobbin(20, 62, 1.25); return [[-900, -330], [x, -330], [x, y], [54, -50], [26, -52 + Math.sin(t * 40) * 4], [24, 62]]; } const n = 70; const done = lerp(0.05, 1, ramp(t, 4.6, 8)); return Array.from({ length: n * 2 }, (_, i) => { const k = (i / (n * 2 - 1)) * done; const y = lerp(-620, 620, k); return [Math.sin(y / 170 + t * 0.8) * 16 + (i % 2 ? 11 : -11), y] as Pt; }); },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; sky(ctx, v, '#8aa97c'); box(ctx, -wide(v), 206, wide(v) * 2, 1200, 0, '#35573a'); box(ctx, 250, -230, 190, 190, 2, SNOW); box(ctx, 262, -218, 166, 166, 0, BLUE); poly(ctx, [[262, -90], [310, -150], [350, -110], [380, -140], [428, -80], [428, -52], [262, -52]], INK); const up = ramp(t, 4.6, 6.4); if (up <= 0) { machine(ctx, 20, 70, 1.25, t); box(ctx, -520, 80, 1040, 16, 2, SNOW); box(ctx, -520, 96, 1040, 9, 0, INK); return; }
      const y = lerp(900, -v.hh - 60, up); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.moveTo(-wide(v), 1400); for (let i = 0; i <= 40; i++) { const x = lerp(-wide(v), wide(v), i / 40); ctx.lineTo(x, y + Math.sin(x / 90 + t * 3) * 22 * (1 - up)); } ctx.lineTo(wide(v), 1400); ctx.fill(); for (let i = -9; i < 10; i++) { if (!i) continue; ctx.strokeStyle = i % 2 ? '#1d3d6b' : SNOW; ctx.lineWidth = i % 2 ? 26 : 5; ctx.beginPath(); for (let q = 0; q < 30; q++) { const yy = Math.max(y + 20, -640 + q * 46); const x = i * 116 + Math.sin(yy / 170 + t * 0.8 + i * 0.4) * 22; if (q) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); } if (!(i % 2)) ctx.setLineDash([60 + (i + 9) * 5, 46]); ctx.stroke(); ctx.setLineDash([]); }
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const up = ramp(t, 4.6, 6.4); if (up <= 0) { const feed = t * 34; ctx.fillStyle = BLUE; for (const s of [-1, 1]) { const w = 250; poly(ctx, [[24, 66], [24 + s * w, 74], [24 + s * (w + 26), 96], [24 + s * (w + 34), 330], ...Array.from({ length: 9 }, (_, i): Pt => [24 + s * lerp(w + 34, 34, i / 8), 330 + (i % 2) * 14]), [24 + s * 4, 96]], BLUE); for (let i = 1; i < 5; i++) rod(ctx, [24 + s * i * 58, 100], [24 + s * (i * 62 + 6), 320], 5, i % 2 ? '#1d3d6b' : SNOW); } for (let i = 0; i < 9; i++) box(ctx, 20, 84 + ((i * 26 + feed) % 236), 7, 14, 1, SNOW);
        chair(ctx, -190, 228, 86, 1); person(ctx, { ...LOOKS.man, side: true, x: -180, y: 142, h: 384, sit: true, chair: 23, face: 1, near: [36, -18], far: [32, -17], nod: 0.22, lean: 0.12, t }); return; }
      if (up > 0.6) { const n = trip(t, [6, 7.4], [-900, -170], 236, LEG); person(ctx, { ...LOOKS.girl, robe: SNOW, head: 'short', cut: 'trousers', x: n.x, walk: n.walk, going: n.going, y: 262, h: 236, face: 1, near: t > 7.6 ? [20, -74] : [7, -42], nod: -0.24, sing: talk(t, 7.7, 8.7), t }); person(ctx, { ...LOOKS.man, x: 190, y: 268, h: 380, face: -1, near: t > 8.6 ? [22, -84] : [8, -42], far: t > 8.6 ? [-20, -84] : [8, -42], nod: 0.16, smile: 0.7, t }); }
      if (v.hw < 0) sky(ctx, v, DAY);
    },
  },
  {
    id: 'elsa', age: 28, dur: 10, caption: 'いっしょに暮らしてほしい。\n「考えておく」', ...LAND, ink: SNOW,
    line: (t) => loosen(at(-200, 220, 374, 1, [17, -46]), at(t < 6.9 ? 196 : trip(t, [6.9, 7.8], [196, 60], 344).x, 226, 344, t > 2 && t < 7 ? 1 : -1, t > 2 && t < 7 ? [-8, -46] : [15, -46]), t < 2.8 ? 1 - ramp(t, 2.2, 2.7) : ramp(t, 7.9, 8.4), 100, t, 210),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; const d = days(t, 2.8, 0.62); const night = d.night && t < 7.6; sky(ctx, v, night ? NIGHT : PALE); if (night) stars(ctx, v, -40); if (t > 2.8 && t < 7.6) orb(ctx, d.k, night); peaks(ctx, v, -34, 0.9); lake(ctx, v, -30, t, 4, { edge: true }); ground(ctx, v, 128, night ? '#3d6645' : '#4d7a48'); if (t > 4.6 && t < 6.2) for (let i = 0; i < 46; i++) { const x = ((rand(i) * 1900 - t * 200) % 1900) - 0 - 950; const y = -500 + ((rand(i + 60) * 700 + t * 1100) % 700); rod(ctx, [x, y], [x - 9, y + 42], 4, SNOW); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const list = ramp(t, 7.7, 8.8); const w = trip(t, [6.9, 7.8], [196, 60], 344); const thinking = t > 2 && t < 7;
      for (const q of [236, 444]) box(ctx, q, -130, 9, 360, 0, INK); for (let q = 0; q < 7; q++) poly(ctx, [[222 + q * 35, -150], [257 + q * 35, -150], [257 + q * 35, -104], [239 + q * 35, -86], [222 + q * 35, -104]], q % 2 ? SNOW : '#4d7a48'); box(ctx, 218, -158, 252, 11, 2, INK); box(ctx, 230, 100, 230, 16, 2, INK); box(ctx, 236, 116, 218, 106, 0, GREEN); for (let q = 0; q < 5; q++) box(ctx, 244 + q * 44, 120, 5, 98, 0, INK); const left = Math.max(0, 6 - days(t, 2.8, 0.62).n % 7); for (let i = 0; i < left; i++) { const x = 262 + (i % 3) * 62; const y = 86 - Math.floor(i / 3) * 24; ctx.fillStyle = SNOW; ctx.beginPath(); ctx.ellipse(x, y, 28, 10, 0, 0, 7); ctx.fill(); poly(ctx, [[x + 24, y], [x + 40, y - 11], [x + 40, y + 11]], SNOW); disc(ctx, x - 17, y - 2, 3, INK); }
      person(ctx, { ...LOOKS.man, side: true, x: -200, y: 220, h: 374, face: 1, near: [17, -46], far: [15, -44], nod: 0, sing: talk(t, 0.6, 1.8), smile: ramp(t, 8.6, 9.2), t }); shoe(ctx, -204, 222, 1.05, 1, t);
      person(ctx, { ...LOOKS.elsa, side: thinking || t > 7.8, x: w.x, walk: w.walk, going: w.going, y: 226, h: 344, face: thinking ? 1 : -1, near: t > 7.5 ? [20, -62] : t > 2 && t < 3 ? [12, -84] : thinking ? [18, -46] : [15, -46], nod: thinking ? 0.1 : 0, sing: talk(t, 1.9, 2.6), smile: 0.2, hold: t > 7.5 ? () => { const x = w.x - 72; box(ctx, x - 40, 4, 66, lerp(40, 236, list), 1, INK); box(ctx, x - 37, 7, 60, lerp(34, 230, list), 0, SNOW); for (let i = 0; i < 11 * list; i++) box(ctx, x - 30, 16 + i * 20, 22 + rand(i) * 22, 5, 0, INK); } : undefined, t });
    },
  },
  {
    id: 'corridor', age: 37, dur: 11.4, caption: '「少しお待ちください」\n戸は、あいていた。', sky: PALE, ground: '#3d6645', groundY: 206, ink: SNOW, width: 7,
    line: (t) => loosen(at(-150, 124, 374, 1, [17, -18]), [HALL.x + 6, -20], 1 - ramp(t, 2, 2.6), 60, t, 200),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; hall(ctx, v, 0.62, () => { box(ctx, HALL.x, 118, 200, 200, 0, '#4d7a48'); person(ctx, { ...LOOKS.elsaMid, robe: '#4d7a48', trim: SNOW, side: true, x: HALL.x + 58, y: 66, h: 236, sit: true, face: -1, near: [12, -14], far: [10, -13], nod: 0.3, smile: -0.7, t }); box(ctx, HALL.x + 12, 64, 170, 34, 8, SNOW); box(ctx, HALL.x + 8, 92, 180, 14, 0, INK); box(ctx, HALL.x + 14, 100, 10, 46, 0, INK); }, false); clockFace(ctx, -40, -230, 44, 1 + ramp(t, 3.2, 9.4) * 4); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; bench(ctx, -150, 210, 260); const try_ = during(t, 8.6, 9.7, 0.5); const p = trip(t, [2.2, 3.6], [140, 940], 346); person(ctx, { ...LOOKS.nurse, robe: '#4d7a48', trim: SNOW, x: p.x, walk: p.walk, going: p.going, y: 222, h: 346, face: t < 2.2 ? -1 : 1, near: t < 2.2 ? [18, -58] : [12, -44], sing: talk(t, 0.7, 1.9), t });
      person(ctx, { ...LOOKS.man, side: true, x: -150, y: 124 - try_ * 8, h: 374, sit: true, chair: 23 + try_ * 2, face: 1, near: [17, -18], far: [15, -17], lean: 0.02 + try_ * 0.2, nod: lerp(0.02, 0.16, ramp(t, 9.7, 10.4)), smile: -0.6, t }); shoe(ctx, -66, 212, 1.1, 1, t);
    },
  },
  {
    id: 'runs', age: 39, dur: 8.6, caption: '', silent: '学校の芝居。娘の海は、引っぱられて出ていかない。客席のあいだを走って、母のひざに乗る', ...LAND, ink: SNOW, width: 8,
    line: (t) => { const go = trip(t, [3.6, 6], [10, -262], 214, LEG); if (t < 3.4) return cloth(-190, 262 + Math.sin(t * 9) * 4 * ramp(t, 2.2, 2.6), 10, t, 1 - ramp(t, 2.2, 2.6), 60, 44); const x = go.x; return Array.from({ length: 60 }, (_, i) => { const k = i / 59; const q = x - 70 + k * lerp(330, 190, ramp(t, 3.4, 4)); const d = (q - x) / 56; return [q, FLOOR + 30 - 126 * Math.exp(-d * d) - Math.sin(k * 14 - t * 12) * 8 * k] as Pt; }); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; yard(ctx, v); for (let i = 0; i < 9; i++) { const x = -760 + i * 190; if (Math.abs(x) > v.hw + 80) continue; ctx.save(); ctx.beginPath(); ctx.rect(-2000, -900, 4000, 900 - 112); ctx.clip(); person(ctx, { ...extra(i * 5 + 2), x, y: 96 - (t > 5.6 ? Math.max(0, Math.sin(t * 9 + i)) * 12 : 0), h: 300, face: x > 0 ? -1 : 1, near: t > 5.6 ? [10, -100] : [8, -40], sing: t > 4 ? 0.5 : 0, t }); ctx.restore(); } if (v.hh < 0) sky(ctx, v, DAY); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const go = trip(t, [3.6, 6], [10, -262], 214, LEG); const pull = ramp(t, 2.2, 2.6) * (1 - ramp(t, 3.4, 3.5)); const fall = ramp(t, 3.45, 3.9); const j = Math.sin(t * 9) * 5 * pull; const top = shots[12]!.line(t, v);
      [0, 1].forEach((i) => { const x = 292 + i * 92 + j + fall * 70; ctx.save(); if (fall > 0) { ctx.translate(x, 170); ctx.rotate(fall * 0.9); ctx.translate(-x, -170); } person(ctx, { ...extra(44 + i * 2), head: 'flat', cloth: INK, cut: 'trousers', robe: '#22232c', grown: 0.35, x, y: 170, h: 236, face: -1, near: [21, -46], far: [19, -42], lean: -0.34 * pull, sing: fall > 0 ? 0.7 : 0.2, t }); ctx.restore(); });
      // Father and mother in the first row.
      box(ctx, -432, 214, 260, 14, 2, INK); person(ctx, { ...LOOKS.man, side: t < 6.3, x: -368, y: 206, h: 366, sit: true, face: 1, near: t > 6.2 ? [20, -44] : [16, -16], smile: ramp(t, 5.6, 6.2), t }); person(ctx, { ...LOOKS.elsaMid, x: -262, y: 222, h: 340, sit: true, face: 1, near: t > 5.6 ? [23, -34] : [16, -16], far: t > 5.6 ? [21, -30] : [14, -14], smile: ramp(t, 5.4, 6), nod: 0.1, t });
      if (t > 3.4) for (const s of [-1, 1]) { const f = Math.sin(go.walk + (s > 0 ? 0 : Math.PI)); rod(ctx, [go.x + s * 8, 170], [go.x + f * 26 * go.going + s * 8, 206 - Math.max(0, Math.cos(go.walk + (s > 0 ? 0 : Math.PI))) * 14 * go.going], 15, LOOKS.girl.skin); }
      sheet(ctx, top, t < 3.4 ? FLOOR + 10 : FLOOR + 38, t < 3.4 ? 130 : undefined); if (t > 6) { person(ctx, { ...LOOKS.girl, x: go.x + 6, y: 190, h: 196, grown: 0.25, sit: true, face: -1, near: [10, -40], smile: 1, sing: 0.4, t }); }
    },
  },
  {
    id: 'again', age: 41, dur: 9, caption: '父のとき。廊下で待つようにと、\n紙がはってあった。', sky: PALE, ground: '#3d6645', groundY: 206, ink: SNOW, width: 7,
    line: () => slack([-620, 226], [90, 230], 60, 226),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; const open = Math.max(during(t, 2.4, 3.4, 0.2), during(t, 4.4, 5.3, 0.2), ramp(t, 6.2, 6.5)); hall(ctx, v, open, () => { box(ctx, HALL.x, 118, 200, 200, 0, '#4d7a48'); box(ctx, HALL.x + 48, 64, 170, 34, 8, SNOW); box(ctx, HALL.x + 44, 92, 180, 14, 0, INK); box(ctx, HALL.x + 50, 100, 10, 46, 0, INK); person(ctx, { ...LOOKS.fatherOld, head: 'grey', robe: PALE, side: true, stoop: 0.4, x: HALL.x + 104, y: 66, h: 236, sit: true, face: -1, near: t > 7 ? [20, -58] : [12, -14], far: [10, -13], sing: talk(t, 7.2, 8.4, 5), t }); }, true); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const D = 212; const OUT = [[2.2, 3.1, 3.7], [4.2, 5, 5.6]] as const; let x = trip(t, [0.9, 2], [-320, -20], 374, LEG); let face: 1 | -1 = 1; let pushed = 0;
      for (const [i, [go, out, back]] of OUT.entries()) { if (t >= go) x = trip(t, [go, out], [i ? -40 : -20, D], 374, LEG); if (t >= out) { x = trip(t, [out, back], [D, i ? -70 : -40], 374, LEG); pushed = 1 - ramp(t, back, back + 0.2); face = 1; } } if (t >= 6) x = trip(t, [6, 6.9], [-70, 80], 374, LEG);
      const n = pushed || t > 6.6; const nx = t > 6.6 ? 262 : x.x + 104; const gown = ramp(t, 7.2, 7.7);
      ctx.save(); if (x.x > HALL.x - 60 && t < 6.6) { ctx.beginPath(); ctx.rect(-3000, -2000, 3000 + HALL.x + 62, 4000); ctx.clip(); } if (n) person(ctx, { ...LOOKS.nurse, robe: '#4d7a48', trim: SNOW, side: true, x: nx, y: 226, h: 344, walk: pushed ? x.walk : undefined, going: pushed ? x.going : 0, face: -1, near: pushed ? [30, -58] : [30, -56], far: pushed ? [28, -54] : [10, -44], lean: pushed * 0.16, sing: pushed ? 0.6 : talk(t, 7, 7.8), smile: t > 7 ? 0.5 : -0.8, hold: t > 6.8 && t < 7.7 ? () => { box(ctx, nx - 150, 24, 78, 92, 8, INK); box(ctx, nx - 146, 28, 70, 84, 6, SNOW); } : undefined, t });
      person(ctx, { ...LOOKS.mid, side: true, x: x.x, walk: x.walk, going: x.going, y: 228, h: 374, face, near: pushed ? [20, -66] : t > 7 ? reach(t, 7, 7.3, [10, -44], [22, -50]) : [12, -46], lean: pushed ? -0.16 : 0.06, smile: t > 7.6 ? 0.6 : -0.4, t }); if (gown > 0) { ctx.globalAlpha = a * gown; box(ctx, x.x - 48, -38, 92, 208, 24, SNOW); for (const q of [0, 1, 2]) box(ctx, x.x - 60 - 8, -10 + q * 58, 24, 7, 2, '#4d7a48'); } ctx.restore();
    },
  },
  {
    id: 'chair', age: 48, dur: 9, caption: '父は岸のいすで、\n次のバスを待っていた。', ...LAND,
    line: (t) => loosen(at(-180, 128, 352, 1, [20, -20]), [236, 96], ramp(t, 4.2, 5.2), 150, t, 224),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; const late = ramp(t, 5, 7.4); sky(ctx, v, late > 0.8 ? NIGHT : late > 0.4 ? DUSK : DAY); if (late > 0.8) stars(ctx, v, -60); else orb(ctx, 0.62 + late * 0.36, false, 40); peaks(ctx, v, 30, 1.05); lake(ctx, v, 36, t, 4, { edge: true }); ground(ctx, v, 110, late > 0.8 ? '#3d6645' : EARTH); for (let i = 6; i >= 0; i--) { const x = 330 + i * 205; const y = 176 - i * 9; const s = 1.16 - i * 0.05; bus(ctx, x, y, s, -1, i % 3 === 1 ? GREEN : i % 3 === 2 ? PALE : SNOW); if (t < 5) for (let q = 0; q < 3; q++) { const k = (t * 0.8 + q / 3 + i * 0.2) % 1; disc(ctx, x + 150 * s + k * 40, y - 24 - k * 60, 7 + k * 12, STONE); } else if (late > 0.8) box(ctx, x - 118 * s, y - 126 * s, 38 * s, 44 * s, 4, '#ffe9b0'); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const gone = ramp(t, 4, 4.8); chair(ctx, -190, 226, 98, 1); person(ctx, { ...LOOKS.fatherOld, side: true, x: -184, y: 128, h: 352, sit: true, chair: 27, face: 1, near: [lerp(20, 12, gone), lerp(-20, -10, gone)], far: [17, -14], stoop: 0.5, nod: lerp(0, 0.42, gone), shut: gone, smile: 0.2, t });
      // The drivers get down, one after another, and take their hats off.
      for (let i = 0; i < 4; i++) { const from = 5.2 + i * 0.35; if (t < from) continue; const end = [330, 440, 0, 0][i]!; const w = trip(t, [from, from + 1.5], [760 + i * 60, end], 340, LEG); const bare = t > from + 1.6; if (i > 1) continue; person(ctx, { ...extra(i * 6 + 8), robe: i ? '#4d7a48' : '#a9c795', trim: INK, cut: 'trousers', head: bare ? 'short' : 'flat', side: true, x: w.x, walk: w.walk, going: w.going, y: 226 + i * 8, h: 350 + i * 12, face: -1, near: bare ? [11, -52] : [9, -44], nod: bare ? 0.26 : 0, hold: bare ? () => box(ctx, w.x - 62, 34, 46, 18, 6, INK) : undefined, t }); }
    },
  },
  {
    id: 'order', age: 50, dur: 9.6, caption: '三十一年、みがいた靴。\n「だれだったかな」', ...LAND,
    line: (t) => loosen(at(-190, 222, 372, 1, [9, -44]), at(150, 226, 366, -1, [16, -46]), ramp(t, 7.3, 8), 150, t, 224),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); peaks(ctx, v, -34, 1); lake(ctx, v, -30, t, 4, { edge: true }); barge(ctx, 560, 128, 0.9, () => bus(ctx, 566, 98, 0.9, 1, GREEN)); ground(ctx, v, 128); rod(ctx, [-392, 170], [-392, -330], 11, INK); poly(ctx, [[-386, -326], [-270, -316 + Math.sin(t * 3) * 6], [-280, -240 + Math.sin(t * 3 + 1) * 6], [-386, -250]], BLUE); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const salute = ramp(t, 1.6, 2) * (1 - ramp(t, 7.4, 8)); const w = trip(t, [0, 1.5], [430, 150], 366, 8);
      person(ctx, { ...LOOKS.mid, side: true, x: -190, y: 222, h: 372, face: 1, near: [9, -44], far: salute > 0 ? reach(t, 1.6, 1.9, [9, -44], [11, -90]) : [6, -42], nod: lerp(-0.06, 0.14, ramp(t, 7.6, 8.4)), sing: talk(t, 2.1, 3.4), smile: -0.2, t }); shoe(ctx, -196, 226, 1.15, 1 + during(t, 2.4, 4), t);
      person(ctx, { ...LOOKS.sergeantOld, side: true, stoop: 0.9, x: w.x, walk: w.walk, going: w.going, stride: 8, y: 226, h: 366, face: -1, near: [16, -46], nod: t > 3 && t < 4.3 ? 0.24 : 0.02, sing: talk(t, 7.2, 8.2, 6), hold: () => rod(ctx, [w.x - 59, 54], [w.x - 72, 228], 9, INK), t });
    },
  },
  {
    id: 'behind', age: 71, dur: 8.6, caption: '', silent: '「ここで待ってて」と孫に言って、布を見に行く。振りむくと、孫はうしろについて来ていた', ...LAND, ink: INK,
    line: (t) => { const o = trip(t, [2, 5.4], [-60, 250], 366, 9); const g = trip(t, [3, 5.4], [SPOT.x, 60], 215, LEG); return slack(at(g.x, SPOT.y, SPOT.h, 1, [10, -44]), [o.x - 30, 60], 130, 230); },
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); market(ctx, v, '#dfe6c6', 0); ground(ctx, v, 150); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const o = trip(t, [2, 5.4], [-60, 250], 366, 9); const g = trip(t, [3, 5.4], [SPOT.x, 60], 215, LEG); const turned = t > 6.2;
      if (t < 2.9) person(ctx, { ...LOOKS.girl, side: true, x: SPOT.x, y: SPOT.y - 6, h: SPOT.h, sit: true, grown: 0.15, face: 1, near: LAP, far: [13, -12], smile: 0, t }); else person(ctx, { ...LOOKS.girl, side: !turned, x: g.x, walk: g.walk, going: g.going, y: 232, h: 215, face: 1, near: [10, -48], far: [12, -46], nod: turned ? -0.2 : 0, smile: 0.6, sing: talk(t, 6.8, 7.8), t });
      person(ctx, { ...LOOKS.old, side: true, stoop: 0.75, x: o.x, walk: o.walk, going: o.going, stride: 9, y: 236, h: 366, face: t < 1.9 || turned ? -1 : 1, near: t < 1.9 ? [18, -36] : turned ? [8, -44] : t > 5.4 ? [24, -60] : [8, -42], nod: t < 1.9 ? 0.16 : turned ? 0.2 : 0, sing: talk(t, 0.8, 1.8), smile: ramp(t, 7, 7.5), t });
    },
  },
  {
    id: 'under', age: 73, dur: 9, caption: '買ったあたりは、水の中。\n配達が、五十年ぶん。', ...LAND, width: 7,
    line: (t, v) => { const s = shy(t); return loosen(at(-150 + s.x, 214, 362, 1, [24, -66]), [wide(v), 36], ramp(t, 6.2, 7.6), 150, t, 200); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; beach(ctx, v, t, 78); plot(ctx, 1); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const s = shy(t); const spit = ramp(t, 4.4, 4.7);
      person(ctx, { ...LOOKS.elsaOld, side: true, stoop: 0.4, x: -424, y: 196, h: 336, face: 1, near: [15, -46], far: [14, -44], smile: 0.4, t });
      person(ctx, { ...LOOKS.nellyOld, side: true, stoop: 0.3, x: -316, y: 236, h: 342, face: spit > 0.5 ? -1 : 1, near: t > 3 && t < 4.4 ? [17, -80] : [10, -44], nod: spit * 0.3, smile: -1, sing: during(t, 4.5, 5, 0.1), t }); if (t > 4.6 && t < 5.4) for (let i = 0; i < 5; i++) { const k = (t - 4.6) / 0.8; disc(ctx, -372 - k * (50 + i * 16), -60 + k * k * 210 - i * 6, 6, BLUE); }
      person(ctx, { ...LOOKS.old, side: true, stoop: 0.7, x: -150 + s.x, y: 214, h: 362, face: 1, walk: s.walk, going: s.going, stride: 6, near: [24, -66], nod: 0.02, smile: 0.3, hold: () => { const [x, y] = at(-150 + s.x, 214, 362, 1, [24, -66]); box(ctx, x - 6, y - 32, 62, 42, 1, INK); box(ctx, x - 3, y - 29, 56, 36, 0, SNOW); for (const q of [-20, -10]) box(ctx, x + 4, y + q, 36, 4, 0, INK); }, t }); shoe(ctx, -152 + s.x, 218, 1.05, 1, t);
    },
  },
  {
    id: 'waves', age: 76, dur: 9.4, caption: '日曜は、湖の高さを読む。\n「波が下がるまで見ていなさい」', ...LAND, ink: SNOW, width: 9,
    line: (t, v) => water(v, 120, t, lerp(17, 11, ramp(t, 5, 9))),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); peaks(ctx, v, 20, 1); lake(ctx, v, 26, t, 3); gauge(ctx, 180, -40, 260); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; lake(ctx, v, 120, t, lerp(17, 11, ramp(t, 5, 9))); poly(ctx, [[-wide(v), 1300], [-wide(v), 150], [-120, 168], [-40, 230], [0, 1300]], EARTH);
      const g = trip(t, [0.6, 1.7], [-560, -80], 262, LEG); const o = trip(t, [0.2, 4.2], [-560, -240], 358, 8); const wait = t > 5.2;
      person(ctx, { ...LOOKS.old, side: true, stoop: 0.9, x: o.x, walk: o.walk, going: o.going, stride: 8, y: 214, h: 358, face: 1, near: t > 4.4 ? [21, -60] : [15, -44], sing: talk(t, 4.4, 5.4, 6), hold: t < 4.4 ? () => rod(ctx, [o.x + 54, 56], [o.x + 66, 216], 9, INK) : undefined, t });
      person(ctx, { ...LOOKS.girlTall, side: true, x: g.x, walk: g.walk, going: g.going, y: 206, h: 262, face: 1, near: t > 1.9 && t < 3.4 ? [27, -62] : [8, -42], sing: talk(t, 2, 3.2, 10), nod: wait ? Math.sin(t * 1.9) * 0.1 : 0, t });
    },
  },
  {
    id: 'doctor', age: 78, dur: 9.6, caption: '「様子を見て待ちましょう」\n「何を、いつまで」', ...ROOM,
    line: (t) => { const his = at(-160, 126, 362, 1, [17, -18]); const d = trip(t, [6, 7.2], [170, 40], 380, LEG); return loosen(his, t < 6 ? [d.x - 60, 60] : [lerp(110, 0, ramp(t, 6, 7.2)), 74], ramp(t, 6.2, 7.4), 70, t, 212); },
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; sky(ctx, v, PALE); box(ctx, -wide(v), 40, wide(v) * 2, 170, 0, '#4d7a48'); box(ctx, -wide(v), 34, wide(v) * 2, 8, 0, SNOW); box(ctx, 250, -230, 180, 190, 2, INK); box(ctx, 258, -222, 164, 174, 0, SNOW); poly(ctx, [[258, -90], [310, -160], [350, -110], [390, -150], [422, -90], [422, -48], [258, -48]], BLUE); box(ctx, 336, -222, 8, 174, 0, INK); box(ctx, -wide(v), 206, wide(v) * 2, 1200, 0, '#3d6645'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const d = trip(t, [6, 7.2], [170, 40], 380, LEG); const sits = t > 7.4; const fetch = t > 5.4; chair(ctx, -170, 216, 90, 1); person(ctx, { ...LOOKS.old, side: true, stoop: 0.7, x: -160, y: 126, h: 362, sit: true, chair: 24, face: 1, near: [17, -18], far: [15, -16], nod: -0.04, sing: talk(t, 3.4, 5, 6), t }); shoe(ctx, -76, 218, 1.05, 1, t);
      if (fetch) chair(ctx, sits ? 20 : d.x - 58, 220, 90, -1);
      if (sits) person(ctx, { ...LOOKS.doctor, side: true, x: 24, y: 130, h: 372, sit: true, chair: 24, face: -1, near: [22, -32], far: [18, -20], lean: 0.12, sing: talk(t, 7.7, 9.2, 6), smile: 0.2, t }); else person(ctx, { ...LOOKS.doctor, side: true, x: d.x, walk: d.walk, going: d.going, y: 222, h: 380, face: -1, near: fetch ? [19, -44] : [15, -56], far: fetch ? [18, -42] : [12, -52], nod: 0.08, sing: talk(t, 0.8, 2.4), hold: fetch ? undefined : () => box(ctx, d.x - 82, -12, 42, 62, 2, INK), t });
    },
  },
  {
    id: 'night', age: 78, dur: 10, caption: '', silent: '行進の靴はみがいてある。そのまま眠って、朝になっても起きなかった', ...ROOM, sky: '#3d6645', ground: '#4d7a48',
    line: (t) => { const k = ramp(t, 5.4, 7); return k <= 0 ? slack([-94, 192], [330, 224], 40, 226) : slack([lerp(-94, -60, k), lerp(192, 224, k)], [330, 224], 40 + k * 40, 226); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; const dawn = ramp(t, 7.6, 9.6); sky(ctx, v, '#4d7a48'); box(ctx, 90, -290, 300, 250, 2, INK); box(ctx, 102, -278, 276, 226, 0, dawn > 0.5 ? DAY : NIGHT); ctx.save(); ctx.beginPath(); ctx.rect(102, -278, 276, 226); ctx.clip(); if (dawn < 0.5) stars(ctx, v, -90); disc(ctx, lerp(150, 330, ramp(t, 0, 7.6)), -230, 20, dawn < 0.5 ? SNOW : DAY); peaks(ctx, v, -96, 0.5); box(ctx, 90, -96, 300, 60, 0, BLUE); for (let i = 0; i < 5; i++) box(ctx, 120 + i * 50, -84 + (i % 2) * 14, 40, 4, 0, SNOW); ctx.restore(); box(ctx, 236, -290, 9, 250, 0, INK); box(ctx, -wide(v), 206, wide(v) * 2, 1200, 0, '#7fae6a'); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const gone = ramp(t, 4.4, 5.4);
      // The bed from the side: his head on the pillow, one hand over the edge.
      box(ctx, -470, 60, 18, 160, 2, INK); box(ctx, 30, 104, 14, 116, 2, INK); box(ctx, -462, 128, 500, 24, 3, INK); box(ctx, -456, 92, 120, 40, 18, SNOW); ctx.save(); ctx.translate(-372, 76); ctx.rotate(-Math.PI / 2); person(ctx, { ...LOOKS.old, side: true, lying: true, x: 0, y: 330, h: 366, face: 1, nod: 0, shut: ramp(t, 2.6, 3), smile: 0.3, t }); ctx.restore(); { const br = Math.sin(t * 1.4) * 4 * (1 - gone); poly(ctx, [[-296, 40 + br], [-250, 22 + br], [-170, 28 + br], [-60, 44], [-20, 28], [34, 40], [40, 170], [-300, 170]], BLUE); for (const q of [-240, -170, -20]) rod(ctx, [q, 52], [q + 6, 158], 5, SNOW); } rod(ctx, [-112, 74], [-98, 168], 22, SNOW); rod(ctx, [-98, 168], [-96, 186], 15, LOOKS.old.skin);
      shoe(ctx, 96, 222, 1.5, 1, t); shoe(ctx, 172, 226, 1.5, 1, t + 1); if (v.hw < 0) sky(ctx, v, DAY);
      const lamp = t < 3.4; box(ctx, -600, 70, 90, 150, 3, INK); box(ctx, -572, 30, 34, 40, 5, lamp ? '#ffe9b0' : '#35573a');
      person(ctx, { ...LOOKS.elsaOld, side: true, stoop: 0.5, x: 330, y: 230, h: 330, face: -1, near: [12, -46], sing: talk(t, 1, 2.2, 6), nod: 0.04, t: t > 8 ? 8 : t });
    },
  },
  {
    id: 'end', dur: 9.4, caption: '', ...LAND, ink: SNOW, width: 9, line: (t, v) => water(v, 120, t, 15 * (1 - ramp(t, 2.4, 7))),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; sky(ctx, v, DAY); peaks(ctx, v, 20, 1); lake(ctx, v, 26, t, 3); box(ctx, -wide(v), -34, wide(v) * 2, 9, 0, INK); for (let i = -5; i < 6; i++) box(ctx, i * 260 + 90, -30, 14, 66, 0, INK); gauge(ctx, 180, -40, 260); },
    over: (ctx, t, a, v) => { ctx.globalAlpha = a; lake(ctx, v, 120, t, 15 * (1 - ramp(t, 2.4, 7))); poly(ctx, [[-wide(v), 1300], [-wide(v), 150], [-120, 168], [-40, 230], [0, 1300]], EARTH); const write = t > 7.4; person(ctx, { ...LOOKS.girlTall, side: true, grown: 0.55, x: -80, y: 206, h: 300, face: 1, near: write ? [17 + Math.sin(t * 14) * 0.8, -50] : [15, -46], far: [19, -44], nod: write ? 0.26 : 0.02 + Math.sin(t * 1.9) * 0.07 * (1 - ramp(t, 3, 7)), hold: () => { box(ctx, -40, 60, 52, 8, 1, INK); box(ctx, -38, 52, 48, 8, 1, SNOW); }, t }); },
  },
];

/** Three notes of the bugle in the march, up and not quite home (`CALL`); whoever is told to wait hears only the first two. They come home at the bench, with the envelope, and at the end. */
const G = 196;
const hz = (semis: number) => G * 2 ** (semis / 12);
const CALL = [[0, 0], [0.5, 5]] as const;
const HOME = [[0, 0], [0.4, 5], [0.8, 9], [1.4, 12]] as const;
const TUNE = [[0, 0], [1, 3], [2, 5], [3, 7], [4.5, 5], [5, 3], [6, 0], [8, -2], [9, 0], [10, 3], [11, 0]] as const;
function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const from = (id: string) => starts[shots.findIndex((s) => s.id === id)]!;
  const notes: Note[] = [];
  const sing = (id: string, s: number, tune: readonly (readonly [number, number])[], beat = 1, gain = 0.1, len = 1, kind: Note['kind'] = 'pluck') => tune.forEach(([d, n]) => notes.push({ at: from(id) + s + d * beat, kind, hz: hz(n), len, gain }));
  const hum = (id: string, tune: readonly (readonly [number, number, number])[], gain = 0.05) => tune.forEach(([s, n, len]) => notes.push({ at: from(id) + s, kind: 'hum', hz: hz(n), len, gain }));
  const hit = (id: string, times: readonly number[], f = 160, gain = 0.12) => times.forEach((s) => notes.push({ at: from(id) + s, kind: 'knock', hz: f, len: 0.09, gain }));
  const every = (a: number, n: number, d: number) => Array.from({ length: n }, (_, i) => a + i * d);
  sing('title', 0.8, TUNE.slice(0, 7), 0.62, 0.1, 1.2); hum('title', [[0.6, -12, 5]]);
  for (const [id, s] of [['market', 2.2], ['leave', 2], ['shoes', 2.4], ['stairs', 1.9], ['elsa', 2.5], ['corridor', 2.2], ['doctor', 2.2]] as const) sing(id, s, CALL, 1, 0.12, 1.8, 'bell');
  hit('market', every(4.6, 11, 0.29), 900, 0.05); hum('market', [[4.4, -12, 3.6]]); sing('market', 9.5, HOME, 0.5, 0.11);
  hit('play', every(0.8, 6, 0.55), 120, 0.12); hum('play', [[4.2, 0, 1.4], [5.6, 1, 1.4]], 0.07); for (let i = 0; i < 9; i++) notes.push({ at: from('play') + 7.05 + i * 0.045, kind: 'cut', hz: 900 + i * 160, len: 0.06, gain: 0.09 }); sing('play', 8.2, [[0, 0]], 1, 0.12, 2, 'bell');
  sing('leave', 0.8, TUNE, 0.68, 0.075, 1.2); hum('leave', [[2.6, -12, 5.6]], 0.06);
  for (const [i, s] of every(3.2, 26, 0.21).entries()) if (i % 4 !== 3) notes.push({ at: from('shoes') + s, kind: 'cut', hz: 1700, len: 0.05, gain: 0.03 }); hum('shoes', [[4.6, -12, 1.8], [6.7, -10, 1.8]], 0.05);
  const stitch = (id: string, a: number, b: number) => { for (let s = a; s < b; s += 0.115) notes.push({ at: from(id) + s, kind: 'knock', hz: 320, len: 0.03, gain: 0.045 }); };
  stitch('sew', 0.7, 3.9); sing('sew', 4.5, [[0, 12], [0.5, 9]], 1, 0.09); hum('sea', [[0.9, -12, 2.4], [4.2, -5, 2.6], [7.4, 0, 2.6]], 0.06); hit('sea', [2.9], 90, 0.2); sing('sea', 4.4, HOME, 0.7, 0.1, 1.6); sing('sea', 8.4, [[0, 12], [0.6, 5]], 1, 0.07);
  hit('stairs', [1.9, 8.5], 90, 0.2); hit('stairs', every(3.4, 4, 1.4), 240, 0.1); hum('stairs', [[3.6, -12, 4.6]], 0.05); sing('stairs', 9, HOME, 0.3, 0.12);
  hum('bench', [[1.4, -12, 3.4], [5, -10, 3.4]], 0.05); hit('bench', every(3.2, 6, 1), 500, 0.03); sing('bench', 9.15, HOME, 0.75, 0.13, 2.2); hum('bench', [[9.2, 0, 1.8]], 0.05);
  stitch('seam', 0.7, 4.5); sing('seam', 5, TUNE, 0.4, 0.11, 1.6); hum('seam', [[5, -12, 2.4], [7.4, -7, 2.2]], 0.075); sing('seam', 8.9, [[0, 0], [0.35, 12]], 1, 0.09, 1.4, 'bell');
  hit('elsa', every(3.1, 7, 0.62), 420, 0.06); hum('elsa', [[2.9, -12, 2.2], [5.1, -10, 2.2]], 0.045); sing('elsa', 8, HOME, 0.45, 0.12, 1.4);
  hit('corridor', every(3.2, 7, 1.02), 500, 0.055); hum('corridor', [[4, -12, 3], [7.4, -13, 3]], 0.05);
  hit('runs', every(0.7, 4, 0.5), 120, 0.12); sing('runs', 3.6, TUNE.slice(0, 7).map(([d, n]) => [d, n + 12] as const), 0.3, 0.12, 0.5); hit('runs', [3.5, 3.62], 70, 0.2); sing('runs', 6.1, HOME, 0.35, 0.12, 1.4);
  hit('again', [2.5, 3.1, 4.5, 5, 6.3], 100, 0.18); sing('again', 2.2, CALL, 0.4, 0.09, 0.4); sing('again', 4.2, CALL.map(([d, n]) => [d, n + 1] as const), 0.4, 0.09, 0.4); sing('again', 7.2, HOME, 0.35, 0.11, 1.2);
  hum('chair', [[0.8, -12, 3.2], [4.6, -17, 3.6]], 0.075); sing('chair', 1.2, TUNE.slice(0, 5), 0.6, 0.08, 1.4); sing('chair', 6.6, [[0, 0], [1, -5]], 1, 0.07, 2, 'bell');
  hit('order', [1.7], 260, 0.2); sing('order', 1.9, CALL, 0.5, 0.12, 1.4, 'bell'); hum('order', [[4.4, -12, 2.4]], 0.05); sing('order', 7.4, [[0, 5], [0.5, 3], [1, 0]], 1, 0.09, 1.6);
  sing('behind', 1.6, CALL, 0.5, 0.1, 1, 'bell'); for (const [i, s] of every(3.1, 9, 0.26).entries()) notes.push({ at: from('behind') + s, kind: 'pluck', hz: hz([12, 15, 17, 15][i % 4]!), len: 0.16, gain: 0.09 }); sing('behind', 6.3, HOME, 0.25, 0.11, 1);
  hum('under', [[0.9, -12, 2.6], [4, -5, 2.4], [6.4, 0, 2.2]], 0.06); sing('under', 1.4, TUNE.slice(0, 6), 0.72, 0.085, 1.6); hum('waves', [[0.9, -12, 3.4], [5, -7, 3.6]], 0.05); sing('waves', 5.4, [[0, 0], [1.1, 3], [2.2, 5]], 1, 0.08, 1.4);
  hit('doctor', [7.4], 120, 0.1); sing('doctor', 7.6, [[0, 9], [0.6, 5]], 1, 0.08, 1.6); hum('night', [[0.9, -12, 3.4], [5.5, -17, 4]], 0.06); sing('night', 1.2, TUNE.slice(0, 7), 0.62, 0.07, 1.6);
  hum('end', [[1, -12, 3.4], [5, -7, 3.4]], 0.055); sing('end', 1.2, TUNE.slice(0, 7), 0.85, 0.08, 1.6); sing('end', 7.1, HOME, 0.55, 0.12, 1.2);
  return notes.toSorted((x, y) => x.at - y.at);
}

/** A wide screen comes nearer than an upright phone, so that nobody is small in an empty room (see edna.ts). */
const NEARER: Readonly<Record<string, number>> = { title: 1.18, play: 1.18, leave: 1.2, chair: 1.22, runs: 1.18, night: 1.2, seam: 1.2 };
const nearer = (all: readonly Shot[]): readonly Shot[] => all.map((s) => ({ ...s, cam: (t, v) => { const c = s.cam?.(t, v) ?? { x: 0, y: 0, zoom: 1.03 }; if (v.hw < v.hh * 1.3) return c; return { x: c.x, y: c.y + 8, zoom: Math.min(Math.max(c.zoom, 2), c.zoom * (NEARER[s.id] ?? 1.28)) }; } }));

export const toribio: Film = {
  slug: 'toribio-condori', title: 'トリビオの78年', pitch: '「待って」と言われたら、本当に待つ人の一生。海のない国に生まれて、海を一口だけ買います。手から出ている糸を見ていてください。', born: 1980,
  shots: withFaces(nearer(withMoves(shots, TORIBIO_MOVES, TORIBIO_ENTER)), TORIBIO_FACES), notes: score(),
  air: { title: { river: 0.2 }, leave: { river: 0.3 }, sea: { sea: 0.8 }, under: { sea: 0.8 }, waves: { river: 0.3 }, end: { river: 0.25 }, night: { insects: 0.1 } },
};
