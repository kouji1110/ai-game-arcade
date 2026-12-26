import { MARGIN, ease, lerp, ramp, rand, type Pt, type View } from './engine';
import { person, type Figure } from './figures';
import { extra as anybody } from './gilson-props';
import { TAU, box, disc, poly, type Ctx } from './kit';

/** Colours and things of Wagih's film: dust, plaster, shutters, the blue of his shirt, and what stands before a camera. */
export const INK = '#231a1c';
export const LIGHT = '#fff4d6';
export const BLUE = '#1d86a8';
export const DUSK = '#e7a567';
export const NIGHT = '#1a2036';
export const SAND = '#dcb981';
export const WOOD = '#7a4e33';
export const wide = (v: View) => v.hw + MARGIN;

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const SKIN = '#b97c50';
const HE = { wide: 0.98, long: 1.07, jaw: 0.55, nose: 'long', eyes: 'round', brow: 1.9 } as const;
const PAL = { wide: 1.12, long: 0.96, jaw: 0.6, nose: 'round', eyes: 'droop', brow: 1.3, stout: 1.1 } as const;
const SHE = { wide: 0.96, long: 1.02, jaw: 0.4, nose: 'small', eyes: 'narrow', brow: 1.1, glasses: '#2a2024' } as const;
const STAR = { wide: 1, long: 1.03, jaw: 0.45, nose: 'long', eyes: 'round', brow: 1.7 } as const;
const HAIR = '#1d1412';
export const LOOKS = {
  baby: { skin: SKIN, robe: LIGHT, trim: LIGHT, head: 'short', hair: HAIR, grown: 0, look: { wide: 1.2, long: 0.86, jaw: 0.2, nose: 'round', eyes: 'round', brow: 0.9 } },
  boy: { skin: SKIN, robe: BLUE, trim: LIGHT, head: 'short', hair: HAIR, cut: 'trousers', legs: '#5b4a40', bare: true, grown: 0.24, look: HE },
  teen: { skin: SKIN, robe: '#9a8a58', trim: '#6f6238', head: 'cap', cloth: '#6f6238', hair: HAIR, cut: 'trousers', legs: '#8a7a4a', grown: 0.8, look: { ...HE, stout: 0.9 } },
  servant: { skin: SKIN, robe: LIGHT, trim: '#b23a35', head: 'cap', cloth: '#b23a35', hair: HAIR, cut: 'robe', look: { ...HE, stout: 0.94 } },
  young: { skin: SKIN, robe: BLUE, trim: LIGHT, head: 'short', hair: HAIR, cut: 'trousers', legs: '#3a3a4e', look: { ...HE, beard: 'moustache', stout: 0.96 } },
  photo: { skin: '#b09a86', robe: '#4c4648', trim: '#e6dccb', head: 'short', hair: '#2a2424', cut: 'trousers', look: { ...HE, stout: 0.96 } },
  groom: { skin: SKIN, robe: '#2f3350', trim: LIGHT, head: 'short', hair: HAIR, cut: 'trousers', legs: '#2f3350', look: { ...HE, beard: 'moustache' } },
  mid: { skin: '#b67a50', robe: BLUE, trim: LIGHT, head: 'short', hair: '#3a302c', cut: 'trousers', legs: '#3a3a4e', look: { ...HE, beard: 'moustache', lines: 0.4, stout: 1.06 } },
  late: { skin: '#b27a54', robe: BLUE, trim: LIGHT, head: 'grey', hair: '#a59d96', cut: 'trousers', legs: '#4a4652', look: { ...HE, beard: 'moustache', lines: 0.75, stout: 1.02 } },
  white: { skin: '#b07c58', robe: '#fbf6ea', trim: '#d9cfba', head: 'grey', hair: '#e9e4dc', cut: 'trousers', legs: '#fbf6ea', look: { ...HE, beard: 'moustache', lines: 1, stout: 0.92 } },
  old: { skin: '#b07c58', robe: BLUE, trim: LIGHT, head: 'grey', hair: '#e9e4dc', cut: 'trousers', legs: '#4a4652', look: { ...HE, beard: 'moustache', lines: 1, stout: 0.92 } },
  father: { skin: '#a96f47', robe: '#d9cfb8', trim: '#8d7c5e', head: 'cap', cloth: '#f4ecd8', hair: '#241a16', cut: 'robe', look: { wide: 1.04, long: 1.06, jaw: 0.8, nose: 'hook', eyes: 'narrow', brow: 1.9, beard: 'moustache', lines: 0.4, stout: 1.06 } },
  mother: { skin: '#bb8156', robe: '#5a3f7d', trim: '#e9c46a', head: 'wrap', cloth: '#e9c46a', hair: HAIR, look: { wide: 1.08, long: 0.98, jaw: 0.5, nose: 'round', eyes: 'round', brow: 1.6, stout: 1.16 } },
  hamdi: { skin: '#a86d45', robe: '#8b8450', trim: '#5f5a34', head: 'short', hair: HAIR, cut: 'trousers', legs: '#7a7446', look: { ...PAL, beard: 'stubble' } },
  hamdiMid: { skin: '#a66e49', robe: '#b9853a', trim: '#f0e2bd', head: 'grey', hair: '#7a706a', cut: 'trousers', legs: '#4b4038', look: { ...PAL, beard: 'stubble', lines: 0.6 } },
  hamdiOld: { skin: '#a4704e', robe: '#b9853a', trim: '#f0e2bd', head: 'grey', hair: '#e4ded5', cut: 'trousers', legs: '#4b4038', look: { ...PAL, lines: 1 } },
  samiha: { skin: '#c89268', robe: '#a33f63', trim: '#ffe5d2', head: 'bob', hair: '#2b1a18', cut: 'dress', look: SHE },
  samihaMid: { skin: '#c59069', robe: '#a33f63', trim: '#ffe5d2', head: 'bob', hair: '#5a4642', cut: 'dress', look: { ...SHE, lines: 0.5 } },
  samihaOld: { skin: '#c2906e', robe: '#a33f63', trim: '#ffe5d2', head: 'bob', hair: '#ddd5cc', cut: 'dress', look: { ...SHE, lines: 0.95 } },
  najma1: { skin: '#c1885d', robe: '#e8793a', trim: LIGHT, head: 'puffs', hair: HAIR, cut: 'dress', bare: true, grown: 0, look: { ...STAR, wide: 1.12, long: 0.9, jaw: 0.25, nose: 'small', brow: 1.1 } },
  najma12: { skin: '#c1885d', robe: '#e8793a', trim: LIGHT, head: 'braids', hair: HAIR, cut: 'dress', grown: 0.5, look: STAR },
  najma17: { skin: '#c1885d', robe: '#e8793a', trim: LIGHT, head: 'tail', hair: HAIR, cut: 'dress', look: STAR },
  najmaLate: { skin: '#be8860', robe: '#e8793a', trim: LIGHT, head: 'tail', hair: '#3a2c28', cut: 'trousers', legs: '#3b3b4d', look: { ...STAR, lines: 0.45 } },
  yusuf4: { skin: '#bd845a', robe: '#e3b52f', trim: LIGHT, head: 'short', hair: HAIR, cut: 'trousers', legs: '#466a5c', bare: true, grown: 0.14, look: { ...STAR, brow: 1.4 } },
  yusuf: { skin: '#bd845a', robe: '#e3b52f', trim: LIGHT, head: 'short', hair: HAIR, cut: 'trousers', legs: '#466a5c', look: { ...STAR, stout: 0.92 } },
  reporter: { skin: '#d8a884', robe: '#3d5a80', trim: '#f6efe0', head: 'short', hair: '#6a4630', cut: 'trousers', legs: '#2c3448', look: { wide: 1.02, long: 1.02, jaw: 0.75, nose: 'small', eyes: 'narrow', brow: 1.2 } },
  star: { skin: '#c99068', robe: '#2c2a3a', trim: '#f6efe0', head: 'short', hair: '#17110f', cut: 'trousers', legs: '#2c2a3a', look: { wide: 1.04, long: 1.04, jaw: 0.9, nose: 'hook', eyes: 'narrow', brow: 1.5, stout: 1.08 } },
  widow: { skin: '#c9a690', robe: '#26222a', trim: '#6b6470', head: 'wrap', cloth: '#26222a', hair: '#1b1618', look: { wide: 0.94, long: 1.05, jaw: 0.35, nose: 'small', eyes: 'round', brow: 1 } },
} as const satisfies Record<string, Look>;

