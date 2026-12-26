import { MARGIN, lerp, ramp, rand, type Pt, type View } from './engine';
import type { Figure } from './figures';
import { TAU, box, disc, poly, type Ctx } from './kit';

/** Colours and things of Minjun's film: a harbour at the foot of a steep town, sea blue, persimmon, the green he always wears. */
export const PENCIL = '#24262d';
export const PAPER = '#f7f0de';
export const COUNT = '#ffcf5a';
export const SEA = '#2d5f73';
export const NIGHT = '#14202f';
export const KAKI = '#d9632e';
export const STEEL = '#4f6b78';
export const WOOD = '#8b5d3b';
export const DARKWOOD = '#523523';
export const FLOOR = '#d8a955';
export const LAMP = '#ffe0a0';
const wide = (v: View) => v.hw + MARGIN;

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const SKIN = '#e2b48f';
const MINJUN = { wide: 0.97, long: 1.05, jaw: 0.3, nose: 'small', eyes: 'narrow', brow: 1.2, stout: 0.88 } as const;
const FATHER = { wide: 1.12, long: 0.98, jaw: 0.95, nose: 'round', eyes: 'narrow', brow: 2, stout: 1.16 } as const;
const MOTHER = { wide: 1.1, long: 0.94, jaw: 0.4, nose: 'round', eyes: 'droop', brow: 0.9, stout: 1.1 } as const;
const HAYOON = { wide: 1.02, long: 1, jaw: 0.25, nose: 'small', eyes: 'round', brow: 1.5, mole: true, stout: 0.9 } as const;
const GREEN = '#3b7d62';
export const LOOKS = {
  father: { skin: '#cf9a72', robe: '#56708a', trim: '#d9d2bf', head: 'short', hair: '#17151a', cut: 'trousers', legs: '#3d4c5c', look: FATHER },
  oldFather: { skin: '#cc9a78', robe: '#8a7f6d', trim: '#d9d2bf', head: 'grey', hair: '#c9c6c2', cut: 'trousers', legs: '#4b4a50', look: { ...FATHER, lines: 0.85 } },
  mother: { skin: '#e0b08a', robe: '#b5456a', trim: '#f6d9c4', pattern: 'dots', head: 'bun', hair: '#1a171c', look: MOTHER },
  oldMother: { skin: '#dcb092', robe: '#8d4a77', trim: '#f2d6c8', pattern: 'dots', head: 'bun', hair: '#dcd8d3', look: { ...MOTHER, lines: 0.95, stout: 1.02 } },
  boy: { skin: SKIN, robe: GREEN, trim: PAPER, head: 'short', hair: '#17151a', cut: 'trousers', legs: '#4a4f63', grown: 0.12, look: { ...MINJUN, eyes: 'round', stout: 0.95 } },
  teen: { skin: SKIN, robe: GREEN, trim: PAPER, head: 'short', hair: '#17151a', cut: 'trousers', legs: '#3d4256', grown: 0.55, look: MINJUN },
  young: { skin: SKIN, robe: GREEN, trim: PAPER, head: 'short', hair: '#17151a', cut: 'trousers', legs: '#3d4256', look: { ...MINJUN, glasses: '#2b2f38' } },
  mid: { skin: '#deb08c', robe: GREEN, trim: PAPER, head: 'short', hair: '#37343a', cut: 'trousers', legs: '#3d4256', look: { ...MINJUN, glasses: '#2b2f38', lines: 0.4, stout: 0.94 } },
  late: { skin: '#dbae8d', robe: GREEN, trim: PAPER, head: 'grey', hair: '#bdbab8', cut: 'trousers', legs: '#4a4d58', look: { ...MINJUN, glasses: '#2b2f38', lines: 0.85, stout: 0.92 } },
  hayoon3: { skin: SKIN, robe: '#e9b43c', trim: PAPER, head: 'bob', hair: '#1a171c', cut: 'dress', grown: 0, look: HAYOON },
  hayoon6: { skin: SKIN, robe: '#e9b43c', trim: PAPER, head: 'bob', hair: '#1a171c', cut: 'dress', grown: 0.2, look: HAYOON },
  hayoon13: { skin: SKIN, robe: '#e9b43c', trim: PAPER, head: 'tail', hair: '#1a171c', cut: 'trousers', legs: '#4b5674', grown: 0.7, look: HAYOON },
  inlaw: { skin: '#dbab88', robe: '#5d5391', trim: '#e6d5ee', head: 'bob', hair: '#4a444c', cut: 'dress', look: { wide: 0.92, long: 1.1, jaw: 0.6, nose: 'long', eyes: 'narrow', brow: 1.5, lines: 0.5, stout: 1.02 } },
  thu4: { skin: '#d3996c', robe: '#e06a7f', trim: '#fff0d8', head: 'tail', hair: '#1a1516', cut: 'dress', bare: true, grown: 0.05, look: { wide: 1.08, long: 0.94, jaw: 0.3, nose: 'round', eyes: 'round', brow: 1 } },
  thu: { skin: '#d3996c', robe: '#3e6ea6', trim: '#f2e6cf', head: 'tail', hair: '#1a1516', cut: 'trousers', legs: '#2f4f78', look: { wide: 1.08, long: 0.96, jaw: 0.35, nose: 'round', eyes: 'round', brow: 1.1, stout: 0.94 } },
  ravi: { skin: '#84502f', robe: '#5b87a0', trim: '#f4efe0', head: 'short', hair: '#17100f', cut: 'trousers', legs: '#3a3b45', grown: 0.62, bare: true, look: { wide: 0.94, long: 1.08, jaw: 0.5, nose: 'long', eyes: 'droop', brow: 1.7, stout: 0.92 } },
  nami: { skin: '#e6ba97', robe: '#d8493f', trim: '#fff3dc', head: 'bob', hair: '#2a2024', cut: 'dress', grown: 0, look: { wide: 1.2, long: 0.84, jaw: 0.3, nose: 'small', eyes: 'round', brow: 1.3 } },
} as const satisfies Record<string, Look>;

