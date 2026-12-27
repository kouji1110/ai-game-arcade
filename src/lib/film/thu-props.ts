import { clamp01, lerp, ramp, rand, type Pt, type View } from './engine';
import type { Figure } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { INK, SNOW, chair, noise, rod, stars, wide } from './edna-props';
import { at, sky, star } from './toribio-props';

/** Colours and things of Thu's film: paper, two greens, black (print.ts), the inks of her cover. */
export const DAY = '#f1ecdb';
export const LEAF = '#9db04c';
export const FERN = '#aebf66';
export const MOSS = '#566420';
export const DEEP = '#3c4716';
export const NIGHT = '#2c3512';
export const LAMP = '#fff2c4';
export { INK, SNOW, at, chair, noise, rod, sky, star, stars, wide };

type Look = Pick<Figure, 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cut' | 'legs' | 'cloth' | 'pattern' | 'grown' | 'bare' | 'look'>;
const SKIN = '#ebc59b';
const HAIR = '#17100f';
const GREY = '#8f9a7a';
const SHE = { wide: 0.98, long: 1, jaw: 0.35, nose: 'small', eyes: 'narrow', brow: 1.3 } as const;
const MA = { wide: 1.08, long: 0.94, jaw: 0.6, nose: 'round', eyes: 'narrow', brow: 1.6, stout: 1.1 } as const;
const PA = { wide: 1, long: 1.08, jaw: 0.8, nose: 'long', eyes: 'droop', brow: 1.9, beard: 'moustache', stout: 0.95 } as const;
const FON = { wide: 1.12, long: 0.94, jaw: 0.45, nose: 'round', eyes: 'dot', brow: 1.1, glasses: '#1c1d18', stout: 1.12 } as const;
const KOGA = { wide: 0.92, long: 1.16, jaw: 0.6, nose: 'long', eyes: 'droop', brow: 1, stout: 0.9 } as const;
const QUAN = { wide: 1.12, long: 1, jaw: 0.9, nose: 'round', eyes: 'narrow', brow: 2.1, beard: 'stubble', stout: 1.18 } as const;
/** Thu alone is in black with a white collar, from the market to the last night. */
const hers = { skin: SKIN, robe: '#1d2016', trim: SNOW, head: 'tail', cut: 'trousers', legs: MOSS } as const;
const mas = { skin: SKIN, trim: INK, robe: FERN, pattern: 'dots', head: 'bun', cut: 'trousers', legs: '#23281a' } as const;
export const LOOKS = {
  child: { ...hers, head: 'bob', hair: HAIR, grown: 0.05, look: { ...SHE, eyes: 'round' } },
  girl: { ...hers, hair: HAIR, grown: 0.35, look: SHE },
  thu: { ...hers, hair: HAIR, look: SHE },
  mid: { ...hers, hair: '#3d3d35', look: { ...SHE, lines: 0.4 } },
  late: { ...hers, hair: GREY, look: { ...SHE, lines: 0.8 } },
  old: { ...hers, hair: '#8f9a7a', look: { ...SHE, lines: 1 } },
  ma: { ...mas, hair: HAIR, look: MA },
  maMid: { ...mas, hair: '#4a4a40', look: { ...MA, lines: 0.5 } },
  maOld: { ...mas, hair: '#8f9a7a', look: { ...MA, lines: 1 } },
  pa: { skin: '#dcae7c', robe: SNOW, trim: INK, head: 'short', hair: HAIR, cut: 'trousers', legs: DEEP, look: PA },
  paOld: { skin: '#dcae7c', robe: SNOW, trim: INK, head: 'grey', hair: GREY, cut: 'trousers', legs: DEEP, look: { ...PA, lines: 1 } },
  quan: { skin: '#dcae7c', robe: LEAF, trim: INK, head: 'cap', cloth: SNOW, hair: HAIR, cut: 'trousers', legs: '#23281a', look: QUAN },
  quanOld: { skin: '#dcae7c', robe: LEAF, trim: INK, head: 'cap', cloth: SNOW, hair: GREY, cut: 'trousers', legs: '#23281a', look: { ...QUAN, lines: 1 } },
  fon: { skin: SKIN, robe: SNOW, trim: INK, pattern: 'bands', head: 'short', hair: HAIR, cut: 'trousers', legs: DEEP, look: FON },
  fonOld: { skin: SKIN, robe: SNOW, trim: INK, pattern: 'bands', head: 'grey', hair: '#8f9a7a', cut: 'trousers', legs: DEEP, look: { ...FON, lines: 0.9 } },
  koga: { skin: '#f2d6b6', robe: MOSS, trim: SNOW, head: 'short', hair: '#5a5a4e', cut: 'trousers', legs: '#23281a', look: { ...KOGA, lines: 0.4 } },
  kogaOld: { skin: '#f2d6b6', robe: MOSS, trim: SNOW, head: 'grey', hair: '#8f9a7a', cut: 'trousers', legs: '#23281a', look: { ...KOGA, lines: 1 } },
  boss: { skin: '#f2d6b6', robe: LEAF, trim: INK, head: 'flat', cloth: MOSS, hair: GREY, cut: 'trousers', legs: DEEP, look: { wide: 1.16, long: 0.96, jaw: 0.8, nose: 'round', eyes: 'droop', brow: 2.2, lines: 0.9, stout: 1.3 } },
  rin: { skin: SKIN, robe: FERN, trim: INK, head: 'bob', hair: HAIR, cut: 'trousers', legs: DEEP, look: { ...FON, glasses: undefined, stout: 0.95 } },
  nurse: { skin: '#f2d6b6', robe: SNOW, trim: MOSS, head: 'bun', hair: HAIR, cut: 'trousers', legs: SNOW, look: { wide: 1, long: 1, jaw: 0.4, nose: 'small', eyes: 'round', brow: 1.2 } },
} as const satisfies Record<string, Look>;

