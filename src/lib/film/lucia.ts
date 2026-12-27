import { MARGIN, clamp01, ease, lerp, ramp, rand, shotStarts, type Film, type Note, type Pt, type Shot, type View } from './engine';
import { withFaces } from './closeup';
import { behind, person, type Figure } from './figures';
import { stairFeet, trip } from './gait';
import { TAU, across, arc, box, coil, disc, poly, through, type Ctx } from './kit';
import { LUCIA_FACES } from './lucia-faces';
import { LUCIA_ENTER, LUCIA_MOVES, withMoves, withNear, LUCIA_NEAR } from './moves';
import {
  BRASS, BRIDGE, CORD, CREAM, DARKWOOD, DEEP, GREEN, LAMP, LOOKS, NIGHT, PLASTER, RED, RIVER, STEEL, WOOD,
  bars, boat, bridge, city, gondola, gondolaX, pane, phone, phoneBack, plug, rings, ripples, screw, snow, TERUYO, tin,
} from './lucia-props';

/**
 * ルシア・ベルティ (1934–2019), a telephone operator in Buenos Aires. The line of her film is a telephone
 * cord: the washing line at home, the bridge's cables, 54 stairs, a wire round the world. What comes
 * back is the number of rings: twelve for a colleague who waits, twelve for a house where nobody
 * answers, and seven at the end.
 */
const wide = (v: View) => v.hw + MARGIN;
/** 1 between two moments, with soft edges. */
const amid = (t: number, a: number, b: number, edge = 0.35) => ramp(t, a, a + edge) * (1 - ramp(t, b, b + edge));
const from = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const chat = (t: number, a: number, b: number, pace = 6) => (t > a && t < b ? Math.abs(Math.sin((t - a) * pace)) * 0.6 : 0);
/** Something hanging between two nails. */
const slack = (x: number, y: number, half: number, sag: number, t: number) => {
  const k = (x + half) / (half * 2);
  return y + (k > 0 && k < 1 ? 4 * k * (1 - k) * (sag + Math.sin(t * 0.9 + 1) * 5) : 0);
};
const hung = (t: number, v: View, y: number, half: number, sag: number): Pt[] => across(v, (x) => slack(x, y, half, sag, t));

function table(ctx: Ctx, v: View, y: number, colour = WOOD) {
  ctx.fillStyle = colour;
  ctx.fillRect(-wide(v), y, wide(v) * 2, v.hh + MARGIN);
  ctx.fillStyle = 'rgba(255,240,210,0.18)';
  ctx.fillRect(-wide(v), y, wide(v) * 2, 7);
  ctx.fillStyle = 'rgba(30,12,10,0.16)';
  for (let i = 0; i < 5; i++) ctx.fillRect(-wide(v), y + 48 + i * 62, wide(v) * 2, 3);
}
/** The wall of the room they were given: tin, half green and half red. `k` is how far the paint has come. */
function twoColours(ctx: Ctx, v: View, bottom: number, k = 1, shade = 0.13) {
  const top = -v.hh - MARGIN;
  tin(ctx, -wide(v), top, wide(v) * 2, bottom - top, '#b7b2a6', shade);
  for (const [side, colour] of [[-1, GREEN], [1, RED]] as const) {
    ctx.save();
    ctx.beginPath();
    // The wet edge comes down stroke by stroke.
    ctx.moveTo(0, top);
    for (let i = 0; i <= 40; i++) {
      const x = (side * wide(v) * i) / 40;
      const far = clamp01(k * 1.5 - (i / 40) * 0.5);
      ctx.lineTo(x, lerp(-v.hh - 60, bottom, far) - (far < 1 ? rand(i + side * 50) * 46 : 0));
    }
    ctx.lineTo(side * wide(v), top);
    ctx.closePath();
    ctx.clip();
    tin(ctx, side < 0 ? -wide(v) : 0, top, wide(v), bottom - top, colour, shade);
    ctx.restore();
  }
}
/** When the bells and the blows fall, seconds into their scenes. */
export const RINGS = {
  osaka: { from: 2.1, gap: 0.46, n: 12 },
  twelve: { from: 2.1, gap: 0.6, n: 12 },
  pot: { from: 2, gap: 0.55, n: 12 },
  eight: { from: 1.8, gap: 0.8, n: 7 },
  dark: { from: 1.9, gap: 0.52, n: 12 },
  thursday: { from: 1.6, gap: 0.6, n: 7 },
  seven: { from: 2.4, gap: 0.98, n: 7 },
} as const;
const count = (id: keyof typeof RINGS, t: number) => clamp01((t - RINGS[id].from) / (RINGS[id].gap * RINGS[id].n)) * RINGS[id].n;
/** 1 as a ring starts, falling to 0 before the next. */
const beat = (id: keyof typeof RINGS, t: number) => {
  const n = (t - RINGS[id].from) / RINGS[id].gap;
  return n < 0 || n >= RINGS[id].n ? 0 : 1 - (n % 1);
};
/** A dip travelling along the wire with every ring, from `x0` to `x1`. */
const pulse = (id: keyof typeof RINGS, t: number, x: number, x0: number, x1: number, size: number) => {
  const p = beat(id, t);
  if (p <= 0) return 0;
  const at = lerp(x0, x1, 1 - p);
  return Math.sin((x - at) / 9) * size * Math.exp(-(((x - at) / 62) ** 2)) * Math.min(1, p * 5);
};

const STEP = { n: 54, x: -432, y: 236, w: 16, h: 10.6 };
const stairs = (v: View): Pt[] => {
  const pts: Pt[] = [[-wide(v), STEP.y], [STEP.x, STEP.y]];
  for (let i = 0; i < STEP.n; i++) pts.push([STEP.x + i * STEP.w, STEP.y - (i + 1) * STEP.h], [STEP.x + (i + 1) * STEP.w, STEP.y - (i + 1) * STEP.h]);
  pts.push([wide(v), STEP.y - STEP.n * STEP.h]);
  return pts;
};
/** Where the plugs are: two ends of a cord that find a new pair of holes every two seconds. */
const HOLES = [[-330, -250, -90, -110], [-250, -70, 10, -290], [-370, -150, -50, -230], [-190, -290, -10, -70], [-310, -110, 30, -190]] as const;
const plugs = (t: number) => {
  const k = Math.max(0, t - 1.4) / 1.6;
  const i = Math.floor(k);
  const m = ease(Math.min(1, (k - i) * 2.4));
  const [a, b] = [HOLES[i % HOLES.length], HOLES[(i + 1) % HOLES.length]];
  return a.map((p, j) => lerp(p, b[j], m) + (j % 2 ? Math.sin(m * Math.PI) * 60 : 0)) as [number, number, number, number];
};
/** When her father breaks off, seconds into the wedding. */
const STOPS = 6;
const HAT: Pick<Figure, 'headphones'> = { headphones: true };
/** The young man with the brother's old number: an orange striped jumper, so that he is known again. */
const EMILIO = { skin: '#bd8560', robe: '#e2702c', trim: '#fff4dc', pattern: 'bands', head: 'short', hair: '#1d1716', cut: 'trousers', look: { wide: 0.9, long: 1.08, jaw: 0.3, nose: 'long', eyes: 'droop', brow: 2, beard: 'stubble', stout: 0.9 } } as const;
/** His house is not the brother's: another wall, another frame. */
const EMILIOS = { wall: '#3f6b62', frame: '#d9c79a' };
/** A wall clock at `minutes` past eight. */
function eightOClock(ctx: Ctx, x: number, y: number, r: number, minutes = 0) {
  disc(ctx, x, y, r + 5, DARKWOOD);
  disc(ctx, x, y, r, CREAM);
  ctx.strokeStyle = SOOT;
  for (const [turn, len, w] of [[(8 + minutes / 60) / 12, 0.55, 0.17], [minutes / 60, 0.82, 0.1]] as const) {
    const g = turn * TAU;
    ctx.lineWidth = r * w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(g) * r * len, y - Math.cos(g) * r * len);
    ctx.stroke();
  }
}
/** Emilio in his window, the receiver at his ear once `holding`. */
function emilio(ctx: Ctx, t: number, holding: boolean, minutes: number, talking = 0, act: Partial<Figure> = {}) {
  eightOClock(ctx, HIS.x + 202, HIS.y + 48, 30, minutes);
  person(ctx, { ...EMILIO, x: HIS.x + 125, y: HIS.y + 500, h: 420, face: -1, near: holding ? [-1, -86] : [12, -52], call: holding, sing: talking, smile: 0.3, t, ...act });
}
const MARTINA_10 = { ...LOOKS.martina, grown: 0.4 } as const;

/** The two windows of the evening calls: hers on the left, her brother's on the right. */
const HOME = { x: -440, y: -250, w: 250, h: 330 };
const HIS = { x: 190, y: -250, w: 250, h: 330 };
/** She at her window with the receiver, doing something else with the rest of herself. */
const listening = (ctx: Ctx, t: number, act: Partial<Figure>) => person(ctx, { ...LOOKS.old, x: HOME.x + 105, y: HOME.y + 480, h: 400, face: 1, near: [-1, -85], call: true, nod: 0.04, smile: 0.2, t, ...act });
const between = (id: 'dark' | 'eight' | 'thursday' | undefined) => (t: number, v: View): Pt[] => {
  const mid = Array.from({ length: 81 }, (_, i) => {
    const x = lerp(-160, 160, i / 80);
    return [x, -60 + 4 * (i / 80) * (1 - i / 80) * 78 + (id ? pulse(id, t, x, -160, 160, 20) : Math.sin(x / 11 + t * 6) * 3 * Math.abs(Math.sin(t * 1.3)))] as Pt;
  });
  // Along the wall under the window and up beside it: a wire over the panes would strike the people through.
  return [[-wide(v), 150], [-480, 150], [-480, 112], [-160, 112], [-160, -60], ...mid, [160, -60], [160, 112], [480, 112], [480, 150], [wide(v), 150]];
};
function twoWindows(ctx: Ctx, t: number, a: number, v: View, hers: string, his: string, him?: () => void, theirs = { wall: '#55606b', frame: '#2c2a2c' }, her?: () => void) {
  ctx.globalAlpha = a;
  // Two houses at the two ends of the town, with the low roofs between.
  city(ctx, v, a, 180, '#1b2d4b', (n) => (n < 0.12 ? 0.6 : 0), 110, 9);
  for (const w of [HOME, HIS]) box(ctx, w.x - 60, w.y - 90, w.w + 120, 700, 0, w === HOME ? '#6d5a4c' : theirs.wall);
  pane(ctx, HOME.x, HOME.y, HOME.w, HOME.h, hers, DARKWOOD, her ?? (() => listening(ctx, t, {})));
  pane(ctx, HIS.x, HIS.y, HIS.w, HIS.h, his, theirs.frame, him);
}
const held = (ctx: Ctx, x: number, y: number, side: 1 | -1) => {
  ctx.strokeStyle = CORD;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.quadraticCurveTo(x - side * 16, y, x + side * 6, y + 36);
  ctx.stroke();
};

