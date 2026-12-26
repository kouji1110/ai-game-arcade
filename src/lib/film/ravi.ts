import { MARGIN, clamp01, ease, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { behind, person } from './figures';
import { trip } from './gait';
import { TAU, across, box, coil, disc, poly, through, type Ctx } from './kit';
import { LOOKS as LUCIAS, ripples, BRIDGE, bridge, bars, pane } from './lucia-props';
import { RAVI_ENTER, RAVI_MOVES, withMoves } from './moves';
import { withFaces } from './closeup';
import { RAVI_FACES } from './ravi-faces';
import {
  BRASS, CHALK, DARKTEAK, IRON, IRONDARK, LAMP, LOOKS, OIL, ORANGE, PENCIL, SHIP, TEAK,
  badCut, engine, ferry, finger, glints, holes, hull, palm, rain, sheet, swell, tooth,
} from './ravi-props';

/**
 * ラヴィ・メノン (1991–2049), a ship's engineer from Kochi. The line of his film is the sound of an engine as he
 * wrote it down once: three lines, the third the highest. The low two are the ferry he fell asleep in, and at the end a
 * heart; the third is the one he could not hear any more, and his daughter could.
 */
const wide = (v: View) => v.hw + MARGIN;
/** The engine as a line: a slow beat with the quick one on it. */
const beat = (x: number, t: number, size: number) => (Math.sin(x / 34 - t * 7) * 0.72 + Math.sin(x / 11.5 - t * 12) * 0.28) * size;

function desk(ctx: Ctx, v: View, y: number, colour: string) {
  ctx.fillStyle = colour; ctx.fillRect(-wide(v), y, wide(v) * 2, v.hh + MARGIN);
  ctx.fillStyle = 'rgba(255,236,204,0.2)'; ctx.fillRect(-wide(v), y, wide(v) * 2, 6);
  ctx.fillStyle = 'rgba(20,8,6,0.14)';
  for (let i = 0; i < 5; i++) ctx.fillRect(-wide(v), y + 50 + i * 66, wide(v) * 2, 3);
}
const wall = (ctx: Ctx, v: View, bottom: number, colour: string) => { ctx.fillStyle = colour; ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + bottom); };

/** The ferry's engine room when he was two; the film ends in it. */
function engineRoom(ctx: Ctx, t: number, a: number, v: View) {
  ctx.globalAlpha = a;
  hull(ctx, v, 200, '#5a4431');
  // A hatch, and the daylight that falls through it on the boy.
  poly(ctx, [[-470, -v.hh - 40], [-300, -v.hh - 40], [-150, 260], [-470, 260]], 'rgba(255,226,160,0.16)');
  engine(ctx, 190, 212, 0.95, t);
  ctx.globalAlpha = a;
}
function asleep(ctx: Ctx, t: number, a: number, father: boolean) {
  ctx.globalAlpha = a;
  // A coil of rope for a bed.
  for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? '#c9a468' : '#b08a50'; ctx.lineWidth = 21; ctx.beginPath(); ctx.ellipse(-300, 246 - i * 15, 122 - i * 7, 24, 0, 0, TAU); ctx.stroke(); }
  const drowsy = father ? ramp(t, 3, 4.6) : 1;
  person(ctx, { ...LOOKS.small, x: -300, y: 196, h: 250, sit: true, face: 1, lean: lerp(0, 0.17, drowsy), nod: lerp(-0.12, 0.5, drowsy) + Math.sin(t * 1.4) * 0.02, shut: drowsy > 0.5 ? 1 : 0, smile: 0.6, near: [15, -20], far: [17, -19], t });
}
const engineLine = (t: number, v: View): Pt[] => across(v, (x) => -335 + beat(x, t, lerp(4, 40, clamp01((x + 330) / 420))));

const shipLine = (v: View, s: number, y: number, bob: number): Pt[] => [[-wide(v), y], ...SHIP.map(([px, py]) => [px * s, y + py * s + bob] as Pt), [wide(v), y]];
/** How big grandfather's ship is: a jump each time he tells it. */
const told = (t: number) => 0.5 + 0.3 * ramp(t, 2.4, 2.8) + 0.42 * ramp(t, 4, 4.4) + 0.58 * ramp(t, 5.6, 6.1);

/** The edge of the water on the beach: out, a wait, and back over everything. */
const edge = (t: number) => lerp(lerp(96, -34, ramp(t, 1.8, 4.4)), 235, ramp(t, 5.4, 7.6));

/** What he wrote on watch: three rows, the third not as it should be. */
const ROWS: Pt[] = [0, 1, 2].flatMap((row) => Array.from({ length: 170 }, (_, i) => {
  const x = lerp(-245, 245, (row % 2 ? 169 - i : i) / 169);
  const y = [Math.sin(x / 27) * 13, Math.sin(x / 12) * 9, Math.sin(x / 6.2) * 6 * (0.25 + 1.3 * rand(Math.floor(x / 24) + 60)) + (rand(i + 7) - 0.5) * 9][row]!;
  return [x, 118 + row * 52 + y] as Pt;
}));
/** The bridge of Buenos Aires in his notebook, drawn in one go. */
const SKETCH: Pt[] = [[-330, 60], [-230, 60], [-214, -210], [-196, 60], [-214, -210], [-290, -210], [-290, -184], [200, -184], [200, -210], [-290, -210], [124, -210], [106, 60], [124, -210], [140, 60], [240, 60], [330, 60]];
/** The way her finger went: along the river, a stop, up, round a corner, up. */
const WAY: Pt[] = [[186, 128], [120, 132], [20, 126], [-88, 130], [-90, 60], [-84, -20], [0, -26], [24, -30], [22, -90], [26, -150]];
const along = (path: readonly Pt[], k: number): Pt[] => {
  const at = path.map((_, i) => (i ? Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]) : 0));
  let left = at.reduce((n, d) => n + d, 0) * clamp01(k);
  const out: Pt[] = [path[0]!];
  for (let i = 1; i < path.length; i++) {
    if (left <= at[i]!) { out.push([lerp(path[i - 1]![0], path[i]![0], left / at[i]!), lerp(path[i - 1]![1], path[i]![1], left / at[i]!)]); return out; }
    left -= at[i]!; out.push(path[i]!);
  }
  return out;
};
function smear(ctx: Ctx, path: readonly Pt[], a: number) {
  for (const [w, k] of [[40, 0.12], [27, 0.22], [15, 0.3]] as const) {
    ctx.globalAlpha = a * k; ctx.strokeStyle = '#4b4a50'; ctx.lineWidth = w;
    ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  }
  ctx.globalAlpha = a;
}

/** His father's left-handed writing: the same words over and over, a little steadier each row. */
const LEFTHAND: Pt[] = Array.from({ length: 5 }, (_, row) => Array.from({ length: 120 }, (__, i) => {
  const x = row % 2 ? 119 - i : i;
  const shake = [22, 15, 10, 7, 5][row]!;
  const g = i * 0.7;
  const gap = i % 20 > 17;
  return [-190 + x * 3.2 + (gap ? 0 : Math.cos(g) * 6) + (rand(i + row * 130) - 0.5) * shake * 0.6, 66 + row * 38 + (gap ? 5 : Math.sin(g) * 10) + (rand(i * 3 + row * 77) - 0.5) * shake] as Pt;
})).flat();

/** One beat of a heart, `p` 0–1 of its time. */
const pump = (p: number) => -70 * Math.exp(-(((p - 0.3) / 0.035) ** 2)) + 26 * Math.exp(-(((p - 0.37) / 0.035) ** 2)) - 17 * Math.exp(-(((p - 0.62) / 0.07) ** 2)) - 9 * Math.exp(-(((p - 0.14) / 0.05) ** 2));
/** When his heart beats while Mina listens; the fifth comes late. */
export const HEART = [2.2, 3.1, 4, 4.9, 6.3, 7.2, 8.1] as const;

const STAIRS = { x: 120, y: 236, w: 17, h: 17, n: 30 };
const stairs = (v: View): Pt[] => {
  const pts: Pt[] = [[-wide(v), STAIRS.y], [STAIRS.x, STAIRS.y]];
  for (let i = 0; i < STAIRS.n; i++) pts.push([STAIRS.x + i * STAIRS.w, STAIRS.y - (i + 1) * STAIRS.h], [STAIRS.x + (i + 1) * STAIRS.w, STAIRS.y - (i + 1) * STAIRS.h]);
  pts.push([wide(v), STAIRS.y - STAIRS.n * STAIRS.h]);
  return pts;
};

