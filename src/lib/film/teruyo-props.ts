/** The yard of Teruyo's film: the whole film is this one place, so every thing in it has one spot for eighty-one years. */
import { clamp01, clear, lerp, rand, type Pt, type View } from './engine';
import { person, type Figure } from './figures';
import { box, disc, poly, type Ctx } from './kit';

export const SNOW = '#f4efe2';
export const MID = '#a08ade';
export const DEEP = '#594884';
export const INK = '#15131c';
const SKIN = '#f0d3b4';

export type Look = Omit<Figure, 'x' | 'y' | 'h' | 'face' | 't'>;
const HER = { wide: 1, long: 1, jaw: 0.3, nose: 'small', eyes: 'round', brow: 1.3 } as const;
const MA = { wide: 1.06, long: 0.98, jaw: 0.6, nose: 'round', eyes: 'narrow', brow: 0.9 } as const;
const PA = { wide: 1.04, long: 1.06, jaw: 0.9, nose: 'long', eyes: 'narrow', brow: 1.8 } as const;
const HE = { wide: 1.14, long: 0.96, jaw: 0.8, nose: 'round', eyes: 'droop', brow: 1.7, stout: 1.16 } as const;
/** She is the one with the dots, all her life and in mourning too; he the one with the white cap; her mother wears a white kerchief. */
const hers = { skin: SKIN, robe: SNOW, trim: DEEP, pattern: 'dots' } as const;
const his = { skin: SKIN, robe: INK, trim: MID, head: 'cap', cloth: SNOW, cut: 'trousers', legs: DEEP } as const;
const mas = { skin: SKIN, robe: DEEP, trim: SNOW, pattern: 'plain', cut: 'dress' } as const;
export const LOOKS = {
  small: { ...hers, head: 'bob', hair: INK, cut: 'dress', grown: 0.1, look: HER },
  girl: { ...hers, head: 'bob', hair: INK, cut: 'dress', grown: 0.35, look: HER },
  teen: { ...hers, head: 'tail', hair: INK, cut: 'dress', grown: 0.85, look: HER },
  her: { ...hers, head: 'bob', hair: INK, cut: 'dress', look: HER },
  mid: { ...hers, head: 'bun', hair: '#3a3446', cut: 'trousers', legs: DEEP, look: { ...HER, lines: 0.4 } },
  late: { ...hers, head: 'bun', hair: '#8d86a0', cut: 'trousers', legs: DEEP, look: { ...HER, lines: 0.8 } },
  old: { ...hers, head: 'bun', hair: '#cfc8da', cut: 'trousers', legs: DEEP, look: { ...HER, lines: 1 } },
  ma: { ...mas, head: 'wrap', cloth: SNOW, hair: INK, look: MA },
  maMid: { ...mas, head: 'wrap', cloth: SNOW, hair: '#4a4458', look: { ...MA, lines: 0.5 } },
  maOld: { ...mas, head: 'wrap', cloth: SNOW, hair: '#d6d0de', look: { ...MA, lines: 1 } },
  pa: { skin: SKIN, robe: MID, trim: INK, head: 'short', hair: INK, cut: 'trousers', legs: INK, look: PA },
  paOld: { skin: SKIN, robe: MID, trim: INK, head: 'short', hair: '#9a92ab', cut: 'trousers', legs: INK, look: { ...PA, lines: 0.8 } },
  gramp: { skin: SKIN, robe: INK, trim: SNOW, head: 'grey', hair: SNOW, cut: 'trousers', legs: DEEP, look: { ...PA, lines: 1, beard: 'moustache' } },
  midwife: { skin: SKIN, robe: SNOW, trim: INK, head: 'bun', hair: INK, cut: 'dress', look: { ...MA, lines: 0.6 } },
  doctor: { skin: SKIN, robe: INK, trim: SNOW, head: 'bowler', cloth: INK, hair: INK, cut: 'trousers', legs: INK, look: { wide: 0.94, long: 1.1, nose: 'hook', eyes: 'dot', brow: 1, glasses: INK } },
  he: { ...his, hair: INK, look: HE },
  heLate: { ...his, hair: '#8d86a0', look: { ...HE, lines: 0.7 } },
  heOld: { ...his, hair: SNOW, look: { ...HE, lines: 1 } },
  angler: { skin: SKIN, robe: DEEP, trim: SNOW, head: 'hat', cloth: MID, hair: INK, cut: 'trousers', legs: INK, look: { ...PA, wide: 1.1, stout: 1.1 } },
  son: { skin: SKIN, robe: MID, trim: INK, head: 'short', hair: INK, cut: 'trousers', legs: INK, grown: 0.6, look: { ...HER, brow: 1.8 } },
  boy: { skin: SKIN, robe: MID, trim: INK, head: 'short', hair: INK, cut: 'trousers', legs: INK, grown: 0.9, look: { ...HER, brow: 1.6 } },
  wire: { skin: SKIN, robe: MID, trim: INK, head: 'cap', cloth: SNOW, hair: INK, cut: 'trousers', legs: DEEP, look: { ...PA, brow: 1.2 } },
} as const satisfies Record<string, Look>;

