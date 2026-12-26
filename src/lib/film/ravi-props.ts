import { MARGIN, clamp01, lerp, rand, type Pt, type View } from './engine';
import type { Figure } from './figures';
import { TAU, box, disc, poly, type Ctx } from './kit';

/** Colours and things of Ravi's film: monsoon greens, painted iron, the orange he works in. */
export const PENCIL = '#2b2a2e';
export const CHALK = '#f4efe0';
export const ORANGE = '#e0692c';
export const IRON = '#3f5f5a';
export const IRONDARK = '#2a423f';
export const OIL = '#1e1f22';
export const BRASS = '#d9a441';
export const TEAK = '#7c4a2c';
export const DARKTEAK = '#4d2d1e';
export const LEAF = '#2f6b4d';
export const WATER = '#4c7f7a';
export const NIGHTSEA = '#10233a';
export const LAMP = '#ffd483';
const wide = (v: View) => v.hw + MARGIN;

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const FATHER = { wide: 1.06, long: 0.98, jaw: 0.8, nose: 'round', eyes: 'narrow', brow: 1.9, beard: 'moustache', stout: 1.14 } as const;
const MOTHER = { wide: 0.95, long: 1.05, jaw: 0.25, nose: 'hook', eyes: 'round', brow: 1.1, stout: 0.98 } as const;
const RAVI = { wide: 0.94, long: 1.08, jaw: 0.5, nose: 'long', eyes: 'droop', brow: 1.7, stout: 0.92 } as const;
const MINA = { wide: 1.02, long: 1, jaw: 0.2, nose: 'small', eyes: 'round', brow: 1.7, stout: 0.9 } as const;
export const LOOKS = {
  father: { skin: '#7d4a30', robe: '#e6dcc2', trim: '#a88b5e', head: 'short', hair: '#17100f', cut: 'trousers', legs: '#4b4f45', bare: true, look: FATHER },
  oldFather: { skin: '#7b4b34', robe: '#e6dcc2', trim: '#a88b5e', head: 'grey', hair: '#dcd6cc', cut: 'trousers', legs: '#4b4f45', bare: true, look: { ...FATHER, lines: 0.9 } },
  mother: { skin: '#91593b', robe: '#1f7a6c', trim: '#e8b04a', head: 'bun', hair: '#1a1112', look: MOTHER },
  oldMother: { skin: '#8d5a40', robe: '#6d3f6b', trim: '#e8c47a', head: 'bun', hair: '#cfc8c0', look: { ...MOTHER, lines: 0.85 } },
  grandfather: { skin: '#74452e', robe: '#f3ead2', trim: '#c9803a', head: 'flat', cloth: '#f3ead2', hair: '#e9e3d8', look: { wide: 0.88, long: 1.14, jaw: 0.7, nose: 'hook', eyes: 'dot', brow: 2, beard: 'full', lines: 1, stout: 0.9 } },
  small: { skin: '#875035', robe: '#e2b33c', trim: '#f4efe0', head: 'short', hair: '#17100f', cut: 'trousers', legs: '#3d5a66', grown: 0.05, bare: true, look: { ...RAVI, stout: 1 } },
  young: { skin: '#84502f', robe: '#5b87a0', trim: '#f4efe0', head: 'short', hair: '#17100f', cut: 'trousers', legs: '#3a3b45', bare: true, look: RAVI },
  work: { skin: '#84502f', robe: ORANGE, trim: '#f7d9a6', head: 'short', hair: '#17100f', cut: 'trousers', legs: '#c4571f', look: RAVI },
  mid: { skin: '#815034', robe: '#5b87a0', trim: '#f4efe0', head: 'short', hair: '#2d2424', cut: 'trousers', legs: '#3a3b45', bare: true, look: { ...RAVI, lines: 0.35, stout: 1 } },
  late: { skin: '#7f5138', robe: '#f0e7d2', trim: '#5b87a0', head: 'grey', hair: '#97908a', cut: 'trousers', legs: '#4a4d58', bare: true, look: { ...RAVI, lines: 0.75, stout: 1.02 } },
  nisha: { skin: '#9a6544', robe: '#f6f5ee', trim: '#58a79b', head: 'bob', hair: '#1c1214', cut: 'dress', look: { wide: 1.08, long: 0.95, jaw: 0.35, nose: 'small', eyes: 'narrow', brow: 1.2, glasses: '#7a2f3f' } },
  mina2: { skin: '#91593b', robe: '#c93f60', trim: '#ffd9a0', head: 'puffs', hair: '#1a1112', cut: 'dress', grown: 0, bare: true, look: { ...MINA, stout: 1.05 } },
  mina12: { skin: '#91593b', robe: '#c93f60', trim: '#ffd9a0', head: 'braids', hair: '#1a1112', cut: 'dress', grown: 0.5, bare: true, look: MINA },
  mina19: { skin: '#91593b', robe: '#c93f60', trim: '#ffd9a0', head: 'tail', hair: '#1a1112', cut: 'trousers', legs: '#34405c', look: MINA },
  chief: { skin: '#d8ab86', robe: '#f2eee2', trim: '#28405c', head: 'grey', hair: '#b8b0a6', cut: 'trousers', legs: '#28405c', look: { wide: 1.12, long: 0.95, jaw: 0.95, nose: 'round', eyes: 'dot', brow: 2, beard: 'full', lines: 0.7, stout: 1.22 } },
  danilo: { skin: '#b77f55', robe: '#2f6a94', trim: '#f4efe0', head: 'short', hair: '#3a3030', cut: 'trousers', legs: '#26496b', look: { wide: 1.1, long: 0.93, jaw: 0.75, nose: 'small', eyes: 'narrow', brow: 1.5, beard: 'stubble', lines: 0.4, stout: 1.1 } },
} as const satisfies Record<string, Look>;

