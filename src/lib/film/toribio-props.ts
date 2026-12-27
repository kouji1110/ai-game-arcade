import { MARGIN, lerp, rand, type Pt, type View } from './engine';
import type { Figure } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { INK, SNOW, chair, crest, rod, stars, wide } from './edna-props';

/** Colours and things of Toribio's film. Four inks: paper, green, blue, black (print.ts). Whatever is sea is blue, the cloth as well; nothing else that matters is. */
export const BLUE = '#2f62a6';
export const DEEP = '#234a80';
export const GREEN = '#7fae6a';
export const PALE = '#9fc08c';
export const DAY = '#f1ecdb';
export const DUSK = '#6f9a63';
export const NIGHT = '#375c94';
export const EARTH = '#6d9160';
export const STONE = '#8ba57c';
export { INK, SNOW, chair, rod, stars, wide };

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const SKIN = '#c98f62';
/** The nose is his mother's, and his daughter's daughter has it too. */
const HE = { wide: 0.97, long: 1.06, jaw: 0.5, nose: 'hook', eyes: 'round', brow: 1.5 } as const;
const MA = { wide: 1.03, long: 1, jaw: 0.6, nose: 'hook', eyes: 'round', brow: 1.2, stout: 1.12 } as const;
const PA = { wide: 1.1, long: 0.98, jaw: 0.85, nose: 'round', eyes: 'narrow', brow: 1.9, beard: 'moustache', stout: 1.16 } as const;
const ELSA = { wide: 1.06, long: 0.96, jaw: 0.4, nose: 'round', eyes: 'narrow', brow: 1.3, stout: 1.05 } as const;
/** Toribio wears a white shirt, buttoned to the top, from the market to the last night. */
export const LOOKS = {
  child: { skin: SKIN, robe: SNOW, trim: INK, head: 'short', hair: '#17100f', cut: 'trousers', legs: '#27304a', grown: 0.12, look: { ...HE, nose: 'small' } },
  boy: { skin: SKIN, robe: SNOW, trim: INK, head: 'short', hair: '#17100f', cut: 'trousers', legs: '#27304a', grown: 0.25, look: { ...HE, nose: 'small' } },
  teen: { skin: SKIN, robe: SNOW, trim: INK, head: 'short', hair: '#17100f', cut: 'trousers', legs: '#27304a', grown: 0.7, look: HE },
  man: { skin: SKIN, robe: SNOW, trim: INK, head: 'short', hair: '#17100f', cut: 'trousers', legs: '#27304a', look: HE },
  mid: { skin: SKIN, robe: SNOW, trim: INK, head: 'short', hair: '#3c3a40', cut: 'trousers', legs: '#27304a', look: { ...HE, lines: 0.5 } },
  old: { skin: SKIN, robe: SNOW, trim: INK, head: 'grey', hair: '#8f9a90', cut: 'trousers', legs: '#27304a', look: { ...HE, lines: 1 } },
  mother: { skin: SKIN, robe: '#4d7a48', trim: SNOW, head: 'bowler', cloth: '#1a1a20', hair: '#17100f', cut: 'dress', look: MA },
  motherLate: { skin: SKIN, robe: '#4d7a48', trim: SNOW, head: 'bowler', cloth: '#1a1a20', hair: '#55565a', cut: 'dress', look: { ...MA, lines: 0.6 } },
  grandma: { skin: '#bd8257', robe: '#35573a', trim: SNOW, head: 'bowler', cloth: '#1a1a20', hair: '#8f9a90', cut: 'dress', look: { ...MA, lines: 1, long: 0.94 } },
  father: { skin: SKIN, robe: '#7fae6a', trim: INK, head: 'flat', cloth: '#22232c', hair: '#17100f', cut: 'trousers', legs: '#22232c', look: PA },
  fatherOld: { skin: SKIN, robe: '#7fae6a', trim: INK, head: 'flat', cloth: '#22232c', hair: '#8f9a90', cut: 'trousers', legs: '#22232c', look: { ...PA, lines: 1 } },
  nelly: { skin: SKIN, robe: '#4d7a48', trim: SNOW, head: 'tail', hair: '#17100f', cut: 'trousers', legs: '#22232c', grown: 0.5, look: { ...PA, beard: undefined, stout: 1, long: 0.95 } },
  nellyOld: { skin: SKIN, robe: '#4d7a48', trim: SNOW, head: 'tail', hair: '#8f9a90', cut: 'trousers', legs: '#22232c', look: { ...PA, beard: undefined, stout: 1.1, lines: 1 } },
  elsa: { skin: SKIN, robe: '#a9c795', trim: '#22232c', head: 'braids', hair: '#17100f', cut: 'dress', look: ELSA },
  elsaMid: { skin: SKIN, robe: '#a9c795', trim: '#22232c', head: 'braids', hair: '#3c3a40', cut: 'dress', look: { ...ELSA, lines: 0.5 } },
  elsaOld: { skin: SKIN, robe: '#a9c795', trim: '#22232c', head: 'braids', hair: '#8f9a90', cut: 'dress', look: { ...ELSA, lines: 1 } },
  sergeant: { skin: '#bd8257', robe: '#22232c', trim: SNOW, head: 'cap', cloth: SNOW, hair: '#17100f', cut: 'trousers', legs: '#22232c', look: { wide: 1.02, long: 1.12, jaw: 0.95, nose: 'long', eyes: 'narrow', brow: 2.2, beard: 'moustache', stout: 1.05 } },
  sergeantOld: { skin: '#bd8257', robe: '#4a5548', trim: SNOW, head: 'cap', cloth: SNOW, hair: '#f1ecdb', cut: 'trousers', legs: '#22232c', look: { wide: 0.98, long: 1.14, jaw: 0.8, nose: 'long', eyes: 'droop', brow: 2.2, beard: 'moustache', lines: 1, stout: 0.95 } },
  boss: { skin: '#d8a884', robe: '#22232c', trim: SNOW, head: 'short', hair: '#17100f', cut: 'trousers', legs: '#4a5548', look: { wide: 1.12, long: 0.94, jaw: 0.6, nose: 'round', eyes: 'dot', brow: 1.6, beard: 'stubble', stout: 1.3 } },
  gilson: { skin: '#8a5636', robe: '#a9c795', trim: '#22232c', head: 'short', hair: '#17100f', cut: 'trousers', legs: '#4a5548', bare: true, look: { wide: 1, long: 1.05, jaw: 0.6, nose: 'long', eyes: 'round', brow: 1.4 } },
  nurse: { skin: '#c08a60', robe: SNOW, trim: '#4d7a48', head: 'bun', hair: '#17100f', cut: 'dress', look: { wide: 1, long: 1, jaw: 0.5, nose: 'small', eyes: 'narrow', brow: 1.4, stout: 1.05 } },
  doctor: { skin: '#d0a07a', robe: SNOW, trim: '#22232c', head: 'short', hair: '#17100f', cut: 'trousers', legs: '#4a5548', look: { wide: 0.98, long: 1.02, jaw: 0.5, nose: 'small', eyes: 'round', brow: 1.2, glasses: '#1c1d28' } },
  girl: { skin: SKIN, robe: '#a9c795', trim: '#22232c', head: 'braids', hair: '#17100f', cut: 'dress', grown: 0.25, look: { ...HE, nose: 'small' } },
  girlTall: { skin: SKIN, robe: '#a9c795', trim: '#22232c', head: 'braids', hair: '#17100f', cut: 'dress', grown: 0.6, look: HE },
} as const satisfies Record<string, Look>;