/** The song's third verse, written by hand on a paper tablecloth: loops, row after row. */
const WRITING: Pt[] = Array.from({ length: 4 }, (_, row) =>
  Array.from({ length: 150 }, (__, i) => {
    const g = i * 0.62;
    const word = rand(Math.floor(i / 21) + row * 9);
    const space = i % 21 > 18;
    // Every other row runs back, so that it stays one line.
    const x = row % 2 ? 149 - i : i;
    return [-205 + x * 2.75 + (space ? 0 : Math.cos(g) * 5.5), 112 + row * 40 + (space ? 5 : Math.sin(g) * (7 + word * 7) * (0.6 + 0.4 * Math.sin(i * 0.9)))] as Pt;
  }),
).flat();

function drawing(ctx: Ctx, x: number, y: number, s: number, funnel: string, k: number, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  box(ctx, -150 * s, -105 * s, 300 * s, 190 * s, 2, '#fffaf0');
  if (k > 0.02) boat(ctx, 0, 40 * s, s, funnel, k);
  ctx.strokeStyle = 'rgba(80,110,130,0.5)';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) ctx.lineTo((-135 + i * 6.75 * clamp01(k * 2)) * s, (62 + Math.sin(i * 0.9) * 4) * s);
  ctx.stroke();
  ctx.restore();
}
const BLUE = '#3f74b5';
const SOOT = '#2a2528';

const wallLine = (t: number, v: View) => hung(t, v, -270, 470, 46);
/** A brass circle round the seventh of `total` rings: the one he answers on. */
function seventh(ctx: Ctx, a: number, total: number) {
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3.5;
  ctx.globalAlpha = a;
  ctx.beginPath();
  ctx.arc((6 - (total - 1) / 2) * 40, -330, 21, 0, TAU);
  ctx.stroke();
}
/** When the two bells of the open telephone are struck. */
const TAPS = [4.9, 6.5] as const;
/** When it rings again, put together by Martina. */
const RANG = 7.2;
/** When the seventh ring is picked up, seconds into its scene. */
const answered = (id: 'eight' | 'thursday') => RINGS[id].from + RINGS[id].gap * 6 + 0.4;

/** Her brother puts on the light and sets out for the telephone. It takes him three rings. */
const COMES = RINGS.eight.from + RINGS.eight.gap * 3.4;