/** People of this town. */
export const extra = (i: number) => ({ ...anybody(i), skin: ['#b97c50', '#a66c44', '#c89266', '#9b633f', '#bf8860'][i % 5]! });

/**
 * The line of this film is the edge of what a camera sees: a square standing on a flat line. Where no camera looks it lies flat,
 * and that is most of his days.
 */
export type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
export const flat = (v: View, y: number): Pt[] => [[-wide(v), y], [wide(v), y]];
export const frame = (v: View, [x0, y0, x1, y1]: Rect, k = 1): Pt[] => { const top = lerp(y1, y0, k); return [[-wide(v), y1], [x0, y1], [x0, top], [x1, top], [x1, y1], [x0, y1], [x1, y1], [wide(v), y1]]; };
/** Everything the camera does not see lies a little darker. */
export function outside(ctx: Ctx, v: View, [x0, y0, x1, y1]: Rect, k: number) {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = 'rgba(18,12,26,0.42)'; ctx.beginPath(); ctx.rect(-wide(v), -v.hh - MARGIN, wide(v) * 2, (v.hh + MARGIN) * 2); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.fill('evenodd');
  ctx.strokeStyle = LIGHT; ctx.lineWidth = 6; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
}
/** The light of a photograph being taken, inside the square. */
export function flash(ctx: Ctx, [x0, y0, x1, y1]: Rect, t: number, at: number) { const k = t < at ? 0 : 1 - ramp(t, at, at + 0.7); if (k > 0) { ctx.save(); ctx.globalAlpha *= k; box(ctx, x0, y0, x1 - x0, y1 - y0, 0, '#ffffff'); ctx.restore(); } }

