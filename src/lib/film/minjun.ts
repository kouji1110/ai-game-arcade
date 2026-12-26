import { MARGIN, clamp01, clear, ease, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { behind, person } from './figures';
import { trip } from './gait';
import { TAU, box, disc, poly, type Ctx } from './kit';
import { pane, snow } from './lucia-props';
import { finger, glints, palm, sheet, swell } from './ravi-props';
import { MINJUN_ENTER, MINJUN_MOVES, withMoves } from './moves';
import { withFaces } from './closeup';
import { MINJUN_FACES } from './minjun-faces';
import {
  COUNT, CRANES, DARKWOOD, DREDGER, FLOOR, KAKI, LAMP, LOADS, LOOKS, NIGHT, PAPER, PENCIL, STEEL, WOOD,
  bus, carrier, chair, claw, crane, evenly, figure, houses, legX, mask, notebook, octopus, plane, plough, pop, seatX, tally, type Peak,
} from './minjun-props';

/**
 * パク・ミンジュン (1979–2050), who counted things. The line of his film lies flat and rises in one peak for each
 * thing somebody has counted: three cranes at first, the pains before his daughter is born, aeroplanes, parcels. It is
 * flat where nobody counts. On the last night it rises three times for the snow plough, and the fourth goes by without.
 */
const wide = (v: View) => v.hw + MARGIN;
const wall = (ctx: Ctx, v: View, bottom: number, colour: string) => { ctx.fillStyle = colour; ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + bottom); };
/** A steady figure's peaks, one after another. */
const row = (t: number, times: readonly number[], x: (i: number) => number, h: number, w: number): Peak[] => times.map((at, i) => ({ x: x(i), h: h * pop(t, at), w }));

/** The harbour from the hill: far mountains, water, the yard with its three cranes standing on `y`. */
function harbour(ctx: Ctx, t: number, a: number, v: View, y: number, k: { far: string; sea: string; crane: string; light: string }) {
  ctx.globalAlpha = a;
  ctx.fillStyle = k.far; ctx.beginPath(); ctx.moveTo(-wide(v), y); for (let x = -wide(v); x <= wide(v); x += 70) ctx.lineTo(x, y - 46 - 34 * Math.sin(x / 210) - rand(x) * 22); ctx.lineTo(wide(v), y); ctx.fill();
  ctx.fillStyle = k.sea; ctx.fillRect(-wide(v), y, wide(v) * 2, 900);
  glints(ctx, t, a, v, y + 4, k.light, 40);
  ctx.globalAlpha = a; box(ctx, -440, y - 8, 880, 14, 0, k.crane);
  for (const [i, c] of CRANES.entries()) crane(ctx, c.x, y - 6, c.s, k.crane, Math.sin(t * 0.25 + i * 2));
  // A hull on the slip, half made.
  poly(ctx, [[-170, y - 8], [-196, y - 58], [-60, y - 58], [-60, y - 40], [-34, y - 40], [-34, y - 8]], k.crane);
}
const DAY = { far: '#9fb9bd', sea: '#5d93a3', crane: '#5a6c78', light: '#dbeceb' };
/** The room at the top of the town: papered wall, oiled floor, the window over the harbour. */
function room(ctx: Ctx, t: number, a: number, v: View, k: { wall: string; sky: string; sea: string; far: string; crane: string; light: string }, cranes = true) {
  ctx.globalAlpha = a; wall(ctx, v, 210, k.wall);
  pane(ctx, WIN.x, WIN.y, WIN.w, WIN.h, k.sky, '#7a5a3f', () => {
    ctx.save(); ctx.translate(WIN.x + WIN.w / 2, 0); ctx.scale(0.62, 0.62);
    if (cranes) harbour(ctx, t, a, v, -84, k);
    else { ctx.globalAlpha = a; ctx.fillStyle = k.far; ctx.fillRect(-900, -120, 1800, 40); ctx.fillStyle = k.sea; ctx.fillRect(-900, -84, 1800, 900); box(ctx, -170, -104, 560, 24, 3, k.crane); glints(ctx, t, a, v, -80, k.light, 40); }
    ctx.restore(); ctx.globalAlpha = a;
  });
  ctx.globalAlpha = a; box(ctx, -wide(v), 196, wide(v) * 2, 16, 0, '#7a5a3f');
}
const WIN = { x: -330, y: -330, w: 660, h: 400 };
const ROOM = { wall: '#ead9b4', sky: '#cfe0dc', sea: DAY.sea, far: DAY.far, crane: DAY.crane, light: DAY.light };
/** The line in that room is the shore below the window, and rises over each crane. */
const overCranes = (t: number, v: View, times: readonly number[]) => tally(v, -58, row(t, times, (i) => CRANES[i]!.x * 0.62, 176, 62));

/** The pains before Hayoon was born: how far apart he wrote them, from seven minutes to one. */
const GAPS = [0, 210, 396, 546, 660, 738, 792, 828, 852] as const;
export const pains = (i: number) => -430 + GAPS[i]!;
export const PAIN = [2, 3.1, 4.1, 4.9, 5.5, 5.95, 6.25, 6.45, 6.6] as const;
/** What the men from the yard say when his mother asks how many ships: [from second, how many]. */
export const SHIPS = [[2.2, 34], [4.6, 51], [7, 120]] as const;
const SEVEN = [2.4, 2.95, 3.5, 4.05, 4.6, 5.15, 5.7] as const;
const EIGHT = [2.5, 3.05, 3.6, 4.15, 4.7, 5.25, 5.8, 7.1] as const;
/** When the plough goes by the window on the last night; nobody counts the fourth. */
export const PASSES = [2.6, 4.9, 7.2, 10.2] as const;

const curtain = (ctx: Ctx, v: View, k: number) => { ctx.fillStyle = clear(NIGHT, k); ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, (v.hh + MARGIN) * 2); };
/** Ticks too close together for the line itself: `n` over the same width. */
function ticks(ctx: Ctx, n: number, y: number, half: number, h: number, colour: string, on: (i: number) => number) {
  ctx.strokeStyle = colour; ctx.lineWidth = Math.max(2.6, Math.min(5, (half / n) * 0.62));
  for (let i = 0; i < n; i++) { const k = on(i); if (k <= 0) continue; const x = evenly(n, i, half); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * k); ctx.stroke(); }
}
/** The steps up to the house: straight up to the right. */
const STEP = { x: -560, y: 250, w: 74, h: 30, n: 18 };
const stepAt = (i: number): Pt => [STEP.x + i * STEP.w, STEP.y - i * STEP.h];
function steps(ctx: Ctx, v: View, colour: string, edge: string) {
  const pts: Pt[] = [[-wide(v) - 200, 900], [-wide(v) - 200, STEP.y]];
  for (let i = 0; i <= STEP.n; i++) { const [x, y] = stepAt(i); pts.push([x, y], [x, y - STEP.h]); }
  pts.push([wide(v) + 900, stepAt(STEP.n)[1] - STEP.h], [wide(v) + 900, 900]); poly(ctx, pts, colour);
  for (let i = 0; i <= STEP.n; i++) { const [x, y] = stepAt(i); box(ctx, x - 3, y - STEP.h, STEP.w + 3, 6, 0, edge); }
}
/** The bird that his mother says is a bird. */
function bird(ctx: Ctx, x: number, y: number, t: number, colour: string) {
  const f = Math.sin(t * 6) * 10;
  ctx.strokeStyle = colour; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 27, y - f); ctx.quadraticCurveTo(x - 9, y - 9, x, y); ctx.quadraticCurveTo(x + 9, y - 9, x + 27, y - f); ctx.stroke();
}

/** Without his glasses, at night. */
const BARE = { ...LOOKS.late.look, glasses: undefined };

