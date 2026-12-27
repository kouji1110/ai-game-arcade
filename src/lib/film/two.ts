import { clamp01, lerp, type Pt, type View } from './engine';
import { profile, type Closeup, type Profile } from './closeup';
import { blend } from './figures';
import { TAU, box, poly, type Ctx } from './kit';

/**
 * Two people from the chest up, the size between whole figures in a set and one face as large as the screen. They are the
 * same persons as the small ones (`look`), seen from the side. Everything is drawn in the units of closeup.ts: eyes at
 * y 0, chin near 120, a nose about 112 before the eyes' middle. Inside `stage`, (0, 0) is the middle between the two at the height of their
 * eyes, and each stands `gap` from it; on a wide screen they are larger and further apart, on a phone both still fit.
 */
export interface Stage { /** How far each stands from the middle. */ gap: number; /** 0 on a phone held upright, 1 at 16:9. */ wide: number; s: number }
export const stageOf = (v: View): Stage => {
  const wide = clamp01((v.hw / v.hh - 0.8) / 0.97);
  const s = lerp(1.42, 1.55, wide);
  return { gap: lerp(276, 430, wide) / s, wide, s };
};
/** `zoom` is the slow step nearer while the cut runs. */
export function stage(ctx: Ctx, v: View, zoom: number, draw: (o: Stage) => void) {
  const o = stageOf(v);
  ctx.save(); ctx.translate(0, lerp(-60, -100, o.wide)); ctx.scale(o.s * zoom, o.s * zoom); draw(o); ctx.restore();
}

/** One of the two, with hair as from the front and a body that goes on below the picture. */
export function bust(ctx: Ctx, { s = 1, ...f }: Omit<Profile, 's' | 'locks'> & { s?: number }) {
  const robe = blend(f.robe, f.tone ?? '#0d1436', f.dim ?? 0);
  profile(ctx, { ...f, s, locks: true });
  // Below the profile's own edge, so that no hem runs across anybody.
  const kid = clamp01(1 - (f.grown ?? 1) * 1.5); const at = (x: number) => x * (1 - kid * 0.34) - 8 * kid; const low = 440 - 34 * kid;
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(s * (f.face ?? 1), s); poly(ctx, [[at(-223 ), low], [at(165), low], [at(174), 1100], [at(-240), 1100]], robe);
  ctx.strokeStyle = blend(robe, '#120a18', 0.72); ctx.lineWidth = 3; for (const [a, b] of [[-224, -240], [166, 174]] as const) { ctx.beginPath(); ctx.moveTo(at(a), low); ctx.lineTo(at(b), 1100); ctx.stroke(); } ctx.restore();
}

export type Grasp = 'fist' | 'point' | 'pinch' | 'open' | 'palm';
interface Arm { skin: string; robe: string; /** The cuff. */ trim?: string; pose: Grasp; /** The thumb is on this side of the hand, seen along the arm: 1 below for an arm reaching right. */ thumb?: 1 | -1; s?: number; tone?: string; dim?: number }
/**
 * An arm from the shoulder over the elbow to a hand. `to` is where the hand holds, or the knuckle of the finger that points;
 * the hand goes on in the direction of the forearm, or of `turn`.
 */
