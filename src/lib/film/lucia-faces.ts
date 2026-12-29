import { MARGIN, lerp, ramp } from './engine';
import { closeup, sideways, fill, near, type Faces } from './closeup';
import { box, disc } from './kit';
import { LUCIA_TWOS } from './lucia-twos';
import { LAMP, LOOKS, NIGHT, TERUYO } from './lucia-props';

/**
 * The faces of Lucía's film seen close: she listens, all her life. By the id of the shot. The times follow the
 * bells of each shot (RINGS in lucia.ts), which go on sounding under the face.
 */
export const LUCIA_FACES: Faces = {
  ...LUCIA_TWOS,
  // A voice she knows and a face she never sees: she looks at the place where it would be.
  two: [{ from: 3, to: 5.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#1a2c49');
    for (let i = -5; i <= 5; i++) for (let j = 0; j < 7; j++) disc(ctx, i * 170 + 60, -430 + j * 140, 15, (i * 3 + j) % 7 === 2 ? LAMP : '#0f1c33');
    closeup(ctx, { ...LOOKS.young, headphones: true, x: 0, y: 0, s: near(k, 2.7, 2.9), turn: lerp(0.02, -0.16, ramp(t, 3.7, 4.2)), tilt: -0.05, gaze: t < 3.7 ? [0, 0.7] : [-0.8, -0.25], shut: t > 3.62 && t < 3.76 ? 1 : 0, smile: lerp(-0.1, 0.7, ramp(t, 4.2, 4.8)), tone: NIGHT, dim: 0.16, lit: 1, t: 2 });
  } }],
  // Noon and two in the morning. Neither has a word the other knows; both have waited.
  osaka: [{ from: 6.1, to: 7.9, draw: (ctx, t, k, v) => {
    const half = v.hw / 2;
    // On an upright screen each has a narrow half.
    const size = v.hw < 640 ? 1.9 : 2.25;
    for (const side of [-1, 1] as const) {
      ctx.save(); ctx.beginPath(); ctx.rect(side < 0 ? -v.hw - MARGIN : 5, -v.hh - MARGIN, v.hw + MARGIN - 5, (v.hh + MARGIN) * 2); ctx.clip();
      fill(ctx, v, side < 0 ? '#efc684' : '#16233f');
      const smile = lerp(-0.1, 1, side < 0 ? ramp(t, 6.8, 7.2) : ramp(t, 7.1, 7.5));
      closeup(ctx, side < 0
        ? { ...LOOKS.mid, headphones: true, x: -half, y: -20, s: near(k, size, size * 1.07), turn: 0.16, gaze: [0.8, -0.1], smile, lit: 1, t: 4 }
        : { ...TERUYO, headphones: true, x: half, y: -20, s: near(k, size, size * 1.07), turn: -0.16, gaze: [-0.8, -0.1], smile, tone: NIGHT, dim: 0.14, lit: -1, t: 3 });
      ctx.restore();
    }
    box(ctx, -5, -v.hh - MARGIN, 10, (v.hh + MARGIN) * 2, 0, '#0d1524');
  } }],
  // She draws breath to say that she knows the house. She lets it out again.
  twelve: [{ from: 6.3, to: 8.8, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#0f1c31'); box(ctx, v.hw * 0.45, -v.hh - MARGIN, v.hw, (v.hh + MARGIN) * 2, 0, '#1a2c46');
    const say = ramp(t, 7, 7.3) * (1 - ramp(t, 7.8, 8.1));
    closeup(ctx, { ...LOOKS.mid, headphones: true, x: -10, y: -10 - say * 6, s: near(k, 2.75, 3), turn: 0.1, tip: 0.2 - say * 0.35 + 0.5 * ramp(t, 7.9, 8.4), gaze: t < 7 ? [0.5, 0.5] : t < 7.9 ? [0.7, -0.35] : [0.1, 0.95], worry: 0.8, sing: say * 0.4, smile: -0.8, tone: '#0d1524', dim: 0.3, lit: 1, t: 4 });
  } }],
  // Thirty-four years. It takes two seconds.
  known: [{ from: 4.7, to: 6.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#b3bdb7');
    for (let i = -7; i <= 7; i++) for (let j = -4; j < 5; j++) { box(ctx, i * 190 + 6, j * 150, 178, 138, 5, (i + j) % 2 ? '#a3afa8' : '#adb8b1'); box(ctx, i * 190 + 62, j * 150 + 56, 66, 17, 7, '#7c8b86'); }
    const up = ramp(t, 5, 5.3);
    sideways(ctx, { ...LOOKS.old, robe: '#5b3d4d', x: 0, y: -20, s: near(k, 2.65, 2.85), turn: 0.12, tip: lerp(0.7, 0, up), gaze: [lerp(0, 0.5, up), lerp(0.8, -0.1, up)], worry: 0.7, sing: t > 5.35 && t < 6.5 ? Math.abs(Math.sin(t * 7)) * 0.55 : 0, smile: -0.4, lit: 1, t: 2 });
  } }],
  // He answers at the seventh. The seventh ends at 5.54.
  dark: [{ from: 4.3, to: 7.3, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#2a2440'); disc(ctx, v.hw * 0.75, -v.hh * 0.75, 420, '#4b3a48');
    const no = ramp(t, 5.7, 6.4);
    closeup(ctx, { ...LOOKS.old, call: -1, x: 20, y: -20, s: near(k, 2.6, 2.85), turn: 0.08, tip: lerp(-0.2, 0.5, no), tilt: -0.05, gaze: t < 5.02 ? [0.3, 0.2] : t < 5.75 ? [0.5, -0.7] : [0.1, lerp(-0.2, 0.9, no)], shut: t > 5.02 && t < 5.12 ? 1 : 0.4 * no, sing: 0.3 * ramp(t, 5.06, 5.25) * (1 - ramp(t, 5.8, 6.2)), worry: lerp(0.2, 1, no), smile: lerp(0.35, -0.9, no), tone: NIGHT, dim: 0.16, lit: 1, t: 2 });
  } }],
  // Martina lets it ring, as she was taught. The seventh begins at 8.28; the wide picture has her hand go out.
  seven: [{ from: 6.1, to: 8.9, who: '孫', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#e2c897'); box(ctx, -v.hw - MARGIN, 210, (v.hw + MARGIN) * 2, 700, 0, '#a5764a');
    const go = ramp(t, 8.28, 8.45);
    sideways(ctx, { ...LOOKS.martina, x: 0, y: -10, s: near(k, 2.7, 2.95), turn: 0.14, tip: lerp(0.45, 0, go), gaze: [0.55, lerp(0.9, 0.35, go)], shut: (t > 6.9 && t < 7.02) || (t > 7.75 && t < 7.88) ? 1 : 0, worry: 0.75, sing: go * 0.25, smile: lerp(-0.7, -0.2, go), lit: 1, t: 2 });
  } }],
};