/** Somebody falling over on their back (`k` 0 stands, 1 lies); `way` is the side the head goes to. */
export function falling(ctx: Ctx, f: Figure, k: number, way: 1 | -1 = -1) {
  const e = ease(k); ctx.save(); ctx.translate(f.x, f.y - e * f.h * 0.055); ctx.rotate(way * e * 1.53); person(ctx, { ...f, x: 0, y: 0, lying: k > 0.02 }); ctx.restore();
  if (k > 0.5) { ctx.save(); ctx.globalAlpha *= (k - 0.5) * 2; ctx.fillStyle = 'rgba(20,8,20,0.22)'; ctx.beginPath(); ctx.ellipse(f.x + way * f.h * 0.46, f.y + f.h * 0.012, f.h * 0.5, f.h * 0.022, 0, 0, TAU); ctx.fill(); ctx.restore(); }
}
/** 0 stands, 1 lies: down at `from`, up again at `to`. */
export const drop = (t: number, from: number, to = Infinity, fast = 0.55) => ramp(t, from, from + fast) * (to === Infinity ? 1 : 1 - ramp(t, to, to + 0.6));

/** A street of the old town: tall plaster houses with shutters, washing between them. */
export function alley(ctx: Ctx, v: View, floor: number, o: { wall?: readonly string[]; shutter?: string; lamp?: string; ground?: string; move?: number } = {}) {
  const walls = o.wall ?? ['#d9b07a', '#c99468', '#dcc095', '#bf8a63']; const W = 250;
  for (let i = -6; i <= 6; i++) {
    const x = i * W - 90 - ((o.move ?? 0) % W); const n = i + 40 - Math.floor((o.move ?? 0) / W) * 0; box(ctx, x, -v.hh - MARGIN, W + 1, v.hh + MARGIN + floor, 0, walls[(i + 12) % walls.length]!);
    for (let r = 0; r < 4; r++) for (const q of [34, 146]) {
      const y = floor - 366 - r * 176; const on = rand(n * 7 + r * 3 + q) > 0.55; box(ctx, x + q - 6, y - 8, 82, 112, 3, 'rgba(60,34,28,0.35)'); box(ctx, x + q, y, 70, 100, 2, on ? (o.lamp ?? '#4c5a58') : (o.shutter ?? '#5d8079'));
      if (!on) for (let s = 1; s < 7; s++) box(ctx, x + q, y + s * 14, 70, 3, 0, 'rgba(20,20,24,0.25)'); else box(ctx, x + q + 33, y, 4, 100, 0, 'rgba(60,34,28,0.4)');
      if (r === 0 && q === 34 && i % 2) { box(ctx, x + 14, y + 100, 218, 9, 2, '#6b4634'); for (let b = 0; b < 12; b++) box(ctx, x + 18 + b * 18, y + 66, 4, 36, 0, '#6b4634'); }
    }
  }
  box(ctx, -wide(v), floor, wide(v) * 2, 1200, 0, o.ground ?? '#a37b58'); box(ctx, -wide(v), floor - 5, wide(v) * 2, 10, 0, 'rgba(60,34,28,0.35)');
}
/** A room: wall, boards, skirting. */
export function room(ctx: Ctx, v: View, floor: number, wall: string, boards: string) { box(ctx, -wide(v), -v.hh - MARGIN, wide(v) * 2, v.hh + MARGIN + floor, 0, wall); box(ctx, -wide(v), floor, wide(v) * 2, 1200, 0, boards); box(ctx, -wide(v), floor - 14, wide(v) * 2, 14, 0, 'rgba(40,20,24,0.3)'); }

