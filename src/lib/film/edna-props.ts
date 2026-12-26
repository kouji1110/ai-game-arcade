import { MARGIN, clamp01, lerp, rand, type Pt, type View } from './engine';
import { person, type Figure } from './figures';
import { extra as anybody } from './gilson-props';
import { TAU, box, disc, poly, type Ctx } from './kit';

/** Colours and things of Edna's film. The tones are chosen for its four inks: paper, violet, indigo, black (print.ts), so nothing depends on a hue. */
export const SNOW = '#f6f1e4';
export const SKY = '#929bcb';
export const SEA = '#34437c';
export const NIGHT = '#232c56';
export const INK = '#16171f';
export const WALL = '#8f9cb4';
export const FLOOR = '#54465a';
export const ROCK = '#3d3a55';
export const MID = '#9a92c0';
export const YELLOW = '#f3d463';
export const WOOD = '#b08e68';
export const wide = (v: View) => v.hw + MARGIN;

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const SKIN = '#f2d2b4';
const SHE = { wide: 1.05, long: 0.98, jaw: 0.45, nose: 'round', eyes: 'round', brow: 1.2 } as const;
const REN = { wide: 1.08, long: 1.04, jaw: 0.9, nose: 'long', eyes: 'narrow', brow: 1.9, stout: 1.1, beard: 'moustache' } as const;
const DAD = { wide: 1.02, long: 1.05, jaw: 0.75, nose: 'hook', eyes: 'narrow', brow: 2, beard: 'full' } as const;
const NAN = { wide: 0.98, long: 1.06, jaw: 0.55, nose: 'hook', eyes: 'narrow', brow: 1.4, lines: 1, stout: 0.95 } as const;
const DOT = { wide: 0.95, long: 1.05, jaw: 0.3, nose: 'small', eyes: 'droop', brow: 1, glasses: '#1c1d28' } as const;
const HAIR = '#8a4b2a';
/** Edna is the only one in yellow, from her first dress to the last blanket. */
export const LOOKS = {
  child: { skin: SKIN, robe: YELLOW, trim: '#2f3a70', head: 'braids', hair: HAIR, cut: 'dress', legs: '#2f3a70', grown: 0.25, look: SHE },
  teen: { skin: SKIN, robe: YELLOW, trim: '#2f3a70', head: 'braids', hair: HAIR, cut: 'trousers', legs: '#2f3a70', grown: 0.7, look: SHE },
  edna: { skin: SKIN, robe: YELLOW, trim: '#2f3a70', head: 'bob', hair: HAIR, cut: 'trousers', legs: '#2f3a70', look: SHE },
  bride: { skin: SKIN, robe: SNOW, trim: YELLOW, head: 'bun', hair: HAIR, cut: 'robe', look: SHE },
  mid: { skin: SKIN, robe: YELLOW, trim: '#2f3a70', head: 'bob', hair: '#84614e', cut: 'trousers', legs: '#2f3a70', look: { ...SHE, lines: 0.5, stout: 1.08 } },
  late: { skin: '#f0d0b6', robe: YELLOW, trim: '#2f3a70', head: 'bob', hair: '#a39cc0', cut: 'trousers', legs: '#2f3a70', look: { ...SHE, lines: 0.85, stout: 1.05 } },
  old: { skin: '#f0d0b6', robe: YELLOW, trim: '#2f3a70', head: 'bob', hair: '#b3adca', cut: 'robe', look: { ...SHE, lines: 1 } },
  nan: { skin: '#eecbb0', robe: '#22232e', trim: '#8d8aa8', head: 'wrap', cloth: '#22232e', hair: '#ddd8d0', cut: 'robe', look: NAN },
  father: { skin: '#eec9a6', robe: '#38457e', trim: SNOW, head: 'flat', cloth: '#22232e', hair: '#4e3628', cut: 'trousers', legs: '#22232e', look: DAD },
  fatherOld: { skin: '#eec9a6', robe: '#38457e', trim: SNOW, head: 'flat', cloth: '#22232e', hair: '#ddd8d0', cut: 'trousers', legs: '#22232e', look: { ...DAD, lines: 1 } },
  mother: { skin: SKIN, robe: '#8c84b6', trim: SNOW, head: 'bun', hair: '#5a3a2a', cut: 'dress', look: { wide: 1, long: 1.02, jaw: 0.4, nose: 'small', eyes: 'round', brow: 1.2, stout: 1.1 } },
  wince: { skin: '#f0cba8', robe: '#5a4a68', trim: SNOW, head: 'short', hair: '#6a3f28', cut: 'trousers', legs: '#22232e', grown: 0.8, look: { ...SHE, long: 1.1, nose: 'long' } },
  winceOld: { skin: '#f0cba8', robe: '#5a4a68', trim: SNOW, head: 'grey', hair: '#ddd8d0', cut: 'trousers', legs: '#22232e', look: { ...SHE, long: 1.1, nose: 'long', lines: 0.8 } },
  ren: { skin: '#eac39c', robe: '#8b7a9a', trim: SNOW, head: 'cap', cloth: '#22232e', hair: '#2b2224', cut: 'trousers', legs: '#2c3563', look: REN },
  groom: { skin: '#eac39c', robe: '#1b1c26', trim: SNOW, head: 'short', hair: '#2b2224', cut: 'trousers', legs: '#1b1c26', look: REN },
  renLate: { skin: '#ecc8a6', robe: '#8b7a9a', trim: SNOW, head: 'cap', cloth: '#22232e', hair: '#a39cc0', cut: 'trousers', legs: '#2c3563', look: { ...REN, lines: 0.9 } },
  renCoat: { skin: '#ecc8a6', robe: '#1b1c26', trim: SNOW, head: 'grey', hair: '#a9a3c2', cut: 'trousers', legs: '#1b1c26', look: { ...REN, lines: 1, stout: 1.02 } },
  dorothy: { skin: SKIN, robe: '#7d74a6', trim: SNOW, head: 'bun', hair: '#6d655f', cut: 'dress', look: DOT },
  dorothyOld: { skin: '#f0d0b6', robe: '#7d74a6', trim: SNOW, head: 'bun', hair: '#c9c4d8', cut: 'dress', look: { ...DOT, lines: 1 } },
  abe: { skin: '#e9c19a', robe: '#38457e', trim: SNOW, head: 'grey', hair: '#e5e0d8', cut: 'trousers', legs: '#22232e', look: { wide: 1.15, long: 0.95, jaw: 0.8, nose: 'round', eyes: 'dot', brow: 1.6, glasses: '#1c1d28', lines: 0.8, stout: 1.2 } },
  silas: { skin: '#e9c19a', robe: '#8b7a9a', trim: SNOW, head: 'grey', hair: '#cfc9c0', cut: 'trousers', legs: '#22232e', look: { wide: 0.92, long: 1.14, jaw: 0.5, nose: 'long', eyes: 'droop', brow: 1.7, beard: 'full', lines: 0.7, stout: 0.88 } },
  grandson: { skin: SKIN, robe: '#8c84b6', trim: SNOW, head: 'short', hair: HAIR, cut: 'trousers', legs: '#22232e', look: { ...SHE, stout: 0.9 } },
  declan: { skin: '#f0cba8', robe: '#c8a068', trim: INK, head: 'short', hair: '#2b2224', cut: 'trousers', legs: '#2c3563', look: { wide: 0.96, long: 1.1, jaw: 0.6, nose: 'small', eyes: 'round', brow: 1.5, stout: 0.9 } },
  marie5: { skin: SKIN, robe: '#d9d2ea', trim: '#2f3a70', head: 'tail', hair: '#5a3a2a', cut: 'dress', grown: 0.12, look: { ...SHE, nose: 'small', long: 0.92 } },
  marie: { skin: SKIN, robe: '#8c84b6', trim: SNOW, head: 'tail', hair: '#5a3a2a', cut: 'trousers', legs: '#22232e', look: { ...SHE, nose: 'small' } },
} as const satisfies Record<string, Look>;
/** People of these bays. */
export const extra = (i: number) => ({ ...anybody(i), skin: ['#f2d2b4', '#eac39c', '#eecbb0'][i % 3]!, robe: ['#38457e', '#8b7a9a', '#22232e', '#8c84b6', '#5a4a68'][i % 5]!, trim: SNOW, bare: false });