/** Old people of the island, each a little other than the last. */
export const elder = (i: number): Look => ({ skin: SKIN, robe: INK, trim: SNOW, head: (['bun', 'grey', 'grey', 'bun', 'flat'] as const)[i % 5]!, hair: '#d6d0de', cloth: MID, cut: i % 5 === 0 || i % 5 === 3 ? 'dress' : 'trousers', legs: INK, look: { wide: 0.94 + rand(i) * 0.18, long: 0.94 + rand(i + 9) * 0.16, jaw: rand(i + 3), nose: (['small', 'long', 'round', 'hook'] as const)[i % 4]!, eyes: 'narrow', brow: 1 + rand(i + 5), lines: 1, stout: 0.92 + rand(i + 7) * 0.25 } });

/** Where things stand. */
export const ROD = -150;
export const SEA_AT = -40;
export const WALL = 112;
export const FLOOR = 186;
export const PHONE = 372;
export const PIER = -96;
export const LIGHT = { x: -418, y: -150 } as const;
export const POLE = -205;
/** The place of the n-th futon, from the house outward. */
export const place = (n: number) => 72 - n * 84;

export const rod = (ctx: Ctx, a: Pt, b: Pt, w: number, colour: string) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
};
const edge = (v: View) => v.hw + 460;

/** Forty houses stand for the hundred and twenty; each has the place in the row in which its light goes out. */
const HOMES = Array.from({ length: 40 }, (_, i) => ({ x: -372 + ((i * 0.618034) % 1) * 620 - (i % 5 === 4 ? 420 : 0), y: 66 + (i % 3) * 17, w: 30 + rand(i) * 15, turn: rand(i * 3.7 + 1) })).toSorted((a, b) => a.y - b.y);
const ORDER = HOMES.map((h, i) => [h.turn, i] as const).toSorted((a, b) => a[0] - b[0]).map(([, i]) => i);
const rank = (i: number) => ORDER.indexOf(i);
/** How many of the forty are lived in, by her age. */
const LIVED: readonly Pt[] = [[0, 38], [6, 40], [8, 36], [15, 30], [24, 24], [36, 20], [45, 17], [60, 13], [66, 11], [70, 9], [74, 7], [80, 4], [81, 4]];
export function lived(age: number): number {
  const i = Math.max(1, LIVED.findIndex(([a]) => a >= age));
  const [a, b] = [LIVED[i - 1]!, LIVED[i]!];
  return Math.round(lerp(a[1], b[1], clamp01((age - a[0]) / (b[0] - a[0]))));
}

export interface Yard {
  /** Homes that are lived in. */
  homes: number;
  /** 0 full day, 1 night. */
  night: number;
  /** The lighthouse stands; it still shines. */
  tower: boolean;
  wire: boolean;
  /** Her father's boat. */
  boat: boolean;
  /** The guests' lavatory: nothing, a flag for a door, or a door. */
  hut?: 'flag' | 'door';
  /** Snow lies, or grass stands. */
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  /** Whether somebody in the house has the lamp on. */
  lamp: boolean;
  bare?: number;
}

