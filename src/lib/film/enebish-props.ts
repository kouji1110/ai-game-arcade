/** People and things of Enebish's film. Everything stands on y = 0 of its own scene; up is negative. */
import { clamp01, lerp, rand, type Pt } from './engine';
import { person, type Figure } from './figures';
import { TAU, box, disc, poly, type Ctx } from './kit';

export const SNOW = '#f4efe2';
export const MID = '#dd9144';
export const DEEP = '#3a4c70';
export const INK = '#15131c';
const SKIN = '#ecc39a';

export type Look = Omit<Figure, 'x' | 'y' | 'h' | 'face' | 't'>;
const HER = { wide: 1.04, long: 0.98, jaw: 0.4, nose: 'small', eyes: 'narrow', brow: 1.2 } as const;
const PA = { wide: 1.08, long: 1.04, jaw: 0.9, nose: 'round', eyes: 'narrow', brow: 1.7 } as const;
const GRAN = { wide: 1.08, long: 0.94, jaw: 0.5, nose: 'hook', eyes: 'droop', brow: 0.8, lines: 1 } as const;
const TEM = { wide: 1.16, long: 1, jaw: 1, nose: 'round', eyes: 'dot', brow: 2, stout: 1.22 } as const;
/** She is the one in white, all her life; her father the one with the flat cap, in the blue of the truck; her grandmother has the white kerchief; Temujin is the broad one with the beard. */
const hers = { skin: SKIN, robe: SNOW, trim: DEEP, cut: 'trousers', legs: INK } as const;
const pas = { skin: SKIN, robe: DEEP, trim: SNOW, head: 'flat', cloth: SNOW, cut: 'trousers', legs: INK } as const;
const tems = { skin: SKIN, robe: MID, trim: INK, head: 'short', cut: 'trousers', legs: DEEP } as const;
export const LOOKS = {
  tiny: { ...hers, head: 'puffs', hair: INK, grown: 0.1, look: HER },
  girl: { ...hers, head: 'puffs', hair: INK, grown: 0.35, look: HER },
  teen: { ...hers, head: 'tail', hair: INK, grown: 0.85, look: HER },
  her: { ...hers, head: 'tail', hair: INK, look: HER },
  mid: { ...hers, head: 'tail', hair: '#3c3a44', look: { ...HER, lines: 0.4 } },
  late: { ...hers, head: 'bun', hair: '#8a8790', look: { ...HER, lines: 0.8 } },
  old: { ...hers, head: 'bun', hair: '#d8d4cc', look: { ...HER, lines: 1 } },
  pa: { ...pas, hair: INK, look: PA },
  paMid: { ...pas, hair: '#6c6a74', look: { ...PA, lines: 0.5 } },
  paOld: { ...pas, hair: '#d8d4cc', look: { ...PA, lines: 1, beard: 'moustache' } },
  gran: { skin: SKIN, robe: MID, trim: INK, pattern: 'bands', cut: 'robe', head: 'wrap', cloth: SNOW, hair: '#d8d4cc', look: GRAN },
  ma: { skin: SKIN, robe: INK, trim: MID, pattern: 'plain', cut: 'dress', head: 'bun', hair: '#3c3a44', look: { ...HER, wide: 0.96, lines: 0.6 } },
  maOld: { skin: SKIN, robe: INK, trim: MID, pattern: 'plain', cut: 'dress', head: 'bun', hair: '#d8d4cc', look: { ...HER, wide: 0.96, lines: 1 } },
  bayar: { skin: SKIN, robe: INK, trim: SNOW, head: 'short', hair: INK, cut: 'trousers', legs: DEEP, look: { wide: 0.94, long: 1.08, nose: 'long', eyes: 'dot', brow: 1, glasses: INK } },
  bayarOld: { skin: SKIN, robe: INK, trim: SNOW, head: 'grey', hair: '#d8d4cc', cut: 'trousers', legs: DEEP, look: { wide: 0.94, long: 1.08, nose: 'long', eyes: 'dot', brow: 1, glasses: INK, lines: 0.8 } },
  tem: { ...tems, hair: INK, look: { ...TEM, beard: 'full' } },
  temOld: { ...tems, hair: '#d8d4cc', look: { ...TEM, beard: 'full', lines: 1, stout: 1.62 } },
  boy: { skin: SKIN, robe: MID, trim: SNOW, head: 'cap', cloth: INK, hair: INK, cut: 'trousers', legs: INK, grown: 0.9, look: { ...PA, brow: 1.2 } },
  saran: { skin: SKIN, robe: MID, trim: SNOW, head: 'bob', hair: INK, cut: 'dress', grown: 0.15, look: HER },
  clerk: { skin: SKIN, robe: INK, trim: SNOW, head: 'cap', cloth: DEEP, hair: INK, cut: 'trousers', legs: INK, look: { wide: 0.94, long: 1.1, nose: 'long', eyes: 'dot', brow: 1, glasses: INK } },
  man: { skin: SKIN, robe: MID, trim: INK, head: 'hat', cloth: INK, hair: INK, cut: 'trousers', legs: DEEP, look: { ...PA, wide: 1, nose: 'hook' } },
  woman: { skin: SKIN, robe: INK, trim: MID, pattern: 'bands', cut: 'dress', head: 'wrap', cloth: MID, hair: INK, look: { ...HER, nose: 'long' } },
  herder: { skin: SKIN, robe: INK, trim: MID, pattern: 'plain', cut: 'robe', head: 'hat', cloth: MID, hair: INK, look: { ...PA, nose: 'hook', lines: 0.5 } },
} as const satisfies Record<string, Look>;
/** One of the many who come along, each a little other than the last. */
export const other = (i: number): Look => ({ ...[LOOKS.man, LOOKS.woman, LOOKS.bayarOld, LOOKS.boy, LOOKS.herder][i % 5]!, look: { wide: 0.94 + rand(i) * 0.18, long: 0.94 + rand(i + 9) * 0.14, jaw: rand(i + 3), nose: (['long', 'round', 'hook'] as const)[i % 3]!, eyes: 'narrow', brow: 1 + rand(i + 5) } });
let back: CanvasRenderingContext2D | null | undefined;
/**
 * Somebody with a black contour cut round them. Two viewers saw heads and feet without bodies: orange clothes before an orange sky,
 * her white ones before a white one. The figure is stamped in black a little to every side, and painted over that.
 */