const NOSES = ['small', 'long', 'round', 'hook'] as const;
const HEADS = ['bowler', 'short', 'flat', 'braids', 'short', 'bun'] as const;
/** People of these shores. */
export const extra = (i: number): Look => ({
  skin: [SKIN, '#bd8257', '#b5794f'][i % 3]!, robe: ['#4d7a48', '#a9c795', '#22232c', '#7fae6a', '#e4dfcd'][i % 5]!, trim: i % 5 === 2 ? SNOW : INK, head: HEADS[i % 6]!, cloth: '#1a1a20', hair: i % 7 === 3 ? '#8f9a90' : '#17100f',
  cut: i % 6 === 0 || i % 6 === 3 || i % 6 === 5 ? 'dress' : 'trousers', legs: '#22232c', look: { wide: 0.94 + rand(i) * 0.18, long: 0.94 + rand(i + 9) * 0.16, jaw: rand(i + 3), nose: NOSES[i % 4]!, eyes: (['round', 'narrow', 'droop'] as const)[i % 3]!, brow: 1 + rand(i + 5), stout: 0.95 + rand(i + 7) * 0.25 },
});

/**
 * The line of this film is a thread. It runs from his hand to whoever told him to wait, and is tight as long as he waits; when they come it falls slack.
 * Where nobody waits it is thread for sewing. In the last two scenes by the lake it is the water.
 */