/** The shipyard's cranes, a gantry each, standing on y. */
export function crane(ctx: Ctx, x: number, y: number, s: number, colour: string, hook: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [[-70, 0], [-46, -200], [-32, -200], [-48, 0]], colour); poly(ctx, [[70, 0], [46, -200], [32, -200], [48, 0]], colour);
  box(ctx, -58, -112, 116, 9, 0, colour);
  box(ctx, -118, -222, 236, 26, 3, colour); box(ctx, -18 + hook * 60, -238, 36, 22, 3, colour);
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hook * 60, -196); ctx.lineTo(hook * 60, -120 + hook * 26); ctx.stroke();
  box(ctx, -12 + hook * 60, -122 + hook * 26, 24, 14, 2, colour);
  ctx.restore();
}
/** Where the three cranes stand, so that the line can rise over each of them. */
export const CRANES: readonly { x: number; s: number }[] = [{ x: -270, s: 0.86 }, { x: 10, s: 1.04 }, { x: 290, s: 0.92 }];

/** Low flat-roofed houses going down a slope, in the blues and creams of the town. */
export function houses(ctx: Ctx, v: View, top: (x: number) => number, dark: number, seed = 0) {
  const paint = ['#6fa3b5', '#e8dcc0', '#d98d63', '#88b7a4', '#c9c3b4', '#5586a3'];
  for (const row of [0, 1, 2, 3]) for (let i = -Math.ceil(wide(v) / 96); i <= wide(v) / 96; i++) {
    const n = i * 5 + row * 71 + seed;
    const x = i * 96 + row * 37 + rand(n) * 26; const y = top(x) + row * 74 + rand(n + 3) * 16;
    const w = 74 + rand(n + 5) * 30; const h = 52 + rand(n + 7) * 24;
    const c = paint[Math.floor(rand(n + 11) * paint.length)]!;
    box(ctx, x, y, w, h + 60, 1, c); box(ctx, x - 4, y - 7, w + 8, 9, 1, '#3f5d70');
    box(ctx, x + 12, y + 16, 15, 17, 1, rand(n + 13) < 0.35 ? LAMP : '#34495a'); if (w > 88) box(ctx, x + 46, y + 16, 15, 17, 1, '#34495a');
    // A blue water tank on some roofs.
    if (rand(n + 17) < 0.4) box(ctx, x + w * 0.6, y - 25, 20, 18, 4, '#2f7fb0');
    if (dark > 0) { ctx.save(); ctx.globalAlpha *= dark; box(ctx, x - 4, y - 26, w + 8, h + 90, 0, NIGHT); ctx.restore(); }
  }
}