const shots: Shot[] = [
  {
    id: 'title', dur: 9, caption: '',
    sky: '#b7b2a6', ground: '#d9c29a', groundY: 190, ink: CORD, width: 8,
    glow: { x: 0, y: -80, r: 700, colour: '#ffe3ad', a: 0.4 },
    line: (t, v) => hung(t, v, -230, 560, 110),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      tin(ctx, -wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + 190, '#b7b2a6', 0.13);
      // The last sun of the day moves over the bare tin.
      const x = lerp(-560, 160, t / 9);
      ctx.globalAlpha = a * 0.5;
      poly(ctx, [[x, -v.hh - 50], [x + 330, -v.hh - 50], [x + 520, 190], [x + 190, 190]], '#ffe7b4');
      ctx.globalAlpha = a;
      // Two tins of what was left over from a ship.
      for (const [px, c] of [[-70, GREEN], [70, RED]] as const) {
        box(ctx, px - 52, 98, 104, 104, 5, '#8e8b86');
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(px, 100, 52, 13, 0, 0, TAU); ctx.fill();
        box(ctx, px + 14, 100, 18, lerp(18, 64, ramp(t, 1, 6)), 9, c);
        ctx.strokeStyle = '#5d5a58'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, 104, 50, 0.1, Math.PI - 0.1); ctx.stroke();
      }
    },
  },
  {
    id: 'wall', age: 0, dur: 7, caption: '川ぞいの長屋で生まれる。\n壁の半分が緑、半分が赤。',
    sky: '#b7b2a6', ground: '#a9764c', groundY: 200, ink: CORD, width: 6,
    line: wallLine,
    under: (ctx, t, a, v) => { ctx.globalAlpha = a; twoColours(ctx, v, 200, ramp(t, 0.6, 5.6)); },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      // Very small clothes on the line.
      for (const [i, x] of [-430, -330, -70, 45].entries()) {
        const y = slack(x, -270, 470, 46, t);
        const s = Math.sin(t * 1.3 + i) * 5;
        if (i % 2) poly(ctx, [[x - 30, y], [x + 30, y], [x + 34 + s, y + 84], [x - 26 + s, y + 84]], CREAM);
        else poly(ctx, [[x - 22, y], [x + 22, y], [x + 46, y + 22], [x + 32, y + 40], [x + 22 + s, y + 30], [x + 24 + s, y + 78], [x - 20 + s, y + 78], [x - 22 + s, y + 30], [x - 32, y + 40], [x - 46, y + 22]], i ? '#f0c6a8' : '#fffaf0');
      }
      // She walks the baby to sleep, out to the end of the wall and back.
      const out = trip(t, [0, 2.8], [-190, -400], 390, 9);
      const home = trip(t, [3.3, 6.2], [-400, -190], 390, 9);
      const pace = t < 3.15 ? out : home;
      person(ctx, { ...LOOKS.rosa, ...pace, stride: 9, turn: Math.abs(Math.cos(clamp01((t - 2.75) / 0.8) * Math.PI)), y: 262, h: 390, face: t < 3.15 ? -1 : 1, baby: 'arms', near: [15, -56], nod: 0.2 + Math.sin(t * 2.1) * 0.03, smile: 0.7, t });
      const up = Math.sin(t * 2.2);
      const hx = 175 + 20.2 * 4.25; const hy = 262 + (-86 + up * 8) * 4.25;
      person(ctx, { hold: () => { ctx.save(); ctx.translate(hx + 8, hy - 8); ctx.rotate(0.5); box(ctx, -5, -40, 10, 52, 3, WOOD); box(ctx, -20, -74, 40, 36, 4, RED); ctx.restore(); }, ...LOOKS.meo, x: 175, y: 262, h: 425, face: 1, near: [19, -86 + up * 8], far: [13, -52], nod: -0.12, lean: 0.03, smile: 0.2, t });
      
    },
  },
  {
    id: 'bridge', age: 1, dur: 7.5, caption: '父の肩にのって、向こう岸まで。\n用事は何もなかった。',
    sky: '#f2d3a0', ground: RIVER, groundY: 130, ink: CORD, width: 6,
    glow: { x: 120, y: 20, r: 620, colour: '#fff1c4', a: 0.75 },
    cam: (t) => ({ x: gondolaX(ferry(t)) * 0.4 * ease(t / 4), y: lerp(-20, -10, ease(t / 4)), zoom: lerp(1.02, 1.4, ease((t - 0.6) / 4)) }),
    line: (t, v) => bridgeLine(ferry(t), v),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      disc(ctx, 120, 20, 78, '#ffcf6b');
      banks(ctx, t, a, v, '#a9835e');
      bridge(ctx, ferry(t), STEEL);
    },
    over: (ctx, t, a) => {
      const at = ferry(t);
      const g = gondolaX(at);
      const face = t < 5.2 ? 1 : -1;
      person(ctx, { ...LOOKS.child, x: g - 1, y: 112 - 124, h: 86, face, sit: true, near: [14, -44], far: [12, -40], smile: 1, t });
      person(ctx, { ...LOOKS.meo, x: g, y: 113, h: 150, face, near: [9, -88], far: [12, -86], smile: 0.4, t });
      ctx.globalAlpha = a;
      gondola(ctx, at);
    },
  },
  {
    id: 'board', age: 18, dur: 7, caption: '電話局の交換手になる。',
    sky: '#5d4030', ground: DARKWOOD, groundY: 90, ink: RED, width: 11,
    cam: (t) => ({ x: lerp(-60, 20, ease(t / 8.5)), y: -20, zoom: lerp(1.12, 1.02, ease(t / 8.5)) }),
    glow: { x: 180, y: -260, r: 560, colour: '#ffcf87', a: 0.35 },
    line: (t, v) => {
      const [x0, y0, x1, y1] = plugs(t);
      return through(v, 110, [[-430, 110], ...coilless([-400, 110], [x0, y0 + 20], 60), ...coilless([x0, y0 + 20], [x1, y1 + 20], 330), ...coilless([x1, y1 + 20], [70, 110], 60)]);
    },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      box(ctx, -wide(v), -380, wide(v) * 2, 440, 0, '#3f2a20');
      const n = Math.ceil(wide(v) / 40);
      const [x0, y0, x1, y1] = plugs(t);
      for (let i = -n; i <= n; i++) for (let j = 0; j < 10; j++) {
        const x = i * 40 + 10; const y = -350 + j * 40;
        const mine = Math.min(Math.hypot(x - x0, y - y0), Math.hypot(x - x1, y - y1)) < 30;
        if (j % 2 === 0) {
          const on = mine || Math.sin(t * 1.1 + rand(i * 13 + j) * 40) > 0.93;
          disc(ctx, x, y + 2, 5.5, on ? LAMP : '#6b4a36');
          if (on) { ctx.globalAlpha = a * 0.3; disc(ctx, x, y + 2, 15, LAMP); ctx.globalAlpha = a; }
        } else { disc(ctx, x, y, 10, BRASS); disc(ctx, x, y, 6.5, '#1b1210'); }
      }
      box(ctx, -wide(v), 60, wide(v) * 2, 34, 0, WOOD);
    },
    over: (ctx, t, a) => {
      const [x0, y0, x1, y1] = plugs(t);
      ctx.globalAlpha = a;
      plug(ctx, x0, y0 + 8, 1.15); plug(ctx, x1, y1 + 8, 1.15);
      const h = 560; const x = 270; const y = 450;
      person(ctx, { ...LOOKS.young, ...HAT, x, y, h, face: -1, near: [Math.min(36, (x - x1 - 20) / 5.6), Math.max(-108, (y1 + 30 - y) / 5.6)], far: [33, -66], nod: -0.05, sing: Math.max(0, Math.sin(t * 7)) * 0.5 * ramp(t, 1.6, 2), t });
    },
  },
  {
    id: 'two', age: 19, dur: 8, caption: '毎晩2時すぎ、病院へかける男の人。\n顔は一度も見なかった。',
    sky: NIGHT, ground: DEEP, groundY: 180, ink: LAMP, width: 6,
    glow: { x: 0, y: 0, r: 520, colour: '#456a96', a: 0.55 },
    line: (t, v) => across(v, (x) => {
      const talk = ramp(t, 1.8, 2.4) * (1 - ramp(t, 6.8, 7.6));
      const inside = clamp01((330 - Math.abs(x)) / 60);
      return -40 - inside * 6 + Math.sin(x / 11 - t * 11) * 34 * inside * talk * (0.25 + 0.75 * Math.abs(Math.sin(x / 90 - t * 1.7) * Math.sin(t * 2.3)));
    }),
    under: (ctx, t, a, v) => {
      city(ctx, v, a, 182, '#1c3050', (n) => (n < 0.07 ? 1 : 0), 120, 3);
      ctx.globalAlpha = a;
      // The warehouse, its crane, and one lit window.
      box(ctx, -620, -150, 260, 340, 0, '#24334a'); poly(ctx, [[-640, -150], [-490, -230], [-340, -150]], '#1a2639');
      box(ctx, -425, -72, 48, 62, 2, LAMP);
      // The hospital: rows of low lights, one bright.
      box(ctx, 350, -250, 300, 440, 0, '#3a4c66');
      for (let i = 0; i < 15; i++) box(ctx, 372 + (i % 3) * 72, -222 + Math.floor(i / 3) * 76, 44, 46, 2, i === 6 ? LAMP : '#55708f');
      disc(ctx, 0, -330, 62, CREAM);
      ctx.strokeStyle = SOOT; ctx.lineWidth = 7;
      for (const [g, r] of [[(2.12 / 12) * TAU, 30], [((7 + t * 0.15) / 60) * TAU, 47]] as const) { ctx.beginPath(); ctx.moveTo(0, -330); ctx.lineTo(Math.sin(g) * r, -330 - Math.cos(g) * r); ctx.stroke(); }
    },
    over: (ctx, t, a, v) => {
      person(ctx, { ...LOOKS.young, ...HAT, x: 0, y: 470, h: 600, face: -1, near: [17, -84], nod: 0.06, smile: 0.1, tone: NIGHT, dim: 0.22, lit: -1, t });
      ctx.globalAlpha = a; table(ctx, v, 236, '#2a2a3a');
    },
  },
  {
    id: 'song', age: 20, dur: 9, caption: '兄の結婚式で、父がはじめて歌う。\n意味の分かる人はいなかった。',
    sky: '#24304f', ground: '#6e4a3a', groundY: 190, ink: CORD, width: 5,
    glow: { x: 0, y: -60, r: 640, colour: '#ffb765', a: 0.6 },
    line: (t, v) => across(v, (x) => -300 + Math.abs(Math.sin(x / 105)) * 62 + Math.sin(t + x / 200) * 4),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a * 0.6; twoColours(ctx, v, 190, 1, 0.2);
      ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#1c2340'; ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + 190); ctx.globalAlpha = a;
    },
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      for (let x = -Math.floor(v.hw / 105) * 105 - 52; x <= v.hw + 60; x += 52.5) {
        const y = -300 + Math.abs(Math.sin(x / 105)) * 62 + Math.sin(t + x / 200) * 4;
        ctx.globalAlpha = a * 0.25; disc(ctx, x, y + 14, 26, LAMP); ctx.globalAlpha = a; disc(ctx, x, y + 14, 9, '#fff0c4');
      }
      // In the middle of the second verse he stops, and sits down. Nobody knows how it goes on.
      const singing = t > 1.9 && t < STOPS ? 0.25 + Math.abs(Math.sin(t * 5.4)) * 0.75 : 0;
      const hush = ramp(t, STOPS + 0.2, STOPS + 0.8);
      const down = ramp(t, STOPS + 0.25, STOPS + 0.75);
      const sway = Math.sin(t * 3.6) * (1 - hush);
      person(ctx, { ...LOOKS.tito, look: { wide: 0.92, long: 1.1, jaw: 0.8, nose: 'hook', eyes: 'narrow', brow: 1.9 }, hair: '#2a1d1a', head: 'short', x: -400, y: 262, h: 390, face: 1, robe: '#2d2b36', trim: CREAM, near: from([20, -54 - Math.abs(sway) * 8], [8, -46], hush), lean: sway * 0.07 + hush * 0.12, smile: lerp(0.8, -0.2, hush), t: t + 2 });
      person(ctx, { ...LOOKS.rosa, look: { wide: 1.02, jaw: 0.1, eyes: 'round', brow: 0.7 }, x: -290, y: 266, h: 372, face: 1, robe: '#fbf6ea', trim: '#e3d6bd', head: 'bob', near: from([18, -58 - Math.abs(sway) * 8], [7, -84], hush), lean: sway * 0.09, smile: lerp(0.9, 0, hush), t: t + 1 });
      person(ctx, { ...LOOKS.rosa, x: 400, y: 262, h: 372, face: -1, near: from([14, -52], [9, -82], hush), far: [16, -52], nod: 0.05 + 0.12 * hush, lean: sway * 0.04, smile: lerp(0.5, -0.4, hush), t: t + 3 });
      const go = trip(t, [7.1, 8], [285, 190], 378, 8);
      person(ctx, { ...LOOKS.young, ...go, stride: 8, y: 266, h: 378, face: -1, robe: '#c98a2e', near: from([10, -50], [24, -58], ramp(t, 7.4, 8.1)), nod: -0.08, smile: lerp(0.3, -0.2, hush), t });
      box(ctx, -62, 226, 124, 44, 4, '#d08a3c');
      const wave = Math.sin(t * 1.9);
      const arms = down > 0 ? { near: from([25, -66], [15, -34], down), far: from([22, -70], [17, -32], down) } : { near: [24, -70 - wave * 16] as Pt, far: [22, -72 + wave * 14] as Pt };
      person(ctx, { ...LOOKS.meo, head: 'short', robe: '#f4ecd8', x: 0, y: 228, h: 400, face: 1, ...arms, ...(down < 1 ? { rise: 1 - down } : { sit: true, chair: 11 }), lean: down < 1 ? wave * 0.05 : 0.1, nod: lerp(-0.18 + wave * 0.05, 0.36, hush), sing: singing, shut: t > 2.4 && t < STOPS ? 1 : 0, smile: -0.3 * hush, t });
    },
  },
  {
    id: 'stairs', age: 30, dur: 7.5, caption: '', silent: 'アルベルトと結婚。3階の部屋まで階段は54段',
    sky: '#d9b98a', ground: '#7a4c35', groundY: 236, ink: DARKWOOD, width: 7,
    glow: { x: 330, y: -380, r: 620, colour: '#fff0c8', a: 0.7 },
    line: (_, v) => stairs(v),
    under: (ctx, _, a, v) => {
      ctx.globalAlpha = a;
      pane(ctx, 120, -330 - 90, 120, 150, '#fff3cf', WOOD, () => bars(ctx, 120, -420, 120, 150, WOOD));
      pane(ctx, -330, -230, 120, 150, '#fff3cf', WOOD, () => bars(ctx, -330, -230, 120, 150, WOOD));
      poly(ctx, [...stairs(v), [wide(v), 700], [-wide(v), 700]], '#8f5b3f');
      box(ctx, STEP.x + STEP.n * STEP.w + 12, STEP.y - STEP.n * STEP.h - 190, 100, 190, 3, GREEN);
      disc(ctx, STEP.x + STEP.n * STEP.w + 94, STEP.y - STEP.n * STEP.h - 92, 6, BRASS);
    },
    over: (ctx, t) => {
      const climb = (n: number, h: number) => ({ x: STEP.x + n * STEP.w, y: STEP.y - n * STEP.h, h, walk: (n / 4) * TAU, feet: stairFeet(n, STEP.w, STEP.h, h) });
      const n = lerp(11, 40, clamp01((t - 0.2) / 7.6));
      // Moving in: she has a plant for the window, he has everything else.
      const she = climb(n - 6.5, 205);
      const he = climb(n, 222);
      const [px, py] = [she.x + 23 * 2.05, she.y - 60 * 2.05];
      person(ctx, { ...LOOKS.young, ...she, face: 1, robe: '#f4ead6', trim: RED, lean: 0.1, near: [23, -56], far: [20, -56], smile: 0.8, t });
      box(ctx, px - 11, py - 6, 22, 20, 4, '#b5533c');
      ctx.strokeStyle = GREEN; ctx.lineWidth = 5; ctx.beginPath();
      for (const d of [-13, -2, 11]) { ctx.moveTo(px, py - 6); ctx.quadraticCurveTo(px + d * 0.3, py - 22, px + d + Math.sin(she.walk * 2 + d) * 2, py - 34 + Math.abs(d) * 0.5); }
      ctx.stroke();
      const swing = Math.sin(he.walk * 2) * 0.05;
      const [hx, hy] = [he.x + 1 * 2.22, he.y - 43 * 2.22];
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(swing); ctx.strokeStyle = SOOT; ctx.lineWidth = 4; ctx.strokeRect(-10, 0, 20, 10); box(ctx, -38, 8, 76, 46, 5, '#8a5a34'); box(ctx, -24, 8, 7, 46, 0, '#5d3a20'); box(ctx, 17, 8, 7, 46, 0, '#5d3a20'); ctx.restore();
      person(ctx, { ...LOOKS.alberto, ...he, face: 1, lean: 0.14, near: [3, -44], nod: 0.04, smile: 0.6, t });
    },
  },
  {
    id: 'apart', age: 31, dur: 8, caption: '夫が電話機を、ばらばらにして直す。\n毎晩つないでいた線の中身だった。',
    sky: PLASTER, ground: WOOD, groundY: 170, ink: CORD, width: 7,
    glow: { x: 0, y: -330, r: 640, colour: '#fff4d2', a: 0.8 },
    line: (t, v) => bench(ramp(t, 1.4, 4.6), v),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; lampOver(ctx, v);
      // He strikes one of the bells she has heard all those nights: she starts, comes nearer, and strikes the other.
      const [one, two] = TAPS;
      const hit = (at: number) => amid(t, at - 0.45, at, 0.3);
      const work: Pt = [24, -60 + Math.sin(t * 3) * 1.5];
      const his = from(work, [30, -76 + (t > one ? -5 : 0)], hit(one));
      behind(ctx, 150, { ...LOOKS.alberto, x: -400, y: 0, h: 470, face: 1, near: his, far: [28, -56], lean: hit(one) * 0.06, nod: lerp(0.24, -0.06, ramp(t, two, two + 0.4)), smile: lerp(0.3, 1, ramp(t, two, two + 0.4)), hold: () => { ctx.save(); ctx.translate(-400 + his[0] * 4.7, 150 + 470 * 0.44 + his[1] * 4.7); ctx.rotate(-0.25); box(ctx, -12, -6, 30, 12, 5, RED); box(ctx, 16, -2.5, 34, 5, 1, STEEL); ctx.restore(); }, t });
      const start = amid(t, one, one + 0.45, 0.12);
      const nearer = ramp(t, one + 0.7, one + 1.2);
      behind(ctx, 150, { ...LOOKS.young, x: 405 + start * 16 - nearer * 26, y: 0, h: 440, face: -1, near: from([10, -78], [31, -70 + (t > two ? 4 : 0)], hit(two)), far: start > 0.05 ? [16, -88] : undefined, lean: lerp(0.02, 0.2, nearer) - start * 0.16, nod: 0.2 - start * 0.3, sing: start * 0.6, smile: lerp(0.1, 0.9, ramp(t, two, two + 0.4)), t });
      for (const [at, x] of [[one, -238], [two, 238]] as const) {
        const k = (t - at) / 0.8;
        if (k < 0 || k > 1) continue;
        ctx.globalAlpha = a * (1 - k); ctx.strokeStyle = CORD; ctx.lineWidth = 5;
        for (const turn of [-1, 1]) for (const r of [44, 62]) { ctx.beginPath(); ctx.arc(x, 30, r + k * 22, -Math.PI / 2 + turn * 0.75 - 0.35, -Math.PI / 2 + turn * 0.75 + 0.35); ctx.stroke(); }
      }
      ctx.globalAlpha = a; table(ctx, v, 150);
    },
    over: (ctx, t, a) => { ctx.globalAlpha = a; phone(ctx, 0, 176, 1.18, { apart: ramp(t, 1.4, 4.6) }); },
  },
  {
    id: 'osaka', age: 41, dur: 8.5, caption: '大阪のホテルの交換手と、\n12回の呼び出しを切らずに待った。',
    sky: '#3f5f86', ground: '#234062', groundY: 520, ink: CREAM, width: 6,
    line: (t, v) => {
      const pts = arc(0, 400, 470, 560, 0.565, 0.935, 120).map(([x, y]) => [x, y + pulse('osaka', t, x, -400, 400, 22)] as Pt);
      return [[-wide(v), 120], [-460, 120], ...pts, [460, 120], [wide(v), 120]];
    },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // Noon on her side, two in the morning on the other.
      const g = ctx.createLinearGradient(-260, 0, 260, 0); g.addColorStop(0, '#f0c887'); g.addColorStop(1, NIGHT);
      ctx.fillStyle = g; ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, (v.hh + MARGIN) * 2);
      disc(ctx, -330, -340, 46, '#fff0c0');
      for (let i = 0; i < 40; i++) { ctx.globalAlpha = a * (0.3 + 0.5 * Math.abs(Math.sin(t + i))); disc(ctx, 120 + rand(i) * v.hw, -v.hh + rand(i + 70) * 420, 1.6 + rand(i + 9) * 1.8, CREAM); }
      ctx.globalAlpha = a;
      ctx.save(); ctx.beginPath(); ctx.arc(0, 420, 430, 0, TAU); ctx.clip();
      const s = ctx.createLinearGradient(-300, 0, 300, 0); s.addColorStop(0, '#6fa3ad'); s.addColorStop(1, '#22426a'); ctx.fillStyle = s; ctx.fillRect(-440, -20, 880, 900);
      ctx.strokeStyle = 'rgba(255,248,226,0.25)'; ctx.lineWidth = 3;
      for (const w of [0.25, 0.62, 0.92]) { ctx.beginPath(); ctx.ellipse(0, 420, 430 * w, 430, 0, 0, TAU); ctx.stroke(); }
      for (const y of [110, 250]) { ctx.beginPath(); ctx.ellipse(0, y, 400, 40, 0, 0, Math.PI); ctx.stroke(); }
      ctx.restore();
      rings(ctx, a, -300, 12, count('osaka', t), LAMP, 'rgba(20,24,40,0.55)');
    },
    over: (ctx, t) => {
      person(ctx, { ...LOOKS.mid, ...HAT, x: -385, y: 420, h: 520, face: 1, near: [17, -80], nod: 0.02, smile: lerp(0, 0.9, ramp(t, 6.5, 8)), t });
      // The other operator taps something while she waits.
      const tap = Math.abs(Math.sin(((t - RINGS.osaka.from) / RINGS.osaka.gap) * Math.PI)) * 5;
      person(ctx, { ...TERUYO, ...HAT, x: 385, y: 420, h: 505, face: -1, near: [22, -56 - tap], far: [20, -50], nod: 0.05, smile: lerp(0, 0.9, ramp(t, 6.5, 8)), tone: NIGHT, dim: 0.16, t: t + 1 });
    },
  },
  {
    id: 'boat', age: 42, dur: 7, caption: '', silent: '息子のダニエルと友だちのパブロが、同じ船を左と右から描く',
    sky: PLASTER, ground: WOOD, groundY: 130, ink: CORD, width: 6,
    glow: { x: 0, y: -260, r: 620, colour: '#fff4d2', a: 0.8 },
    line: (_, v) => across(v, () => 96),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      pane(ctx, -105, -400, 210, 200, '#cfe3e6', GREEN, () => bars(ctx, -105, -400, 210, 200, GREEN));
      // Both measure the ship with a pencil at arm's length. Then one wants to see how far the other is.
      const spy = amid(t, 3.3, 4.7, 0.4);
      const measure = (k: number) => amid(t, 1.5 + k, 2.7 + k, 0.3);
      const kid = (f: Pick<Figure, 'skin' | 'robe' | 'hair'>, side: 1 | -1, x: number, h: number, k: number, act: Partial<Figure>) => {
        const hand = from([20 + Math.sin(t * 5 + k) * 5, -38 + Math.cos(t * 4 + k) * 2], [27, -70], measure(k));
        behind(ctx, 96, { ...f, trim: CREAM, head: 'short', cut: 'trousers', grown: 0.4, x, y: 0, h, face: side, near: hand, hold: () => { ctx.save(); ctx.translate(x + side * hand[0] * (h / 100), 96 + h * 0.44 + hand[1] * (h / 100)); box(ctx, -4, -46, 8, 52, 2, CORD); ctx.restore(); }, nod: lerp(0.3, -0.04, measure(k)), shut: measure(k) > 0.9 ? 0.6 : 0, t: t + k, ...act });
      };
      kid({ skin: '#d6a07a', robe: '#4f86a0', hair: '#3a2620' }, 1, lerp(-345, -300, spy), 380, 0, { smile: lerp(0.4, -0.7, spy), ...(spy > 0.02 ? { lean: spy * 0.42, nod: 0.12, far: [30, -46] as Pt } : {}) });
      kid({ skin: '#cc946d', robe: '#d99a3c', hair: '#171214' }, -1, lerp(345, 196, spy), 365, 0.35, { smile: 0.8, sing: chat(t, 5, 6.6, 9), ...(spy > 0.02 ? { rise: 1, lean: 0.12 + spy * 0.34, nod: -0.1 } : t > 5 ? { nod: -0.12 + Math.sin(t * 14) * 0.04 } : {}) });
      ctx.globalAlpha = a; table(ctx, v, 96);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      boat(ctx, 0, 84, 1.35, SOOT);
      drawing(ctx, -225, 208, 0.86, SOOT, ramp(t, 1.8, 6.4), -0.05);
      drawing(ctx, 225, 208, 0.86, BLUE, ramp(t, 2.4, 7), 0.05);
    },
  },
  {
    id: 'twelve', age: 43, dur: 11, caption: 'パブロがいなくなる。夜勤で、その家へ\n電話が来た。12回鳴らしても出ない。',
    sky: DEEP, ground: '#070d1a', groundY: 190, ink: '#8fa6bf', width: 6,
    glow: { x: 230, y: 60, r: 420, colour: '#31507a', a: 0.6 },
    cam: (t) => ({ x: lerp(-20, 40, ease(t / 11)), y: -20, zoom: lerp(1, 1.12, ease(t / 11)) }),
    line: (t, v) => across(v, (x) => (x < -230 ? -70 : x > 150 ? -152 : lerp(-70, -152, (x + 230) / 380) + Math.sin(((x + 230) / 380) * Math.PI) * 60 + pulse('twelve', t, x, -230, 150, 22))),
    under: (ctx, t, a, v) => {
      city(ctx, v, a * 0.7, 192, '#101d34', (n) => (n < 0.05 ? 0.35 : 0), 90, 21);
      emptyHouse(ctx, a);
      rings(ctx, a, -330, 12, count('twelve', t), '#b9cbe0', 'rgba(130,150,180,0.25)');
    },
    over: (ctx, t, a, v) => {
      person(ctx, { ...LOOKS.mid, ...HAT, x: -285, y: 440, h: 540, face: 1, near: [15, -82], nod: lerp(0, 0.2, ramp(t, 8.6, 10)), smile: -0.6, tone: DEEP, dim: 0.42, t });
      ctx.globalAlpha = a; table(ctx, v, 236, '#161c2c');
    },
  },
  {
    id: 'screws', age: 53, dur: 7.5, caption: 'アルベルトが亡くなる。\nねじは3本、外れたまま残った。',
    sky: '#8f8579', ground: '#5c4334', groundY: 170, ink: CORD, width: 7,
    glow: { x: -380, y: -260, r: 520, colour: '#ffe6b8', a: 0.45 },
    line: (t, v) => [[-wide(v), 236], [-330, 236], ...coil([-330, 236], [-190, 244], 5, 13, 6), [-160, 246], [-140, 240 + Math.sin(t) * 0.6]],
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      pane(ctx, -460, -360, 200, 260, '#d9d6cc', DARKWOOD, () => bars(ctx, -460, -360, 200, 260, DARKWOOD));
      // His chair, with his work jacket on the back.
      box(ctx, 238, -190, 16, 480, 4, DARKWOOD); box(ctx, 400, -190, 16, 480, 4, DARKWOOD); box(ctx, 232, -190, 190, 26, 6, DARKWOOD);
      poly(ctx, [[222, -186], [262, -206], [392, -206], [432, -186], [446, 90], [424, 170], [230, 170], [208, 90]], '#7d929e');
      poly(ctx, [[300, -206], [327, -150], [354, -206]], '#5f7683');
      box(ctx, 352, -84, 54, 58, 4, '#6b818d');
      table(ctx, v, 150, '#6f4b37');
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      phone(ctx, 40, 176, 1.18, { apart: 0.42, screws: 0 });
      for (const [i, [x, y]] of ([[206, 262], [252, 246], [296, 270]] as const).entries()) { ctx.globalAlpha = a * ramp(t, 2 + i * 0.7, 2.5 + i * 0.7); screw(ctx, x, y, 1.5); }
    },
  },
  {
    id: 'genoa', age: 55, dur: 8.5, caption: '父の生まれた町で、父の歌の\n知らなかった3番を教わる。',
    sky: '#a9d0d6', ground: '#3f7f8f', groundY: -40, ink: '#26407a', width: 4,
    glow: { x: 0, y: -260, r: 600, colour: '#fff4d2', a: 0.6 },
    cam: (t) => ({ x: 0, y: lerp(-30, 50, ease(t / 9)), zoom: lerp(1, 1.16, ease(t / 9)) }),
    line: (t) => {
      const k = clamp01((t - 3.1) / 4.9);
      return WRITING.slice(0, Math.max(12, Math.floor(k * WRITING.length)));
    },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // The town climbs up behind the harbour.
      const cols = ['#e2a05f', '#d97b57', '#ecc988', '#c9684f', '#f0ddb6'];
      for (let row = 3; row >= 0; row--) for (let i = -14; i <= 14; i++) {
        const h = 92 + rand(i * 5 + row) * 46; const x = i * 74 + row * 23;
        const y = -34 - row * 62;
        box(ctx, x, y - h, 72, h + 60, 0, cols[Math.floor(rand(i * 3 + row * 7) * cols.length)]);
        for (let j = 0; j < 4; j++) box(ctx, x + 14 + (j % 2) * 28, y - h + 18 + Math.floor(j / 2) * 40, 13, 21, 1, '#4d6b5c');
      }
      ctx.fillStyle = '#3f7f8f'; ctx.fillRect(-wide(v), -40, wide(v) * 2, 400);
      ripples(ctx, t, a, v, -36, '#cfe9e6');
      // She has no word for it: her mouth makes the first four notes without a sound, and he watches it.
      const four = t > 1 && t < 2.8 ? Math.abs(Math.sin(((t - 1) / 0.45) * Math.PI)) : 0;
      const asks = amid(t, 0.9, 2.7);
      const knows = ramp(t, 2.6, 3);
      behind(ctx, 70, { ...LOOKS.old, hair: '#8d827a', robe: '#26407a', x: lerp(-345, -318, knows), y: 0, h: 430, face: 1, near: from(from([16, -60], [21, -78 - four * 7], asks), [29, -48], ramp(t, 3.4, 4)), nod: lerp(0.12, -0.06, asks), lean: asks * 0.1 + ramp(t, 3.2, 4.2) * 0.22, sing: four * 0.8, smile: lerp(0.1, 0.8, knows), t });
      const singing = t > 3.2 && t < 8.2 ? Math.abs(Math.sin(t * 3)) * 0.8 : 0;
      behind(ctx, 70, { skin: '#c98d66', robe: '#e8e2d2', trim: '#8a9aa0', head: 'flat', cloth: '#39455a', hair: '#e2ddd4', cut: 'trousers', x: 345, y: 0, h: 445, face: -1, near: from([13, -62], [30, -44 + Math.sin(t * 6)], ramp(t, 2.8, 3.1)), lean: asks * 0.14 + knows * 0.08, nod: lerp(-0.04, 0.18, knows) - 0.2 * amid(t, 2.5, 2.8, 0.15), sing: singing, t: t + 1 });
      ctx.globalAlpha = a; table(ctx, v, 70, '#9a6846');
      box(ctx, -300, 78, 600, 210, 2, '#fffaf0');
      ctx.strokeStyle = 'rgba(200,120,50,0.45)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(226, 236, 40, 0.3, TAU - 0.2); ctx.stroke();
      ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(-430, 130, 74, 24, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8703a'; ctx.beginPath(); ctx.ellipse(-430, 127, 58, 16, 0, 0, TAU); ctx.fill();
    },
    over: (ctx, t, a) => {
      const k = clamp01((t - 3.1) / 4.9);
      const [x, y] = WRITING[Math.min(WRITING.length - 1, Math.max(11, Math.floor(k * WRITING.length) - 1))];
      ctx.globalAlpha = a * ramp(t, 2.9, 3.1); ctx.save(); ctx.translate(x, y); ctx.rotate(0.6); box(ctx, -4, -66, 8, 60, 3, '#26407a'); poly(ctx, [[-4, -7], [4, -7], [0, 1]], '#d8d2c4'); ctx.restore();
    },
  },
  {
    id: 'pot', age: 67, dur: 9.5, caption: 'お金が引き出せなくなる。\n父の木づちで、鍋を12回たたいた。',
    sky: '#2a2440', ground: '#1a1628', groundY: 250, ink: BRASS, width: 6,
    glow: { x: 0, y: -40, r: 520, colour: '#ff9d4a', a: 0.35 },
    line: (t, v) => { const p = beat('pot', t); return across(v, (x) => 128 + Math.sin(Math.abs(x) / 15 - (1 - p) * 16) * 24 * p * p * Math.exp(-Math.abs(x) / 420)); },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      box(ctx, -wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + 250, 0, '#4a3b56');
      // One window after another takes it up.
      const hits = count('pot', t);
      for (let i = -5; i <= 5; i++) for (let j = 0; j < 4; j++) {
        const x = i * 168 - 52; const y = -470 + j * 190;
        if (Math.abs(i) <= 1 && (j === 1 || j === 2)) continue;
        const blow = -78 + Math.sin(t * 9 + i * 2 + j) * 14;
        const on = ramp(hits, rand(i * 7 + j) * 9, rand(i * 7 + j) * 9 + 1);
        pane(ctx, x, y, 104, 132, on > 0.4 ? '#ffc56e' : '#2c2440', '#362a42', () => {
          if (on > 0.4) person(ctx, { ...[LOOKS.meo, LOOKS.rosa, LOOKS.martina, LOOKS.tito][Math.floor(rand(i * 3 + j * 11) * 4)], x: x + 50, y: y + 196, h: 170, face: i > 0 ? -1 : 1, near: [24, blow], hold: () => { ctx.save(); ctx.translate(x + 50 + (i > 0 ? -1 : 1) * 42, y + 196 + blow * 1.7); ctx.rotate((i > 0 ? -1 : 1) * 0.9); box(ctx, -2, -30, 4, 36, 2, WOOD); disc(ctx, 0, -32, 6, WOOD); ctx.restore(); }, far: [22, -52], sing: 0.5, tone: '#3a1d33', dim: 0.55, t: t + i });
        });
      }
      box(ctx, -196, -264, 392, 392, 4, '#362a42');
      box(ctx, -180, -248, 360, 376, 0, '#ffcb7d');
      const down = beat('pot', t);
      ctx.save(); ctx.beginPath(); ctx.rect(-196, -300, 392, 428); ctx.clip();
      person(ctx, { hold: () => { ctx.save(); ctx.translate(93, -30 - (1 - down) * 120 * (down > 0 ? 1 : 0.4)); ctx.rotate(-0.25 + (1 - down) * -0.5); box(ctx, -8, -12, 70, 13, 5, WOOD); box(ctx, 42, -38, 44, 62, 7, DARKWOOD); ctx.restore(); }, ...LOOKS.old, x: -52, y: 330, h: 500, face: 1, near: [29, -72 - (1 - down) * 24 * (down > 0 ? 1 : 0.4)], far: [20, -56], nod: 0.06, smile: -0.3, t });
      ctx.restore();
      ctx.globalAlpha = a;
      box(ctx, -196, 128, 392, 130, 0, '#4a3b56');
      // The pot, a dent deeper with every blow, and her father's mallet.
      const jump = down ** 3 * 9;
      box(ctx, 30, -10 + jump, 132, 84, 14, '#b9bcc2'); box(ctx, 22, -16 + jump, 148, 12, 6, '#d5d8dd'); box(ctx, 160, 8 + jump, 40, 12, 6, '#8d9098');
      for (let i = 0; i < Math.floor(hits); i++) { ctx.globalAlpha = a * 0.35; disc(ctx, 52 + rand(i + 3) * 88, 8 + rand(i + 40) * 48 + jump, 7, '#5f626b'); }
      ctx.globalAlpha = a;
      
      rings(ctx, a, -330, 12, hits, BRASS, 'rgba(20,14,30,0.6)');
      for (let x = -wide(v); x < wide(v); x += 28) box(ctx, x, 132, 5, 130, 1, '#221b30');
    },
  },
  {
    id: 'eight', age: 69, dur: 8.5, caption: '兄に毎晩8時に電話をかける。\n兄はいつも7回目で出る。',
    sky: NIGHT, ground: DEEP, groundY: 180, ink: LAMP, width: 6,
    line: between('eight'),
    under: (ctx, t, a, v) => {
      const on = t > answered('eight');
      twoWindows(ctx, t, a, v, '#ffd894', t > COMES ? '#ffd894' : '#16243b', t > COMES ? () => {
        const w = trip(t, [COMES, answered('eight') - 0.2], [HIS.x + 330, HIS.x + 140], 420, 5);
        person(ctx, { ...LOOKS.tito, ...w, stride: 5, stoop: on ? 0.2 : 0.8, y: HIS.y + 490, h: 420, face: -1, near: on ? [-1, -86] : from([6, -46], [22, -66], ramp(t, answered('eight') - 0.8, answered('eight') - 0.2)), far: on ? undefined : [-9, -48], call: on, smile: 0.5, t: t + 1 });
      } : undefined, undefined, () => {
        // Every ring goes through her; at the seventh she stands straight.
        const b = beat('eight', t);
        const wait = ramp(t, 3, 6.4) * (1 - ramp(t, answered('eight'), answered('eight') + 0.3));
        listening(ctx, t, { nod: 0.04 + b * 0.05, far: [17, -50 - b * 9], stoop: 0.25 * wait, smile: on ? 0.9 : -0.6 * wait });
      });
      ctx.globalAlpha = a;
      rings(ctx, a, -330, 7, count('eight', t), LAMP, 'rgba(130,150,180,0.3)');
      if (on) seventh(ctx, a, 7);
    },
    over: (ctx, t, a) => { ctx.globalAlpha = a; held(ctx, HOME.x + 91, HOME.y + 126, 1); if (t > answered('eight')) held(ctx, HIS.x + 154, HIS.y + 122, -1); },
  },
  {
    id: 'build', age: 71, dur: 9, caption: '孫が、あの電話機を組み立てる。\n足りないねじは、ルシアが持っていた。',
    sky: PLASTER, ground: WOOD, groundY: 170, ink: CORD, width: 7,
    glow: { x: 0, y: -330, r: 640, colour: '#fff4d2', a: 0.8 },
    line: (t, v) => bench(1 - ramp(t, 1.6, 4.6), v),
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; lampOver(ctx, v);
      const hooray = ramp(t, RANG, RANG + 0.3);
      const bounce = t > RANG ? Math.abs(Math.sin((t - RANG) * 9)) * 5 : 0;
      // The purse, upside down over the table.
      const purse = amid(t, 3.5, 5.1, 0.3);
      const pour: Pt = [30, -62 - purse * 6 + Math.sin(t * 22) * 2 * purse];
      behind(ctx, 150, { ...MARTINA_10, x: -385, y: 0, h: 390, face: 1, ...(t > RANG ? { near: [lerp(20, 24, hooray), lerp(-60, -100, hooray) - bounce] as Pt, far: [lerp(17, -12, hooray), lerp(-60, -104, hooray) - bounce] as Pt, lean: -0.06 * hooray, nod: -0.1, sing: hooray } : { near: [28, -44 + Math.sin(t * 4) * 1.5 * (1 - ramp(t, 5, 5.4))] as Pt, far: [30, -42] as Pt, nod: 0.2 }), smile: lerp(0.2, 1, ramp(t, 6.4, 7.4)), t });
      behind(ctx, 150, { ...LOOKS.old, x: 395, y: 0, h: 430, face: -1, near: t > RANG ? from([26, -54], [8, -83], hooray) : from([10, -60], pour, ramp(t, 3.2, 3.7)), ...(t > 3.4 && t < RANG - 0.6 ? { hold: () => { const [x, y] = [395 - pour[0] * 4.3, 150 + 430 * 0.44 + pour[1] * 4.3]; ctx.fillStyle = RED; ctx.beginPath(); ctx.ellipse(x - 2, y - 26, 42, 32, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = CORD; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 32, y - 4); ctx.lineTo(x - 20, y + 16); ctx.moveTo(x + 28, y - 4); ctx.lineTo(x + 16, y + 16); ctx.stroke(); for (const [i, dx] of [-10, 8, -2].entries()) { const f = clamp01((t - 3.9 - i * 0.16) / 0.4); if (f > 0 && f < 1) { disc(ctx, x + dx - i * 9, y + 14 + f * f * 80, 9, CREAM); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + dx - i * 9, y + 14 + f * f * 80, 9, 0, TAU); ctx.stroke(); } } } } : {}), nod: 0.12, lean: purse * 0.1 + hooray * 0.04, smile: lerp(-0.2, 0.9, ramp(t, 6, 7)), t });
      ctx.globalAlpha = a; table(ctx, v, 150);
    },
    over: (ctx, t, a) => {
      ctx.globalAlpha = a;
      const k = 1 - ramp(t, 1.6, 4.6);
      phone(ctx, 0, 176, 1.18, { apart: k, screws: 3, shake: t > RANG ? Math.sin(t * 80) : 0, dial: Math.sin(ramp(t, 6.4, 7.2) * Math.PI) * 3.4 });
      // The fourth screw rolls over the table from her side.
      const p = ramp(t, 5, 6.2);
      for (const [i, cx] of [226, 292, 330].entries()) if (t > 4.3 + i * 0.16) { ctx.fillStyle = CORD; ctx.beginPath(); ctx.ellipse(cx, 196 + i * 9, 15, 6.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(cx, 194 + i * 9, 12, 4.5, 0, 0, TAU); ctx.fill(); }
      const fall = clamp01((t - 4.3) / 0.35) ** 2;
      if (t > 4.3 && fall < 1) { screw(ctx, 262, lerp(92, 214, fall), 1.5); }
      else if (fall >= 1 && p < 1) { ctx.globalAlpha = a * ramp(t, 4.6, 5); disc(ctx, lerp(238, 86, p), 214 - Math.sin(p * Math.PI) * 8, 15, BRASS); screw(ctx, lerp(238, 86, p), 214 - Math.sin(p * Math.PI) * 8, 1.5); }
    },
  },
  {
    id: 'snow', age: 73, dur: 8.5, caption: '89年ぶりの雪。兄から電話が来た。\n「降ってるか」「降ってる」',
    sky: '#4a6384', ground: '#dfe6ec', groundY: 180, ink: CREAM, width: 6,
    line: between(undefined),
    under: (ctx, t, a, v) => twoWindows(ctx, t, a, v, '#ffd894', '#ffd894', () => person(ctx, { ...LOOKS.tito, x: HIS.x + 140, y: HIS.y + 490, h: 420, face: -1, near: [-1, -86], call: true, far: from([8, -46], [25, -72 + Math.sin(t * 2) * 1.5], ramp(t, 4.4, 5.2)), nod: -0.05 + 0.1 * ramp(t, 5.4, 6), smile: lerp(0.1, 0.9, ramp(t, 5, 6)), t: t + 1 }), undefined, () => listening(ctx, t, { far: from([8, -46], [27, -76 + Math.sin(t * 2.2) * 1.5], ramp(t, 2.2, 3)), nod: -0.04 + 0.1 * ramp(t, 3.4, 4), smile: lerp(0.1, 0.9, ramp(t, 3, 4)) })),
    over: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      held(ctx, HOME.x + 91, HOME.y + 126, 1); held(ctx, HIS.x + 154, HIS.y + 122, -1);
      // The old pot on her sill, snow only in its dents.
      box(ctx, HOME.x + 150, HOME.y + HOME.h - 48, 76, 48, 8, '#b9bcc2');
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(HOME.x + 188, HOME.y + HOME.h - 48, 38, 4 + ramp(t, 2, 8) * 9, 0, Math.PI, TAU); ctx.fill();
      for (const w of [HOME, HIS]) box(ctx, w.x - 24, w.y + w.h + 6, w.w + 48, 12, 6, '#ffffff');
      snow(ctx, t, a, v);
    },
  },
  {
    id: 'known', age: 77, dur: 8.5, caption: '「その家を知っていました」\n34年たって、はじめて言った。',
    sky: '#c3cbc6', ground: '#7c8b86', groundY: 200, ink: CORD, width: 5,
    glow: { x: -60, y: -260, r: 560, colour: '#ffffff', a: 0.5 },
    line: (t, v) => {
      // The wire draws the boat one more time.
      const s = 1.3; const [x, y] = [40, 0];
      const hull = ([[-92, 22], [-120, -34], [-80, -30], [-62, -32], [-62, -66], [-18, -66], [-18, -112], [12, -112], [12, -66], [42, -66], [42, -31], [70, -30], [122, -40], [84, 22], [-92, 22], [84, 22]] as const).map(([px, py]) => [x + px * s, y + py * s + Math.sin(t * 1.2 + px / 60) * 2] as Pt);
      return [[-wide(v), 150], [x - 92 * s, 150], ...hull, [x + 84 * s, 150], [wide(v), 150]];
    },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a;
      // Drawers up to the ceiling: every one is somebody.
      for (let i = -12; i <= 12; i++) for (let j = 0; j < 9; j++) { box(ctx, i * 84 + 3, -480 + j * 72, 78, 66, 3, (i + j) % 2 ? '#a9b4ae' : '#b3bdb7'); box(ctx, i * 84 + 28, -454 + j * 72, 28, 8, 3, '#7c8b86'); }
      const come = trip(t, [0.5, 3.7], [-820, -340], 470, 10);
      behind(ctx, 150, { ...LOOKS.old, robe: '#5b3d4d', ...come, y: 0, h: 470, face: 1, near: [lerp(8, 27, ramp(t, 3.6, 4.4)), lerp(-48, -58, ramp(t, 3.6, 4.4))], nod: 0.05, sing: t > 4.4 && t < 7 ? Math.abs(Math.sin(t * 5)) * 0.5 : 0, smile: -0.2, t });
      behind(ctx, 150, { skin: '#d8a781', robe: '#37546b', trim: CREAM, head: 'bob', hair: '#6a3f2a', cut: 'dress', x: 385, y: 0, h: 440, face: -1, near: [22, -52], nod: 0.16, smile: -0.1, t: t + 2 });
      ctx.globalAlpha = a; table(ctx, v, 150, '#94836c');
      const s = 1.3;
      box(ctx, 40 - 205, -190, 430, 270, 2, '#fffaf0');
      const p = ramp(t, 3.4, 6.4);
      ctx.save(); ctx.globalAlpha = a * p; boat(ctx, 40, 0, s, BLUE); ctx.restore();
    },
  },
  {
    id: 'dark', age: 79, dur: 9.5, caption: '兄が亡くなる。いつもの番号を、\n12回まで待った。',
    sky: NIGHT, ground: DEEP, groundY: 180, ink: '#8fa6bf', width: 6,
    line: between('dark'),
    under: (ctx, t, a, v) => {
      twoWindows(ctx, t, a, v, '#c99f63', '#16243b');
      ctx.globalAlpha = a;
      rings(ctx, a, -330, 12, count('dark', t), '#b9cbe0', 'rgba(130,150,180,0.25)');
      seventh(ctx, a * ramp(t, 1.4, 2), 12);
    },
    over: (ctx, _, a) => { ctx.globalAlpha = a; held(ctx, HOME.x + 91, HOME.y + 126, 1); },
  },
  {
    id: 'check', age: 80, dur: 7, caption: '兄の番号に、若い男が出た。\n「回線の点検です」と、うそをついた。',
    sky: '#1d3153', ground: DEEP, groundY: 180, ink: LAMP, width: 6,
    line: between(undefined),
    under: (ctx, t, a, v) => twoWindows(ctx, t, a, v, '#ffd894', t > 2 ? '#ffe2a8' : '#16243b', t > 2 ? () => emilio(ctx, t, true, 0, chat(t, 2.1, 3.4), { far: from([8, -46], [1, -101 + Math.sin(t * 13) * 1.6], ramp(t, 5, 5.4)), nod: 0.14 * ramp(t, 5, 5.5), smile: lerp(0.3, -0.5, ramp(t, 4.6, 5)) }) : undefined, EMILIOS, () => {
      // She had not reckoned with a voice. The lie comes from behind a hand.
      const lie = ramp(t, 3.5, 3.9);
      listening(ctx, t, { lean: -0.09 * amid(t, 2, 3.2, 0.15), far: from([8, -46], [11, -82], lie), stoop: 0.35 * lie, sing: Math.max(0.7 * amid(t, 2, 2.6, 0.15), chat(t, 3.9, 5.6, 9)), nod: 0.04 + lie * 0.08, smile: lerp(-0.2, 0.6, ramp(t, 5.6, 6.2)) });
    }),
    over: (ctx, t, a) => { ctx.globalAlpha = a; held(ctx, HOME.x + 91, HOME.y + 126, 1); if (t > 2) held(ctx, HIS.x + 139, HIS.y + 122, -1); },
  },
  {
    id: 'thursday', age: 80, dur: 7.5, caption: 'つぎの木曜も、8時に点検。\n3回目、男は7回鳴るまで待った。',
    sky: '#1d3153', ground: DEEP, groundY: 180, ink: LAMP, width: 6,
    line: between('thursday'),
    under: (ctx, t, a, v) => {
      // His window is lit from the start: he sits and lets it ring.
      twoWindows(ctx, t, a, v, '#ffd894', '#ffe2a8', () => {
        // At every ring his hand goes out, and at every ring he takes it back.
        const b = beat('thursday', t);
        const got = t > answered('thursday');
        emilio(ctx, t, got, 0, got ? chat(t, 6, 7.2) : 0, got ? { smile: 0.9 } : { near: from([9, -60], [30, -58], b > 0 ? Math.sin(Math.min(1, (1 - b) * 1.5) * Math.PI) : 0), lean: b > 0 ? 0.08 : 0, nod: 0.16, smile: -0.2 });
      }, EMILIOS, () => listening(ctx, t, { nod: 0.04 + beat('thursday', t) * 0.05, smile: t > answered('thursday') ? 1 : 0.2 }));
      ctx.globalAlpha = a;
      rings(ctx, a, -330, 7, count('thursday', t), LAMP, 'rgba(130,150,180,0.3)');
      if (t > answered('thursday')) seventh(ctx, a, 7);
    },
    over: (ctx, t, a) => { ctx.globalAlpha = a; held(ctx, HOME.x + 91, HOME.y + 126, 1); if (t > answered('thursday')) held(ctx, HIS.x + 139, HIS.y + 122, -1); },
  },
  {
    id: 'again', age: 83, dur: 8.5, caption: '', silent: '57年ぶりに動いた運搬橋に、孫のマルティナと乗る',
    sky: '#bfd9dc', ground: '#567b8c', groundY: 130, ink: CORD, width: 6,
    glow: { x: -160, y: -40, r: 620, colour: '#fffbe6', a: 0.8 },
    cam: (t) => ({ x: 0, y: lerp(-20, 0, ease(t / 5)), zoom: lerp(1.02, 1.42, ease((t - 0.8) / 5)) }),
    line: (t, v) => bridgeLine(lerp(-1, 0.75, ease(t / 8.5)), v),
    under: (ctx, t, a, v) => { banks(ctx, t, a, v, '#8d9a98'); bridge(ctx, lerp(-1, 0.75, ease(t / 8.5)), RED); },
    over: (ctx, t, a) => {
      const at = lerp(-1, 0.75, ease(t / 8.5));
      const g = gondolaX(at);
      // For a moment, in the middle, the two from the first Sunday stand there too.
      const back = ramp(t, 3.4, 4.6) * (1 - ramp(t, 6.4, 7.6));
      ctx.save(); ctx.globalAlpha = a * back * 0.5;
      if (back > 0) { person(ctx, { ...LOOKS.child, x: g + 71, y: 112 - 116, h: 80, face: -1, sit: true, smile: 1, tone: '#fffbe6', dim: 0.4, t }); person(ctx, { ...LOOKS.meo, x: g + 72, y: 113, h: 142, face: -1, near: [9, -88], far: [12, -86], tone: '#fffbe6', dim: 0.4, t }); }
      ctx.restore();
      person(ctx, { ...LOOKS.martina, x: g - 62, y: 113, h: 146, face: 1, near: [18, -56], smile: 0.8, t });
      person(ctx, { ...LOOKS.old, x: g - 14, y: 113, h: 134, face: 1, near: [18, -48], far: [16, -46], smile: lerp(0, 1, ramp(t, 4, 5)), t });
      ctx.globalAlpha = a; gondola(ctx, at);
    },
  },
  {
    id: 'seven', age: 85, dur: 11, caption: '10月の朝、眠ったまま亡くなる。\n木曜の夜8時、孫が7回鳴るまで待つ。',
    sky: PLASTER, ground: WOOD, groundY: 170, ink: CORD, width: 7,
    glow: { x: 0, y: -330, r: 640, colour: '#ffe9b4', a: 0.8 },
    cam: (t) => ({ x: 0, y: lerp(-10, 6, ease(t / 11)), zoom: lerp(1, 1.14, ease(t / 11)) }),
    line: (t, v) => {
      const up = ramp(t, 9.3, 10.2);
      const [x, y] = phoneBack(0, 176, 1.18);
      return [[-wide(v), 236], [-330, 236], [x - 60, 222], [x, y], [-60, 165], [-96, 150], ...coil([-96, 150], [lerp(-116, -66, up), lerp(52, -56, up)], 9, 10, 0)];
    },
    under: (ctx, t, a, v) => {
      ctx.globalAlpha = a; lampOver(ctx, v);
      eightOClock(ctx, -385, -285, 44, 15);
      // At the other end of the line, the young man waits.
      box(ctx, 166, -372, 260, 312, 6, EMILIOS.wall);
      pane(ctx, 186, -352, 220, 272, '#ffe2a8', EMILIOS.frame, () => {
        eightOClock(ctx, 370, -316, 24, 15);
        person(ctx, { ...EMILIO, x: 275, y: 120, h: 420, face: -1, near: [-1, -86], call: true, smile: -0.2, t });
        held(ctx, 289, -258, -1);
      });
      ctx.globalAlpha = a;
      const up = ramp(t, 9.3, 10.2);
      behind(ctx, 150, { ...LOOKS.martina, x: -235, y: 0, h: 480, face: 1, near: [lerp(32, 45, up), lerp(-65, -93, up)], nod: lerp(0.16, -0.02, up), smile: lerp(-0.4, 0.2, up), t });
      ctx.globalAlpha = a; table(ctx, v, 150);
      rings(ctx, a, -330, 7, count('seven', t), RED, 'rgba(60,40,30,0.35)', 52);
      // What is left on the kitchen table: a salt pot and a plug.
      box(ctx, 318, 132, 62, 66, 10, '#fffaf0'); box(ctx, 312, 122, 74, 16, 8, GREEN);
      plug(ctx, 420, 178, 1.2);
    },
    over: (ctx, t, a) => { const b = beat('seven', t); ctx.globalAlpha = a; phone(ctx, 0, 176, 1.18, { shake: b > 0.4 ? Math.sin(t * 85) : 0, lift: ramp(t, 9.3, 10.2) }); },
  },
  {
    id: 'voice', age: 85, dur: 7.5, caption: '「八時に点検がなくて」\n「おまちください」',
    sky: '#1d3153', ground: DEEP, groundY: 180, ink: LAMP, width: 6,
    line: between(undefined),
    under: (ctx, t, a, v) => twoWindows(ctx, t, a, v, '#e9cf96', '#ffe2a8', () => emilio(ctx, t, true, 15, t > 1.2 && t < 4 ? Math.abs(Math.sin(t * 6)) * 0.6 : 0), EMILIOS, () => {
      eightOClock(ctx, HOME.x + 205, HOME.y + 48, 30, 15);
      person(ctx, { ...LOOKS.martina, x: HOME.x + 105, y: HOME.y + 480, h: 410, face: 1, near: [-1, -86], call: true, sing: t > 4.6 && t < 6.2 ? Math.abs(Math.sin(t * 6)) * 0.6 : 0, t });
    }),
    over: (ctx, _, a) => { ctx.globalAlpha = a; held(ctx, HOME.x + 91, HOME.y + 126, 1); held(ctx, HIS.x + 139, HIS.y + 122, -1); },
  },
  {
    id: 'end', dur: 9, caption: '',
    sky: '#b7b2a6', ground: '#d9c29a', groundY: 190, ink: CORD, width: 8,
    glow: { x: 0, y: -80, r: 700, colour: '#ffe3ad', a: 0.4 },
    line: (t, v) => hung(t, v, -270, 560, 70),
    under: (ctx, _, a, v) => { ctx.globalAlpha = a; twoColours(ctx, v, 190); },
    over: (ctx, t, a) => {
      // What she left hangs on the line like washing.
      const hang = (i: number, x: number, draw: () => void) => {
        const p = ramp(t, 1.8 + i * 0.5, 2.6 + i * 0.5);
        if (p <= 0) return;
        const y = slack(x, -270, 560, 70, t);
        ctx.save(); ctx.globalAlpha = a * p; ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.2 + i) * 0.05 + (1 - p) * 0.4);
        box(ctx, -5, -14, 10, 28, 2, '#d9b27c');
        ctx.strokeStyle = CREAM; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 40); ctx.stroke();
        draw(); ctx.restore();
      };
      hang(0, -350, () => boat(ctx, 0, 112, 0.56, SOOT, 1, true));
      hang(1, -210, () => { box(ctx, -58, 36, 116, 84, 2, '#fffaf0'); ctx.strokeStyle = '#26407a'; ctx.lineWidth = 2; ctx.beginPath(); for (const [i, [x, y]] of WRITING.entries()) { const [px, py] = [x * 0.235, (y - 112) * 0.42 + 52]; if (i % 150 === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke(); });
      hang(2, -70, () => plug(ctx, 0, 92, 1.3));
      hang(3, 70, () => { ctx.save(); ctx.translate(0, 98); ctx.scale(0.62, 0.62); box(ctx, -66, -50, 132, 88, 14, '#b9bcc2'); box(ctx, -74, -58, 148, 13, 6, '#d5d8dd'); for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(70,74,84,0.45)'; ctx.beginPath(); ctx.arc(-50 + rand(i + 3) * 100, -30 + rand(i + 40) * 52, 7, 0, TAU); ctx.fill(); } ctx.restore(); });
      hang(4, 210, () => { ctx.save(); ctx.rotate(0.12); ctx.translate(0, 46); ctx.scale(0.72, 0.72); box(ctx, -7, 0, 14, 104, 5, WOOD); box(ctx, -36, 92, 72, 48, 7, DARKWOOD); ctx.restore(); });
      hang(5, 350, () => drawing(ctx, 0, 90, 0.42, BLUE, 1, 0.03));
    },
  },
];

/** Out to the other bank by the middle of the scene, and back again. */
const ferry = (t: number) => (t < 5.2 ? lerp(-1, 1, ease((t - 0.8) / 4)) : lerp(1, 0.1, ease((t - 5.4) / 4)));
function bridgeLine(at: number, v: View): Pt[] {
  const { half, top, foot } = BRIDGE;
  const g = gondolaX(at);
  return [[-wide(v), foot - 4], [-half, foot - 4], [-half, top], [g, top], [g, -80], [g, top], [half, top], [half, foot - 4], [wide(v), foot - 4]];
}
function banks(ctx: Ctx, t: number, a: number, v: View, colour: string) {
  ctx.globalAlpha = a;
  for (let i = -14; i < 14; i++) {
    const x = i * 78;
    const h = 40 + rand(i + 31) * 62;
    if (Math.abs(x + 39) > 230) box(ctx, x, 128 - h, 76, h + 2, 0, colour);
    if (Math.abs(x + 39) > 230 && i % 3 === 0) box(ctx, x + 50, 128 - h - 34, 13, 40, 0, colour);
  }
  ripples(ctx, t, a, v, 130, CREAM);
}
/** A hanging cord between two points, `sag` deep. */
function coilless(from: Pt, to: Pt, sag: number): Pt[] {
  return Array.from({ length: 41 }, (_, i) => {
    const k = i / 40;
    return [lerp(from[0], to[0], k), lerp(from[1], to[1], k) + 4 * k * (1 - k) * sag] as Pt;
  });
}
/** The cord on the work table: into the phone, and out through its opened insides. */
function bench(k: number, v: View): Pt[] {
  const [x, y] = phoneBack(0, 176, 1.18);
  const bx = lerp(x, -150, k);
  return [[-wide(v), 236], [-430, 236], [lerp(x - 60, -230, k), lerp(222, 240, k)], [bx, lerp(y, 200, k)], ...coil([bx, lerp(y, 200, k)], [lerp(110, 250, k), lerp(150, 196, k)], 9, lerp(1, 17, k), 0), [lerp(118, 330, k), lerp(168, 232, k)], [wide(v), 236]];
}
function lampOver(ctx: Ctx, v: View) {
  ctx.strokeStyle = CORD; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -v.hh - MARGIN); ctx.lineTo(0, -430); ctx.stroke();
  poly(ctx, [[-24, -436], [24, -436], [96, -374], [-96, -374]], GREEN);
  ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.ellipse(0, -374, 60, 13, 0, 0, Math.PI); ctx.fill();
}
/** Pablo's house: two windows with the curtains still up. */
function emptyHouse(ctx: Ctx, a: number) {
  ctx.globalAlpha = a;
  box(ctx, 110, -150, 300, 350, 0, '#2a3a55');
  box(ctx, 96, -164, 328, 22, 2, '#1c2940');
  for (const x of [146, 292]) {
    box(ctx, x - 7, -97, 94, 124, 3, '#1c2940');
    box(ctx, x, -90, 80, 110, 0, '#0b1424');
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#51627c' : '#5c6e89'; ctx.fillRect(x + i * 9, -90, 9, 110); ctx.fillRect(x + 71 - i * 9, -90, 9, 110); }
  }
  box(ctx, 226, 68, 68, 132, 2, '#141f33');
  disc(ctx, 282, 136, 5, '#7f8da3');
}