/** Rain in long slanting strokes, falling by itself. */
export function rain(ctx: Ctx, t: number, a: number, x: number, y: number, w: number, h: number, n: number, colour = '#dcebe6') {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = colour; ctx.lineWidth = 2.4;
  for (let i = 0; i < n; i++) {
    const long = 30 + rand(i + 5) * 46;
    const py = y - 80 + ((rand(i) * (h + 160) + t * (620 + rand(i + 9) * 260)) % (h + 160));
    const px = x - 40 + rand(i + 31) * (w + 120) - (py - y) * 0.12;
    ctx.globalAlpha = a * (0.18 + rand(i + 3) * 0.32);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - long * 0.12, py + long); ctx.stroke();
  }
  ctx.restore();
}

/** A coconut palm that bends with the wind; `h` is how high its crown is. */
export function palm(ctx: Ctx, x: number, y: number, h: number, t: number, colour = LEAF, trunk = '#5d4a39') {
  const sway = Math.sin(t * 1.1 + x) * h * 0.03 + h * 0.16;
  ctx.strokeStyle = trunk; ctx.lineWidth = h * 0.045;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway * 0.2, y - h * 0.6, x + sway, y - h); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const g = -Math.PI * (0.02 + i * 0.12) + Math.sin(t * 1.4 + i) * 0.05;
    const [dx, dy] = [Math.cos(g) * h * 0.42, Math.sin(g) * h * 0.24];
    const [cx, cy] = [x + sway, y - h];
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + dx * 0.6, cy + dy - h * 0.1, cx + dx, cy + dy + h * 0.17);
    ctx.quadraticCurveTo(cx + dx * 0.5, cy + dy + h * 0.02, cx, cy + h * 0.03);
    ctx.fill();
  }
}

/** The ferry's engine: a block of painted iron, four heads, their rockers going one after another. */
export function engine(ctx: Ctx, x: number, y: number, s: number, t: number, on = 1) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 30) * 0.8 * on); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(12,8,10,0.4)'; ctx.beginPath(); ctx.ellipse(0, 4, 250, 14, 0, 0, TAU); ctx.fill();
  box(ctx, -225, -44, 450, 46, 5, IRONDARK);
  box(ctx, -205, -190, 410, 150, 10, IRON);
  box(ctx, -205, -190, 410, 14, 6, '#5d8079');
  for (let i = 0; i < 4; i++) {
    const cx = -150 + i * 100;
    box(ctx, cx - 34, -158, 68, 88, 8, IRONDARK); box(ctx, cx - 26, -150, 52, 72, 6, '#4b6d67');
    disc(ctx, cx, -114, 7, BRASS);
    box(ctx, cx - 36, -244, 72, 56, 7, '#4b6d67'); box(ctx, cx - 36, -244, 72, 9, 4, '#6f938c');
    const lift = Math.max(0, Math.sin(t * 9 + i * (Math.PI / 2))) * on;
    ctx.save(); ctx.translate(cx, -262); ctx.rotate(-0.22 + lift * 0.44); box(ctx, -32, -6, 64, 12, 6, BRASS); ctx.restore();
    box(ctx, cx - 24, -262 + lift * 11, 7, 22, 2, '#cfd4d2'); box(ctx, cx + 17, -262 + (1 - lift) * 11, 7, 22, 2, '#cfd4d2');
  }
  // The flywheel, with a mark on its rim so that it is seen to turn.
  disc(ctx, 262, -96, 82, OIL); disc(ctx, 262, -96, 70, '#55605f'); disc(ctx, 262, -96, 20, BRASS);
  ctx.strokeStyle = '#2b3231'; ctx.lineWidth = 11;
  for (let i = 0; i < 5; i++) { const g = t * 5 * on + (i * TAU) / 5; ctx.beginPath(); ctx.moveTo(262 + Math.cos(g) * 22, -96 + Math.sin(g) * 22); ctx.lineTo(262 + Math.cos(g) * 66, -96 + Math.sin(g) * 66); ctx.stroke(); }
  const pipe: Pt[] = [[-150, -250], [-150, -318], [-420, -318]];
  ctx.strokeStyle = '#8a5b3a'; ctx.lineWidth = 20; ctx.beginPath(); pipe.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.stroke();
  ctx.restore();
}