/** One dried octopus on a string, its eight legs side by side; `done` of them have been counted. */
export function octopus(ctx: Ctx, x: number, y: number, s: number, done: (leg: number) => number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.9) * 0.012); ctx.scale(s, s); ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const lx = legX(i); const k = done(i);
    for (const [w, c] of [[25, '#5f2a20'], [17, k > 0.5 ? '#ef9a4c' : '#a8543a']] as const) {
      ctx.strokeStyle = c; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(lx * 0.32, 74); ctx.bezierCurveTo(lx * 0.62, 118, lx, 126, lx, 190); ctx.quadraticCurveTo(lx, 240, lx + (i % 2 ? 11 : -11), 268 - Math.abs(i - 3.5) * 9); ctx.stroke();
    }
    for (let j = 0; j < 5; j++) disc(ctx, lx, 168 + j * 18, 3.4, '#f2c9a0');
  }
  ctx.fillStyle = '#5f2a20'; ctx.beginPath(); ctx.ellipse(0, 26, 74, 78, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#a8543a'; ctx.beginPath(); ctx.ellipse(0, 24, 67, 71, 0, 0, TAU); ctx.fill();
  // Dried flat: folds run down it, a stick holds it open, and it looks at nobody.
  ctx.strokeStyle = '#7c3a29'; ctx.lineWidth = 4;
  for (const f of [-40, -20, 0, 20, 40]) { ctx.beginPath(); ctx.moveTo(f * 0.5, -34 + Math.abs(f) * 0.5); ctx.quadraticCurveTo(f * 1.25, 20, f * 0.9, 74); ctx.stroke(); }
  box(ctx, -96, 30, 192, 8, 3, '#e0bf85');
  ctx.restore();
}
/** How far from the middle each leg hangs. */
export const legX = (i: number) => (i - 3.5) * 43;

/** A ship that digs the bottom of a harbour, as the line draws it: hull, house, and the long arm with its bucket. Standing on y 0. */
export const DREDGER: readonly Pt[] = [
  [-230, 0], [-252, -50], [-196, -50], [-196, -138], [-180, -138], [-180, -176], [-128, -176], [-128, -138], [-104, -138], [-104, -50], [-34, -50],
  [-20, -96], [96, -214], [214, -120], [200, -84], [236, -76], [246, -122], [216, -122], [100, -226], [22, -106], [34, -50], [146, -50], [126, 0],
];

/** One of the dredger's claws, its root at (x, y), pointing down. */
export function claw(ctx: Ctx, x: number, y: number, s: number, bright: number, sway = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(sway); ctx.scale(s, s);
  ctx.strokeStyle = '#8d9aa0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -260); ctx.lineTo(0, -16); ctx.stroke();
  poly(ctx, [[-44, -8], [44, -8], [52, 96], [30, 190], [-6, 262], [-30, 190], [-52, 96]], bright > 0.5 ? '#c98a3e' : '#5b6a70');
  poly(ctx, [[-44, -8], [-6, -8], [-14, 100], [-6, 262], [-30, 190], [-52, 96]], bright > 0.5 ? '#8f5a24' : '#3f4c52');
  disc(ctx, 0, 22, 15, '#20282c'); disc(ctx, 0, 22, 8, '#8d9aa0');
  poly(ctx, [[-20, 214], [18, 214], [-6, 262]], '#d7dcda');
  ctx.restore();
}

/** An aeroplane seen from the side, nose to the right (or to the left with `way` -1). */
export function plane(ctx: Ctx, x: number, y: number, s: number, turn: number, way: 1 | -1 = 1, colour = '#fbf7ec') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); ctx.rotate(turn);
  ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(-62, -4); ctx.quadraticCurveTo(-56, -13, 34, -12); ctx.quadraticCurveTo(62, -10, 66, 0); ctx.quadraticCurveTo(60, 10, 30, 10); ctx.lineTo(-40, 7); ctx.fill();
  poly(ctx, [[-62, -4], [-80, -40], [-64, -40], [-38, -10]], KAKI);
  poly(ctx, [[12, 2], [-26, 36], [-10, 36], [30, 4]], '#b9c4c6'); poly(ctx, [[-52, 0], [-74, 12], [-64, 13], [-42, 3]], '#b9c4c6');
  for (let i = 0; i < 6; i++) box(ctx, -30 + i * 13, -7, 5, 5, 1, '#47606d');
  ctx.restore();
}