/**
 * The line of this film is what rises from somebody's fire: smoke from a chimney, steam from a cup, the breath of an engine. It rises where
 * somebody is at home, and lies flat where nobody is.
 */
export const flat = (v: View, y: number): Pt[] => [[-wide(v), y], [wide(v), y]];
/** Up from (x, y): `h` high, blown aside by `wind`, curling by `curl`. */
export function rises(x: number, y: number, h: number, t: number, wind = 0.2, curl = 30): Pt[] {
  return Array.from({ length: 46 }, (_, i) => { const k = i / 45; return [x + wind * h * k ** 1.5 + Math.sin(k * 8.5 - t * 1.5) * curl * k ** 0.8, y - h * k] as Pt; });
}
/** Along the ground from the left, behind something, and up out of it. */
export const smoke = (v: View, ground: number, [x, y]: Pt, h: number, t: number, wind = 0.2, curl = 30): Pt[] => [[-wide(v), ground], [x, ground], ...rises(x, y, h, t, wind, curl)];

/** Where the chimney of the house ends. */
export const chimney = (x: number, y: number, s: number): Pt => [x + 52 * s, y - 322 * s];
/** Her house, as on the cover: dark boards with light seams. `y` is its foot. `door`: the front one, 0–1 open; without `front` one sees its back, with the steps everybody uses. */
export function house(ctx: Ctx, x: number, y: number, s: number, o: { front?: boolean; nan?: number; lamp?: string; roof?: string; ajar?: boolean } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const lamp = o.lamp ?? MID;
  box(ctx, 34, -322, 36, 90, 0, INK); box(ctx, 28, -326, 48, 13, 2, INK); poly(ctx, [[-150, -190], [-96, -282], [96, -282], [150, -190]], o.roof ?? MID); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-152, -190); ctx.lineTo(-96, -282); ctx.lineTo(96, -282); ctx.lineTo(152, -190); ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 3; for (const r of [1, 2]) { ctx.beginPath(); ctx.moveTo(-96 - r * 18, -282 + r * 31); ctx.lineTo(96 + r * 18, -282 + r * 31); ctx.stroke(); }
  box(ctx, -132, -194, 264, 194, 0, '#1b1c26'); for (let i = 0; i < 9; i++) box(ctx, -130, -174 + i * 21, 260, 3.4, 0, '#c9c4d2');
  // The window upstairs, in the gable.
  box(ctx, -36, -272, 72, 84, 0, INK); box(ctx, -30, -266, 60, 72, 0, SNOW); if (o.nan !== undefined) { ctx.save(); ctx.beginPath(); ctx.rect(-30, -266, 60, 72); ctx.clip(); disc(ctx, 0, -226 + o.nan, 15, INK); box(ctx, -21, -212 + o.nan, 42, 60, 14, INK); ctx.restore(); }
  poly(ctx, [[-30, -266], [-12, -266], [-30, -214]], MID); poly(ctx, [[30, -266], [12, -266], [30, -214]], MID); box(ctx, -40, -194, 80, 8, 0, SNOW);
  for (const q of o.front || o.ajar ? [-108, 58] : [-108, -34]) { box(ctx, q - 4, -140, 58, 66, 0, SNOW); box(ctx, q, -136, 50, 58, 0, lamp); box(ctx, q + 23, -136, 5, 58, 0, INK); box(ctx, q, -110, 50, 5, 0, INK); }
  // `ajar`: seen from the side of the sea; the front door is round the corner, on the right, and stands open.
  if (o.ajar) { poly(ctx, [[132, -126], [168, -134], [168, 6], [132, 0]], SNOW); poly(ctx, [[138, -118], [162, -124], [162, -3], [138, -6]], '#4b4780'); ctx.restore(); return; }
  const d = o.front ? -24 : 56; box(ctx, d - 5, -128, 58, 128, 0, SNOW); box(ctx, d, -122, 48, 122, 0, o.front ? '#4b4780' : '#38457e'); disc(ctx, d + 39, -58, 4, SNOW); if (!o.front) for (const r of [0, 1]) box(ctx, d - 14 - r * 8, -12 + r * 12, 76 + r * 16, 12, 0, '#c9c4d2');
  ctx.restore();
}
/** A plain house of a neighbour. */
export function hut(ctx: Ctx, x: number, y: number, s: number, wall: string = SNOW, roof: string = INK) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); box(ctx, -60, -90, 120, 90, 0, wall); poly(ctx, [[-74, -86], [0, -146], [74, -86]], roof); box(ctx, 26, -148, 18, 40, 0, roof); box(ctx, -40, -62, 28, 28, 0, INK); box(ctx, 8, -62, 26, 62, 0, INK); ctx.restore(); }