/** Plates and rivets behind everything below deck, with pipes under the ceiling. */
export function hull(ctx: Ctx, v: View, bottom: number, colour: string) {
  ctx.fillStyle = colour; ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + bottom);
  const n = Math.ceil(wide(v) / 170);
  for (let i = -n; i <= n; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(i * 170, -v.hh - MARGIN, 12, v.hh + MARGIN + bottom);
    ctx.fillStyle = 'rgba(255,240,210,0.07)'; ctx.fillRect(i * 170 + 12, -v.hh - MARGIN, 4, v.hh + MARGIN + bottom);
    for (let y = -460; y < bottom; y += 44) disc(ctx, i * 170 + 26, y, 3, 'rgba(0,0,0,0.28)');
  }
}

/** The outline of a cargo ship standing on y 0, bow to the right; the line draws it. */
export const SHIP: readonly Pt[] = [[-150, 0], [-168, -42], [-128, -42], [-128, -112], [-112, -112], [-112, -146], [-92, -146], [-92, -112], [-64, -112], [-64, -42], [-30, -42], [-30, -58], [96, -58], [96, -42], [128, -42], [178, -56], [142, 0]];

/** The electric ferry seen from the side, standing in the water at y. */
export function ferry(ctx: Ctx, x: number, y: number, s: number, lit = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [[-330, -70], [330, -70], [296, 8], [-296, 8]], '#f1f3ee');
  poly(ctx, [[-316, -38], [316, -38], [303, -14], [-303, -14]], '#2f8f86');
  box(ctx, -300, -262, 600, 20, 8, '#f1f3ee');
  box(ctx, -270, -274, 540, 12, 3, '#23415f');
  for (let i = 0; i < 9; i++) box(ctx, -262 + i * 58, -270, 50, 5, 1, '#5f86ab');
  for (const px of [-290, -150, 0, 150, 280]) box(ctx, px, -244, 10, 176, 0, '#cfd6d0');
  if (lit) { ctx.globalAlpha *= lit; box(ctx, -280, -242, 560, 172, 0, 'rgba(255,212,131,0.55)'); }
  ctx.restore();
}

/** A hand seen close, the finger ending at (x, y); the arm goes back along `turn`. */
export function finger(ctx: Ctx, x: number, y: number, turn: number, skin: string, sleeve: string, s = 1, pencil = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s);
  if (pencil) { ctx.save(); ctx.rotate(-0.42); box(ctx, 5, -6, 118, 12, 3, BRASS); poly(ctx, [[6, -6], [6, 6], [-7, 0]], '#e7cfa8'); disc(ctx, -5, 0, 2.6, PENCIL); ctx.restore(); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = skin;
  ctx.lineWidth = 62; ctx.beginPath(); ctx.moveTo(150, 14); ctx.lineTo(330, 34); ctx.stroke();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(122, 12, 56, 42, 0.1, 0, TAU); ctx.fill();
  ctx.lineWidth = 23; ctx.beginPath(); ctx.moveTo(100, -8); ctx.quadraticCurveTo(54, -20, pencil ? 30 : 11, pencil ? -8 : 1); ctx.stroke();
  // The other fingers are folded under.
  ctx.strokeStyle = 'rgba(30,10,10,0.2)'; ctx.lineWidth = 27; ctx.beginPath(); ctx.moveTo(100, 28); ctx.quadraticCurveTo(62, 18, 70, 38); ctx.stroke();
  ctx.strokeStyle = skin; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(104, 26); ctx.quadraticCurveTo(62, 14, 72, 36); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(116, 42); ctx.quadraticCurveTo(78, 38, 90, 54); ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,225,0.55)'; if (!pencil) { ctx.beginPath(); ctx.ellipse(15, -5, 9, 5, -0.1, 0, TAU); ctx.fill(); }
  poly(ctx, [[206, -34], [520, -30], [520, 110], [200, 62]], sleeve);
  ctx.restore();
}

