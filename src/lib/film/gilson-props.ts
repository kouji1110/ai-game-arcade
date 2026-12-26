import { MARGIN, clear, lerp, ramp, rand, type Pt, type View } from './engine';
import type { Figure } from './figures';
import { foot } from './gait';
import { TAU, box, disc, poly, type Ctx } from './kit';

/** Colours and things of Gilson's film: a street of cloth, car auctions, a beach. Mango for him, mauve for the hat. */
export const MANGO = '#f2a531';
export const CORAL = '#e8573f';
export const CREAM = '#fdf0d8';
export const INK = '#2a1a2e';
export const TEAL = '#1f7f86';
export const MAUVE = '#a765c9';
export const NIGHT = '#1d1834';
export const HALL = '#3a2c4d';
export const WOOD = '#8f5733';
export const DARKWOOD = '#56311f';
export const SAND = '#efcd93';
export const SEA = '#2f8f9a';
const wide = (v: View) => v.hw + MARGIN;
const CLOTH = [CORAL, '#f6c453', TEAL, '#d98ab0', CREAM, '#4a66b0', '#7fb069', MAUVE] as const;

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const SKIN = '#a8683f';
const HE = { wide: 1.06, long: 1, jaw: 0.5, nose: 'round', eyes: 'round', brow: 1.5 } as const;
const SHE = { wide: 1.02, long: 1, jaw: 0.35, nose: 'round', eyes: 'round', brow: 1.4 } as const;
export const LOOKS = {
  father: { skin: '#9f6139', robe: '#f3ead6', trim: TEAL, pattern: 'bands', head: 'short', hair: '#1d1211', cut: 'trousers', legs: '#4b4256', bare: true, look: { wide: 1.14, long: 1, jaw: 0.8, nose: 'round', eyes: 'narrow', brow: 1.9, beard: 'moustache', stout: 1.2 } },
  mother: { skin: '#b67a50', robe: '#c9466a', trim: '#ffe3cf', pattern: 'dots', head: 'bun', hair: '#d9d3cc', look: { wide: 1.06, long: 0.98, jaw: 0.4, nose: 'round', eyes: 'droop', brow: 1, lines: 0.75, stout: 1.08 } },
  oldMother: { skin: '#b27a55', robe: '#c9466a', trim: '#ffe3cf', pattern: 'dots', head: 'bun', hair: '#f1ede6', look: { wide: 1.06, long: 0.96, jaw: 0.4, nose: 'round', eyes: 'droop', brow: 1, lines: 1, stout: 0.98 } },
  tiny: { skin: SKIN, robe: MANGO, trim: CREAM, head: 'short', hair: '#1d1211', cut: 'trousers', legs: '#3f5570', bare: true, grown: 0.06, look: { ...HE, brow: 1.2 } },
  boy: { skin: SKIN, robe: MANGO, trim: CREAM, head: 'short', hair: '#1d1211', cut: 'trousers', legs: '#3f5570', bare: true, grown: 0.28, look: { ...HE, brow: 1.3 } },
  teen: { skin: SKIN, robe: MANGO, trim: CREAM, head: 'short', hair: '#1d1211', cut: 'trousers', legs: '#3f5570', bare: true, grown: 0.8, look: { ...HE, stout: 0.9 } },
  young: { skin: SKIN, robe: MANGO, trim: INK, head: 'short', hair: '#1d1211', cut: 'trousers', legs: '#32304a', look: { ...HE, beard: 'moustache', stout: 0.98 } },
  mid: { skin: '#a56840', robe: MANGO, trim: INK, head: 'short', hair: '#2b2220', cut: 'trousers', legs: '#32304a', look: { ...HE, beard: 'moustache', lines: 0.35, stout: 1.1 } },
  late: { skin: '#a26a45', robe: MANGO, trim: INK, head: 'grey', hair: '#a8a09b', cut: 'trousers', legs: '#4a4658', look: { ...HE, beard: 'moustache', lines: 0.75, stout: 1.04 } },
  old: { skin: '#a06d4b', robe: MANGO, trim: CREAM, head: 'grey', hair: '#cfc9c3', cut: 'trousers', legs: '#4a4658', look: { ...HE, wide: 0.96, long: 1.07, beard: 'moustache', lines: 1, stout: 0.84 } },
  grandmother: { skin: '#94593a', robe: '#4f7a63', trim: '#e9dcc0', pattern: 'dots', head: 'hat', hair: '#d5cfca', cloth: MAUVE, look: { wide: 0.94, long: 1.08, jaw: 0.55, nose: 'long', eyes: 'narrow', brow: 1.1, lines: 0.95, stout: 0.94 } },
  cousin: { skin: '#8f5636', robe: '#5b7d8f', trim: '#e6e0d0', head: 'short', hair: '#1a1112', cut: 'trousers', legs: '#3a3a42', look: { wide: 0.96, long: 1.1, jaw: 0.6, nose: 'long', eyes: 'droop', brow: 1.5, beard: 'stubble', stout: 0.94 } },
  claudia: { skin: '#c48c60', robe: '#1f8a70', trim: '#f6e6b8', head: 'tail', hair: '#4a1f18', cut: 'dress', bare: true, look: { wide: 0.96, long: 1.06, jaw: 0.35, nose: 'long', eyes: 'narrow', brow: 1.6 } },
  bia5: { skin: '#b4774b', robe: '#e0568a', trim: '#fff0dc', head: 'puffs', hair: '#2a1512', cut: 'dress', bare: true, grown: 0.12, look: SHE },
  bia: { skin: '#b4774b', robe: '#e0568a', trim: '#fff0dc', head: 'tail', hair: '#2a1512', cut: 'dress', bare: true, look: { ...SHE, glasses: '#2a1a2e' } },
  sister: { skin: SKIN, robe: '#3f5fb0', trim: '#f0e4cc', head: 'bob', hair: '#3a2a2a', cut: 'trousers', legs: '#2b2740', look: { wide: 1.03, long: 1, jaw: 0.45, nose: 'round', eyes: 'round', brow: 1.3, glasses: '#2a1a2e', lines: 0.4 } },
  rival: { skin: '#7a4a2f', robe: '#23232e', trim: '#e9e2f2', head: 'short', hair: '#120d0e', cut: 'trousers', legs: '#23232e', look: { wide: 0.93, long: 1.1, jaw: 0.7, nose: 'small', eyes: 'narrow', brow: 1.7, stout: 0.94 } },
  toribio: { skin: '#a9663d', robe: '#3f9a4c', trim: '#f2e7c8', head: 'cap', cloth: '#3b2f3d', hair: '#17110f', cut: 'trousers', legs: '#4e463c', look: { wide: 1.1, long: 0.98, jaw: 0.6, nose: 'hook', eyes: 'narrow', brow: 1.2, stout: 0.92 } },
  nurse: { skin: '#caa07c', robe: '#eef4f1', trim: '#7fc0b5', head: 'bun', hair: '#2b1d1a', cut: 'dress', bare: true, look: { wide: 1, long: 1, jaw: 0.4, nose: 'small', eyes: 'narrow', brow: 1 } },
  client: { skin: '#c79268', robe: '#8aa0a8', trim: '#f0ead8', head: 'flat', cloth: '#f4efe2', hair: '#5a4a44', cut: 'trousers', legs: '#5a4a3e', look: { wide: 1.12, long: 0.96, jaw: 0.8, nose: 'round', eyes: 'droop', brow: 1.2, stout: 1.25, lines: 0.4 } },
  granddaughter: { skin: '#b98055', robe: '#fff3dd', trim: CORAL, head: 'puffs', hair: '#2a1512', cut: 'dress', bare: true, grown: 0, look: { wide: 1.14, long: 0.88, jaw: 0.3, nose: 'round', eyes: 'round', brow: 1.3 } },
} as const satisfies Record<string, Look>;