/** Hills round the bay, cut as three steps. */
export function hills(ctx: Ctx, v: View, y: number, colour: string, h = 90, seed = 0, move = 0) {
  ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(-wide(v), y + 4); for (let x = -wide(v); x <= wide(v); x += 24) { const q = x + move + seed * 331; ctx.lineTo(x, y - h * (0.62 + 0.3 * Math.sin(q / 210) + 0.14 * Math.sin(q / 83 + seed))); } ctx.lineTo(wide(v), y + 4); ctx.fill();
}
export const crest = (x: number, t: number, a = 9) => Math.sin(x / 74 + t * 1.1) * a + Math.sin(x / 31 - t * 0.7) * a * 0.25;
/** The sea in front: a light crest and cuts of the knife that drift by. */
export function sea(ctx: Ctx, v: View, y: number, t: number, o: { colour?: string; drift?: number; a?: number } = {}) {
  const a = o.a ?? 9; ctx.fillStyle = o.colour ?? SEA; ctx.beginPath(); ctx.moveTo(-wide(v), 1400); for (let x = -wide(v); x <= wide(v); x += 12) ctx.lineTo(x, y + crest(x + (o.drift ?? 0), t, a)); ctx.lineTo(wide(v), 1400); ctx.fill();
  ctx.strokeStyle = SNOW; ctx.lineWidth = 6; ctx.beginPath(); for (let x = -wide(v); x <= wide(v); x += 12) { const q = y + crest(x + (o.drift ?? 0), t, a); if (x === -wide(v)) ctx.moveTo(x, q); else ctx.lineTo(x, q); } ctx.stroke();
  const W = wide(v) * 2; for (let i = 0; i < 40; i++) { const x = (((rand(i) * W - (o.drift ?? 0) * (0.8 + rand(i + 4) * 0.5) + Math.sin(t * 0.5 + i) * 14) % W) + W) % W - wide(v); const r = i % 8; const q = y + 40 + r * 46 + rand(i + 9) * 20; const w = 34 + r * 9 + rand(i + 2) * 30; poly(ctx, [[x - w, q], [x, q - 7 - r], [x + w, q], [x, q - 1]], SNOW); }
}
export const stars = (ctx: Ctx, v: View, below: number) => { for (let i = 0; i < 60; i++) disc(ctx, (rand(i) * 2 - 1) * wide(v), below - 30 - rand(i + 50) * 640, 2.4 + rand(i + 7) * 2.6, SNOW); };