/** A sheet of his notebook with a shadow. */
export function sheet(ctx: Ctx, x: number, y: number, w: number, h: number, tilt = 0, colour = '#f6efdc') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  box(ctx, -w / 2 + 8, -h / 2 + 10, w, h, 3, 'rgba(20,10,8,0.28)');
  box(ctx, -w / 2, -h / 2, w, h, 3, colour);
  ctx.restore();
}
/** What white ants leave of paper: ragged holes, `k` 0–1 how far they have come. */
export function holes(ctx: Ctx, x: number, y: number, w: number, h: number, k: number, colour: string, n: number, seed: number, spare?: (px: number, py: number) => boolean) {
  ctx.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    const [px, py] = [x - w / 2 + rand(i + seed) * w, y - h / 2 + rand(i + seed + 40) * h];
    const r = (10 + rand(i + seed + 80) * 34) * clamp01(k * 2.2 - rand(i + seed + 120) * 1.2);
    if (r <= 0 || spare?.(px, py)) continue;
    ctx.beginPath();
    for (let j = 0; j < 14; j++) { const g = (j / 14) * TAU; const q = r * (0.72 + rand(i * 14 + j + seed) * 0.5); ctx.lineTo(Math.min(x + w / 2, Math.max(x - w / 2, px + Math.cos(g) * q * 1.3)), Math.min(y + h / 2, Math.max(y - h / 2, py + Math.sin(g) * q))); }
    ctx.fill();
  }
}
/** A tooth, for counting visits to the dentist. */
export function tooth(ctx: Ctx, x: number, y: number, s: number, fill: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(-15, -14); ctx.bezierCurveTo(-13, -26, -4, -19, 0, -18); ctx.bezierCurveTo(4, -19, 13, -26, 15, -14);
  ctx.bezierCurveTo(18, -2, 11, 2, 9, 18); ctx.bezierCurveTo(6, 24, 3, 6, 0, 5); ctx.bezierCurveTo(-3, 6, -6, 24, -9, 18); ctx.bezierCurveTo(-11, 2, -18, -2, -15, -14);
  ctx.fill(); ctx.restore();
}
/** Hair as he cut it at first: steps and a tuft, on a head whose top is at (x, y). */
export function badCut(ctx: Ctx, x: number, y: number, r: number, colour: string, seed: number) {
  const pts: Pt[] = [[x - r, y + r * 0.7]];
  for (let i = 0; i <= 8; i++) { const px = x - r + (i / 8) * r * 1.9; const round = Math.sin((i / 8) * Math.PI) * r * 0.5; const up = rand(i + seed) * r * 0.75; pts.push([px - r * 0.1, y + r * 0.45 - round - up], [px + r * 0.12, y + r * 0.45 - round - up * 0.8]); }
  pts.push([x + r * 0.8, y + r * 0.62]);
  poly(ctx, pts, colour);
}
export const swell = (x: number, t: number, size: number) => Math.sin(x / 95 + t * 0.9) * size + Math.sin(x / 41 - t * 0.6) * size * 0.35;
/** Water with short light strokes on it, from `top` down. */
export function glints(ctx: Ctx, t: number, a: number, v: View, top: number, colour: string, n = 46) {
  ctx.strokeStyle = colour; ctx.lineWidth = 3.5;
  for (let i = 0; i < n; i++) {
    const y = top + 12 + rand(i + 20) * (v.hh + 40 - top);
    const x = lerp(-v.hw - 60, v.hw + 60, rand(i)) + Math.sin(t * 0.5 + i) * 14;
    const w = 12 + rand(i + 60) * 40;
    ctx.globalAlpha = a * (0.12 + 0.3 * Math.abs(Math.sin(t * 0.8 + i * 1.3)));
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  ctx.globalAlpha = a;
}