const ship = (ctx: Ctx, x: number, y: number, s: number, face: 1 | -1, lit = false) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * face, s);
  poly(ctx, [[-60, -14], [66, -18], [50, 8], [-52, 8]], SNOW);
  box(ctx, -34, -36, 52, 24, 2, SNOW);
  box(ctx, -56, -3, 108, 6, 0, INK);
  for (const q of [-26, -10, 6]) box(ctx, q, -30, 9, 9, 0, lit ? SNOW : INK);
  rod(ctx, [-6, -36], [-6, -62], 4, INK);
  ctx.restore();
};
export { ship };
/** The father's small boat with one mast. */
const dinghy = (ctx: Ctx, x: number, y: number) => {
  poly(ctx, [[x - 34, y - 9], [x + 40, y - 14], [x + 28, y + 6], [x - 28, y + 6]], INK);
  box(ctx, x - 14, y - 24, 20, 14, 1, SNOW);
  rod(ctx, [x + 14, y - 12], [x + 14, y - 46], 3, INK);
};

/** Everything behind the washing. */
export function far(ctx: Ctx, v: View, yard: Yard, t: number): void {
  const X = edge(v);
  box(ctx, -X, SEA_AT, X * 2, 170, 0, DEEP);
  for (let i = 0; i < 34; i++) {
    const x = -X + ((rand(i) * X * 2 + t * (4 + rand(i + 2) * 6)) % (X * 2));
    const y = SEA_AT + 8 + rand(i + 7) * 92;
    rod(ctx, [x, y], [x + 16 + (y - SEA_AT) * 0.4, y], 2.4, i % 3 ? MID : SNOW);
  }
  // The cape in the north, and what stands on it.
  poly(ctx, [[-X, -128], [-560, -96], [-470, -64], [-386, -58], [-346, SEA_AT + 4], [-X, SEA_AT + 4]], INK);
  if (yard.tower) {
    poly(ctx, [[LIGHT.x - 14, -58], [LIGHT.x - 9, -146], [LIGHT.x + 9, -146], [LIGHT.x + 14, -58]], SNOW);
    box(ctx, LIGHT.x - 14, -152, 28, 7, 1, INK);
    box(ctx, LIGHT.x - 8, -170, 16, 19, 2, SNOW);
    poly(ctx, [[LIGHT.x - 12, -169], [LIGHT.x, -182], [LIGHT.x + 12, -169]], INK);
  } else box(ctx, LIGHT.x - 17, -64, 34, 8, 1, SNOW);
  box(ctx, PIER - 12, 48, 22, 40, 0, SNOW);
  box(ctx, PIER - 74, 48, 86, 9, 0, SNOW);
  // The hill with the village; on a wide screen it goes on to the left.
  poly(ctx, [[-X, -40], [-620, 10], [-470, 40], [-330, 62], [-210, 78], [120, 76], [X, 60], [X, 150], [-X, 150]], MID);
  HOMES.forEach((h, i) => {
    const on = rank(i) < yard.homes;
    const y = h.x < -420 ? h.y - (-420 - h.x) * 0.12 : h.y;
    if (!on) {
      // Nobody in it: the green has it.
      poly(ctx, [[h.x - h.w * 0.6, y], [h.x - h.w * 0.42, y - 13], [h.x - 4, y - 20], [h.x + h.w * 0.44, y - 11], [h.x + h.w * 0.6, y]], DEEP);
      return;
    }
    box(ctx, h.x - h.w / 2, y - 16, h.w, 18, 0, SNOW);
    poly(ctx, [[h.x - h.w * 0.64, y - 14], [h.x - h.w * 0.4, y - 30], [h.x + h.w * 0.4, y - 30], [h.x + h.w * 0.64, y - 14]], INK);
    box(ctx, h.x - 6, y - 10, 10, 8, 0, INK);
  });
  if (yard.boat) dinghy(ctx, 6, 74 + Math.sin(t * 1.3) * 1.6);
}

const GROUND = { spring: '#cfc3e8', summer: '#a896d4', autumn: '#c9bce2', winter: '#efeaf0' } as const;
export const skyOf = (s: Yard['season']) => ({ spring: '#c3b6ea', summer: '#b19fe6', autumn: '#d8cdea', winter: '#a99bcb' })[s];

