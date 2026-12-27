import { MARGIN, clamp01, lerp, ramp, rand } from './engine';
import { closeup, sideways, fill, near, type Faces } from './closeup';
import type { Face } from './figures';
import { box, disc, poly } from './kit';

/** One face each, small and large, so that people are known again. */
export const AMI_CHILD: Face = { wide: 1.03, jaw: 0.3, eyes: 'round', nose: 'round' };
export const AMI: Face = { wide: 0.98, long: 1.03, jaw: 0.25, eyes: 'round', brow: 1.2, nose: 'round', stout: 0.96 };
export const FATHER: Face = { wide: 0.92, long: 1.1, jaw: 0.75, eyes: 'droop', brow: 1.7, nose: 'long', beard: 'full', lines: 0.7 };
export const FATOU: Face = { wide: 1.08, long: 0.96, jaw: 0.45, eyes: 'dot', brow: 1.5, nose: 'small' };

/** The voice in the score of `hum` begins here (HUM_AT in aminata.ts is 2.4). */
const NOTE = 0.54;

/** The faces of Aminata's film seen close: somebody hears something, five times. By the id of the shot. */
export const AMINATA_FACES: Faces = {
  // The moon is on her face, and she is waiting for it to say something.
  moon: [{ from: 3.3, to: 5.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#0d1436');
    for (let i = 0; i < 46; i++) disc(ctx, lerp(-1, 1, rand(i)) * (v.hw + 40), lerp(-1, 1, rand(i + 200)) * v.hh, 2 + rand(i + 400) * 3.5, '#8f9ddb');
    disc(ctx, v.hw * 0.86, -v.hh * 1.02, 230, '#f4e3b8');
    closeup(ctx, { look: AMI_CHILD, grown: 0.12, robe: '#ffb52e', trim: '#b9532f', head: 'puffs', x: 0, y: 10, s: near(k, 3, 3.2), turn: 0.22, tip: -0.9, tilt: 0.05, gaze: [0.55, -0.95], worry: 0.35, sing: 0.45 * ramp(t, 4.2, 4.7), smile: 0.3, shut: t > 3.95 && t < 4.08 ? 1 : 0, tone: '#3d4f9a', dim: 0.1, lit: 1, t: 2 });
  } }],
  // Twelve seconds of her humming, on the air. She does not know. The red lamp is behind her.
  hum: [{ from: 3.3, to: 5.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#1b2350');
    const on = 0.75 + 0.25 * Math.sin(t * 3);
    disc(ctx, -330, -250, 330, `rgba(226,57,31,${0.16 * on})`); disc(ctx, -330, -250, 210, `rgba(226,57,31,${0.24 * on})`);
    const sway = Math.sin(((t - 2.4) / NOTE) * Math.PI * 0.5);
    closeup(ctx, { look: AMI, robe: '#b9532f', trim: '#ffb52e', head: 'wrap', cloth: '#ffb52e', headphones: true, x: 40 + sway * 10, y: 20, s: near(k, 2.6, 2.8), tilt: sway * 0.07, turn: 0.08 + sway * 0.05, shut: 1, smile: 0.75, tone: '#16225a', dim: 0.1, lit: -1, t: 2 });
    // The microphone nobody has switched off.
    ctx.save(); ctx.translate(v.hw * 0.5 + 60, 330); ctx.rotate(-0.5); box(ctx, -80, -150, 160, 300, 80, '#8d99a3'); box(ctx, -80, 20, 160, 28, 0, '#ffb52e');
    for (let i = 0; i < 4; i++) box(ctx, -60, -110 + i * 30, 120, 9, 4, '#5f6b76');
    ctx.restore();
  } }],
  // He knows the song, then who has chosen it, then that she has read all seven letters.
  reply: [{ from: 4.2, to: 7, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#1d2a4a');
    disc(ctx, -v.hw * 0.7, 210, 420, '#33375a'); disc(ctx, -v.hw * 0.7, 210, 250, '#5a4a55');
    const knows = ramp(t, 5.3, 5.8);
    closeup(ctx, { look: FATHER, skin: '#5a3223', robe: '#8fa6d8', trim: '#fbf1dc', head: 'grey', hair: '#b9b2a8', x: 20, y: -30, s: near(k, 2.6, 2.8), turn: lerp(-0.26, -0.08, knows), tip: lerp(0, 0.75, knows), gaze: [t < 4.9 ? -0.9 : -0.2, t < 4.9 ? 0.3 : lerp(-0.3, 0.6, knows)], shut: ramp(t, 5.7, 5.95), worry: lerp(0.2, 0.9, ramp(t, 4.9, 5.5)), smile: lerp(-0.4, 0.9, ramp(t, 6, 6.7)), tone: '#141c33', dim: 0.14, lit: -1, t: 2 });
  } }],
  // "It sounds as if somebody had gone." The girl looks at her mother, and then does not.
  breath: [{ from: 6.2, to: 8.3, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#4a2a4c'); poly(ctx, [[60, -v.hh - MARGIN], [v.hw + MARGIN, -v.hh - MARGIN], [v.hw + MARGIN, 330]], '#7d4a55');
    const away = ramp(t, 7.25, 7.6);
    sideways(ctx, { look: FATOU, grown: 0.5, robe: '#ffb52e', trim: '#b9532f', head: 'braids', x: -20, y: 0, s: near(k, 2.75, 3), turn: lerp(0.2, 0.05, away), tip: lerp(-0.35, 0.45, away), gaze: [lerp(0.9, 0.1, away), lerp(-0.6, 0.8, away)], shut: t > 7.2 && t < 7.36 ? 1 : 0, worry: lerp(0.25, 0.8, away), smile: -0.5, tone: '#22132c', dim: 0.06, lit: 1, t: 2 });
  } }],
  // The set lights her from below. She hears where the breath is, and the cut after it.
  night: [{ from: 6.6, to: 9.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#10183e');
    for (let i = 0; i < 9; i++) { const x = (i - 4) * v.hw * 0.29; box(ctx, x - 70, 60 + ((i * 53) % 90), 150, 900, 0, '#1b2759'); if (i % 2) box(ctx, x - 20, 130 + ((i * 53) % 90), 40, 52, 3, '#ffb52e'); }
    const glow = 0.8 + Math.sin(t * 2) * 0.1;
    disc(ctx, v.hw * 0.4, 560, 520, `rgba(255,181,46,${0.14 * glow})`);
    closeup(ctx, { look: FATOU, grown: 0.65, robe: '#ffb52e', trim: '#b9532f', head: 'braids', x: -10, y: -10, s: near(k, 2.7, 3), turn: 0.16, tip: lerp(0.25, 0.5, ramp(t, 7.6, 8.2)), tilt: 0.05 + 0.05 * ramp(t, 7.6, 8.4), gaze: [0.6, 0.75], shut: clamp01(ramp(t, 7.7, 7.95)), worry: 0.5 * (1 - ramp(t, 8.3, 9)), smile: lerp(-0.4, 0.45, ramp(t, 8.3, 9)), tone: '#0d1436', dim: 0.22, lit: 1, t: 2 });
  } }],
};