export function arm(ctx: Ctx, shoulder: Pt, elbow: Pt, to: Pt, o: Arm & { turn?: number }) {
  const s = o.s ?? 1; const dim = (c: string) => blend(c, o.tone ?? '#0d1436', o.dim ?? 0);
  const robe = dim(o.robe); const skin = dim(o.skin); const edge = blend(skin, '#1a0a10', 0.62); const seam = blend(robe, '#120a18', 0.72);
  const fore = Math.atan2(to[1] - elbow[1], to[0] - elbow[0]); const turn = o.turn ?? fore;
  // The wrist lies behind the hold, in the direction of the hand.
  const wrist: Pt = [to[0] - Math.cos(turn) * 74 * s, to[1] - Math.sin(turn) * 74 * s];
  const along = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]); const cuff: Pt = [wrist[0] - Math.cos(along) * 26 * s, wrist[1] - Math.sin(along) * 26 * s];
  const pipe = (pts: readonly Pt[], w: number, c: string) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  pipe([cuff, wrist, to], 47 * s, edge); pipe([cuff, wrist, to], 42 * s, skin);
  pipe([shoulder, elbow, cuff], 92 * s, seam); pipe([shoulder, elbow, cuff], 86 * s, robe);
  // No seam round the shoulder: there the sleeve is one with the body.
  ctx.fillStyle = robe; ctx.beginPath(); ctx.arc(...shoulder, 48 * s, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(...cuff); ctx.rotate(along); box(ctx, 26 * s, -45 * s, 18 * s, 90 * s, 6 * s, dim(o.trim ?? o.robe)); ctx.restore();
  hand(ctx, to, turn, o.pose, skin, edge, o.thumb ?? 1, s); ctx.restore();
}
function hand(ctx: Ctx, [x, y]: Pt, turn: number, pose: Grasp, skin: string, edge: string, thumb: 1 | -1, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s * thumb);
  const bone = (pts: readonly Pt[], w: number) => { for (const [c, q] of [[edge, w + 5], [skin, w]] as const) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); } };
  const palm = () => { box(ctx, -72, -37, 82, 74, 28, edge); box(ctx, -74, -34.5, 82, 69, 26, skin); };
  if (pose === 'open' || pose === 'palm') {
    const fan = pose === 'open' ? 1 : 0.25;
    for (const i of [0, 1, 2, 3]) bone([[-12, 25 - i * 17], [[58, 68, 64, 48][i]!, (25 - i * 17) * (1 + fan * 0.55)]], 16);
    palm(); bone([[-40, 26], [-14, 46 + fan * 8], [12, 54 + fan * 14]], 17);
  } else {
    if (pose === 'pinch') bone([[-14, 20], [16, 32], [40, 20]], 16);
    if (pose === 'point') bone([[-10, 22], [40, 24], [84, 22]], 18);
    palm();
    // The folded fingers lie across the palm.
    for (const i of pose === 'fist' ? [3, 2, 1, 0] : [3, 2, 1]) bone([[6, 25 - i * 17], [18, 25 - i * 17], [-12, 24 - i * 17]], 15);
    if (pose === 'pinch') bone([[-44, 34], [-8, 50], [36, 26]], 16); else bone([[-46, 32], [-22, 42], [4, 32]], 16);
  }
  ctx.restore();
}

/** Somebody from behind, for a look over the shoulder: hair, one ear, the neck and the shoulders. The ear and the cheek show on the side `face`. */
export function nape(ctx: Ctx, f: Pick<Closeup, 'look' | 'skin' | 'robe' | 'trim' | 'hair' | 'head' | 'tone' | 'dim' | 'x' | 'y' | 's' | 'tilt'> & { face?: 1 | -1 }) {
  const col = (c: string) => blend(c, f.tone ?? '#0d1436', f.dim ?? 0); const hair = col(f.hair ?? '#1d1211'); const skin = col(f.skin ?? '#dda47c'); const robe = col(f.robe); const line = blend(robe, '#120a18', 0.72); const strand = blend(hair, '#ffd9a8', 0.22);
  const oval = (x: number, y: number, rx: number, ry: number, c: string, turn = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); ctx.fill(); };
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.s * (f.face ?? 1), f.s);
  box(ctx, -40, 60, 82, 150, 20, blend(skin, '#1f0d12', 0.3));
  ctx.beginPath(); ctx.moveTo(-54, 156); ctx.bezierCurveTo(-110, 178, -196, 180, -222, 300); ctx.lineTo(-240, 1100); ctx.lineTo(250, 1100); ctx.lineTo(226, 300); ctx.bezierCurveTo(200, 180, 110, 178, 54, 156); ctx.quadraticCurveTo(0, 176, -54, 156); ctx.fillStyle = robe; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = col(f.trim); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-54, 156); ctx.quadraticCurveTo(0, 176, 54, 156); ctx.stroke();
  ctx.translate(0, 110); ctx.rotate(f.tilt ?? 0); ctx.translate(0, -110);
  // The cheek and the jaw stand out a little past the hair; the ear before them.
  oval(34, 36, 56, 74, skin, -0.12); oval(0, -20, 88, 108, hair); oval(77, 18, 13, 26, blend(skin, '#1a0a10', 0.6), 0.14); oval(77, 18, 10.5, 23.5, skin, 0.14);
  ctx.strokeStyle = strand; ctx.lineWidth = 2.4; for (let i = -3; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * 24, -112 + Math.abs(i) * 11); ctx.quadraticCurveTo(i * 25, -40, i * 5, -2); ctx.stroke(); }
  if (f.head === 'tail') { ctx.beginPath(); ctx.moveTo(-20, 4); ctx.bezierCurveTo(-60, 70, -34, 170, -46, 262); ctx.bezierCurveTo(-6, 240, 40, 150, 20, 4); ctx.closePath(); ctx.fillStyle = hair; ctx.fill(); ctx.strokeStyle = strand; ctx.lineWidth = 2; for (const q of [-12, 0, 11]) { ctx.beginPath(); ctx.moveTo(q, 14); ctx.quadraticCurveTo(q - 16, 110, q - 20, 214); ctx.stroke(); } box(ctx, -23, -4, 46, 15, 6, col(f.trim)); }
  ctx.restore();
}