/** The yard itself and the house, whose open side shows the telephone. */
export function near(ctx: Ctx, v: View, yard: Yard, t: number): void {
  const X = edge(v);
  box(ctx, -X, WALL + 20, X * 2, 1300, 0, GROUND[yard.season]);
  // A low wall of stones; the gap is the way down to the harbour.
  for (const [a, b] of [[-X, -372], [-286, 210]] as const) {
    box(ctx, a, WALL, b - a, 30, 2, INK);
    for (let x = a + 4, i = 0; x < b - 10; i++) {
      const w = Math.min(22 + rand(i + a) * 22, b - x - 4);
      box(ctx, x, WALL + 3 + (i % 2) * 2, w, 11, 3, MID);
      box(ctx, x - 6 < a ? a + 2 : x - 6, WALL + 17, w, 10, 3, i % 3 ? DEEP : MID);
      x += w + 4;
    }
  }
  // Stepping stones to the gap.
  for (const [x, y, w] of [[150, 290, 60], [58, 306, 52], [-36, 300, 56], [-130, 286, 50], [-220, 254, 46], [-292, 214, 40], [-326, 174, 34]] as const) {
    ctx.fillStyle = DEEP;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, w / 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const blades = yard.season === 'summer' ? 90 : yard.season === 'winter' ? 0 : 34;
  for (let i = 0; i < blades; i++) {
    const x = -X + rand(i) * X * 2;
    const y = 320 + rand(i + 50) * 300;
    for (const q of [-5, 0, 5]) rod(ctx, [x, y], [x + q + Math.sin(t * 1.2 + x) * 2, y - 11 - rand(i + q) * 8], 2.6, DEEP);
  }
  if (yard.wire) {
    rod(ctx, [POLE, WALL + 4], [POLE, -330], 9, INK);
    rod(ctx, [POLE - 26, -308], [POLE + 26, -308], 6, INK);
  }
}

export function house(ctx: Ctx, v: View, yard: Yard): void {
  const X = edge(v);
  const back = yard.night > 0.5 && yard.lamp ? SNOW : MID;
  box(ctx, 190, -196, X, 400, 0, INK);
  box(ctx, 214, -140, 300, FLOOR + 140, 0, back);
  // Behind the open side: paper doors, a shelf, the stand with the telephone.
  box(ctx, 214, -140, 300, 26, 0, DEEP);
  for (const x of [452, 482]) box(ctx, x, -114, 4, FLOOR + 114, 0, DEEP);
  box(ctx, PHONE - 30, 92, 60, 7, 0, INK);
  for (const x of [PHONE - 26, PHONE + 20]) box(ctx, x, 96, 6, FLOOR - 96, 0, INK);
  // Wide screens: the shutters of the next room.
  for (let x = 530, i = 0; x < X; x += 92, i++) {
    box(ctx, x, -140, 84, FLOOR + 140, 0, i % 2 ? DEEP : '#6d5a9c');
    for (const y of [-90, 0, 90]) box(ctx, x, y, 84, 4, 0, INK);
  }
  box(ctx, 176, FLOOR, X, 16, 0, SNOW);
  for (let x = 196; x < X; x += 168) box(ctx, x, FLOOR + 16, 12, 40, 0, INK);
  box(ctx, 176, FLOOR + 16, X, 9, 0, INK);
  box(ctx, 206, -190, 12, FLOOR + 190, 0, SNOW);
  // The step.
  box(ctx, 150, 238, 74, 20, 4, DEEP);
  // The roof; the storm takes the half toward the sea.
  const holes = yard.bare ?? 0;
  poly(ctx, [[104, -176], [260, -318], [X, -318], [X, -176]], INK);
  for (let r = 0; r < 6; r++) {
    const y = -186 - r * 24;
    const x0 = 122 + r * 26;
    for (let x = x0, i = 0; x < X; x += 31, i++) {
      if (holes && x < 470 && rand(i * 7 + r) < holes) continue;
      box(ctx, x, y - 9, 26, 13, 5, r % 2 ? DEEP : '#6d5a9c');
    }
  }
  if (yard.wire) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    for (const q of [-24, 24]) {
      ctx.beginPath();
      ctx.moveTo(POLE + q, -308);
      ctx.quadraticCurveTo(0, -218 + q * 0.4, 236, -262);
      ctx.moveTo(POLE + q, -308);
      ctx.quadraticCurveTo(-480, -240 + q * 0.4, -X, -330);
      ctx.stroke();
    }
  }
  if (yard.hut) {
    box(ctx, 98, 34, 74, 200, 0, INK);
    box(ctx, 105, 44, 60, 188, 0, SNOW);
    poly(ctx, [[88, 38], [100, 16], [178, 16], [184, 38]], DEEP);
    // The pipe that every such little house has.
    box(ctx, 160, -52, 8, 74, 0, INK); box(ctx, 152, -62, 24, 12, 5, SNOW);
    if (yard.hut === 'door') {
      box(ctx, 108, 52, 54, 180, 0, DEEP);
      disc(ctx, 154, 146, 4, SNOW);
      box(ctx, 126, 72, 18, 18, 0, SNOW);
    }
  }
}
/** The flag of a big catch, hung where the door of the lavatory should be. */
export function flag(ctx: Ctx, t: number, lift = 0): void {
  ctx.save();
  ctx.translate(135, 50);
  ctx.beginPath();
  ctx.moveTo(-31, 0);
  ctx.lineTo(31, 0);
  ctx.quadraticCurveTo(34 + Math.sin(t * 2) * 5, 80, 29 + lift * 46, 152 - lift * 40);
  ctx.quadraticCurveTo(0, 160 + Math.sin(t * 2.4) * 5 - lift * 30, -31, 154);
  ctx.closePath();
  ctx.fillStyle = MID;
  ctx.fill();
  ctx.clip();
  disc(ctx, 0, 36, 24, SNOW);
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = i % 2 ? SNOW : INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let x = -40; x <= 40; x += 4) ctx.lineTo(x, 116 + i * 10 + Math.sin(x * 0.16 + i + t * 2) * 5);
    ctx.stroke();
  }
  // A fish leaps over the waves.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(0, 84, 24, 11, -0.5, 0, Math.PI * 2);
  ctx.fill();
  poly(ctx, [[-16, 92], [-32, 88], [-24, 108]], INK);
  disc(ctx, 12, 76, 3, SNOW);
  ctx.restore();
}