/** People who only pass through: each a different one, the same every time. */
export const extra = (i: number): Look => ({
  skin: ['#8a5434', '#c08a60', '#6e4229', '#d3a37c', '#a56a44'][i % 5]!, robe: ['#5d7fa8', '#cf6a4c', '#6f9a6a', '#8d6aa8', '#d9b04c', '#4b8d92', '#b8577a'][i % 7]!, trim: '#f3e6cc',
  head: (['short', 'bob', 'flat', 'bun', 'short', 'tail', 'grey'] as const)[i % 7]!, hair: i % 7 === 6 ? '#bdb5ae' : ['#1d1211', '#3a221a', '#241616'][i % 3]!, cloth: '#e9dfc8', cut: i % 7 === 1 || i % 7 === 3 || i % 7 === 5 ? 'dress' : 'trousers', legs: ['#3b3a4c', '#5b4a3c', '#2f3d46'][i % 3]!, bare: i % 2 === 0,
  look: { wide: 0.94 + (i % 4) * 0.06, long: 1.08 - (i % 3) * 0.06, jaw: 0.3 + (i % 5) * 0.14, nose: (['round', 'long', 'small', 'hook'] as const)[i % 4]!, eyes: (['narrow', 'round', 'droop'] as const)[i % 3]!, brow: 1 + (i % 3) * 0.4, stout: 0.92 + (i % 4) * 0.08, ...(i % 7 === 4 ? { beard: 'stubble' as const } : {}) },
});

