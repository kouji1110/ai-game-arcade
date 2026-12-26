import { clamp01, ease, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { person } from './figures';
import { stairFeet, trip } from './gait';
import { across, box, disc, poly, type Ctx } from './kit';
import { pane } from './lucia-props';
import { houses } from './minjun-props';
import { glints, palm } from './ravi-props';
import { LOOKS as GILSON_LOOKS, seat } from './gilson-props';
import { TOMA_MOVES, withMoves } from './moves';
import { withFaces } from './closeup';
import { TOMA_FACES } from './toma-faces';
import {
  CORALROCK, DARKSEA, DEEP, FOAM, INK, LAGOON, LAMP, LOOKS, NIGHT, PAPER, SAND,
  canoe, dog, hut, isle, loaf, number, octopus, oven, pipe, post, scales, stars, stones, suitcase, surface, washing, water, wide,
} from './toma-props';

/**
 * トマ・カウトゥ (2013–2080), who measured the sea. The line of his film is the height of the water and nothing else: it moves
 * where the sea is, lies dead flat in the house on the hill, and never stops on the island. The post in the cousin's yard
 * stands in the same place with the same cuts each time, and only what is round it changes.
 */
const fillAll = (ctx: Ctx, v: View, colour: string, bottom = 900) => { ctx.fillStyle = colour; ctx.fillRect(-wide(v), -v.hh - 420, wide(v) * 2, v.hh + 420 + bottom); };
/** Up and down around a list of moments. */
const during = (t: number, times: readonly number[], len: number) => Math.max(0, ...times.map((s) => ramp(t, s - 0.15, s + 0.1) * (1 - ramp(t, s + len, s + len + 0.3))));
const talk = (t: number, from: number, to: number, pace = 8) => (t > from && t < to ? 0.2 + 0.5 * Math.abs(Math.sin((t - from) * pace)) : 0);
const level = (v: View, y: number): Pt[] => [[-wide(v), y], [wide(v), y]];

/** The island from the side, at the beginning and at the end of the film; the sea keeps its height. */
const SEA = 176;
const homeSea = (t: number) => surface(SEA, t, 7);

/** The yard with the post. 1 cm is 2.24 here: the floor of the old house, the cut of 2015, and where that water really came. */
const FLOOR = 170; const CUT = 45; const TRUE = 29; const COURSE = 52;
const OLDER = [{ y: 131 }, { y: 112 }, { y: 84 }] as const;
function yard(ctx: Ctx, v: View, sky: string, sand: string) {
  fillAll(ctx, v, sky, FLOOR); box(ctx, -wide(v), FLOOR, wide(v) * 2, 900, 0, sand);
}
/** What the uncle did on that morning, seen again in his brother's film of it: down two fingers, then across. */
const KNIFE = { down: 3.1, cut: 4.4 } as const;

const STARS = [2.6, 3.7, 4.8] as const;
/** Up the stairs of the bakery: thirteen, and then one more. */
const STEP = { w: 48, h: 24, x: -262, y: 226 } as const;
const stairs = (v: View, board: number): Pt[] => {
  const out: Pt[] = [[-wide(v), STEP.y]];
  if (board > 0.02) out.push([STEP.x - 58, STEP.y], [STEP.x - 58, STEP.y - 15 * board]);
  for (let i = 0; i < 13; i++) out.push([STEP.x + i * STEP.w, STEP.y - i * STEP.h - (i ? 0 : 15 * board)], [STEP.x + i * STEP.w, STEP.y - (i + 1) * STEP.h]);
  return [...out, [wide(v), STEP.y - 13 * STEP.h]];
};
/** The house on the hill in Auckland: a kitchen where nothing under the floor moves. */
function kitchen(ctx: Ctx, v: View, floor: number, wall: string, glass: string) {
  fillAll(ctx, v, wall, floor); box(ctx, -wide(v), floor, wide(v) * 2, 900, 0, '#a9774f'); box(ctx, -wide(v), floor, wide(v) * 2, 10, 0, '#7f5337');
  pane(ctx, -120, -330, 240, 190, glass, '#f3ead6', () => { poly(ctx, [[-120, -140], [-120, -190], [-20, -238], [60, -200], [120, -226], [120, -140]], 'rgba(20,40,50,0.45)'); });
  box(ctx, -4, -330, 8, 190, 0, '#f3ead6');
}
const icebox = (ctx: Ctx, x: number, y: number) => { box(ctx, x - 78, y - 400, 156, 400, 9, '#dfe7e2'); box(ctx, x - 78, y - 270, 156, 5, 0, '#a9b8b6'); box(ctx, x + 50, y - 330, 9, 46, 3, '#8fa1a2'); box(ctx, x + 50, y - 246, 9, 80, 3, '#8fa1a2'); };

const WEIGHS = [2.2, 4.6] as const;
const BEATS = [2, 2.9, 3.8, 5.6] as const;
const DAWN = { sky: '#f0b48e', ground: DEEP, groundY: SEA, glow: { x: 330, y: 120, r: 640, colour: '#fff0c4', a: 0.75 } } as const;
const PALMS = [[-250, 190], [-205, 150], [238, 176]] as const;

const shots: Shot[] = [
  {
    id: 'title', dur: 6, caption: '', ...DAWN, ink: FOAM, width: 8,
    line: (t, v) => across(v, homeSea(t)),
    under: (ctx, t, a, v) => { water(ctx, v, homeSea(t), DEEP, a, 1); glints(ctx, t, a, v, SEA + 26, '#ffe6bd', 60); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; for (const [x, h] of PALMS) palm(ctx, x, SEA - 6, h, t, '#2f6b56'); isle(ctx, SEA - 2, 330, 14);
      hut(ctx, 30, SEA - 52, 190, 92, 38); person(ctx, { ...LOOKS.father, x: -110, y: SEA - 14, h: 96, face: 1, near: [10, -46], t }); person(ctx, { ...LOOKS.mother, x: 40, y: SEA - 53, h: 92, sit: true, face: -1, near: [16, -12], t });
    },
  },
  {
    id: 'born', age: 0, dur: 8.4, caption: '10月、キリバスの細長い島で生まれる。家の床から\n海の高さまでは、大人の背丈ほどしかなかった。', enter: [0, 420],
    sky: '#8fd0cb', ground: LAGOON, groundY: 214, ink: FOAM, width: 9, glow: { x: -260, y: -260, r: 640, colour: '#fff6d2', a: 0.8 },
    line: (t, v) => across(v, surface(214, t, 9)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; poly(ctx, [[-150, 330], [-60, 256], [70, 150], [wide(v), 118], [wide(v), 900], [-820, 900]], SAND); palm(ctx, 440, 140, 470, t, '#3b8a66'); if (v.hw > 600) palm(ctx, 700, 130, 400, t, '#327a5b');
      hut(ctx, 250, -146, 330, 214, 290); person(ctx, { ...LOOKS.father, x: -40, y: 252, h: 396, face: 1, near: [lerp(16, 27, ramp(t, 2.4, 3.2)), lerp(-60, -96, ramp(t, 2.4, 3.2))], far: [-6, -44], nod: -0.2, smile: 1, sing: talk(t, 3.4, 5, 5), t });
      water(ctx, v, surface(214, t, 9), LAGOON, a, 0.8); glints(ctx, t, a, v, 240, '#d9f6ec', 50);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; person(ctx, { ...LOOKS.mother, x: 164, y: -146, h: 330, sit: true, face: -1, baby: 'arms', near: [15, -38], far: [16, -34], nod: 0.14, smile: 1, t });
      // One grown man from the sea to the floor.
      const k = ramp(t, 4.4, 5.6); ctx.strokeStyle = FOAM; ctx.lineWidth = 5; ctx.setLineDash([14, 12]); ctx.beginPath(); ctx.moveTo(-190, 208); ctx.lineTo(-190, lerp(208, -144, k)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-190, -144); ctx.lineTo(lerp(-190, 70, ramp(t, 5.4, 6.2)), -144); ctx.stroke(); ctx.setLineDash([]);
    },
  },
  {
    id: 'flood', age: 2, dur: 8.6, caption: '3月、大潮の夜に海の水が家まで来る。母は二歳のトマを抱いて、\n教会の二階で朝を待った。', enter: [0, -420],
    sky: '#22425c', ground: DARKSEA, groundY: 190, ink: '#d9efe9', width: 9,
    line: (t, v) => across(v, surface(lerp(196, 34, ramp(t, 1.6, 7)), t * 1.7, 15)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; stars(ctx, v, t, a, 40, 60); box(ctx, -300, -400, 600, 1500, 4, '#c9cfc4'); poly(ctx, [[-330, -396], [0, -560], [330, -396]], '#7e4b4b'); box(ctx, -300, -92, 600, 12, 0, '#96a09a');
      for (const x of [-236, 156]) { box(ctx, x, -30, 80, 250, 40, '#24394b'); } box(ctx, -56, -40, 112, 340, 4, '#1c2f40');
      box(ctx, -196, -350, 392, 232, 6, '#8b5a3d'); box(ctx, -184, -338, 368, 214, 3, LAMP); box(ctx, -184, -132, 368, 12, 0, '#8b5a3d');
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; ctx.save(); ctx.beginPath(); ctx.rect(-184, -338, 368, 206); ctx.clip();
      person(ctx, { ...LOOKS.uncle, robe: '#c96a80', trim: '#fff0e2', head: 'bun', cut: 'robe', look: { wide: 1.08, jaw: 0.5, nose: 'round', eyes: 'round', brow: 1.4 }, x: 112, y: 20, h: 330, face: -1, near: [12, -48], nod: 0.14, tone: '#5a3a2a', dim: 0.1, t });
      person(ctx, { ...LOOKS.mother, x: -46, y: 24, h: 352, face: 1, baby: 'arms', near: [15, -58], far: [15, -54], nod: 0.2, smile: -0.4, t }); ctx.restore();
      const f = surface(lerp(196, 34, ramp(t, 1.6, 7)), t * 1.7, 15); water(ctx, v, f, DARKSEA, a, 0.86);
      for (const [i, x] of [-430, -96, 40, 390, 640].entries()) { const px = x + Math.sin(t * 0.7 + i) * 18; ctx.save(); ctx.translate(px, f(px)); ctx.rotate(Math.sin(t * 1.5 + i) * 0.16); if (i % 3 === 0) { box(ctx, -40, -10, 80, 12, 3, '#a06b43'); box(ctx, -40, -62, 10, 54, 2, '#a06b43'); box(ctx, 28, 0, 9, 30, 2, '#7a4f34'); } else if (i === 1) { box(ctx, -26, -14, 52, 26, 6, '#d96f4e'); } else disc(ctx, 0, 0, 19, '#7a5a35'); ctx.restore(); }
    },
  },
  {
    id: 'stars', age: 8, dur: 8.6, caption: '舟で祖父の島へ渡る。夜、祖父は星の名前を一つずつ教えた。\nトマが覚えられたのは三つだけだった。',
    sky: '#1d3a5e', ground: DARKSEA, groundY: 170, ink: '#bfe3e4', width: 7,
    line: (t, v) => across(v, surface(166, t, 9)),
    under: (ctx, t, a, v) => {
      stars(ctx, v, t, a * lerp(1, 0.45, ramp(t, 2.4, 5)), 120, 150); ctx.globalAlpha = a;
      for (const [i, [x, y]] of ([[-150, -330], [90, -250], [290, -350]] as const).entries()) { const k = ramp(t, STARS[i]!, STARS[i]! + 0.35); const r = lerp(3, 13, k); disc(ctx, x, y, r * 2.4 * k, 'rgba(255,224,150,0.2)'); poly(ctx, Array.from({ length: 8 }, (_, j) => { const g = (j / 8) * Math.PI * 2; const q = j % 2 ? r * 0.38 : r * 1.5; return [x + Math.cos(g) * q, y + Math.sin(g) * q] as Pt; }), '#ffe7a8'); }
    },
    over: (ctx, t, a, v) => {
      const f = surface(166, t, 9); const y = f(0); const roll = (f(120) - f(-120)) / 320; ctx.globalAlpha = a; ctx.save(); ctx.translate(0, y); ctx.rotate(roll); ctx.translate(0, -y);
      const p = during(t, STARS, 0.7); const i = Math.max(0, STARS.findLastIndex((s) => t > s - 0.3)); const aim: readonly Pt[] = [[4, -84], [17, -78], [22, -70]];
      person(ctx, { ...LOOKS.grandfather, x: -104, y: y + 4, h: 380, sit: true, face: 1, near: [lerp(18, aim[i]![0], p), lerp(-12, aim[i]![1], p)], far: [17, -8], nod: -0.22, sing: talk(t, STARS[i]! - 0.1, STARS[i]! + 0.8, 7), tone: NIGHT, dim: 0.24, t });
      person(ctx, { ...LOOKS.boy, x: 112, y: y + 4, h: 262, sit: true, face: 1, near: [16, -9], far: [18, -8], nod: -0.3, smile: ramp(t, 2.8, 3.2), tone: NIGHT, dim: 0.2, t }); canoe(ctx, 0, y + 2, 0, 1.06); ctx.restore();
      water(ctx, v, (x) => f(x) + 9, DARKSEA, a, 0.9); glints(ctx, t, a, v, 200, '#8fc4cc', 40);
    },
  },
  {
    id: 'goal', age: 14, dur: 8.8, caption: 'くじに当たり、家族で国を出る。流木のゴールは残していく。\n妹が「次の潮で流れるよ」と言った。',
    sky: '#f3bd83', ground: SAND, groundY: 84, ink: FOAM, width: 9, glow: { x: 300, y: 40, r: 560, colour: '#fff3c2', a: 0.85 },
    line: (t, v) => across(v, (x) => surface(lerp(84, 196, ramp(t, 2.6, 6.6)), t, 8)(x) + Math.sin(x / 210) * 9),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -wide(v), 20, wide(v) * 2, 80, 0, LAGOON); glints(ctx, t, a, v, 24, '#fff2cf', 30);
      ctx.fillStyle = SAND; ctx.fillRect(-wide(v), 92, wide(v) * 2, 1200);
      // The sea comes up the beach behind them, over the goal's feet.
      const f = (x: number) => surface(lerp(84, 196, ramp(t, 2.6, 6.6)), t, 8)(x) + Math.sin(x / 210) * 9;
      ctx.globalAlpha = a; ctx.fillStyle = '#3aa7a1'; ctx.beginPath(); ctx.moveTo(-wide(v), 22); for (let x = -wide(v); x <= wide(v); x += 16) ctx.lineTo(x, f(x)); ctx.lineTo(wide(v), 22); ctx.fill();
      for (const [i, x] of [-20, 330].entries()) { const go = ramp(t, 4.6 + i * 0.5, 8.8 + i * 0.4); ctx.save(); ctx.translate(x + go * 210, 176 - go * 62); ctx.rotate((i ? 0.05 : -0.07) + ramp(t, 4.6 + i * 0.5, 5.6 + i * 0.5) * 1.45 + Math.sin(t * 1.3 + i) * 0.06 * go); box(ctx, -13, -238, 26, 240, 9, '#8d6a50'); box(ctx, 3, -230, 8, 226, 4, 'rgba(50,30,30,0.22)'); box(ctx, 6, -160, 46, 13, 6, '#8d6a50'); ctx.restore(); }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const says = talk(t, 5.8, 7.4, 6);
      person(ctx, { ...LOOKS.teen, x: -330, y: 262, h: 372, face: 1, near: [10, -42], nod: lerp(-0.02, 0.12, ramp(t, 5.4, 6)), smile: lerp(0.2, -0.3, ramp(t, 5.4, 6)), sing: talk(t, 2.4, 3.8, 6), t });
      person(ctx, { ...LOOKS.sister, x: -216, y: 266, h: 306, face: 1, near: [lerp(10, 26, ramp(t, 5.5, 5.9)), lerp(-42, -66, ramp(t, 5.5, 5.9))], nod: -0.05, sing: says, smile: 0.7, t });
      disc(ctx, -118, 250, 21, '#fff6e2'); poly(ctx, [[-126, 244], [-118, 238], [-110, 244], [-113, 253], [-123, 253]], INK);
    },
  },
  {
    id: 'hill', age: 15, dur: 9.4, caption: '新しい家は坂の途中にあった。「ここなら海は来ない」と\nトマが言うと、母は「ここからは海が見えない」と言った。',
    sky: '#b9d3d0', ground: '#5f8a66', groundY: 210, ink: '#e9f6ef', width: 6,
    line: (_, v) => level(v, 236),
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; poly(ctx, [[-wide(v), -210], [-500, -120], [-120, 40], [420, 150], [wide(v), 178], [wide(v), 900], [-wide(v), 900]], '#6d9a6b'); ctx.save(); ctx.beginPath(); ctx.rect(330, -200, 1200, 600); ctx.clip(); houses(ctx, v, (x) => 96 + (x - 330) * 0.07, 0, 8); ctx.restore();
      poly(ctx, [[-wide(v), 262], [wide(v), 262], [wide(v), 900], [-wide(v), 900]], '#4f7a5a');
      // The house: boards, a roof, one large window on the side where the sea ought to be.
      box(ctx, -330, -210, 420, 330, 2, '#f1e7cf'); for (let i = 0; i < 11; i++) box(ctx, -330, -190 + i * 29, 420, 3, 0, 'rgba(90,70,60,0.13)'); poly(ctx, [[-372, -200], [-300, -330], [60, -330], [132, -200]], '#a34f43'); box(ctx, -290, -66, 92, 186, 2, '#4d6d72'); box(ctx, -132, -156, 190, 170, 2, '#fffaf0'); box(ctx, -122, -146, 170, 150, 0, '#46616b');
      ctx.save(); ctx.beginPath(); ctx.rect(-122, -146, 170, 150); ctx.clip(); box(ctx, -122, -146, 30, 150, 0, '#d9b98d');
    ctx.restore();
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; ctx.save(); ctx.beginPath(); ctx.rect(-122, -146, 170, 150); ctx.clip(); person(ctx, { ...LOOKS.mother, x: -40, y: 182, h: 330, face: 1, near: [20, -60], far: [17, -54], nod: -0.03, sing: talk(t, 5.4, 7.4, 6), smile: 0.4, t }); ctx.restore(); box(ctx, -132, 2, 190, 13, 1, '#fffaf0');
      person(ctx, { ...LOOKS.father, x: -250, y: 232, h: 372, face: 1, near: [15, -54], far: [17, -52], nod: 0.02, t }); box(ctx, -224, -6, 104, 76, 3, '#c79a62'); box(ctx, -224, 26, 104, 8, 0, '#a87b45');
      person(ctx, { ...LOOKS.teen, x: 176, y: 252, h: 376, face: t < 5.3 ? 1 : -1, turn: Math.abs(lerp(-1, 1, ramp(t, 5.1, 5.5))), near: [12, lerp(-44, -46, ramp(t, 5, 5.4))], nod: -0.02, sing: talk(t, 2.4, 4.4, 7), smile: lerp(0.6, -0.2, ramp(t, 6.6, 7.4)), t });
      person(ctx, { ...LOOKS.sister, x: 286, y: 256, h: 316, face: -1, near: [12, -48], nod: 0, smile: 0.5, t }); box(ctx, 340, 184, 92, 70, 3, '#c79a62'); box(ctx, 340, 212, 92, 7, 0, '#a87b45');
    },
  },
  {
    id: 'pipe', age: 17, dur: 8.4, caption: '港の桟橋に白い管が縛りつけてあった。海の高さを1分ごとに\n測って、どこかへ送っているという。', enter: [0, 420],
    sky: '#a8c9cf', ground: '#2b6d80', groundY: 150, ink: FOAM, width: 8,
    line: (t, v) => across(v, surface(128 - Math.sin(t * 0.9) * 34, t, 7)),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; for (let i = 0; i < 7; i++) { const x = -900 + i * 300 + 60; if (v.hw < 600 && Math.abs(x) > 700) continue; box(ctx, x, -430 + (i % 3) * 40, 9, 560, 2, '#eef3ec'); poly(ctx, [[x - 90, 122], [x + 110, 122], [x + 84, 160], [x - 70, 160]], i % 2 ? '#f6f4ea' : '#b8344a'); } box(ctx, 26, -20, 40, 800, 3, '#6c5644'); box(ctx, -440, -20, 40, 800, 3, '#6c5644'); box(ctx, 330, -20, 40, 800, 3, '#6c5644'); },
    over: (ctx, t, a, v) => {
      const f = surface(128 - Math.sin(t * 0.9) * 34, t, 7); water(ctx, v, f, '#2b6d80', a, 0.78); ctx.globalAlpha = a; box(ctx, -wide(v), -46, wide(v) * 2, 30, 2, '#9b7a5c'); for (let i = -14; i < 14; i++) box(ctx, i * 74, -46, 4, 30, 0, 'rgba(50,30,20,0.25)');
      pipe(ctx, 120, -110, 330, 96, f(120), '#3f93a0'); for (const y of [0, 210]) box(ctx, 28, y, 160, 14, 4, '#5a4a40');
      box(ctx, 84, -150, 72, 44, 6, '#e9713c'); box(ctx, 116, -196, 6, 48, 1, '#5a4a40');
      for (const s of [2.4, 4.2, 6]) { const q = (t - s) / 1.5; if (q > 0 && q < 1) for (let j = 0; j < 3; j++) { ctx.globalAlpha = a * (1 - q); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(119, -200, 26 + j * 30 + q * 70, -1.15, 0.15); ctx.stroke(); } } ctx.globalAlpha = a;
      person(ctx, { ...LOOKS.teen, grown: 0.85, x: -96, y: -46, h: 340, rise: lerp(1, 0.42, ramp(t, 2, 3)), face: 1, near: [lerp(12, 34, ramp(t, 2.6, 3.4)), lerp(-44, -40, ramp(t, 2.6, 3.4))], far: [14, -34], lean: 0.12, nod: 0.18, smile: 0.4, t });
    },
  },
  {
    id: 'why', age: 18, dur: 8.8, caption: '「測ってどうする」と父が聞く。「黙って待たないため」と\n答えた。それは、むかし父の言った言葉だった。', enter: [0, -420],
    sky: '#d9b184', ground: '#a9774f', groundY: 214, ink: '#fff6e2', width: 10,
    line: (_, v) => level(v, 66),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; kitchen(ctx, v, 214, '#e2bd8d', '#8fb3bf'); const scratch = ramp(t, 6.3, 6.8); seat(ctx, -236, 152, '#5f7f86'); ctx.save(); ctx.translate(472, 0); ctx.scale(-1, 1); seat(ctx, 236, 152, '#5f7f86'); ctx.restore();
      person(ctx, { ...LOOKS.father, robe: '#eef1ec', trim: '#8fb0b6', x: -236, y: 150, h: 400, sit: true, chair: 18, face: 1, near: [lerp(24, 9, scratch), lerp(-24, -57 + Math.sin(t * 11) * 1.4 * scratch, scratch)], far: [22, -22], nod: lerp(-0.02, 0.14, scratch), sing: talk(t, 1.9, 3.3, 7), smile: lerp(0, 0.8, scratch), t });
      person(ctx, { ...LOOKS.teen, grown: 0.95, x: 236, y: 150, h: 404, sit: true, chair: 18, face: -1, near: [24, -23], far: [20, -24], nod: 0, sing: talk(t, 3.8, 5.3, 7), smile: ramp(t, 6.6, 7.2) * 0.8, t });
    },
    over: (ctx, _, a) => { ctx.globalAlpha = a; icebox(ctx, 470, 218); box(ctx, -290, 71, 580, 20, 3, '#8f5f3f'); for (const x of [-262, 244]) box(ctx, x, 90, 18, 150, 2, '#74492f'); ctx.fillStyle = '#fbf6ea'; ctx.beginPath(); ctx.ellipse(0, 60, 74, 9, 0, 0, 7); ctx.fill(); for (let i = 0; i < 6; i++) box(ctx, -56 + i * 19, 40 + (i % 2) * 5, 15, 16, 3, i % 2 ? '#a5652f' : '#c98544'); },
  },
  {
    id: 'cuts', age: 23, dur: 9.2, caption: '8年ぶりに島へ。いとこの家の柱に、水が来た高さがナイフで\n刻んであった。いちばん上は、トマが2歳だった年。',
    sky: '#2a4a66', ground: '#8d8168', groundY: FLOOR, ink: '#d9efe9', width: 8, glow: { x: 250, y: -60, r: 420, colour: LAMP, a: 0.5 },
    line: (t, v) => across(v, surface(lerp(220, FLOOR - COURSE + 14, ramp(t, 1.5, 6.4)), t, 5)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; yard(ctx, v, '#2f526e', '#a39374'); stars(ctx, v, t, a, 60, 50); stones(ctx, 262, 400, FLOOR + 6, 2, COURSE); hut(ctx, 262, FLOOR - COURSE * 2, 420, 290, 0, 0.35); ctx.globalAlpha = a; box(ctx, 236, -196, 5, 40, 0, '#2a1c1c'); disc(ctx, 238, -140, 20, LAMP);
      person(ctx, { ...LOOKS.cousin, x: 190, y: 66, h: 372, sit: true, face: -1, near: [18, -14], far: [18, -9], nod: 0.02, t }); person(ctx, { ...LOOKS.child, x: 312, y: 66, h: 208, face: -1, near: [12, -44], smile: 0.8, t });
      post(ctx, 0, -300, 212, 66, [...OLDER, { y: CUT, text: '2015', bright: ramp(t, 4, 4.5) }]);
      person(ctx, { ...LOOKS.young, x: -112, y: 246, h: 392, face: 1, near: [lerp(12, 20, ramp(t, 3.2, 4)), lerp(-44, -46, ramp(t, 3.2, 4))], far: [8, -40], nod: 0.05, t }); water(ctx, v, surface(lerp(220, FLOOR - COURSE + 14, ramp(t, 1.5, 6.4)), t, 5), '#17465e', a, 0.72, -Infinity, Infinity);
    },
  },
  {
    id: 'lower', age: 24, dur: 8.8, caption: '2015年の朝、おじはその刻みを、水より指二本ぶん低く\n刻んでいた。妻が島を出ると言わないように。', enter: [0, 0],
    sky: '#d8b7a0', ground: '#a08f72', groundY: FLOOR, ink: FOAM, width: 9, glow: { x: 420, y: -80, r: 560, colour: '#ffe6bd', a: 0.7 },
    line: (t, v) => across(v, surface(TRUE, t, 4)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; yard(ctx, v, '#dcbda6', '#b7a582'); hut(ctx, 262, FLOOR, 420, 394, 0); ctx.globalAlpha = a; post(ctx, 0, -300, 212, 66, [...OLDER, { y: CUT, k: ramp(t, KNIFE.cut, KNIFE.cut + 0.7) }]);
      person(ctx, { ...LOOKS.uncle, robe: '#c96a80', trim: '#fff0e2', head: 'bun', cut: 'robe', look: { wide: 1.08, jaw: 0.5, nose: 'round', eyes: 'round', brow: 1.4 }, x: 262, y: 200, h: 350, face: -1, near: [12, -56], far: [14, -54], nod: 0.1, smile: -0.6, t });
      person(ctx, { ...LOOKS.father, x: -262, y: 206, h: 380, face: 1, near: [9, -44], nod: 0.04, smile: -0.2, t });
      const y = lerp(TRUE, CUT, ramp(t, KNIFE.down, KNIFE.down + 0.8)); const cut = ramp(t, KNIFE.cut, KNIFE.cut + 0.7); const [hx, hy] = [-60 + cut * 26, y + 4]; const h = 392;
      person(ctx, { ...LOOKS.uncle, x: -132, y: 206, h, face: 1, near: [((hx + 132) * 100) / h, ((hy - 206) * 100) / h], far: [12, -46], nod: 0.16, t }); poly(ctx, [[hx + 6, hy - 6], [hx + 48, hy - 1], [hx + 6, hy + 5]], '#dfe7e4'); water(ctx, v, surface(TRUE, t, 4), '#4b8f93', a, 0.62);
    },
  },
  {
    id: 'octopus', age: 26, dur: 9.4, caption: '潮が毎晩、4センチ上がる。泊まりこんで管をのぞくと、\nタコがつかまっていた。わけの欄は「その他」をえらんだ。', enter: [0, 420],
    sky: '#28405c', ground: '#123a50', groundY: 90, ink: '#cfeae8', width: 8,
    line: (t, v) => { const f = surface(66, t, 5); const up = 50 * ramp(t, 2, 2.6); return [...across(v, f).filter(([x]) => x < -78), [-78, f(-78)], [-77, 66 - up], [77, 66 - up], [78, f(78)], ...across(v, f).filter(([x]) => x > 78)]; },
    under: (ctx, t, a, v) => { stars(ctx, v, t, a, 40, 90); water(ctx, v, surface(66, t, 5), '#123a50', a, 1); ctx.globalAlpha = a; box(ctx, -190, -110, 44, 800, 3, '#4d4038'); pipe(ctx, 0, -196, 420, 166, 66 - 50 * ramp(t, 2, 2.6), '#2c7486'); octopus(ctx, 0, 88 - 50 * ramp(t, 2, 2.6) + Math.sin(t) * 3, 0.88, t, Math.sin(t * 0.7)); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; box(ctx, -wide(v), -128, wide(v) - 98, 28, 2, '#8a6d54'); const look = ramp(t, 2.8, 3.6);
      person(ctx, { ...LOOKS.young, x: -196, y: -128, h: 330, sit: true, face: 1, near: [lerp(18, 24, look), lerp(-14, -36, look)], far: [22, -12], lean: lerp(0.05, 0.42, look), nod: lerp(0, 0.5, look), tone: NIGHT, dim: 0.14, t });
      const k = ramp(t, 7, 7.4); if (k > 0) { ctx.globalAlpha = a * k; ctx.save(); ctx.translate(318, 30 + (1 - k) * 40); ctx.rotate(0.03); box(ctx, -118, -170, 236, 330, 5, PAPER); for (let i = 0; i < 6; i++) { box(ctx, -88, -136 + i * 46, 26, 26, 2, '#c9bb98'); box(ctx, -84, -132 + i * 46, 18, 18, 1, PAPER); if (i < 5) number(ctx, String(i + 1), -30, -115 + i * 46, 24, '#7d7565'); } ctx.fillStyle = INK; ctx.font = '700 27px "Hiragino Sans", "Noto Sans JP", sans-serif'; ctx.textAlign = 'left'; ctx.fillText('その他', -44, 118); const m = ramp(t, 7.7, 8.1); ctx.strokeStyle = '#d3452f'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-90, 108); ctx.lineTo(lerp(-90, -76, Math.min(1, m * 2)), lerp(108, 122, Math.min(1, m * 2))); if (m > 0.5) ctx.lineTo(lerp(-76, -48, m * 2 - 1), lerp(122, 82, m * 2 - 1)); ctx.stroke(); ctx.restore(); }
    },
  },
  {
    id: 'loud', age: 30, dur: 9, caption: 'パン屋のニナは「海はうるさいから好きじゃない」と言った。\nその晩、はじめて聞きに行った。うるさかった。',
    sky: '#31476b', ground: '#0f3650', groundY: 120, ink: '#eaf6f2', width: 9,
    line: (t, v) => across(v, (x) => { const big = lerp(10, 78, ramp(t, 2.2, 5)); return 130 - Math.abs(Math.sin(x / 150 + t * 0.8)) ** 1.6 * big - Math.sin(x / 47 + t * 2.1) * big * 0.13; }),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; stars(ctx, v, t, a, 0, 60); disc(ctx, 330, -300, 46, '#fbeec4'); const f = (x: number) => { const big = lerp(10, 78, ramp(t, 2.2, 5)); return 130 - Math.abs(Math.sin(x / 150 + t * 0.8)) ** 1.6 * big - Math.sin(x / 47 + t * 2.1) * big * 0.13; }; water(ctx, v, f, '#17506a', a, 1); ctx.save(); ctx.globalAlpha = a * 0.5; ctx.strokeStyle = '#7fb7c0'; ctx.lineWidth = 5; for (let r = 1; r < 4; r++) { ctx.beginPath(); for (let x = -wide(v); x < wide(v); x += 18) ctx.lineTo(x, lerp(f(x), 170, r / 4) + r * 6); ctx.stroke(); } ctx.restore(); box(ctx, -wide(v), 196, wide(v) * 2, 900, 0, '#6a6a68'); },
    over: (ctx, t, a) => { ctx.globalAlpha = a; const hear = ramp(t, 2.6, 3.2); person(ctx, { ...LOOKS.young, x: -70, y: 262, h: 400, face: 1, near: [lerp(11, -5, hear), lerp(-44, -88, hear)], call: hear > 0.5, far: [8, -42], nod: lerp(0, 0.08, hear), lean: 0.03, smile: ramp(t, 7, 7.6) * 0.7, tone: NIGHT, dim: 0.16, t }); },
  },
  {
    id: 'lake', age: 32, dur: 8, caption: '山の上の湖から手紙が来る。「海はまだ、来ていますか」。\nそれから毎週、湖の高さが届いた。',
    sky: '#9fc3cf', ground: '#7a6a58', groundY: 214, ink: FOAM, width: 9,
    line: (t, v) => { const f = surface(178, t, 6); return [...across(v, f).filter(([x]) => x < -90), [-90, f(-90)], [-10, 96], [36, 70], [100, -92], [150, -120], [196, -176], [214, -150], [wide(v), -150]]; },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; poly(ctx, [[-90, 190], [40, -60], [240, -330], [330, -262], [470, -400], [650, -250], [wide(v), -330], [wide(v), 190]], '#8aa1ad'); poly(ctx, [[196, -278], [240, -330], [330, -262], [286, -266], [256, -290]], '#f7f5ec'); poly(ctx, [[400, -328], [470, -400], [560, -324], [500, -340], [464, -318]], '#f7f5ec');
      poly(ctx, [[-90, 178], [-10, 96], [36, 70], [100, -92], [150, -120], [196, -176], [214, -150], [wide(v), -150], [wide(v), 900], [-90, 900]], '#a0805e'); poly(ctx, [[214, -148], [wide(v), -148], [wide(v), -92], [250, -92]], '#3f87a5'); poly(ctx, [[-90, 178], [-10, 96], [36, 70], [100, -92], [120, -60], [60, 110], [-30, 260], [-90, 260]], 'rgba(60,40,40,0.16)');
    },
    over: (ctx, t, a, v) => {
      water(ctx, v, surface(178, t, 6), LAGOON, a, 1, -Infinity, -88); ctx.globalAlpha = a; box(ctx, -wide(v), 150, wide(v) - 180, 22, 2, '#8a6d54'); for (const x of [-420, -230]) box(ctx, x, 172, 22, 500, 0, '#6c5644');
      const reads = ramp(t, 2.6, 3); person(ctx, { hold: () => { box(ctx, -262, -84, 52, 38, 3, '#28323d'); box(ctx, -257, -79, 42, 28, 1, reads > 0.5 ? LAMP : '#7fa7b4'); }, ...LOOKS.young, x: -320, y: 150, h: 380, face: 1, near: [19, -58], far: [18, -54], nod: 0.16, smile: reads * 0.8, t });
      person(ctx, { ...GILSON_LOOKS.toribio, hair: '#8d8480', look: { ...GILSON_LOOKS.toribio.look, lines: 0.6 }, x: 330, y: -84, h: 300, face: -1, near: [24, -46], far: [12, -44], nod: 0.1, smile: 0.5, t }); box(ctx, 254, -330, 9, 260, 1, '#f3ead6'); for (let i = 0; i < 9; i++) box(ctx, 254, -318 + i * 26, i % 2 ? 9 : 16, 4, 0, '#b8344a');
      for (const [i, s] of [4, 5.2, 6.4].entries()) { const k = clamp01((t - s) / 1.3); if (k > 0 && k < 1) { const [x, y] = [lerp(230, -230, k), lerp(-230, -96, k) - Math.sin(k * Math.PI) * 120]; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.2 + i * 0.1); box(ctx, -30, -20, 60, 40, 2, PAPER); poly(ctx, [[-30, -20], [0, 5], [30, -20]], '#dccfae'); ctx.restore(); } }
      const k = ramp(t, 4.6, 5.4); ctx.globalAlpha = a * k; number(ctx, '3809 m', 330, 30, 58, '#fff6e2'); ctx.globalAlpha = a;
    },
  },
  {
    id: 'six', age: 37, dur: 8.6, caption: 'ニナは島から帰ると、静かすぎて寝られないと言う。\n四時には父も下にいて、粉をこねる手が六本あった。', enter: [0, 420],
    sky: '#8a5a45', ground: '#6b4334', groundY: 214, ink: '#fdf5e2', width: 12, glow: { x: 420, y: 0, r: 520, colour: '#ffb866', a: 0.55 },
    line: (_, v) => level(v, 76),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; fillAll(ctx, v, '#c08a5e', 214); for (let i = -7; i < 8; i++) for (let r = 0; r < 5; r++) box(ctx, i * 130 + (r % 2) * 65, -500 + r * 96, 126, 92, 2, 'rgba(255,235,205,0.09)'); pane(ctx, -150, -370, 200, 150, NIGHT, '#efe0c2', () => { disc(ctx, -20, -320, 20, '#fbeec4'); }); box(ctx, 330, -170, 260, 390, 12, '#4a3436'); box(ctx, 360, -110, 200, 110, 8, '#ff9d4a'); box(ctx, 360, -110, 200, 110, 8, `rgba(255,214,130,${0.35 + 0.2 * Math.sin(t * 5)})`);
      for (const [who, x, h, face, w] of [[LOOKS.father, -322, 496, 1, 0], [LOOKS.nina, -30, 484, 1, 1.4], [LOOKS.mid, 292, 508, -1, 2.7]] as const) { const p = Math.sin(t * 4 + w); person(ctx, { ...who, ...(who === LOOKS.father ? { hair: '#8d8480', look: { ...LOOKS.father.look, lines: 0.5 } } : {}), x, y: 304, h, face, near: [21 + p * 4, -46 + Math.max(0, p) * 2], far: [25 - p * 4, -47 + Math.max(0, -p) * 2], lean: 0.1 + p * 0.02, nod: 0.12, smile: 0.4, t }); }
    },
    over: (ctx, t, a, v) => { ctx.globalAlpha = a; box(ctx, -wide(v), 82, wide(v) * 2, 28, 0, '#9b6a45'); box(ctx, -wide(v), 108, wide(v) * 2, 900, 0, '#6b4334'); for (const [x, w] of [[-206, 0], [86, 1.4], [176, 2.7]] as const) { const p = Math.sin(t * 4 + w); ctx.fillStyle = '#fbf0d8'; ctx.beginPath(); ctx.ellipse(x, 72, 58 + p * 7, 24 - p * 5, 0, Math.PI, 0); ctx.fill(); } },
  },
  {
    id: 'same', age: 41, dur: 8.2, caption: '大雨で店に水が入る。水が引くと父は柱の前にしゃがみ、\n泥の線の、そのままの高さに刻んだ。', enter: [0, 0],
    sky: '#8f9a98', ground: '#5b4a40', groundY: 236, ink: '#6b4a35', width: 9,
    line: (_, v) => level(v, 70),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; fillAll(ctx, v, '#cdbd9f', 236); box(ctx, -wide(v), 70, wide(v) * 2, 166, 0, '#9a8064'); for (let i = 0; i < 26; i++) box(ctx, -wide(v) + rand(i) * wide(v) * 2, 70, 14 + rand(i + 5) * 40, 14 + rand(i + 9) * 40, 7, '#9a8064'); box(ctx, -wide(v), 236, wide(v) * 2, 900, 0, '#6b5646');
      pane(ctx, -380, -320, 170, 200, '#a9bcc0', '#efe0c2'); box(ctx, 330, -170, 260, 410, 12, '#4a3436'); box(ctx, 360, -110, 200, 110, 8, '#2a2026');
      
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; post(ctx, 60, -500, 244, 64, []); box(ctx, 28, 70, 64, 180, 0, 'rgba(70,48,36,0.42)'); post(ctx, 60, 60, 61, 64, [{ y: 70, k: ramp(t, 4.6, 5.8), bright: 1 }]); for (const [x, y, w] of [[-430, 244, 1], [-350, 250, 0.86], [-392, 196, 0.9], [440, 252, 1]] as const) { ctx.fillStyle = '#cdb68d'; ctx.beginPath(); ctx.ellipse(x, y - 26 * w, 62 * w, 32 * w, 0.06, 0, 7); ctx.fill(); box(ctx, x - 60 * w, y - 22 * w, 120 * w, 26 * w, 10, '#8a7051'); }
      person(ctx, { ...LOOKS.mid, x: -210, y: 262, h: 394, face: 1, near: [9, -44], far: [8, -44], nod: 0.14, t }); const cut = ramp(t, 4.6, 5.8); const hx = 14 + cut * 34; const h = 384;
      person(ctx, { hold: () => { poly(ctx, [[hx + 6, 66], [hx + 42, 70], [hx + 6, 76]], '#e8eeea'); }, ...LOOKS.oldFather, x: -62, y: 262, h, rise: 0.12, face: 1, near: [((hx + 62) * 100) / h, ((74 - 262) * 100) / h], far: [14, -30], lean: 0.08, nod: 0.06, t });
    },
  },
  {
    id: 'weigh', age: 43, dur: 10.4, caption: '島へ帰る父が、かばんを持って体重計にのる。母は引き算で父が\nやせたと知り、かばんの重さだけをトマに言った。', enter: [0, -420],
    sky: '#d9b184', ground: '#a9774f', groundY: 214, ink: '#fff6e2', width: 9,
    line: (_, v) => level(v, 214),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; kitchen(ctx, v, 214, '#c79a76', '#1d2c48'); icebox(ctx, -400, 214); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const alone = ramp(t, 3.9, 4.3); scales(ctx, -160, 236, t < WEIGHS[0] ? '' : t < 4.4 ? '104.3' : '67.6'); const holds = 1 - alone;
      person(ctx, { ...LOOKS.oldFather, x: -160, y: 232, h: 384, face: 1, near: [lerp(12, 23, holds), lerp(-44, -60, holds)], far: [lerp(9, 21, holds), lerp(-44, -60, holds)], nod: -0.04, smile: 0, t }); if (t < 4.05) suitcase(ctx, -76, 74, 1); else suitcase(ctx, -20, 196, 1);
      person(ctx, { ...LOOKS.midMother, x: 122, y: 262, h: 372, face: -1, near: [17, -56], far: [15, -54], nod: 0.16, smile: -0.2, sing: talk(t, 8.9, 10.2, 5), t }); box(ctx, 34, 36, 58, 36, 2, PAPER);
      const go = trip(t, [7.4, 8.8], [620, 330], 394, 13.5); if (t > 7) person(ctx, { ...LOOKS.mid, x: go.x, walk: go.walk, going: go.going, y: 266, h: 394, face: -1, near: [11, -44], nod: 0.02, sing: talk(t, 8.7, 9, 6), t });
    },
  },
  {
    id: 'buried', age: 49, dur: 9, caption: '島の土地を高くする。家はとなりへ移し、古い柱は動かさない。\n刻みは土の中で、もとの高さのまま立っている。',
    sky: '#a9d6cf', ground: LAGOON, groundY: 226, ink: FOAM, width: 9, glow: { x: 300, y: -300, r: 560, colour: '#fff6d2', a: 0.8 },
    line: (t, v) => across(v, surface(226, t, 5)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const rise = ramp(t, 2.2, 5); const top = lerp(176, -20, rise); poly(ctx, [[-wide(v), 176], [wide(v), 176], [wide(v), 900], [-wide(v), 900]], CORALROCK); poly(ctx, [[-560, 182], [-470, top], [wide(v), top], [wide(v), 182]], '#dcc493'); if (rise > 0.05) for (let i = 0; i < 60; i++) { const y = lerp(170, top + 14, rand(i)); disc(ctx, -440 + rand(i + 40) * (wide(v) + 420), y, 3 + rand(i + 9) * 6, i % 2 ? '#c5ac7c' : '#efdcb2'); } box(ctx, -470, top - 3, wide(v) + 470, 9, 0, '#7fa562');
      // The seven courses the old house stood on go under too; the post keeps every cut at its height.
      if (t > 2) { ctx.save(); ctx.beginPath(); ctx.rect(-600, top, 3000, 900); ctx.clip(); ctx.globalAlpha = a * 0.55; stones(ctx, 60, 220, 178, 7, 27); ctx.restore(); ctx.globalAlpha = a; } else stones(ctx, 60, 220, 178, 7, 27);
      post(ctx, -112, -150, 196, 34, [{ y: 156 }, { y: 146 }, { y: 131 }, { y: 106, bright: 1 }, { y: 97, bright: 1 }], 0.62); number(ctx, '2015', -136, 115, 26, '#5a3a2a', 0, 'right');
      const old = 1 - ramp(t, 1.6, 2.4); if (old > 0) { ctx.save(); ctx.globalAlpha = a * old; hut(ctx, 60, -14, 250, 150, 0); ctx.restore(); } const fresh = ramp(t, 4.4, 5.2); if (fresh > 0) { ctx.save(); ctx.globalAlpha = a * fresh; hut(ctx, 300, -64, 250, 150, 46); ctx.restore(); }
      palm(ctx, 470, top, 300, t, '#3b8a66');
    },
    over: (ctx, t, a, v) => {
      water(ctx, v, surface(226, t, 5), LAGOON, a, 0.86); ctx.globalAlpha = a; const top = lerp(176, -20, ramp(t, 2.2, 5));
      person(ctx, { ...LOOKS.mid, look: { ...LOOKS.mid.look, lines: 0.5 }, x: -330, y: top, h: 214, face: 1, near: [10, -44], far: [8, -44], nod: 0.1, t }); person(ctx, { ...LOOKS.oldFather, x: -250, y: top, h: 206, face: 1, near: [lerp(10, 24, ramp(t, 5, 5.5)), lerp(-44, -60, ramp(t, 5, 5.5))], nod: 0.04, smile: 0.5, t });
      if (t > 5.2) { const k = ramp(t, 6, 7.4); washing(ctx, [-112, -138], [176, -150], t, k, 0.86); const go = trip(t, [5.6, 7.4], [-60, 128], 206, 12); person(ctx, { ...LOOKS.rope, x: go.x, walk: go.walk, going: go.going, y: top, h: 206, face: 1, near: [14, -88], far: [10, -80], nod: -0.14, smile: 0.6, t }); }
    },
  },
  {
    id: 'asleep', age: 54, dur: 9.4, caption: '3月、父が亡くなる。葬式の晩、床の下では大潮の音がした。\n母は朝まで、一度も起きずによく寝た。', enter: [0, 0],
    sky: '#1b3350', ground: DARKSEA, groundY: 150, ink: '#cfeae8', width: 9, glow: { x: -260, y: -60, r: 420, colour: LAMP, a: 0.4 },
    line: (t, v) => across(v, surface(128, t * 1.3, 13)),
    under: (ctx, t, a, v) => { stars(ctx, v, t, a, 60, 110); ctx.globalAlpha = a; disc(ctx, 420, -330, 54, '#fbeec4'); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; hut(ctx, 0, 40, 900, 350, 260, 0.45); ctx.globalAlpha = a; box(ctx, -330, -300, 5, 70, 0, '#2a1c1c'); disc(ctx, -328, -214, 20, LAMP);
      person(ctx, { ...LOOKS.mid, look: { ...LOOKS.mid.look, lines: 0.55 }, x: -330, y: 40, h: 368, sit: true, face: 1, near: [18, -20], far: [17, -10], nod: lerp(0.1, 0.2, ramp(t, 3, 4)), tone: NIGHT, dim: 0.14, t }); person(ctx, { ...LOOKS.ninaMid, x: -214, y: 40, h: 350, sit: true, face: 1, near: [17, -10], far: [18, -8], nod: 0.1, tone: NIGHT, dim: 0.14, t });
      // She lies on her mat with her face up to the roof, and goes on sleeping.
      box(ctx, -60, 28, 440, 14, 5, '#d8b985'); box(ctx, 268, 6, 96, 26, 12, '#f1e8d4'); ctx.save(); ctx.beginPath(); ctx.rect(-26, -200, 600, 400); ctx.clip(); ctx.translate(-34, 16); ctx.rotate(Math.PI / 2); person(ctx, { ...LOOKS.oldMother, x: 0, y: 0, h: 344, face: -1, near: [7, -50], far: [5, -46], shut: 1, smile: 0.3, tone: NIGHT, dim: 0.1, t }); ctx.restore();
      ctx.fillStyle = '#f0c14a'; ctx.beginPath(); ctx.moveTo(-52, 34); ctx.bezierCurveTo(-40, -36, 60, -40, 176, -34 - Math.sin(t * 1.5) * 3); ctx.lineTo(196, 36); ctx.fill(); for (let i = 0; i < 4; i++) box(ctx, -10 + i * 48, -26, 7, 62, 2, '#b8344a');
      water(ctx, v, (x) => surface(128, t * 1.3, 13)(x) + 5, DARKSEA, a, 0.78); glints(ctx, t, a, v, 160, '#fbeec4', 40);
    },
  },
  {
    id: 'praise', age: 57, dur: 10, caption: '海の見える部屋を見つけると、母は「ここには住まない」と言う。\n坂の家で「海が見えない」と言ったのは、ほめたのだった。',
    sky: '#e6dcc6', ground: '#b98f66', groundY: 214, ink: FOAM, width: 8,
    line: (t, v) => across(v, surface(-34, t, 3)),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; box(ctx, -110, -370, 520, 440, 3, '#fffaf0'); box(ctx, -92, -352, 484, 404, 0, '#a7d3d6'); box(ctx, -92, -34, 484, 86, 0, '#2f8f9a'); glints(ctx, t, a, { ...v, hw: 0 }, -30, '#e9fbf4', 0); for (let i = 0; i < 16; i++) box(ctx, -80 + rand(i) * 430, -20 + rand(i + 9) * 62, 18 + rand(i + 4) * 26, 3, 1, 'rgba(255,255,255,0.5)'); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; ctx.fillStyle = '#ecd9b7'; ctx.beginPath(); ctx.rect(-wide(v), -v.hh - 420, wide(v) * 2, v.hh + 634); ctx.rect(-92, -352, 484, 404); ctx.fill('evenodd'); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 18; ctx.strokeRect(-100, -360, 500, 420); box(ctx, 144, -352, 9, 404, 0, '#fffaf0'); box(ctx, -470, -230, 170, 444, 3, '#8a5f4a'); box(ctx, -456, -216, 142, 430, 2, '#6d4a3d'); disc(ctx, -332, 10, 8, LAMP); box(ctx, -wide(v), 214, wide(v) * 2, 12, 0, '#936b49');
      const go = trip(t, [2.4, 3.8], [420, 190], 366, 9); const back = trip(t, [5, 9.4], [190, -330], 366, 9); const away = t > 4.8; const m = away ? back : go;
      person(ctx, { ...LOOKS.late, look: { ...LOOKS.late.look, lines: 0.5 }, x: -180, y: 262, h: 390, face: 1, near: [lerp(24, 10, ramp(t, 4.6, 5.4)), lerp(-60, -44, ramp(t, 4.6, 5.4))], nod: 0.02, smile: lerp(0.9, -0.3, ramp(t, 4.8, 5.2)), t });
      person(ctx, { ...LOOKS.oldMother, x: m.x, walk: m.walk, going: m.going, y: 268, h: 366, face: -1, near: [14, -40], far: [10, -42], nod: -0.02, sing: talk(t, 4.1, 4.9, 6), smile: 0.4, t }); box(ctx, m.x - 76, 116, 58, 46, 6, '#4d6d72'); ctx.strokeStyle = '#4d6d72'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(m.x - 47, 116, 15, Math.PI, 0); ctx.stroke();
    },
  },
  {
    id: 'fourteen', age: 62, dur: 9.2, caption: '母が店の階段を十四段と数える。数えなおすと十三段だった。\n次の朝、トマは上がり口に板を一枚置いた。',
    sky: '#b98a63', ground: '#7a4f3a', groundY: 226, ink: '#fdf5e2', width: 9,
    line: (t, v) => stairs(v, ramp(t, 6.2, 6.7)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; fillAll(ctx, v, '#c79a6c', 226); pane(ctx, -300, -340, 150, 170, '#f3cf98', '#efe0c2'); poly(ctx, [...stairs(v, 0).slice(1), [wide(v), 900], [STEP.x, 900]], '#96633f'); box(ctx, -wide(v), 226, wide(v) * 2, 900, 0, '#7a4f3a'); for (let i = 0; i < 13; i++) box(ctx, STEP.x + i * STEP.w, STEP.y - (i + 1) * STEP.h + 5, STEP.w, 5, 0, 'rgba(50,20,20,0.18)');
      const k = ramp(t, 6.2, 6.7); if (k > 0) box(ctx, STEP.x - 58, STEP.y - 15 * k, 58, 17, 2, '#e9c48c');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const n = lerp(1, 13, clamp01((t - 1.2) / 4.8)); const x = STEP.x + n * STEP.w; const y = STEP.y - n * STEP.h - 7 * (n < 13 ? 1 : 0); const h = 300;
      person(ctx, { ...LOOKS.oldMother, x, y, h, cut: 'dress', face: 1, feet: n < 13 ? stairFeet(n, STEP.w, STEP.h, h) : undefined, near: [18, -52], far: [10, -44], lean: 0.1, nod: 0.1, sing: talk(t, 1.8, 6.6, 3) * 0.6, t });
      if (t > 4.2) { const go = trip(t, [4.3, 5.7], [-650, -398], 380, 13.5); const down = ramp(t, 5.7, 6.1) * (1 - ramp(t, 7.2, 7.8)); person(ctx, { ...LOOKS.late, x: go.x, walk: go.walk, going: go.going, y: 258, h: 380, rise: 1 - down * 0.8, face: 1, near: [lerp(16, 26, down), lerp(-46, -14, down)], far: [lerp(14, 22, down), lerp(-46, -14, down)], nod: lerp(-0.04, 0.2, down), smile: ramp(t, 7.4, 8), t }); if (t < 6.2) box(ctx, go.x + 40, lerp(70, 206, down), 62, 14, 2, '#e9c48c'); }
      number(ctx, String(Math.floor(n + 0.001) + 1), x + 8, y - 326, 44, '#fff6e2');
    },
  },
  {
    id: 'envelope', age: 67, dur: 9.2, caption: '孫の目方をはかっていて、むかしの母の引き算が何だったか\n気づく。母は、発つ前の晩から知っていた。', enter: [0, 420],
    sky: '#8fd0cb', ground: SAND, groundY: 128, ink: FOAM, width: 8, glow: { x: -300, y: -280, r: 560, colour: '#fff6d2', a: 0.8 },
    line: (t, v) => across(v, surface(74, t, 7)),
    under: (ctx, t, a, v) => { water(ctx, v, surface(74, t, 7), LAGOON, a, 1); glints(ctx, t, a, v, 82, '#d9f6ec', 20); ctx.globalAlpha = a; box(ctx, -wide(v), 136, wide(v) * 2, 900, 0, SAND); box(ctx, -wide(v), 74, wide(v) * 2, 84, 0, '#a89878'); stones(ctx, 0, wide(v) * 2, 160, 3, 30); box(ctx, 388, 70, 58, 42, 12, '#2a2b33'); box(ctx, -446, 70, 58, 42, 12, '#2a2b33'); palm(ctx, -330, 140, 420, t, '#3b8a66'); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const kid = 1 - ramp(t, 3.7, 4.1); scales(ctx, -60, 236, t < 2 ? '' : t < 4.2 ? '70.1' : '59.7', true);
      const g = ramp(t, 7.4, 8.2) * 0.42; if (g > 0) { ctx.globalAlpha = a * g; person(ctx, { ...LOOKS.oldFather, x: -190, y: 232, h: 384, face: 1, near: [23, -60], far: [21, -60], tone: '#fff6e2', dim: 0.4, t }); suitcase(ctx, -106, 74, 1); ctx.globalAlpha = a; }
      person(ctx, { ...LOOKS.old, x: -60, y: 232, h: 386, face: 1, baby: kid > 0.5 ? 'arms' : undefined, cloth: '#dd9a2c', near: [lerp(9, 17, kid), lerp(-44, -58, kid)], far: [lerp(9, 17, kid), lerp(-44, -56, kid)], nod: lerp(-0.02, 0.22, ramp(t, 4.4, 5)), smile: lerp(0.8, 0.2, ramp(t, 4.4, 5)) + ramp(t, 8, 8.6) * 0.4, t });
      person(ctx, { ...LOOKS.ninaOld, x: 128, y: 262, h: 358, face: -1, near: [12, -46], far: [13, -44], nod: 0.18, sing: talk(t, 2.2, 3, 6), smile: lerp(0.7, -0.2, ramp(t, 4.4, 5)), t });
      const go = trip(t, [4.4, 6.4], [262, 420], 376, 12); person(ctx, { ...LOOKS.ioana, x: go.x, walk: go.walk, going: go.going, y: 258, h: 376, face: t < 4.2 ? -1 : 1, baby: kid > 0.5 ? undefined : 'arms', cloth: '#dd9a2c', near: [16, -58], far: [16, -56], nod: 0, smile: 1, t });
    },
  },
  {
    id: 'dawn', age: 67, dur: 10.8, caption: '11月の明け方、島の家で亡くなる。四時に起きた妻のニナが\n粉をこねおわっても、起きてこなかった。', enter: [0, 0],
    sky: '#5c6f8c', ground: '#5d5a5c', groundY: 128, ink: '#dfeeea', width: 8, glow: { x: 420, y: 60, r: 620, colour: '#f3b48c', a: 0.75 },
    // Four waves come in, at the pace at which a heart leaves one beat out; after them the sea lies still for a while, and goes on.
    line: (t, v) => across(v, (x) => { const still = ramp(t, 5.8, 6.8) * (1 - ramp(t, 8.4, 10)); const beat = BEATS.reduce((n, s) => { const k = (t - s) / 1.8; if (k <= 0 || k >= 1) return n; const at = lerp(520, -520, k); return n + Math.exp(-(((x - at) / 60) ** 2)) * 30 * Math.sin(k * Math.PI); }, 0); return surface(80, t, 6 * (1 - still))(x) - beat; }),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; stars(ctx, v, t, a * 0.6, -120, 40); ctx.globalAlpha = a; box(ctx, -wide(v), 80, wide(v) * 2, 70, 0, '#3a6480'); box(ctx, -wide(v), 140, wide(v) * 2, 900, 0, '#8f8474'); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const n = 6; hut(ctx, 300, 176, 340, 330, 30, 0.35); ctx.globalAlpha = a; box(ctx, 160, -150, 282, 326, 2, '#7a5a45'); box(ctx, 236, -92, 118, 268, 2, '#141a2a');
      oven(ctx, v.hw < 600 ? -360 : -430, 236, 1, t, 1); box(ctx, -290, 128, 330, 16, 2, '#b98a5c'); for (const x of [-272, 12]) box(ctx, x, 142, 14, 112, 1, '#7d5535');
      for (let i = 0; i < n; i++) { const k = ramp(t, 1.6 + i * 0.62, 2 + i * 0.62); if (k > 0) loaf(ctx, -256 + i * 40, 128 - (1 - k) * 16, 0.62); }
      const wait = ramp(t, 6.2, 6.8); const turn = Math.abs(lerp(-1, 1, ramp(t, 6, 6.5))); const p = Math.sin(t * 4) * (1 - wait);
      person(ctx, { ...LOOKS.ninaOld, x: 74, y: 262, h: 366, face: t < 6.25 ? -1 : 1, turn, near: [lerp(25 + p * 3, 11, wait), lerp(-37, -44, wait)], far: [lerp(25 - p * 3, 9, wait), lerp(-37, -44, wait)], lean: lerp(0.1, 0, wait), nod: lerp(0.14, 0, wait), smile: 0, tone: NIGHT, dim: 0.1, t });
    },
  },
  {
    id: 'end', dur: 8.4, caption: '', ...DAWN, enter: [0, -420], ink: FOAM, width: 8,
    line: (t, v) => across(v, homeSea(t)),
    under: (ctx, t, a, v) => { water(ctx, v, homeSea(t), DEEP, a, 1); glints(ctx, t, a, v, SEA + 26, '#ffe6bd', 60); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const top = SEA - 66; for (const [x, h] of [[-290, 170], [262, 190]] as const) palm(ctx, x, top, h, t, '#2f6b56'); isle(ctx, SEA - 2, 330, 64); stones(ctx, 0, 640, SEA - 4, 2, 22, true);
      // The stub of the post is still where the door was.
      box(ctx, -110, top - 40, 9, 40, 1, '#8a5f3d'); washing(ctx, [-106, top - 38], [-24, top - 44], t, 1, 0.32); hut(ctx, 60, top - 34, 180, 88, 32); loaf(ctx, 20, top - 34, 0.24); loaf(ctx, 40, top - 34, 0.24);
      person(ctx, { ...LOOKS.ninaOld, x: 74, y: top - 35, h: 88, sit: true, face: -1, near: [17, -12], t }); const go = trip(t, [2.4, 6], [-170, -226], 40, 9);
      person(ctx, { ...LOOKS.ioana, x: -146, y: top, h: 94, face: -1, near: [16, -40], smile: 1, t }); person(ctx, { ...LOOKS.boy, robe: '#dd9a2c', trim: '#fff2d2', grown: 0, x: go.x, walk: go.walk, going: go.going, y: top, h: 46, face: -1, near: [16, -60], far: [-8, -60], smile: 1, t }); dog(ctx, 196, top + 1, 0.42, t);
    },
  },
];