/** A shed at the left edge, always there. */
export function shed(ctx: Ctx): void {
  box(ctx, -560, 24, 142, 210, 0, DEEP);
  for (let x = -552; x < -420; x += 22) box(ctx, x, 30, 4, 200, 0, INK);
  poly(ctx, [[-584, 32], [-556, -2], [-412, 8], [-398, 38]], INK);
}

/** The telephone shakes when it rings. */
export function phone(ctx: Ctx, t: number, ringing: boolean, off = false): void {
  const s = ringing ? Math.sin(t * 70) * 2.4 : 0;
  ctx.save();
  ctx.translate(PHONE + s, 92);
  poly(ctx, [[-23, 0], [-16, -21], [16, -21], [23, 0]], INK);
  disc(ctx, 0, -9, 7.5, SNOW);
  if (!off) box(ctx, -25, -33 - Math.abs(s), 50, 10, 5, INK);
  ctx.restore();
  if (!ringing) return;
  for (const side of [-1, 1]) for (const r of [44, 62, 80]) {
    ctx.strokeStyle = SNOW;
    ctx.lineWidth = 6;
    ctx.beginPath();
    const k = ((t * 3 + r / 50) % 1) * 7;
    ctx.arc(PHONE, 72, r + k, side < 0 ? Math.PI - 0.5 : -0.5, side < 0 ? Math.PI + 0.5 : 0.5);
    ctx.stroke();
  }
}
/** The handset at an ear. */
export const handset = (ctx: Ctx, x: number, y: number, a = -1.1) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  box(ctx, -22, -5, 44, 10, 5, INK);
  box(ctx, -24, -5, 13, 17, 5, INK);
  box(ctx, 11, -5, 13, 17, 5, INK);
  ctx.restore();
};