/** The iron that is worked by a foot: a low board, a block of iron on it, a long handle for the hand. `x` is where the iron is. */
export function footIron(ctx: Ctx, bx: number, y: number, x: number, s = 1, shirt = '#fbf6ea') {
  box(ctx, bx - 150 * s, y - 40 * s, 300 * s, 16 * s, 4, '#8f6546'); for (const q of [-128, 112]) box(ctx, bx + q * s, y - 26 * s, 16 * s, 26 * s, 2, '#6b4634'); box(ctx, bx - 132 * s, y - 52 * s, 250 * s, 13 * s, 5, shirt);
  poly(ctx, [[x - 40 * s, y - 52 * s], [x + 48 * s, y - 52 * s], [x + 30 * s, y - 80 * s], [x - 36 * s, y - 80 * s]], '#3b3a44'); box(ctx, x - 26 * s, y - 88 * s, 46 * s, 9 * s, 3, WOOD); 
}
export const ironHandle = (ctx: Ctx, from: Pt, to: Pt) => { ctx.strokeStyle = '#4a4550'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to); ctx.stroke(); };
export function shirts(ctx: Ctx, x: number, y: number, n: number, gap: number, s = 1, sway = 0) {
  box(ctx, x - 20, y - 6, n * gap + 24, 5, 2, '#5d4636');
  for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(x + i * gap, y); ctx.rotate(Math.sin(sway + i * 0.7) * 0.025); ctx.scale(s, s); poly(ctx, [[-14, 4], [14, 4], [40, 22], [32, 48], [20, 40], [22, 116], [-22, 116], [-20, 40], [-32, 48], [-40, 22]], ['#fbf6ea', '#e6eef0', '#f3e7cf', '#dfe7ea'][i % 4]!); poly(ctx, [[-10, 4], [10, 4], [0, 16]], '#c9bda6'); box(ctx, -1.5, 16, 3, 96, 0, 'rgba(90,70,60,0.25)'); ctx.restore(); }
}

