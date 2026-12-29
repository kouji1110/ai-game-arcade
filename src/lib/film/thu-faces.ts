import { lerp, ramp, type Close, type Pt } from './engine';
import { person } from './figures';
import { closeup, fill, near, profile } from './closeup';
import { DAY, DEEP, FERN, LAMP, LEAF, INK, LOOKS, MOSS, SNOW, clockFace, rod, sparks } from './thu-props';
import { box, poly } from './kit';
import { THU_TWOS } from './thu-twos';

/** The faces of Thu's film: who waits, and what shows in the face meanwhile. */
export const THU_FACES: Readonly<Record<string, readonly Close[]>> = {
  ...THU_TWOS,
  // She looks from one to the other, as at a game of table tennis.
  market: [{ from: 4, to: 6.4, draw: (ctx, t, k, v) => { fill(ctx, v, LEAF); const g = Math.sin((t - 4) * 4.4) > 0 ? 0.9 : -0.9; closeup(ctx, { ...LOOKS.child, x: 0, y: 20, s: near(k, 1.75, 1.88), grown: 0.05, gaze: [g, -0.3], turn: g * 0.12, smile: 0, t }); } }],
  ask: [{ from: 3.6, to: 5.2, draw: (ctx, t, k, v) => { fill(ctx, v, MOSS); profile(ctx, { ...LOOKS.thu, x: -60, y: 0, s: near(k, 2.05, 2.2), eye: 0.5, tip: 0.2, worry: 0.6, sing: t > 4.4 && t < 4.7 ? 0.16 : 0, t }); sparks(ctx, Math.min(300, v.hw * 0.6), 260, 190, t); } }],
  // He has already gone down once.
  factory: [{ from: 6.9, to: 8.7, draw: (ctx, t, k, v) => { fill(ctx, v, FERN); const glance = ramp(t, 7.6, 7.8); profile(ctx, { ...LOOKS.thu, x: -40, y: 0, s: near(k, 2.05, 2.2), eye: lerp(0.7, 0, glance), aside: glance, smile: 0.1 + glance * 0.5, tip: 0.1, t }); } }],
  crane: [{ from: 4.3, to: 5.9, draw: (ctx, t, k, v) => { fill(ctx, v, MOSS); profile(ctx, { ...LOOKS.paOld, x: -40, y: 20, s: near(k, 2, 2.12), eye: -0.8, tip: -0.5, worry: 0.7, sing: 0.3 + 0.6 * Math.abs(Math.sin(t * 10)), t }); } }],
  phone: [{ from: 5.2, to: 7.6, who: '古賀さん', draw: (ctx, t, k, v) => { fill(ctx, v, SNOW); closeup(ctx, { ...LOOKS.koga, x: 0, y: 10, s: near(k, 1.85, 2), call: 1, gaze: [lerp(-0.2, -0.7, ramp(t, 6, 6.4)), 0.7], worry: 0.7, tip: 0.2, smile: -0.2, sing: t > 6.9 && t < 7.2 ? 0.14 : 0, t }); } }],
  // The machine in his ear has told him everything.
  pay: [{ from: 4.9, to: 7.3, who: '古賀さん', draw: (ctx, t, k, v) => { fill(ctx, v, LEAF); const g = t < 5.6 ? 0 : t < 6.4 ? -0.95 : 0.9; closeup(ctx, { ...LOOKS.koga, x: 0, y: 10, s: near(k, 1.85, 1.98), gaze: [g, t < 5.6 ? 0.4 : 0.1], worry: 0.8, smile: -0.1, t }); box(ctx, 142, 6, 30, 46, 12, DEEP); box(ctx, 150, 14, 13, 13, 6, Math.floor(t * 3) % 2 ? LAMP : LEAF); } }],
  // The hour: the office is at lunch as well, so they eat side by side, heads down at the same moment.
  family: [{ from: 4.9, to: 7, draw: (ctx, t, k, v) => {
    fill(ctx, v, DAY); const slim = v.hw < v.hh; const z = (slim ? 1.2 : 1.9) * near(k, 1, 1.05); ctx.save(); ctx.scale(z, z); ctx.translate(0, 40);
    clockFace(ctx, 0, -140, 40, 11.8 + 0.7 * ramp(t, 4.9, 6.9));
    for (const s of [-1, 1] as const) {
      const up = Math.max(0, Math.sin(t * 6)); const h = s < 0 ? 350 : 372; const x = s * 158; const hand: Pt = [23, lerp(-29, -42, up)];
      const [hx, hy] = [x - s * hand[0] * (h / 100), 150 + hand[1] * (h / 100)]; const top = lerp(58, hy + 4, up);
      person(ctx, { ...(s < 0 ? LOOKS.late : LOOKS.kogaOld), side: true, x, y: 150, h, sit: true, chair: 22, face: -s as 1 | -1, near: hand, far: [18, -20], grip: 0.8, lean: 0.12, nod: 0.26 - up * 0.1, sing: up > 0.4 ? 0.4 : 0, smile: 0.6, t,
        hold: () => {
          for (let i = 0; i < 4; i++) for (const [w, c] of [[8, INK], [4, SNOW]] as const) rod(ctx, [s * (56 + i * 7), 70], [s * (58 + i * 7), top], w, c);
          for (const d of [0, 9]) rod(ctx, [s * 46, top - 4 + d], [hx + s * 14, hy - 4 + d * 0.3], 5, INK);
        } });
    }
    box(ctx, -300, 100, 600, 24, 6, INK); box(ctx, -292, 104, 584, 10, 3, SNOW); box(ctx, -300, 124, 600, 700, 0, MOSS);
    for (const s of [-1, 1]) poly(ctx, [[s * 66 - 40, 62], [s * 66 + 40, 62], [s * 66 + 24, 100], [s * 66 - 24, 100]], INK);
    ctx.restore();
  } }],
  backs: [{ from: 5.5, to: 7.3, draw: (ctx, t, k, v) => { fill(ctx, v, FERN); const slim = v.hw < v.hh; profile(ctx, { ...LOOKS.kogaOld, x: slim ? 120 : 250, y: slim ? -210 : -30, s: near(k, 1.65, 1.72), shut: t > 6.3 && t < 6.7 ? 0 : 1, eye: 0, aside: 1, worry: 0.6, t }); profile(ctx, { ...LOOKS.maOld, x: slim ? -90 : -250, y: slim ? 150 : 20, s: near(k, 1.8, 1.9), shut: 1, smile: 0.1, sing: t > 6.6 && t < 7 ? 0.2 : 0, t }); } }],
  low: [{ from: 2.9, to: 4.8, who: '夫', draw: (ctx, t, k, v) => { fill(ctx, v, DAY); profile(ctx, { ...LOOKS.kogaOld, x: -50, y: 20, s: near(k, 1.95, 2.08), eye: -0.8, tip: -0.4, smile: lerp(0.1, 0.8, ramp(t, 4, 4.4)), sing: t < 3.6 ? 0.3 : 0, aside: ramp(t, 4.1, 4.3), t }); } }],
  aisle: [{ from: 8.8, to: 10.8, draw: (ctx, t, k, v) => { fill(ctx, v, MOSS); closeup(ctx, { ...LOOKS.old, x: 0, y: 10, s: near(k, 1.9, 2.02), gaze: [lerp(0.9, 0, ramp(t, 9.8, 10.1)), lerp(0.5, 0.2, ramp(t, 9.8, 10.1))], turn: 0.2, worry: 0.5, smile: 0.1, t }); } }],
  end: [{ from: 5.6, to: 7.8, draw: (ctx, t, k, v) => { fill(ctx, v, FERN); closeup(ctx, { ...LOOKS.rin, x: 0, y: 10, s: near(k, 1.85, 1.98), gaze: [Math.sin(t * 6.1) * 0.35 * (1 - k), 0.25], worry: 0.4, smile: k * 0.3, t }); } }],
};