const NOSES = ['small', 'long', 'round', 'hook'] as const;
const HEADS = ['short', 'bun', 'cap', 'bob', 'grey', 'tail'] as const;
export const extra = (i: number): Look => ({
  skin: [SKIN, '#dcae7c', '#f2d6b6'][i % 3]!, robe: [MOSS, FERN, SNOW, LEAF, DEEP][i % 5]!, trim: i % 5 === 0 || i % 5 === 4 ? SNOW : INK, pattern: (['plain', 'bands', 'plain', 'dots'] as const)[i % 4]!, head: HEADS[i % 6]!, cloth: SNOW, hair: i % 6 === 4 ? GREY : HAIR,
  cut: 'trousers', legs: [DEEP, '#23281a', MOSS][i % 3]!, look: { wide: 0.94 + rand(i) * 0.18, long: 0.94 + rand(i + 9) * 0.16, jaw: rand(i + 3), nose: NOSES[i % 4]!, eyes: (['round', 'narrow', 'droop'] as const)[i % 3]!, brow: 1 + rand(i + 5), stout: 0.95 + rand(i + 7) * 0.25 },
});

/**
 * The line of this film is the needle of the old scale, from edge to edge. It trembles as long as somebody waits for a price and nobody
 * says it (`waits`), and comes to rest when it is said. `rest` is where it stands: weight, or how much is asked.
 */
export const needle = (v: View, x: number, y: number, rest: number, shake: number, t: number): Pt[] => { const a = rest + shake * (0.052 * Math.sin(t * 6.1) + 0.022 * Math.sin(t * 10.7 + 1)); const W = wide(v) + 60; const s = Math.tan(a); return [[-W, y + (x + W) * s], [x, y], [W, y - (W - x) * s]]; };
/** From the question at `a` to the answer at `b`. */
export const waits = (t: number, a: number, b: number) => (t < a ? 0.05 : t < b ? 0.25 + 0.75 * clamp01((t - a) / 2) : Math.exp(-(t - b) * 2.4));