const PATTERNS = [[INK, 'stripe'], [MID, 'wave'], [DEEP, 'check'], [INK, 'spot'], [DEEP, 'stripe'], [MID, 'check'], [DEEP, 'wave']] as const;
/** Whose is whose: the cloth belongs to one person and is never lent. The last ones are for guests. */
export const CLOTH = { ma: 0, pa: 1, gramp: 2, her: 3, guest: 4, he: 5, other: 6 } as const;
/** One futon over the rod: each has its own cloth and keeps it. `k` 0–1 how much of it hangs, `wind` how it goes out. */
export function futon(ctx: Ctx, i: number, x: number, t: number, k = 1, wind = 0.12): void {
  if (k <= 0) return;
  const h = 158 * k;
  const w = 74;
  const out = Math.sin(t * 1.5 + i * 1.7) * 5 * (1 + wind * 4) + wind * -34;
  const [colour, kind] = PATTERNS[i]!;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, ROD - 7);
  ctx.lineTo(x + w / 2, ROD - 7);
  ctx.quadraticCurveTo(x + w / 2 + out * 0.2, ROD + h * 0.5, x + w / 2 + out, ROD + h);
  ctx.lineTo(x - w / 2 + out, ROD + h + 2);
  ctx.quadraticCurveTo(x - w / 2 + out * 0.2, ROD + h * 0.5, x - w / 2, ROD - 7);
  ctx.closePath();
  ctx.fillStyle = SNOW;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  if (kind === 'stripe') for (let q = -30; q <= 40; q += 17) rod(ctx, [x + q, ROD - 9], [x + q + out, ROD + h + 6], 6, colour);
  if (kind === 'wave') for (let y = 12; y < 170; y += 24) { ctx.lineWidth = 7; ctx.beginPath(); for (let q = -46; q <= 60; q += 5) ctx.lineTo(x + q, ROD + y + Math.sin(q * 0.19) * 6); ctx.stroke(); }
  if (kind === 'check') for (let y = 0; y < 170; y += 26) for (let q = -40; q < 60; q += 26) if ((y + q + 40) % 52 === 0) box(ctx, x + q, ROD + y, 26, 26, 0, colour);
  if (kind === 'spot') for (let y = 14; y < 170; y += 25) for (let q = -34; q < 50; q += 25) disc(ctx, x + q + (y % 50 > 24 ? 12 : 0), ROD + y, 6.5, colour);
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}
/** Folded over somebody's arms. */
export function folded(ctx: Ctx, i: number, x: number, y: number, s = 1): void {
  const [colour, kind] = PATTERNS[i]!;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const [q, w] of [[18, 92], [0, 96], [-18, 88]] as const) {
    box(ctx, -w / 2, q - 10, w, 20, 9, INK);
    box(ctx, -w / 2 + 3, q - 7, w - 6, 14, 7, SNOW);
    for (let z = -w / 2 + 12; z < w / 2 - 6; z += 17) if (kind === 'spot') disc(ctx, z + 3, q, 5, colour); else box(ctx, z, q - 7, kind === 'check' ? 9 : 5, kind === 'check' && z % 2 ? 7 : 14, 0, colour);
  }
  ctx.restore();
}

export function bag(ctx: Ctx, x: number, y: number, s = 1): void {
  box(ctx, x - 26 * s, y, 52 * s, 38 * s, 4, INK);
  box(ctx, x - 21 * s, y + 5 * s, 42 * s, 28 * s, 2, DEEP);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.arc(x, y, 10 * s, Math.PI, 0);
  ctx.stroke();
}
export const boot = (ctx: Ctx, x: number, y: number, face: 1 | -1 = -1, lying = false) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);
  if (lying) ctx.rotate(-1.45);
  poly(ctx, [[-11, -52], [11, -52], [12, -14], [30, -9], [32, 0], [-12, 0]], INK);
  box(ctx, -11, -52, 22, 7, 0, SNOW);
  ctx.restore();
};