/** Three beats that rock, as a boat does; where the hill is, they stand still. */
const D3 = 146.83;
const hz = (semis: number) => D3 * 2 ** (semis / 12);
const BAR = 2.4;
function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const at = (id: string) => starts[shots.findIndex((s) => s.id === id)]!;
  const long = (id: string) => shots.find((s) => s.id === id)!.dur;
  const inside = (t: number, ...ids: string[]) => ids.some((id) => t >= at(id) && t < at(id) + long(id));
  const notes: Note[] = [];
  const sing = (id: string, tune: readonly (readonly [s: number, semis: number])[], gain = 0.13, len = 1.3) => tune.forEach(([s, n]) => notes.push({ at: at(id) + s, kind: 'pluck', hz: hz(n), len, gain }));
  const hum = (id: string, tune: readonly (readonly [s: number, semis: number, len: number])[], gain = 0.055) => tune.forEach(([s, n, len]) => notes.push({ at: at(id) + s, kind: 'hum', hz: hz(n), len, gain }));
  const cut = (id: string, s: number) => [0, 0.16, 0.32].forEach((d) => notes.push({ at: at(id) + s + d, kind: 'knock', hz: 340, len: 0.06, gain: 0.05 }));
  const THREE = [12, 16, 19] as const;
  hum('title', [[1.4, 12, 1.4], [3, 16, 1.4], [4.6, 14, 1.4]]); sing('born', [[2.6, 12], [3.4, 16], [4.4, 19], [6.2, 24]]); hum('flood', [[2, 0, 2.2], [4.6, -2, 2.4]], 0.07);
  // The three stars are three notes, and come back wherever he counts on his own.
  sing('stars', STARS.map((s, i) => [s, THREE[i]! + 12] as const), 0.14, 2); sing('goal', [[2.6, 12], [5.8, 16], [6.6, 14]]);
  for (const s of [2.4, 4.2, 6]) notes.push({ at: at('pipe') + s, kind: 'pip', hz: 880, len: 0.09, gain: 0.05 }, { at: at('pipe') + s + 0.14, kind: 'pip', hz: 880, len: 0.09, gain: 0.05 });
  sing('why', [[3.8, 16], [4.6, 19], [6.6, 24]]); sing('cuts', [[4, 19], [4.8, 16]]); cut('lower', KNIFE.cut); sing('octopus', [[2.2, 11], [2.45, 12], [4.4, 11], [4.65, 12], [7.9, 24]], 0.15, 0.5);
  hum('loud', [[2.6, 0, 1.6], [4.6, 2, 1.6]], 0.07); sing('lake', [[4, 24], [5.2, 26], [6.4, 28]], 0.1); sing('six', [[2, 12], [2.4, 16], [2.8, 19], [3.2, 24], [5, 14], [5.4, 17], [5.8, 21], [6.2, 26]], 0.1, 0.7); cut('same', 4.6);
  WEIGHS.forEach((s) => notes.push({ at: at('weigh') + s, kind: 'pip', hz: 660, len: 0.1, gain: 0.05 })); sing('weigh', [[6.2, 12], [7.6, 9]], 0.12, 2); sing('buried', [[2.4, 12], [3.4, 14], [4.4, 16], [6.4, 19], [7.2, 24]]);
  hum('asleep', [[2.4, 12, 2], [5, 9, 2.4], [7.6, 7, 2]], 0.05); sing('praise', [[4.2, 12], [5.8, 16], [7, 24]]); for (let i = 0; i < 14; i++) notes.push({ at: at('fourteen') + 1.2 + i * (4.8 / 12), kind: 'pluck', hz: hz([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 24][i]!) * 2, len: 0.4, gain: 0.08 });
  notes.push({ at: at('fourteen') + 6.3, kind: 'knock', hz: 190, len: 0.1, gain: 0.1 }); [2, 4.4].forEach((s) => notes.push({ at: at('envelope') + s, kind: 'pip', hz: 660, len: 0.1, gain: 0.05 })); sing('envelope', [[5.4, 12], [6.2, 16], [7.6, 19]], 0.12, 1.8);
  // Two beats, two beats, two beats, a gap, two beats; then only water.
  for (const s of BEATS) notes.push({ at: at('dawn') + s, kind: 'knock', hz: 62, len: 0.16, gain: 0.16 }, { at: at('dawn') + s + 0.24, kind: 'knock', hz: 55, len: 0.14, gain: 0.1 });
  sing('end', [[2.4, 24], [3.3, 28], [4.2, 31], [6, 24]], 0.13, 2.4); hum('end', [[2.4, 12, 1.6], [4.2, 16, 1.6], [6, 12, 1.6]], 0.045);

  const chords = [[-12, 0, 4, 7], [-7, 5, 9, 12], [-12, 0, 4, 7], [-5, 2, 7, 11]] as const;
  for (let i = 0; 0.4 + i * BAR < at('end') + 6; i++) {
    const t = 0.4 + i * BAR; if (inside(t, 'dawn', 'loud', 'asleep') || (inside(t, 'weigh') && t > at('weigh') + 5)) continue; const c = chords[i % 4]!;
    const hill = inside(t, 'hill', 'why', 'weigh', 'praise', 'fourteen');
    notes.push({ at: t, kind: 'pluck', hz: hz(c[0]), len: 1.4, gain: 0.09 });
    for (const [j, d] of (hill ? [0.8, 1.6] : [0.4, 0.8, 1.2, 1.6, 2]).entries()) notes.push({ at: t + d, kind: 'pluck', hz: hz(c[1 + (j % 3)]!), len: 0.8, gain: 0.04 });
  }
  return notes.filter((n) => n.at < at('end') + 8).toSorted((x, y) => x.at - y.at);
}

const SEA_AIR = { sea: 0.9 } as const;
export const toma: Film = {
  slug: 'toma-kautu', title: 'トマの67年', pitch: '海の高さを測る人の一生。線はいつも水の高さで、坂の家にいるあいだだけ動きません。', born: 2013, card: PAPER,
  shots: withFaces(withMoves(shots, TOMA_MOVES), TOMA_FACES), notes: score(),
  air: { title: SEA_AIR, born: SEA_AIR, flood: SEA_AIR, stars: { sea: 0.6 }, goal: SEA_AIR, pipe: { river: 0.7 }, cuts: { sea: 0.6 }, lower: { river: 0.5 }, octopus: { river: 0.6 }, loud: { sea: 1 }, lake: { sea: 0.4 }, buried: SEA_AIR, asleep: { sea: 1 }, envelope: SEA_AIR, dawn: SEA_AIR, end: SEA_AIR },
};
