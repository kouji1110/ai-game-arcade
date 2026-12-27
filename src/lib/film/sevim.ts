import { clamp01, ease, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { person, type Figure } from './figures';
import { foot, trip } from './gait';
import { box, disc, poly, type Ctx } from './kit';
import { extra as anybody } from './gilson-props';
import { finger } from './ravi-props';
import { withFaces } from './closeup';
import { SEVIM_MOVES, withMoves, withNear, SEVIM_NEAR } from './moves';
import { SEVIM_FACES } from './sevim-faces';
import {
  BUS, CHALK, LAMP, LOOKS, NIGHT, PAPER, PENCIL, PLASTER, RED, STRAIT, WOOD,
  bigShip, can, circled, clocks, jacket, kitchen, oldCar, page, pot, row, rubble, sea, shore, spoon, stool, tableAt, wallClock, wide, write, yellowBus,
} from './sevim-props';

/**
 * セヴィム・アルスラン (1961–2032), who argued with everybody and kept a book of it. The line of her film is the pencil in that book:
 * flat, and once round behind whoever's name got its circle, exactly where the life says so and nowhere else. It is not to be
 * seen whether the last name got one: the bus stands before it.
 */
const talk = (t: number, from: number, to: number, pace = 8) => (t > from && t < to ? 0.2 + 0.5 * Math.abs(Math.sin((t - from) * pace)) : 0);
/** 1 between two moments, with soft edges. */
const amid = (t: number, a: number, b: number, edge = 0.35) => ramp(t, a, a + edge) * (1 - ramp(t, b, b + edge));
const from = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const wall = (ctx: Ctx, v: View, colour: string, floor: number, boards = '#8f5f42') => { ctx.fillStyle = colour; ctx.fillRect(-wide(v), -v.hh - 420, wide(v) * 2, v.hh + 420 + floor); box(ctx, -wide(v), floor, wide(v) * 2, 1200, 0, boards); box(ctx, -wide(v), floor - 4, wide(v) * 2, 10, 0, 'rgba(50,24,20,0.45)'); };
const road = (ctx: Ctx, v: View, y: number, colour = '#5b5a60') => { box(ctx, -wide(v), y, wide(v) * 2, 1200, 0, colour); box(ctx, -wide(v), y, wide(v) * 2, 9, 0, 'rgba(255,240,210,0.35)'); };
/** Passers-by of this town. */
const extra = (i: number) => ({ ...anybody(i), skin: ['#dba67f', '#c78f68', '#e6b792', '#b97f5a', '#d39c76'][i % 5]! });
/** The name as it stands in the book, over the circle it gets. */
const named = (ctx: Ctx, text: string, x: number, y: number, k: number, colour: string = PENCIL, size = 40) => { if (k <= 0) return; ctx.save(); ctx.globalAlpha *= k; write(ctx, text, x, y, size, colour, 'center', -0.03); ctx.restore(); };
/** The sea wall that goes by a moving car. */
const passing = (ctx: Ctx, v: View, y: number, move: number) => { box(ctx, -wide(v), y - 34, wide(v) * 2, 34, 0, '#c9b48c'); for (let i = -9; i < 10; i++) { const x = i * 190 - (move % 190); box(ctx, x, y - 50, 26, 50, 3, '#b39c74'); if (i % 3 === 0) { box(ctx, x + 90, y - 250, 7, 220, 2, '#4a4a50'); disc(ctx, x + 93, y - 254, 11, '#fff2c8'); } } };
const HOME = { sky: '#f3cf7d', ground: '#6a5a55', groundY: 150, glow: { x: -300, y: 40, r: 620, colour: '#fff3cf', a: 0.8 } } as const;
const homeUnder = (ctx: Ctx, t: number, a: number, v: View) => { ctx.globalAlpha = a; disc(ctx, -300, 10, 46, '#fff6dc'); shore(ctx, v, 70, '#c08a52', 1); sea(ctx, v, 68, 92, STRAIT, t); road(ctx, v, 158, '#6a5a55'); };
type Pose = Partial<Figure> & { t: number };
/** A bus stop: a roof, a bench, and the sign with a bus on it. */
function stop(ctx: Ctx, x: number, y: number) {
  box(ctx, x + 22, y - 70, 100, 7, 2, '#3f6f78'); for (const q of [28, 112]) box(ctx, x + q, y - 66, 4, 66, 0, '#4a4a50'); box(ctx, x + 32, y - 58, 80, 34, 0, 'rgba(214,236,232,0.55)'); box(ctx, x + 42, y - 18, 60, 5, 1, '#8a5f4a'); for (const q of [48, 92]) box(ctx, x + q, y - 14, 4, 14, 0, '#4a4a50');
  box(ctx, x - 2, y - 82, 5, 82, 1, '#4a4a50'); box(ctx, x - 17, y - 112, 35, 35, 5, '#2f5f9a'); box(ctx, x - 11, y - 104, 23, 16, 3, CHALK); box(ctx, x - 8, y - 101, 17, 6, 1, '#2f5f9a'); for (const q of [-6, 7]) disc(ctx, x + q, y - 87, 3, CHALK);
}
/** Who sits in the bus on the last road: Elif at the wheel, Sevim before Murat, Kemal behind the driver. */
export function lastRide(ctx: Ctx, t: number, o: { head?: number; talks?: number; points?: number; elif?: Pose; kemal?: Pose; murat?: Pose } = {}) {
  const gone = o.head ?? 0;
  box(ctx, 226, -250, 26, 130, 9, '#5d6f7c'); person(ctx, { ...LOOKS.elif, x: 262, y: -84, h: 292, sit: true, face: 1, near: [21, -30], far: [23, -34], ...o.elif, t });
  ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(330, -176, 12, 38, 0.3, 0, 7); ctx.stroke();
  person(ctx, { ...LOOKS.kemalOld, x: 72, y: -84, h: 296, sit: true, face: 1, near: [16, -12], ...o.kemal, t }); person(ctx, { ...LOOKS.muratOld, x: -10, y: -80, h: 290, sit: true, face: 1, near: [18, -20], far: [20, -21], nod: 0.16, ...o.murat, t });
  box(ctx, 120, -238, 22, 120, 9, '#6c808e'); person(ctx, { ...LOOKS.old, x: 172, y: -76, h: 288, sit: true, face: 1, near: [lerp(15, 25, o.points ?? 0), lerp(-14, -47, o.points ?? 0) + Math.sin(t * 9.5) * 2.4 * (o.points ?? 0)], far: [18, -14], lean: 0.02 + gone * 0.1, nod: gone * 0.46, shut: gone > 0.5 ? 1 : 0, sing: o.talks ?? 0, t });
}

const shots: Shot[] = [
  {
    id: 'title', dur: 6, caption: '', ...HOME, ink: PENCIL, width: 6, line: (_, v) => row(v, 158),
    under: homeUnder,
    over: (ctx, t, a) => { ctx.globalAlpha = a; const go = lerp(-420, 330, clamp01(t / 7.4)); oldCar(ctx, go, 206 + Math.sin(t * 13) * 0.8, 0.36, () => { person(ctx, { ...LOOKS.father, x: 110, y: -80, h: 270, sit: true, face: 1, near: [20, -30], t }); }); },
  },
  {
    id: 'born', age: 0, dur: 8.6, caption: 'イスタンブールで生まれる。\n祖母は「この子は黙らない」と言った。', enter: [0, -420],
    sky: PLASTER, ground: '#8f5f42', groundY: 214, ink: PENCIL, width: 6, line: (_, v) => row(v, 96),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; wall(ctx, v, PLASTER, 214); box(ctx, 214, -330, 200, 230, 3, '#f3e8cc'); box(ctx, 226, -318, 176, 206, 0, '#a9cfcf'); shore(ctx, { ...v, hw: 0 } as View, -1000, '#a9cfcf', 0); ctx.save(); ctx.beginPath(); ctx.rect(226, -318, 176, 206); ctx.clip(); box(ctx, 200, -170, 260, 80, 0, STRAIT); shore(ctx, v, -166, '#7d9f8c', 0.5); ctx.restore(); box(ctx, 310, -318, 8, 206, 0, '#f3e8cc'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const cry = t > 2 && t < 7.6; box(ctx, -470, 60, 330, 170, 12, WOOD); box(ctx, -470, 46, 330, 70, 20, '#f5ead2'); box(ctx, -490, -60, 26, 290, 8, WOOD);
      person(ctx, { ...LOOKS.mother, x: -330, y: 62, h: 384, sit: true, face: 1, near: [16, -10], far: [18, -9], nod: 0.06, smile: 0.7, t }); ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(-392, 34, 262, 120, 24); ctx.fill(); for (let i = 0; i < 4; i++) box(ctx, -370 + i * 62, 34, 8, 120, 0, '#e5bd62');
      person(ctx, { ...LOOKS.gran, x: 40, y: 262, h: 380, face: -1, baby: 'arms', near: [lerp(16, 25, ramp(t, 4.4, 4.9)), lerp(-56, -88, ramp(t, 4.4, 4.9))], far: [16, -54], nod: 0.06, sing: talk(t, 4.6, 7.2, 7), smile: 0.5, t });
      // The brother puts his hands over his ears; he keeps the habit.
      const k = ramp(t, 2.5, 2.9); person(ctx, { ...LOOKS.kemal4, x: 214, y: 268, h: 232, face: -1, near: [lerp(8, -2, k), lerp(-40, -76, k)], far: [lerp(6, 6, k), lerp(-38, -78, k)], nod: 0.08 * k, smile: lerp(0.3, -0.6, k), t });
      if (cry) for (let i = 0; i < 3; i++) { const q = ((t * 1.4 + i / 3) % 1); ctx.globalAlpha = a * (1 - q); ctx.strokeStyle = RED; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(-34, 40, 40 + q * 90, Math.PI * 0.86, Math.PI * 1.3); ctx.stroke(); } ctx.globalAlpha = a;
    },
  },
  {
    id: 'enough', age: 3, dur: 8.6, caption: '「おつりが足りない」と客。\n「足りてる」と、三歳が言った。',
    sky: '#d9dfcf', ground: '#5b5a60', groundY: 214, ink: PENCIL, width: 6, line: (_, v) => row(v, 214),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; for (let i = -6; i < 8; i++) { const x = i * 176 - ((t * 46) % 176); const h = 330 + rand(i + 20) * 170; box(ctx, x, 214 - h, 168, h, 0, ['#d8b27a', '#cf8f6c', '#b9b795', '#e0c79a'][(i + 8) % 4]!); for (let r = 0; r < 3; r++) for (const q of [24, 98]) box(ctx, x + q, 214 - h + 34 + r * 104, 44, 62, 2, '#6e7f80'); } road(ctx, v, 206); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; oldCar(ctx, 0, 252 + Math.sin(t * 14) * 1, 1.24, () => {
        person(ctx, { ...extra(2), x: -206, y: -78, h: 260, sit: true, face: 1, t }); person(ctx, { ...extra(0), x: -110, y: -78, h: 272, sit: true, face: 1, near: [lerp(20, 32, ramp(t, 2.2, 2.6)), lerp(-20, -34, ramp(t, 2.2, 2.6))], sing: talk(t, 2.4, 3.8, 7), smile: lerp(-0.4, -0.8, ramp(t, 5, 5.4)), t });
        person(ctx, { ...LOOKS.father, x: 128, y: -82, h: 272, sit: true, face: 1, near: [21, -30], smile: ramp(t, 6, 6.6), t }); const turn = Math.abs(lerp(-1, 1, ramp(t, 3.2, 3.6))); person(ctx, { ...LOOKS.kid3, x: 42, y: -106, h: 156, face: t < 3.4 ? 1 : -1, turn, near: [lerp(12, 24, ramp(t, 4, 4.4)), lerp(-40, -74, ramp(t, 4, 4.4))], sing: talk(t, 4.1, 6, 7), t });
      });
    },
  },
  {
    id: 'book', age: 9, dur: 8.8, caption: '言い合った相手を書き、勝つと丸。\n丸のない三つは、全部祖母だった。', enter: [0, 420],
    sky: PAPER, ground: PAPER, groundY: 400, ink: PENCIL, width: 7,
    line: (t, v) => row(v, 178, [[-190, 112 * ramp(t, 5.4, 6.2), 34 * ramp(t, 5.4, 6.2)]]),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; page(ctx, v, 84, 178); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const names = ['ギュル', 'おばあちゃん', '先生', 'おばあちゃん', 'ギュル', 'おばあちゃん'];
      for (const [i, n] of names.entries()) { const y = -352 + i * 84; const at = 0.9 + i * 0.6; write(ctx, `${3 + i}月`, -390, y, 32, '#7d7468'); write(ctx, n, -272, y, n.length > 5 ? 38 : 46); if (n !== 'おばあちゃん') circled(ctx, -272 + n.length * 23, y, 40 + n.length * 24, 35, ramp(t, at, at + 0.35), PENCIL, 6); }
      write(ctx, '9月', -390, 146, 32, '#7d7468'); write(ctx, '先生', -238, 146, 46); const k = ramp(t, 5.4, 6.2); const g = Math.PI / 2 - k * Math.PI * 2; const x = lerp(-60, -190 + Math.cos(g) * 112, ramp(t, 4.9, 5.4)); const y = 144 + Math.sin(g) * 34; finger(ctx, x + 6, y, 1.25, LOOKS.kid9.skin, RED, 1.05, true);
      // Who is meant sits at the edge of the page, and has not lost yet.
      person(ctx, { ...LOOKS.gran, x: 268, y: 330, h: 640, sit: true, face: -1, near: [9, -28], far: [22, -14], nod: -0.05, smile: ramp(t, 6.8, 7.4), t });
    },
  },
  {
    id: 'bridge', age: 12, dur: 8.8, caption: '', silent: '海峡に、はじめての橋。まん中で、母と言い合う',
    sky: '#9ccfd0', ground: STRAIT, groundY: 176, ink: PENCIL, width: 8, glow: { x: 340, y: -260, r: 560, colour: '#fff3cf', a: 0.7 }, line: (_, v) => row(v, 122),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; shore(ctx, v, 178, '#6c9a86', 1.3); sea(ctx, v, 174, 1000, STRAIT, t); ctx.strokeStyle = '#dfe6de'; ctx.lineWidth = 7; const T = v.hw > 600 ? 520 : 360; const f = (x: number) => (Math.abs(x) < T ? -366 + 420 * (1 - (x / T) ** 2) : -366 + (Math.abs(x) - T) * 0.9); ctx.beginPath(); for (let x = -wide(v); x <= wide(v); x += 12) ctx.lineTo(x, Math.min(122, f(x))); ctx.stroke(); ctx.lineWidth = 2.5; for (let x = -wide(v); x < wide(v); x += 44) { ctx.beginPath(); ctx.moveTo(x, Math.min(122, f(x))); ctx.lineTo(x, 122); ctx.stroke(); }
      for (const s of [-1, 1]) for (const q of [-17, 17]) box(ctx, s * T + q - 7, -380, 14, 660, 2, '#c3cec8'); for (const s of [-1, 1]) for (const y of [-376, -200]) box(ctx, s * T - 24, y, 48, 12, 1, '#c3cec8'); box(ctx, -wide(v), 122, wide(v) * 2, 30, 0, '#aebbb5');
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; for (let i = 0; i < 22; i++) { const x = -v.hw - 60 + ((i * 97 + t * (i % 2 ? 12 : -12) + 4000) % (v.hw * 2 + 120)); if (Math.abs(x) < 190) continue; const w = extra(i); person(ctx, { ...w, x, y: 122, h: 142 + rand(i) * 26, face: i % 2 ? 1 : -1, walk: t * 3 + i, going: 0.4, t }); }
      // Her mother has had enough and turns back. She has her by the hand and does not move from the spot.
      const tug = amid(t, 3.3, 5.7, 0.4); const heave = Math.sin(t * 5.2) * tug; const gone = amid(t, 3.1, 5.9, 0.3); const back = t > 3.25 && t < 6.05; const mx = 92 + gone * 26 + heave * 7;
      person(ctx, { ...LOOKS.kid12, x: -76 + heave * 5, y: 132, h: 330, face: 1, near: from(from([12, -44], [30, -72 - Math.sin(t * 6) * 2], amid(t, 2, 3, 0.3)), [35, -46], tug), far: from([9, -42], [33, -43], tug), lean: -0.24 * tug - heave * 0.05, rise: 1 - 0.16 * tug, nod: -0.08, sing: Math.max(talk(t, 2.2, 3.6), talk(t, 4.4, 5.6), talk(t, 6.6, 7.8)), smile: -0.5, t });
      person(ctx, { ...LOOKS.mother, x: mx, y: 132, h: 376, face: back ? 1 : -1, turn: Math.max(0.35, Math.abs(gone * 2 - 1)), near: back ? from([4, -44], [-(mx - 38) / 3.76, -41], tug) : from([12, -44], [27, -40 + Math.sin(t * 8) * 3], ramp(t, 6.2, 6.6)), far: back ? [9, -44] : [8, -42], lean: back ? 0.16 * tug + heave * 0.05 : 0.08 * ramp(t, 6.2, 6.6), nod: 0.1, sing: Math.max(talk(t, 3.4, 4.4), talk(t, 6.2, 7.2)), smile: -0.6, t });
    },
  },
  {
    id: 'white', age: 16, dur: 9, caption: '5月1日、兄が帰らない。\n祖母と朝まで、小声で言い合った。', enter: [0, 0],
    sky: '#4b4a5c', ground: '#7a4838', groundY: 214, ink: CHALK, width: 7, line: (_, v) => row(v, 20),
    gap: (t) => [0.5, 0.13 * ramp(t, 5.8, 7)],
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; kitchen(ctx, v, 214, '#5a566a', `rgb(${Math.round(lerp(18, 128, ramp(t, 5, 8.6)))},${Math.round(lerp(26, 150, ramp(t, 5, 8.6)))},${Math.round(lerp(48, 170, ramp(t, 5, 8.6)))})`, 1); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; stool(ctx, -210, 156); stool(ctx, 214, 156); const low = { tone: NIGHT, dim: 0.16 } as const;
      person(ctx, { ...LOOKS.mother, ...low, x: -384, y: 236, h: 380, face: 1, near: [15, -50], far: [14, -48], nod: 0.12, smile: -0.5, t }); box(ctx, -360, 28, 66, 10, 5, '#b9c2c8'); disc(ctx, -327, 26, 7, '#59616a');
      person(ctx, { ...LOOKS.teen, ...low, x: -210, y: 154, h: 394, sit: true, face: 1, near: [27, -24], far: [22, -24], lean: 0.1, nod: 0.05, sing: Math.max(talk(t, 1.8, 2.8, 7), talk(t, 3.8, 4.7, 7), talk(t, 7.6, 8.4, 7)) * 0.5, smile: -0.4, t });
      person(ctx, { ...LOOKS.gran, ...low, x: 214, y: 154, h: 392, sit: true, face: -1, near: [27, -24], far: [22, -24], lean: 0.1, nod: 0.05, sing: Math.max(talk(t, 2.8, 3.7, 7), talk(t, 4.8, 5.4, 7), talk(t, 6.8, 7.5, 7)) * 0.5, smile: -0.4, t });
      const home = trip(t, [6.6, 8.2], [640, 352], 392, 13.5); if (t > 6.4) { person(ctx, { ...LOOKS.kemal, ...low, look: { ...LOOKS.kemal.look, beard: undefined }, x: home.x, walk: home.walk, going: home.going, y: 252, h: 392, face: -1, near: [6, -42], nod: 0.2, smile: -0.4, t }); const f = foot(home.walk, 13.5 * home.going, 5 * home.going); ctx.fillStyle = '#c08a66'; ctx.beginPath(); ctx.ellipse(home.x - (f.x + lerp(3.4, 1.2, home.going) + 2.4) * 3.92, 252 - (2 + f.up) * 3.92, 23, 10, 0, 0, 7); ctx.fill(); }
      tableAt(ctx, 72, 200, 236); for (const x of [-96, 90]) { poly(ctx, [[x - 11, 40], [x + 11, 40], [x + 7, 70], [x - 7, 70]], '#b5573a'); box(ctx, x - 18, 68, 36, 5, 2, CHALK); }
    },
  },
  {
    id: 'fire', age: 18, dur: 8.6, caption: '沖で、油の船が燃える。学生が言う。\n「灯油の缶で、五百万杯くらいです」', enter: [420, 0],
    sky: '#5b4250', ground: '#4c4248', groundY: 160, ink: CHALK, width: 7, glow: { x: 250, y: -40, r: 620, colour: '#ff9a3c', a: 0.75 }, line: (_, v) => row(v, 160),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; for (let i = 0; i < 16; i++) { const k = (t * 0.06 + i / 16) % 1; disc(ctx, 250 - k * 760 + Math.sin(i * 3) * 30, -110 - k * 330 - rand(i) * 40, 40 + k * 150, `rgba(38,28,38,${0.55 * (1 - k * 0.6)})`); }
      box(ctx, -wide(v), 26, wide(v) * 2, 150, 0, '#4a3b4c'); for (let i = 0; i < 24; i++) box(ctx, 130 + rand(i) * 250, 34 + rand(i + 9) * 110, 30 + rand(i + 4) * 70, 4, 2, 'rgba(255,164,76,0.75)');
      for (let i = 0; i < 9; i++) { const x = 170 + i * 21; const h = 90 + Math.sin(t * 7 + i * 1.9) * 34 + (i === 4 ? 70 : 0); poly(ctx, [[x - 22, 6], [x - 12, -h * 0.5], [x + Math.sin(t * 5 + i) * 9, -h], [x + 14, -h * 0.45], [x + 22, 6]], i % 2 ? '#ff8a2e' : '#ffc14d'); } poly(ctx, [[96, 2], [410, 6], [386, 36], [128, 36]], '#1d1a24'); box(ctx, 126, -36, 44, 40, 2, '#1d1a24');
      road(ctx, v, 168, '#4c4248');
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const low = { tone: '#2a1c2c', dim: 0.2, lit: 1 } as const; const hear = ramp(t, 4.6, 5);
      for (let i = 0; i < 12; i++) { const x = -v.hw - 40 + i * 78; if (Math.abs(x + 60) < 190) continue; if (x > v.hw + 50) break; const w = extra(i + 3); person(ctx, { hold: () => { can(ctx, x + 26, 172, ['#6d7f58', '#a8553a', '#50697a'][i % 3]!); }, ...w, ...low, x, y: 224, h: 268 + rand(i) * 40, face: 1, nod: hear * -0.05, near: [9, -38], t }); }
      person(ctx, { hold: () => { can(ctx, -112, 162, '#7c8a4e', 1.2); }, ...LOOKS.young, ...low, x: -150, y: 262, h: 384, face: 1, near: [10, -38], far: [lerp(12, 24, ramp(t, 1.9, 2.3)), lerp(-40, -60, ramp(t, 1.9, 2.3))], sing: talk(t, 2, 3.2, 8), smile: lerp(-0.2, -0.6, hear), t });
      person(ctx, { ...LOOKS.murat, ...low, x: 60, y: 262, h: 396, face: -1, near: [lerp(10, 22, ramp(t, 3.4, 3.8)), lerp(-38, -52, ramp(t, 3.4, 3.8))], nod: 0.03, sing: talk(t, 3.8, 5.6, 6) * 0.7, t }); can(ctx, 92, 168, '#50697a', 1.2);
    },
  },
  {
    id: 'about', age: 20, dur: 8.6, caption: 'どれが正しい時刻かと聞くと、\n「どれもだいたい」と時計屋は言う。',
    sky: '#c8a875', ground: '#8f5f42', groundY: 214, ink: PENCIL, width: 7,
    line: (t, v) => { const k = Math.max(0, Math.sin((t - 4.4) * 1.9)) * ramp(t, 4.4, 4.8); return row(v, 40, [[196, 116 * k]]); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; wall(ctx, v, '#c8a875', 214); clocks(ctx, t, 10 * 60 + 9); named(ctx, '眼鏡', 376, 4, ramp(t, 4, 4.4)); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const wipes = ramp(t, 3, 3.4) * (1 - ramp(t, 4.6, 5));
      person(ctx, { ...LOOKS.murat, x: 196, y: 262, h: 398, face: -1, near: [14, -52], far: [12, -50], nod: 0.12 - wipes * 0.05, sing: talk(t, 4.8, 6, 5) * 0.6, smile: 0.2, t }); box(ctx, 40, 78, 340, 20, 4, '#b5794c'); box(ctx, 56, 98, 308, 180, 0, '#7d4c33'); wallClock(ctx, 110, 50, 0.42, 700, t, '#54392c', true); disc(ctx, 176, 72, 13, '#e5bd62'); disc(ctx, 176, 72, 9, PAPER);
      // One clock after another, up on the wall, then her fist on his counter. She has gone two steps when she thinks of more.
      const off = trip(t, [5.6, 6.5], [-130, -290], 388, 13); const on = trip(t, [6.9, 7.6], [-290, -112], 388, 13); const out = t > 5.55 && t < 6.75; const w = t < 6.75 ? off : on;
      const up = amid(t, 1.9, 3.9, 0.25); const which = Math.floor((t - 1.9) / 0.7) % 3; const knock = Math.max(0, amid(t, 4.3, 5.2, 0.2), amid(t, 7.6, 9, 0.2));
      const hand = from(from([14, -46], ([[17, -104], [31, -88], [25, -98]] as const)[Math.max(0, which)]!, up), [31, -52 - Math.abs(Math.sin(t * 9)) * 9], knock);
      person(ctx, { ...LOOKS.young, x: w.x, walk: w.walk, going: w.going, y: 262, h: 388, face: out ? -1 : 1, near: out ? [6, -40] : hand, far: out ? undefined : [12, -44], lean: 0.05 + knock * 0.13, nod: -0.2 * up + 0.05 * knock, sing: Math.max(talk(t, 1.9, 4, 9), talk(t, 7.2, 8.4, 9)), smile: -0.4, t });
    },
  },
  {
    id: 'foot', age: 21, dur: 9, caption: '式で先に足をふむと、家で強い。\nにげる足を、兄がつかんだ。', enter: [0, 420],
    sky: '#d8cdb4', ground: '#8a6a58', groundY: 214, ink: PENCIL, width: 8, line: (t, v) => { const k = ramp(t, 6.9, 7.6); return row(v, 40, [[92, 118 * k]]); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; wall(ctx, v, '#d8cdb4', 214, '#8a6a58'); for (const x of [-420, 330]) { box(ctx, x, -350, 96, 210, 3, '#f3e8cc'); box(ctx, x + 10, -340, 76, 190, 0, '#a9cfcf'); } box(ctx, -34, -372, 68, 90, 3, '#8b5a3a'); box(ctx, -26, -364, 52, 74, 0, RED); disc(ctx, -2, -327, 13, CHALK); disc(ctx, 3, -327, 10, RED); named(ctx, 'ムラト', 92, -228, ramp(t, 6.8, 7.1)); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const st = ramp(t, 6.3, 6.45); const ow = ramp(t, 6.4, 6.6);
      person(ctx, { ...LOOKS.kemal, robe: '#3a4a63', x: 292, y: 150, h: 392, sit: true, face: -1, near: [18, lerp(-14, 4, ramp(t, 3, 3.6))], lean: lerp(0, 0.42, ramp(t, 3, 3.6)), nod: -0.1, t }); person(ctx, { ...LOOKS.murat, robe: '#3b3d4c', x: 92, y: 146, h: 394, sit: true, face: -1, near: [20, -18], far: [22, -20], nod: lerp(0.08, -0.12, ow), sing: ow * 0.8 * (1 - ramp(t, 7.2, 7.6)), smile: -0.3 * ow, t });
      person(ctx, { ...LOOKS.bride, x: -118, y: 146 - 12 * st, h: 388, sit: true, face: 1, near: [24, -20], far: [20, -20], lean: 0.05, nod: 0.1, sing: talk(t, 6.4, 7.4, 9), smile: lerp(-0.2, 1, st), t }); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2;
      person(ctx, { ...extra(6), robe: '#51606e', x: -318, y: 150, h: 384, sit: true, face: 1, near: [22, -24], sing: talk(t, 1.8, 3, 6) * 0.5, t }); box(ctx, -276, 10, 6, 66, 2, '#2a2a30'); disc(ctx, -273, 6, 9, '#59616a');
      box(ctx, -390, 78, 780, 20, 3, RED); box(ctx, -390, 92, 780, 190, 0, '#a8372a'); for (let i = 0; i < 13; i++) box(ctx, -372 + i * 61, 92, 9, 190, 0, 'rgba(60,10,20,0.2)'); box(ctx, -120, 66, 150, 13, 2, PAPER);
    },
  },
  {
    id: 'plate', age: 26, dur: 9, caption: '祖母が亡くなる。「静かだね」と母。\n何も言えず、皿を割った。', enter: [0, -420],
    sky: '#6f6a78', ground: '#7a4838', groundY: 214, ink: CHALK, width: 7,
    line: (t, v) => { const k = ramp(t, 2, 2.8) * (1 - ramp(t, 3.4, 4.2)); return row(v, 20, [[214, 124 * k]]); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; kitchen(ctx, v, 214, '#7c7686', '#8795a3', 0.8); named(ctx, 'おばあちゃん', 214, -104, ramp(t, 1.7, 2.1), CHALK, 33); const k = ramp(t, 3.2, 4); if (k > 0) { ctx.globalAlpha = a * k * 0.2; circled(ctx, 214, -104, 124, 124, 1, CHALK, 13); } },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; stool(ctx, 214, 156); tableAt(ctx, 72, 200, 236); const x = 90; poly(ctx, [[x - 11, 40], [x + 11, 40], [x + 7, 70], [x - 7, 70]], '#b5573a'); box(ctx, x - 18, 68, 36, 5, 2, CHALK);
      const fall = clamp01((t - 7) / 0.32); const drop = ramp(t, 6.8, 7);
      person(ctx, { ...LOOKS.midMother, hair: '#5d4c44', x: -376, y: 252, h: 374, face: 1, near: [13, -44], far: [12, -42], nod: 0.1, sing: talk(t, 4.2, 5, 5) * 0.4, smile: -0.4, t });
      person(ctx, { ...LOOKS.young, x: -236, y: 262, h: 392, face: 1, near: [lerp(22, 19, drop), lerp(-50, -42, drop)], far: [lerp(20, 16, drop), lerp(-50, -42, drop)], nod: 0.04, sing: t > 5.2 ? 0.3 : 0, smile: -0.3, t });
      if (fall < 1) { ctx.fillStyle = '#f4efe2'; ctx.beginPath(); ctx.ellipse(-146, lerp(60, 252, fall * fall), 40, 11, fall * 0.5, 0, 7); ctx.fill(); } else for (let i = 0; i < 11; i++) { const k = ease(clamp01((t - 7.32) / 0.35)); const q = rand(i) - 0.5; ctx.save(); ctx.translate(-146 + q * 230 * k, 258 + rand(i + 4) * 14 - Math.sin(k * Math.PI) * 46 * rand(i + 2)); ctx.rotate(rand(i + 7) * 6 * k); poly(ctx, [[-17, 5], [0, -9], [17, 3], [4, 9]], i % 2 ? '#f4efe2' : '#d8d0bd'); ctx.restore(); }
    },
  },
  {
    id: 'queue', age: 28, dur: 9, caption: '父の車を継ぐ。列に入れてもらえず、\n出口をふさいで弁当を食べた。',
    sky: '#cfd8cd', ground: '#6b686c', groundY: 160, ink: PENCIL, width: 7, line: (_, v) => row(v, 118),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; for (let i = -4; i < 5; i++) { box(ctx, i * 262, -420 + (i % 2) * 60, 254, 600, 0, ['#d9b684', '#c5a78c', '#b7bd9f'][(i + 6) % 3]!); for (let r = 0; r < 2; r++) for (const q of [30, 104, 178]) box(ctx, i * 262 + q, -350 + r * 130, 46, 76, 2, '#70828a'); } road(ctx, v, 128, '#6b686c'); for (const [i, x] of [470, 700, 930, -900].entries()) oldCar(ctx, x, 176, 0.62, undefined, ['#a8553a', '#4c6a8c', '#8b8453', '#6b5a77'][i]!); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; for (const [i, [x, h]] of ([[262, 366], [352, 384], [436, 356]] as const).entries()) person(ctx, { ...extra([4, 9, 7][i]!), cut: 'trousers', x, y: 214 + i * 8, h, face: -1, near: [i === 1 ? 24 : 7, i === 1 ? -62 : -44], far: [6, -44], nod: 0.04, sing: talk(t, 2.6 + i * 0.7, 4.2 + i * 0.8, 8), smile: -0.8, t });
      oldCar(ctx, -96, 246, 0.92); const bite = Math.max(0, Math.sin(t * 2.2)); person(ctx, { ...LOOKS.driver, x: 176, y: 104, h: 372, sit: true, chair: 22, face: -1, near: [lerp(17, 12, bite), lerp(-22, -44, bite)], far: [18, -18], nod: lerp(0.06, -0.02, bite), sing: bite > 0.8 ? 0.4 : 0, smile: 0.5, t }); box(ctx, 82, 26, 62, 24, 5, '#e5bd62'); box(ctx, 82, 20, 62, 8, 3, '#b9c2c8');
    },
  },
  {
    id: 'hanna', age: 30, dur: 8.8, caption: '北から来たハンナと、一時間。\nいちばん大きい丸。上着が一着、足りない。', enter: [0, 420],
    sky: '#b98a5c', ground: '#6b4634', groundY: 214, ink: CHALK, width: 9, line: (t, v) => row(v, 56, [[150, 172 * ramp(t, 5.2, 6.2)]]),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; wall(ctx, v, '#b98a5c', 214, '#6b4634'); box(ctx, -wide(v), -352, wide(v) * 2, 8, 0, '#4a3026'); for (let i = -7; i < 8; i++) jacket(ctx, i * 128 + 30, -326, 0.9, ['#5a3424', '#2f2a2c', '#8a4a2c', '#6e2f2a'][(i + 8) % 4]!, (rand(i + 9) - 0.5) * 0.06); named(ctx, 'ハンナ', 404, -60, ramp(t, 5, 5.3), CHALK); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const hers = Math.max(talk(t, 1.8, 3, 9), talk(t, 4, 5, 9)); const back = Math.max(talk(t, 2.8, 4.1, 9), talk(t, 4.8, 5.8, 9)); const pack = ramp(t, 6.4, 7);
      // No word in common, but one jacket, and each has a sleeve of it. Whoever talks pulls. In the end she lets go, and it goes into the bag.
      const pull = t < 5.3 ? Math.sin((t - 1.9) * 2.6) * ramp(t, 1.4, 1.9) * (1 + 0.25 * Math.sin(t * 13)) : 0; const free = ramp(t, 5.4, 5.7); const cx = lerp(-pull * 34, 92, free);
      person(ctx, { ...LOOKS.mid, look: { ...LOOKS.mid.look, lines: 0.1 }, hair: '#2a1a15', x: -152 - Math.max(0, pull) * 16, y: 262, h: 390, face: 1, near: from([(cx - 62 + 152) / 3.9, -62], [9, -46], free), far: from([(cx - 62 + 152) / 3.9, -57], [-8, -46], free), lean: -0.17 * pull * (1 - free), rise: 1 - 0.1 * Math.max(0, pull), sing: hers, smile: lerp(-0.3, 1, ramp(t, 5.8, 6.3)), t });
      person(ctx, { ...LOOKS.hanna, x: 150 + Math.max(0, -pull) * 16, y: 262, h: 392, face: -1, near: from([(150 - cx - 62) / 3.92, -62], [8, lerp(-52, -36, pack)], free), far: from([(150 - cx - 62) / 3.92, -57], [12, -44], free), lean: lerp(0.17 * pull, -0.12 * amid(t, 5.4, 5.7, 0.2) + pack * 0.14, free), rise: 1 - 0.1 * Math.max(0, -pull), sing: back, smile: ramp(t, 6.2, 6.8) * 0.7, t });
      if (pack < 1) { ctx.globalAlpha = a * (1 - pack); ctx.save(); ctx.translate(cx + pack * 60, 4 + pack * 70); ctx.rotate(-pull * 0.05 + free * 0.5); ctx.scale(1 - pack * 0.5, 1 - pack * 0.5); poly(ctx, [[-64, 8], [-60, 34], [-34, 26], [-36, 104], [36, 104], [34, 26], [60, 34], [64, 8], [26, -6], [10, 2], [-10, 2], [-26, -6]], '#2f2a2c'); ctx.strokeStyle = CHALK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 102); ctx.stroke(); ctx.restore(); ctx.globalAlpha = a; }
      // Her bag is large and square, and out of it hangs one sleeve more.
      box(ctx, 196, 120, 236, 150, 10, '#5f7fae'); for (let i = 0; i < 6; i++) box(ctx, 204 + i * 40, 120, 14, 150, 0, i % 2 ? '#e9e2d0' : '#c9452f'); for (let i = 0; i < 3; i++) box(ctx, 196, 140 + i * 44, 236, 9, 0, 'rgba(233,226,208,0.8)'); const s = ramp(t, 6.6, 7.4); poly(ctx, [[402, 122], [434, 122], [lerp(446, 470, s), lerp(128, 212, s)], [lerp(430, 440, s), lerp(130, 220, s)]], '#5a3424'); ctx.strokeStyle = '#4a3a34'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(314, 120, 44, Math.PI, 0); ctx.stroke(); box(ctx, -470, 96, 236, 20, 3, WOOD); box(ctx, -456, 116, 208, 170, 0, '#4a3026');
    },
  },
  {
    id: 'again', age: 34, dur: 8.6, caption: '四年たって、ハンナが金を返す。\n同じ名前に、二つめの丸。', enter: [0, -420],
    sky: '#f0c887', ground: STRAIT, groundY: 176, ink: PENCIL, width: 8, glow: { x: 260, y: -160, r: 560, colour: '#fff3cf', a: 0.8 }, line: (_, v) => row(v, 122),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; shore(ctx, v, 178, '#a07f5a', 1.2); sea(ctx, v, 174, 1000, STRAIT, t); ctx.strokeStyle = '#efe4cc'; const T = v.hw > 600 ? 560 : 400; const m = 760 - t * 62; ctx.lineWidth = 7; const f = (x: number) => -360 + 400 * (1 - ((x - m + 400) / T) ** 2); ctx.beginPath(); for (let x = -wide(v); x <= wide(v); x += 12) ctx.lineTo(x, Math.max(-560, Math.min(116, f(x)))); ctx.stroke(); ctx.lineWidth = 2.5; for (let i = -20; i < 40; i++) { const x = i * 44 + ((m + 8800) % 44); if (f(x) < -550) continue; ctx.beginPath(); ctx.moveTo(x, Math.min(116, f(x))); ctx.lineTo(x, 122); ctx.stroke(); } box(ctx, -wide(v), 122, wide(v) * 2, 34, 0, '#c9bba0'); },
    over: (ctx, t, a) => { ctx.globalAlpha = a; yellowBus(ctx, 0, 134, 0.98, { t, go: 1, hang: 'ring', inside: () => { for (let i = 0; i < 9; i++) { const x = -386 + (i % 5) * 104 + (i > 4 ? 46 : 0); person(ctx, { ...extra(i + 1), x, y: i > 4 ? -96 : -78, h: 268, sit: true, face: 1, sing: i === 3 ? talk(t, 2.4, 3.6, 7) : 0, nod: (i % 3) * 0.04, t }); } person(ctx, { ...LOOKS.mid, x: 236, y: -78, h: 300, sit: true, face: 1, near: [21, -31], far: [23, -34], lean: 0.12, sing: talk(t, 2, 4.4, 9), smile: 0.8, t }); ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(312, -176, 12, 38, 0.3, 0, 7); ctx.stroke(); } }); },
  },
  {
    id: 'pots', age: 36, dur: 8.8, caption: '', silent: '町じゅうが明かりを消す夜、だまっているだけでは足りず、鍋をたたく',
    sky: '#1d2a44', ground: '#1b2233', groundY: 300, ink: CHALK, width: 6, line: (_, v) => row(v, 40),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, 3000, 0, '#1d2a44'); const off = (x: number, y: number) => 1 - ramp(t, 1.4 + rand(x * 3 + y) * 0.9, 1.6 + rand(x * 3 + y) * 0.9);
      for (let i = -5; i < 6; i++) { const w = 236; const x = i * w; const h = 380 + (i % 2) * 70; box(ctx, x, -h, w - 8, 1200, 0, i % 2 ? '#2c3854' : '#27324c'); if (i === 0 || i === -1) continue; for (let r = 0; r < 5; r++) for (const q of [32, 134]) { const l = off(i + q, r); box(ctx, x + q, -h + 46 + r * 118, 62, 78, 2, l > 0.4 ? LAMP : '#141c2e'); const n = i * 7 + r * 3 + q; if (rand(n) > 0.45 && t > 4.4 + rand(n + 1) * 2.4) { const p = Math.abs(Math.sin(t * 9 + n)); person(ctx, { ...extra(Math.abs(n)), tone: NIGHT, dim: 0.35, x: x + q + 20, y: -h + 176 + r * 118, h: 104, face: 1, near: [20, -60 + p * 16], t }); pot(ctx, x + q + 50, -h + 116 + r * 118, 0.24); box(ctx, x + q - 4, -h + 122 + r * 118, 70, 60, 0, i % 2 ? '#2c3854' : '#27324c'); } } }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const on = 1 - ramp(t, 1.5, 1.7); box(ctx, -190, -270, 380, 400, 5, '#4a5878'); box(ctx, -174, -254, 348, 368, 0, on > 0.5 ? LAMP : '#121a2b'); ctx.save(); ctx.beginPath(); ctx.rect(-174, -254, 348, 368); ctx.clip(); const beat = ramp(t, 3, 3.3) * Math.abs(Math.sin(t * 8.4)); const up = ramp(t, 2.6, 3);
      person(ctx, { ...LOOKS.muratMid, x: 96, y: 296, h: 398, face: -1, near: [10, -44], nod: 0.04, tone: NIGHT, dim: 0.34 * (1 - on), t }); person(ctx, { hold: () => { spoon(ctx, -4, lerp(2, 62, beat), 0.9); }, ...LOOKS.mid, x: -84, y: 290, h: 392, face: 1, far: [lerp(12, 26, up), lerp(-44, -46, up)], near: [lerp(12, 19, up), lerp(-44, -76 + beat * 16, up)], sing: talk(t, 3.2, 8, 8), smile: 0.4, tone: NIGHT, dim: 0.2 * (1 - on), t }); if (up > 0.2) { pot(ctx, 30, 116, 0.96, -0.14 + beat * 0.06); } ctx.restore(); box(ctx, -200, 112, 400, 20, 2, '#5f6f92');
    },
  },
  {
    id: 'quiet', age: 38, dur: 9.4, caption: '地震。がれきの下の人と、九時間\n言い合いつづけた。三日、声が出ない。',
    sky: '#3a3f52', ground: '#4a4a55', groundY: 170, ink: CHALK, width: 7, glow: { x: 120, y: -200, r: 520, colour: LAMP, a: 0.4 }, line: (t, v) => { const k = ramp(t, 7.4, 8.4); return row(v, 178, [[-70, 74 * k, 62 * k]]); },
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; for (let i = 0; i < 4; i++) { const x = -560 + i * 370; ctx.save(); ctx.translate(x, 160); ctx.rotate([-0.1, 0.03, 0.14, -0.05][i]!); for (let r = 0; r < 4; r++) { box(ctx, -130, -r * 70 - 70, 260, 26, 0, '#6c6870'); box(ctx, -112, -r * 70 - 46, 224, 46, 0, '#4c4b58'); } ctx.restore(); } box(ctx, 118, -300, 6, 470, 1, '#8f8a80'); disc(ctx, 121, -304, 15, '#fff2c8'); for (const [i, x] of [-390, 270, 372, 466].entries()) person(ctx, { ...extra([4, 2, 7, 9][i]!), cloth: '#e5bd62', head: 'cap', x, y: 176, h: 250, face: x < 0 ? 1 : -1, tone: NIGHT, dim: 0.4, near: [13, -32], nod: 0.16, t: 0 }); rubble(ctx, v, 196, '#a39d98'); named(ctx, 'ネジラ', -70, 24, ramp(t, 7.2, 7.5), CHALK); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; person(ctx, { ...LOOKS.kemalMid, x: -250, y: 232, h: 372, face: 1, rise: 0.25, near: [22, -26], far: [18, -24], nod: 0.14, tone: NIGHT, dim: 0.18, t });
      // She lies with her ear on the slab.
      ctx.save(); ctx.translate(210, 206); ctx.rotate(-1.42); person(ctx, { ...LOOKS.mid, x: 0, y: 0, h: 372, face: 1, near: [26, -74], far: [22, -70], nod: 0.2, sing: talk(t, 1.8, 6.4, 6) * 0.9, tone: NIGHT, dim: 0.14, t }); ctx.restore(); rubble(ctx, v, 262, '#8f8a86', 5);
    },
  },
  {
    id: 'eleven', age: 46, dur: 8.8, caption: '立ちのきの裁判に勝つ。時計屋の時計は、\nバスの客が、ひざにのせて運んだ。',
    sky: '#c9dccf', ground: '#6b686c', groundY: 190, ink: PENCIL, width: 7, line: (_, v) => row(v, 196),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; for (let i = -5; i < 7; i++) { const x = i * 214 - ((t * 20) % 214); box(ctx, x, -300 - (i % 3) * 50, 206, 520, 0, ['#d9b684', '#cf9a78', '#b7bd9f', '#e3cfa2'][(i + 8) % 4]!); for (const q of [26, 122]) for (let r = 0; r < 3; r++) box(ctx, x + q, -250 + r * 128, 52, 78, 2, '#728690'); } road(ctx, v, 196, '#6b686c'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const din = ramp(t, 3.4, 3.8); yellowBus(ctx, 0, 256, 1.1, { t, go: 0.6 * (1 - ramp(t, 2.6, 3.2)), hang: 'ring', inside: () => {
        for (let i = 0; i < 5; i++) { const x = -372 + i * 104; person(ctx, { ...extra(i + 5), x, y: -84, h: 276, sit: true, face: 1, near: [14, -26], far: [16, -26], nod: 0.06 + din * 0.1 * Math.sin(t * 9 + i), smile: 0.5, t }); wallClock(ctx, x + 34 + Math.sin(t * 40 + i) * 1.2 * din, -196, 0.56, 720 + (i - 2) * 2, t * (1 + din), ['#6d4430', '#8b5a3a', '#54392c', '#a06a3f', '#6d4430'][i]!); }
        person(ctx, { ...LOOKS.mid, x: 246, y: -78, h: 300, sit: true, face: 1, near: [21, -31], far: [23, -34], sing: talk(t, 4.4, 8, 9), smile: 0.6, t });
      } }); if (din) for (let i = 0; i < 5; i++) { const q = (t * 1.6 + i * 0.37) % 1; ctx.globalAlpha = a * din * (1 - q); ctx.strokeStyle = '#8a5a14'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-380 + i * 114, -134, 20 + q * 54, -2.3, -0.8); ctx.stroke(); } ctx.globalAlpha = a;
    },
  },
  {
    id: 'ship', age: 57, dur: 8.8, caption: '口をきかない兄弟を会わせる。\n汽笛を鳴らした船のほうを、しかった。', enter: [0, 420],
    sky: '#b7c6cf', ground: STRAIT, groundY: 90, ink: CHALK, width: 7, glow: { x: -360, y: -60, r: 560, colour: '#ffe0b0', a: 0.7 }, line: (_, v) => row(v, 176),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; shore(ctx, v, 34, '#7f9a94', 1.1); sea(ctx, v, 30, 160, STRAIT, t, 'rgba(255,236,206,0.45)'); bigShip(ctx, lerp(900, -120, clamp01((t - 2.6) / 7)), 70, 0.84); for (const s of [4, 4.7, 5.4]) { const q = (t - s) / 1; if (q > 0 && q < 1) { ctx.globalAlpha = a * (1 - q); disc(ctx, lerp(900, -120, clamp01((t - 2.6) / 7)) + 352 + q * 40, -300 - q * 90, 24 + q * 46, '#f4efe2'); } } ctx.globalAlpha = a; box(ctx, -wide(v), 184, wide(v) * 2, 1000, 0, '#a08f7c'); },
    over: (ctx, t, a) => {
      // At the horn both brothers do the same thing with their hands. Only she answers it.
      const horn = amid(t, 4, 6.3, 0.2);
      ctx.globalAlpha = a; const bob = Math.sin(t * 1.4) * 5; ctx.save(); ctx.translate(0, bob); person(ctx, { ...LOOKS.fisher, x: 196, y: 150, h: 300, sit: true, face: t < 3.3 ? 1 : -1, near: from([16, -14], [5, -52], horn), far: from([16, -16], [10, -50], horn), shut: horn, lean: horn * 0.12, nod: 0.02 + horn * 0.2, t }); poly(ctx, [[84, 118], [330, 118], [296, 168], [120, 168]], '#b5503a'); box(ctx, 80, 112, 254, 11, 4, CHALK); ctx.restore();
      const says = talk(t, 3.4, 5.2, 4) * 0.7; person(ctx, { ...LOOKS.boardMan, x: 10, y: 240, h: 372, face: 1, near: from(from([13, -46], [16, -78], amid(t, 3.3, 3.9, 0.25)), [5, -88], horn), far: from([12, -44], [10, -86], horn), shut: horn, rise: 1 - 0.3 * horn, lean: 0.08 + horn * 0.12, nod: horn * 0.2, sing: says * (1 - horn), t }); const k = ramp(t, 5.1, 5.4); const step = trip(t, [4.7, 5.4], [-196, -118], 384, 13); const fist = Math.sin(t * 11);
      person(ctx, { ...LOOKS.late, ...step, y: 262, h: 384, face: 1, near: [lerp(10, 22 + fist * 3, k), lerp(-44, -104 + fist * 4, k)], far: [lerp(9, -7, k), lerp(-44, -47, k)], grip: k, lean: k * (0.08 + fist * 0.03), nod: lerp(0.02, -0.2, k), sing: talk(t, 5.7, 8.4, 9), smile: lerp(0.3, -0.6, k), t });
    },
  },
  {
    id: 'elif', age: 58, dur: 8.6, caption: '孫のエリフが、勝ったのに\n丸がないと言う。自分でつけた。', enter: [0, -420],
    sky: '#cdb58c', ground: '#8f5f42', groundY: 214, ink: PENCIL, width: 7, line: (t, v) => row(v, 60, [[128, 96 * ramp(t, 5.6, 6.6)]]),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; wall(ctx, v, '#cdb58c', 214); for (const [i, x] of [-420, -290, -160, 260, 390].entries()) wallClock(ctx, x, -300, 0.9, 16 * 60 + 4 + i, t, i % 2 ? '#8b5a3a' : '#54392c'); box(ctx, -64, -350, 200, 170, 3, '#f3e8cc'); box(ctx, -54, -340, 180, 150, 0, '#a9cfcf'); named(ctx, 'エリフ', 296, -36, ramp(t, 5.3, 5.6)); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; stool(ctx, -170, 156); stool(ctx, 128, 120, 120); person(ctx, { ...LOOKS.late, x: -170, y: 154, h: 390, sit: true, chair: 20, face: 1, near: [lerp(26, 20, ramp(t, 4, 4.4)), lerp(-24, -40, ramp(t, 4, 4.4))], far: [20, -22], nod: 0.1, sing: talk(t, 4, 5.2, 7), smile: ramp(t, 6.8, 7.4), t });
      const w = ramp(t, 5.4, 5.7); person(ctx, { ...LOOKS.elif6, x: 128, y: 118, h: 286, sit: true, face: -1, near: [27, lerp(-18, -20 + Math.sin(t * 9) * 1.4, w)], far: [20, -18], lean: 0.12, nod: 0.12, sing: talk(t, 2, 3.8, 7), smile: ramp(t, 6.6, 7), t }); tableAt(ctx, 72, 190, 236); poly(ctx, [[-86, 70], [-60, 58], [18, 58], [22, 66], [30, 58], [104, 58], [124, 70]], PAPER); box(ctx, -88, 68, 214, 7, 1, '#3a4a63');
    },
  },
  {
    id: 'twice', age: 66, dur: 9, caption: '左の耳が、もう聞こえていない。\n左から何か来ると、兄が二回たたく。',
    sky: '#c7d3cf', ground: '#66646a', groundY: 190, ink: PENCIL, width: 7, line: (_, v) => row(v, 176),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; for (let i = -6; i < 8; i++) { const x = i * 200 + ((t * 60) % 200); box(ctx, x, -330 - (i % 3) * 44, 192, 540, 0, ['#c9a984', '#b7bd9f', '#d6bd98'][(i + 9) % 3]!); for (const q of [24, 112]) for (let r = 0; r < 3; r++) box(ctx, x + q, -280 + r * 130, 52, 80, 2, '#728690'); } road(ctx, v, 176, '#66646a'); },
    over: (ctx, t, a) => {
      const hit = Math.max(0, ...[3.6, 4.0].map((s) => 1 - Math.abs(t - s) / 0.14)); ctx.globalAlpha = a;
      yellowBus(ctx, 0, 232, 1.06, { t, go: 1, way: -1, dents: true, hang: 'ring', mirror: false, inside: () => {
        person(ctx, { ...LOOKS.kemalOld, look: { ...LOOKS.kemalOld.look, lines: 0.75 }, x: 72, y: -84, h: 296, sit: true, face: 1, near: [lerp(27, 34, hit), -37], nod: lerp(0, 0.05, hit), t }); box(ctx, 164, -240, 24, 130, 9, '#5d6f7c');
        person(ctx, { ...LOOKS.late, hair: '#b3aaa0', x: 236, y: -78, h: 300, sit: true, face: 1, near: [21, -31], far: [23, -34], nod: lerp(0, -0.05, ramp(t, 4.4, 4.6)), sing: talk(t, 4.5, 5.6, 6), smile: -0.2, t }); ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(312, -176, 12, 38, 0.3, 0, 7); ctx.stroke();
      } });
      const x = lerp(900, -1100, clamp01((t - 2.4) / 3.6)); ctx.save(); ctx.translate(x, 292); for (const w of [-62, 62]) { disc(ctx, w, -26, 30, '#201c20'); disc(ctx, w, -26, 13, '#cfc8ba'); } poly(ctx, [[-74, -34], [-40, -78], [40, -70], [72, -32]], '#3f6f8f'); person(ctx, { ...extra(8), cut: 'trousers', x: 18, y: -66, h: 200, sit: true, face: -1, near: [24, -26], t }); ctx.restore();
    },
  },
  {
    id: 'room', age: 69, dur: 9, caption: '「車でなければよい」と役所。\n夫が時計を掛けて、部屋にした。', enter: [0, 420],
    sky: '#a9cfcf', ground: '#8a8078', groundY: 190, ink: PENCIL, width: 7, line: (_, v) => row(v, 212),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; box(ctx, -wide(v), -v.hh - 420, wide(v) * 2, 3000, 0, '#a9cfcf'); sea(ctx, v, 60, 60, STRAIT, 0); shore(ctx, v, 64, '#7f9a94', 0.9); for (const [x, w, h, c] of [[-1000, 380, 560, '#cf9a78'], [-610, 210, 480, '#d9b684'], [360, 260, 500, '#b7bd9f'], [628, 420, 600, '#d6bd98']] as const) { box(ctx, x, 212 - h, w, h, 0, c); for (let r = 0; r < 3; r++) for (let q = 24; q < w - 60; q += 92) box(ctx, x + q, 246 - h + r * 124, 52, 78, 2, '#728690'); } road(ctx, v, 212, '#8a8078'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; yellowBus(ctx, 10, 250, 0.92, { t, dents: true, hang: t > 5.4 ? 'clock' : 'ring', inside: () => { person(ctx, { ...LOOKS.old, x: 180, y: -78, h: 294, sit: true, face: 1, near: [18, -30], far: [16, -28], sing: talk(t, 2, 4, 8), smile: 0.6, t }); } });
      const n = Math.min(16, Math.floor(ramp(t, 1.6, 4) * 16)); for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(156 + (i % 8) * 27, 130 + Math.floor(i / 8) * 40); ctx.rotate((rand(i) - 0.5) * 0.4); box(ctx, -12, -17, 25, 34, 1, PAPER); box(ctx, -8, -11, 17, 4, 0, RED); box(ctx, -8, -3, 13, 3, 0, '#8f8a80'); ctx.restore(); }
      const go = trip(t, [3.6, 4.9], [-620, -396], 372, 13); person(ctx, { hold: () => { if (t < 5.4) wallClock(ctx, go.x + lerp(66, 112, ramp(t, 5, 5.4)), lerp(56, -30, ramp(t, 5, 5.4)), 0.46, 604, t); }, ...LOOKS.muratOld, look: { ...LOOKS.muratOld.look, lines: 0.8 }, x: go.x, walk: go.walk, going: go.going, y: 262, h: 372, face: 1, near: [lerp(18, 30, ramp(t, 5, 5.4)), lerp(-52, -78, ramp(t, 5, 5.4))], far: [16, -50], smile: 0.5, t });
    },
  },
  {
    id: 'hears', age: 70, dur: 8.6, caption: '夫が、妻の耳の機械を入れてみる。\nはじめて、妻の声が全部聞こえた。',
    sky: '#cdb58c', ground: '#8f5f42', groundY: 214, ink: PENCIL, width: 7, line: (_, v) => row(v, 60),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; wall(ctx, v, '#cdb58c', 214); const n = v.hw > 600 ? 9 : 7; for (let i = 0; i < n; i++) wallClock(ctx, (i - (n - 1) / 2) * 136, i % 2 ? -330 : -290, 0.9, 11 * 60 + i, t, ['#6d4430', '#8b5a3a', '#54392c'][i % 3]!); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; stool(ctx, 160, 156); const put = ramp(t, 1.8, 2.3) * (1 - ramp(t, 3, 3.4)); const off = ramp(t, 7.4, 7.9); person(ctx, { ...LOOKS.muratOld, x: 160, y: 154, h: 396, sit: true, chair: 20, face: -1, near: [lerp(20, -1, Math.max(put, off)), lerp(-24, -56, Math.max(put, off))], far: [22, -23], nod: lerp(0.08, -0.05, ramp(t, 3.2, 3.6)), smile: 0, t }); tableAt(ctx, 72, 60, 236); box(ctx, -20, 58, 44, 14, 4, '#3a4a63'); disc(ctx, 40, 66, 7, '#e5bd62');
      person(ctx, { ...LOOKS.old, x: -210, y: 262, h: 380, face: 1, near: [lerp(16, 28, Math.sin(t * 2.6) * 0.5 + 0.5), lerp(-50, -70, Math.sin(t * 2.6) * 0.5 + 0.5)], far: [13, -44], sing: talk(t, 1.2, 8.6, 9), smile: 0.1, t });
      for (let i = 0; i < 4; i++) { const q = (t * 0.8 + i / 4) % 1; ctx.globalAlpha = a * (1 - q); ctx.strokeStyle = RED; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(-186, -78, 46 + q * 200, -0.42, 0.42); ctx.stroke(); } ctx.globalAlpha = a;
    },
  },
  {
    id: 'drive', age: 71, dur: 9.6, caption: '孫の運転に「右が掘れてる」。\n言い合いのとちゅうに、亡くなった。',
    sky: '#dcd9c6', ground: '#66646a', groundY: 190, ink: PENCIL, width: 7, line: (_, v) => row(v, -30),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; shore(ctx, v, 40, '#a9b5a4', 1.1); sea(ctx, v, 38, 150, '#4b8788', t); for (const [x, s] of [[-300, 0.11], [60, 0.1], [690, 0.12]] as const) bigShip(ctx, x, 50, s); passing(ctx, v, 190, t * 110); road(ctx, v, 190, '#66646a'); },
    over: (ctx, t, a) => { ctx.globalAlpha = a; const gone = ramp(t, 6.6, 7.8); yellowBus(ctx, -20, 246, 1.14, { t, go: 1, dents: true, hang: 'clock', inside: () => lastRide(ctx, t, { head: gone, points: Math.max(ramp(t, 1.5, 1.8) * (1 - ramp(t, 3, 3.3)), ramp(t, 3.8, 4.1) * (1 - ramp(t, 5.9, 6.6))), talks: Math.max(talk(t, 1.6, 3, 7), talk(t, 3.9, 6.1, 7)), elif: { sing: Math.max(talk(t, 3, 3.9, 7), talk(t, 7.4, 8.6, 6)), t } }) }); },
  },
  {
    id: 'knock', age: 71, dur: 9.4, caption: '左からは、何も来ていなかった。\n兄が、座席を二回たたく。', enter: [0, 0],
    sky: '#dcd9c6', ground: '#66646a', groundY: 190, ink: PENCIL, width: 7, line: (_, v) => row(v, -30),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; shore(ctx, v, 40, '#a9b5a4', 1.1); sea(ctx, v, 38, 150, '#4b8788', t); passing(ctx, v, 190, 1056 + t * 96); road(ctx, v, 190, '#66646a'); },
    over: (ctx, t, a) => { ctx.globalAlpha = a; yellowBus(ctx, -20, 246, 1.14, { t, go: 0.8, dents: true, hang: 'clock', inside: () => lastRide(ctx, t, { head: 1, elif: { sing: talk(t, 6.4, 7.3, 6), t }, kemal: { near: [lerp(16, 30, ramp(t, 1.6, 2.2)), lerp(-12, -36, ramp(t, 1.6, 2.2))], t } }) }); },
  },
  {
    id: 'end', dur: 7.6, caption: '', ...HOME, enter: [0, -420], ink: PENCIL, width: 6, line: (_, v) => row(v, 158),
    under: homeUnder,
    over: (ctx, t, a) => { ctx.globalAlpha = a; for (const x of [-330, -20, 300]) { stop(ctx, x, 162); } yellowBus(ctx, lerp(-460, 300, clamp01((t - 0.6) / 7.4)), 206, 0.36, { t, go: 0.8, dents: true, hang: 'clock', inside: () => { person(ctx, { ...LOOKS.elif, x: 250, y: -84, h: 292, sit: true, face: 1, near: [21, -30], t }); person(ctx, { ...LOOKS.kemalOld, x: 72, y: -84, h: 296, sit: true, face: 1, t }); person(ctx, { ...LOOKS.muratOld, x: -60, y: -84, h: 296, sit: true, face: 1, t }); } }); },
  },
];