/** The night over everything, and what shines in it. */
export function dark(ctx: Ctx, v: View, yard: Yard, t: number, beam = true): void {
  const n = yard.night;
  if (n <= 0.01) return;
  const X = edge(v);
  ctx.fillStyle = clear('#0d0b16', 0.86 * n);
  ctx.fillRect(-X, -v.hh - 460, X * 2, v.hh * 2 + 920);
  const lit = clamp01(n * 2 - 1);
  if (lit <= 0) return;
  ctx.save();
  ctx.globalAlpha *= lit;
  for (let i = 0; i < 46; i++) disc(ctx, -X + rand(i) * X * 2, -v.hh - 60 + rand(i + 70) * (v.hh - 130), 1.8 + rand(i + 4) * 1.6, SNOW);
  HOMES.forEach((h, i) => {
    if (rank(i) >= yard.homes) return;
    const y = h.x < -420 ? h.y - (-420 - h.x) * 0.12 : h.y;
    box(ctx, h.x - 9, y - 14, 18, 13, 0, SNOW);
  });
  if (yard.tower && beam) {
    // Once round in the time a night takes here.
    const a = t * 1.9;
    const s = Math.cos(a);
    const l = 1700 * s;
    const w = 30 + 170 * Math.abs(s);
    poly(ctx, [[LIGHT.x, LIGHT.y - 14], [LIGHT.x + l, LIGHT.y - 14 - w], [LIGHT.x + l, LIGHT.y - 6 + w * 0.7]], clear(SNOW, 0.75));
    disc(ctx, LIGHT.x, LIGHT.y - 11, 13 + 8 * Math.max(0, Math.sin(a)), SNOW);
  }
  ctx.restore();
}

/** Somebody in the yard. */
export const who = (ctx: Ctx, look: Look, f: Partial<Figure> & Pick<Figure, 'x' | 'y' | 't' | 'face'>) => person(ctx, { h: 290, ...look, ...f } as Figure);

/** The striped cloth of a funeral, along the open side of the house. */
export function mourning(ctx: Ctx): void {
  for (let x = 214, i = 0; x < 484; x += 27, i++) box(ctx, x, -140, 27, 62, 0, i % 2 ? SNOW : INK);
  for (const x of [196, 494]) { rod(ctx, [x, -120], [x, -78], 4, INK); box(ctx, x - 17, -80, 34, 62, 14, SNOW); box(ctx, x - 14, -86, 28, 8, 1, INK); box(ctx, x - 14, -22, 28, 8, 1, INK); rod(ctx, [x, -66], [x, -34], 6, INK); }
}
/** Her bed at the end, laid beside the telephone: her face to the yard, her own cloth over her. `up` 0–1 lifts the hand. */
export function bed(ctx: Ctx, t: number, up: number): void {
  const y = FLOOR;
  box(ctx, 226, y - 22, 236, 22, 8, INK); box(ctx, 230, y - 18, 228, 15, 6, SNOW);
  box(ctx, 230, y - 40, 62, 24, 11, INK); box(ctx, 234, y - 36, 54, 16, 8, SNOW);
  const breath = Math.sin(t * 1.5) * 1.5;
  // The arm comes from under the cover: two fingers go up as well.
  rod(ctx, [308, y - 48], [lerp(312, 296, up), lerp(y - 50, y - 118, up)], 15, INK); rod(ctx, [308, y - 48], [lerp(312, 296, up), lerp(y - 50, y - 116, up)], 9, SKIN);
  if (up > 0.5) for (const q of [-6, 6]) rod(ctx, [296, y - 116], [296 + q, y - 138], 5, SNOW);
  disc(ctx, 240, y - 70, 12, INK); disc(ctx, 240, y - 70, 9, '#cfc8da');
  disc(ctx, 262, y - 58, 27, INK); disc(ctx, 262, y - 58, 24, '#cfc8da');
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(266, y - 53, 19, 19, 0, 0, Math.PI * 2); ctx.fill();
  const open = up > 0.05;
  for (const q of [257, 274]) if (open) disc(ctx, q, y - 56, 2.8, INK); else rod(ctx, [q - 4, y - 55], [q + 4, y - 55], 2.6, INK);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(266, y - 47, 6, 0.3, Math.PI - 0.3); ctx.stroke();
  box(ctx, 286, y - 62 - breath, 174, 54 + breath, 20, INK);
  ctx.save(); ctx.beginPath(); ctx.roundRect(290, y - 58 - breath, 166, 46 + breath, 17); ctx.clip();
  box(ctx, 290, y - 60 - breath, 166, 60, 0, SNOW);
  for (let i = 0; i < 24; i++) disc(ctx, 304 + (i % 8) * 21 + (Math.floor(i / 8) % 2) * 10, y - 49 - breath + Math.floor(i / 8) * 16, 5, INK);
  ctx.restore();
}