export const tight = (a: Pt, b: Pt, t: number): Pt[] => Array.from({ length: 24 }, (_, i) => { const k = i / 23; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * Math.sin(t * 21) * 1.6] as Pt; });
/** Hanging between two points, and lying on the ground where it would go through it. */
export const slack = (a: Pt, b: Pt, sag: number, floor = 236): Pt[] => Array.from({ length: 48 }, (_, i) => { const k = i / 47; const y = lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * sag; const x = lerp(a[0], b[0], k); return y > floor ? [x + Math.sin(k * 26) * 12, floor + Math.sin(k * 19) * 5] as Pt : [x, y] as Pt; });
/** From tight to slack by `k`. */
export const loosen = (a: Pt, b: Pt, k: number, sag: number, t: number, floor = 236): Pt[] => (k <= 0 ? tight(a, b, t) : slack(a, b, sag * k, floor));
/** Where a hand at `near` is in the scene. */
export const at = (x: number, y: number, h: number, face: 1 | -1, near: readonly [number, number]): Pt => [x + (face * near[0] * h) / 100, y + (near[1] * h) / 100];
/** The water, from edge to edge: `a` is how high the waves go. */
export const water = (v: View, y: number, t: number, a: number): Pt[] => Array.from({ length: 160 }, (_, i) => { const x = lerp(-wide(v), wide(v), i / 159); return [x, y + crest(x, t * 1.6, a)] as Pt; });

export const sky = (ctx: Ctx, v: View, colour: string) => box(ctx, -wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh * 2 + MARGIN * 2, 0, colour);
export const ground = (ctx: Ctx, v: View, y: number, colour: string = EARTH) => { box(ctx, -wide(v), y, wide(v) * 2, 1200, 0, colour); for (let i = 0; i < 26; i++) box(ctx, -wide(v) + rand(i) * wide(v) * 2, y + 18 + rand(i + 9) * 150, 30 + rand(i + 4) * 60, 5, 2, i % 3 ? '#4f7348' : PALE); };
/** The snow mountains across the lake, as on the cover: black below, white above. */
export function peaks(ctx: Ctx, v: View, y: number, s = 1, body: string = INK) {
  for (let i = -4; i < 5; i++) { const x = i * 250 * s + 60; const h = (120 + rand(i + 20) * 150) * s; const w = (170 + rand(i + 7) * 60) * s; if (Math.abs(x) - w > wide(v)) continue; poly(ctx, [[x - w, y], [x - w * 0.12, y - h], [x + w * 0.05, y - h * 0.94], [x + w, y]], body); poly(ctx, [[x - w * 0.52, y - h * 0.55], [x - w * 0.12, y - h + 7], [x + w * 0.04, y - h * 0.93], [x + w * 0.36, y - h * 0.62], [x + w * 0.16, y - h * 0.66], [x + w * 0.06, y - h * 0.5], [x - w * 0.12, y - h * 0.68], [x - w * 0.26, y - h * 0.46]], SNOW); }
  box(ctx, -wide(v), y - 4, wide(v) * 2, 8, 0, body);
}
/** Water with cuts of the knife in it; its edge is drawn by the caller, or by the line. */
export function lake(ctx: Ctx, v: View, y: number, t: number, a = 6, o: { colour?: string; edge?: boolean; drift?: number } = {}) {
  ctx.fillStyle = o.colour ?? BLUE; ctx.beginPath(); ctx.moveTo(-wide(v), 1400); for (const p of water(v, y, t, a)) ctx.lineTo(...p); ctx.lineTo(wide(v), 1400); ctx.fill();
  if (o.edge) { ctx.strokeStyle = SNOW; ctx.lineWidth = 6; ctx.beginPath(); water(v, y, t, a).forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); }
  const W = wide(v) * 2; for (let i = 0; i < 34; i++) { const x = (((rand(i) * W - (o.drift ?? 0) + Math.sin(t * 0.6 + i) * 14) % W) + W) % W - wide(v); const q = y + 36 + (i % 8) * 40 + rand(i + 9) * 18; const w = 30 + (i % 8) * 8 + rand(i + 2) * 26; poly(ctx, [[x - w, q], [x, q - 7], [x + w, q], [x, q - 1]], SNOW); }
}
/** A bus from the side, 260 long at 1. `x` is its middle, `y` the ground. */
export function bus(ctx: Ctx, x: number, y: number, s: number, way: 1 | -1 = 1, colour: string = SNOW, inside?: () => void) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); box(ctx, -136, -146, 272, 122, 16, INK); box(ctx, -130, -140, 260, 110, 12, colour); box(ctx, -130, -66, 260, 9, 0, INK); for (let i = 0; i < 5; i++) box(ctx, -118 + i * 47, -126, 38, 44, 4, INK); poly(ctx, [[116, -126], [132, -120], [132, -82], [116, -82]], INK); ctx.restore();
  if (inside) inside();
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); for (const q of [-82, 84]) { disc(ctx, q, -20, 22, INK); disc(ctx, q, -20, 9, SNOW); } ctx.restore();
}
/** The flat wooden boat that carries one bus. */
export function barge(ctx: Ctx, x: number, y: number, s: number, on?: () => void) { ctx.save(); poly(ctx, [[x - 215 * s, y - 34 * s], [x + 215 * s, y - 34 * s], [x + 176 * s, y + 26 * s], [x - 176 * s, y + 26 * s]], INK); ctx.restore(); on?.(); ctx.save(); poly(ctx, [[x - 219 * s, y - 36 * s], [x + 219 * s, y - 36 * s], [x + 206 * s, y - 14 * s], [x - 206 * s, y - 14 * s]], STONE); for (let i = -3; i < 4; i++) box(ctx, x + i * 54 * s, y - 36 * s, 5 * s, 22 * s, 0, INK); ctx.restore(); }