/** The scale: its middle is where the needle turns. The needle itself is the line of the film. */
export function dial(ctx: Ctx, x: number, y: number, r: number) {
  poly(ctx, [[x - r * 0.95, y + r * 1.5], [x - r * 0.7, y - r * 0.8], [x + r * 0.7, y - r * 0.8], [x + r * 0.95, y + r * 1.5]], MOSS); box(ctx, x - r * 1.1, y + r * 1.42, r * 2.2, r * 0.16, 4, INK);
  box(ctx, x - r * 0.1, y - r * 1.42, r * 0.2, r * 0.5, 0, INK); pan(ctx, x, y - r * 1.4, r);
  disc(ctx, x, y, r + 7, INK); disc(ctx, x, y, r, SNOW); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; const l = i % 5 ? 0.86 : 0.74; rod(ctx, [x + Math.cos(a) * r * l, y + Math.sin(a) * r * l], [x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95], r * (i % 5 ? 0.035 : 0.07), INK); }
}
export const hub = (ctx: Ctx, x: number, y: number, r: number) => { disc(ctx, x, y, r * 0.13 + 3, INK); disc(ctx, x, y, r * 0.06, SNOW); };
const pan = (ctx: Ctx, x: number, y: number, r: number) => { poly(ctx, [[x - r * 1.15, y - r * 0.16], [x + r * 1.15, y - r * 0.16], [x + r * 0.8, y + r * 0.1], [x - r * 0.8, y + r * 0.1]], INK); box(ctx, x - r * 1.2, y - r * 0.2, r * 2.4, r * 0.09, 3, SNOW); };
/** Where a thing in the pan lies. */
export const panOf = (x: number, y: number, r: number): Pt => [x, y - r * 1.6];