/** The line of this film is a price: it goes along flat, and up one step each time somebody calls a higher one. */
export const price = (v: View, y: number, steps: readonly (readonly [x: number, up: number])[]): Pt[] => {
  const out: Pt[] = [[-wide(v), y]]; let h = y;
  for (const [x, up] of steps) { out.push([x, h]); h -= up; out.push([x, h]); }
  return [...out, [wide(v), h]];
};
/** A step is taken quickly, a little too high, and settles. */
export const jump = (t: number, at: number) => { const k = ramp(t, at, at + 0.18); return k + Math.sin(Math.PI * ramp(t, at + 0.1, at + 0.42)) * 0.16; };

/** Rolls of cloth on end, side by side from x to x2, standing on y. */
export function rolls(ctx: Ctx, x: number, x2: number, y: number, h: number, seed: number) {
  for (let i = 0, at = x; at < x2 - 20; i++) {
    const w = 38 + rand(seed + i) * 18; const tall = h * (0.72 + rand(seed + i + 40) * 0.34); const c = CLOTH[Math.floor(rand(seed + i + 80) * CLOTH.length)]!;
    box(ctx, at, y - tall, w - 3, tall, 5, c); box(ctx, at + (w - 3) * 0.66, y - tall, (w - 3) * 0.34, tall, 5, 'rgba(40,16,40,0.2)');
    ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(at + (w - 3) / 2, y - tall, (w - 3) / 2, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(80,40,50,0.55)'; ctx.beginPath(); ctx.ellipse(at + (w - 3) / 2, y - tall, 6, 3, 0, 0, TAU); ctx.fill();
    if (i % 3 === 1) for (let j = 1; j < 7; j++) box(ctx, at, y - tall + j * 34, w - 3, 6, 0, 'rgba(255,250,235,0.5)');
    at += w;
  }
}
/** The street of cloth: awnings, a dark door in the middle, rolls on both sides. */
export function street(ctx: Ctx, v: View, y: number) {
  ctx.fillStyle = '#2d5f74'; ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + y);
  for (let i = -7; i <= 7; i++) { const x = i * 190; box(ctx, x - 62, -v.hh - 60, 124, v.hh - 330, 2, i % 2 ? '#3c7185' : '#26536a'); }
  rolls(ctx, -wide(v), -96, y, 330, 3); rolls(ctx, 104, wide(v), y, 330, 61);
  box(ctx, -96, -250, 200, y + 250, 0, '#1c2a3d'); box(ctx, -76, -40, 160, 14, 2, '#6d4a37'); for (let i = 0; i < 5; i++) box(ctx, -72 + i * 31, -72, 27, 32, 3, CLOTH[(i * 3) % 8]!);
  const n = Math.ceil(wide(v) / 60);
  for (let i = -n; i <= n; i++) { ctx.fillStyle = i % 2 ? CREAM : CORAL; ctx.beginPath(); ctx.moveTo(i * 60 - 30, -352); ctx.lineTo(i * 60 + 30, -352); ctx.lineTo(i * 60 + 30, -276); ctx.arc(i * 60, -276, 30, 0, Math.PI); ctx.fill(); }
  box(ctx, -wide(v), -362, wide(v) * 2, 14, 0, '#7c2f2a');
}
/** A roll carried on a shoulder. */
export function roll(ctx: Ctx, x: number, y: number, turn: number, colour: string, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); box(ctx, -110, -19, 220, 38, 9, colour); box(ctx, -110, 5, 220, 14, 7, 'rgba(40,16,40,0.2)'); ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(110, 0, 8, 19, 0, 0, TAU); ctx.fill(); disc(ctx, 110, 0, 4, '#7d5560'); ctx.restore();
}

