import { MARGIN, clamp01, lerp, rand, type Pt, type View } from './engine';
import type { Figure } from './figures';
import { TAU, box, disc, poly, type Ctx } from './kit';
import { swell } from './ravi-props';

/** Colours and things of Toma's film: lagoon, coral sand, the white of a pipe, the black of one kind of stone. */
export const FOAM = '#f4fbf3';
export const LAGOON = '#2f9c9a';
export const DEEP = '#125c74';
export const DARKSEA = '#0f3348';
export const SAND = '#f0dcb4';
export const CORALROCK = '#cdbb98';
export const NIGHT = '#10243c';
export const THATCH = '#a87b45';
export const POST = '#8a5f3d';
export const BLACK = '#2a2b33';
export const PIPE = '#f2f4ee';
export const PAPER = '#f8f1dd';
export const INK = '#26324a';
export const LAMP = '#ffd98c';
export const wide = (v: View) => v.hw + MARGIN;

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const HAIR = '#17131a';
const TOMA = { wide: 1.02, long: 1.03, jaw: 0.6, nose: 'round', eyes: 'droop', brow: 1.5, stout: 0.96 } as const;
const FATHER = { wide: 1.12, long: 0.98, jaw: 0.95, nose: 'round', eyes: 'narrow', brow: 1.9, stout: 1.2 } as const;
const MOTHER = { wide: 0.96, long: 1.04, jaw: 0.3, nose: 'long', eyes: 'round', brow: 1.2, stout: 1 } as const;
const NINA = { wide: 1.06, long: 0.94, jaw: 0.45, nose: 'small', eyes: 'narrow', brow: 1, mole: true, stout: 1.04 } as const;
const IOANA = { wide: 1, long: 1, jaw: 0.4, nose: 'round', eyes: 'narrow', brow: 1.4, mole: true, stout: 0.95 } as const;
const BLUE = '#2c78b0';
const OCHRE = '#dd9a2c';
const RED = '#b8344a';
const GREEN = '#4f8f63';
export const LOOKS = {
  father: { skin: '#8d5836', robe: OCHRE, trim: '#fbe9bd', head: 'short', hair: HAIR, cut: 'trousers', legs: '#4a4a52', bare: true, look: FATHER },
  oldFather: { skin: '#8a5739', robe: OCHRE, trim: '#fbe9bd', head: 'grey', hair: '#cfc9c0', cut: 'trousers', legs: '#4a4a52', bare: true, look: { ...FATHER, lines: 0.75, stout: 1.02 } },
  mother: { skin: '#9a6540', robe: RED, trim: '#ffdcb0', pattern: 'dots', head: 'bun', hair: HAIR, look: MOTHER },
  midMother: { skin: '#986443', robe: RED, trim: '#ffdcb0', pattern: 'dots', head: 'bun', hair: '#6f676a', look: { ...MOTHER, lines: 0.6 } },
  oldMother: { skin: '#956448', robe: RED, trim: '#ffdcb0', pattern: 'dots', head: 'bun', hair: '#e0dbd4', look: { ...MOTHER, lines: 0.95, stout: 0.92 } },
  grandfather: { skin: '#7d4a2e', robe: '#e9e2cf', trim: '#8fb0a6', head: 'grey', hair: '#e4ded2', cut: 'trousers', legs: '#5d7a80', bare: true, look: { wide: 0.92, long: 1.1, jaw: 0.6, nose: 'hook', eyes: 'dot', brow: 1.9, beard: 'full', lines: 1, stout: 0.86 } },
  uncle: { skin: '#875335', robe: '#3f8a83', trim: '#f0e3bd', head: 'short', hair: HAIR, cut: 'trousers', legs: '#4f5a55', bare: true, look: { ...FATHER, long: 1.08, wide: 1.02, beard: 'moustache', stout: 1.02 } },
  cousin: { skin: '#8c5837', robe: '#d96f4e', trim: '#ffe9c4', head: 'short', hair: HAIR, cut: 'trousers', legs: '#55606a', bare: true, look: { ...FATHER, long: 1.05, wide: 1, jaw: 0.6, brow: 1.3, beard: 'stubble', stout: 0.98 } },
  child: { skin: '#955f3b', robe: '#f0c14a', trim: '#fff2d2', head: 'puffs', hair: HAIR, cut: 'dress', grown: 0, bare: true, look: { wide: 1.08, long: 0.92, jaw: 0.4, nose: 'round', eyes: 'round', brow: 1.2 } },
  rope: { skin: '#955f3b', robe: '#f0c14a', trim: '#fff2d2', head: 'tail', hair: HAIR, cut: 'dress', bare: true, look: { wide: 1.04, long: 0.98, jaw: 0.4, nose: 'round', eyes: 'round', brow: 1.2 } },
  boy: { skin: '#94603d', robe: BLUE, trim: '#dff1f4', head: 'short', hair: HAIR, cut: 'trousers', legs: '#c9b48a', grown: 0.2, bare: true, look: { ...TOMA, eyes: 'round', stout: 0.96 } },
  teen: { skin: '#93603d', robe: BLUE, trim: '#dff1f4', head: 'short', hair: HAIR, cut: 'trousers', legs: '#4b5a6e', grown: 0.72, bare: true, look: { ...TOMA, stout: 0.9 } },
  young: { skin: '#935f3d', robe: BLUE, trim: '#dff1f4', head: 'short', hair: HAIR, cut: 'trousers', legs: '#3c4a5e', bare: true, look: { ...TOMA, beard: 'stubble' } },
  mid: { skin: '#905e3e', robe: BLUE, trim: '#dff1f4', head: 'short', hair: '#3a343a', cut: 'trousers', legs: '#3c4a5e', bare: true, look: { ...TOMA, beard: 'stubble', lines: 0.4, stout: 1.06 } },
  late: { skin: '#8d5d40', robe: BLUE, trim: '#dff1f4', head: 'grey', hair: '#b5aeaa', cut: 'trousers', legs: '#4a5668', bare: true, look: { ...TOMA, beard: 'stubble', lines: 0.65, stout: 1.02 } },
  old: { skin: '#8a5d44', robe: BLUE, trim: '#dff1f4', head: 'grey', hair: '#dad5cd', cut: 'trousers', legs: '#4a5668', bare: true, look: { ...TOMA, beard: 'stubble', lines: 0.9, stout: 0.84 } },
  sister: { skin: '#976240', robe: '#e27f93', trim: '#fff0e2', head: 'tail', hair: HAIR, cut: 'dress', grown: 0.5, bare: true, look: { ...MOTHER, long: 0.98, nose: 'small', stout: 0.92 } },
  sisterOld: { skin: '#93624a', robe: '#c96a80', trim: '#fff0e2', head: 'bun', hair: '#8d8586', cut: 'dress', look: { ...MOTHER, long: 0.98, nose: 'small', lines: 0.5, stout: 1.02 } },
  nina: { skin: '#dcab86', robe: GREEN, trim: '#fffaf0', head: 'bob', hair: '#7b3d25', cut: 'dress', bare: true, look: NINA },
  ninaMid: { skin: '#d8a985', robe: GREEN, trim: '#fffaf0', head: 'bob', hair: '#8d6552', cut: 'dress', bare: true, look: { ...NINA, lines: 0.5 } },
  ninaOld: { skin: '#d3a586', robe: GREEN, trim: '#fffaf0', head: 'bob', hair: '#e3dcd2', cut: 'dress', bare: true, look: { ...NINA, lines: 0.85 } },
  ioana: { skin: '#b07a55', robe: '#7a5aa6', trim: '#ffe6b4', head: 'tail', hair: '#2a1b1a', cut: 'dress', bare: true, look: IOANA },
} as const satisfies Record<string, Look>;