/** The camera of a street photographer: a wooden box on three legs, looking to the `way` side. */
export function boxCamera(ctx: Ctx, x: number, y: number, way: 1 | -1, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); ctx.strokeStyle = '#5d3f2c'; ctx.lineWidth = 9; for (const q of [-58, 4, 60]) { ctx.beginPath(); ctx.moveTo(0, -178); ctx.lineTo(q, 0); ctx.stroke(); }
  box(ctx, -52, -262, 104, 90, 5, '#8a5a38'); box(ctx, -52, -262, 104, 12, 3, '#6b4329'); poly(ctx, [[52, -250], [76, -240], [76, -194], [52, -184]], '#33262a'); box(ctx, 76, -234, 16, 34, 4, '#c79a45'); disc(ctx, 92, -217, 9, '#1c1a22'); ctx.restore();
}
/** A film camera with its two round boxes. */
export function filmCamera(ctx: Ctx, x: number, y: number, way: 1 | -1, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); ctx.strokeStyle = '#3c3640'; ctx.lineWidth = 10; for (const q of [-62, 2, 62]) { ctx.beginPath(); ctx.moveTo(0, -170); ctx.lineTo(q, 0); ctx.stroke(); }
  box(ctx, -58, -250, 112, 84, 8, '#2b2730'); disc(ctx, -30, -286, 40, '#2b2730'); disc(ctx, 40, -282, 34, '#2b2730'); disc(ctx, -30, -286, 9, '#8d8792'); disc(ctx, 40, -282, 8, '#8d8792'); box(ctx, 54, -232, 40, 34, 4, '#4a4452'); box(ctx, 90, -238, 12, 46, 3, '#1b1820'); ctx.restore();
}
/** A black ribbon across the corner of a picture. */
export const ribbon = (ctx: Ctx, x: number, y: number, s: number) => poly(ctx, [[x, y], [x + 62 * s, y], [x, y + 62 * s]], '#15121a');

/** The soles of two feet that lie behind a wall; `one` for his alone. */
export function soles(ctx: Ctx, x: number, y: number, s: number, colour = '#3a3436') { for (const q of [0, 1]) { ctx.save(); ctx.translate(x + q * 46 * s, y); ctx.rotate(q ? 0.16 : -0.14); ctx.scale(s, s); box(ctx, -15, -66, 30, 66, 14, colour); box(ctx, -12, -18, 24, 16, 6, '#1b181c'); box(ctx, -10, -58, 20, 26, 9, '#59504f'); ctx.restore(); } }

/** A strip of film with holes along both edges; `cells` pictures of width `w`, the strip shifted by `move`. */
export function strip(ctx: Ctx, v: View, y: number, h: number, w: number, move: number, cell: (i: number, x: number) => void) {
  box(ctx, -wide(v), y, wide(v) * 2, h, 0, '#1d191f'); const n = Math.ceil(wide(v) / w) + 1; const m = ((move % w) + w) % w; const base = Math.floor(move / w);
  for (let i = -n; i <= n; i++) { const x = i * w - m; box(ctx, x + 6, y + 30, w - 12, h - 60, 3, '#cfc2ae'); ctx.save(); ctx.beginPath(); ctx.rect(x + 6, y + 30, w - 12, h - 60); ctx.clip(); cell(i + base, x + w / 2); ctx.restore(); for (let q = 0; q < 6; q++) { box(ctx, x + 8 + (q * w) / 6, y + 8, w / 13, 14, 3, '#efe4cc'); box(ctx, x + 8 + (q * w) / 6, y + h - 22, w / 13, 14, 3, '#efe4cc'); } }
}

/** Hamdi's chair. */
export function chair(ctx: Ctx, x: number, y: number, way: 1 | -1 = 1, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); box(ctx, -52, -196, 11, 196, 3, WOOD); box(ctx, 36, -78, 11, 78, 3, WOOD); box(ctx, -52, -86, 102, 13, 4, '#94623f'); for (const q of [-190, -154, -118]) box(ctx, -58, q, 16, 15, 3, '#94623f'); ctx.restore(); }