/** A small open boat; whoever sits in it is drawn first, `men` as heads and shoulders over the side. */
export function boat(ctx: Ctx, x: number, y: number, s: number, way: 1 | -1, inside?: () => void, colour: string = INK) {
  if (inside) { ctx.save(); ctx.beginPath(); ctx.rect(x - 400 * s, y - 2000, 800 * s, 2000 - 34 * s); ctx.clip(); inside(); ctx.restore(); }
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); poly(ctx, [[-120, -44], [96, -46], [150, -62], [112, 14], [-104, 14]], colour); poly(ctx, [[-122, -46], [96, -48], [152, -64], [146, -52], [98, -36], [-119, -34]], SNOW); ctx.restore();
}

/** The library's van: a grey box with an open book on its side, and her at the wheel. `x` is its middle, `y` the road. */
export function van(ctx: Ctx, x: number, y: number, s: number, way: 1 | -1, roll: number, driver?: Pick<Figure, 'skin' | 'hair' | 'robe'>) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); poly(ctx, [[-190, -210], [96, -210], [150, -120], [196, -104], [196, -30], [-190, -30]], SNOW); box(ctx, -190, -58, 386, 28, 0, INK); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-190, -210); ctx.lineTo(96, -210); ctx.lineTo(150, -120); ctx.lineTo(196, -104); ctx.lineTo(196, -30); ctx.lineTo(-190, -30); ctx.closePath(); ctx.stroke();
  poly(ctx, [[70, -194], [92, -194], [134, -120], [70, -120]], '#7d84b8'); if (driver) { disc(ctx, 88, -146, 17, driver.skin ?? SKIN); disc(ctx, 80, -152, 16, driver.hair ?? HAIR); box(ctx, 72, -132, 36, 14, 5, driver.robe); }
  poly(ctx, [[-60, -168], [-60, -92], [-130, -104], [-130, -180]], '#38457e'); poly(ctx, [[-60, -168], [-60, -92], [10, -104], [10, -180]], '#8f97cc'); for (const q of [0, 1, 2]) { box(ctx, -120, -158 + q * 17, 48, 4, 0, SNOW); box(ctx, -48, -158 + q * 17, 48, 4, 0, INK); }
  box(ctx, -182, -132, 24, 10, 2, INK);
  for (const q of [-118, 120]) { disc(ctx, q, -30, 34, INK); disc(ctx, q, -30, 15, '#c9c4d2'); ctx.save(); ctx.translate(q, -30); ctx.rotate(roll); box(ctx, -14, -2, 28, 4, 0, INK); ctx.restore(); } ctx.restore();
}