const shots: Shot[] = [
  {
    id: 'title', dur: 6.4, caption: '',
    sky: '#f0b98a', ground: '#3f7084', groundY: 20, ink: PAPER, width: 7,
    glow: { x: 330, y: -30, r: 560, colour: '#fff0c4', a: 0.8 },
    line: (t, v) => tally(v, 20, row(t, [2.1, 2.9, 3.7], (i) => CRANES[i]!.x, 262, 96)),
    under: (ctx, t, a, v) => harbour(ctx, t, a, v, 20, { far: '#c99a86', sea: '#4b7c8d', crane: '#4a5563', light: '#ffe2b8' }),
    over: (ctx, _, a, v) => { ctx.globalAlpha = a; houses(ctx, v, (x) => 200 + x * 0.09, 0.12); },
  },
  {
    id: 'born', age: 0, dur: 7.6, caption: '2月、釜山の坂の上の家で生まれる。\n窓から造船所のクレーンが見えた。',
    sky: '#ead9b4', ground: FLOOR, groundY: 208, ink: PENCIL, width: 6,
    line: (t, v) => overCranes(t, v, [2.6, 3.3, 4]),
    under: (ctx, t, a, v) => room(ctx, t, a, v, ROOM),
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, -40, 216, 420, 34, 14, '#c8493f'); box(ctx, -40, 216, 420, 12, 6, '#f3e2c4');
      person(ctx, { ...LOOKS.mother, x: 170, y: 224, h: 400, sit: true, face: -1, baby: 'arms', near: [15, -22], far: [18, -26], nod: 0.28 + Math.sin(t * 1.6) * 0.03, smile: 0.9, t });
      // His father has come off the night shift, and goes first to the feet.
      const k = ramp(t, 3.6, 4.8);
      person(ctx, { ...LOOKS.father, x: lerp(-190, -120, k), y: 262, h: 416, face: 1, sit: true, lean: lerp(0.05, 0.2, k), near: [lerp(16, 27, k), lerp(-14, -26, k)], far: [18, -14], nod: lerp(0, 0.16, k), smile: lerp(0.1, 1, k), t });
    },
  },
  {
    id: 'squid', age: 5, dur: 8.4, caption: '市場の母の店で、干しダコの足を数えるのを手伝う。\n百まで数えられるようになる。',
    sky: '#d98a4e', ground: '#7b4a34', groundY: 214, ink: PAPER, width: 7,
    glow: { x: 0, y: -330, r: 520, colour: '#ffe6ab', a: 0.75 },
    line: (t, v) => tally(v, -262, row(t, [2, 2.55, 3.1, 3.65, 4.2, 4.75, 5.3, 5.85], (i) => legX(i) * 1.02 + 20, 74, 15)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 214, '#c77a44');
      for (let i = -8; i <= 8; i++) box(ctx, i * 150 - 62, -v.hh - MARGIN, 124, 900, 0, i % 2 ? '#cf8650' : '#bd6f3b');
      // Its fellows, further back.
      for (const [x, s] of [[-430, 0.55], [-300, 0.48], [330, 0.5], [455, 0.56], [-640, 0.5], [640, 0.5]] as const) { ctx.globalAlpha = a * 0.55; octopus(ctx, x, -240, s, () => 0, t + x); }
      ctx.globalAlpha = a; box(ctx, 18, -262, 4, 44, 0, PAPER);
      octopus(ctx, 20, -206, 1.02, (i) => ramp(t, 2 + i * 0.55, 2.15 + i * 0.55), t);
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      const at = clamp01((t - 2) / 3.85) * 7; const far = ramp(t, 1.6, 2);
      box(ctx, -340, 206, 170, 56, 4, WOOD);
      person(ctx, { ...LOOKS.boy, x: -250, y: 208, h: 286, face: 1, near: [lerp(14, 30, far), lerp(-46, -76, far) + Math.sin(at * Math.PI * 2) * 1.4], nod: -0.1, sing: t > 2 && t < 6 ? Math.abs(Math.sin((t - 2) * (Math.PI / 0.55))) * 0.7 : 0, smile: 0.7, t });
      person(ctx, { ...LOOKS.mother, x: 300, y: 268, h: 416, face: -1, near: [15, -50], far: [17, -48], nod: 0.1, smile: lerp(0.3, 1, ramp(t, 5.8, 6.4)), t });
      box(ctx, -wide(v), 250, wide(v) * 2, 300, 0, '#8a5638');
      for (let i = -9; i <= 9; i++) { box(ctx, i * 118 - 50, 238, 100, 30, 6, i % 2 ? '#e0c48c' : '#d3a765'); for (let j = 0; j < 6; j++) disc(ctx, i * 118 - 36 + j * 14, 238 - rand(i * 7 + j) * 7, 8, i % 3 ? '#c98b52' : '#9aa9a4'); }
    },
  },
  {
    id: 'desk', age: 12, dur: 8.6, caption: '父の造船所で事故があり、同僚がけがをする。\n父はその夜「おまえは机の仕事をしろ」と言った。',
    sky: '#26323f', ground: '#6d4b2c', groundY: 210, ink: LAMP, width: 5,
    glow: { x: 0, y: -10, r: 520, colour: '#ffd98f', a: 0.6 },
    line: (_, v) => tally(v, 116, []),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 210, '#33404c');
      ctx.globalAlpha = a * 0.3; poly(ctx, [[-26, -150], [26, -150], [330, 210], [-330, 210]], '#ffe2a0'); ctx.globalAlpha = a;
      box(ctx, -3, -v.hh - MARGIN, 6, v.hh + MARGIN - 190, 0, '#0f161d'); poly(ctx, [[-22, -190], [22, -190], [54, -146], [-54, -146]], '#c65a34'); disc(ctx, 0, -144, 15, '#fff0c4');
      box(ctx, -300, -56, 74, 9, 2, DARKWOOD); mask(ctx, -262, -4, 0.62);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const say = ramp(t, 4, 4.6);
      person(ctx, { ...LOOKS.father, x: -228, y: 262, h: 420, sit: true, face: 1, lean: lerp(0.24, 0.12, say), nod: lerp(0.42, 0.06, say), near: [24, -30], far: [26, -30], smile: -0.7, sing: t > 5 && t < 6.6 ? Math.abs(Math.sin(t * 8)) * 0.5 : 0, tone: '#1c2733', dim: 0.16, t });
      person(ctx, { ...LOOKS.boy, grown: 0.45, x: 216, y: 262, h: 338, sit: true, face: -1, nod: 0.05, near: [22, -34], far: [24, -33], smile: -0.3, tone: '#1c2733', dim: 0.12, lit: -1, t });
      box(ctx, -170, 114, 340, 18, 6, WOOD); for (const x of [-150, 132]) box(ctx, x, 128, 18, 116, 2, DARKWOOD);
      box(ctx, 40, 100, 92, 14, 2, PAPER); box(ctx, -110, 92, 40, 22, 5, '#dfe4e0');
    },
  },
  {
    id: 'depths', age: 15, dur: 7.8, caption: '海の地図を見るのが好きになる。\n港の深さの数字をノートに写して集めはじめる。',
    sky: '#7d5a3c', ground: '#6b4a30', groundY: 330, ink: KAKI, width: 7,
    line: (t, v) => {
      // The bottom of the harbour, found one sounding at a time.
      const deep = [0, 54, 96, 70, 132, 168, 120, 40]; const xs = deep.map((_, i) => evenly(8, i, 380));
      return [[-wide(v), -72], [-460, -72], ...xs.map((x, i) => [x, -72 + deep[i]! * ramp(t, 1.7 + i * 0.55, 2 + i * 0.55)] as Pt), [460, -72], [wide(v), -72]];
    },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 900, '#86623f'); for (let i = 0; i < 9; i++) box(ctx, -wide(v), -480 + i * 118, wide(v) * 2, 4, 0, 'rgba(40,20,10,0.22)');
      sheet(ctx, 0, -60, 940, 560, -0.012, '#e9efe3');
      ctx.save(); ctx.beginPath(); ctx.rect(-464, -336, 928, 548); ctx.clip();
      poly(ctx, [[-470, -340], [470, -340], [470, -190], [330, -216], [250, -150], [120, -176], [60, -236], [-80, -210], [-150, -150], [-300, -182], [-470, -140]], '#e3c98d');
      ctx.strokeStyle = '#8fb6bd'; ctx.lineWidth = 3; for (const [d, w] of [[0, 0], [58, 8], [122, 16], [196, 26]] as const) { ctx.beginPath(); for (let x = -470; x <= 470; x += 20) ctx.lineTo(x, -96 + d + Math.sin(x / 90 + d) * (18 + w) + Math.sin(x / 37) * 7); ctx.stroke(); }
      for (let i = 0; i < 44; i++) figure(ctx, (2 + rand(i) * 16).toFixed(1).replace('.0', ''), -430 + rand(i + 9) * 860, -70 + rand(i + 50) * 260, 19, '#5f8792');
      ctx.restore();
      ctx.globalAlpha = a;
      for (let i = 0; i < 8; i++) { const k = ramp(t, 1.8 + i * 0.55, 2.1 + i * 0.55); if (k <= 0) continue; ctx.globalAlpha = a * k; const d = [0, 54, 96, 70, 132, 168, 120, 40][i]!; figure(ctx, ['3', '7', '11', '9', '14', '17', '13', '6'][i]!, evenly(8, i, 380), -72 + d + 42, 32, PENCIL); }
      ctx.globalAlpha = a;
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const i = clamp01((t - 1.8) / 3.85) * 7; const n = Math.min(6, Math.floor(i)); const deep = [0, 54, 96, 70, 132, 168, 120, 40];
      const x = lerp(evenly(8, n, 380), evenly(8, n + 1, 380), ease(i - n)); const y = -72 + lerp(deep[n]!, deep[n + 1]!, ease(i - n));
      finger(ctx, x + 6, y + 4, 0.86, LOOKS.teen.skin, LOOKS.teen.robe, 0.95, true);
    },
  },
  {
    id: 'cochin', age: 27, dur: 8.6, caption: 'インド南部の港の工事へ行く。岸で、海の底を掘る船の絵を\n描いている少年に会い、うまいとほめた。',
    sky: '#f2cf93', ground: '#5c948f', groundY: 24, ink: PENCIL, width: 6,
    glow: { x: -260, y: -120, r: 620, colour: '#fff6cf', a: 0.85 },
    line: (t, v) => [[-wide(v), 24], ...DREDGER.map(([x, y]) => [x * 0.98 - 120, 24 + y * 0.98 + swell(x, t, 3)] as Pt), [wide(v), 24]],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; for (let i = -9; i <= 9; i++) palm(ctx, i * 118 + rand(i) * 50, 22, 62 + rand(i + 5) * 36, t, '#86a077', '#86a077');
      ctx.save(); ctx.translate(-120, 24 + Math.sin(t) * 2); ctx.scale(0.98, 0.98); poly(ctx, DREDGER.slice(0, 11).concat([[34, -50], [146, -50], [126, 0]]), '#b8482f'); box(ctx, -196, -138, 92, 88, 0, '#f1e6cd'); for (let i = 0; i < 3; i++) box(ctx, -186 + i * 27, -124, 17, 18, 1, STEEL);
      box(ctx, -180, -176, 52, 38, 0, '#f1e6cd'); ctx.restore(); glints(ctx, t, a, v, 40, '#d5ebdf', 44);
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      poly(ctx, [[-wide(v), 262], [60, 214], [wide(v), 196], [wide(v), 900], [-wide(v), 900]], '#a9744d'); palm(ctx, 470, 214, 500, t, '#3f7a5a');
      ctx.globalAlpha = a; box(ctx, 96, 150, 150, 86, 6, '#8b6a50');
      const show = ramp(t, 4.4, 5.2);
      person(ctx, { ...LOOKS.ravi, x: 176, y: 156, h: 330, sit: true, chair: 24, face: -1, near: [22, lerp(-18, -30, show)], far: [25, lerp(-12, -26, show)], nod: lerp(0.3, -0.22, show), smile: lerp(0, 0.9, show), t });
      ctx.save(); ctx.translate(98, lerp(98, 64, show)); ctx.rotate(lerp(-0.5, -0.16, show)); box(ctx, -52, -34, 104, 70, 2, PAPER); ctx.strokeStyle = PENCIL; ctx.lineWidth = 7; ctx.scale(0.17, 0.17); ctx.beginPath(); DREDGER.forEach(([x, y]) => ctx.lineTo(x, y + 90)); ctx.stroke(); ctx.restore();
      const go = trip(t, [0.6, 3], [470, 330], 420, 13.5);
      person(ctx, { ...LOOKS.young, x: go.x, walk: go.walk, going: go.going, y: 266, h: 420, face: -1, near: t > 3.4 ? [lerp(8, 24, ramp(t, 5.2, 5.7)), lerp(-42, -72, ramp(t, 5.2, 5.7))] : undefined, nod: 0.14, sing: t > 5.7 && t < 6.6 ? 0.5 : 0, smile: 0.9, t });
    },
  },
  {
    id: 'four', age: 30, dur: 9.4, caption: 'ベトナムの市場で、秤の横の小さな女の子に「いくら」と\n聞かれる。韓国の数え方で答えると、まねをして笑った。',
    sky: '#8cc0a6', ground: '#8b6d50', groundY: 214, ink: PENCIL, width: 7,
    glow: { x: 60, y: -300, r: 560, colour: '#fff7cf', a: 0.7 },
    // One peak for each number she gets out.
    line: (t, v) => tally(v, -218, row(t, [5.4, 6.1, 6.8, 7.5], (i) => evenly(4, i, 210), 96, 34)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 214, '#8cc0a6');
      for (let i = -10; i <= 10; i++) poly(ctx, [[i * 120 - 60, -v.hh - MARGIN], [i * 120 + 60, -v.hh - MARGIN], [i * 120 + 60, -372], [i * 120, -350], [i * 120 - 60, -372]], i % 2 ? '#e8efe0' : '#d9566b');
      for (const [x, c] of [[-440, '#e2b04a'], [-560, '#c65a48'], [470, '#e2b04a'], [600, '#5b9a6a']] as const) { box(ctx, x - 70, 60, 140, 160, 4, '#6f5640'); for (let i = 0; i < 12; i++) disc(ctx, x - 52 + (i % 6) * 21, 54 - Math.floor(i / 6) * 17, 13, c); }
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      const crouch = ramp(t, 1.8, 2.6);
      person(ctx, { ...LOOKS.young, x: 236, y: 268, h: 416, rise: 1 - crouch, face: -1, near: [24, lerp(-52, -78, ramp(t, 2.6, 3))], far: [16, -40], nod: 0.12, sing: t > 2.8 && t < 5 ? Math.abs(Math.sin((t - 2.8) * (Math.PI / 0.55))) * 0.7 : 0, smile: 0.8, t });
      person(ctx, { ...LOOKS.thu4, x: -120, y: 262, h: 248, face: 1, near: [13, -46], far: [12, -46], nod: -0.28, sing: t > 5.3 && t < 7.8 ? Math.abs(Math.sin((t - 5.4) * (Math.PI / 0.7) + 1.2)) * 0.8 : 0, smile: 1, t });
      // The scale, with a fish in its pan.
      box(ctx, -40, 210, 132, 60, 5, '#4f7f9b'); disc(ctx, 26, 238, 22, PAPER); ctx.strokeStyle = '#c8372d'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(26, 238); ctx.lineTo(26 + Math.sin(0.7 + Math.sin(t * 3) * 0.1) * 18, 238 - 16); ctx.stroke();
      ctx.fillStyle = '#c9d2d2'; ctx.beginPath(); ctx.ellipse(26, 200, 84, 15, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#5f7f8d'; ctx.beginPath(); ctx.ellipse(20, 188, 56, 14, 0, 0, TAU); ctx.fill(); poly(ctx, [[70, 188], [100, 172], [98, 204]], '#5f7f8d'); disc(ctx, -20, 185, 3.5, PENCIL);
    },
  },
  {
    id: 'pains', age: 31, dur: 9.2, caption: '娘のハヨンが生まれる。陣痛の間かくを秒まで手帳につけて\nいたら、ヘウォンの母に手帳を取り上げられた。',
    sky: '#2f4d57', ground: '#56757a', groundY: 214, ink: COUNT, width: 7,
    glow: { x: 330, y: 20, r: 430, colour: '#ffeec2', a: 0.5 },
    line: (t, v) => tally(v, -214, row(t, PAIN, pains, 104, 11)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 214, '#3b5c66'); ctx.fillStyle = '#2f4d57'; ctx.fillRect(-wide(v), 60, wide(v) * 2, 154);
      const open = ramp(t, 7.4, 8);
      box(ctx, 250, -160, 210, 374, 4, '#23383f'); box(ctx, 262, -148, 186, 362, 2, '#fff4d0');
      box(ctx, 262 + open * 150, -148, 186 - open * 150, 362, 2, '#7fa19c'); if (open < 0.4) box(ctx, 318, -104, 74, 84, 4, '#ffeec2');
      if (open > 0) { ctx.globalAlpha = a * open * 0.45; poly(ctx, [[262, 214], [412, 214], [300, 480], [-60, 480]], '#fff0c4'); }
      ctx.globalAlpha = a; box(ctx, 318, -198, 78, 26, 4, t < 7.4 ? '#c8372d' : '#5a7f7a');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      box(ctx, -260, 156, 330, 18, 5, '#c7a36a'); for (const x of [-242, 40]) box(ctx, x, 170, 13, 94, 1, '#23383f');
      const snatch = ramp(t, 6.7, 7.05); const up = ramp(t, 7.5, 8.3);
      person(ctx, { ...LOOKS.young, x: -110, y: 162, h: 420, sit: true, chair: 24, face: 1, near: [lerp(18, 22, snatch), lerp(-24, -34, snatch)], far: [22, lerp(-17, -30, snatch)], nod: lerp(0.36, -0.16, snatch), smile: lerp(-0.1, 0.5, up), tone: '#1c343c', dim: 0.1, t });
      const go = trip(t, [4.6, 6.4], [300, 74], 410, 12);
      const hx = lerp(-12, 40, snatch); const hy = lerp(62, -36, snatch);
      if (t > 4.4) person(ctx, { ...LOOKS.inlaw, x: go.x, walk: go.walk, going: go.going, y: 268, h: 404, face: -1, near: t > 6.2 ? [lerp(21, 9, snatch), lerp(-50, -75, snatch)] : undefined, nod: 0.14, smile: -0.9, sing: t > 7 && t < 7.4 ? 0.6 : 0, tone: '#1c343c', dim: 0.1, t });
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(lerp(-0.35, 0.3, snatch)); box(ctx, -30, -20, 60, 40, 3, '#2d5a48'); box(ctx, -26, -17, 52, 34, 2, PAPER); ctx.restore();
    },
  },
  {
    id: 'when', age: 34, dur: 8.8, caption: 'ペルシャ湾の現場が三年目に入る。電話でハヨンが言う。\n「アッパ、いつ、くる」。いつ帰るか答えられなかった。',
    sky: '#1d2c40', ground: '#5b4a3c', groundY: 214, ink: COUNT, width: 6,
    line: (_, v) => [[-wide(v), -40], [-300, -40], [-255, -104], [255, -104], [300, -40], [wide(v), -40]],
    gap: (t) => [0.5, 0.012 + 0.016 * ramp(t, 4.4, 5.4)],
    under: (ctx, t, a, v) => {
      // Left, the camp at the edge of the desert; right, home.
      ctx.globalAlpha = a; box(ctx, 0, -v.hh - MARGIN, wide(v), v.hh + MARGIN + 214, 0, '#e7cf9f'); box(ctx, 0, 214, wide(v), 900, 0, FLOOR);
      for (let i = 0; i < 40; i++) disc(ctx, -lerp(20, v.hw + 60, rand(i)), -v.hh + rand(i + 60) * (v.hh + 40), 1.6 + rand(i + 7) * 2, '#c9d6de');
      poly(ctx, [[-wide(v), 214], [-wide(v), 150], [-620, 120], [-380, 158], [-160, 134], [0, 160], [0, 214]], '#3f3a3c');
      box(ctx, -900, -20, 500, 236, 3, '#a9794a'); for (let i = 0; i < 12; i++) box(ctx, -890 + i * 41, -14, 10, 224, 0, '#97683d');
      box(ctx, 330, -200, 130, 150, 4, '#7a5a3f'); box(ctx, 340, -190, 110, 130, 2, '#9cc3c4'); box(ctx, 430, 90, 260, 126, 4, WOOD);
      ctx.globalAlpha = a; box(ctx, -5, -v.hh - MARGIN, 10, 2400, 0, PAPER);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const asks = t > 2.6 && t < 4.6 ? Math.abs(Math.sin((t - 2.6) * 4.7)) * 0.7 : 0;
      person(ctx, { ...LOOKS.young, x: -262, y: 268, h: 420, face: 1, call: true, near: [7, -84], far: [4, -40], nod: lerp(0.02, 0.24, ramp(t, 4.6, 5.8)), smile: lerp(0.6, -0.6, ramp(t, 4.6, 5.8)), tone: '#152136', dim: 0.24, t });
      person(ctx, { ...LOOKS.hayoon3, x: 246, y: 264, h: 236, face: -1, call: true, near: [8, -72], far: [6, -34], nod: -0.1, sing: asks, smile: 0.6, t });
    },
  },
  {
    id: 'one', age: 37, dur: 9.6, caption: 'ハヨンが祖父の溶接の面をかぶり、海のほうを向いて\n「ひとつだけある」と言う。',
    sky: '#ead9b4', ground: FLOOR, groundY: 208, ink: PENCIL, width: 6,
    line: (t, v) => tally(v, -58, [{ x: 70, h: 120 * pop(t, 8.1), w: 34 }]),
    under: (ctx, t, a, v) => {
      room(ctx, t, a, v, { ...ROOM, wall: '#dcc9a6', sky: '#f3d7a2', sea: '#a9b7a4', far: '#d2b795', light: '#fff4cf' });
      ctx.globalAlpha = a; ctx.save(); ctx.beginPath(); ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h); ctx.clip(); disc(ctx, 70, -128, 27, '#fffbe6'); ctx.globalAlpha = a * 0.5; box(ctx, 56, -52, 28, 120, 10, '#fffbe6'); ctx.restore(); ctx.globalAlpha = a;
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const on = ramp(t, 1.9, 2.5);
      person(ctx, { ...LOOKS.oldFather, x: -238, y: 268, h: 410, face: 1, near: [15, -46], far: [12, -46], nod: 0.12, smile: 0.5, t });
      person(ctx, { ...LOOKS.mid, x: 296, y: 268, h: 418, face: -1, near: [14, -48], far: [12, -48], nod: 0.1, smile: 0.4, t });
      person(ctx, { ...LOOKS.hayoon6, x: 10, y: 262, h: 258, face: 1, near: [13, lerp(-60, -72, on)], far: [15, lerp(-60, -70, on)], nod: -0.05, t });
      mask(ctx, 20 + lerp(16, 0, on), lerp(150, 70, on), 0.72);
    },
  },
  {
    id: 'bus', age: 41, dur: 8.8, caption: '感染症の春、市場に行けない母が、窓から見えるバスの客を\n数えて電話で知らせてくる。「きょうは、2人」。',
    sky: '#cfdcd2', ground: '#8b8f8d', groundY: 166, ink: PENCIL, width: 7,
    line: (t, v) => tally(v, -86, row(t, [4, 4.7], (i) => [seatX(2) + 60, seatX(6) + 60][i]!, 92, 32)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; houses(ctx, v, (x) => -186 + x * 0.1, 0, 40); ctx.globalAlpha = a * 0.5; box(ctx, -wide(v), -360, wide(v) * 2, 520, 0, '#cfdcd2'); ctx.globalAlpha = a; box(ctx, -wide(v), 150, wide(v) * 2, 16, 0, '#b9b4a3');
      // Her house, close by, with its window open.
      box(ctx, -470, -396, 300, 250, 2, '#5f93a8'); box(ctx, -482, -408, 324, 18, 2, '#3f5d70');
      pane(ctx, -400, -350, 160, 140, '#f5dfa8', DARKWOOD, () => {
        behind(ctx, -212, { ...LOOKS.oldMother, x: -326, y: 0, h: 250, face: 1, call: true, near: [7, -84], far: [16, -52], nod: 0.2, sing: t > 5 && t < 6.6 ? Math.abs(Math.sin(t * 6)) * 0.6 : 0, smile: 0.2, t }); ctx.globalAlpha = a;
      });
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const x = t < 6.8 ? lerp(-1500, 60, 1 - (1 - clamp01((t - 0.4) / 2.9)) ** 2) : 60 + ((t - 6.8) ** 2) * 330;
      bus(ctx, x, 234, (seat, cx, cy) => {
        if (seat !== 2 && seat !== 6) return;
        const lit = t > (seat === 2 ? 4 : 4.7) ? 1 : 0; if (lit) { ctx.fillStyle = '#ffe9a8'; ctx.fillRect(cx - 28, cy - 66, 56, 104); }
        ctx.save(); ctx.translate(cx, cy); disc(ctx, 0, -22, 14, seat === 2 ? '#3a3238' : '#c9c6c2'); box(ctx, -17, -6, 34, 60, 10, seat === 2 ? '#8a5a78' : '#6b7d8a'); disc(ctx, 3, -18, 12, LOOKS.young.skin); box(ctx, -5, -17, 20, 11, 4, '#f7f9f8'); ctx.restore();
      });
    },
  },
  {
    id: 'third', age: 44, dur: 9.6, caption: 'ハヨンが古い手帳を見つける。だんだん短くなる数字を\n指でたどって「これ、何が近づいてきてるの」と聞いた。',
    sky: '#8a6142', ground: '#6b4a30', groundY: 330, ink: PENCIL, width: 6,
    line: (_, v) => [[-wide(v), 6], ...PAIN.flatMap((__, i) => { const x = pains(i) * 0.96; return [[x - 11, 6], [x, -92], [x + 11, 6]] as Pt[]; }), [wide(v), 6]],
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 900, '#96704d'); for (let i = 0; i < 9; i++) box(ctx, -wide(v), -480 + i * 118, wide(v) * 2, 4, 0, 'rgba(40,20,10,0.22)');
      notebook(ctx, 0, -60, 950, 520, 0.012);
      for (const [i, s] of ['7:00', '6:40', '5:00', '3:50', '2:35', '1:50'].entries()) figure(ctx, s, (pains(i) + pains(i + 1)) * 0.48, 54, [34, 32, 28, 22, 17, 13][i]!, PENCIL);
      figure(ctx, '3', -424, -262, 44, KAKI);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const k = clamp01((t - 2) / 5.4);
      // Along the page as the pains came, faster and faster.
      const x = lerp(pains(0), pains(8), 1 - (1 - k) ** 1.7) * 0.96;
      finger(ctx, x + 4, 14, 0.8, LOOKS.hayoon13.skin, LOOKS.hayoon13.robe, 0.92);
    },
  },
  {
    id: 'you', age: 44, dur: 6, caption: '「おまえだ」とミンジュンは言った。',
    sky: '#4f4a56', ground: '#6b4a30', groundY: 212, ink: COUNT, width: 6,
    glow: { x: 0, y: -60, r: 520, colour: '#ffdf9c', a: 0.55 },
    line: (_, v) => [[-wide(v), -230], ...PAIN.flatMap((__, i) => { const x = pains(i); return [[x - 11, -230], [x, -326], [x + 11, -230]] as Pt[]; }), [wide(v), -230]],
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 212, '#5b5563'); box(ctx, -470, -150, 250, 362, 3, DARKWOOD);
      for (let r = 0; r < 4; r++) { let x = -458; let n = r * 20; while (x < -240) { const w = 13 + rand(n) * 16; box(ctx, x, -136 + r * 88 + rand(n + 3) * 14, w, 74 - rand(n + 3) * 14, 1, ['#8fa9a2', '#c9803a', '#e2d3ae', '#5c7da0', '#a84f4f'][Math.floor(rand(n + 5) * 5)]!); x += w + 2; n++; } box(ctx, -470, -62 + r * 88, 250, 8, 0, '#3c261a'); }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      person(ctx, { ...LOOKS.hayoon13, x: -70, y: 266, h: 384, face: 1, near: [18, -48], far: [21, -46], nod: lerp(0.2, -0.08, ramp(t, 1.6, 2.2)), smile: lerp(0, 0.5, ramp(t, 4.8, 5.4)), tone: '#241c2a', dim: 0.1, t });
      box(ctx, -18, 78, 58, 40, 3, '#2d5a48'); box(ctx, -14, 74, 50, 38, 2, PAPER);
      person(ctx, { ...LOOKS.mid, x: 150, y: 268, h: 420, face: -1, near: [12, -46], far: [10, -46], nod: 0.14, smile: 0.7, sing: t > 1.7 && t < 2.3 ? 0.4 : 0, tone: '#241c2a', dim: 0.1, t });
    },
  },
  {
    id: 'waiting', age: 49, dur: 10, caption: '大学の聞きとり試験のあいだ、国じゅうの飛行機が降りられない。\n上で待つ飛行機を母は七機、海の上のミンジュンは八機数えた。',
    sky: '#a9cbd3', ground: '#4d8494', groundY: 66, ink: PENCIL, width: 6,
    glow: { x: 0, y: -260, r: 560, colour: '#fffbe2', a: 0.7 },
    line: (t, v) => tally(v, -332, [...row(t, SEVEN, (i) => -446 + i * 57, 56, 16), ...row(t, EIGHT, (i) => 48 + i * 57, 56, 16)]),
    gap: (t) => [0.5, 0.012 * ramp(t, 1.6, 2)],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      for (let i = 0; i < 5; i++) { ctx.globalAlpha = a * 0.55; const x = -620 + i * 300 + t * 5; box(ctx, x, -120 + rand(i) * 130, 190 + rand(i + 3) * 90, 20, 10, '#e8f1ef'); }
      ctx.globalAlpha = a;
      // Round and round, one behind another, until the bell.
      for (let i = 0; i < 7; i++) { const g = t * 0.32 + (i / 7) * TAU; const back = Math.sin(g) < 0; plane(ctx, Math.cos(g) * 330, -168 + Math.sin(g) * 76, back ? 0.62 : 0.86, Math.cos(g) * 0.1, back ? 1 : -1, back ? '#e6ece8' : '#fdfaf0'); }
      bird(ctx, lerp(150, 330, t / 10), 18 + Math.sin(t) * 6, t, '#fffdf4');
      glints(ctx, t, a, v, 76, '#d5e8e6', 40);
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      poly(ctx, [[-wide(v), 40], [-560, 60], [-250, 170], [-120, 330], [-120, 900], [-wide(v), 900]], '#6f8f6d');
      box(ctx, -492, 20, 250, 210, 2, '#5f93a8'); box(ctx, -506, 6, 278, 18, 2, '#3f5d70'); pane(ctx, -420, 56, 136, 118, '#f5dfa8', DARKWOOD, () => { behind(ctx, 172, { ...LOOKS.oldMother, x: -358, y: 0, h: 210, face: 1, near: [20, -84], far: [16, -52], nod: -0.4, sing: 0.2, t }); ctx.globalAlpha = a; });
      // The made island, the machines on it standing still.
      box(ctx, 90, 190, wide(v), 700, 6, '#b89a68'); box(ctx, 90, 190, wide(v), 14, 4, '#d2b884');
      box(ctx, 400, 128, 90, 64, 4, '#e0a53a'); box(ctx, 476, 60, 12, 80, 2, '#e0a53a'); disc(ctx, 424, 190, 15, PENCIL); disc(ctx, 470, 190, 15, PENCIL);
      person(ctx, { ...LOOKS.mid, robe: '#e8a23a', trim: '#f7f0de', head: 'flat', cloth: '#f4f4ee', x: 256, y: 206, h: 250, face: -1, near: [18, -90], far: [13, -48], nod: -0.42, look: { ...LOOKS.mid.look, lines: 0.55 }, t });
    },
  },
  {
    id: 'nets', age: 56, dur: 9.8, caption: '海を掘る船の爪を直しに、北九州の工場へ行く。三つ数えると\n四つめを言ったのは、市場で四まで教えた女の子だった。',
    sky: '#53636b', ground: '#3a444a', groundY: 216, ink: COUNT, width: 7,
    glow: { x: 150, y: -330, r: 560, colour: '#ffe7b4', a: 0.55 },
    line: (t, v) => tally(v, -234, row(t, [2.4, 3.1, 3.8, 5.2], (i) => evenly(4, i, 210), 96, 34)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 216, '#5f7078'); for (let i = -9; i <= 9; i++) box(ctx, i * 150 - 6, -v.hh - MARGIN, 12, v.hh + MARGIN + 216, 0, '#4e5e66');
      box(ctx, -wide(v), -236, wide(v) * 2, 16, 0, '#39464d');
      for (let i = 0; i < 4; i++) claw(ctx, evenly(4, i, 210), -120, 0.74, ramp(t, [2.4, 3.1, 3.8, 5.2][i]!, [2.4, 3.1, 3.8, 5.2][i]! + 0.2), Math.sin(t * 0.8 + i) * 0.014);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const turn = ramp(t, 5.4, 6);
      person(ctx, { ...LOOKS.mid, look: { ...LOOKS.mid.look, lines: 0.65 }, hair: '#77757a', x: -330, y: 268, h: 414, face: 1, near: [lerp(26, 15, turn), lerp(-88, -48, turn)], far: [13, -46], nod: lerp(-0.1, 0, turn), sing: t > 2.3 && t < 4.2 ? Math.abs(Math.sin((t - 2.4) * (Math.PI / 0.7) + 1.2)) * 0.6 : 0, t });
      person(ctx, { ...LOOKS.thu, x: 340, y: 268, h: 398, face: -1, near: [17, -50], far: [19, -47], nod: -0.06, sing: t > 5.1 && t < 5.6 ? 0.7 : 0, smile: 0.7, t });
    },
  },
  {
    id: 'ships', age: 57, dur: 10, caption: '父が亡くなる。船を何隻つくったのか、母は造船所の人たちに\n聞いてまわる。三十四、五十一、百二十。答えは全部ちがった。',
    sky: '#d8d2c2', ground: '#b08c58', groundY: 208, ink: PENCIL, width: 5,
    line: (_, v) => tally(v, -262, []),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 208, '#dcd6c6'); box(ctx, -wide(v), 196, wide(v) * 2, 14, 0, '#8d7a5d');
      // The white flowers, and the mask instead of a picture.
      box(ctx, -110, -80, 220, 270, 4, '#f4f1e8'); for (let i = 0; i < 46; i++) disc(ctx, -120 + rand(i) * 240, 10 + rand(i + 60) * 150, 13 + rand(i + 9) * 7, i % 4 ? '#ffffff' : '#ece8d6'); for (let i = 0; i < 46; i += 3) disc(ctx, -120 + rand(i) * 240, 10 + rand(i + 60) * 150, 5, '#e9c65a');
      mask(ctx, 0, -40, 0.86);
      const now = SHIPS.findLastIndex(([at]) => t >= at); if (now < 0) return;
      const [at, n] = SHIPS[now]!; ticks(ctx, n, -262, 440, 62, PENCIL, (i) => ramp(t, at + (i / n) * 0.9, at + 0.12 + (i / n) * 0.9));
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      const men = [[-390, '#6b6256', 'flat', 0.1], [-250, '#4f5d6b', 'grey', 0.7], [262, '#7a6a58', 'grey', 0.4], [408, '#5c6b5d', 'flat', 0.9]] as const;
      const says = [1, 2, 3];
      for (const [i, [x, robe, head, own]] of men.entries()) {
        const mine = SHIPS.find((_, j) => says[j] === i); const loud = mine && t > mine[0] && t < mine[0] + 1.8 ? 1 : 0;
        person(ctx, { skin: ['#c99772', '#d3a27c', '#c08c66', '#cf9f7a'][i]!, robe, trim: '#e6e0d0', head, cloth: '#3b3f46', hair: '#c9c6c2', cut: 'trousers', legs: '#33363c', look: { wide: 1 + own * 0.14, jaw: 0.5 + own * 0.4, nose: i % 2 ? 'round' : 'long', eyes: i % 2 ? 'narrow' : 'droop', brow: 1.6, lines: 0.8, stout: 0.95 + own * 0.2, ...(i === 2 ? { beard: 'stubble' as const } : {}) }, x, y: 252, h: 372, sit: true, face: x < 0 ? 1 : -1, near: loud ? [24, -62 + Math.sin(t * 9) * 3] : [16, -14], far: [18, -12], sing: loud * (0.5 + 0.5 * Math.abs(Math.sin(t * 10))), nod: loud ? -0.14 : 0.08, smile: 0.1, t });
      }
      const go = t < 6.4 ? trip(t, [2.9, 4.3], [-122, 60], 372, 12) : trip(t, [6.4, 6.9], [60, 76], 372, 12);
      person(ctx, { ...LOOKS.oldMother, robe: '#f3f0e6', trim: '#d9d3c2', pattern: 'plain', x: go.x, walk: go.walk, going: go.going, y: 270, h: 372, face: t < 2.8 ? -1 : 1, near: go.going > 0.2 ? undefined : [21, -50], nod: 0.16, sing: (t > 1.6 && t < 2.1) || (t > 4.2 && t < 4.6) ? 0.5 : 0, smile: -0.3, t });
    },
  },
  {
    id: 'same', age: 61, dur: 9.8, caption: '海を埋めた島の空港が開く。一機が上がった。「一」と母が言い、\n「一」とミンジュンも言った。数が合ったのは、はじめて。',
    sky: '#ead9b4', ground: FLOOR, groundY: 208, ink: PENCIL, width: 6,
    line: (t, v) => tally(v, -58, [{ x: 0, h: 150 * pop(t, 4.4), w: 40 }]),
    under: (ctx, t, a, v) => {
      room(ctx, t, a, v, { ...ROOM, sky: '#bfdce2' }, false);
      ctx.save(); ctx.beginPath(); ctx.rect(WIN.x + 8, WIN.y + 8, WIN.w - 16, WIN.h - 16); ctx.clip(); ctx.globalAlpha = a;
      const k = clamp01((t - 2.6) / 6); plane(ctx, lerp(-150, 300, k), lerp(-86, -300, k ** 1.5), lerp(0.6, 0.95, k), -0.42 * ramp(k, 0, 0.35)); ctx.restore(); ctx.globalAlpha = a;
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const say = t > 4.3 && t < 4.9 ? 0.6 : 0; const he = t > 5.1 && t < 5.7 ? 0.6 : 0; const look = ramp(t, 6.4, 7);
      person(ctx, { ...LOOKS.oldMother, x: -210, y: 262, h: 366, sit: true, face: 1, near: [18, -20], far: [20, -18], nod: lerp(-0.26, -0.02, look), sing: say, smile: lerp(0.1, 1, look), t });
      person(ctx, { ...LOOKS.late, hair: '#8d8b8e', x: 224, y: 262, h: 404, sit: true, face: -1, near: [20, -14], far: [22, -12], nod: lerp(-0.26, 0.04, look), sing: he, smile: lerp(0.1, 1, look), t });
      box(ctx, -56, 218, 112, 12, 5, WOOD); disc(ctx, -18, 212, 12, '#d9632e'); disc(ctx, 6, 212, 12, '#e07a35'); disc(ctx, -6, 196, 12, '#e58a3f');
    },
  },
  {
    id: 'hundred', age: 66, dur: 9.8, caption: '夕方に百まで数えた。「百のあとは、なんだった」と母が聞く。\n百一だと教えると、母は「まだあるの」と言った。',
    sky: '#c98c6a', ground: '#a8763f', groundY: 208, ink: PENCIL, width: 5,
    glow: { x: 0, y: -130, r: 560, colour: '#ffdc9a', a: 0.6 },
    line: (_, v) => tally(v, -58, []),
    under: (ctx, t, a, v) => {
      room(ctx, t, a, v, { ...ROOM, wall: '#d6a67c', sky: '#f2a36b', far: '#a86f68', sea: '#8d6f7a', crane: '#59485a', light: '#ffd9a2' }, false);
      ctx.globalAlpha = a; ticks(ctx, 100, -58, 306, 46, PENCIL, (i) => ramp(t, 1.4 + (i / 100) * 2.6, 1.5 + (i / 100) * 2.6));
      const last = pop(t, 8.6); if (last > 0) { ctx.strokeStyle = COUNT; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(318, -58); ctx.lineTo(318, -58 - 84 * last); ctx.stroke(); }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      person(ctx, { ...LOOKS.oldMother, x: -210, y: 262, h: 360, sit: true, face: 1, near: [18, -20], far: [20, -18], nod: -0.12, sing: t > 4.4 && t < 5.2 ? 0.5 : 0, tone: '#5b2f2a', dim: 0.1, t });
      person(ctx, { ...LOOKS.late, x: 224, y: 262, h: 402, sit: true, face: -1, near: [20, -14], far: [22, -12], nod: 0.02, smile: 0.6, sing: t > 5.3 && t < 5.7 ? 0.5 : 0, tone: '#5b2f2a', dim: 0.1, t });
    },
  },
  {
    id: 'silence', age: 68, dur: 8.6, caption: '1月の明け方、母が亡くなる。となりの部屋にいた\nミンジュンは、数える声がしないので起きた。',
    sky: '#1c2a3c', ground: '#3a3a40', groundY: 208, ink: '#8fa4b5', width: 5,
    glow: { x: 300, y: -90, r: 420, colour: '#9cb7cc', a: 0.32 },
    line: (_, v) => tally(v, -262, []),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 208, '#26374a'); box(ctx, -wide(v), 196, wide(v) * 2, 14, 0, '#1a2430');
      // The paper door between the two rooms.
      box(ctx, 66, -196, 330, 400, 3, '#1a2430'); for (const x of [78, 236]) { box(ctx, x, -184, 148, 376, 1, clear('#b9cbd6', 0.34 + 0.16 * ramp(t, 3, 8))); for (let i = 1; i < 4; i++) box(ctx, x + i * 37 - 2, -184, 4, 376, 0, '#1a2430'); for (let i = 1; i < 7; i++) box(ctx, x, -184 + i * 54, 148, 4, 0, '#1a2430'); }
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a; const up = ramp(t, 4.5, 5.7);
      box(ctx, -420, 224, 400, 34, 14, '#5f7f8c'); box(ctx, -420, 214, 92, 26, 12, '#cfd8da');
      if (up < 0.08) { ctx.save(); ctx.translate(-360, 214); ctx.rotate(-Math.PI / 2 + 0.12); person(ctx, { ...LOOKS.late, look: BARE, x: 0, y: 330, h: 400, face: 1, shut: 1, tone: '#101b2b', dim: 0.42, t: 1 }); ctx.restore(); }
      else person(ctx, { ...LOOKS.late, look: BARE, x: -250, y: 246, h: 400, sit: true, face: 1, lean: lerp(-0.9, 0.03, up), near: [18, -14], far: [20, -12], nod: lerp(0.3, -0.06, up), smile: -0.3, tone: '#101b2b', dim: 0.42, t });
      ctx.globalAlpha = a; ctx.fillStyle = '#6f8f9c'; ctx.beginPath(); ctx.moveTo(-340, 262); ctx.quadraticCurveTo(-200, lerp(196, 222, up), -14, 232); ctx.lineTo(-10, 262); ctx.fill();
    },
  },
  {
    id: 'parcels', age: 70, dur: 10, caption: '無人の機械が荷物を降ろす石段のいすから、立てなくなる。\n頭の上で六つ待った。六つめが、忘れてきた薬だった。',
    sky: '#bcd6d6', ground: '#8f8a7c', groundY: 700, ink: KAKI, width: 6,
    glow: { x: 300, y: -330, r: 560, colour: '#fff8da', a: 0.7 },
    line: (t, v) => tally(v, -372, row(t, [1.9, 2.4, 2.9, 3.4, 3.9, 4.4], (i) => evenly(6, i, 330), 62, 24)),
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; houses(ctx, v, (x) => -25 - x * 0.405, 0, 90); },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; steps(ctx, v, '#9a958a', '#c9c4b5');
      const [sx, sy] = stepAt(4); const seat = sy - 122; const cx = sx + 24;
      chair(ctx, cx, seat + 34, 0.98);
      person(ctx, { ...LOOKS.late, x: cx, y: seat + 34, h: 400, sit: true, chair: 21, face: 1, near: [27, -19], far: [28, -17], nod: lerp(-0.24, -0.04, ramp(t, 5, 5.6)), smile: lerp(-0.4, 0.8, ramp(t, 7.6, 8.4)), t });
      // They come down in their order, and he is what they come down on.
      let pile = seat + 34 - 74;
      for (const [i, load] of LOADS.entries()) {
        const at = 5 + i * 0.56; const k = ramp(t, at, at + 0.62); const x0 = evenly(6, i, 330); const y0 = -296 + ((i + 1) % 2) * 30;
        const rest = i === 3 ? seat + 34 - 238 : i === 2 ? seat + 34 - 78 : pile; const rx = i === 3 ? cx + 6 : i === 2 ? cx + 26 : cx + 98; if (i !== 3 && i !== 2) pile -= load.h + 2;
        const x = lerp(x0, rx, k); const y = lerp(y0 + 26 + load.h, rest, k);
        const away = ramp(t, at + 0.6, at + 1.5);
        const [mx, my] = away > 0 ? [lerp(rx, rx + 420, away), lerp(rest - load.h - 26, -520, away)] : [x, y - load.h - 26];
        ctx.save(); ctx.translate(x, y); load.draw(ctx); ctx.restore();
        carrier(ctx, mx, my, t, i === 5 ? KAKI : '#e9ede8', away > 0 ? undefined : () => {});
      }
    },
  },
  {
    id: 'five', age: 71, dur: 8.4, caption: '孫のナミの二歳の祝い。ナミは一、二、五と数えた。\n三を教えても五と言った。',
    sky: '#f0dcb8', ground: '#c99a62', groundY: 210, ink: PENCIL, width: 7,
    glow: { x: 0, y: -260, r: 560, colour: '#fff5d2', a: 0.7 },
    // One, two, and five, where five would be.
    line: (t, v) => tally(v, -226, row(t, [2.2, 3, 4.6], (i) => [-280, -140, 280][i]!, 98, 34)),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; wall(ctx, v, 210, '#f0dcb8');
      pane(ctx, 250, -150, 190, 210, '#c7d6dd', '#8b6a48', () => { box(ctx, 250, 10, 190, 60, 0, '#eef4f5'); for (let i = 0; i < 26; i++) disc(ctx, 250 + rand(i) * 190, -150 + ((rand(i + 9) * 230 + t * (18 + rand(i) * 16)) % 230), 3, '#ffffff'); });
      ctx.globalAlpha = a; box(ctx, -wide(v), 198, wide(v) * 2, 14, 0, '#a87a48');
      // The welder's mask came with Hayoon to Sapporo.
      box(ctx, -60, -56, 120, 8, 2, WOOD); mask(ctx, 0, -102, 0.6);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const three = ramp(t, 5.4, 5.8);
      person(ctx, { ...LOOKS.hayoon13, grown: 1, look: { ...LOOKS.hayoon13.look, lines: 0.35 }, x: -330, y: 268, h: 404, face: 1, near: [15, -48], far: [13, -48], nod: 0.14, smile: 0.9, t });
      person(ctx, { ...LOOKS.late, x: 230, y: 262, h: 402, sit: true, face: -1, near: [lerp(20, 25, three), lerp(-20, -52, three)], far: [20, -14], nod: 0.1, sing: t > 5.5 && t < 6 ? 0.5 : 0, smile: 0.9, t });
      box(ctx, -50, 226, 150, 12, 5, WOOD); box(ctx, 0, 192, 60, 34, 6, '#fff7ea'); for (const x of [18, 40]) { box(ctx, x - 2, 172, 4, 20, 1, '#d8493f'); disc(ctx, x, 169, 4.5, COUNT); }
      const says = [2.2, 3, 4.6, 6.4].some((s) => t > s && t < s + 0.42) ? 0.8 : 0;
      person(ctx, { ...LOOKS.nami, x: -130, y: 264, h: 206, face: 1, near: [13, -58 - says * 8], far: [12, -44], nod: -0.12, sing: says, smile: 1, t });
    },
  },
  {
    id: 'plough', age: 71, dur: 13, caption: '12月の夜中、雪がふる。通る車を数えると言って窓の前に残り、\n明け方そこで亡くなった。手帳には時刻が三つ書いてあった。',
    sky: '#1b2738', ground: '#141c28', groundY: 236, ink: COUNT, width: 6,
    line: (t, v) => tally(v, -346, row(t, PASSES.slice(0, 3).map((p) => p + 0.7), (i) => evenly(3, i, 190), 78, 30)),
    under: (ctx, t, a, v) => {
      const dawn = ramp(t, 9, 12.4);
      ctx.globalAlpha = a; box(ctx, -470, -300, 940, 480, 3, '#243449'); ctx.globalAlpha = a * dawn; box(ctx, -470, -300, 940, 480, 3, '#a9b8c9');
      ctx.globalAlpha = a; ctx.save(); ctx.beginPath(); ctx.rect(-470, -300, 940, 480); ctx.clip();
      // The houses over the road, their roofs deep in snow.
      for (let i = 0; i < 6; i++) { const x = -470 + i * 165; const h = 120 + rand(i + 4) * 70; box(ctx, x, 60 - h, 142, h + 40, 0, dawn > 0 ? '#3d4d62' : '#1c2a3d'); poly(ctx, [[x - 12, 62 - h], [x + 20, 22 - h], [x + 122, 22 - h], [x + 154, 62 - h]], '#c9d6e2'); if (i === 2) box(ctx, x + 50, 92 - h, 26, 32, 1, LAMP); }
      box(ctx, -470, 62, 940, 130, 0, '#b8c8d8');
      ctx.globalAlpha = a * (1 - dawn) * 0.45; box(ctx, -470, 62, 940, 130, 0, '#1b2a40'); ctx.globalAlpha = a;
      box(ctx, -282, -160, 7, 230, 0, '#2a3546'); disc(ctx, -288, -158, 10, LAMP); ctx.globalAlpha = a * 0.3 * (1 - dawn); poly(ctx, [[-300, -154], [-276, -154], [-170, 120], [-400, 120]], LAMP); ctx.globalAlpha = a;
      for (const p of PASSES) if (t > p - 0.1 && t < p + 1.9) { box(ctx, -470, 128, 940 * clamp01((t - p) / 1.7), 26, 0, '#8ea3b8'); plough(ctx, lerp(-640, 660, (t - p) / 1.8), 150, 0.86, t); }
      snow(ctx, t, a * (1 - dawn * 0.75), v, 150);
      ctx.restore(); ctx.globalAlpha = a;
      for (const [x, w] of [[-484, 18], [-9, 18], [466, 18]] as const) box(ctx, x, -312, w, 506, 0, '#3a2c26'); box(ctx, -484, -316, 968, 18, 0, '#3a2c26'); box(ctx, -500, 178, 1000, 22, 2, '#4a3830');
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a; const rest = ramp(t, 9.2, 10); const dawn = ramp(t, 9, 12.4);
      const dim = lerp(0.6, 0.26, dawn);
      box(ctx, 392, -20, 14, 200, 6, '#4a3830'); box(ctx, 254, 166, 150, 15, 4, '#4a3830'); for (const x of [260, 390]) box(ctx, x, 178, 14, 92, 2, '#33251f');
      person(ctx, { ...LOOKS.late, x: 316, y: 168, h: 416, sit: true, chair: 22, face: -1, near: [lerp(20, 17, rest), lerp(-20, -10, rest)], far: [20, -9], nod: lerp(-0.04, 0.34, rest), shut: rest > 0.5 ? 1 : 0, smile: lerp(0.1, 0.4, rest), tone: '#101a29', dim, lit: -1, t: lerp(t, 9.6, rest) });
      ctx.save(); ctx.translate(240, 138); ctx.rotate(-0.12); box(ctx, -34, -9, 68, 12, 2, '#2d5a48'); box(ctx, -30, -13, 60, 7, 1, '#e8dfc8'); ctx.restore();
      // The pencil: in his hand, and then not.
      const fall = clamp01((t - 9.7) / 0.5) ** 2;
      ctx.save(); ctx.translate(lerp(226, 196, fall), lerp(112, 262, fall)); ctx.rotate(lerp(-0.9, 0.04, fall)); box(ctx, -22, -3, 44, 6, 2, COUNT); ctx.restore();
    },
  },
  {
    id: 'end', dur: 8.8, caption: '',
    sky: '#ead9b4', ground: FLOOR, groundY: 208, ink: PENCIL, width: 6,
    glow: { x: 0, y: -100, r: 620, colour: '#fff4cf', a: 0.6 },
    line: (t, v) => overCranes(t, v, [2.4, 3.2, 4]),
    under: (ctx, t, a, v) => room(ctx, t, a, v, ROOM),
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      person(ctx, { ...LOOKS.boy, x: -20, y: 262, h: 262, face: 1, near: [lerp(12, 24, ramp(t, 1.8, 2.3)), lerp(-46, -84, ramp(t, 1.8, 2.3))], nod: -0.24, sing: [2.4, 3.2, 4].some((s) => t > s && t < s + 0.4) ? 0.7 : 0, smile: 0.8, t });
    },
  },
];