/** Somebody's legs from the knee down, as seen from under the stall. `walk` as in gait.ts. */
export function passer(ctx: Ctx, x: number, y: number, face: 1 | -1, walk: number, going: number, cloth: string | undefined, skin: string, shoe: string, heel = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face * 8.4, 8.4); ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const f = foot(walk + (side < 0 ? Math.PI : 0), 13.5 * going, 5 * going); const fx = f.x + side * lerp(4, 1.2, going); const dark = side < 0;
    ctx.strokeStyle = cloth ?? skin; ctx.lineWidth = cloth ? 10 : 5; ctx.beginPath(); ctx.moveTo(side * 2 + f.x * 0.2, -56); ctx.lineTo(fx * 0.72 + 2.5 * going, -28); ctx.lineTo(fx - 1, -6 - f.up - heel); ctx.stroke();
    if (dark) { ctx.strokeStyle = 'rgba(30,12,30,0.24)'; ctx.stroke(); }
    ctx.save(); ctx.translate(fx, -f.up); ctx.rotate(f.pitch);
    ctx.fillStyle = shoe; ctx.beginPath(); ctx.moveTo(-5.4, -6 - heel); ctx.quadraticCurveTo(1, -6 - heel, 4, -4.4); ctx.quadraticCurveTo(11.6, -3.6, 11.6, 0); ctx.lineTo(heel ? 1 : -5.4, 0); if (heel) { ctx.lineTo(-2.4, -heel); ctx.lineTo(-3.4, 0); ctx.lineTo(-5, 0); } ctx.fill();
    if (dark) { ctx.fillStyle = 'rgba(30,12,30,0.24)'; ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}

/** The outline of his truck as an eight-year-old draws it, the cab to the right; the line of the film draws it too. */
export const TRUCK: readonly Pt[] = [[-118, 0], [-118, -112], [46, -112], [46, -84], [84, -84], [112, -46], [118, 0]];
export function wheels(ctx: Ctx, x: number, y: number, s: number, colour: string, hub: string) { for (const wx of [-78, -48, 78]) { disc(ctx, x + wx * s, y, 17 * s, colour); disc(ctx, x + wx * s, y, 7 * s, hub); } }
export function truck(ctx: Ctx, x: number, y: number, s: number, colour: string, dim = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20,10,24,0.28)'; ctx.beginPath(); ctx.ellipse(0, 18, 140, 9, 0, 0, TAU); ctx.fill();
  poly(ctx, TRUCK, colour); poly(ctx, [[46, -84], [84, -84], [112, -46], [118, 0], [46, 0]], CORAL); poly(ctx, [[56, -76], [80, -76], [100, -46], [56, -46]], '#bfe0df');
  for (let i = 0; i < 6; i++) box(ctx, -104 + i * 25, -102, 3, 88, 0, 'rgba(60,50,80,0.16)'); box(ctx, 20, -128, 34, 20, 3, '#8fa3a8'); box(ctx, -118, -10, 236, 12, 0, '#4a4254'); disc(ctx, 112, -20, 6, '#ffe9a8');
  if (dim) poly(ctx, TRUCK, clear(NIGHT, dim)); wheels(ctx, 0, 0, 1, '#1b161f', '#b7b2b8'); ctx.restore();
}
/** A white saloon car of the eighties, facing right (or left with `way` -1), standing on y. */
export function saloon(ctx: Ctx, x: number, y: number, s: number, colour: string, way: 1 | -1 = 1, inside?: () => void) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s);
  ctx.fillStyle = 'rgba(20,10,24,0.28)'; ctx.beginPath(); ctx.ellipse(0, 4, 250, 13, 0, 0, TAU); ctx.fill();
  poly(ctx, [[-130, -88], [-92, -158], [66, -158], [122, -88]], '#a9c4c8'); inside?.();
  ctx.strokeStyle = colour; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-134, -88); ctx.lineTo(-94, -160); ctx.lineTo(68, -160); ctx.lineTo(126, -88); ctx.moveTo(-10, -160); ctx.lineTo(-10, -88); ctx.stroke();
  poly(ctx, [[-232, -88], [150, -92], [228, -76], [238, -26], [-236, -26]], colour); box(ctx, -238, -38, 476, 14, 4, '#7d7781'); box(ctx, 214, -72, 18, 20, 3, '#ffe9a8'); box(ctx, -234, -76, 12, 24, 2, CORAL); box(ctx, -8, -86, 3, 56, 0, 'rgba(60,40,70,0.3)'); box(ctx, 14, -74, 26, 6, 3, '#7d7781');
  for (const wx of [-146, 146]) { disc(ctx, wx, -24, 38, '#1b161f'); disc(ctx, wx, -24, 17, '#c9c4c8'); } ctx.restore();
}
/** The white van nobody bought; its left lamp is missing. Seen from the side, nose to the left. */
export function van(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20,10,24,0.22)'; ctx.beginPath(); ctx.ellipse(0, 4, 215, 11, 0, 0, TAU); ctx.fill();
  box(ctx, -200, -206, 400, 184, 34, '#f6f1e6'); box(ctx, -200, -96, 400, 74, 16, '#d9d2c6'); for (let i = 0; i < 4; i++) box(ctx, -178 + i * 92, -182, 80, 62, 9, '#567f8a'); disc(ctx, -190, -76, 13, '#3a3340'); disc(ctx, -190, -76, 7, '#1b161f');
  for (const wx of [-122, 124]) { disc(ctx, wx, -20, 33, '#1b161f'); disc(ctx, wx, -20, 14, '#c9c4c8'); } ctx.restore();
}