/** The height of the sea at `x`: `y` in the middle, waves of `size`. */
export const surface = (y: number, t: number, size: number) => (x: number) => y + swell(x, t, size);
/** Water from its surface down, thin enough to see what stands in it. */
export function water(ctx: Ctx, v: View, f: (x: number) => number, colour: string, a: number, thick = 0.82, from = -Infinity, to = Infinity) {
  const [l, r] = [Math.max(from, -wide(v)), Math.min(to, wide(v))];
  ctx.save(); ctx.globalAlpha = a * thick; ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(l, 1200);
  for (let x = l; x < r; x += 16) ctx.lineTo(x, f(x));
  ctx.lineTo(r, f(r)); ctx.lineTo(r, 1200); ctx.fill(); ctx.restore();
}
export function stars(ctx: Ctx, v: View, t: number, a: number, bottom: number, n = 110) {
  for (let i = 0; i < n; i++) { ctx.globalAlpha = a * (0.25 + 0.45 * Math.abs(Math.sin(t * 0.6 + i))); disc(ctx, lerp(-wide(v), wide(v), rand(i)), lerp(-v.hh - 40, bottom, rand(i + 60)), 1.2 + rand(i + 9) * 2, '#e4f0ee'); }
  ctx.globalAlpha = a;
}

/** The post at the cousin's door, and the cuts in it: how high the water has come. */
export interface Cut { y: number; text?: string; k?: number; bright?: number }
export function post(ctx: Ctx, x: number, top: number, bottom: number, w: number, cuts: readonly Cut[], s = 1) {
  box(ctx, x - w / 2, top, w, bottom - top, 5, POST); box(ctx, x + w * 0.18, top, w * 0.32, bottom - top, 5, 'rgba(40,20,20,0.25)');
  for (let i = 0; i < 6; i++) box(ctx, x - w * 0.34 + rand(i) * w * 0.4, lerp(top, bottom, rand(i + 3)), 2 * s, 46 * s, 1, 'rgba(40,20,20,0.2)');
  for (const c of cuts) {
    const k = c.k ?? 1; if (k <= 0) continue;
    box(ctx, x - w / 2 - 1, c.y - 4 * s, (w + 2) * k, 8 * s, 1, '#3a221c'); box(ctx, x - w / 2 - 1, c.y + 2 * s, (w + 2) * k, 2.4 * s, 0, c.bright ? LAMP : '#d9a878');
    if (c.text) number(ctx, c.text, x, c.y - 13 * s, 21 * s, '#fbe6c2');
  }
}
/** Figures as somebody cuts or writes them. */
export function number(ctx: Ctx, text: string, x: number, y: number, size: number, colour: string, turn = 0, align: CanvasTextAlign = 'center') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillStyle = colour; ctx.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`; ctx.textAlign = align; ctx.fillText(text, 0, 0); ctx.restore();
}
/** Courses of stone from the ground up; `black` courses end in the dark corner stones from Auckland. */
export function stones(ctx: Ctx, x: number, w: number, base: number, n: number, h: number, black = false) {
  for (let r = 0; r < n; r++) {
    let at = x - w / 2; const right = x + w / 2;
    for (let i = 0; at < right - 4; i++) {
      const want = h * (1.1 + rand(r * 31 + i) * 0.9); const long = right - at - want < h * 0.9 ? right - at : want; const corner = black && r === n - 1 && (i === 0 || at + long >= right - 4);
      const c = corner ? BLACK : ['#d8cba9', '#c4b492', '#e4d8b9'][Math.floor(rand(r * 17 + i * 5) * 3)]!;
      box(ctx, at + 1.5, base - (r + 1) * h + 1.5, long - 3, h - 3, h * 0.24, c); box(ctx, at + 5, base - r * h - h * 0.26, long - 10, h * 0.16, 2, 'rgba(60,40,30,0.18)'); at += long;
    }
  }
}
/** An open house of the islands: a floor on short legs, four posts and a roof of leaves. The floor's top is at y 0. */
export function hut(ctx: Ctx, x: number, y: number, w: number, tall: number, leg: number, dim = 0) {
  ctx.save(); ctx.translate(x, y);
  for (const px of [-0.44, -0.15, 0.15, 0.44]) box(ctx, px * w - 7, 0, 14, leg, 1, '#6a4630');
  box(ctx, -w / 2, 0, w, 15, 2, '#c08d55'); box(ctx, -w / 2, 11, w, 6, 2, '#7d5535');
  for (const px of [-0.45, 0.45]) box(ctx, px * w - 8, -tall, 16, tall, 1, '#7b5236');
  poly(ctx, [[-w * 0.62, -tall + 34], [-w * 0.3, -tall - w * 0.24], [w * 0.3, -tall - w * 0.24], [w * 0.62, -tall + 34]], THATCH);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 17; i++) { const k = (i + (r % 2) * 0.5) / 17; const q = r / 4; const half = lerp(0.62, 0.3, 1 - q); const px = lerp(-half, half, k) * w; const py = lerp(-tall + 30, -tall - w * 0.24, 1 - q); poly(ctx, [[px, py], [px + w * 0.045, py], [px + w * 0.03, py + w * 0.07]], r % 2 ? '#8f6636' : '#bb8d53'); }
  if (dim) { ctx.globalAlpha *= dim; poly(ctx, [[-w * 0.62, -tall + 34], [-w * 0.3, -tall - w * 0.24], [w * 0.3, -tall - w * 0.24], [w * 0.62, -tall + 34]], NIGHT); }
  ctx.restore();
}
/** The narrow island from the side; its top at `y`, `up` as high as it has been filled. */
export function isle(ctx: Ctx, y: number, half: number, up: number, side = SAND) {
  poly(ctx, [[-half - 60, y + 40], [-half, y + 6], [-half + 26, y - up], [half - 26, y - up], [half, y + 6], [half + 60, y + 40]], side);
  if (up > 20) poly(ctx, [[-half - 60, y + 40], [-half, y + 6], [-half + 8, y - 12], [half - 8, y - 12], [half, y + 6], [half + 60, y + 40]], CORALROCK);
  poly(ctx, [[-half - 90, y + 58], [-half - 50, y + 32], [half + 50, y + 32], [half + 90, y + 58]], CORALROCK);
}
/** An outrigger canoe whose waterline is at y 0. */
export function canoe(ctx: Ctx, x: number, y: number, turn: number, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s);
  ctx.fillStyle = '#6f4630'; ctx.beginPath(); ctx.moveTo(-270, -52); ctx.quadraticCurveTo(-190, 34, 0, 34); ctx.quadraticCurveTo(190, 34, 270, -52); ctx.quadraticCurveTo(150, -26, 0, -26); ctx.quadraticCurveTo(-150, -26, -270, -52); ctx.fill();
  ctx.strokeStyle = '#c08d55'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-262, -48); ctx.quadraticCurveTo(-150, -22, 0, -22); ctx.quadraticCurveTo(150, -22, 262, -48); ctx.stroke();
  ctx.restore();
}
/** The white pipe that measures the sea, cut open; its water stands at `level` and a float lies on it. */
export function pipe(ctx: Ctx, x: number, top: number, bottom: number, w: number, level: number, colour: string) {
  box(ctx, x - w / 2 - 12, top, w + 24, bottom - top, 8, '#cfd6d0'); box(ctx, x - w / 2 - 6, top, w + 12, bottom - top, 6, PIPE);
  box(ctx, x - w / 2 + 6, top + 26, w - 12, bottom - top - 26, 3, '#24485a'); box(ctx, x - w / 2 + 6, level, w - 12, bottom - level, 0, colour);
  ctx.strokeStyle = '#8fa6a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, top + 26); ctx.lineTo(x, level - w * 0.2); ctx.stroke();
  box(ctx, x - w * 0.24, level - w * 0.24, w * 0.48, w * 0.36, w * 0.1, '#e9713c'); box(ctx, x - w * 0.24, level - w * 0.08, w * 0.48, w * 0.07, 0, PIPE);
}
/** An octopus in a narrow place, its eyes on whoever looks in. The middle of its head is at (x, y). */
export function octopus(ctx: Ctx, x: number, y: number, s: number, t: number, look = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1; const n = i >> 1; const up = n === 0;
    ctx.strokeStyle = i % 3 ? '#b4513f' : '#9c4036'; ctx.lineWidth = 15 - n * 1.6; ctx.beginPath(); ctx.moveTo(side * (10 + n * 6), 26);
    if (up) ctx.bezierCurveTo(side * 58, 20, side * 62, -46, side * 26, -78 + Math.sin(t * 1.4) * 3);
    else ctx.bezierCurveTo(side * (70 - n * 12), 40 + n * 16, side * (18 + n * 14), 84 + n * 14, side * (62 - n * 15) + Math.sin(t * 1.7 + i) * 6, 128 + n * 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#c55f49'; ctx.beginPath(); ctx.ellipse(0, -6 + Math.sin(t * 1.6) * 1.5, 42, 50, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 9; i++) disc(ctx, (rand(i) - 0.5) * 56, -40 + rand(i + 4) * 40, 2 + rand(i + 7) * 3, '#9c4036');
  for (const side of [-1, 1]) { disc(ctx, side * 20, 10, 13, '#f3e2b4'); box(ctx, side * 20 - 9 + look * 4, 6, 18, 6, 3, '#1d1418'); }
  ctx.restore();
}
/** Glass bathroom scales, with the figure they show. */
export function scales(ctx: Ctx, x: number, y: number, text: string, chipped = false) {
  poly(ctx, [[x - 78, y - 8], [x + 78, y - 8], [x + 92, y + 14], [x - 92, y + 14]], '#dbe9e6'); box(ctx, x - 92, y + 13, 184, 8, 3, '#8fa6a8');
  if (chipped) poly(ctx, [[x + 74, y + 21], [x + 94, y + 8], [x + 96, y + 23]], '#7d8a8a');
  // What it shows stands over the head, large: under the feet the words of the film would cover it.
  if (text) { box(ctx, x - 64, y - 452, 128, 52, 8, '#22313b'); number(ctx, text, x, y - 411, 42, LAMP); }
}
export function suitcase(ctx: Ctx, x: number, y: number, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = '#33262a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, -56, 20, Math.PI, 0); ctx.stroke();
  box(ctx, -84, -54, 168, 112, 12, '#6e4a4a'); box(ctx, -56, -54, 14, 112, 0, '#3f2a30'); box(ctx, 42, -54, 14, 112, 0, '#3f2a30'); box(ctx, -84, 40, 168, 18, 8, 'rgba(20,8,20,0.2)'); ctx.restore();
}
/** A round loaf; `burnt` blackens its bottom, as the stone oven on the island does. */
export function loaf(ctx: Ctx, x: number, y: number, s: number, burnt = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#d99a52'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.bezierCurveTo(-40, -44, 40, -44, 34, 0); ctx.fill();
  ctx.strokeStyle = '#f6d49a'; ctx.lineWidth = 4; for (const i of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(i * 15 - 5, -14); ctx.lineTo(i * 15 + 6, -27); ctx.stroke(); }
  if (burnt) box(ctx, -35, -7, 70, 9, 4, '#33211e'); ctx.restore();
}
/** A dog that does not get up. */
export function dog(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const b = Math.sin(t * 1.6) * 1.2;
  ctx.fillStyle = '#c98f55'; ctx.beginPath(); ctx.ellipse(0, -15 - b, 42, 17 + b, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(44, -11, 17, 12, 0.15, 0, TAU); ctx.fill(); box(ctx, 50, -12, 22, 11, 5, '#c98f55'); disc(ctx, 71, -8, 3.4, '#2a1c1c');
  poly(ctx, [[34, -20], [30, -2], [42, -8]], '#8d5c36'); ctx.strokeStyle = '#2a1c1c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(47, -14); ctx.lineTo(53, -13); ctx.stroke();
  ctx.strokeStyle = '#c98f55'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-38, -8); ctx.quadraticCurveTo(-62, -4, -64 + Math.sin(t * 2.3) * 3, -16 - Math.abs(Math.sin(t * 2.3)) * 5); ctx.stroke(); box(ctx, 6, -7, 34, 8, 4, '#b67d47'); ctx.restore();
}
/** Clothes on a line between two points, moving in the wind. */
export function washing(ctx: Ctx, [x0, y0]: Pt, [x1, y1]: Pt, t: number, k: number, s = 1) {
  const at = (q: number): Pt => [lerp(x0, x1, q), lerp(y0, y1, q) + Math.sin(q * Math.PI) * 16 * s];
  ctx.strokeStyle = '#f4ecd8'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= 20 * k; i++) ctx.lineTo(...at(i / 20)); ctx.stroke();
  for (const [i, c] of ['#2c78b0', '#fff4de', '#dd9a2c', '#b8344a', '#fff4de'].entries()) {
    const q = 0.14 + i * 0.18; if (k < q + 0.1) continue; const [x, y] = at(q); const w = Math.sin(t * 1.8 + i) * 7 * s;
    poly(ctx, [[x - 22 * s, y], [x + 22 * s, y], [x + 22 * s + w, y + (i % 2 ? 62 : 50) * s], [x - 22 * s + w, y + (i % 2 ? 62 : 50) * s]], c);
  }
}
/** The oven of stones by the cousin's house; `fire` 0–1. */
export function oven(ctx: Ctx, x: number, y: number, s: number, t: number, fire: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#b9a581'; ctx.beginPath(); ctx.moveTo(-120, 0); ctx.bezierCurveTo(-128, -170, 128, -170, 120, 0); ctx.fill();
  for (let i = 0; i < 15; i++) { const g = Math.PI * (1.04 + (i % 8) * 0.13); const r = i < 8 ? 104 : 78; box(ctx, Math.cos(g) * r - 17, Math.sin(g) * r * 1.05 - 11, 34, 22, 7, i % 3 ? '#d4c4a0' : '#9d8b6c'); }
  ctx.fillStyle = '#2a1c22'; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.bezierCurveTo(-54, -78, 54, -78, 50, 0); ctx.fill();
  for (let i = 0; i < 5; i++) { const h = (26 + 16 * Math.abs(Math.sin(t * 5 + i * 2))) * fire; poly(ctx, [[-38 + i * 16, 0], [-24 + i * 16, 0], [-31 + i * 16 + Math.sin(t * 6 + i) * 4, -h]], i % 2 ? '#ffce6a' : '#f0793a'); }
  for (let i = 0; i < 6; i++) { const q = (t * 0.22 + i / 6) % 1; ctx.save(); ctx.globalAlpha *= 0.26 * Math.sin(q * Math.PI) * fire; disc(ctx, 20 + q * 90 + Math.sin(q * 6 + i) * 10, -130 - q * 220, 16 + q * 34, '#f4ead8'); ctx.restore(); }
  ctx.restore();
}
export const once = (t: number, from: number, len: number) => clamp01((t - from) / len);