/** A tune of five steps; every count climbs it, so whoever has heard four of them waits for the next. */
const A2 = 110;
const hz = (semis: number) => A2 * 2 ** (semis / 12);
const STEPS = [12, 14, 16, 19, 21, 24, 26, 28, 31] as const;
/** Three beats to a bar, slow, as long as somebody is there to count. */
const BAR = 2.4;

function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const at = (id: string) => starts[shots.findIndex((s) => s.id === id)]!;
  const long = (id: string) => shots.find((s) => s.id === id)!.dur;
  const inside = (t: number, ...ids: string[]) => ids.some((id) => t >= at(id) && t < at(id) + long(id));
  const notes: Note[] = [];
  const count = (id: string, times: readonly number[], gain = 0.15, step: (i: number) => number = (i) => STEPS[i % STEPS.length]!) => times.forEach((s, i) => notes.push({ at: at(id) + s, kind: 'pluck', hz: hz(12 + step(i)), len: 1.6, gain }));
  count('title', [2.1, 2.9, 3.7]); count('born', [2.6, 3.3, 4]);
  count('squid', Array.from({ length: 8 }, (_, i) => 2 + i * 0.55), 0.13);
  count('depths', Array.from({ length: 8 }, (_, i) => 2 + i * 0.55), 0.09, (i) => [12, 7, 4, 5, 2, 0, 4, 9][i]! - 5);
  // In the market he says four, then she does; in the works he says three, and she the fourth.
  count('four', [2.8, 3.35, 3.9, 4.45], 0.08); count('four', [5.4, 6.1, 6.8, 7.5], 0.17);
  count('nets', [2.4, 3.1, 3.8], 0.17); notes.push({ at: at('nets') + 5.2, kind: 'bell', hz: hz(12 + STEPS[3]), len: 2.6, gain: 0.13 });
  PAIN.forEach((s, i) => notes.push({ at: at('pains') + s, kind: 'pluck', hz: hz(5 + i * 1.0), len: 0.9, gain: 0.13 + i * 0.006 }));
  notes.push({ at: at('pains') + 7.5, kind: 'bell', hz: hz(36), len: 3, gain: 0.12 });
  PAIN.slice(0, 9).forEach((_, i) => notes.push({ at: at('third') + 2 + (1 - (1 - (pains(i) + 430) / 852) ** (1 / 1.7)) * 5.4, kind: 'pluck', hz: hz(5 + i), len: 0.9, gain: 0.09 }));
  notes.push({ at: at('you') + 2.4, kind: 'bell', hz: hz(36), len: 3, gain: 0.11 });
  notes.push({ at: at('one') + 5.2, kind: 'pluck', hz: hz(24), len: 3, gain: 0.17 });
  count('bus', [4, 4.7], 0.16);
  count('waiting', SEVEN, 0.1); count('waiting', EIGHT.slice(7), 0.15, () => STEPS[7]);
  for (const [i, [s, n]] of SHIPS.entries()) for (let j = 0; j < 9 + i * 5; j++) notes.push({ at: at('ships') + s + (j / (9 + i * 5)) * 0.9, kind: 'knock', hz: 420 + n * 2 + j * 14, len: 0.04, gain: 0.03 });
  count('same', [4.4], 0.17); count('same', [5.2], 0.13);
  for (let i = 0; i < 25; i++) notes.push({ at: at('hundred') + 1.4 + i * 0.104, kind: 'pluck', hz: hz(12 + STEPS[i % 5]!), len: 0.4, gain: 0.035 + i * 0.001 });
  count('hundred', [8.6], 0.17, () => STEPS[5]);
  count('parcels', [1.9, 2.4, 2.9, 3.4, 3.9, 4.4], 0.12); for (let i = 0; i < 6; i++) notes.push({ at: at('parcels') + 5.62 + i * 0.56, kind: 'knock', hz: i === 5 ? 900 : 190 - i * 12, len: 0.08, gain: i === 5 ? 0.03 : 0.07 });
  count('five', [2.2, 3], 0.16); count('five', [4.6, 6.4], 0.16, () => STEPS[4]);
  // The plough: a low hum that comes and goes; three of them are counted.
  for (const p of PASSES) notes.push({ at: at('plough') + p, kind: 'hum', hz: 55, len: 1.8, gain: 0.05 });
  count('plough', PASSES.slice(0, 3).map((p) => p + 0.7), 0.15);
  notes.push({ at: at('plough') + 10.2, kind: 'knock', hz: 700, len: 0.05, gain: 0.03 });
  count('end', [2.4, 3.2, 4], 0.17); count('end', [5, 5.8], 0.1, (i) => STEPS[3 + i]!); notes.push({ at: at('end') + 6.6, kind: 'pluck', hz: hz(24), len: 2.2, gain: 0.12 });

  // Under it all, an open fifth and one step above, where nobody is lost.
  const quiet = ['desk', 'when', 'silence', 'plough'];
  const chords = [[0, 7, 14], [-3, 4, 12], [-5, 2, 11], [0, 7, 16]] as const;
  for (let i = 0; 0.8 + i * BAR < at('plough') - 1.4; i++) {
    const t = 0.8 + i * BAR; if (inside(t, ...quiet)) { if (inside(t, 'desk', 'when')) notes.push({ at: t, kind: 'pluck', hz: hz(-3), len: 2, gain: 0.09 }); continue; }
    const c = chords[(i >> 1) % 4]!; c.forEach((s, j) => notes.push({ at: t + (j * BAR) / 3, kind: 'pluck', hz: hz(s), len: 1.5, gain: j ? 0.05 : 0.085 }));
  }
  return notes.toSorted((x, y) => x.at - y.at);
}

export const minjun: Film = {
  slug: 'park-minjun', title: 'ミンジュンの71年', pitch: '何でも数える人の一生。だれかが何かを数えると、線に山が1つできます。', born: 1979,
  shots: withFaces(withMoves(shots, MINJUN_MOVES, MINJUN_ENTER), MINJUN_FACES), notes: score(),
  air: {
    title: { sea: 0.7 }, born: { sea: 0.3 }, cochin: { river: 0.7 }, pains: { hum: 0.7 }, when: { hum: 0.5 }, waiting: { sea: 0.7 }, nets: { hum: 0.9 },
    silence: { snow: 0.5 }, plough: { snow: 1 }, end: { sea: 0.5 },
  },
};