/** A town bus from the side with `seats` windows; `who` draws whoever sits at one of them. */
export function bus(ctx: Ctx, x: number, y: number, who: (seat: number, cx: number, cy: number) => void) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(10,14,20,0.3)'; ctx.beginPath(); ctx.ellipse(0, 4, 300, 13, 0, 0, TAU); ctx.fill();
  box(ctx, -290, -226, 580, 204, 26, '#2f8a78'); box(ctx, -290, -84, 580, 26, 0, '#f2ead6');
  for (let i = 0; i < 8; i++) {
    const wx = seatX(i) - 28;
    ctx.save(); ctx.beginPath(); ctx.roundRect(wx, -204, 56, 104, 7); ctx.clip(); ctx.fillStyle = '#cfe3e0'; ctx.fillRect(wx, -204, 56, 104);
    box(ctx, wx + 8, -132, 40, 60, 8, '#87a7a3'); who(i, wx + 28, -138); ctx.restore();
  }
  for (const w of [-180, 176]) { disc(ctx, w, -20, 34, '#1d2126'); disc(ctx, w, -20, 15, '#9aa6a8'); }
  box(ctx, 270, -70, 24, 16, 6, LAMP);
  ctx.restore();
}
export const seatX = (i: number) => -244 + i * 69;

/** What brings the parcels in 2049: four rotors, and the load on a hook. */
export function carrier(ctx: Ctx, x: number, y: number, t: number, colour: string, load?: () => void) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2 + x) * 4);
  box(ctx, -46, -6, 92, 8, 4, '#39424c'); box(ctx, -22, -14, 44, 24, 8, colour);
  for (const s of [-1, 1]) { box(ctx, s * 44 - 3, -18, 6, 16, 2, '#39424c'); ctx.fillStyle = 'rgba(240,244,240,0.55)'; ctx.beginPath(); ctx.ellipse(s * 44, -19, 26 * (0.7 + 0.3 * Math.abs(Math.sin(t * 40 + s))), 3.5, 0, 0, TAU); ctx.fill(); }
  disc(ctx, 0, 1, 4, COUNT);
  if (load) { ctx.strokeStyle = '#39424c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(0, 26); ctx.lineTo(12, 8); ctx.stroke(); load(); }
  ctx.restore();
}
/** What came for the people on the steps: rice, eggs, dog food, paper, pickles, and the medicine. Each stands on y 0. */
export const LOADS: readonly { h: number; draw: (ctx: Ctx) => void }[] = [
  { h: 44, draw: (c) => { box(c, -38, -44, 76, 44, 12, '#f1e8d2'); box(c, -38, -30, 76, 12, 0, '#4d8a64'); } },
  { h: 30, draw: (c) => { box(c, -36, -22, 72, 22, 4, '#cdb98f'); for (let i = 0; i < 4; i++) disc(c, -26 + i * 17, -22, 8, '#f0d3ae'); } },
  { h: 48, draw: (c) => { box(c, -27, -48, 54, 48, 6, '#c0503d'); disc(c, 0, -24, 11, '#f3e2bd'); } },
  { h: 52, draw: (c) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(c, -39 + i * 26, -52 + j * 26, 25, 25, 7, j ? '#e8ecec' : '#f8faf8'); } },
  { h: 38, draw: (c) => { box(c, -27, -38, 54, 38, 8, '#e9d9a4'); box(c, -30, -42, 60, 11, 4, '#b8402f'); } },
  { h: 20, draw: (c) => { box(c, -14, -20, 28, 20, 2, '#ffffff'); box(c, -3, -16, 6, 12, 0, '#c8372d'); box(c, -6, -13, 12, 6, 0, '#c8372d'); } },
];

