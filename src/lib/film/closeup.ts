import { MARGIN, clamp01, ease, lerp, type Close, type Film, type Pt, type View } from './engine';
import { alive, blend, type Figure } from './figures';
import { TAU, disc, poly, type Ctx } from './kit';

/**
 * One face as large as the screen: the same person as in figures.ts (`look`, skin, hair, clothes), seen from the
 * front or turned a little. The eyes are at y 0, the chin near y 120, half the head is about 80 wide.
 * Light and shadow are flat pieces with an edge, like cut paper, never a blur; no pink cheeks.
 */
export interface Closeup extends Pick<Figure, 'look' | 'skin' | 'robe' | 'trim' | 'head' | 'hair' | 'cloth' | 'smile' | 'sing' | 'tone' | 'dim' | 'lit' | 't'> {
  x: number;
  y: number;
  /** 1 is a head of about 250 from hair to chin. */
  s: number;
  /** Turned to one side, -1–1: the features move that way more than the head does. */
  turn?: number;
  /** Chin down (positive) or up, -1–1. */
  tip?: number;
  /** The whole head leans, radians. */
  tilt?: number;
  /** Where the eyes look, -1–1 each. */
  gaze?: Pt;
  shut?: number;
  /** Brows drawn up in the middle (worry, 1) or down (anger, -1). */
  worry?: number;
  /** 0 a baby's face, 1 an adult's. */
  grown?: number;
  /** Cut by somebody who has never cut hair: one side short, one long, a hole in the middle. */
  hacked?: boolean;
  /** Palms over both ears, 0–1. */
  ears?: number;
  /** One hand behind the ear on this side: listening. */
  cup?: 1 | -1;
  /** On her head, as in figures.ts. */
  headphones?: boolean;
  /** A telephone's receiver at the ear on this side, held in her hand. */
  call?: 1 | -1;
}

function curve(ctx: Ctx, from: Pt, ...parts: readonly (readonly [Pt, Pt] | readonly [Pt, Pt, Pt])[]) {
  ctx.beginPath();
  ctx.moveTo(...from);
  for (const p of parts) {
    if (p.length === 2) ctx.quadraticCurveTo(...p[0], ...p[1]);
    else ctx.bezierCurveTo(...p[0], ...p[1], ...p[2]);
  }
}
const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, turn = 0) => {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU); ctx.fill();
};
/** A stroke that is thick in the middle and thin at both ends, as a brush leaves it. */
function brush(ctx: Ctx, a: Pt, c: Pt, b: Pt, w: number, fill: string) {
  const nx = -(b[1] - a[1]); const ny = b[0] - a[0]; const n = Math.hypot(nx, ny) || 1;
  const [ox, oy] = [(nx / n) * w, (ny / n) * w];
  curve(ctx, a, [[c[0] - ox, c[1] - oy], b], [[c[0] + ox, c[1] + oy], a]);
  ctx.fillStyle = fill; ctx.fill();
}