/** A crown of gold paper, its lower edge at (x, y). */
export function crown(ctx: Ctx, x: number, y: number, w: number, turn = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); const h = w * 0.56;
  poly(ctx, [[-w / 2, 0], [-w * 0.56, -h], [-w * 0.27, -h * 0.5], [0, -h * 1.12], [w * 0.27, -h * 0.5], [w * 0.56, -h], [w / 2, 0]], '#f6c945'); poly(ctx, [[-w / 2, 0], [-w * 0.52, -h * 0.3], [w * 0.52, -h * 0.3], [w / 2, 0]], '#d99a28'); disc(ctx, 0, -h * 0.16, w * 0.06, CORAL); ctx.restore();
}
/** Where a crown sits on somebody standing; `low` pulls it down over the ears. */
export const topOf = (x: number, y: number, h: number, face: 1 | -1, low = 0): Pt => [x + face * h * 0.006, y - h * (0.945 - low * 0.05)];

/** The hall of the auctions: a dark wall, lamps in a row. */
export function hall(ctx: Ctx, v: View, y: number, wall = HALL, lamps = 1) {
  ctx.fillStyle = wall; ctx.fillRect(-wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + y);
  for (let i = -8; i <= 8; i++) box(ctx, i * 170 - 4, -v.hh - MARGIN, 8, v.hh + MARGIN + y, 0, 'rgba(0,0,0,0.13)');
  box(ctx, -wide(v), y - 74, wide(v) * 2, 74, 0, 'rgba(0,0,0,0.16)');
  for (let i = -4; i <= 4; i++) { const x = i * 230; box(ctx, x - 2, -v.hh - MARGIN, 4, v.hh + MARGIN - 356, 0, '#1a1222'); poly(ctx, [[x - 18, -358], [x + 18, -358], [x + 44, -326], [x - 44, -326]], '#20162a'); if (lamps > 0) { ctx.fillStyle = clear('#ffdf9a', 0.13 * lamps); ctx.beginPath(); ctx.moveTo(x - 40, -324); ctx.lineTo(x + 40, -324); ctx.lineTo(x + 190, y); ctx.lineTo(x - 190, y); ctx.fill(); disc(ctx, x, -324, 12, '#fff2c8'); } }
}
/** The stand: a platform of wood with a desk whose top is at y - 120; whoever stands on it stands at y - 40, behind the desk. */
export function stand(ctx: Ctx, x: number, y: number, face: 1 | -1) {
  box(ctx, x - 130, y - 44, 260, 60, 4, DARKWOOD); box(ctx, x - 130, y - 44, 260, 9, 2, WOOD);
  ctx.save(); ctx.translate(x + face * 62, y); poly(ctx, [[-54, -186], [54, -186], [44, -40], [-44, -40]], WOOD); box(ctx, -64, -198, 128, 15, 4, '#b57544'); poly(ctx, [[-30, -164], [30, -164], [25, -66], [-25, -66]], 'rgba(40,16,20,0.22)'); ctx.restore();
}
/** A wooden hammer, its head at (x, y). */
export function hammer(ctx: Ctx, x: number, y: number, turn: number, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); box(ctx, -5, 0, 10, 74, 4, '#d69a5c'); box(ctx, -32, -19, 64, 32, 7, '#a9652f'); box(ctx, -32, -19, 11, 32, 5, '#7d4721'); box(ctx, 21, -19, 11, 32, 5, '#7d4721'); ctx.restore();
}
/** Folding chairs in a row are only seen by their backs. */
export function seat(ctx: Ctx, x: number, y: number, colour = '#7a6a8c') { box(ctx, x - 40, y - 92, 9, 150, 3, '#241a30'); box(ctx, x - 47, y - 104, 22, 64, 7, colour); box(ctx, x - 40, y - 4, 82, 11, 4, colour); box(ctx, x + 28, y + 4, 8, 54, 2, '#241a30'); }