/** Nine beats, two and two and two and three, as people there dance; it stops where nobody can say anything. */
const A = 220;
const hz = (semis: number) => A * 2 ** (semis / 12);
const BEAT = 0.2;
function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const at = (id: string) => starts[shots.findIndex((s) => s.id === id)]!;
  const long = (id: string) => shots.find((s) => s.id === id)!.dur;
  const inside = (t: number, ...ids: string[]) => ids.some((id) => t >= at(id) && t < at(id) + long(id));
  const notes: Note[] = [];
  const sing = (id: string, tune: readonly (readonly [s: number, semis: number])[], gain = 0.12, len = 0.9) => tune.forEach(([s, n]) => notes.push({ at: at(id) + s, kind: 'pluck', hz: hz(n), len, gain }));
  const hum = (id: string, tune: readonly (readonly [s: number, semis: number, len: number])[], gain = 0.055) => tune.forEach(([s, n, len]) => notes.push({ at: at(id) + s, kind: 'hum', hz: hz(n), len, gain }));
  const hit = (id: string, times: readonly number[], f = 190, gain = 0.12) => times.forEach((s) => notes.push({ at: at(id) + s, kind: 'knock', hz: f, len: 0.09, gain }));
  /** She says something, somebody answers: the same four notes up, and down again. */
  const argue = (id: string, s: number, n: number, gain = 0.09) => { for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) notes.push({ at: at(id) + s + i * 0.8 + j * 0.13, kind: 'pluck', hz: hz(i % 2 ? [12, 10, 8, 7][j]! - 12 : [7, 8, 11, 12][j]! + 0), len: 0.3, gain }); };
  /** A circle: once round and home. */
  const round = (id: string, s: number) => sing(id, [[s, 12], [s + 0.14, 16], [s + 0.28, 19], [s + 0.42, 24]], 0.12, 1.2);
  const bells = (id: string, s: number, n: number) => { for (let i = 0; i < n; i++) notes.push({ at: at(id) + s + i * 0.31 + (i % 3) * 0.05, kind: 'bell', hz: hz([12, 16, 11, 19, 14][i % 5]!), len: 1.6, gain: 0.03 }); };
  hum('title', [[1.2, 0, 1.6], [3, 1, 1], [4.2, 4, 1.4]]); sing('born', [[4.6, 7], [5, 8], [5.4, 11], [6, 12]]); argue('enough', 2.4, 4);
  [0.9, 1.9, 2.4, 3.4].forEach((s) => sing('book', [[s, 12], [s + 0.12, 16]], 0.08, 0.5)); round('book', 5.4); sing('book', [[7, 0], [7.4, 1], [7.8, 0]], 0.1);
  argue('bridge', 2.2, 7); hum('white', [[2, 0, 2], [4.4, 1, 2], [6.8, 0, 1.8]], 0.05); hum('fire', [[1.6, -12, 2.6], [4.6, -11, 2.6]], 0.06); sing('fire', [[3.8, 12], [4.3, 11], [5, 8]], 0.09);
  argue('about', 1.9, 3); bells('about', 5, 6); argue('foot', 2, 2); hit('foot', [6.3], 130, 0.2); round('foot', 6.9);
  hum('plate', [[2, 12, 1], [3.4, 11, 1.4], [5.2, 8, 1.4]], 0.05); [0, 0.05, 0.11, 0.2].forEach((d, i) => notes.push({ at: at('plate') + 7.32 + d, kind: 'pip', hz: 1900 + i * 420, len: 0.05, gain: 0.04 }));
  argue('queue', 2.6, 4); argue('hanna', 1.8, 5); round('hanna', 5.3); sing('hanna', [[7, 7], [7.3, 6], [7.6, 5]], 0.1); round('again', 4.6); round('again', 5.6);
  for (let i = 0; i < 26; i++) { const s = 3.2 + i * 0.187 * 2; if (s > 8.2) break; hit('pots', [s], 520, 0.05); if (i > 5) hit('pots', [s + 0.09 + (i % 3) * 0.05], 390 + (i % 4) * 60, 0.03); }
  hum('quiet', [[2, -12, 2], [6.2, -12, 1.4]], 0.05); hit('quiet', [5.3], 900, 0.07); round('quiet', 7.5); bells('eleven', 3.5, 14); sing('eleven', [[1.6, 12], [1.9, 16], [2.2, 19]]);
  [4, 4.7, 5.4].forEach((s) => notes.push({ at: at('ship') + s, kind: 'hum', hz: 74, len: 0.6, gain: 0.16 })); argue('ship', 5.9, 3); round('elif', 5.6);
  hit('twice', [3.6, 4]); sing('twice', [[4.5, 7], [4.75, 5], [5, 4]]); sing('room', [[2, 12], [2.4, 11], [2.8, 8], [3.2, 7], [5.6, 16], [6, 19], [6.4, 24]]); argue('hears', 1.6, 7, 0.07); argue('drive', 1.6, 5, 0.06);
  // The sixth stops in the middle, with her hand.
  sing('drive', [[5.6, 0], [5.73, -2]], 0.06, 0.3);
  // The two knocks, and the answer, on the same three notes as five years before.
  hit('knock', [4, 4.4]); sing('knock', [[6.4, 7], [6.65, 5], [6.9, 4]], 0.12, 1.6); sing('end', [[1.4, 12], [2.2, 16], [3, 19], [4.4, 24]], 0.12, 2); hum('end', [[1.4, 0, 2], [4.2, 4, 2]], 0.045);

  const bar = BEAT * 9; const bass = [0, 0, 5, 1] as const;
  for (let i = 0; 0.4 + i * bar < at('end') + 5.4; i++) {
    const t = 0.4 + i * bar; if (inside(t, 'white', 'fire', 'plate', 'quiet', 'knock') || inside(t + bar, 'plate', 'quiet', 'knock') || (inside(t, 'drive') && t > at('drive') + 4.6)) continue; const r = bass[i % 4]!;
    for (const [j, b] of [0, 2, 4, 6].entries()) notes.push({ at: t + b * BEAT, kind: 'pluck', hz: hz(r - 24 + (j === 3 ? 7 : 0)), len: 0.5, gain: j ? 0.05 : 0.085 });
    for (const b of [1, 3, 5, 7, 8]) notes.push({ at: t + b * BEAT, kind: 'pluck', hz: hz(r + [4, 7, 4, 7, 12][[1, 3, 5, 7, 8].indexOf(b)]! - 12), len: 0.3, gain: 0.03 }); notes.push({ at: t + 6 * BEAT, kind: 'knock', hz: 150, len: 0.06, gain: 0.05 });
  }
  return notes.filter((n) => n.at < at('end') + 7.4).toSorted((x, y) => x.at - y.at);
}

const SHORE = { sea: 0.7 } as const;
export const sevim: Film = {
  slug: 'sevim-arslan', title: 'セヴィムの71年', pitch: 'だれとでも言い合った人の一生。線は言い合いの帳面の鉛筆で、勝つと、相手のうしろで丸になります。', born: 1961,
  shots: withFaces(withNear(withMoves(shots, SEVIM_MOVES), SEVIM_NEAR), SEVIM_FACES), notes: score(),
  air: { title: SHORE, bridge: SHORE, fire: { sea: 0.6 }, again: SHORE, ship: SHORE, drive: { sea: 0.5 }, knock: { sea: 0.7 }, end: SHORE, white: { insects: 0.3 }, quiet: { insects: 0.4 } },
};
