import { MARGIN, clamp01, lerp, ramp, rand, type Close, type Pt, type View } from './engine';
import { closeup, fill, near, type Closeup } from './closeup';
import { alive, blend, type Face } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';

/** One face each, small and large, so that people are known again from scene to scene. */
export const AMI_CHILD: Face = { wide: 1.03, jaw: 0.3, eyes: 'round', nose: 'round' };
export const AMI: Face = { wide: 0.98, long: 1.03, jaw: 0.25, eyes: 'round', brow: 1.2, nose: 'round', stout: 0.96 };
export const FATHER: Face = { wide: 0.92, long: 1.1, jaw: 0.75, eyes: 'droop', brow: 1.7, nose: 'long', beard: 'full', lines: 0.7 };
export const FATOU: Face = { wide: 1.08, long: 0.96, jaw: 0.45, eyes: 'dot', brow: 1.5, nose: 'small' };
export const MOTHER: Face = { wide: 1.05, jaw: 0.6, eyes: 'narrow', brow: 1.6, nose: 'round', lines: 0.4, stout: 1.12 };
export const SHOPMAN: Face = { wide: 1.1, long: 0.97, jaw: 0.85, eyes: 'dot', brow: 1.6, nose: 'round', beard: 'moustache', stout: 1.22 };
export const ENGINEER: Face = { wide: 0.9, long: 1.08, jaw: 0.5, eyes: 'narrow', nose: 'long', glasses: '#e8dcc0', stout: 0.88 };
export const SINGER: Face = { wide: 1.12, long: 0.94, jaw: 0.35, eyes: 'droop', brow: 0.8, nose: 'round', lines: 0.95, stout: 1.2 };

const [SAND, CLAY, RUST, INDIGO, DEEP, CREAM, BROWN, SUN] = ['#f3e2c4', '#d98a5b', '#b9532f', '#24387f', '#16225a', '#fbf1dc', '#3d2417', '#ffb52e'];
const SKIN = '#6b3d28';
/** What each of them wears in the wide picture of the same scene (aminata.ts). */
const WHO = {
  father: { look: FATHER, skin: '#5a3223', robe: INDIGO, trim: CREAM, head: 'short', cloth: CREAM },
  child: { look: AMI_CHILD, skin: SKIN, grown: 0.1, robe: SUN, trim: RUST, head: 'puffs' },
  mother: { look: MOTHER, skin: SKIN, robe: RUST, trim: SUN, head: 'wrap', cloth: INDIGO },
  girl: { look: AMI, skin: SKIN, grown: 0.85, robe: CREAM, trim: CLAY, head: 'braids' },
  seller: { look: AMI, skin: SKIN, robe: DEEP, trim: SUN, head: 'wrap', cloth: SUN },
  shopman: { look: SHOPMAN, skin: SKIN, robe: INDIGO, trim: CREAM, head: 'short', cloth: CREAM },
  engineer: { look: ENGINEER, skin: SKIN, robe: '#e8dcc0', trim: INDIGO, head: 'short', cloth: DEEP },
  singer: { look: SINGER, skin: SKIN, robe: '#2f5a53', trim: SUN, head: 'grey', hair: '#b9b2a8' },
  recorder: { look: AMI, skin: SKIN, robe: INDIGO, trim: SUN, head: 'wrap', cloth: RUST },
  teacher: { look: AMI, skin: SKIN, robe: RUST, trim: SUN, head: 'wrap', cloth: INDIGO },
  fatou: { look: FATOU, skin: SKIN, grown: 0.5, robe: SUN, trim: RUST, head: 'braids' },
} as const;