/** The father's song, in three: [semitones from A3, beats]. The second half is the verse she did not know. */
const VERSE = [[7, 1], [12, 1], [14, 1], [15, 2], [14, 1], [12, 2], [7, 1], [8, 3], [5, 1], [10, 1], [12, 1], [14, 2], [12, 1], [11, 1], [7, 1], [11, 1], [12, 3]] as const;
const THIRD = [[15, 1], [17, 1], [19, 1], [20, 2], [19, 1], [17, 2], [15, 1], [14, 3], [15, 1], [14, 1], [12, 1], [11, 2], [14, 1], [12, 3]] as const;
const CHORDS = [[0, 7, 12, 15], [0, 7, 12, 15], [0, 7, 12, 15], [-4, 8, 12, 15], [-2, 5, 10, 14], [-2, 5, 10, 14], [-5, 7, 11, 14], [0, 7, 12, 16]] as const;
const hz = (semis: number) => 220 * 2 ** (semis / 12);

function score(): Note[] {
  const starts = shotStarts({ slug: '', title: '', pitch: '', born: 0, shots, notes: [] });
  const at = (id: string) => starts[shots.findIndex((s) => s.id === id)];
  const notes: Note[] = [];
  const end = starts[starts.length - 1] + shots[shots.length - 1].dur;
  const span = (id: string) => [at(id), at(id) + shots.find((s) => s.id === id)!.dur] as const;
  const still = ['twelve', 'eight', 'dark', 'thursday', 'seven', 'pot'].map(span);
  const thin = ['two', 'osaka', 'screws', 'snow', 'check', 'known', 'voice'].map(span);
  const sung = ['song', 'genoa'].map(span);
  const during = (list: readonly (readonly [number, number])[], t: number) => list.some(([a, b]) => t >= a && t < b);
  const BEAT = 0.46;
  const song = [...VERSE, ...THIRD, ...VERSE];
  // A slow waltz under everything: bass, chord, chord. Where a bell must be heard, almost nothing.
  for (let i = 0; 0.6 + i * BEAT < end - 3; i++) {
    const t = 0.6 + i * BEAT;
    const chord = CHORDS[Math.floor(i / 3) % CHORDS.length];
    if (during(still, t)) {
      if (i % 12 === 0) notes.push({ at: t, kind: 'pluck', hz: hz(chord[0] - 12), len: 2.4, gain: 0.12 });
      continue;
    }
    if (i % 3 === 0) notes.push({ at: t, kind: 'pluck', hz: hz(chord[0] - 12), len: 1.7, gain: 0.19 });
    else if (!during(thin, t)) for (const c of [chord[1], chord[2]]) notes.push({ at: t, kind: 'pluck', hz: hz(c), len: 0.7, gain: 0.045 });
  }
  // The tune, picked, over the scenes where nobody sings it.
  let beats = 0;
  for (let i = 0; 0.6 + beats * BEAT < end - 5; i++) {
    const [s, len] = song[i % song.length];
    const t = 0.6 + beats * BEAT;
    beats += len;
    if (beats < 12 || during(still, t) || during(sung, t) || during(thin, t)) continue;
    notes.push({ at: t, kind: 'pluck', hz: hz(s), len: 1.5, gain: 0.12 });
  }
  const sing = (tune: readonly (readonly [number, number])[], from: number, pace: number, gain: number, octave = -12) => {
    let b = 0;
    for (const [s, len] of tune) { notes.push({ at: from + b * pace, kind: 'hum', hz: hz(s + octave), len: len * pace * 1.02, gain }); b += len; }
  };
  // Ten notes, then he breaks off.
  sing(VERSE.slice(0, 10), at('song') + 1.9, 0.29, 0.24);
  sing(THIRD, at('genoa') + 3.2, 0.24, 0.22);
  for (const t of TAPS) notes.push({ at: at('apart') + t, kind: 'bell', hz: 1320, len: 0.5, gain: 0.06 });
  sing(VERSE.slice(0, 8), at('again') + 3.6, 0.32, 0.13, 0);
  sing(THIRD, at('end') + 1.6, 0.3, 0.14, 0);
  const each = (id: keyof typeof RINGS, note: (i: number) => Omit<Note, 'at'>) => { for (let i = 0; i < RINGS[id].n; i++) notes.push({ at: at(id) + RINGS[id].from + i * RINGS[id].gap, ...note(i) }); };
  each('osaka', () => ({ kind: 'pip', hz: 425, len: 0.22, gain: 0.07 }));
  each('osaka', () => ({ kind: 'knock', hz: 190, len: 0.05, gain: 0.03 }));
  each('twelve', () => ({ kind: 'pip', hz: 425, len: 0.32, gain: 0.08 }));
  each('eight', () => ({ kind: 'pip', hz: 425, len: 0.36, gain: 0.08 }));
  each('dark', () => ({ kind: 'pip', hz: 425, len: 0.28, gain: 0.08 }));
  each('thursday', () => ({ kind: 'pip', hz: 425, len: 0.3, gain: 0.08 }));
  each('pot', (i) => ({ kind: 'knock', hz: 520 + rand(i) * 40, len: 0.22, gain: 0.13 }));
  for (let i = 0; i < 40; i++) notes.push({ at: at('pot') + 3 + rand(i + 5) * 5.6, kind: 'knock', hz: 380 + rand(i) * 620, len: 0.12, gain: 0.025 });
  each('seven', () => ({ kind: 'bell', hz: 880, len: 0.55, gain: 0.13 }));
  notes.push({ at: at('build') + RANG, kind: 'bell', hz: 880, len: 0.9, gain: 0.11 });
  return notes.toSorted((a, b) => a.at - b.at);
}

export const lucia: Film = { slug: 'lucia-berti', title: 'ルシアの85年', pitch: '電話の線でたどる、交換手の一生。ベルの数を覚えていてください。', born: 1934, shots: withFaces(withNear(withMoves(shots, LUCIA_MOVES, LUCIA_ENTER), LUCIA_NEAR), LUCIA_FACES), notes: score(),
  // Where the picture shows the river, the snow or the exchange. Where rings are counted there are no relays.
  air: {
    bridge: { river: 1 },
    board: { hum: 1, relays: 1 },
    two: { hum: 0.8, relays: 0.4 },
    osaka: { hum: 0.55 },
    twelve: { hum: 0.55 },
    snow: { snow: 1 },
    again: { river: 1 },
  },
};