/** A door in a wall, standing ajar or shut, with what is behind it; hinge on the right. `open` 0–1. */
export function door(ctx: Ctx, x: number, floor: number, w: number, h: number, open: number, behind: () => void, colour: string = '#4d7a48') {
  box(ctx, x - 16, floor - h - 16, w + 32, h + 16, 0, INK); ctx.save(); ctx.beginPath(); ctx.rect(x, floor - h, w, h); ctx.clip(); behind(); ctx.restore();
  const q = lerp(w, 26, open); poly(ctx, [[x + w, floor - h], [x + w - q, floor - h - 14 * open], [x + w - q, floor + 14 * open], [x + w, floor]], colour); if (open < 0.9) { poly(ctx, [[x + w - q * 0.18, floor - h + 26], [x + w - q * 0.82, floor - h + 26 - 6 * open], [x + w - q * 0.82, floor - h * 0.54], [x + w - q * 0.18, floor - h * 0.55]], PALE); disc(ctx, x + w - q * 0.9, floor - h * 0.46, 8, SNOW); }
}
/** Shoes, polished: `shine` 0–1. */
export function shoe(ctx: Ctx, x: number, y: number, s: number, shine: number, t = 0) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-26, -30); ctx.quadraticCurveTo(-10, -34, -4, -26); ctx.quadraticCurveTo(10, -18, 24, -15); ctx.quadraticCurveTo(38, -11, 37, 0); ctx.fill(); box(ctx, -28, -3, 66, 5, 1, '#4a5548'); if (shine > 0) { poly(ctx, [[8, -15], [27, -10], [25, -6], [8, -10]], SNOW); star(ctx, 26, -20, 15 * shine * (0.75 + 0.25 * Math.sin(t * 6))); } ctx.restore(); }
export const star = (ctx: Ctx, x: number, y: number, r: number, colour: string = SNOW) => poly(ctx, [[x, y - r], [x + r * 0.2, y - r * 0.2], [x + r, y], [x + r * 0.2, y + r * 0.2], [x, y + r], [x - r * 0.2, y + r * 0.2], [x - r, y], [x - r * 0.2, y - r * 0.2]], colour);
/** The sun or the moon on its way over the sky, `k` 0–1. */
export const orb = (ctx: Ctx, k: number, night: boolean, r = 34) => { const x = lerp(-620, 620, k); const y = -150 - Math.sin(k * Math.PI) * 190; disc(ctx, x, y, r, night ? SNOW : INK); if (!night) disc(ctx, x, y, r - 7, SNOW); };