export function who(ctx: Ctx, look: Look, f: Partial<Figure> & Pick<Figure, 'x' | 'y' | 't' | 'face'>): void {
  const figure = { h: 270, ...look, ...f } as Figure;
  if (typeof document !== 'undefined') {
    back ??= document.createElement('canvas').getContext('2d');
    const m = ctx.getTransform();
    // Less than half as fine as the picture is enough for a contour; who is out of sight gets none.
    const k = Math.hypot(m.a, m.b) / 2.5;
    const sx = m.a * figure.x + m.c * figure.y + m.e;
    const [w, h] = [Math.ceil(figure.h * 1.5 * k), Math.ceil(figure.h * 1.6 * k)];
    if (back && w > 0 && h > 0 && sx > -w * 2 && sx < ctx.canvas.width + w * 2) {
      if (back.canvas.width < w || back.canvas.height < h) [back.canvas.width, back.canvas.height] = [Math.max(w, back.canvas.width), Math.max(h, back.canvas.height)];
      back.setTransform(1, 0, 0, 1, 0, 0);
      back.globalCompositeOperation = 'source-over';
      back.clearRect(0, 0, w, h);
      back.setTransform(k, 0, 0, k, w / 2, h * 0.8);
      person(back, { ...figure, x: 0, y: 0, lying: true, hold: undefined });
      back.setTransform(1, 0, 0, 1, 0, 0);
      back.globalCompositeOperation = 'source-in';
      back.fillStyle = INK;
      back.fillRect(0, 0, w, h);
      const edge = 5;
      for (let i = 0; i < 4; i++) ctx.drawImage(back.canvas, 0, 0, w, h, figure.x - w / 2 / k + Math.cos((i + 0.5) * TAU / 4) * edge, figure.y - (h * 0.8) / k + Math.sin((i + 0.5) * TAU / 4) * edge, w / k, h / k);
    }
  }
  person(ctx, figure);
}

export const rod = (ctx: Ctx, a: Pt, b: Pt, w: number, colour: string) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
};
/** Draws with the origin at a point, turned by `turn`. */
export const at = (ctx: Ctx, x: number, y: number, turn: number, draw: () => void, s = 1) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(s, s);
  draw();
  ctx.restore();
};