export function closeup(ctx: Ctx, f: Closeup): void {
  const look = f.look ?? {};
  const grown = f.grown ?? 1;
  // Below about four years a face is not a small adult's: round, low, large eyes, hardly a nose, soft shadows.
  const kid = clamp01(1 - grown / 0.3);
  const col = (c: string) => blend(c, f.tone ?? '#0d1436', f.dim ?? 0);
  const skin = col(f.skin ?? '#6b3d28');
  const shade = blend(skin, '#1f0d12', lerp(0.3, 0.15, kid));
  const deep = blend(skin, '#1a0a10', lerp(0.55, 0.36, kid));
  const light = blend(skin, '#ffc48c', 0.085);
  const hair = col(f.hair ?? '#1d1211');
  const strand = blend(hair, '#ffd9a8', 0.16);
  const cloth = col(f.cloth ?? f.trim);
  const own = alive(f.robe + f.trim + f.head, f.t);
  const age = look.lines ?? 0;
  const turn = (f.turn ?? 0) + own.nod * 0.4;
  const lit = f.lit ?? 1;
  const w = (look.wide ?? 1) * lerp(1.06, 1, grown) * lerp(1, 1.07, kid);
  const l = (look.long ?? 1) * lerp(0.86, 1, grown);
  const jaw = lerp(look.jaw ?? 0.35, 0.9, kid);
  const chinY = 122 * l;
  /** Where something on the face stands when the head has turned: the nose goes furthest. */
  const at = (x: number, out = 1): number => x * w * (1 - Math.abs(turn) * 0.1) + turn * 26 * out;
  const tip = (f.tip ?? 0) * 12;

  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.translate(f.x, f.y);
  ctx.scale(f.s, f.s);

  // Shoulders and neck stay where they are; the head moves on them.
  ctx.save(); ctx.translate(0, -38 * kid);
  const robe = col(f.robe);
  const neck = lerp(30, 40 * (look.stout ?? 1), grown) * lerp(1, 0.9, kid);
  const sh = lerp(104, 186 * (look.stout ?? 1), grown);
  const br = own.breath * 1.6;
  if (f.head === 'bob') { oval(ctx, -4, 26, 98 * w, 104, blend(hair, '#000000', 0.25)); }
  ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(-neck, 60); ctx.lineTo(-neck - 6, 214 + br); ctx.lineTo(neck + 6, 214 + br); ctx.lineTo(neck, 60); ctx.fill();
  curve(ctx, [-neck - 12, 158 + br], [[-neck - 40, 176 + br], [-sh + 34, 184 + br]], [[-sh, 196 + br], [-sh - 14, 420]]);
  ctx.lineTo(sh + 14, 420);
  ctx.quadraticCurveTo(sh, 196 + br, sh - 34, 184 + br); ctx.quadraticCurveTo(neck + 40, 176 + br, neck + 12, 158 + br); ctx.quadraticCurveTo(0, 214 + br, -neck - 12, 158 + br);
  ctx.fillStyle = robe; ctx.fill();
  ctx.save(); ctx.clip();
  // The side away from the light, and two folds.
  poly(ctx, [[-lit * 60, 150], [-lit * 400, 150], [-lit * 400, 460], [-lit * 96, 460]], blend(robe, '#120a18', 0.24));
  brush(ctx, [lit * 92, 190 + br], [lit * 70, 260], [lit * 84, 350], 5, blend(robe, '#120a18', 0.24));
  ctx.restore();
  ctx.strokeStyle = col(f.trim); ctx.lineWidth = 9; curve(ctx, [-neck - 13, 159 + br], [[0, 217 + br], [neck + 13, 159 + br]]); ctx.stroke();
  ctx.restore();

  ctx.translate(0, 110); ctx.rotate(f.tilt ?? 0); ctx.translate(0, -110 + tip * 0.6);

  // Hair behind the head.
  if (f.head === 'bun') oval(ctx, -turn * 60, -104, 42, 36, hair);
  if (f.head === 'tail') curve(ctx, [-turn * 60 - 6, -96], [[-lit * 116, -76], [-lit * 104, 112]], [[-lit * 74, 20], [-lit * 56, -60]]), (ctx.fillStyle = hair), ctx.fill();
  if (f.head === 'puffs') for (const s of [-1, 1]) oval(ctx, s * 78 * w - turn * 20, -84, 38, 38, hair);
  if (f.head === 'braids') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) oval(ctx, s * (86 * w + Math.sin(i) * 3) - turn * 14, 22 + i * 25, 15 - i, 15, i % 2 ? hair : strand);
  /** A hand at an ear, `on` 1 when it is there; `out` stands it behind the ear, to hear better. */
  const palm = (s: 1 | -1, on: number, out = 0) => {
    // The heel of the hand on the cheek, four fingers up and back over the ear.
    ctx.save(); ctx.translate(s * (91 * w + out + (1 - on) * 90) - turn * 16, 34 + (1 - on) * 120); ctx.scale(s, 1); ctx.rotate(-0.12);
    const tint = s === lit ? skin : shade; const edge = blend(tint, '#1a0a10', 0.3);
    poly(ctx, [[-20, 36], [26, 36], [50, 210], [2, 220]], tint);
    ctx.lineWidth = 17;
    for (const [i, [x, y]] of ([[-24, -44], [-8, -58], [9, -56], [24, -42]] as const).entries()) {
      ctx.strokeStyle = edge; ctx.beginPath(); ctx.moveTo(-15 + i * 13 + 1.6, 14); ctx.lineTo(x + 1.6, y); ctx.stroke();
      ctx.strokeStyle = tint; ctx.beginPath(); ctx.moveTo(-15 + i * 13, 14); ctx.lineTo(x, y); ctx.stroke();
    }
    oval(ctx, 3, 24, 31, 34, tint);
    ctx.strokeStyle = tint; ctx.lineWidth = 16; curve(ctx, [-14, 40], [[-36, 30], [-40, 8]]); ctx.stroke();
    ctx.restore();
  };
  if (f.cup) palm(f.cup, 1, 18);
  // Ears: the one on the side the head turns to goes out of sight.
  for (const s of [-1, 1]) {
    const show = clamp01(1 - s * turn * 1.6);
    oval(ctx, s * 80 * w - turn * 16, 12, 15 * show, 25 * l, s === lit ? skin : shade, s * 0.12);
    oval(ctx, s * 81 * w - turn * 16, 12, 7 * show, 15 * l, s === lit ? shade : deep, s * 0.12);
  }

  if (f.head === 'wrap' || f.head === 'puffs' || f.head === 'braids') for (const s of [-1, 1]) if (s * turn < 0.3) disc(ctx, s * 84 * w - turn * 16, 40 * l, 8, col('#ffb52e'));

  // The head.
  const cheek = lerp(76, 84, jaw) * w; const low = lerp(52, 72, jaw) * w; const pt = lerp(20, 38, jaw) * w; const cx = turn * 12;
  const face = () => {
    curve(ctx, [-81 * w, -14],
      [[-88 * w, -132], [88 * w, -132], [81 * w, -14]],
      [[cheek + cx * 0.4, 30 * l], [low + cx, 78 * l]],
      [[pt + 20 + cx, chinY - 6], [pt + cx, chinY], [cx, chinY]],
      [[-pt + cx, chinY], [-pt - 20 + cx, chinY - 6], [-low + cx, 78 * l]],
      [[-cheek + cx * 0.4, 30 * l], [-81 * w, -14]]);
    ctx.closePath();
  };
  face(); ctx.fillStyle = skin; ctx.fill();
  ctx.save(); face(); ctx.clip();
  // One edge of shadow from the brow over the cheekbone to the chin.
  const d = -lit;
  curve(ctx, [d * 48 * w + turn * 8, -140], [[d * 54 * w + turn * 10, -40], [d * 58 * w + turn * 10, -6]], [[d * 42 * w + turn * 12, 30], [d * 56 * w + turn * 12, 52 * l]], [[d * 40 * w + turn * 14, 86 * l], [d * 14 + turn * 14, chinY + 14]]);
  ctx.lineTo(d * 140, 160); ctx.lineTo(d * 140, -140); ctx.fillStyle = shade; ctx.fill();
  oval(ctx, lit * 47 * w + turn * 16, 33 * l, 17 * w, 9, light, lit * -0.35);
  oval(ctx, lit * 26 * w + turn * 12, -62, 34 * w, 13, light, lit * 0.12);
  // Beard.
  if (look.beard === 'full' || look.beard === 'stubble') {
    ctx.globalAlpha *= look.beard === 'full' ? 1 : 0.42;
    curve(ctx, [-96 * w, 8], [[-62 * w + turn * 8, 70 * l], [at(-26), 58 * l]], [[at(0), 46 * l], [at(26), 58 * l]], [[62 * w + turn * 8, 70 * l], [96 * w, 8]]);
    ctx.lineTo(110, 160); ctx.lineTo(-110, 160); ctx.fillStyle = look.beard === 'full' ? hair : blend(skin, hair, 0.75); ctx.fill();
    if (look.beard === 'full') for (let i = -5; i <= 5; i++) brush(ctx, [at(i * 12), (66 + Math.abs(i)) * l], [at(i * 13), 92 * l], [at(i * 11), 116 * l], 1.8, i % 2 ? strand : blend(hair, '#1a0a10', 0.18));
  }
  ctx.restore();

  // Lines of age: brow, corners of the eyes, from nose to mouth.
  if (age) {
    ctx.save(); ctx.globalAlpha *= 0.08 + age * 0.82;
    for (const [i, y] of [-70, -57].entries()) brush(ctx, [at(-34 + i * 5), y], [at(0), y - 5], [at(34 - i * 7), y + 1], 1.5, deep);
    for (const s of [-1, 1]) {
      for (const k of [-1, 0, 1]) brush(ctx, [at(s * 58), 2 + k * 3], [at(s * 64), 2 + k * 7], [at(s * 70, 0.7), 3 + k * 11], 1.1, deep);
      brush(ctx, [at(s * 18, 1.2), 44 * l], [at(s * 32), 54 * l], [at(s * 33), 76 * l], 2.2, deep);
      brush(ctx, [at(s * 22), 21], [at(s * 35), 27], [at(s * 47), 20], 1.6, deep);
    }
    ctx.restore();
  }

  // Eyes.
  const kind = look.eyes ?? 'round';
  const tall = { round: 13.5, narrow: 7.5, droop: 10.5, dot: 6.5 }[kind] * lerp(1.25, 1, grown) * lerp(1, 1.22, kid);
  const long = lerp(1, 1.14, kid) * { round: 19, narrow: 20, droop: 19, dot: 13 }[kind];
  const drop = kind === 'droop' ? 4 : kind === 'narrow' ? -2.5 : 0;
  const shut = Math.max(f.shut ?? 0, own.blink ? 1 : 0);
  const [gx, gy] = f.gaze ?? [own.look * 0.5, 0];
  const iris = blend(col('#3a2016'), hair, 0.3);
  const browC = blend(hair, skin, age > 0.6 ? 0.1 : 0.05);
  for (const s of [-1, 1] as const) {
    const ex = at(s * 38);
    const far = 1 - clamp01(s * turn) * 0.2;
    const [inX, outX] = [ex - s * long * far, ex + s * long * far];
    const open = tall * (1 - shut);
    // The hollow of the eye.
    oval(ctx, ex, -5, 27 * far, 15, s === lit ? blend(skin, shade, 0.45) : blend(shade, deep, 0.25), s * 0.1);
    oval(ctx, ex + s * 2, -1, 23 * far, 11, s === lit ? skin : shade);
    const top: Pt = [ex - s * 2, -open * 1.75 + shut * 9]; const bottom: Pt = [ex, open * 1.15 + shut * 9];
    if (shut < 0.92) {
      ctx.save();
      curve(ctx, [inX, 3], [top, [outX, drop]], [bottom, [inX, 3]]); ctx.fillStyle = col('#f4ead9'); ctx.fill(); ctx.clip();
      const [px, py] = [ex + gx * 9 + turn * 2, gy * 6 - 1];
      disc(ctx, px, py, lerp(10.5, 14.5, kid), iris); disc(ctx, px, py, lerp(5.2, 7.6, kid), '#0d0708');
      curve(ctx, [inX, 0], [[top[0], top[1] + 7], [outX, drop - 3]]); ctx.lineTo(outX, -30); ctx.lineTo(inX, -30); ctx.fillStyle = 'rgba(30,12,16,0.32)'; ctx.fill();
      disc(ctx, px + lit * 3.6, py - 3.6, 2.5, '#fffaf0');
      ctx.restore();
    }
    // Upper lid as a brush leaves it, the fold above, a thin edge below.
    brush(ctx, [inX - s, 3.4], [top[0], top[1] + 1], [outX + s * 4, drop - 0.5], shut > 0.6 ? 3 : 4.2, col('#1b0f10'));
    if (kind !== 'narrow') brush(ctx, [inX + s * 5, -tall * 0.7], [ex, -tall * 1.95 + shut * 4], [outX + s * 1, drop - tall * 0.5], 1.3, deep);
    if (shut < 0.6) brush(ctx, [inX + s * 6, 5], [bottom[0], bottom[1] + 1], [outX - s, drop + 1.6], 1, deep);
    else for (let i = 0; i < 4; i++) brush(ctx, [lerp(ex, outX, 0.1 + i * 0.27), 5.5 - i * 0.6], [lerp(ex, outX, 0.16 + i * 0.29), 9], [lerp(ex, outX, 0.24 + i * 0.33), 11 - i], 0.9, col('#1b0f10'));
    // The brow: thick at the nose, thin at the temple.
    const worry = f.worry ?? 0; const by = -29 - (kind === 'round' ? 3 : 0) + shut * 1.5;
    const [b0, b1, b2] = [[at(s * 15), by + 2 - worry * 8], [at(s * 38), by - 9 + (kind === 'narrow' ? 4 : 0)], [at(s * 66, 0.8), by + (kind === 'droop' ? 10 : 5) + worry * 2]] as const satisfies readonly Pt[];
    const th = lerp(4.4, 2.5, kid) * (look.brow ?? 1);
    curve(ctx, [b0[0], b0[1] - th * 0.5], [[b1[0], b1[1] - th * 0.75], b2], [[b1[0], b1[1] + th * 0.95], [b0[0], b0[1] + th * 0.9]]); ctx.closePath(); ctx.fillStyle = browC; ctx.fill();
  }

  // Nose: a shadow down one side, the wing on each side, the holes.
  const kindN = look.nose ?? 'small';
  const ny = { small: 40, long: 52, round: 43, hook: 50 }[kindN] * l * lerp(1, 0.86, kid); const nw = { small: 13, long: 14, round: 21, hook: 14 }[kindN] * lerp(0.85, 1, grown) * lerp(1, 0.78, kid);
  const nx = at(0, 1.55);
  curve(ctx, [at(d * 9, 1.1), -14], [[at(d * 5, 1.3), ny * 0.45], [nx + d * nw * 0.95, ny - 4]], [[nx + d * nw * 0.9, ny + 6], [nx, ny + 4]], [[nx + d * 3, ny * 0.5], [at(d * 1, 1.2), -6]]);
  ctx.fillStyle = blend(skin, shade, 0.85); ctx.fill();
  if (kindN === 'hook') oval(ctx, at(lit * 2, 1.35), ny * 0.36, 5, 8, light);
  oval(ctx, nx + lit * 3, ny - 9, nw * 0.36, 5.5, light);
  brush(ctx, [nx - nw, ny - 3], [nx, ny + 9], [nx + nw, ny - 3], 2.4, deep);
  for (const s of [-1, 1]) { brush(ctx, [nx + s * nw, ny - 9], [nx + s * (nw + 5), ny - 2], [nx + s * (nw - 2), ny + 2], 1.8, deep); oval(ctx, nx + s * nw * 0.5, ny + 1.4, nw * 0.24, 2.2, col('#1b0a0c'), s * -0.3); }

  // Mouth.
  const my = lerp(ny + 27, 80 * l, 0.5); const mx = at(0, 1.25); const mw = lerp(18, 26, grown) * lerp(1, 0.86, kid) * w * (1 + Math.max(0, f.smile ?? 0) * 0.16);
  const up = (f.smile ?? 0) * 6; const sing = clamp01(f.sing ?? 0); const gapY = sing * 15;
  const lip = blend(skin, col('#8a2f2c'), 0.42); const lipDark = blend(lip, '#200a10', 0.35);
  if (sing > 0.05) { oval(ctx, mx, my + gapY * 0.5, mw * 0.78, gapY + 3, '#38100f'); oval(ctx, mx, my - gapY * 0.35 + 1, mw * 0.5, Math.min(4, gapY * 0.3), col('#f4ead9')); }
  curve(ctx, [mx - mw, my - up], [[mx - mw * 0.4, my - 8 - gapY * 0.5], [mx, my - 4.5 - gapY * 0.5]], [[mx + mw * 0.4, my - 8 - gapY * 0.5], [mx + mw, my - up]], [[mx, my + 2 + up * 0.4 - gapY], [mx - mw, my - up]]); ctx.fillStyle = lipDark; ctx.fill();
  curve(ctx, [mx - mw * 0.86, my - up * 0.7 + 1], [[mx, my + 17 + up * 0.5 + gapY * 1.7], [mx + mw * 0.86, my - up * 0.7 + 1]], [[mx, my + 3 + up * 0.7 + gapY * 1.5], [mx - mw * 0.86, my - up * 0.7 + 1]]); ctx.fillStyle = lip; ctx.fill();
  if (sing <= 0.05) brush(ctx, [mx - mw - 2, my - up - 0.5], [mx, my + 2.5 + up * 0.8], [mx + mw + 2, my - up - 0.5], 1.8, col('#2a0d0f'));
  brush(ctx, [mx - 11, my + 17 + gapY], [mx, my + 21 + gapY], [mx + 11, my + 17 + gapY], 2, blend(skin, shade, 0.9));
  if (look.mole) disc(ctx, at(lit * 40), my - 14, 2.6, deep);
  if (look.beard === 'moustache' || look.beard === 'full') {
    const c = look.beard === 'full' ? blend(hair, '#1a0a10', 0.12) : hair;
    for (const s of [-1, 1]) { curve(ctx, [nx, ny + 9], [[mx + s * 22, ny + 7], [mx + s * (mw + 10), my + 3]], [[mx + s * 22, my + 1], [mx, my - 3]]); ctx.fillStyle = c; ctx.fill(); for (let i = 1; i < 5; i++) brush(ctx, [mx + s * i * 5, ny + 11], [mx + s * i * 6.4, ny + 15], [mx + s * i * 7.4, my - 1 + i * 0.5], 0.9, strand); }
  }

  // Hair over the brow.
  ctx.fillStyle = hair;
  if (f.head === 'cap' || f.head === 'flat') {
    curve(ctx, [-90 * w, -34], [[-96 * w, -150], [96 * w, -150], [90 * w, -34]], [[0, -62], [-90 * w, -34]]); ctx.fillStyle = cloth; ctx.fill();
    curve(ctx, [-86 * w, -38], [[turn * 40, -20], [86 * w, -38]], [[turn * 40, -66], [-86 * w, -38]]); ctx.fillStyle = blend(cloth, '#120a18', 0.3); ctx.fill();
  } else if (f.head === 'hat') {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) oval(ctx, s * (80 + (i % 2) * 5) * w - turn * 12, -34 + i * 13, 13, 13, i % 2 ? strand : hair);
    curve(ctx, [-90 * w, -56], [[-100 * w, -196], [-46 * w, -206], [turn * 10, -180]], [[50 * w, -206], [100 * w, -190], [90 * w, -56]]); ctx.closePath(); ctx.fillStyle = cloth; ctx.fill();
    curve(ctx, [d * 40 * w, -190], [[d * 56 * w, -130], [d * 48 * w, -56]]); ctx.lineTo(d * 90 * w, -56); ctx.bezierCurveTo(d * 98 * w, -150, d * 84 * w, -190, d * 40 * w, -190); ctx.fillStyle = blend(cloth, '#120a18', 0.24); ctx.fill();
    poly(ctx, [[-93 * w, -96], [93 * w, -96], [91 * w, -58], [-91 * w, -58]], blend(cloth, '#120a18', 0.68));
    oval(ctx, turn * 10, -47, 158 * w, 25, blend(cloth, '#120a18', 0.36)); oval(ctx, turn * 10, -56, 160 * w, 23, cloth); brush(ctx, [-120 * w, -60], [0, -44], [120 * w, -62], 3, blend(cloth, '#ffffff', 0.3));
  } else if (f.head === 'bowler') {
    curve(ctx, [-88 * w, -40], [[-60 * w, -96], [p0(turn), -84]], [[60 * w, -96], [88 * w, -40]], [[104 * w, -140], [-104 * w, -140], [-88 * w, -40]]); ctx.fill();
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) oval(ctx, s * (88 * w + Math.sin(i) * 3) - turn * 14, 34 + i * 25, 15 - i, 15, i % 2 ? hair : strand);
    curve(ctx, [-76 * w, -82], [[-84 * w, -214], [84 * w, -214], [76 * w, -82]]); ctx.fillStyle = cloth; ctx.fill(); poly(ctx, [[-78 * w, -104], [78 * w, -104], [77 * w, -84], [-77 * w, -84]], blend(cloth, '#fff3dc', 0.75)); oval(ctx, turn * 6, -78, 116 * w, 13, cloth);
  } else if (f.head === 'wrap') {
    curve(ctx, [-90 * w, -20], [[-120 * w, -180], [120 * w, -180], [90 * w, -20]], [[0, -92], [-90 * w, -20]]); ctx.fillStyle = cloth; ctx.fill();
    for (let i = 0; i < 3; i++) brush(ctx, [-88 * w, -38 - i * 18], [0, -110 - i * 18], [88 * w, -44 - i * 20], 3, blend(cloth, '#120a18', 0.3));
  } else if (f.head === 'bun' || f.head === 'tail' || f.head === 'braids' || f.head === 'puffs' || f.head === 'bob') {
    // Parted, and drawn back on both sides.
    const p = -turn * 14 + (f.head === 'tail' ? d * 20 : 0);
    curve(ctx, [p, -84], [[-52 * w, -78], [-76 * w, -16]], [[-84 * w, 4], [-86 * w, f.head === 'bob' ? 66 : 6]], [[-112 * w, -150], [p, -126]], [[112 * w, -150], [86 * w, f.head === 'bob' ? 66 : 6]], [[84 * w, 4], [76 * w, -16]], [[52 * w, -78], [p, -84]]);
    ctx.fill();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) brush(ctx, [p + s * (4 + i * 8), -92 - i * 4], [s * (50 + i * 7) * w, -94 + i], [s * (80 + i) * w, -34 - i * 9], 1.5, strand);
  } else {
    // Cut short: an edge of single locks.
    const back = f.head === 'grey' || age > 0.6 ? 16 : 0;
    ctx.beginPath(); ctx.moveTo(-86 * w, 4); ctx.bezierCurveTo(-102 * w, -146, 102 * w, -146, 86 * w, 4); ctx.lineTo(78 * w, -22);
    const n = 11; const bad = [6, 26, 30, 8, -14, -18, 12, 36, 42, 34, 6, 30];
    for (let i = 0; i <= n; i++) {
      const x = lerp(76, -76, i / n) * w; const y = -58 - back - Math.sin((i / n) * Math.PI) * 14 + (f.hacked ? bad[i]! : (i % 2 ? 9 : -2) + ((i * 7) % 5));
      ctx.lineTo(x + turn * 6, y);
    }
    ctx.lineTo(-78 * w, -22); ctx.fill();
    for (let i = 0; i < 9; i++) { const x = lerp(-64, 64, i / 8) * w; brush(ctx, [x + 5, -106 + Math.abs(i - 4) * 5], [x, -88 + Math.abs(i - 4) * 2], [x - 5 + turn * 6, -70 - back + Math.abs(i - 4) * 2], 1.6, strand); }
  }
  if (look.glasses) {
    ctx.strokeStyle = col(look.glasses); ctx.lineWidth = 4.5;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(at(s * 39, 1.15), 2, 31 * (1 - clamp01(s * turn) * 0.16), 25, 0, 0, TAU); ctx.stroke(); }
    curve(ctx, [at(-9, 1.2), -2], [[at(0, 1.3), -9], [at(9, 1.2), -2]]); ctx.stroke();
    ctx.save(); ctx.globalAlpha *= 0.16; for (const s of [-1, 1]) poly(ctx, [[at(s * 39) - 6, -20], [at(s * 39) + 8, -20], [at(s * 39) - 8, 24], [at(s * 39) - 20, 18]], '#ffffff'); ctx.restore();
  }
  if (f.headphones) {
    const up = f.head === 'wrap' ? 156 : 122;
    ctx.strokeStyle = col('#e8e2d6'); ctx.lineWidth = 15;
    curve(ctx, [-94 * w - turn * 16, 4], [[-108 * w, -up * 1.18], [108 * w, -up * 1.18], [94 * w - turn * 16, 4]]); ctx.stroke();
    for (const s of [-1, 1]) {
      // The cup on the side she turns to is seen from its edge.
      const show = lerp(0.62, 1.2, clamp01(0.5 - s * turn));
      oval(ctx, s * 93 * w - turn * 16, 16, 21 * show, 40, s === lit ? col('#b9532f') : blend(col('#b9532f'), '#1a0a10', 0.3), s * 0.06);
      oval(ctx, s * 97 * w - turn * 16, 16, 11 * show, 25, col('#6e2b18'), s * 0.06);
    }
  }
  if (f.call) {
    const s = f.call; const tint = s === lit ? skin : shade; const edge = blend(tint, '#1a0a10', 0.32);
    ctx.save(); ctx.translate(s * 86 * w - turn * 16, 14); ctx.scale(s, 1);
    // Her wrist, the receiver over it from the ear to the corner of the mouth, and four fingers round its back.
    poly(ctx, [[2, 70], [44, 40], [104, 330], [30, 330]], tint);
    ctx.strokeStyle = col('#17171d'); ctx.lineWidth = 23; curve(ctx, [4, -8], [[46, 44], [-16, 104]]); ctx.stroke();
    oval(ctx, 0, -6, 19, 29, col('#17171d'), -0.32); oval(ctx, -20, 105, 18, 25, col('#17171d'), 0.9);
    ctx.strokeStyle = col('#44444f'); ctx.lineWidth = 3; curve(ctx, [13, 0], [[38, 46], [2, 92]]); ctx.stroke();
    ctx.lineWidth = 17;
    for (let i = 0; i < 4; i++) for (const [c, o] of [[edge, 2.4], [tint, 0]] as const) { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(40 - i * 1.5, 20 + i * 17 + o); ctx.lineTo(8 + Math.abs(i - 1) * 2, 26 + i * 17 + o); ctx.stroke(); }
    ctx.restore();
  }
  if (f.ears) for (const s of [-1, 1] as const) palm(s, f.ears);
  ctx.restore();
}