export function room(ctx: Ctx, v: View, floor: number, wall: string = WALL, boards: string = FLOOR, papered = false) {
  box(ctx, -wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + floor, 0, wall); if (papered) for (let r = 0; r < 14; r++) for (let i = -17; i < 18; i++) { const [x, y] = [i * 78 + (r % 2) * 39, floor - 60 - r * 62]; box(ctx, x - 3, y - 9, 6, 18, 0, '#4a5590'); box(ctx, x - 9, y - 3, 18, 6, 0, '#4a5590'); } else for (let i = -12; i < 13; i++) box(ctx, i * 118 - 40, -v.hh - MARGIN, 3, v.hh + MARGIN + floor, 0, 'rgba(22,23,31,0.35)'); box(ctx, -wide(v), floor, wide(v) * 2, 1200, 0, boards); box(ctx, -wide(v), floor - 16, wide(v) * 2, 16, 0, INK);
}
/** Stone with slanting cracks, light where it catches the day. */
export function stone(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, moss = 0) {
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); box(ctx, x0, y0, x1 - x0, y1 - y0, 0, ROCK);
  for (let i = 0; i < 26; i++) { const x = lerp(x0 - 60, x1, rand(i + 3)); const y = lerp(y0, y1, rand(i + 40)); const w = 30 + rand(i + 8) * 60; poly(ctx, [[x, y], [x + w, y - w * 0.42], [x + w * 0.9, y - w * 0.3], [x + 8, y + 7]], i % 3 ? '#8f8bb0' : INK); }
  if (moss) for (let i = 0; i < 90; i++) { const c = i % 6; disc(ctx, lerp(x0 + 20, x1 - 10, rand(c + 70)) + (rand(i) - 0.5) * 60, lerp(y0 + 60, y1 - 60, rand(c + 90)) + (rand(i + 7) - 0.5) * 34, (3 + rand(i + 3) * 6) * moss, i % 3 ? '#8d9a86' : '#c5cfa8'); } ctx.restore();
}
/** The front door from inside, opening into the room; behind it stands the rock. `x` is its hinge side, `open` 0–1. */
export function frontDoor(ctx: Ctx, x: number, floor: number, open: number, moss = 0) {
  const [w, h] = [196, 418]; box(ctx, x - 20, floor - h - 20, w + 40, h + 20, 0, SNOW); stone(ctx, x, floor - h, x + w, floor, moss);
  const q = lerp(w, 34, open); const out = 26 * open; poly(ctx, [[x, floor - h], [x + q, floor - h - out], [x + q, floor + out], [x, floor]], '#4b4780');
  poly(ctx, [[x + q * 0.16, floor - h + 34], [x + q * 0.84, floor - h + 34 - out * 0.7], [x + q * 0.84, floor - 236], [x + q * 0.16, floor - 230]], '#8f97cc'); poly(ctx, [[x + q * 0.16, floor - 196], [x + q * 0.84, floor - 200], [x + q * 0.84, floor - 34 + out * 0.7], [x + q * 0.16, floor - 34]], '#8f97cc'); disc(ctx, x + q * 0.9, floor - 214, 9, SNOW);
}
/** The same place cut through from the side: room, wall with the door open, the gap, the rock. `gap` in pixels; `cut` 0–1 is how much of the rock's face has been hacked straight. */
export function cutaway(ctx: Ctx, v: View, floor: number, gap: number, o: { wall?: string; sky?: string; night?: boolean; first?: number } = {}) {
  const top = -250; box(ctx, -wide(v), -v.hh - MARGIN, wide(v), v.hh + MARGIN + floor, 0, o.wall ?? WALL); for (let i = 1; i < 11; i++) box(ctx, -i * 118, -v.hh - MARGIN, 3, v.hh + MARGIN + floor, 0, 'rgba(22,23,31,0.35)');
  box(ctx, 0, -v.hh - MARGIN, wide(v), v.hh + MARGIN + floor, 0, o.sky ?? SNOW); if (o.night) { ctx.save(); ctx.beginPath(); ctx.rect(20, -1200, 2000, 900); ctx.clip(); stars(ctx, v, -200); ctx.restore(); }
  box(ctx, -wide(v), floor, wide(v) * 2, 1200, 0, FLOOR); box(ctx, -wide(v), floor - 6, wide(v), 8, 0, INK);
  // The wall of the house above the lintel, cut through.
  box(ctx, -26, -v.hh - MARGIN, 30, v.hh + MARGIN + top + 20, 0, INK); for (let i = 0; i < 24; i++) poly(ctx, [[4, top + 20 - i * 34], [13, top + 20 - i * 34], [4, top - 12 - i * 34]], INK); box(ctx, -30, floor - 8, 40, 12, 0, SNOW);
  const g = 14 + gap; const first = 14 + (o.first ?? gap); ctx.fillStyle = ROCK; ctx.beginPath(); ctx.moveTo(first + 70, -330); ctx.lineTo(first + 26, -262); ctx.lineTo(g, -236); for (let i = 0; i <= 12; i++) ctx.lineTo(g + (i % 2) * (6 + rand(i) * 8), lerp(-236, floor, i / 12)); ctx.lineTo(g, 1400); ctx.lineTo(2400, 1400); ctx.lineTo(2400, -560); ctx.lineTo(760, -520); ctx.lineTo(430, -430); ctx.lineTo(260, -400); ctx.fill();
  ctx.save(); ctx.clip(); for (let i = 0; i < 60; i++) { const x = 20 + rand(i + 3) * 1300; const y = -520 + rand(i + 40) * 760; const w = 40 + rand(i + 8) * 90; if (x < g + 30) continue; poly(ctx, [[x, y], [x + w, y - w * 0.42], [x + w * 0.9, y - w * 0.3], [x + 10, y + 8]], i % 3 ? '#8f8bb0' : INK); } ctx.restore();
}