/** The refrigerator, its door from the front, with `n` bills on it under the magnets. */
export function fridge(ctx: Ctx, x: number, y: number, w: number, h: number, bills: number) {
  box(ctx, x - w / 2 - 10, y - h / 2 + 12, w + 26, h, 34, 'rgba(20,10,24,0.3)'); box(ctx, x - w / 2, y - h / 2, w, h, 32, '#e9efe9'); box(ctx, x - w / 2, y - h * 0.18, w, 9, 0, '#a9b8b6'); box(ctx, x - w / 2 + 28, y - h * 0.13, 18, h * 0.22, 9, '#98a8a8'); box(ctx, x - w / 2 + 28, y - h * 0.33, 18, h * 0.1, 9, '#98a8a8');
  const at: readonly Pt[] = [[0.02, -0.36], [0.3, -0.31], [-0.12, -0.04], [0.2, 0.02], [0.36, -0.08], [-0.02, 0.16], [0.28, 0.21]]; const c = [CORAL, TEAL, '#f6c453', MAUVE, '#4a66b0', '#7fb069', CORAL];
  at.forEach(([px, py], i) => { const [mx, my] = [x + px * w, y + py * h]; if (i < bills) { ctx.save(); ctx.translate(mx, my); ctx.rotate((rand(i + 4) - 0.5) * 0.16); box(ctx, -44, -8, 88, 118, 2, '#fffaf0'); for (let j = 0; j < 5; j++) box(ctx, -32, 14 + j * 16, 40 + rand(i * 5 + j) * 26, 4, 0, '#b9a9ae'); ctx.restore(); } disc(ctx, mx, my, 13, c[i]!); disc(ctx, mx - 3, my - 4, 4, 'rgba(255,255,255,0.5)'); });
}
/** A telephone of glass, lying or held; `on` lights it, with bars that move while a voice comes out. */
export function glassPhone(ctx: Ctx, x: number, y: number, s: number, turn: number, on: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); box(ctx, -29, -56, 58, 112, 10, '#17131f'); box(ctx, -24, -50, 48, 100, 6, on > 0 ? '#ffe0a0' : '#38324a');
  if (on > 0) for (let i = 0; i < 5; i++) { const h = 8 + on * 26 * Math.abs(Math.sin(t * (7 + i) + i * 2)); box(ctx, -18 + i * 8, -h / 2, 5, h, 2, CORAL); } ctx.restore();
}
/** Letters by hand. */
export function hand(ctx: Ctx, text: string, x: number, y: number, size: number, colour: string, turn = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillStyle = colour; ctx.font = `italic 700 ${size}px "Segoe Print", "Bradley Hand", "Comic Sans MS", Georgia, serif`; ctx.textAlign = 'center'; ctx.fillText(text, 0, 0); ctx.restore();
}