const p0 = (turn: number) => -turn * 14;

/**
 * One face as large as the screen, exactly from the side (第498回). Every film cut to the same view, a little turned; two critics saw the same head
 * with other hair. From the side a face is its outline. It looks to the right; `face: -1` turns it round. The eye is at y 0, the chin near y 120.
 */
export interface Profile extends Omit<Closeup, 'turn' | 'gaze' | 'ears' | 'cup' | 'headphones' | 'call' | 'hacked'> { face?: 1 | -1; /** The eye goes down (positive) or up, -1–1, and back toward us, 0–1. */ eye?: number; aside?: number; /** The tail, the puffs or the bob as well: the older faces from the side were drawn without. */ locks?: boolean }
export function profile(ctx: Ctx, f: Profile): void {
  const look = f.look ?? {};
  const age = look.lines ?? 0;
  const kid = clamp01(1 - (f.grown ?? 1) * 1.5);
  const col = (c: string) => blend(c, f.tone ?? '#0d1436', f.dim ?? 0);
  const skin = col(f.skin ?? '#6b3d28');
  const shade = blend(skin, '#1f0d12', 0.3); const deep = blend(skin, '#1a0a10', 0.58);
  const hair = col(f.hair ?? '#1d1211'); const strand = blend(hair, '#ffd9a8', 0.18); const cloth = col(f.cloth ?? f.trim); const robe = col(f.robe);
  const own = alive(f.robe + f.trim + f.head, f.t);
  const L = lerp(look.long ?? 1, 0.76, kid);
  const chinX = lerp(58, 78, look.jaw ?? 0.35) - kid * 12;
  const kindN = look.nose ?? 'small';
  const [nx, ny0, hump0] = ({ small: [102, 40, 3], long: [115, 54, 5], round: [111, 45, 7], hook: [112, 55, 17] } as const)[kindN];
  const ny = lerp(ny0, 32, kid); const hump = lerp(hump0, -4, kid);
  const tipX = lerp(nx, 93, kid); const sing = clamp01(f.sing ?? 0); const open = sing * 16; const br = own.breath * 1.6;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.translate(f.x, f.y); ctx.scale(f.s * (f.face ?? 1), f.s);
  // Neck, back and chest.
  const old = age * 16;
  ctx.save(); ctx.translate(-8 * kid, -34 * kid); ctx.scale(1 - kid * 0.34, 1);
  curve(ctx, [-70, 60], [[-66 - old, 130], [-112 - old, 176 + br]], [[-196 - old, 206 + br], [-214, 460]]); ctx.lineTo(150, 460); ctx.quadraticCurveTo(140, 262, 46, 206 + br); ctx.quadraticCurveTo(18, 160, 22, 90); ctx.fillStyle = shade; ctx.fill();
  curve(ctx, [-88 - old, 150 + br], [[-196 - old, 196 + br], [-226, 460]]); ctx.lineTo(168, 460); ctx.quadraticCurveTo(150, 262, 46, 192 + br); ctx.quadraticCurveTo(-20, 214 + br, -88 - old, 150 + br); ctx.fillStyle = robe; ctx.fill(); ctx.strokeStyle = blend(robe, '#120a18', 0.72); ctx.lineWidth = 3; ctx.stroke();
  brush(ctx, [-60, 214 + br], [-40, 300], [-66, 420], 6, blend(robe, '#120a18', 0.3)); ctx.strokeStyle = col(f.trim); ctx.lineWidth = 9; curve(ctx, [-88 - old, 150 + br], [[-20, 216 + br], [46, 192 + br]]); ctx.stroke(); ctx.restore();
  ctx.translate(-20, 110); ctx.rotate((f.tilt ?? 0) + (f.tip ?? 0) * 0.16 + own.nod * 0.4); ctx.translate(20 + age * 8, -110);
  if (f.head === 'bun') oval(ctx, -122, -34, 38, 38, hair);
  if (f.locks && f.head === 'tail') { curve(ctx, [-96, -52], [[-176, -44], [-158, 60]], [[-150, 120], [-176, 158]], [[-112, 132], [-112, 50]], [[-112, 0], [-84, -8]]); ctx.closePath(); ctx.fillStyle = hair; ctx.fill(); for (const q of [0, 1]) brush(ctx, [-118 - q * 18, -30 + q * 10], [-140 - q * 10, 30], [-140 - q * 10, 104], 1.8, strand); }
  if (f.locks && f.head === 'puffs') oval(ctx, -92, -112, 46, 44, hair);
  if (f.head === 'braids' || f.head === 'bowler') for (let i = 0; i < 8; i++) oval(ctx, -84 - Math.sin(i * 0.5) * 10, 50 + i * 26, 18 - i, 16, i % 2 ? hair : strand);
  const lips = 78 * L;
  const face = () => {
    curve(ctx, [-62, 120], [[-66, 70], [-92, 34]], [[-134, -46], [-86, -132], [-4, -132]], [[58, -132], [90, -92], [84, -36]], [[90, -22], [80, -4]],
      [[88 + hump, 12], [tipX, ny - 6]], [[tipX + 5, ny + 9], [86, ny + 13]], [[88, lips - 14], [97, lips - 8 - open * 0.3]], [[98, lips - 1], [82, lips]], [[98, lips + 3 + open], [92, lips + 12 + open]], [[78, lips + 20 + open], [chinX + 10, 106 * L + open]], [[chinX + 8, 128 * L + open], [chinX - 26, 126 * L + open * 0.8]], [[16, 122 * L + age * 8], [-10, 92]]);
    ctx.lineTo(0, 130); ctx.closePath();
  };
  face(); ctx.fillStyle = skin; ctx.fill(); ctx.save(); face(); ctx.clip();
  curve(ctx, [-100, 34], [[-30, 44], [-6, 62 * L]], [[14, 98 * L], [chinX - 6, 106 * L + open]], [[chinX + 8, 109 * L + open], [chinX + 30, 112 * L + open]]); ctx.lineTo(chinX + 30, 170); ctx.lineTo(-140, 160); ctx.closePath(); ctx.fillStyle = shade; ctx.fill();
  oval(ctx, 52, 34 * L, 13, 8, blend(skin, '#ffc48c', 0.1), 0.5);
  if (look.beard === 'full' || look.beard === 'stubble') { curve(ctx, [-34, 14], [[0, 76], [52, 60 * L]], [[80, 66 * L], [120, 84 * L]]); ctx.lineTo(120, 170); ctx.lineTo(f.locks ? 24 : -60, 150); ctx.closePath(); ctx.fillStyle = look.beard === 'full' ? hair : blend(skin, hair, 0.5); ctx.fill(); }
  if (look.beard === 'full' || look.beard === 'moustache') { curve(ctx, [110, ny + 12], [[64, ny + 14], [46, lips + 4]], [[78, lips - 8], [112, lips - 2]]); ctx.closePath(); ctx.fillStyle = hair; ctx.fill(); }
  ctx.restore();
  // A thin edge: skin of the same tone as the wall would lose its outline in print.
  ctx.save(); ctx.beginPath(); ctx.rect(8, -400, 400, 800); ctx.clip(); face(); ctx.strokeStyle = deep; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  // The wing of the nose, the lips and the corner of the mouth.
  curve(ctx, [92, ny + 10], [[76, ny + 10], [78, ny - 10]]); ctx.strokeStyle = deep; ctx.lineWidth = 3; ctx.stroke(); oval(ctx, 97, ny + 8, 5, 2.4, col('#1b0a0c'), -0.3);
  const up = (f.smile ?? 0) * 9;
  if (sing > 0.05) poly(ctx, [[96, lips - 4], [50, lips - up * 0.4], [90, lips + 10 + open]], '#38100f');
  brush(ctx, [97, lips - 1], [72, lips + 2], [50, lips - up], 2.6, col('#2a0d0f')); if (sing <= 0.05) brush(ctx, [97, lips + 8], [84, lips + 13], [74, lips + 6], 2, blend(skin, col('#8a2f2c'), 0.5));
  // The eye: a wedge, the iris at its front edge seen narrow.
  const shut = Math.max(f.shut ?? 0, own.blink ? 1 : 0); const kind = look.eyes ?? 'round'; const tall = { round: 14, narrow: 8, droop: 11, dot: 8 }[kind] * lerp(1, 1.55, kid); const fall = kind === 'droop' ? 5 : 0;
  oval(ctx, 46, -4, 27, 17, blend(skin, shade, 0.5));
  if (shut < 0.92) { ctx.save(); const o = tall * (1 - shut); curve(ctx, [26, 5 + fall], [[48, -o * 1.6], [66, -o * 0.7]], [[70, 2], [62, 9]], [[44, 11], [26, 5 + fall]]); ctx.closePath(); ctx.fillStyle = col('#f4ead9'); ctx.fill(); ctx.clip(); const ix = 60 - (f.aside ?? 0) * 16; const iy = (f.eye ?? 0) * 6; oval(ctx, ix, iy, 7 + (f.aside ?? 0) * 3, 11, blend(col('#3a2016'), hair, 0.3)); oval(ctx, ix + 1.5, iy, 3.4, 6, '#0d0708'); oval(ctx, ix + 1, iy - 4, 2, 2.6, '#fffaf0'); ctx.restore(); brush(ctx, [22, 5 + fall], [47, -o * 1.75], [71, -o * 0.6], 4.4, col('#1b0f10')); brush(ctx, [30, -tall * 0.8], [50, -tall * 2], [70, -tall * 1.1], 1.5, deep); }
  else { brush(ctx, [23, 6 + fall], [46, 15], [68, 7], 3.6, col('#1b0f10')); for (let i = 0; i < 3; i++) brush(ctx, [58 + i * 4, 9 - i], [66 + i * 5, 14], [72 + i * 5, 13 - i * 2], 1, col('#1b0f10')); }
  const wor = f.worry ?? 0; brush(ctx, [16, -28 + wor * 4 + fall], [48, -45], [82, -28 - wor * 9], 4.6 * (look.brow ?? 1), blend(hair, skin, 0.06));
  if (age) { ctx.save(); ctx.globalAlpha *= 0.15 + age * 0.8; for (const k of [-1, 0, 1]) brush(ctx, [16, 4 + k * 4], [4, 6 + k * 9], [-8, 8 + k * 14], 1.7, deep); brush(ctx, [78, ny + 6], [56, 64], [48, lips + 14], 2.6, deep); brush(ctx, [40, 18], [54, 25], [66, 18], 2, deep); for (const y of [-78, -64]) brush(ctx, [30, y], [56, y - 7], [82, y + 5], 1.7, deep); brush(ctx, [30, lips + 24], [22, 104], [28, 118], 2, deep); brush(ctx, [6, 126], [-6, 150], [2, 176], 2.4, deep); ctx.restore(); }
  // Hair, drawn back to the ear and the nape.
  curve(ctx, [-70, 96], [[-118, 40], [-116, -26]], [[-112, -176], [88, -176], [88, -58]], [[56, -86 - age * 18], [26, -44]], [[16, -6], [0, -8]], [[-40, 0], [-70, 96]]); ctx.closePath(); ctx.fillStyle = f.head === 'cap' || f.head === 'flat' || f.head === 'wrap' ? cloth : hair; ctx.fill();
  for (let i = 0; i < 6; i++) brush(ctx, [70 - i * 20, -104 - Math.sin(i * 0.6) * 22], [20 - i * 18, -118 + i * 5], [-20 - i * 13, -50 + i * 18], 1.7, strand);
  if (f.head === 'cap' || f.head === 'flat') { curve(ctx, [40, -76], [[100, -84], [136, -50]], [[92, -56], [44, -50]]); ctx.closePath(); ctx.fillStyle = blend(cloth, '#120a18', 0.35); ctx.fill(); }
  if (f.head === 'bowler') { curve(ctx, [-88, -88], [[-96, -224], [84, -224], [78, -88]]); ctx.fillStyle = cloth; ctx.fill(); poly(ctx, [[-90, -110], [79, -110], [78, -90], [-88, -90]], blend(cloth, '#fff3dc', 0.75)); oval(ctx, -4, -84, 124, 11, cloth); }
  const bob = f.locks && f.head === 'bob';
  if (bob) { curve(ctx, [30, -60], [[24, 10], [4, 92]], [[-40, 122], [-104, 104]], [[-140, 30], [-108, -60]]); ctx.closePath(); ctx.fillStyle = hair; ctx.fill(); for (let i = 0; i < 5; i++) brush(ctx, [6 - i * 22, -60], [2 - i * 25, 20], [-10 - i * 21, 92 + (i % 2) * 6], 1.8, strand); }
  else { oval(ctx, -12, 16, 17, 27, skin, 0.14); curve(ctx, [-24, 0], [[-14, -18], [2, 2]], [[8, 24], [-10, 40]]); ctx.strokeStyle = deep; ctx.lineWidth = 3.4; ctx.stroke(); curve(ctx, [-14, 6], [[0, 14], [-10, 28]]); ctx.lineWidth = 2.6; ctx.stroke(); }
  if (look.glasses) { ctx.strokeStyle = col(look.glasses); ctx.lineWidth = 4.5; ctx.beginPath(); ctx.ellipse(62, 1, 19, 27, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(43, -4); ctx.lineTo(-10, 2); ctx.stroke(); }
  ctx.restore();
}

/** The wall behind a face, one colour out to the edges. */
export const fill = (ctx: Ctx, v: View, colour: string) => { ctx.fillStyle = colour; ctx.fillRect(-v.hw - MARGIN, -v.hh - MARGIN, (v.hw + MARGIN) * 2, (v.hh + MARGIN) * 2); };
/** The slow step toward a face while a cut runs. */
export const near = (k: number, from: number, to: number) => lerp(from, to, ease(k));
/** A film's faces, by the id of the shot they are cut into. */
export type Faces = Readonly<Record<string, readonly Close[]>>;
export const withFaces = (shots: Film['shots'], faces: Faces) => shots.map((s) => (faces[s.id] ? { ...s, close: faces[s.id]! } : s));
/** The same description as for `closeup`, shown from the side it is turned to: for a face that looks at something beside it. */
export const sideways = (ctx: Ctx, { turn = 0, gaze = [0, 0], ...f }: Closeup) => {
  const face = turn < 0 ? -1 : 1;
  profile(ctx, { ...f, x: f.x - face * f.s * 22, y: f.y + 8, s: f.s * 0.82, face, eye: gaze[1], aside: clamp01(-gaze[0] * face), tip: (f.tip ?? 0) * 0.9 });
};