const wide = (v: View) => v.hw + MARGIN;
const wideness = (v: View) => clamp01((v.hw / v.hh - 0.8) / 0.97);
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** Seen from the front, with a body that goes on below the picture. */
function front(ctx: Ctx, f: Closeup) {
  const half = (186 * (f.look?.stout ?? 1) * (f.grown === undefined ? 1 : lerp(0.56, 1, f.grown)) + 13) * f.s;
  box(ctx, f.x - half, f.y + 400 * f.s, half * 2, 900, 0, f.robe); const lit = f.lit ?? 1;
  box(ctx, lit > 0 ? f.x - half : f.x + 96 * f.s, f.y + 400 * f.s, half - 96 * f.s, 900, 0, blend(f.robe, '#120a18', 0.24));
  closeup(ctx, f);
}
type Worn = Parameters<typeof bust>[1];
/** Something on the head of somebody seen from the side: it turns with the head, as in `profile`. */
function onHead(ctx: Ctx, f: Worn, draw: () => void) {
  const s = f.s ?? 1; ctx.save(); ctx.translate(f.x, f.y); ctx.scale(s * (f.face ?? 1), s); ctx.translate(-20, 110); ctx.rotate((f.tilt ?? 0) + (f.tip ?? 0) * 0.16 + alive(f.robe + f.trim + f.head, f.t).nod * 0.4); ctx.translate(20 + (f.look?.lines ?? 0) * 8, -110); draw(); ctx.restore();
}
/** The round cap without a peak that the men wear in the wide pictures. */
const capped = (ctx: Ctx, f: Worn) => { bust(ctx, f); onHead(ctx, f, () => {
  ctx.beginPath(); ctx.moveTo(93, -62); ctx.bezierCurveTo(100, -196, -124, -196, -119, -46); ctx.quadraticCurveTo(-10, -92, 93, -62); ctx.closePath(); ctx.fillStyle = f.cloth!; ctx.fill(); ctx.strokeStyle = blend(f.cloth!, '#120a18', 0.6); ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-116, -72); ctx.quadraticCurveTo(-8, -116, 94, -84); ctx.stroke();
}); };
/** The folds of a headscarf: dark, with the light on the edge of each. */
function folds(ctx: Ctx, cloth: string, from: (i: number) => readonly [Pt, Pt, Pt]) {
  for (let i = 0; i < 4; i++) for (const [c, w, o] of [[blend(cloth, '#ffffff', 0.62), 4, -6], [blend(cloth, '#0a0610', 0.75), 6, 0]] as const) { const [a, q, b] = from(i); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1] + o); ctx.quadraticCurveTo(q[0], q[1] + o, b[0], b[1] + o); ctx.stroke(); }
}
/** Wound high, as in the wide pictures; from the side. */
const scarfed = (ctx: Ctx, f: Worn) => { bust(ctx, f); onHead(ctx, f, () => {
  ctx.beginPath(); ctx.moveTo(90, -48); ctx.bezierCurveTo(124, -226, -120, -246, -152, -92); ctx.bezierCurveTo(-162, -30, -120, 12, -84, 22); ctx.quadraticCurveTo(-36, -46, 90, -48); ctx.closePath(); ctx.fillStyle = f.cloth!; ctx.fill(); ctx.strokeStyle = blend(f.cloth!, '#0a0610', 0.75); ctx.lineWidth = 5; ctx.stroke();
  ctx.clip(); folds(ctx, f.cloth!, (i) => [[100, -66 - i * 27], [-30, -84 - i * 34], [-150 + i * 8, 4 - i * 42]]);
  }); onHead(ctx, f, () => disc(ctx, -12, 50, 8, SUN)); };