/** A fish, 100 long at 1, head to the left. */
export function fish(ctx: Ctx, x: number, y: number, s: number, turn = 0, colour: string = LEAF, dead = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); for (const [g, c] of [[5, INK], [0, colour]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(-4, 0, 46 + g, 17 + g, 0, 0, 7); ctx.fill(); poly(ctx, [[34 - g, 0], [64 + g, -19 - g], [56, 0], [64 + g, 19 + g]], c); }
  rod(ctx, [-24, -14], [-20, 14], 4, INK); if (dead) { rod(ctx, [-38, -8], [-30, 0], 3.4, INK); rod(ctx, [-30, -8], [-38, 0], 3.4, INK); } else { disc(ctx, -35, -4, 5.5, SNOW); disc(ctx, -35, -4, 2.6, INK); } for (let i = 0; i < 4; i++) rod(ctx, [-8 + i * 11, -6], [-5 + i * 11, 6], 3, i % 2 ? SNOW : MOSS); ctx.restore();
}
/** The market stall from the front, its top at `y`; `full` of its fish are still there. */
export function stall(ctx: Ctx, x: number, y: number, w: number, n: number, full = 1, floor = 250) {
  box(ctx, x - w / 2, y, w, floor - y, 0, MOSS); for (let i = 0; i < w / 60; i++) box(ctx, x - w / 2 + 10 + i * 60, y + 26, 6, floor - y - 26, 0, DEEP); box(ctx, x - w / 2 - 10, y - 8, w + 20, 26, 4, INK); box(ctx, x - w / 2 - 4, y - 4, w + 8, 12, 3, SNOW);
  for (let i = 0; i < n; i++) if (i < full * n) fish(ctx, x - w / 2 + 60 + (i * (w - 90)) / Math.max(1, n - 1), y - 18 - (i % 2) * 12, 0.8, i % 2 ? 0.1 : -0.12, i % 3 === 1 ? SNOW : LEAF);
}
/** The roof of cloth over the market. */
export function awning(ctx: Ctx, v: View, y: number) { for (let i = -14; i < 15; i++) poly(ctx, [[i * 74, y - 90], [i * 74 + 74, y - 90], [i * 74 + 74, y], [i * 74 + 37, y + 24], [i * 74, y]], i % 2 ? SNOW : MOSS); box(ctx, -wide(v), y - 98, wide(v) * 2, 14, 0, INK); }
export function sea(ctx: Ctx, v: View, y: number, t: number, colour: string = MOSS) { box(ctx, -wide(v), y, wide(v) * 2, 1300, 0, colour); const W = wide(v) * 2; for (let i = 0; i < 26; i++) { const x = ((rand(i) * W + Math.sin(t * 0.7 + i) * 16) % W) - wide(v); const q = y + 18 + (i % 6) * 24; poly(ctx, [[x - 40, q], [x, q - 6], [x + 40, q], [x, q - 1]], i % 3 ? LEAF : SNOW); } }
/** The works off the coast: two chimneys. */
export function works(ctx: Ctx, x: number, y: number, s: number, t: number) { box(ctx, x - 130 * s, y - 50 * s, 300 * s, 50 * s, 0, INK); for (const [q, h] of [[-80, 210], [10, 250]] as const) { poly(ctx, [[x + q * s, y - 40 * s], [x + (q + 7) * s, y - h * s], [x + (q + 31) * s, y - h * s], [x + (q + 38) * s, y - 40 * s]], INK); box(ctx, x + (q + 6) * s, y - (h - 22) * s, 26 * s, 14 * s, 0, SNOW); for (let i = 0; i < 4; i++) { const k = (t * 0.22 + i / 4 + q) % 1; const p = k < 0 ? k + 1 : k; disc(ctx, x + (q + 20 + p * 150) * s, y - (h + 14 + p * 60) * s, (10 + p * 26) * s, p > 0.75 ? FERN : LEAF); } } box(ctx, x + 90 * s, y - 110 * s, 60 * s, 70 * s, 0, INK); }
/** Her workshop: a wall, a window, the bench along the back. */
export function shop(ctx: Ctx, v: View, o: { wall?: string; night?: number; day?: number } = {}) {
  sky(ctx, v, o.wall ?? FERN); for (const x of [-420, 330]) { box(ctx, x - 70, -310, 180, 170, 2, INK); box(ctx, x - 62, -302, 164, 154, 0, o.night ? NIGHT : DAY); if (o.day !== undefined) disc(ctx, x - 62 + 164 * o.day, -230 - Math.sin(o.day * Math.PI) * 40, 17, o.night ? SNOW : INK); box(ctx, x + 16, -310, 8, 170, 0, INK); }
  for (let i = -7; i < 8; i++) { const x = i * 130; const k = Math.abs(i * 5) % 4; if (k === 0) box(ctx, x - 20, -90, 40, 60, 3, MOSS); else if (k === 1) for (let q = 0; q < 3; q++) rod(ctx, [x + q * 14, -96], [x + q * 14, -50 + q * 8], 6, INK); else if (k === 2) { disc(ctx, x, -72, 22, INK); disc(ctx, x, -72, 13, FERN); } }
  box(ctx, -wide(v), 206, wide(v) * 2, 1300, 0, DEEP); for (let i = -8; i < 9; i++) box(ctx, i * 150 + 20, 240 + (i & 1) * 40, 80, 6, 2, MOSS);
}
/** A lathe, seen from the side; its bed is 260 long. */
export function lathe(ctx: Ctx, x: number, y: number, s: number, run: number) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); box(ctx, -140, -90, 280, 26, 4, INK); box(ctx, -130, -66, 50, 66, 0, INK); box(ctx, 80, -66, 50, 66, 0, INK); box(ctx, -140, -170, 90, 90, 8, MOSS); box(ctx, -132, -160, 40, 16, 2, SNOW); disc(ctx, -40, -124, 28, INK); disc(ctx, -40, -124, 19, LEAF); ctx.save(); ctx.translate(-40, -124); ctx.rotate(run); box(ctx, -3, -18, 6, 36, 0, INK); ctx.restore(); box(ctx, -14, -130, 100, 12, 0, SNOW); box(ctx, 84, -146, 44, 58, 5, MOSS); disc(ctx, 138, -118, 13, INK); ctx.restore(); }
/** Sparks from the torch, as on her cover. */
export function sparks(ctx: Ctx, x: number, y: number, r: number, t: number) { const f = Math.floor(t * 14); for (let i = 0; i < 17; i++) { const a = rand(i + f * 17) * Math.PI * 2; const l = r * (0.45 + rand(i + f * 5) * 0.65); poly(ctx, [[x + Math.cos(a + 1.57) * 5, y + Math.sin(a + 1.57) * 5], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x - Math.cos(a + 1.57) * 5, y - Math.sin(a + 1.57) * 5]], SNOW); } disc(ctx, x, y, r * 0.2, SNOW); }
export function key(ctx: Ctx, x: number, y: number, s: number, turn: number, colour: string = SNOW) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); for (const [g, c] of [[4, INK], [0, colour]] as const) { box(ctx, 6 - g, -4 - g, 44 + g * 2, 8 + g * 2, 2, c); box(ctx, 34 - g, 2, 6 + g * 2, 13 + g, 1, c); box(ctx, 45 - g, 2, 6 + g * 2, 10 + g, 1, c); disc(ctx, 0, 0, 15 + g, c); } disc(ctx, 0, 0, 6, INK); ctx.restore(); }
/** Her aluminium boat with its painted eye, 330 long at 1; `inside` is drawn first and cut at the side. */
export function boat(ctx: Ctx, x: number, y: number, s: number, way: 1 | -1, inside?: () => void, colour: string = SNOW) {
  if (inside) { ctx.save(); ctx.beginPath(); ctx.rect(x - 600, y - 2000, 1200, 2000 - 30 * s); ctx.clip(); inside(); ctx.restore(); }
  ctx.save(); ctx.translate(x, y); ctx.scale(s * way, s); poly(ctx, [[-162, -54], [118, -56], [196, -86], [136, 30], [-140, 30]], INK); poly(ctx, [[-152, -44], [120, -46], [178, -68], [130, 21], [-133, 21]], colour); rod(ctx, [-146, -18], [142, -22], 5, INK); disc(ctx, 122, -24, 13, INK); disc(ctx, 122, -24, 8, SNOW); disc(ctx, 124, -24, 4.5, INK); ctx.restore();
}
/** A price as the shop shows it, on a lit tag. */
export function tag(ctx: Ctx, x: number, y: number, w: number, text: string, up: number) { box(ctx, x - w / 2 - 8, y - w * 0.22 - 8, w + 16, w * 0.44 + 16, 8, INK); box(ctx, x - w / 2, y - w * 0.22, w, w * 0.44, 4, up > 0 ? SNOW : LAMP); ctx.fillStyle = INK; ctx.font = `700 ${Math.round(w * 0.34)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 3); ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'; }
export const clockFace = (ctx: Ctx, x: number, y: number, r: number, hours: number) => { disc(ctx, x, y, r + 7, INK); disc(ctx, x, y, r, SNOW); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; disc(ctx, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, 3, INK); } for (const [len, w, turn] of [[0.5, 9, hours / 12], [0.74, 6, hours]] as const) { const a = turn * Math.PI * 2 - Math.PI / 2; rod(ctx, [x, y], [x + Math.cos(a) * r * len, y + Math.sin(a) * r * len], w, INK); } };
export const paper = (ctx: Ctx, x: number, y: number, w: number, h: number) => { box(ctx, x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 2, INK); box(ctx, x - w / 2, y - h / 2, w, h, 1, SNOW); };
/** A seat of an aeroplane from the front, `y` where its cushion is. */
export function seat(ctx: Ctx, x: number, y: number) { box(ctx, x - 92, y - 250, 184, 300, 34, INK); box(ctx, x - 82, y - 240, 164, 280, 28, MOSS); box(ctx, x - 66, y - 226, 132, 62, 14, SNOW); }
export function cushion(ctx: Ctx, x: number, y: number) { box(ctx, x - 92, y - 8, 184, 60, 18, INK); box(ctx, x - 84, y, 168, 44, 14, LEAF); for (const q of [-104, 80]) { box(ctx, x + q, y - 66, 26, 130, 9, INK); box(ctx, x + q + 5, y - 60, 16, 26, 5, SNOW); } }
/** A telephone that stands on a table and shakes while it rings. */
export function phone(ctx: Ctx, x: number, y: number, ring: number, t: number, lifted = false) { const j = ring * Math.sin(t * 60) * 4; ctx.save(); ctx.translate(x + j, y); poly(ctx, [[-44, 0], [-30, -40], [30, -40], [44, 0]], INK); disc(ctx, 0, -20, 12, SNOW); if (!lifted) { box(ctx, -48, -60, 96, 16, 8, INK); disc(ctx, -42, -50, 14, INK); disc(ctx, 42, -50, 14, INK); } ctx.restore(); }
/** A dog that is no longer there: its picture, and its basket with the ball in it. */
export function dog(ctx: Ctx, x: number, y: number) { box(ctx, x - 58, y - 52, 116, 112, 3, INK); box(ctx, x - 50, y - 44, 100, 96, 0, FERN); poly(ctx, [[x - 34, y + 52], [x - 28, y + 24], [x + 28, y + 24], [x + 34, y + 52]], SNOW); disc(ctx, x, y + 2, 28, SNOW); poly(ctx, [[x - 26, y - 14], [x - 42, y + 2], [x - 34, y + 24], [x - 20, y + 4]], INK); poly(ctx, [[x + 26, y - 14], [x + 42, y + 2], [x + 34, y + 24], [x + 20, y + 4]], INK); disc(ctx, x - 10, y - 3, 4.5, INK); disc(ctx, x + 10, y - 3, 4.5, INK); disc(ctx, x, y + 13, 7, INK); box(ctx, x - 24, y + 27, 48, 7, 2, MOSS); }
export function basket(ctx: Ctx, x: number, y: number) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y - 28, 72, 17, 0, 0, 7); ctx.fill(); ctx.fillStyle = SNOW; ctx.beginPath(); ctx.ellipse(x, y - 27, 60, 10, 0, 0, 7); ctx.fill(); disc(ctx, x + 18, y - 38, 13, INK); disc(ctx, x + 18, y - 38, 8, LEAF); poly(ctx, [[x - 72, y - 26], [x + 72, y - 26], [x + 56, y + 2], [x - 56, y + 2]], INK); for (let i = -2; i < 3; i++) rod(ctx, [x + i * 24, y - 18], [x + i * 21, y - 4], 4, FERN); }
/** Pods and beans; `k` of them are done. */
export function beans(ctx: Ctx, x: number, y: number, w: number, k: number) { for (let i = 0; i < 16; i++) if (i / 16 > k - 0.2) { const q = x - w / 2 + rand(i + 3) * w; ctx.save(); ctx.translate(q, y - 8 - rand(i) * 22); ctx.rotate(rand(i + 8) * 2 - 1); box(ctx, -26, -6, 52, 12, 6, INK); box(ctx, -22, -4, 44, 8, 4, LEAF); ctx.restore(); } }
export const bowl = (ctx: Ctx, x: number, y: number, w: number, k: number) => { for (let i = 0; i < 18 * k; i++) disc(ctx, x - w * 0.36 + ((i * 37) % 100) / 100 * w * 0.72, y - 44 - Math.floor(i / 7) * 8, 8, i % 3 ? SNOW : FERN); poly(ctx, [[x - w / 2, y - 46], [x + w / 2, y - 46], [x + w * 0.3, y], [x - w * 0.3, y]], INK); box(ctx, x - w / 2 - 3, y - 50, w + 6, 8, 3, SNOW); };
export const fly = (t: number, from: number, to: number, a: Pt, b: Pt, high = 60): Pt => { const k = ramp(t, from, to); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * high]; };