/** The lorry that clears the snow at night: a yellow blade in front, a turning light on its roof. Driving to the right. */
export function plough(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const beam = 0.5 + 0.5 * Math.sin(t * 7);
  const g = ctx.createRadialGradient(20, -150, 4, 20, -150, 190); g.addColorStop(0, `rgba(255,170,60,${0.3 + 0.4 * beam})`); g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g; ctx.fillRect(-190, -340, 420, 400);
  poly(ctx, [[112, -34], [430, -64], [430, 20], [112, -8]], 'rgba(255,232,170,0.35)');
  box(ctx, -150, -84, 170, 66, 5, '#c9742c'); box(ctx, 10, -128, 92, 110, 9, '#e08a34'); box(ctx, 48, -116, 46, 42, 5, '#22303c');
  poly(ctx, [[108, -56], [150, -72], [136, 2], [104, 2]], '#f1c443'); disc(ctx, 20, -136, 9, beam > 0.5 ? '#fff0b8' : '#e58a2b');
  for (const w of [-104, -52, 66]) { disc(ctx, w, -14, 21, '#15191e'); disc(ctx, w, -14, 8, '#8b979b'); }
  for (let i = 0; i < 9; i++) disc(ctx, 140 + rand(i + Math.floor(t * 12)) * 56, -4 - rand(i * 3 + Math.floor(t * 12)) * 44, 5 + rand(i) * 9, 'rgba(240,246,250,0.75)');
  ctx.restore();
}

/** A welder's mask, seen a little from the front; it covers a head whose middle is (x, y). */
export function mask(ctx: Ctx, x: number, y: number, s: number, turn = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s);
  ctx.fillStyle = '#23282d'; ctx.beginPath(); ctx.moveTo(-44, -50); ctx.quadraticCurveTo(0, -74, 46, -50); ctx.lineTo(50, 34); ctx.quadraticCurveTo(30, 78, 4, 80); ctx.quadraticCurveTo(-34, 74, -46, 34); ctx.fill();
  poly(ctx, [[-44, -50], [-22, -59], [-24, 74], [-46, 34]], '#15191d');
  box(ctx, -12, -26, 54, 30, 3, '#0d1013'); box(ctx, -7, -21, 44, 20, 2, '#2f6a4a'); box(ctx, -4, -19, 14, 5, 2, '#7fc79a');
  ctx.restore();
}

/** His notebook, open, from above. */
export function notebook(ctx: Ctx, x: number, y: number, w: number, h: number, tilt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  box(ctx, -w / 2 - 12, -h / 2 - 6, w + 30, h + 26, 9, 'rgba(12,8,14,0.3)');
  box(ctx, -w / 2 - 10, -h / 2 - 10, w + 20, h + 20, 8, '#2d5a48'); box(ctx, -w / 2, -h / 2, w, h, 4, PAPER);
  poly(ctx, [[-14, -h / 2], [14, -h / 2], [14, h / 2], [-14, h / 2]], 'rgba(120,90,60,0.12)');
  ctx.strokeStyle = 'rgba(70,110,140,0.2)'; ctx.lineWidth = 2;
  for (let i = 1; i < h / 44; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 14, -h / 2 + i * 44); ctx.lineTo(w / 2 - 14, -h / 2 + i * 44); ctx.stroke(); }
  ctx.restore();
}

/** A chair for the stairs, seat at y. */
export function chair(ctx: Ctx, x: number, y: number, s: number, colour = '#c04a3a') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const lx of [-44, 38]) box(ctx, lx, 6, 7, 84, 1, '#8b979b');
  box(ctx, -52, -2, 104, 13, 5, colour); box(ctx, -56, -100, 11, 104, 4, '#8b979b'); box(ctx, -60, -104, 18, 58, 6, colour);
  ctx.restore();
}

/** Written figures, for charts and pages. */
export function figure(ctx: Ctx, text: string, x: number, y: number, size: number, colour: string, turn = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillStyle = colour; ctx.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(text, 0, 0); ctx.restore();
}

export interface Peak { x: number; h: number; w: number }
/** The line of this film: flat, with one peak for each thing that has been counted. */
export const tally = (v: View, y: number, peaks: readonly Peak[]): Pt[] => [
  [-wide(v), y], ...peaks.filter((p) => p.h > 0.5).flatMap((p) => [[p.x - p.w, y], [p.x, y - p.h], [p.x + p.w, y]] as Pt[]), [wide(v), y],
];
/** A peak comes up a little too far and settles. */
export const pop = (t: number, at: number) => { const k = ramp(t, at, at + 0.22); return k + Math.sin(Math.PI * ramp(t, at + 0.12, at + 0.5)) * 0.18; };
export const evenly = (n: number, i: number, half: number) => (n === 1 ? 0 : lerp(-half, half, i / (n - 1)));