/** Books, piled from `y` upward. */
export function pile(ctx: Ctx, x: number, y: number, n: number, seed: number, w = 64) { for (let i = 0; i < n; i++) { const b = w * (0.8 + rand(seed + i) * 0.35); const q = x + (rand(seed + i + 30) - 0.5) * 14; box(ctx, q - b / 2, y - (i + 1) * 17, b, 16, 1, [SNOW, '#38457e', MID, INK, YELLOW, '#c9c4d2'][Math.floor(rand(seed * 3 + i) * 6)]!); box(ctx, q - b / 2 + 6, y - (i + 1) * 17 + 4, 5, 8, 0, 'rgba(120,120,160,0.7)'); } }
export const cup = (ctx: Ctx, x: number, y: number, s = 1) => { box(ctx, x - 13 * s, y - 16 * s, 26 * s, 20 * s, 5, SNOW); ctx.strokeStyle = SNOW; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(x + 14 * s, y - 7 * s, 6 * s, -1.4, 1.4); ctx.stroke(); box(ctx, x - 13 * s, y - 16 * s, 26 * s, 4 * s, 1, INK); };
export function stove(ctx: Ctx, x: number, y: number, s = 1) { box(ctx, x - 62 * s, y - 130 * s, 124 * s, 112 * s, 5, INK); for (const q of [-50, 38]) box(ctx, x + q * s, y - 20 * s, 12 * s, 20 * s, 0, INK); box(ctx, x - 42 * s, y - 104 * s, 84 * s, 44 * s, 3, '#e9b35c'); for (const q of [-20, 0, 20]) box(ctx, x + q * s, y - 104 * s, 5 * s, 44 * s, 0, INK); kettle(ctx, x - 4 * s, y - 130 * s, s); }
export function kettle(ctx: Ctx, x: number, y: number, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, -46, 24, Math.PI, 0); ctx.stroke(); poly(ctx, [[-34, 0], [34, 0], [24, -46], [-24, -46]], SNOW); poly(ctx, [[-30, -14], [-58, -44], [-48, -50], [-26, -32]], SNOW); box(ctx, -26, -52, 52, 8, 3, INK); ctx.restore(); }
/** The spout of the kettle on the stove. */
export const spout = (x: number, y: number, s = 1): Pt => [x - 58 * s, y - 180 * s];
export function chair(ctx: Ctx, x: number, y: number, h: number, face: 1 | -1, colour: string = INK) { const w = 74; box(ctx, x - w / 2, y - h, w, 12, 3, colour); for (const q of [-w / 2 + 2, w / 2 - 12]) box(ctx, x + q, y - h, 10, h, 0, colour); box(ctx, face > 0 ? x - w / 2 : x + w / 2 - 11, y - h - 118, 11, 124, 4, colour); }
export function lantern(ctx: Ctx, x: number, y: number, s = 1) { box(ctx, x - 14 * s, y - 36 * s, 28 * s, 36 * s, 5, '#ffe9b0'); box(ctx, x - 17 * s, y - 42 * s, 34 * s, 8 * s, 2, INK); box(ctx, x - 17 * s, y - 3 * s, 34 * s, 7 * s, 2, INK); }
/** Butter in its paper. */
export const butter = (ctx: Ctx, x: number, y: number, s = 1) => { box(ctx, x - 26 * s, y - 24 * s, 52 * s, 24 * s, 3, YELLOW); box(ctx, x - 30 * s, y - 9 * s, 60 * s, 12 * s, 2, SNOW); };