/** The four wheels of the truck: right front, right rear, left front (blue), left rear (the father's share). `x` is any other wheel. */
export type Wheel = 'rf' | 'rb' | 'lf' | 'lb' | 'x';
export const R = 56;
const HUB: Readonly<Record<Wheel, readonly [string, string]>> = { lb: [SNOW, INK], rf: [SNOW, MID], lf: [DEEP, SNOW], rb: [MID, SNOW], x: [INK, MID] };
/** A wheel that stands on y; `turn` in radians. */
export function wheel(ctx: Ctx, id: Wheel, x: number, y: number, turn = 0, r = R): void {
  const [hub, nut] = HUB[id];
  at(ctx, x, y - r, turn, () => {
    disc(ctx, 0, 0, r, INK);
    for (let i = 0; i < 14; i++) at(ctx, 0, 0, (i / 14) * TAU, () => box(ctx, r * 0.79, -r * 0.085, r * 0.14, r * 0.17, 1, SNOW));
    disc(ctx, 0, 0, r * 0.64, SNOW);
    disc(ctx, 0, 0, r * 0.58, id === 'lb' || id === 'rf' ? INK : SNOW);
    // The blue one is blue to the tyre: it is looked for from far away.
    disc(ctx, 0, 0, r * (id === 'lf' ? 0.68 : 0.52), hub);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; disc(ctx, Math.cos(a) * r * 0.33, Math.sin(a) * r * 0.33, r * (id === 'rf' ? 0.13 : 0.08), nut); }
    disc(ctx, 0, 0, r * 0.13, nut);
    if (id === 'x') { rod(ctx, [-r * 0.5, 0], [r * 0.5, 0], r * 0.07, MID); }
  });
}
export const rolled = (x: number, r = R) => x / r;

const stones = (ctx: Ctx, x: number, y: number, far = false) => {
  const c = far ? DEEP : MID;
  for (const [a, b, w, h] of [[-34, 0, 38, 26], [6, 0, 36, 24], [-16, -25, 40, 24], [-12, -48, 32, 20]] as const) { box(ctx, x + a - 3, y + b - h - 3, w + 6, h + 5, 9, INK); box(ctx, x + a, y + b - h, w, h - 2, 8, c); }
};
export interface Lorry {
  /** What is at each corner: a wheel, stones, or nothing. */
  on: Readonly<Partial<Record<Wheel, 'stones' | 'none'>>>;
  turn?: number;
  tilt?: number;
  up?: number;
  paint?: string;
  plain?: boolean;
  /** On the load, behind the boards. */
  load?: () => void;
  /** Behind the window of the cab. */
  inside?: () => void;
  night?: boolean;
}
/** Where the near rear and the near front wheel stand, from the middle of the truck; those of the other side are seen past them. */
export const AXLES = [-168, 176] as const;
export const PAST = 66;
/** The truck, seen from its right side. */
export function lorry(ctx: Ctx, x: number, y: number, l: Lorry): void {
  const paint = l.paint ?? DEEP;
  const corner = (id: Wheel, cx: number, far: boolean) => {
    const on = l.on[id];
    if (on === 'none') return;
    if (on === 'stones') stones(ctx, x + cx, y - (far ? 16 : 0), far);
    else wheel(ctx, l.plain ? 'x' : id, x + cx, y - (far ? 16 : 0), l.turn ?? 0, far ? R * 0.94 : R);
  };
  corner('lb', AXLES[0] + PAST, true);
  corner('lf', AXLES[1] + PAST, true);
  at(ctx, x, y - 84 - (l.up ?? 0), l.tilt ?? 0, () => {
    box(ctx, -286, -14, 580, 17, 2, INK);
    l.load?.();
    box(ctx, -292, -112, 366, 100, 3, INK);
    for (const q of [-106, -74, -42]) box(ctx, -286, q, 354, 26, 1, paint);
    for (const q of [-226, -110, 6]) box(ctx, q, -110, 9, 96, 0, INK);
    // The cab and the bonnet.
    poly(ctx, [[78, -10], [78, -222], [96, -236], [176, -236], [200, -128], [292, -116], [300, -10]], INK);
    poly(ctx, [[85, -14], [85, -218], [99, -229], [171, -229], [194, -121], [286, -109], [293, -14]], paint);
    poly(ctx, [[99, -212], [161, -212], [180, -126], [99, -126]], INK);
    poly(ctx, [[104, -207], [157, -207], [173, -131], [104, -131]], l.night ? MID : SNOW);
    if (l.inside) { ctx.save(); ctx.beginPath(); ctx.moveTo(104, -207); ctx.lineTo(157, -207); ctx.lineTo(173, -131); ctx.lineTo(104, -131); ctx.closePath(); ctx.clip(); l.inside(); ctx.restore(); }
    rod(ctx, [104, -86], [126, -86], 6, SNOW);
    for (const q of [0, 1, 2]) rod(ctx, [212 + q * 20, -96], [212 + q * 20, -62], 5, INK);
    disc(ctx, 290, -84, 15, INK); disc(ctx, 291, -84, 10, SNOW);
    for (const c of AXLES) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(c, 24, 74, 58, 0, Math.PI, TAU); ctx.fill(); }
  });
  corner('rb', AXLES[0], false);
  corner('rf', AXLES[1], false);
}