const shots: Shot[] = [
  {
    id: 'title', dur: 6.6, caption: '',
    sky: '#6d8f8a', ground: '#2f5c57', groundY: 150, ink: CHALK, width: 6,
    glow: { x: 0, y: 60, r: 620, colour: '#d9e6cf', a: 0.4 },
    line: (t, v) => across(v, (x) => 150 + swell(x, t, 9)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // The far bank, and the ferry his father runs, going over.
      ctx.fillStyle = '#557a72'; ctx.beginPath(); ctx.moveTo(-wide(v), 152); for (let x = -wide(v); x <= wide(v); x += 60) ctx.lineTo(x, 104 - rand(x) * 34); ctx.lineTo(wide(v), 152); ctx.fill();
      for (let i = -7; i <= 7; i++) palm(ctx, i * 130 + rand(i) * 60, 132, 74 + rand(i + 5) * 40, t, '#47695f', '#47695f');
      const x = lerp(-330, -40, t / 7.5);
      ctx.save(); ctx.translate(x, 152 + swell(x, t, 5)); ctx.rotate(Math.sin(t) * 0.012);
      poly(ctx, [[-150, -34], [150, -34], [132, 14], [-132, 14]], '#c9512f'); poly(ctx, [[-146, -22], [146, -22], [142, -12], [-142, -12]], CHALK);
      box(ctx, -126, -104, 252, 12, 4, '#e8dcbd'); for (let i = 0; i < 6; i++) box(ctx, -120 + i * 47, -94, 5, 62, 0, '#6d5640');
      box(ctx, 62, -140, 22, 42, 3, OIL); ctx.restore();
      for (let i = 0; i < 6; i++) { const p = (t * 0.4 + i / 6) % 1; ctx.globalAlpha = a * (1 - p) * 0.3; disc(ctx, x + 73 - p * 130, 6 - p * 70, 10 + p * 28, '#33413f'); }
      ctx.globalAlpha = a;
    },
    over: (ctx, t, a, v) => { ctx.globalAlpha = a; glints(ctx, t, a, v, 165, '#a9c7bd'); rain(ctx, t, a, -wide(v), -v.hh - MARGIN, wide(v) * 2, (v.hh + MARGIN) * 2, 170); },
  },
  {
    id: 'born', age: 0, dur: 7, caption: '雨季のさなか、南インドのコーチで生まれる。\n病院の窓の外は三日間ずっと雨だった。',
    sky: '#a8bfae', ground: '#7d6a52', groundY: 210, ink: CHALK, width: 7,
    line: (t, v) => across(v, (x) => 74 + Math.max(0, 1 - Math.abs(((x * 0.7 + 1000) % 90) - 45) / 9) * -9 * Math.abs(Math.sin(t * 5 + x))),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 210, '#a8bfae');
      ctx.fillStyle = '#7fa08f'; ctx.fillRect(-wide(v), 74, wide(v) * 2, 136);
      pane(ctx, -250, -390, 440, 452, '#8fb0ad', '#eef0e2', () => {
        for (const [x, h] of [[-170, 330], [-20, 270], [120, 350]] as const) palm(ctx, x, 90, h, t * 1.6, '#4a7a66', '#5a5f50');
        rain(ctx, t, a, -260, -400, 470, 480, 90);
      });
      ctx.globalAlpha = a; box(ctx, -36, -390, 12, 452, 0, '#eef0e2');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      person(ctx, { ...LOOKS.father, x: -320, y: 264, h: 400, face: 1, near: [16, -52], far: [18, -50], nod: 0.1, smile: 0.7, t });
      box(ctx, 60, 118, 500, 60, 12, CHALK); box(ctx, 60, 166, 500, 22, 4, '#8fa39a'); for (const x of [84, 520]) box(ctx, x, 184, 12, 84, 2, '#5d6b66');
      person(ctx, { ...LOOKS.mother, x: 250, y: 166, h: 390, sit: true, face: -1, baby: 'arms', near: [15, -22], far: [18, -26], nod: 0.3 + Math.sin(t * 1.7) * 0.03, smile: 0.9, t });
      poly(ctx, [[150, 128], [560, 128], [560, 190], [120, 190]], '#e9b64e'); poly(ctx, [[150, 128], [560, 128], [560, 140], [146, 140]], '#fff1c9');
    },
  },
  {
    id: 'engine', age: 2, dur: 8, caption: 'フェリーの機関士の父が、機関室に入れてくれる。\nエンジンの音で眠ってしまった。',
    sky: '#5a4431', ground: '#3c2d22', groundY: 200, ink: LAMP, width: 7,
    glow: { x: -330, y: 60, r: 460, colour: '#ffd890', a: 0.4 },
    line: engineLine,
    under: engineRoom,
    over: (ctx, t, a) => {
      asleep(ctx, t, a, true);
      person(ctx, { ...LOOKS.father, x: -122, y: 268, h: 440, face: -1, near: [11, -50], nod: lerp(0.05, 0.24, ramp(t, 4, 5.4)), smile: lerp(0.2, 1, ramp(t, 4, 5.4)), t });
    },
  },
  {
    id: 'grandpa', age: 8, dur: 8, caption: '祖父が中東の港で働いていたころの話をしてくれる。\n祖父の話の船は、いつも少しずつ大きくなった。',
    sky: '#eaa863', ground: '#8a5136', groundY: 200, ink: PENCIL, width: 6,
    glow: { x: 0, y: -60, r: 640, colour: '#fff0b8', a: 0.7 },
    line: (t, v) => shipLine(v, told(t), -58, Math.sin(t * 1.4) * 3),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // The evening sky over the backwater is where the ship sails.
      ctx.fillStyle = '#c97c4c'; ctx.fillRect(-wide(v), -56, wide(v) * 2, 260);
      ctx.save(); ctx.translate(0, -58 + Math.sin(t * 1.4) * 3); ctx.scale(told(t), told(t)); poly(ctx, SHIP, 'rgba(120,52,40,0.45)'); ctx.restore();
      ripples(ctx, t, a * 0.7, v, -56, '#ffd9a0');
      ctx.globalAlpha = a; box(ctx, -wide(v), 200, wide(v) * 2, 14, 0, '#a96a45');
      for (const x of [-540, 540]) box(ctx, x - 14, -v.hh - MARGIN, 28, v.hh + MARGIN + 205, 0, DARKTEAK);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const big = (told(t) - 0.5) / 1.3;
      box(ctx, -330, 128, 150, 18, 4, TEAK); for (const x of [-322, -200]) box(ctx, x, 140, 12, 116, 2, DARKTEAK); box(ctx, -338, 0, 14, 150, 4, DARKTEAK);
      person(ctx, { ...LOOKS.grandfather, x: -245, y: 176, h: 360, sit: true, face: 1, near: [lerp(20, 27, big), lerp(-28, -66, big)], far: [lerp(18, 20, big), lerp(-26, -68, big)], sing: t > 1.6 && t < 7 ? Math.abs(Math.sin(t * 5)) * 0.6 : 0, nod: -0.08, t });
      person(ctx, { ...LOOKS.small, grown: 0.35, x: 215, y: 262, h: 270, face: -1, nod: lerp(0, -0.34, big), smile: 0.9, near: [10, -48], t });
    },
  },
  {
    id: 'wave', age: 13, dur: 8.8, caption: '12月26日の朝、海の水が急に引き、また押しよせる。\nコーチの家は無事だった。南の町の親類の家が流された。',
    sky: '#dce5df', ground: '#d6bb88', groundY: -92, ink: '#fdfdf6', width: 9,
    line: (t, v) => across(v, (x) => edge(t) + swell(x, t * 1.6, 9)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      const y = edge(t);
      // Wet sand where the water has been, then the water itself.
      poly(ctx, [[-wide(v), -92], [wide(v), -92], [wide(v), 112], [-wide(v), 112]], '#b3946a');
      for (let i = 0; i < 26; i++) { ctx.globalAlpha = a * 0.5; disc(ctx, lerp(-v.hw - 80, v.hw + 80, rand(i)), -30 + rand(i + 9) * 120, 3 + rand(i + 4) * 6, '#8d7350'); }
      ctx.globalAlpha = a;
      ctx.fillStyle = '#5f8d8b'; ctx.beginPath(); ctx.moveTo(-wide(v), -92); ctx.lineTo(wide(v), -92);
      for (let x = wide(v); x >= -wide(v); x -= 24) ctx.lineTo(x, y + swell(x, t * 1.6, 9)); ctx.fill();
      ripples(ctx, t, a * 0.5, v, -96, '#cfe3dc');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const y = edge(t);
      // Fishing boats left lying on the sand, and lifted again.
      for (const [i, [x, at, c]] of ([[-330, 40, '#c9512f'], [-80, 62, '#2f7d8c'], [150, 30, '#d9a441']] as const).entries()) {
        const afloat = y > at + 6;
        const lift = afloat ? Math.sin(t * 2.4 + i) * 6 - Math.min(26, (y - at) * 0.16) : 0;
        ctx.save(); ctx.translate(x + (t > 6 ? (t - 6) ** 2 * 16 : 0), at + lift); ctx.rotate(afloat ? Math.sin(t * 2 + i) * 0.08 : (i % 2 ? 0.16 : -0.14) * ramp(t, 2.6, 3.8));
        poly(ctx, [[-96, -26], [-64, 12], [62, 12], [104, -34], [60, -18], [-60, -16]], c); poly(ctx, [[-90, -20], [94, -26], [62, -13], [-62, -11]], CHALK); ctx.restore();
      }
      palm(ctx, 400, 236, 480, t * 1.4); palm(ctx, -470, 250, 400, t * 1.4 + 2);
      
    },
  },
  {
    id: 'file', age: 18, dur: 9, caption: '商船の学校で、一週間、同じ鉄のかたまりを削る。定規をあてて、\nすきまの光が消えたら平らになった印だった。',
    sky: '#20292b', ground: '#171d1f', groundY: 230, ink: '#fff6d2', width: 5,
    glow: { x: 120, y: -120, r: 560, colour: '#d9e7d0', a: 0.42 },
    line: () => [[-150, -72], [330, -72]],
    gap: (t) => [0.5, 0.0001 + 0.5 * ramp(t, 6, 7.3)],
    under: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, -190, -470, 620, 640, 0, '#8ea79c'); for (const x of [-190, 114]) box(ctx, x, -470, 12, 640, 0, '#2b3638'); box(ctx, -190, -300, 620, 10, 0, '#2b3638');
      // The gap: lowest in the middle, a little less every day.
      const deep = 34 * (1 - ramp(t, 5, 6.8));
      ctx.globalAlpha = a * ramp(t, 4.1, 4.6); box(ctx, -150, -72, 480, 40, 0, '#fffbe4'); ctx.globalAlpha = a;
      const top: Pt[] = Array.from({ length: 41 }, (_, i) => { const k = i / 40; return [-150 + k * 480, -72 + deep * 4 * k * (1 - k)] as Pt; });
      poly(ctx, [[330, -72], [372, -96], [372, 118], [330, 150]], '#39434a'); poly(ctx, [...top, [330, 150], [-150, 150]], '#75838a'); poly(ctx, [[-120, 150], [10, -40], [70, -40], [-60, 150]], 'rgba(255,255,255,0.12)');
      box(ctx, -190, 96, 26, 130, 3, '#a8432c'); box(ctx, 344, 96, 26, 130, 3, '#a8432c'); box(ctx, -190, 150, 560, 60, 6, '#8a3423');
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 2; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.moveTo(-146 + i * 16, 146); ctx.lineTo(-132 + i * 16, 30 + rand(i) * 80); ctx.stroke(); }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      // First the file goes over it, then the rule is stood on it against the window.
      const filing = 1 - ramp(t, 3.4, 3.9); const push = Math.sin(t * 5.2) * 40;
      if (filing > 0) {
        ctx.save(); ctx.translate(push + (1 - filing) * -60, -94 - (1 - filing) * 60); ctx.globalAlpha = a * filing;
        box(ctx, -190, -13, 96, 30, 13, BRASS); box(ctx, -100, -9, 400, 22, 3, '#aeb8b8'); ctx.strokeStyle = '#5b676a'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 38; i++) { ctx.moveTo(-90 + i * 10, -8); ctx.lineTo(-80 + i * 10, 12); } ctx.stroke(); ctx.restore();
        for (let i = 0; i < 10; i++) { const p = (t * 1.3 + i / 10) % 1; ctx.globalAlpha = a * filing * (1 - p); disc(ctx, 330 + p * 40 + rand(i) * 20, -70 + p * p * 170, 3, '#cdd6d6'); }
        ctx.globalAlpha = a;
      }
      const set = ramp(t, 3.8, 4.4);
      if (set > 0) { ctx.globalAlpha = a * set; ctx.save(); ctx.translate(0, (1 - set) * -90); box(ctx, -210, -132, 600, 58, 2, '#d3dad8'); for (let i = 0; i < 59; i++) box(ctx, -200 + i * 10, -132, 1.8, i % 5 ? 10 : 18, 0, '#4a5457'); ctx.restore(); ctx.globalAlpha = a; }
      person(ctx, { ...LOOKS.young, x: -360, y: 560, h: 780, face: 1, near: [lerp(27, 24 + push / 7.8, filing), lerp(-81, -83, filing)], far: [26, lerp(-55, -72, filing)], nod: 0.02, smile: lerp(-0.2, 0.9, ramp(t, 7.2, 8)), tone: '#20292b', dim: 0.18, t });
    },
  },
  {
    id: 'third', age: 24, dur: 9.2, caption: '夜の当直で、機関の音を線で写す。機関長が「三番目の線が\nおかしい」と言い、三番のポンプを開けて直した。',
    sky: '#25485a', ground: TEAK, groundY: 70, ink: PENCIL, width: 4,
    glow: { x: -30, y: -240, r: 620, colour: '#ffdf9e', a: 0.6 },
    line: (t) => ROWS.slice(0, Math.max(10, Math.floor(clamp01((t - 1.6) / 4.6) * ROWS.length))),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; hull(ctx, v, 70, '#3d6472');
      const day = ramp(t, 5.4, 6.8);
      disc(ctx, 0, -250, 104, BRASS); disc(ctx, 0, -250, 86, '#13273b'); ctx.globalAlpha = a * day; disc(ctx, 0, -250, 86, '#f3c884'); ctx.globalAlpha = a;
      ctx.save(); ctx.beginPath(); ctx.arc(0, -250, 86, 0, TAU); ctx.clip(); ctx.fillStyle = day > 0.5 ? '#5f8d8b' : '#0c1a29'; ctx.fillRect(-90, -232 + Math.sin(t * 0.8) * 9, 180, 120); ctx.restore();
      behind(ctx, 70, { ...LOOKS.work, x: -345, y: 0, h: 450, face: 1, near: [30, -44 + (t < 6.2 ? Math.sin(t * 9) : 0)], far: [26, -45], nod: lerp(0.22, 0.02, ramp(t, 6.2, 7)), smile: 0, t });
      const come = ramp(t, 5.2, 6.6);
      if (come > 0) behind(ctx, 70, { ...LOOKS.chief, x: lerp(620, 350, come), y: 0, h: 465, face: -1, near: [lerp(8, 31, ramp(t, 6.6, 7.4)), lerp(-48, -45, ramp(t, 6.6, 7.4))], nod: 0.16, sing: t > 7.2 && t < 8.8 ? Math.abs(Math.sin(t * 7)) * 0.6 : 0, smile: -0.4, t });
      ctx.globalAlpha = a; desk(ctx, v, 70, TEAK); sheet(ctx, 0, 176, 560, 196);
      // The third row is the one.
      ctx.globalAlpha = a * ramp(t, 7, 7.6); ctx.fillStyle = '#ffd44f'; box(ctx, -262, 202, 524, 40, 6, '#ffdc6a'); ctx.globalAlpha = a;
    },
    over: (ctx, t, a) => {
      const k = clamp01((t - 1.6) / 4.6);
      if (k >= 1) return;
      const [x, y] = ROWS[Math.min(ROWS.length - 1, Math.max(9, Math.floor(k * ROWS.length) - 1))]!;
      ctx.globalAlpha = a; ctx.save(); ctx.translate(x, y); ctx.rotate(0.6); box(ctx, -4, -70, 8, 62, 2, ORANGE); poly(ctx, [[-4, -9], [4, -9], [0, 1]], '#e7cfa8'); ctx.restore();
    },
  },
  {
    id: 'lost', age: 25, dur: 8, caption: 'ブエノスアイレスで古い橋を描いていると、\nおばあさんに道を聞かれる。ラヴィも道は知らなかった。',
    sky: '#d9c6a4', ground: '#5b7f86', groundY: 130, ink: PENCIL, width: 6,
    glow: { x: 60, y: -60, r: 620, colour: '#fff3cf', a: 0.7 },
    line: (_, v) => [[-wide(v), BRIDGE.foot - 4], [-BRIDGE.half, BRIDGE.foot - 4], [-BRIDGE.half, BRIDGE.top], [BRIDGE.half, BRIDGE.top], [BRIDGE.half, BRIDGE.foot - 4], [wide(v), BRIDGE.foot - 4]],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      for (let i = -14; i < 14; i++) { const h = 40 + rand(i + 31) * 62; box(ctx, i * 78, 128 - h, 76, h + 2, 0, '#b59d7c'); }
      ripples(ctx, t, a, v, 130, CHALK); bridge(ctx, -0.6, '#54636a');
      ctx.globalAlpha = a; box(ctx, -wide(v), 206, wide(v) * 2, 500, 0, '#8d8272'); box(ctx, -wide(v), 206, wide(v) * 2, 8, 0, '#b0a591');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, -265, 176, 190, 76, 10, '#6f6557');
      person(ctx, { ...LOOKS.young, x: -170, y: 182, h: 400, sit: true, chair: 20, face: 1, near: [21, -26], far: [23, -23], nod: lerp(0.2, -0.22, ramp(t, 2.6, 3.4)), smile: lerp(0.1, -0.2, ramp(t, 4.6, 5.4)), t });
      ctx.save(); ctx.translate(-72, 84); ctx.rotate(-0.3); box(ctx, -40, -5, 82, 10, 2, '#f6efdc'); box(ctx, -40, 3, 82, 5, 2, '#a83e2c'); ctx.restore();
      const walk = trip(t, [0.6, 2.9], [430, 150], 385, 12);
      // Right, left, and both hands open: which way?
      const ask = t < 3.4 ? [12, -50] : t < 4.6 ? [29, -66] : t < 5.8 ? [-8, -62] : [22, -62];
      const last = t < 3.4 ? [12, -50] : t < 4.6 ? [12, -50] : t < 5.8 ? [29, -66] : [-8, -62];
      const k = ramp(t, t < 4.6 ? 3.4 : t < 5.8 ? 4.6 : 5.8, (t < 4.6 ? 3.4 : t < 5.8 ? 4.6 : 5.8) + 0.5);
      person(ctx, { ...LUCIAS.old, ...walk, x: walk.x, y: 262, h: 385, face: -1, near: [lerp(last[0]!, ask[0]!, k), lerp(last[1]!, ask[1]!, k)], far: t > 5.8 ? [lerp(10, 24, k), lerp(-50, -58, k)] : [10, -50], sing: t > 3 && t < 6.6 ? Math.abs(Math.sin(t * 7)) * 0.7 : 0, t });
    },
  },
  {
    id: 'way', age: 25, dur: 8.4, caption: '橋の絵を見せると、おばあさんは鉛筆の線を指でこすって、\n灰色の道を1本引いた。その道は消さずにおいた。',
    sky: '#8d8272', ground: '#7c7163', groundY: 260, ink: PENCIL, width: 5,
    line: () => SKETCH,
    under: (ctx, _, a) => { ctx.globalAlpha = a; sheet(ctx, 0, -60, 720, 480, -0.015); ctx.strokeStyle = 'rgba(43,42,46,0.6)'; ctx.lineWidth = 3; for (const y of [104, 152]) { ctx.beginPath(); for (let x = -330; x <= 330; x += 10) ctx.lineTo(x, y + Math.sin(x / 26 + y) * 4); ctx.stroke(); } },
    over: (ctx, t, a) => {
      // Along the river, two taps, then the rest of the way.
      const k = t < 4 ? 0.4 * ease((t - 1.9) / 1.9) : lerp(0.4, 1, ease((t - 4.7) / 2.1));
      const path = along(WAY, k); const [x, y] = path.at(-1)!;
      smear(ctx, path, a);
      const tap = t > 3.9 && t < 4.7 ? Math.abs(Math.sin(((t - 3.9) / 0.4) * Math.PI)) * 20 : 0;
      finger(ctx, x + 4, y - tap, 0.72, LUCIAS.old.skin, LUCIAS.old.robe, 0.92);
    },
  },
  {
    id: 'hair', age: 29, dur: 8.6, caption: '世界じゅうの港が閉まり、十四か月、船を降りられない。\n十九人の髪を切った。二人目までは、ひどかった。',
    sky: '#9ccbd0', ground: '#2f7d8c', groundY: 20, ink: CHALK, width: 6,
    glow: { x: 260, y: -300, r: 460, colour: '#fffbe0', a: 0.8 },
    line: (t, v) => across(v, (x) => 62 + Math.sin(t * 0.7 + x / 900) * 5),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; ripples(ctx, t, a, v, 20, '#bfe0dd');
      ctx.globalAlpha = a; box(ctx, -wide(v), 192, wide(v) * 2, 600, 0, '#a5462f'); box(ctx, -wide(v), 192, wide(v) * 2, 9, 0, '#c8664a');
      for (let i = -12; i <= 12; i++) box(ctx, i * 120 - 3, 62, 6, 132, 0, CHALK);
      box(ctx, -wide(v), 122, wide(v) * 2, 5, 0, CHALK);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const crew = [['#e2c23c', '#c98d66', 0.9], ['#e8e4d8', '#6b3d28', 1.1], ['#7a9f5a', '#d8a987', 1.02], ['#4f6fa3', '#a86d45', 0.96]] as const;
      // Finished: they know how they look.
      for (const [i, x] of [250, 372].entries()) {
        const [robe, skin, w] = crew[i]!; const h = 372 - i * 14;
        person(ctx, { skin, robe, trim: CHALK, head: 'short', hair: '#241a18', cut: 'trousers', legs: '#2d3a4c', bare: true, look: { wide: w, jaw: 0.4 + i * 0.4, brow: 1.8, eyes: i ? 'round' : 'droop' }, x, y: 264 - i * 4, h, face: i ? -1 : 1, near: [i ? 11 : 8, i ? -47 : -50], smile: -1, nod: 0.08, t });
        badCut(ctx, x + (i ? -4 : 4), 264 - i * 4 - h * 0.985, h * 0.078, '#241a18', i * 20 + 4);
      }
      // Waiting: hair down to the collar, and in no hurry.
      for (const [i, x] of [-446, -345].entries()) {
        const [robe, skin, w] = crew[i + 2]!; const h = 380 - i * 18;
        person(ctx, { skin, robe, trim: CHALK, head: 'bob', hair: i ? '#5a3a26' : '#1c1416', cut: 'trousers', legs: '#2d3a4c', bare: true, look: { wide: w, jaw: 0.7, beard: i ? 'full' : 'stubble', nose: i ? 'round' : 'hook', eyes: 'round' }, x, y: 262 + i * 4, h, face: 1, near: [9, -50], smile: -0.5, nod: -0.02, t });
      }
      box(ctx, 28, 196, 92, 60, 6, DARKTEAK);
      person(ctx, { ...LOOKS.chief, x: 74, y: 198, h: 390, sit: true, chair: 17, face: 1, smile: -0.7, near: [20, -18], far: [22, -17], nod: 0.05, t });
      ctx.fillStyle = CHALK; ctx.beginPath(); ctx.moveTo(54, 28); ctx.lineTo(96, 28); ctx.quadraticCurveTo(150, 70, 172, 196); ctx.lineTo(16, 206); ctx.quadraticCurveTo(16, 90, 54, 28); ctx.fill();
      const snip = Math.abs(Math.sin(t * 6));
      person(ctx, { ...LOOKS.work, x: -88, y: 262, h: 425, face: 1, near: [31, -77 + snip * 1.5], far: [28, -68], nod: 0.2, smile: 0.1, t });
      const [hx, hy] = [-88 + 34 * 4.25, 262 - 79 * 4.25 + snip * 6];
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.3 + s * (0.08 + snip * 0.26)); box(ctx, 0, -2.5, 40, 5, 2, '#dfe5e6'); ctx.strokeStyle = OIL; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-9, s * 3, 7, 0, TAU); ctx.stroke(); ctx.restore(); }
      for (let i = 0; i < 9; i++) { const p = (t * 0.7 + i / 9) % 1; ctx.globalAlpha = a * (1 - p); ctx.strokeStyle = '#b8b0a6'; ctx.lineWidth = 3; const [fx, fy] = [34 + rand(i) * 24 + Math.sin(p * 9 + i) * 8, -40 + p * 250]; ctx.beginPath(); ctx.arc(fx, fy, 6, i, i + 2.4); ctx.stroke(); }
    },
  },
  {
    id: 'teeth', age: 35, dur: 8.4, caption: '歯医者のニーシャに会う。治療は四回で終わるはずだった。\n六回めに、もう治っていると二人とも認めた。',
    sky: '#bfe0d3', ground: '#d9c9a6', groundY: 205, ink: '#3e8e82', width: 7,
    glow: { x: -60, y: -250, r: 460, colour: '#ffffff', a: 0.7 },
    line: (t, v) => {
      // The cord of the drill: it ends in her hand, and hangs lower when there is nothing left to do.
      const done = ramp(t, 4.6, 5.2);
      return [[-wide(v), -250], [120, -250], ...coil([120, -250], [lerp(92, 143, done), lerp(-22, 50, done)], 7, 9)];
    },
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 205, '#bfe0d3'); ctx.fillStyle = '#93c6b6'; ctx.fillRect(-wide(v), 92, wide(v) * 2, 113);
      pane(ctx, -480, -200, 150, 190, '#f6ecc4', CHALK, () => bars(ctx, -480, -200, 150, 190, CHALK));
      // The lamp over the chair.
      ctx.strokeStyle = '#dfe6df'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-60, -v.hh - 40); ctx.lineTo(-60, -196); ctx.stroke(); poly(ctx, [[-104, -166], [-84, -200], [-36, -200], [-16, -166]], '#f8faf3');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      // The chair, leaning back.
      ctx.strokeStyle = '#2f6d63'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(-226, -78); ctx.lineTo(-150, 158); ctx.lineTo(10, 158); ctx.lineTo(48, 226); ctx.stroke(); box(ctx, -120, 160, 30, 100, 4, '#dfe6df'); box(ctx, -170, 250, 130, 14, 5, '#8ea79c');
      const visit = t < 1.8 ? 0 : Math.min(6, Math.floor((t - 1.8) / 0.72) + 1);
      const cured = visit >= 5;
      person(ctx, { ...LOOKS.mid, x: -120, y: 152, h: 400, sit: true, chair: 17, face: 1, lean: -0.24, near: [21, -22], far: [23, -20], sing: cured ? 0 : 1, smile: cured ? 1 : 0, nod: cured ? 0.12 : -0.18, t });
      person(ctx, { ...LOOKS.nisha, x: 196, y: 264, h: 392, face: -1, near: [cured ? 14 : 27, cured ? -52 : -70 + Math.sin(t * 7) * 0.6], far: [18, -54], lean: cured ? 0 : 0.12, nod: cured ? -0.02 : 0.16, smile: cured ? 1 : 0.1, t });
      const [dx, dy] = cured ? [141, 52] : [86, -18];
      ctx.save(); ctx.translate(dx, dy); ctx.rotate(cured ? 1.3 : 0.2); box(ctx, -30, -4, 34, 8, 3, '#7d8c8a'); box(ctx, -40, -1.5, 12, 3, 1, '#dfe6df'); ctx.restore();
      // Four were planned.
      for (let i = 0; i < 6; i++) {
        const planned = i < 4; const p = clamp01((t - 1.8 - i * 0.72) * 5);
        if (planned) { ctx.globalAlpha = a; tooth(ctx, -125 + i * 50, -372, 1.05, '#9fcabb'); }
        if (p > 0) { ctx.globalAlpha = a * p; tooth(ctx, -125 + i * 50, -372, 1.05 + (1 - p) * 0.6, planned ? '#ffffff' : '#c93f60'); }
      }
      ctx.globalAlpha = a;
    },
  },
  {
    id: 'bearing', age: 38, dur: 9.5, caption: '娘が生まれる。インド洋の船で、熱い軸受けに水をかけていた。\n知らせは四時間、だれも機関室に持ってこなかった。',
    sky: '#4a2f26', ground: '#2c1d19', groundY: 200, ink: '#b9c2c4', width: 26,
    glow: { x: 190, y: 40, r: 420, colour: '#ff9a4c', a: 0.5 },
    line: (t, v) => across(v, (x) => 60 + (Math.abs(x - 190) < 100 ? Math.sin(t * 40) * 1.5 : 0)),
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; hull(ctx, v, 200, '#5b3a2d');
      // The platform at the top of the ladder.
      box(ctx, -wide(v), -62, wide(v) - 250, 14, 0, '#8a6a4a'); for (const x of [-300, -262]) box(ctx, x, -62, 8, 270, 0, '#8a6a4a'); for (let i = 0; i < 7; i++) box(ctx, -300, -20 + i * 34, 44, 7, 0, '#8a6a4a');
      disc(ctx, -120, -320, 66, BRASS); disc(ctx, -120, -320, 58, CHALK);
      box(ctx, 130, 70, 120, 140, 8, IRON);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      // Four hours on the clock.
      const h = lerp(1, 5, ramp(t, 2, 7.6)); ctx.strokeStyle = OIL;
      for (const [g, len, w] of [[(h / 12) * TAU, 32, 9], [h * TAU, 47, 6]] as const) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-120, -320); ctx.lineTo(-120 + Math.sin(g) * len, -320 - Math.cos(g) * len); ctx.stroke(); }
      box(ctx, 288, 2, 30, 116, 4, '#98a3a5'); for (let i = 0; i < 6; i++) { const g = t * 6 + (i * TAU) / 6; if (Math.cos(g) > 0) box(ctx, 283, 55 + Math.sin(g) * 46, 40, 11 * Math.cos(g) + 1, 2, '#5d696c'); }
      box(ctx, 126, 14, 128, 92, 12, IRONDARK); box(ctx, 126, 14, 128, 12, 6, IRON); const hot = 0.6 + 0.4 * Math.sin(t * 5); ctx.globalAlpha = a * 0.7 * hot; box(ctx, 138, 40, 104, 40, 8, '#ff6a2c'); ctx.globalAlpha = a;
      const [nx, ny] = [66, 8];
      ctx.strokeStyle = '#2f6d63'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(nx - 14, ny - 6); ctx.quadraticCurveTo(-60, 60, -30, 180); ctx.quadraticCurveTo(-20, 260, -260, 262); ctx.stroke();
      person(ctx, { ...LOOKS.work, x: -56, y: 266, h: 425, face: 1, near: [28, -61], far: [22, -56], lean: 0.1, nod: 0.12, smile: -0.5, t });
      for (let i = 0; i < 16; i++) { const p = (t * 1.6 + i / 16) % 1; ctx.globalAlpha = a * 0.8; disc(ctx, lerp(nx + 8, 160, p) + rand(i) * 8, ny - 4 + p * p * 30 + (rand(i + 7) - 0.5) * 14 * p, 4, '#bfe0e6'); }
      for (let i = 0; i < 9; i++) { const p = (t * 0.45 + i / 9) % 1; ctx.globalAlpha = a * (1 - p) * 0.35; disc(ctx, 180 + Math.sin(i * 3 + p * 4) * 40, 10 - p * 250, 20 + p * 50, '#f3e6da'); }
      ctx.globalAlpha = a;
      // Somebody with a sheet of paper, who comes to the ladder and goes away again.
      const out = trip(t, [2.2, 3.6], [-520, -345], 300, 13.5); const back = trip(t, [5, 6.4], [-345, -520], 300, 13.5);
      const go = t < 4.6 ? out : back;
      person(ctx, { skin: '#d9ab86', robe: '#e8e4d8', trim: '#28405c', head: 'cap', cloth: '#28405c', hair: '#5a3a26', cut: 'trousers', legs: '#28405c', look: { wide: 0.96, jaw: 0.3, eyes: 'round', brow: 1.2 }, ...go, turn: Math.abs(Math.cos(clamp01((t - 4.4) / 0.6) * Math.PI)), y: -62, h: 300, face: t < 4.7 ? 1 : -1, near: [15, -58], far: [16, -56], nod: 0.14, smile: -0.4, t });
      ctx.save(); ctx.translate(go.x + (t < 4.7 ? 47 : -47), -62 - 60 * 3); ctx.rotate(0.2); box(ctx, -13, -26, 28, 38, 1, '#ffffff'); ctx.restore();
    },
  },
  {
    id: 'shelf', age: 40, dur: 8.7, caption: '二歳のミーナは、帰ってきたラヴィを玄関で見てから、\n棚の上の電話に手をふった。いつもの父親はそっちにいた。',
    sky: '#efd29a', ground: '#a35c3c', groundY: 205, ink: DARKTEAK, width: 13,
    glow: { x: -380, y: -60, r: 420, colour: '#fff8dc', a: 0.8 },
    line: (_, v) => [[-wide(v), -178], [wide(v), -178]],
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 205, '#efd29a'); ctx.fillStyle = '#c98a55'; ctx.fillRect(-wide(v), 190, wide(v) * 2, 15);
      box(ctx, -470, -168, 214, 374, 0, DARKTEAK); box(ctx, -456, -168, 186, 374, 0, '#dff0e6'); palm(ctx, -400, 190, 230, 1, '#79ab8a', '#9a8f74');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      for (const [x, h, c] of [[-120, 62, '#2f7d8c'], [-60, 44, '#c93f60'], [30, 74, '#d9a441']] as const) box(ctx, x, -184 - h, 42, h, 6, c);
      // The father she knows, standing on the shelf.
      box(ctx, 214, -326, 104, 144, 12, OIL);
      ctx.save(); ctx.beginPath(); ctx.roundRect(222, -316, 88, 124, 5); ctx.clip(); box(ctx, 222, -316, 88, 124, 0, '#7fb0c0');
      person(ctx, { ...LOOKS.work, x: 262, y: 60, h: 340, face: -1, smile: 1, near: [9, -92 + Math.sin(t * 4)], t: t + 2 }); ctx.restore();
      const come = trip(t, [0.6, 2.3], [-470, -290], 410, 13.5);
      person(ctx, { ...LOOKS.mid, ...come, y: 264, h: 410, face: 1, near: t < 3 ? [14, -46] : [lerp(14, 22, ramp(t, 3, 3.6)), lerp(-46, -66, ramp(t, 3, 3.6))], far: [10, -42], smile: lerp(1, -0.5, ramp(t, 5, 6)), nod: 0.16, t });
      box(ctx, come.x + 4, 94, 66, 74, 8, '#3d5a66');
      const to = t > 4.2;
      const wave = to ? ramp(t, 4.6, 5.1) : 0;
      person(ctx, { ...LOOKS.mina2, x: 60, y: 262, h: 205, face: to ? 1 : -1, turn: Math.abs(Math.cos(clamp01((t - 3.9) / 0.6) * Math.PI)), nod: to ? -0.42 : -0.3, near: [lerp(11, 19, wave), lerp(-38, -74 + Math.sin(t * 9) * 5, wave)], smile: to ? 1 : 0, t });
    },
  },
  {
    id: 'screw', age: 44, dur: 8.4, caption: '父が倒れ、右手が動かなくなる。左手で同じねじを\n朝から回していた。母がラヴィの腕をつかんだ。',
    sky: '#c9bd9c', ground: TEAK, groundY: 120, ink: '#5d6a6c', width: 8,
    glow: { x: -260, y: -200, r: 560, colour: '#fff1c9', a: 0.7 },
    line: (t, v) => through(v, 106, [[-40, 106], ...coil([-30, 58], [128, 58], 9, 17).map(([x, y], i) => [x + Math.sin(t * 2.2 + i / 20) * 1.5, y] as Pt), [180, 106]]),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 120, '#c9bd9c');
      pane(ctx, -470, -350, 190, 230, '#dfeee0', DARKTEAK, () => { palm(ctx, -400, -110, 170, t, '#79ab8a', '#9a8f74'); bars(ctx, -470, -350, 190, 230, DARKTEAK); });
      ctx.globalAlpha = a;
      for (const [x, h] of [[90, 74], [128, 58], [160, 80], [196, 50]] as const) box(ctx, x, -300, 12, h, 3, '#6d5640'); box(ctx, 70, -310, 160, 12, 2, DARKTEAK);
      const pull = ramp(t, 4.6, 5.4);
      behind(ctx, 96, { ...LOOKS.mid, x: 262, y: 0, h: 470, face: -1, near: [lerp(8, 30, ramp(t, 2.4, 3.4)) - pull * 14, lerp(-50, -52, pull)], lean: 0.08 - pull * 0.08, nod: 0.14, smile: -0.5, t });
      behind(ctx, 96, { ...LOOKS.oldMother, x: 392, y: 0, h: 418, face: -1, near: [lerp(12, 32, ramp(t, 3.8, 4.7)), lerp(-50, -58, ramp(t, 3.8, 4.7))], nod: 0.04, smile: -0.2, t });
      // The right hand lies still, the left one goes on.
      behind(ctx, 96, { ...LOOKS.oldFather, x: -250, y: 0, h: 450, face: 1, near: [18, -44], far: [32, -50 + Math.sin(t * 2.2)], lean: 0.06, nod: 0.26, smile: -0.1, t });
      ctx.globalAlpha = a; desk(ctx, v, 96, TEAK);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, 118, 30, 30, 58, 4, '#7f8b8d'); box(ctx, 146, 14, 66, 90, 6, IRON); box(ctx, 136, 96, 92, 18, 4, IRONDARK);
      const g = Math.sin(t * 2.2);
      box(ctx, -112, 50 + g, 84, 16, 5, '#d8dede'); box(ctx, -160, 42 + g, 58, 32, 9, '#c9512f'); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-156, 48 + g * 7, 50, 4);
    },
  },
  {
    id: 'phone', age: 47, dur: 9.8, caption: '船乗りをやめ、父がいた線の電気のフェリーで働く。父は床に\n耳をつけて「いつ出るんだ」と聞いた。もう川のまん中だった。',
    sky: '#cfe4e2', ground: '#5d9a94', groundY: 180, ink: '#ffffff', width: 5,
    glow: { x: 200, y: -260, r: 560, colour: '#ffffff', a: 0.7 },
    // Nothing moves in it at all.
    line: (_, v) => [[-wide(v), 186], [wide(v), 186]],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // The bank slides by: they left long ago.
      for (let i = -3; i < 22; i++) { const x = -wide(v) + i * 150 - t * 34; const h = 40 + rand(i + 4) * 50; box(ctx, x, 182 - h, 96, h, 3, ['#d98d63', '#e9d59a', '#8fb7a4'][Math.abs(i) % 3]!); palm(ctx, x + 120, 182, 110 + rand(i) * 60, t, '#5f9a7a', '#7d7a5f'); }
      ctx.globalAlpha = a; ferry(ctx, 0, 186, 1.42);
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // Six white boxes where the engine used to be.
      for (let i = 0; i < 6; i++) { box(ctx, 78 + i * 52, 22, 44, 64, 4, '#ffffff'); box(ctx, 78 + i * 52, 22, 44, 8, 2, '#cfdcd8'); disc(ctx, 100 + i * 52, 44, 4, '#48b48a'); }
      const down = ramp(t, 1.9, 3.1) * (1 - ramp(t, 5.4, 6.4));
      person(ctx, { ...LOOKS.oldFather, x: -210, y: 92, h: 252, sit: true, face: 1, lean: lerp(0.05, 1.12, down), nod: lerp(-0.2, 0.5, down), near: [lerp(20, 16, down), lerp(-24, -36, down)], far: [lerp(18, 21, down), lerp(-22, -40, down)], sing: t > 6.4 && t < 7.8 ? Math.abs(Math.sin(t * 7)) * 0.6 : 0, smile: -0.3, t });
      person(ctx, { ...LOOKS.late, robe: '#2f8f86', x: 6, y: 92, h: 258, face: -1, near: [12, -48], nod: 0.2, smile: lerp(0.8, 0.1, ramp(t, 6.6, 7.4)), t });
      glints(ctx, t, a, v, 196, '#d5ebe6', 40);
    },
  },
  {
    id: 'flood', age: 48, dur: 9.2, caption: '大雨で町の電気が四日止まる。フェリーを歯医者のうらにつけ、\n電線を引いた。船の電気で三十一人が治療を受けた。',
    sky: '#1b2f42', ground: '#152838', groundY: 176, ink: LAMP, width: 6,
    glow: { x: 280, y: -90, r: 440, colour: '#ffce7a', a: 0.5 },
    line: (t, v) => [[-wide(v), 214], [-300, 214], [-300, -14], ...Array.from({ length: 41 }, (_, i) => { const k = i / 40; return [lerp(-90, 160, k), lerp(-190, -196, k) + 4 * k * (1 - k) * (66 + Math.sin(t * 1.3) * 5)] as Pt; }), [470, -196], [470, 214], [wide(v), 214]],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      for (let i = -12; i < 12; i++) { const h = 90 + rand(i + 8) * 170; box(ctx, i * 86, 176 - h, 84, h, 0, i % 2 ? '#13222f' : '#182a39'); box(ctx, i * 86 + 26, 196 - h, 22, 30, 0, '#0e1a25'); }
      const on = ramp(t, 2.2, 2.7);
      box(ctx, 150, -300, 400, 480, 0, '#5c5346');
      pane(ctx, 196, -186, 300, 262, on > 0.5 ? '#ffe0a0' : '#1c2a35', '#e9ddc0', () => {
        if (on < 0.5) return;
        person(ctx, { ...LOOKS.nisha, x: 412, y: 250, h: 400, face: -1, near: [27, -66 + Math.sin(t * 8) * 0.7], far: [22, -60], nod: 0.16, smile: 0.2, t });
        const n = Math.floor(clamp01((t - 2.4) / 5.6) * 7); const p = ([['#c9512f', '#7d4a30', 'short'], ['#2f7d8c', '#91593b', 'bun'], ['#d9a441', '#6b3d28', 'grey'], ['#7a9f5a', '#a86d45', 'braids'], ['#6d3f6b', '#84502f', 'short'], ['#e8e4d8', '#74452e', 'flat'], ['#c93f60', '#91593b', 'tail']] as const)[Math.min(6, n)]!;
        person(ctx, { skin: p[1], robe: p[0], trim: CHALK, head: p[2], hair: p[2] === 'grey' ? '#d5cec4' : '#1a1112', cut: 'trousers', x: 262, y: 196, h: 390, sit: true, face: 1, lean: -0.1, sing: 1, nod: -0.16, t: t + n });
      });
      ctx.globalAlpha = a; ferry(ctx, -290, 206, 0.92, 0.9);
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      person(ctx, { ...LOOKS.late, robe: '#2f8f86', x: -190, y: 146, h: 218, face: 1, near: [18, -74], far: [16, -60], smile: 0.6, nod: -0.06, t });
      for (let i = 0; i < 31; i++) { const p = clamp01((t - 2.4 - i * 0.175) * 6); ctx.globalAlpha = a * (0.25 + 0.75 * p); tooth(ctx, (i - 15) * 29, -372, 0.62, p > 0 ? '#ffffff' : '#42566a'); }
      ctx.globalAlpha = a; box(ctx, -wide(v), 206, wide(v) * 2, 600, 0, '#21475a'); glints(ctx, t, a, v, 208, '#ffd99a', 34);
      rain(ctx, t, a * 0.8, -wide(v), -v.hh - MARGIN, wide(v) * 2, (v.hh + MARGIN) * 2, 120);
    },
  },
  {
    id: 'ears', age: 50, dur: 9.6, caption: '十二歳のミーナが電気の船はうるさいと耳をふさぐ。\nラヴィには聞こえなかった。二十三年、機関室にいた耳だった。',
    sky: '#d9e8e4', ground: '#8aa7a0', groundY: 206, ink: '#c93f60', width: 3,
    glow: { x: 0, y: -200, r: 620, colour: '#ffffff', a: 0.7 },
    line: (t, v) => across(v, (x) => -250 + Math.sin(x / 8 - t * 20) * 10 * (0.75 + 0.25 * Math.sin(x / 90 + t))),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      box(ctx, -wide(v), -60, wide(v) * 2, 190, 0, '#8fbdb4');
      for (let i = -3; i < 24; i++) palm(ctx, -wide(v) + i * 110 - t * 24, 8, 70 + rand(i) * 50, t, '#5f9a7a', '#7d7a5f');
      box(ctx, -wide(v), 60, wide(v) * 2, 150, 0, '#f1f3ee'); box(ctx, -wide(v), 60, wide(v) * 2, 10, 0, '#2f8f86');
      for (let i = -5; i <= 5; i++) box(ctx, i * 250 - 7, -v.hh - MARGIN, 14, v.hh + MARGIN + 70, 0, '#f1f3ee');
      box(ctx, -wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN - 330, 0, '#f1f3ee');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      for (let i = 0; i < 3; i++) { box(ctx, -36 + i * 84, 92, 74, 132, 6, '#ffffff'); box(ctx, -36 + i * 84, 92, 74, 12, 4, '#cfdcd8'); disc(ctx, 1 + i * 84, 122, 5, '#48b48a'); }
      const hurt = ramp(t, 1.8, 2.3);
      person(ctx, { ...LOOKS.mina12, x: -250, y: 266, h: 318, face: 1, near: [lerp(8, -4, hurt), lerp(-44, -88, hurt)], far: [lerp(10, 12, hurt), lerp(-44, -89, hurt)], nod: 0.18 * hurt, shut: hurt > 0.5 ? 1 : 0, smile: lerp(0, -1, hurt), t });
      person(ctx, { ...LOOKS.late, robe: '#2f8f86', x: 312, y: 266, h: 415, face: -1, near: [27, -46], far: [10, -48], nod: lerp(0.02, 0.18, ramp(t, 6, 7)), smile: 0.1, t });
    },
  },
  {
    id: 'left', age: 53, dur: 9, caption: '父が亡くなる。船にいるラヴィに書いて送ろうと練習した\n「三番のポンプを見ろ」が、百回より多く出てきた。',
    sky: '#8d7a66', ground: '#6b4530', groundY: -500, ink: PENCIL, width: 3.6,
    line: (t) => LEFTHAND.slice(0, Math.max(10, Math.floor(clamp01((t - 1.7) / 6) * LEFTHAND.length))),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; desk(ctx, v, -v.hh - MARGIN, '#6b4530');
      // The drawer, pulled out, and the sheets that were in it.
      box(ctx, -330, -420, 660, 360, 6, '#3d2519'); box(ctx, -306, -396, 612, 320, 4, '#54341f'); box(ctx, -350, -70, 700, 46, 8, '#8f5f3f'); disc(ctx, 0, -47, 13, BRASS);
      for (let i = 0; i < 16; i++) {
        const p = ramp(t, 0.6 + i * 0.32, 1.3 + i * 0.32); if (p <= 0) continue;
        ctx.globalAlpha = a * p;
        const [x, y, g] = [lerp(-360, 360, rand(i + 2)), lerp(-330, 40, rand(i + 50)), (rand(i + 90) - 0.5) * 0.7];
        sheet(ctx, x, y - (1 - p) * 40, 210, 140, g, i % 3 ? '#f1e8d0' : '#e6dabb');
        ctx.save(); ctx.translate(x, y - (1 - p) * 40); ctx.rotate(g); ctx.strokeStyle = 'rgba(43,42,46,0.62)'; ctx.lineWidth = 2; ctx.beginPath();
        const shake = 9 - i * 0.45;
        for (let r = 0; r < 4; r++) for (let j = 0; j < 44; j++) { const [px, py] = [-86 + j * 4 + Math.cos(j * 1.3) * 3, -42 + r * 27 + Math.sin(j * 1.3) * 5 + (rand(j + r * 50 + i * 200) - 0.5) * shake]; if (j % 11 === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.stroke(); ctx.restore();
      }
      ctx.globalAlpha = a; sheet(ctx, 0, 142, 480, 226, 0.01);
    },
    over: (ctx, _, a) => { ctx.globalAlpha = a; ctx.save(); ctx.translate(286, 160); ctx.rotate(0.5); box(ctx, -6, -34, 12, 52, 2, BRASS); poly(ctx, [[-6, 18], [6, 18], [0, 34]], '#e7cfa8'); poly(ctx, [[-2, 29], [2, 29], [0, 35]], PENCIL); ctx.restore(); },
  },
  {
    id: 'ants', age: 55, dur: 8.2, caption: '二十三年ぶんの船の絵を白アリが食う。橋の絵は、\nおばあさんが指でこすった灰色の道のところだけ残った。',
    sky: '#4d3a30', ground: '#3a2a23', groundY: -500, ink: '#77757a', width: 17,
    glow: { x: 0, y: -60, r: 520, colour: '#ffdf9e', a: 0.4 },
    line: () => WAY,
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; desk(ctx, v, -v.hh - MARGIN, '#4d3a30');
      const eaten = ramp(t, 1.6, 6.6);
      for (const [i, [x, y, g]] of ([[-420, -260, -0.2], [430, -240, 0.16], [-450, 90, 0.14], [440, 100, -0.12]] as const).entries()) {
        sheet(ctx, x, y, 330, 230, g, '#efe5cb'); ctx.save(); ctx.translate(x, y); ctx.rotate(g); ctx.save(); ctx.scale(0.72, 0.72); ctx.strokeStyle = PENCIL; ctx.lineWidth = 4; ctx.beginPath(); SHIP.forEach(([px, py]) => ctx.lineTo(px, py + 40)); ctx.stroke(); ctx.restore(); holes(ctx, 0, 0, 330, 230, eaten, '#33251e', 16, i * 300 + 11); ctx.restore();
      }
      sheet(ctx, 0, -60, 720, 480, -0.015);
      ctx.strokeStyle = PENCIL; ctx.lineWidth = 5; ctx.beginPath(); SKETCH.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
      // Where he once put clear paper over her road they do not come.
      const near = (px: number, py: number) => WAY.some(([x, y], i) => { const [qx, qy] = WAY[Math.max(0, i - 1)]!; for (let k = 0; k <= 1; k += 0.2) if (Math.hypot(px - lerp(qx, x, k), py - lerp(qy, y, k)) < 62) return true; return false; });
      holes(ctx, 0, -60, 712, 470, eaten, '#33251e', 300, 7, near);
    },
    over: (ctx, t, a) => {
      for (let i = 0; i < 26; i++) { ctx.globalAlpha = a * (1 - ramp(t, 6.4, 7.4)); const g = rand(i) * TAU + t * 0.3; const r = 180 + rand(i + 9) * 190 + Math.sin(t * 1.6 + i) * 18; ctx.save(); ctx.translate(Math.cos(g) * r, -60 + Math.sin(g) * r * 0.62); ctx.rotate(g + 1.6); ctx.fillStyle = '#f3e6c6'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.4, 0, 0, TAU); ctx.fill(); disc(ctx, 7, 0, 3.2, '#b3773a'); ctx.restore(); }
      ctx.globalAlpha = a;
    },
  },
  {
    id: 'heart', age: 57, dur: 10, caption: 'ラヴィは胸に小さな機械を入れる。暮れにミーナが耳をあてて\n線を引いた。見せてくれと言うと、まだとちゅうだと言った。',
    sky: '#e6c9a2', ground: '#8f5a41', groundY: 205, ink: PENCIL, width: 6,
    glow: { x: 0, y: -40, r: 600, colour: '#fff3d2', a: 0.75 },
    line: (t, v) => {
      const x0 = -Math.min(v.hw - 40, 560); const k = clamp01((t - 1.5) / 7.4); const to = lerp(x0 + 30, 330, k);
      return Array.from({ length: 320 }, (_, i) => {
        const x = lerp(x0, to, i / 319); const at = 1.5 + ((x - x0 - 30) / (300 - x0)) * 7.4;
        return [x, -300 + HEART.reduce((n, h) => n + (at > h - 0.3 && at < h + 0.6 ? pump((at - h + 0.27) / 0.9) : 0), 0)] as Pt;
      });
    },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 205, '#e6c9a2');
      pane(ctx, -480, -190, 170, 220, '#f7f0cf', DARKTEAK, () => { palm(ctx, -420, 30, 170, t, '#8fb893', '#a89a7c'); bars(ctx, -480, -190, 170, 220, DARKTEAK); });
      ctx.globalAlpha = a; box(ctx, 330, -120, 150, 330, 4, TEAK); box(ctx, 342, -108, 126, 96, 2, DARKTEAK); box(ctx, 342, 2, 126, 96, 2, DARKTEAK);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, 50, 172, 150, 16, 5, DARKTEAK); for (const x of [58, 180]) box(ctx, x, 184, 13, 80, 2, DARKTEAK); box(ctx, 184, 0, 15, 180, 4, DARKTEAK);
      const ask = ramp(t, 7.6, 8.4);
      person(ctx, { ...LOOKS.late, x: 124, y: 174, h: 432, sit: true, chair: 21, face: -1, near: [lerp(16, 24, ask), lerp(-10, -30, ask)], far: [18, -9], nod: lerp(0.05, 0.24, ask), smile: 0.4, sing: t > 8.4 && t < 9.2 ? 0.5 : 0, t });
      person(ctx, { ...LOOKS.mina19, x: lerp(-24, -62, ask), y: 266, h: 412, sit: true, face: 1, lean: lerp(0.3, 0.02, ask), nod: lerp(0.24, -0.12, ask), shut: ask < 0.5 ? 1 : 0, near: [lerp(16, 9, ask), lerp(-20, -24, ask)], far: [18, -20], smile: lerp(0, -0.2, ask), t });
      ctx.save(); ctx.translate(lerp(66, -12, ask), lerp(184, 160, ask)); ctx.rotate(lerp(0.2, -0.6, ask)); poly(ctx, [[-52, 14], [30, 26], [56, -22], [-24, -34]], '#fffaf0'); ctx.strokeStyle = PENCIL; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 20 * clamp01(t / 8); i++) ctx.lineTo(-32 + i * 3.2, -8 + i * 0.5 - (i % 5 === 2 ? 12 : 0)); ctx.stroke(); ctx.restore();
    },
  },
  {
    id: 'bench', age: 58, dur: 10.6, caption: '10月の朝、桟橋の坂を上がったベンチで亡くなる。\n十時の便を待っていた。',
    sky: '#f0d3ae', ground: '#7fa9a3', groundY: 40, ink: '#fffaf0', width: 5,
    glow: { x: -160, y: 10, r: 640, colour: '#fff6d6', a: 0.9 },
    line: (_, v) => [[-wide(v), 60], [wide(v), 60]],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      ctx.fillStyle = '#b9b79a'; ctx.beginPath(); ctx.moveTo(-wide(v), 42); for (let x = -wide(v); x <= wide(v); x += 50) ctx.lineTo(x, 12 - rand(x) * 22); ctx.lineTo(wide(v), 42); ctx.fill();
      for (let i = -8; i <= 8; i++) palm(ctx, i * 118 + rand(i) * 50, 34, 44 + rand(i + 5) * 26, t, '#93a287', '#93a287');
      glints(ctx, t, a, v, 66, '#fff3d5', 50);
      // The ten o'clock boat, coming.
      const k = ramp(t, 3.4, 11.4); ferry(ctx, lerp(-470, -210, k), lerp(64, 104, k), lerp(0.12, 0.5, k));
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      poly(ctx, [[-wide(v), 330], [-120, 214], [wide(v), 176], [wide(v), 900], [-wide(v), 900]], '#b48c66'); poly(ctx, [[-wide(v), 330], [-120, 214], [wide(v), 176], [wide(v), 188], [-120, 226], [-wide(v), 342]], '#d3ad82');
      palm(ctx, 440, 200, 520, t, '#3f7a5a');
      ctx.globalAlpha = a; box(ctx, 60, 118, 290, 18, 4, TEAK); box(ctx, 60, 40, 290, 16, 4, TEAK); box(ctx, 60, 70, 290, 16, 4, TEAK); for (const x of [78, 322]) { box(ctx, x, 36, 13, 172, 2, DARKTEAK); }
      // What he had with him.
      box(ctx, 236, 58, 78, 62, 9, '#3d5a66'); ctx.strokeStyle = '#3d5a66'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(275, 58, 22, Math.PI, 0); ctx.stroke();
      box(ctx, 168, 110, 44, 9, 3, OIL);
      for (let i = 0; i < 4; i++) { const x = -420 + i * 60 + t * 26; const y = -230 + i * 22 + Math.sin(t + i) * 8; const f = Math.sin(t * 5 + i * 1.7) * 9; ctx.strokeStyle = '#6d5a4c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 17, y - f); ctx.quadraticCurveTo(x - 6, y - 6, x, y); ctx.quadraticCurveTo(x + 6, y - 6, x + 17, y - f); ctx.stroke(); }
    },
  },
  {
    id: 'fifth', age: 58, dur: 10.2, caption: 'ミーナは父の昔の部下の船で実習中だった。手の合図が来る。\n道具を置いて、上へ。家から知らせが来たという意味だった。',
    sky: '#2f5358', ground: '#1e3639', groundY: 236, ink: LAMP, width: 7,
    glow: { x: 420, y: -400, r: 620, colour: '#fff0c0', a: 0.75 },
    line: (_, v) => stairs(v),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; hull(ctx, v, 236, '#3a6166'); engine(ctx, -430, 240, 0.8, t);
      ctx.globalAlpha = a; poly(ctx, [...stairs(v), [wide(v), 700], [-wide(v), 700]], '#25464a');
    },
    over: (ctx, t, a) => {
      const up = ramp(t, 6.8, 7.6);
      const lit = 1 - ramp(t, 2.6, 3);
      if (lit > 0) { ctx.globalAlpha = a * 0.35 * lit; poly(ctx, [[-204, 150], [-420, 40], [-420, 220]], '#fff3c4'); ctx.globalAlpha = a; }
      person(ctx, { ...LOOKS.mina19, robe: ORANGE, legs: '#c4571f', x: -120, y: 268, h: 392, rise: up, face: t < 3.2 ? -1 : 1, turn: Math.abs(Math.cos(clamp01((t - 2.9) / 0.6) * Math.PI)), near: [lerp(20, 12, up), lerp(-24, -50, up)], far: [lerp(17, 12, up), lerp(-22, -48, up)], nod: lerp(0.02, -0.1, up), smile: -0.2, t });
      // Both hands: put it down. Then one: up there. Twice, slowly.
      const p = t < 6.4 ? t - 3.4 : t - 6.6; const put = ramp(p, 0, 0.9); const point = ramp(p, 1.4, 2);
      const near: Pt = [lerp(lerp(26, 24, put), 25, point), lerp(lerp(-64, -46, put), -101, point)];
      person(ctx, { ...LOOKS.danilo, robe: '#f2eee2', legs: '#28405c', x: 92, y: 268, h: 420, face: -1, near: t < 3.2 ? [10, -50] : near, far: t < 3.2 ? [10, -50] : [lerp(28, 22, point), lerp(-62, -46, Math.max(put, point))], nod: 0.06, smile: -0.4, t });
    },
  },
  {
    id: 'end', dur: 8.6, caption: '',
    sky: '#5a4431', ground: '#3c2d22', groundY: 200, ink: LAMP, width: 7,
    glow: { x: -330, y: 60, r: 460, colour: '#ffd890', a: 0.5 },
    line: engineLine,
    under: engineRoom,
    over: (ctx, t, a) => asleep(ctx, t, a, false),
  },
];