/** The same from the front, with her headphones over it where she wears them. */
function scarf(ctx: Ctx, f: Closeup, cans = false) {
  const w = f.look?.wide ?? 1; ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.s, f.s); ctx.translate(0, 110); ctx.rotate(f.tilt ?? 0); ctx.translate(0, -110 + (f.tip ?? 0) * 7.2);
  ctx.save(); ctx.beginPath(); ctx.moveTo(-93 * w, -18); ctx.bezierCurveTo(-138 * w, -232, 138 * w, -232, 93 * w, -18); ctx.quadraticCurveTo(0, -86, -93 * w, -18); ctx.closePath(); ctx.fillStyle = f.cloth!; ctx.fill(); ctx.strokeStyle = blend(f.cloth!, '#0a0610', 0.75); ctx.lineWidth = 5; ctx.stroke(); ctx.clip();
  folds(ctx, f.cloth!, (i) => [[-110 * w, -40 - i * 30], [10, -78 - i * 42], [110 * w, -56 - i * 24]]); ctx.restore();
  if (cans) { const o = (f.turn ?? 0) * 16; for (const [c, q] of [[BROWN, 21], [CREAM, 14]] as const) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(-94 * w - o, 0); ctx.bezierCurveTo(-128 * w, -236, 128 * w, -236, 94 * w - o, 0); ctx.stroke(); }
    for (const q of [-1, 1]) { box(ctx, q * 97 * w - o - 21, -26, 42, 82, 19, BROWN); box(ctx, q * 97 * w - o - 16, -21, 32, 72, 15, CREAM); } }
  ctx.restore();
}
/** The cream bands woven into a robe, and the half of it that lies in shadow (`dark`: from here to the front). */
function bands(ctx: Ctx, f: Worn, { front: ahead = false, dark = false, trim = f.trim }: { front?: boolean; dark?: boolean; trim?: string } = {}) {
  const s = f.s ?? 1; const old = (f.look?.lines ?? 0) * 16; const kid = clamp01(1 - (f.grown ?? 1) * 1.5); const sh = 186 * (f.look?.stout ?? 1);
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(s * (f.face ?? 1), s); if (kid) { ctx.translate(-8 * kid, -34 * kid); ctx.scale(1 - kid * 0.34, 1); }
  ctx.beginPath();
  if (ahead) { ctx.moveTo(34 - sh, 186); ctx.quadraticCurveTo(-sh, 198, -sh - 12, 420); ctx.lineTo(-sh - 12, 1100); ctx.lineTo(sh + 12, 1100); ctx.lineTo(sh + 12, 420); ctx.quadraticCurveTo(sh, 198, sh - 34, 186); ctx.closePath(); }
  else { ctx.moveTo(-90 - old, 154); ctx.quadraticCurveTo(-194 - old, 200, -224, 460); ctx.lineTo(-238, 1100); ctx.lineTo(172, 1100); ctx.lineTo(166, 460); ctx.quadraticCurveTo(148, 264, 46, 197); ctx.quadraticCurveTo(-20, 219, -90 - old, 154); ctx.closePath(); }
  ctx.clip(); if (dark) box(ctx, -10, 150, 400, 1000, 0, blend(f.robe, '#120a18', 0.24));
  for (let i = 0; i < 16; i++) { const y = 252 + Math.floor(i / 2) * 92 + (i % 2) * 40; const h = i % 2 ? 22 : 9; box(ctx, -300, y - 4, 600, h + 8, 0, blend(f.robe, '#120a18', 0.7)); box(ctx, -300, y, 600, h, 0, trim); }
  ctx.restore();
}
/** One of the tapes she has carried all morning. */
function carton(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string) {
  box(ctx, x - w / 2 - 3, y - 3, w + 6, h + 6, 8, BROWN); box(ctx, x - w / 2, y, w, h, 6, colour);
  box(ctx, x - w * 0.24, y + h * 0.28, w * 0.48, h * 0.42, 3, colour === CREAM ? CLAY : CREAM); box(ctx, x - w * 0.17, y + h * 0.45, w * 0.34, 6, 2, BROWN);
}
/** The dress on the washing line, as in the wide picture: sleeves spread, blue, with the undyed dots. `w` 1 is its full width. */
function dress(ctx: Ctx, w: number, line: number, sway: number) {
  const at = (x: number, y: number): Pt => [x * w + sway * ((y - line) / 520), y];
  const out = lerp(1, 1 / w, 0.75);
  const half: Pt[] = [[-46, line], [-92, line + 6], [-252 * out, line + 108], [-226 * out, line + 176], [-180 * out, line + 164], [-112, line + 122], [-160, 262], [0, 268]];
  const shape = [...half, ...half.slice(0, -1).toReversed().map(([x, y]) => [-x, y] as Pt)].map(([x, y]) => at(x, y)); poly(ctx, shape, INDIGO);
  ctx.save(); ctx.beginPath(); shape.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.clip();
  for (let row = 0; row < 14; row++) for (let i = -6; i < 7; i++) disc(ctx, (i + (row % 2 ? 0.5 : 0)) * 50, line + 28 + row * 44, 7, '#c9d6f2');
  ctx.restore();
}
/** The dots of her robe, on the chest of somebody seen from the side, the front or behind. */
function dots(ctx: Ctx, x: number, y: number, s: number, kind: 'side' | 'front' | 'back' = 'side') {
  const rows: readonly (readonly [number, readonly number[]])[] = kind === 'side' ? [[238, [-120, -66, 26]], [280, [-150, -96, -34, 20, 78]], [324, [-176, -122, -62, 0, 56, 112]]] : [[206, [-104, -52, 52, 104]], [240, [-132, -78, -26, 26, 78, 132]], [272, [-160, -106, -52, 0, 52, 106, 160]], [314, [-134, -80, -26, 26, 80, 134, 188, -188]]];
  for (const [py, xs] of rows) for (const px of xs) disc(ctx, x + px * s, y + py * s, 7.5 * s, SUN);
}

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const AMINATA_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // He goes down until his eyes are where hers are, to see the snow from there.
  snow: [{ from: 5.3, to: 7.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, CLAY); stage(ctx, v, near(k, 1, 1.03), ({ gap, wide: w }) => {
      const x0 = gap * lerp(1.06, 0.8, w); const cx = gap * lerp(0.24, 0.1, w); box(ctx, x0 - 8, -520, 2000, 780, 0, BROWN); box(ctx, x0, -520, 2000, 772, 0, '#a9c4d8');
      poly(ctx, [[x0, 130], [x0 + 200, 90], [x0 + 700, 120], [x0 + 2000, 252], [x0, 252]], '#fffdf6');
      for (const [tx, ty, q] of [[108, 118, 1], [226, 98, 1.3]] as const) for (let i = 0; i < 3; i++) poly(ctx, [[x0 + tx - (24 + i * 9) * q, ty - 60 + i * 26], [x0 + tx, ty - 112 + i * 22], [x0 + tx + (24 + i * 9) * q, ty - 60 + i * 26]], '#2f5a53');
      for (let i = 0; i < 46; i++) disc(ctx, x0 + 14 + rand(i + 50) * 560, -430 + ((rand(i) * 640 + t * (40 + rand(i + 9) * 40)) % 640), 5 + rand(i + 90) * 6, '#fffdf6');
      const down = ramp(t, 5.55, 6.4); const up = ramp(t, 6.45, 6.75);
      const dad: Worn = { ...WHO.father, x: -gap * 1.05 + down * 6, y: lerp(lerp(-190, -104, w), 34, down), s: 1.04, face: 1, tip: lerp(0.9, -1.4, up), eye: lerp(0.9, -0.8, up), worry: lerp(0, 0.6, up), smile: lerp(0.2, 0.8, up), t: 2 };
      capped(ctx, dad); bands(ctx, dad);
      const she: Worn = { ...WHO.child, x: cx, y: 92, s: 0.68, face: 1, tip: -1.4, eye: -0.8, worry: 0.6, smile: 0.7, sing: 0.3, t: 2 };
      bust(ctx, she); bands(ctx, she);
      arm(ctx, [cx - 6, 276], [cx + 36, 322], [x0 - 22, 176 + Math.sin(t * 6) * 5], { ...WHO.child, pose: 'point', turn: -0.75, thumb: -1, s: 0.48 });
    });
  } }],
  // Her mother looks round the dress to see what she makes of it, and is caught.
  dress: [{ from: 6.1, to: 8.35, draw: (ctx, t, k, v) => {
    fill(ctx, v, SAND); stage(ctx, v, near(k, 1, 1.03), ({ gap, wide: w }) => {
      const line = lerp(-330, -262, w); box(ctx, -1400, line - 6, 2800, 8, 0, BROWN);
      const seen = ramp(t, 7.1, 7.25); const flip = ramp(t, 7.35, 7.5); const glad = ramp(t, 7.5, 7.85); const out = ramp(t, 6.15, 6.6);
      const mx = -lerp(212, 332, w); const s = lerp(0.8, 0.88, w); const y = lerp(40, 44, w);
      if (flip < 1) {
        const ma: Closeup = { ...WHO.mother, x: lerp(lerp(-40, mx + 20, out), mx, flip), y, s, turn: lerp(0.55, -0.5, flip), tilt: lerp(0.16 * out, 0, flip), gaze: [0.95, 0.15], worry: lerp(0.5, 0.9, seen), smile: 0.2, lit: 1, t: 2 };
        front(ctx, ma); scarf(ctx, ma); bands(ctx, ma, { front: true, trim: CREAM });
      } else { const ma: Worn = { ...WHO.mother, x: mx, y, s, face: -1, tip: -0.75, eye: -0.5, worry: -0.3, smile: -0.5, t: 2 }; scarfed(ctx, ma); bands(ctx, ma, { dark: true, trim: CREAM }); }
      dress(ctx, lerp(0.6, 1, w), line, Math.sin(t * 1.6) * 8);
      const she = lerp(212, 330, w); bust(ctx, { ...WHO.girl, x: she, y, s, face: -1, tip: lerp(0.95, 0.05, seen), eye: lerp(0.9, -0.05, seen), smile: lerp(0.2, 1, glad), worry: 0.3, t: 2 });
      arm(ctx, [she + 16, 290], [she + 6, 390], [lerp(78, 142, w), 238], { ...WHO.girl, pose: 'pinch', turn: Math.PI * 1.08, thumb: -1, trim: CLAY, s: 0.9 });
    });
  } }],
  // Eyes shut, he is still humming when the cassette is there.
  cassette: [{ from: 2.5, to: 4.75, draw: (ctx, t, k, v) => {
    fill(ctx, v, CLAY); stage(ctx, v, near(k, 1, 1.04), ({ gap }) => {
      // The awning of the market.
      for (let i = -9; i < 9; i++) { const c = i % 2 ? CREAM : RUST; box(ctx, i * 92, -900, 92, 700, 0, c); disc(ctx, i * 92 + 46, -200, 46, c); }
      const up = ramp(t, 3.2, 3.55); const sees = ramp(t, 4.05, 4.15); const beat = Math.sin(t * 7) * (1 - sees);
      const he: Worn = { ...WHO.shopman, x: gap + 18 + beat * 5 + sees * 16, y: 22 + sees * -8, face: -1, tip: lerp(0.2, -0.7, sees) + beat * 0.3, tilt: beat * 0.04, shut: 1 - sees, eye: 0.35, worry: lerp(0.4, 1, sees) - ramp(t, 4.35, 4.5) * 0.7, smile: lerp(0.3, 1, ramp(t, 4.35, 4.5)), sing: lerp(0.3 + 0.3 * Math.abs(beat), 0.7, sees) * (1 - ramp(t, 4.35, 4.5)), t: 2 }; capped(ctx, he); bands(ctx, he);
      scarfed(ctx, { ...WHO.seller, x: -gap - 10, y: 6, s: 0.92, face: 1, tip: lerp(0.3, -0.1, up), tilt: lerp(0.1, 0, up), shut: 1 - ramp(t, 3, 3.1), eye: 0.1, smile: lerp(0.3, 1, up), t: 2 }); dots(ctx, -gap - 10, 6, 0.92);
      const at = to([-gap * 0.3, 420], [-18, 150], up); ctx.save(); ctx.translate(at[0] + 30, at[1] - 34); ctx.rotate(-0.08);
      box(ctx, -83, -55, 166, 110, 9, BROWN); box(ctx, -78, -50, 156, 100, 7, CREAM); box(ctx, -62, -38, 124, 52, 5, RUST); for (const q of [-32, 32]) { disc(ctx, q, -12, 15, CREAM); disc(ctx, q, -12, 6, BROWN); } box(ctx, -40, 24, 80, 8, 2, BROWN); ctx.restore();
      arm(ctx, [-gap - 20, 260], [-gap + 26, 372], [at[0] - 6, at[1] + 26], { ...WHO.seller, pose: 'pinch', turn: -0.35, thumb: -1 });
      box(ctx, -1400, 330, 2800, 900, 0, RUST); box(ctx, -1400, 330, 2800, 14, 0, BROWN);
    });
  } }],
  // Two boxes less, and there is somebody behind them.
  boxes: [{ from: 6, to: 8.3, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#c7b08a'); stage(ctx, v, near(k, 1, 1.03), ({ gap }) => {
      const take = ramp(t, 6.45, 7.1); const met = ramp(t, 7.25, 7.6); const x = -gap * 0.82; const [bw, bh] = [300, 112];
      const she: Closeup = { ...WHO.seller, x, y: 42, s: 0.98, turn: 0.28, gaze: [0.85, -0.2], shut: t > 7.05 && t < 7.17 ? 1 : 0, worry: lerp(0.7, 0.3, met), smile: lerp(0, 1, met), lit: 1, t: 2 }; front(ctx, she); scarf(ctx, she); dots(ctx, x, 48, 0.98, 'front');
      for (const i of [3, 2]) carton(ctx, x + (i - 2) * 6, -64 + i * bh + take * 26, bw, bh - 4, [CREAM, CLAY, CREAM, SUN][i]!);
      for (const q of [-1, 1] as const) arm(ctx, [x + q * 158, 296], [x + q * 196, 410], [x + q * (bw / 2 - 8), 236 + take * 26], { ...WHO.seller, pose: 'fist', turn: -Math.PI / 2 - q * 0.75, thumb: q, s: 0.8 });
      capped(ctx, { ...WHO.engineer, x: gap + 34, y: -54, face: -1, tip: lerp(0, 0.35, met), eye: lerp(0.1, 0.5, met), smile: lerp(0, 0.8, met), t: 2 });
      const off = to([x, -64], [gap - 104, 92], take); const lift = -Math.sin(take * Math.PI) * 50;
      for (const i of [1, 0]) carton(ctx, off[0] + i * 5, off[1] + i * bh + lift, bw, bh - 4, i ? SUN : CLAY);
      arm(ctx, [gap + 70, 240], [lerp(gap + 60, gap + 156, take), 372], [off[0] + bw / 2 - 30, off[1] + bh + lift + 62], { ...WHO.engineer, pose: 'palm', turn: Math.PI * lerp(1.12, 1.16, take), thumb: 1 });
    });
  } }],
  // Over her shoulder: the song swings, and the microphone has to go where the mouth goes.
  shelf: [{ from: 4.2, to: 6.7, draw: (ctx, t, k, v) => {
    const w = wideness(v); fill(ctx, v, CLAY); const z = near(k, 1, 1.04); ctx.save(); ctx.scale(z, z);
    // Her kitchen: bowls on a board.
    const board = lerp(-420, -330, w); box(ctx, -wide(v), board, wide(v) * 2, 16, 0, BROWN); for (let i = -7; i < 8; i++) { const bx = i * 170 + 40; for (const [rad, c] of [[62, BROWN], [56, i % 2 ? CREAM : INDIGO]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx, board - 64, rad, 0, Math.PI); ctx.fill(); } }
    const swing = (q: number) => Math.sin((q - 4.2) * 2.7 + 2.6); const s = lerp(1.75, 1.85, w); const cx = lerp(110, 170, w); const sway = swing(t); const x = cx + sway * lerp(90, 130, w);
    front(ctx, { ...WHO.singer, x, y: -80, s, tilt: sway * 0.16, turn: -0.15 + sway * 0.1, shut: 1, sing: 0.4 + 0.45 * Math.abs(Math.sin(t * 5)), smile: 0.7, worry: 0.5, lit: -1, t: 3 });
    bands(ctx, { ...WHO.singer, x, y: -80, s, t: 3 }, { front: true, trim: CREAM });
    const late = swing(t - 0.32); const hand: Pt = [cx + late * lerp(80, 120, w) - 74 * 1.2, 190];
    ctx.save(); ctx.translate(...hand); ctx.rotate(0.6); box(ctx, -15, -90, 30, 150, 10, '#1c1210'); box(ctx, -31, -150, 62, 84, 30, '#1c1210'); box(ctx, -27, -146, 54, 76, 27, CREAM); for (const q of [-128, -110, -92]) box(ctx, -22, q, 44, 5, 2, '#1c1210'); ctx.restore();
    const ax = lerp(-300, -500, w);
    arm(ctx, [ax + 180, 520], [ax + 330, 640], hand, { ...WHO.recorder, pose: 'fist', turn: -1.1, thumb: -1, s: 1.5 });
    for (let i = 0; i < 5; i++) { const [dx, dy] = to([hand[0] - 78, hand[1] + 170], [ax + 330, 640], i / 5 + (i % 2) * 0.02); disc(ctx, dx, dy + (i % 2 ? 26 : -22), 13, SUN); }
    const [ay, as] = [lerp(120, 20, w), 1.9]; const tilt = late * 0.05;
    nape(ctx, { ...WHO.recorder, hair: RUST, x: ax, y: ay, s: as, tilt }); dots(ctx, ax, ay, as, 'back');
    ctx.save(); ctx.translate(ax, ay); ctx.scale(as, as); ctx.translate(0, 110); ctx.rotate(tilt); ctx.translate(0, -110);
    // The cloth round her head, wound across and tied at the nape.
    ctx.fillStyle = RUST; ctx.beginPath(); ctx.ellipse(0, -36, 95, 118, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineCap = 'round'; ctx.strokeStyle = BROWN; ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-84 + i * 5, 6 - i * 27); ctx.quadraticCurveTo(-10, 62 - i * 44, 84 - i * 9, -20 - i * 25); ctx.stroke(); }
    for (const q of [-1, 1]) { poly(ctx, [[0, 58], [q * 44, 86], [q * 30, 122], [q * 6, 76]], BROWN); poly(ctx, [[0, 62], [q * 39, 88], [q * 28, 114], [q * 6, 74]], RUST); } disc(ctx, 0, 66, 17, BROWN); disc(ctx, 0, 66, 13, RUST);
    for (const [c, q] of [[BROWN, 21], [CREAM, 15]] as const) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(-90, 10); ctx.bezierCurveTo(-104, -172, 104, -172, 90, 10); ctx.stroke(); }
    for (const q of [-1, 1]) { box(ctx, q * 94 - 22, -26, 44, 84, 20, BROWN); box(ctx, q * 94 - 17, -21, 34, 74, 16, CREAM); }
    ctx.restore(); ctx.restore();
  } }],
  // It holds. The girl looks up to see whether it was right.
  hands: [{ from: 7, to: 9.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, RUST); stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      poly(ctx, [[-70, -226], [70, -226], [560, 240], [-560, 240]], '#ffdf9c'); box(ctx, -4, -900, 8, 640, 0, BROWN); poly(ctx, [[-28, -286], [28, -286], [86, -218], [-86, -218]], BROWN);
      const free = ramp(t, 7.55, 7.9); const asks = ramp(t, 7.85, 8.05); const yes = ramp(t, 8.25, 8.45); const press = 1 - free;
      const ma: Closeup = { ...WHO.teacher, headphones: true, x: gap * 0.62, y: -8, s: 0.96, turn: lerp(-0.12, -0.34, yes), tilt: -0.05 - yes * 0.05, tip: lerp(0.9, 0.35, yes), gaze: [lerp(-0.3, -0.9, yes), lerp(0.95, 0.45, yes)], worry: 0.25, smile: lerp(0, 1, yes), shut: 0.5 * (1 - yes), lit: -1, t: 2 }; front(ctx, ma); scarf(ctx, ma, true); dots(ctx, ma.x, ma.y - 14, ma.s, 'front');
      front(ctx, { ...WHO.fatou, x: -gap * 0.66, y: 46, s: 0.9, turn: lerp(0.12, 0.42, asks), tip: lerp(0.95, -0.5, asks), gaze: [lerp(0.3, 0.9, asks), lerp(0.95, -0.7, asks)], worry: lerp(-0.1, 0.8, asks), smile: lerp(-0.1, 1, ramp(t, 8.45, 8.7)), shut: 0.45 * (1 - asks), lit: 1, t: 2 });
      box(ctx, -1400, 206, 2800, 900, 0, '#6b4630'); box(ctx, -1400, 206, 2800, 8, 0, BROWN);
      box(ctx, -1400, 226, 2800, 40, 0, BROWN); box(ctx, -1400, 231, 2800, 26, 0, '#c78a55'); box(ctx, -36, 222, 72, 48, 4, '#fffdf6');
      arm(ctx, [-gap * 0.66 - 92, 200], [-gap * 0.66 - 104, 292], to([-26, 240], [-gap * 0.44, 256], free), { ...WHO.fatou, pose: free > 0.3 ? 'fist' : 'pinch', turn: -0.35, thumb: 1, s: 0.72 });
      arm(ctx, [gap * 0.62 + 128, 196], [gap * 0.62 + 132, 300], [lerp(gap * 0.44, 22, press), 238 + 4 * press], { ...WHO.teacher, pose: free > 0.3 ? 'fist' : 'point', turn: Math.PI * 1.12, thumb: -1, s: 0.86 });
    });
  } }],
};