/** A round tent of the steppe. */
export function ger(ctx: Ctx, x: number, y: number, s = 1, smoke = 0): void {
  at(ctx, x, y, 0, () => {
    if (smoke) for (let i = 0; i < 5; i++) { const k = (smoke * 0.22 + i / 5) % 1; disc(ctx, 14 + k * 54 + Math.sin(k * 9 + i) * 8, -212 - k * 130, 8 + k * 17, INK); }
    box(ctx, 6, -226, 15, 62, 0, INK);
    poly(ctx, [[-164, 0], [-164, -98], [-36, -186], [36, -186], [164, -98], [164, 0]], INK);
    poly(ctx, [[-157, -4], [-157, -94], [-33, -180], [33, -180], [157, -94], [157, -4]], SNOW);
    for (const q of [-100, 0, 100]) rod(ctx, [q * 0.3, -180], [q * 1.5, -94], 3, INK);
    for (const q of [-94, -62, -28]) rod(ctx, [-157, q], [157, q], q === -94 ? 7 : 3.4, INK);
    box(ctx, -38, -88, 76, 86, 0, INK); box(ctx, -31, -82, 62, 80, 0, MID); box(ctx, -3, -82, 5, 80, 0, INK);
  }, s);
}
export function goat(ctx: Ctx, x: number, y: number, face: 1 | -1, go: number, o: { s?: number; broken?: boolean; sheep?: boolean; sits?: boolean } = {}): void {
  at(ctx, x, y, 0, () => {
    ctx.scale(face, 1);
    const body = o.broken ? INK : SNOW;
    const low = o.sits ? 22 : 0;
    for (const [q, p] of [[-26, 0], [-18, Math.PI], [22, Math.PI * 0.8], [30, -0.4]] as const) rod(ctx, [q, -40 + low], [q + Math.sin(go + p) * 15 * (o.sits ? 0 : 1), -2], 7, INK);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, -52 + low, 46, 27, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, -52 + low, 41, 22, 0, 0, TAU); ctx.fill();
    if (o.sheep) for (let i = 0; i < 9; i++) disc(ctx, Math.cos(i * 0.7) * 37, -53 + Math.sin(i * 0.7) * 19, 10, SNOW);
    const bob = Math.sin(go * 2) * 3 + low;
    rod(ctx, [34, -62 + low], [52, -84 + bob], 19, INK); rod(ctx, [35, -62 + low], [52, -83 + bob], 11, o.sheep ? SNOW : body);
    at(ctx, 58, -88 + bob, 0.5, () => { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(6, 0, 21, 12, 0, 0, TAU); ctx.fill(); if (!o.sheep && !o.broken) { ctx.fillStyle = SNOW; ctx.beginPath(); ctx.ellipse(6, 0, 16, 7, 0, 0, TAU); ctx.fill(); } disc(ctx, 4, -3, 2.6, o.sheep || o.broken ? SNOW : INK); });
    if (o.sheep) return;
    if (o.broken) { ctx.fillStyle = SNOW; ctx.beginPath(); ctx.ellipse(-8, -52 + low, 16, 9, 0.2, 0, TAU); ctx.fill(); }
    // One horn sweeps back; of the other one the goat with the broken horn has only the stump.
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(52, -98 + bob); ctx.quadraticCurveTo(46, -128 + bob, 22, -128 + bob); ctx.stroke();
    rod(ctx, [60, -99 + bob], o.broken ? [62, -110 + bob] : [48, -138 + bob], 8, INK);
    rod(ctx, [70, -76 + bob], [68, -62 + bob], 6, INK);
  }, o.s ?? 1);
}