/** Notes above D2: the engine beats in the first two lines, and the third sings over them. */
const D2 = 73.42;
const hz = (semis: number) => D2 * 2 ** (semis / 12);
/** The third line's tune: five notes, as many boat songs of that coast have. [semitones over D4, beats] */
const TUNE = [[0, 2], [2, 1], [4, 3], [7, 1], [4, 1], [2, 1], [0, 3], [2, 1], [4, 1], [7, 1], [9, 3], [7, 1], [4, 2], [2, 1], [4, 1], [0, 2]] as const;
/** What the electric boat sounds like to young ears. */
export const WHINE = 1760;
export const BEAT = 0.45;

function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const at = (id: string) => starts[shots.findIndex((s) => s.id === id)]!;
  const long = (id: string) => shots.find((s) => s.id === id)!.dur;
  const end = at('end') + long('end');
  const notes: Note[] = [];
  const inside = (t: number, ...ids: string[]) => ids.some((id) => t >= at(id) && t < at(id) + long(id));
  // Two low lines: his father's engine. They run while he is at sea or his father is alive to talk of it, and stop on the electric boat.
  const quiet = ['wave', 'ears', 'left', 'heart', 'bench', 'fifth'];
  const runs = (t: number) => !inside(t, ...quiet) && !inside(t, 'title', 'phone', 'flood', 'ants');
  for (let i = 0; 1 + i * BEAT < end - 2.4; i++) {
    const t = 1 + i * BEAT;
    if (!runs(t)) continue;
    const loud = inside(t, 'engine', 'third', 'bearing', 'end') ? 1.5 : 1;
    notes.push({ at: t, kind: 'pluck', hz: hz([0, 7, 12, 7][i % 4]!), len: 0.8, gain: 0.13 * loud });
    if (i % 2) notes.push({ at: t, kind: 'pluck', hz: hz([12, 16, 19, 16][(i >> 1) % 4]!), len: 0.6, gain: 0.05 * loud });
    if (loud > 1) notes.push({ at: t, kind: 'knock', hz: i % 4 ? 62 : 82, len: 0.07, gain: 0.045 });
  }
  // The third line, where nothing else has to be heard.
  let beats = 0;
  for (let i = 0; 1 + beats * BEAT < end - 4; i++) {
    const [s, len] = TUNE[i % TUNE.length]!;
    const t = 1 + beats * BEAT;
    beats += len;
    if (inside(t, 'third', 'file', ...quiet, 'end') || t > at('end') - 1) continue;
    notes.push({ at: t, kind: inside(t, 'title', 'phone', 'flood', 'ants') ? 'pluck' : 'hum', hz: hz(24 + s), len: Math.max(0.5, len * BEAT * 0.98), gain: 0.07 });
  }
  // On watch: each line sounds as it is written, and the third one wavers.
  for (let i = 0; i < 8; i++) notes.push({ at: at('third') + 1.8 + i * 0.18, kind: 'hum', hz: hz(12), len: 0.2, gain: 0.07 }, { at: at('third') + 3.3 + i * 0.18, kind: 'hum', hz: hz(24), len: 0.2, gain: 0.06 });
  for (let i = 0; i < 9; i++) notes.push({ at: at('third') + 4.85 + i * 0.16, kind: 'pip', hz: hz(36) * (1 + (rand(i + 3) - 0.5) * 0.13), len: 0.13, gain: 0.05 });
  // The file, and the light going out.
  for (let i = 0; i < 6; i++) notes.push({ at: at('file') + 1.9 + i * 0.7, kind: 'pip', hz: hz(36 + i), len: 0.5, gain: 0.03 });
  notes.push({ at: at('file') + 6.6, kind: 'pluck', hz: hz(24), len: 2.2, gain: 0.16 });
  for (let i = 0; i < 6; i++) notes.push({ at: at('teeth') + 1.8 + i * 0.72, kind: 'pluck', hz: hz(36 + [0, 2, 4, 7, 9, 12][i]!), len: 0.7, gain: 0.09 });
  for (let i = 0; i < 12; i++) notes.push({ at: at('hair') + 1.4 + i * 0.52, kind: 'knock', hz: 1500 + rand(i) * 300, len: 0.03, gain: 0.02 });
  // Mina's ears hear it, his do not: it stops when the picture comes to him.
  const whine = (from: number, to: number, gain: (k: number) => number) => { for (let t = from; t < to; t += 0.7) notes.push({ at: t, kind: 'hum', hz: WHINE, len: 0.95, gain: gain((t - from) / (to - from)) }); };
  whine(at('ears') + 1.7, at('ears') + 5.4, () => 0.03);
  whine(at('bench') + 5, at('bench') + 11, (k) => 0.004 + 0.022 * k);
  // A heart, at the beat of the engine he fell asleep to.
  for (const h of HEART) notes.push({ at: at('heart') + h, kind: 'pluck', hz: 62, len: 0.34, gain: 0.34 }, { at: at('heart') + h + 0.24, kind: 'pluck', hz: 52, len: 0.3, gain: 0.22 });
  for (const [i, s] of [0, 4, 7, 4, 2].entries()) notes.push({ at: at('left') + 1.9 + i * 1.3, kind: 'pluck', hz: hz(12 + s), len: 2, gain: 0.12 });
  for (const [i, s] of [9, 7, 4, 2].entries()) notes.push({ at: at('fifth') + 3.4 + i * 1.6, kind: 'pluck', hz: hz(12 + s), len: 2.4, gain: 0.11 });
  // All three together, once.
  let b = 0;
  for (const [s, len] of TUNE.slice(0, 11)) { notes.push({ at: at('end') + 1.3 + b * 0.4, kind: 'hum', hz: hz(24 + s), len: len * 0.4, gain: 0.1 }); b += len; }
  return notes.toSorted((x, y) => x.at - y.at);
}

export const ravi: Film = {
  slug: 'ravi-menon', title: 'ラヴィの58年', pitch: '機関の音の線でたどる、船の機関士の一生。いちばん高い音を覚えていてください。', born: 1991,
  shots: withFaces(withMoves(shots, RAVI_MOVES, RAVI_ENTER), RAVI_FACES), notes: score(),
  air: {
    title: { river: 1 }, born: { river: 0.6 }, wave: { sea: 1 }, lost: { river: 0.8 }, hair: { sea: 0.6 },
    phone: { river: 0.7 }, flood: { river: 1 }, bench: { river: 0.7 }, fifth: { hum: 0.7 },
  },
};