/** A king of stone on a long car, 51 years in one square and on its way tonight. */
export function king(ctx: Ctx, x: number, y: number, t: number) {
  ctx.save(); ctx.translate(x, y); const stone = '#b48f78'; const dark = '#8d6c5b';
  box(ctx, -270, -52, 440, 22, 4, '#d9a62f'); for (let i = 0; i < 9; i++) { disc(ctx, -246 + i * 48, -16, 20, '#201d26'); ctx.save(); ctx.translate(-246 + i * 48, -16); ctx.rotate(t * 0.7); box(ctx, -12, -2, 24, 4, 1, '#8b8690'); ctx.restore(); }
  box(ctx, 176, -120, 96, 90, 10, '#3f6f8a'); box(ctx, 206, -108, 54, 40, 5, '#cfe3e4'); disc(ctx, 250, -16, 20, '#201d26'); disc(ctx, 198, -16, 20, '#201d26');
  for (const q of [-168, 74]) { box(ctx, q, -560, 12, 510, 0, '#cf5b2f'); } box(ctx, -168, -300, 254, 9, 0, '#cf5b2f'); box(ctx, -168, -560, 254, 9, 0, '#cf5b2f');
  box(ctx, -112, -72, 150, 20, 2, dark); box(ctx, -92, -230, 48, 160, 8, stone); box(ctx, -26, -230, 48, 160, 8, stone); for (const q of [-92, -26]) box(ctx, q, -92, 66, 22, 7, stone);
  poly(ctx, [[-100, -276], [26, -276], [40, -196], [-112, -196]], '#a67f69'); poly(ctx, [[-52, -276], [-22, -276], [-30, -190], [-46, -190]], dark); poly(ctx, [[-120, -446], [48, -446], [28, -270], [-100, -270]], stone);
  for (const q of [-146, 46]) { box(ctx, q, -446, 30, 176, 14, stone); box(ctx, q - 1, -282, 32, 26, 9, dark); }
  poly(ctx, [[-96, -540], [24, -540], [46, -424], [-118, -424]], '#a67f69'); for (let i = 0; i < 5; i++) box(ctx, -104 + i * 4, -524 + i * 22, 136 - i * 0, 5, 0, dark); box(ctx, -78, -548, 84, 106, 30, stone); box(ctx, -80, -552, 88, 22, 6, '#a67f69');
  for (const q of [-62, -24]) { box(ctx, q, -506, 26, 7, 3, INK); box(ctx, q - 2, -518, 30, 5, 2, dark); } poly(ctx, [[-40, -500], [-30, -500], [-26, -478], [-46, -478]], dark); box(ctx, -52, -468, 34, 6, 3, dark); box(ctx, -45, -444, 19, 44, 5, dark); box(ctx, -88, -640, 104, 92, 34, stone); box(ctx, -58, -690, 44, 60, 20, stone);
  ctx.restore();
}

/** A ship that lies across a canal, far too long for it. */
export function crossways(ctx: Ctx, v: View, y: number) {
  const W = wide(v); poly(ctx, [[-W, y - 96], [W * 0.86, y - 118], [W, y - 150], [W * 0.9, y + 8], [-W, y + 8]], '#2f6b4f'); poly(ctx, [[-W, y - 20], [W * 0.92, y - 24], [W * 0.9, y + 8], [-W, y + 8]], '#a83c33');
  for (let i = 0; i < 40; i++) for (let r = 0; r < 4 + Math.floor(rand(i) * 2); r++) { const x = -W + 20 + i * 62; if (x > W * 0.78) continue; box(ctx, x, y - 134 - r * 34, 60, 32, 1, ['#c9573d', '#3f7d95', '#e0b04a', '#7c9a6a', '#d8d0bd', '#8c5a74'][Math.floor(rand(i * 9 + r) * 6)]!); }
}
/** A set for watching. */
export function screen(ctx: Ctx, [x0, y0, x1, y1]: Rect, fill: string, inside: () => void) { box(ctx, x0 - 26, y0 - 26, x1 - x0 + 52, y1 - y0 + 66, 14, '#40322f'); box(ctx, x0, y0, x1 - x0, y1 - y0, 6, fill); ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); inside(); ctx.restore(); }