/** The mouthful of sea he bought: as wide as two arms, as far as one can see, marked out on the water. It stays where it is when the beach has moved. */
export function plot(ctx: Ctx, k: number) { if (k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.strokeStyle = SNOW; ctx.lineWidth = 8; ctx.setLineDash([26, 15]); for (const [x0, x1] of [[176, 316], [330, 362]] as const) { ctx.beginPath(); ctx.moveTo(x0, 204); ctx.lineTo(x1, 44); ctx.stroke(); } ctx.setLineDash([]); ctx.restore(); }

/** The board in the lake with marks on it. `base` is where it stands, in the water. */
export function gauge(ctx: Ctx, x: number, top: number, base: number) { box(ctx, x - 40, top - 6, 80, base - top + 6, 3, INK); box(ctx, x - 33, top, 66, base - top, 2, SNOW); for (let i = 0; top + 16 + i * 17 < base - 4; i++) box(ctx, x - 33, top + 12 + i * 17, i % 5 ? 24 : 46, 8, 0, INK); }

/** The market's wall and stalls; both times somebody is told to wait here. */
export function market(ctx: Ctx, v: View, wall: string, light: number) {
  box(ctx, -wide(v), -190, wide(v) * 2, 340, 0, wall); for (let i = -6; i < 7; i++) { const x = i * 262 - 60; box(ctx, x - 100, -70, 200, 220, 0, INK); if (light > 0) box(ctx, x - 92, -62, 184, 120, 0, light > 0.5 ? '#ffe9b0' : PALE); box(ctx, x - 100, 62, 200, 88, 0, '#4d7a48'); for (let q = 0; q < 6; q++) disc(ctx, x - 78 + q * 31, 56 - (q % 2) * 6, 17, [SNOW, GREEN, INK][(q + i + 12) % 3]!); for (let q = 0; q < 7; q++) poly(ctx, [[x - 112 + q * 32, -108], [x - 80 + q * 32, -108], [x - 80 + q * 32, -62], [x - 96 + q * 32, -46], [x - 112 + q * 32, -62]], q % 2 ? SNOW : BLUE); box(ctx, x - 114, -116, 228, 11, 2, INK); }
}
/** The school yard on the day of the play: boards for a stage, a wall behind, flags. */
export function yard(ctx: Ctx, v: View) { sky(ctx, v, DAY); peaks(ctx, v, -110, 0.8); box(ctx, -wide(v), -112, wide(v) * 2, 330, 0, PALE); for (let r = 0; r < 5; r++) for (let i = -9; i < 10; i++) box(ctx, i * 150 + (r % 2) * 75, -108 + r * 44, 140, 38, 2, r % 2 ? '#94b780' : PALE); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-wide(v), -300); ctx.quadraticCurveTo(0, -210, wide(v), -300); ctx.stroke(); for (let i = -10; i < 11; i++) { const x = i * 84; const y = -300 + 45 * (1 - (x / wide(v)) ** 2); poly(ctx, [[x, y], [x + 46, y + 2], [x + 22, y + 48]], i % 2 ? BLUE : GREEN); } box(ctx, -wide(v), 160, wide(v) * 2, 1200, 0, EARTH); box(ctx, -330, 150, wide(v) + 400, 22, 2, INK); box(ctx, -330, 154, wide(v) + 400, 14, 0, SNOW); box(ctx, -330, 170, wide(v) + 400, 44, 0, '#4d7a48'); }

/** The blue cloth, held at two ends and moved from below by whoever sits under it. Its upper edge is what `top` gives. */
export function sheet(ctx: Ctx, top: readonly Pt[], floor: number, seam?: number) { ctx.fillStyle = BLUE; ctx.beginPath(); top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineTo(top.at(-1)![0], floor); ctx.lineTo(top[0]![0], floor); ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = SNOW; ctx.lineWidth = 5; for (const k of [0.36, 0.68]) { ctx.beginPath(); top.forEach(([x, y], i) => { const q = lerp(y, floor, k) + Math.sin(x / 34 + k * 9) * 4; if (i) ctx.lineTo(x, q); else ctx.moveTo(x, q); }); ctx.setLineDash([46, 30]); ctx.stroke(); ctx.setLineDash([]); } if (seam !== undefined) { ctx.lineWidth = 4; ctx.strokeStyle = SNOW; ctx.setLineDash([9, 9]); ctx.beginPath(); ctx.moveTo(seam, -300); ctx.lineTo(seam, 300); ctx.stroke(); ctx.setLineDash([]); } ctx.restore(); }

/** A sewing machine on its table, needle at (x, y). `run` moves it. */
export function machine(ctx: Ctx, x: number, y: number, s: number, run: number) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); box(ctx, -18, -92, 150, 30, 12, INK); box(ctx, -20, -92, 40, 62, 8, INK); box(ctx, 96, -92, 38, 94, 6, INK); disc(ctx, 146, -70, 24, INK); disc(ctx, 146, -70, 13, PALE); ctx.save(); ctx.translate(146, -70); ctx.rotate(run * 6); box(ctx, -2, -20, 4, 40, 0, INK); ctx.restore(); box(ctx, 30, -84, 50, 5, 1, SNOW); box(ctx, 52, -112, 9, 20, 1, INK); box(ctx, 45, -122, 23, 26, 3, SNOW); box(ctx, -2, -32 + Math.sin(run * 9) * 7, 5, 28, 0, SNOW); box(ctx, -30, 0, 200, 9, 2, INK); ctx.restore(); }
/** The top of the thread's bobbin on that machine. */
export const bobbin = (x: number, y: number, s: number): Pt => [x + 56 * s, y - 118 * s];