/** A car of 2028, its front to the left, so that the left front wheel is the one that is seen. */
export function car(ctx: Ctx, x: number, y: number, o: { lf?: Wheel; paint?: string; turn?: number; face?: 1 | -1; driver?: () => void; r?: number; night?: boolean } = {}): void {
  at(ctx, x, y, 0, () => {
    ctx.scale(-(o.face ?? -1), 1);
    const paint = o.paint ?? MID;
    poly(ctx, [[-206, -34], [-200, -96], [-112, -108], [-62, -172], [88, -172], [138, -108], [196, -98], [200, -34]], INK);
    poly(ctx, [[-199, -39], [-194, -90], [-108, -102], [-59, -165], [85, -165], [134, -102], [190, -92], [193, -39]], paint);
    poly(ctx, [[-90, -104], [-50, -156], [8, -156], [8, -104]], o.night ? INK : SNOW); poly(ctx, [[18, -104], [18, -156], [80, -156], [118, -104]], o.night ? INK : SNOW);
    if (o.driver) { ctx.save(); ctx.beginPath(); ctx.moveTo(-90, -104); ctx.lineTo(-50, -156); ctx.lineTo(8, -156); ctx.lineTo(8, -104); ctx.clip(); o.driver(); ctx.restore(); }
    box(ctx, -198, -84, 20, 14, 3, SNOW);
    for (const q of [-124, 122]) { disc(ctx, q, -40, 54, INK); }
    wheel(ctx, o.lf ?? 'x', -124, 0, o.turn ?? 0, o.r ?? 42);
    wheel(ctx, 'x', 122, 0, o.turn ?? 0, 42);
  });
}
/** A car that drives by itself: nobody at a wheel, one band of light in front. */
export function pod(ctx: Ctx, x: number, y: number, o: { face: 1 | -1; turn?: number; lit?: number; in?: () => void; paint?: string }): void {
  at(ctx, x, y, 0, () => {
    ctx.scale(o.face, 1);
    box(ctx, -156, -186, 312, 156, 62, INK); box(ctx, -149, -179, 298, 142, 56, o.paint ?? SNOW);
    box(ctx, -112, -160, 214, 84, 26, INK); box(ctx, -106, -154, 202, 72, 22, MID);
    o.in?.();
    box(ctx, 118, -96, 28, 18, 6, INK); box(ctx, 121, -93, 24, 12, 4, (o.lit ?? 1) > 0.5 ? SNOW : DEEP);
    for (const q of [-88, 88]) wheel(ctx, 'x', q, 0, (o.turn ?? 0) * o.face, 34);
  });
}
/** The old door, as a board of `w` lying at height y. */
export const board = (ctx: Ctx, x: number, y: number, w = 320, turn = 0) => at(ctx, x, y, turn, () => { box(ctx, -w / 2 - 4, -13, w + 8, 26, 2, INK); box(ctx, -w / 2, -9, w, 18, 1, MID); for (const q of [-0.25, 0, 0.25]) rod(ctx, [w * q, -9], [w * q, 9], 3, INK); disc(ctx, w * 0.42, 0, 5, SNOW); });
export const bag = (ctx: Ctx, x: number, y: number, s = 1) => at(ctx, x, y, 0, () => { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -46, 15, Math.PI, TAU); ctx.stroke(); box(ctx, -40, -46, 80, 48, 6, INK); box(ctx, -35, -41, 70, 38, 4, DEEP); box(ctx, -24, -41, 8, 38, 0, SNOW); box(ctx, 16, -41, 8, 38, 0, SNOW); }, s);
export const coat = (ctx: Ctx, x: number, y: number, s = 1) => at(ctx, x, y, 0, () => { poly(ctx, [[-20, 0], [20, 0], [58, 34], [44, 58], [32, 46], [36, 140], [-36, 140], [-32, 46], [-44, 58], [-58, 34]], INK); poly(ctx, [[-17, 6], [17, 6], [50, 35], [42, 48], [26, 34], [30, 134], [-30, 134], [-26, 34], [-42, 48], [-50, 35]], MID); rod(ctx, [0, 8], [0, 134], 4, INK); for (const q of [50, 78, 106]) disc(ctx, 8, q, 4, SNOW); }, s);
export const chair = (ctx: Ctx, x: number, y: number, face: 1 | -1) => { for (const q of [-26, 24]) rod(ctx, [x + q, y - 58], [x + q, y], 8, INK); box(ctx, x - 34, y - 66, 68, 11, 2, INK); rod(ctx, [x - face * 30, y - 60], [x - face * 36, y - 142], 8, INK); box(ctx, x - face * 36 - 5, y - 142, 10, 34, 2, INK); };
/** The shop at the foot of the slope: the sign is a battery. */
export function shop(ctx: Ctx, x: number, y: number, night = false): void {
  box(ctx, x - 330, y - 372, 660, 372, 0, INK); box(ctx, x - 322, y - 364, 644, 364, 0, DEEP);
  for (let i = 0; i < 7; i++) for (let q = 0; q < 9; q++) if (q * 76 - (i % 2) * 38 < 560) rod(ctx, [x - 316 + q * 76 - (i % 2) * 38 + 38, y - 330 + i * 50], [x - 316 + q * 76 - (i % 2) * 38 + 60, y - 330 + i * 50], 4, INK);
  box(ctx, x - 250, y - 246, 400, 246, 0, INK); box(ctx, x - 242, y - 238, 384, 238, 0, night ? MID : SNOW);
  box(ctx, x - 242, y - 238, 384, 26, 0, INK); for (const q of [-234, -229]) rod(ctx, [x - 242, y + q], [x + 142, y + q], 3, MID);
  box(ctx, x + 184, y - 210, 104, 210, 0, INK); box(ctx, x + 192, y - 202, 88, 202, 0, MID); disc(ctx, x + 206, y - 100, 6, INK);
  box(ctx, x - 118, y - 346, 150, 72, 6, INK); box(ctx, x + 32, y - 324, 16, 28, 2, INK); box(ctx, x - 110, y - 338, 134, 56, 3, SNOW);
  rod(ctx, [x - 88, y - 310], [x - 60, y - 310], 8, INK); rod(ctx, [x - 30, y - 310], [x - 2, y - 310], 8, INK); rod(ctx, [x - 16, y - 324], [x - 16, y - 296], 8, INK);
}
/** Blades of grass of height `tall` round x; they bend with the wind and part round `part`. */
export function tuft(ctx: Ctx, x: number, y: number, tall: number, t: number, seed: number, colour: string, bend = 0): void {
  const wide = 2.2 + clamp01(tall / 220) * 3.4;
  ctx.fillStyle = colour;
  for (const q of [-1, 0, 1]) {
    const h = tall * (0.6 + rand(seed + q) * 0.6);
    const foot = x + q * 6;
    const tip = foot + q * tall * 0.13 + (rand(seed + q + 7) - 0.5) * tall * 0.3 + Math.sin(t * 1.3 + x * 0.01) * tall * 0.1 + bend * tall;
    const mid = lerp(foot, tip, 0.22);
    // A blade: broad at the foot, nothing at the tip.
    ctx.beginPath(); ctx.moveTo(foot - wide, y); ctx.quadraticCurveTo(mid - wide, y - h * 0.62, tip, y - h); ctx.quadraticCurveTo(mid + wide, y - h * 0.58, foot + wide, y); ctx.fill();
  }
}
/** Whatever comes to take children away: a small whirl of dust with eyes. */
export function whirl(ctx: Ctx, x: number, y: number, t: number, s: number, face: 1 | -1): void {
  if (s <= 0.01) return;
  at(ctx, x, y, 0, () => {
    for (let i = 0; i < 13; i++) { const k = i / 12; const w = lerp(14, 104, k ** 1.3); ctx.strokeStyle = i % 3 === 1 ? MID : INK; ctx.lineWidth = 15; ctx.beginPath(); ctx.ellipse(Math.sin(t * 5 + i * 0.7) * 15 * (0.4 + k), -8 - i * 25, w, 11, 0, t * 9 + i, t * 9 + i + 4.9); ctx.stroke(); }
    const e = Math.sin(t * 5 + 6) * 12;
    for (const q of [0, 34]) { disc(ctx, e + face * (22 + q), -222, 15, INK); disc(ctx, e + face * (22 + q), -222, 11, SNOW); disc(ctx, e + face * (26 + q), -221, 4.5, INK); }
  }, s);
}