/** Somebody with a cloth over the whole head and two holes in it, as they go from house to house at Christmas. */
export function mummer(ctx: Ctx, f: Figure, cloth: string, off = 0) {
  person(ctx, f); const u = f.h / 100; const x = f.x + Math.sin(f.lean ?? 0) * 46 * u; const y = f.y - 91 * u - off * 90; if (off > 0.98) return; ctx.save(); ctx.translate(x, y); ctx.rotate((f.lean ?? 0) * 1.2 + off * 0.5); ctx.fillStyle = cloth; ctx.beginPath(); ctx.moveTo(-17 * u, 17 * u); ctx.bezierCurveTo(-14 * u, -2 * u, -13 * u, -15 * u, 0, -16 * u); ctx.bezierCurveTo(13 * u, -15 * u, 14 * u, -2 * u, 17 * u, 17 * u); ctx.lineTo(9 * u, 14 * u); ctx.lineTo(3 * u, 19 * u); ctx.lineTo(-4 * u, 14 * u); ctx.lineTo(-10 * u, 19 * u); ctx.fill(); for (const q of [-1, 7]) disc(ctx, q * u * f.face, -1 * u, 2.3 * u, INK); ctx.restore();
}
/** A pole with a light, a plank, a stick: a straight thing between two points. */
export const rod = (ctx: Ctx, a: Pt, b: Pt, w: number, colour: string) => { ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); };
/** Short strokes round a noise: a pot that is beaten, a voice through a horn. */
export function noise(ctx: Ctx, x: number, y: number, at: number, k: number, colour: string = SNOW, n = 5, spread = 0.36, r = 46) { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = at + (i - (n - 1) / 2) * spread; const [c, s] = [Math.cos(a), Math.sin(a)]; const q = r + k * 40; rod(ctx, [x + c * q, y + s * q], [x + c * (q + 30 * (1 - k)), y + s * (q + 30 * (1 - k))], 9, colour); } }
export const hammering = (t: number, beat: number, at: number) => { const p = (((t - at) / beat) % 1 + 1) % 1; return p < 0.62 ? clamp01(p / 0.62) : 1 - clamp01((p - 0.62) / 0.12); };
export const moon = (ctx: Ctx, x: number, y: number, r: number) => { ctx.fillStyle = SNOW; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
