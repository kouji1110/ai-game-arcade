import { MARGIN, clamp01, lerp, ramp, type Close } from './engine';
import { closeup, sideways, fill, near } from './closeup';
import { box, disc, poly } from './kit';
import { HALL, LOOKS, NIGHT, SAND, SEA, TEAL, fridge } from './gilson-props';
import { GILSON_TWOS } from './gilson-twos';

/** The faces of Gilson's film, by the id of the shot; and once, instead of a face, the door of a refrigerator. Two people in one picture are in gilson-twos.ts. */
export const GILSON_FACES: Readonly<Record<string, readonly Close[]>> = {
  ...GILSON_TWOS,
  // In the dark under the board, only his eyes go with the shoes.
  shoes: [{ from: 3.5, to: 5.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#3a1f26'); box(ctx, 330, -v.hh - MARGIN, 900, 3000, 0, '#f3c57c'); box(ctx, -v.hw - MARGIN, -v.hh - MARGIN, 3000, v.hh + MARGIN - 330, 0, '#5a3527');
    closeup(ctx, { ...LOOKS.tiny, grown: 0, look: { ...LOOKS.tiny.look, brow: 0.9 }, x: 0, y: 20, s: near(k, 2.85, 3), turn: 0.12, tip: 0.3, gaze: [lerp(0.95, -0.95, clamp01((t - 3.7) / 1.5)), 0.55], smile: lerp(0, -0.5, ramp(t, 4.6, 5.1)), worry: -0.15, tone: '#2a1326', dim: 0.16, lit: 1, t: 2 });
  } }],
  // She has been told what to say, and is not going to say it.
  grandmother: [{ from: 6, to: 7.9, who: '祖母', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#6f8296'); for (let i = 0; i < 9; i++) box(ctx, -900 + i * 210, -v.hh - MARGIN, 6, 3000, 0, '#5f7387');
    closeup(ctx, { ...LOOKS.grandmother, x: 0, y: 40, s: near(k, 2.45, 2.65), turn: -0.14, gaze: t < 6.7 ? [0.7, 0.1] : [-0.6, 0.1], shut: t > 6.62 && t < 6.74 ? 1 : 0, smile: lerp(-0.4, 0.35, ramp(t, 7.1, 7.5)), worry: -0.3, lit: -1, t: 2 });
  } }],
  // First the voice, then the eyes.
  point: [{ from: 4.3, to: 6.3, draw: (ctx, t, k, v) => {
    fill(ctx, v, HALL); for (const [x, y] of [[-520, -330], [-240, -350], [420, -320], [660, -350]] as const) disc(ctx, x, y, 26, '#fff2c8');
    const sees = ramp(t, 5, 5.12);
    sideways(ctx, { ...LOOKS.young, x: -30, y: -10, s: near(k, 2.6, 2.8), turn: 0.14, gaze: [0.5, lerp(0, 0.1, sees)], sing: t < 5 ? 0.35 + 0.45 * Math.abs(Math.sin(t * 9)) : 0.12, smile: lerp(0.6, -0.7, sees), worry: sees, lit: 1, t: 2 });
  } }],
  // He saw the hand. He is looking at a lamp.
  claudia: [{ from: 3.7, to: 5.5, draw: (ctx, t, k, v) => {
    fill(ctx, v, HALL); for (const [x, y] of [[-560, -300], [300, -340], [560, -300]] as const) disc(ctx, x, y, 30, '#fff2c8');
    const off = ramp(t, 4.4, 4.52);
    closeup(ctx, { ...LOOKS.young, x: 0, y: 0, s: near(k, 2.6, 2.8), turn: lerp(0.16, 0.04, off), tip: lerp(0, -0.8, off), gaze: [lerp(0.95, -0.35, off), lerp(-0.1, -1, off)], smile: lerp(0, 0.45, ramp(t, 4.6, 5)), worry: 0.3 * off, sing: t > 4.85 && t < 5.3 ? 0.16 : 0, lit: 1, t: 2 });
  } }],
  three: [{ from: 5.4, to: 7.8, who: '母', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#e9b48a'); for (let i = 0; i < 9; i++) box(ctx, -930 + i * 220, -v.hh - MARGIN, 60, 3000, 0, 'rgba(255,240,215,0.18)');
    const says = ramp(t, 6.2, 6.3);
    closeup(ctx, { ...LOOKS.mother, hair: '#5d5250', x: 0, y: -10, s: near(k, 2.65, 2.85), turn: 0.1, gaze: t < 6.1 ? [0.4, -0.7] : [0.7, 0.15], call: -1, sing: t > 6.3 && t < 7.1 ? 0.2 + 0.4 * Math.abs(Math.sin(t * 7)) : 0, smile: lerp(-0.2, 0.8, ramp(t, 7.1, 7.5)), worry: lerp(0.4, -0.3, says), lit: 1, t: 2 });
  } }],
  // Nothing on it any more to pay.
  sold: [{ from: 5.9, to: 7.6, draw: (ctx, _, k, v) => {
    fill(ctx, v, '#4b5f78'); box(ctx, -v.hw - MARGIN, 330, 4000, 900, 0, '#3a3a52');
    ctx.save(); const z = near(k, 1, 1.09); ctx.scale(z, z); fridge(ctx, 0, -20, 470, 800, 0); ctx.restore();
    poly(ctx, [[-v.hw - MARGIN, -900], [-60, -900], [-420, 1200], [-v.hw - MARGIN, 1200]], 'rgba(18,14,40,0.32)');
  } }],
  // She cannot read yet, and reads for a long time.
  kept: [{ from: 3.8, to: 5.8, who: '娘', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#f4c98f'); box(ctx, -v.hw - MARGIN, 0, 4000, 180, 0, SEA); box(ctx, -v.hw - MARGIN, 180, 4000, 1200, 0, SAND);
    const line = ((t - 3.8) / 0.62) % 1;
    closeup(ctx, { ...LOOKS.bia5, grown: 0.04, look: { ...LOOKS.bia5.look, brow: 1 }, x: 0, y: 0, s: near(k, 2.8, 2.95), turn: -0.05, tip: 0.5, gaze: [lerp(-0.7, 0.7, line), 0.55 + Math.floor((t - 3.8) / 0.62) * 0.12], smile: 0, worry: 0.1, lit: -1, t: 2 });
    ctx.save(); ctx.translate(0, 395); ctx.rotate(0.02); box(ctx, -270, 0, 540, 700, 3, '#fffaf0'); for (let i = 0; i < 3; i++) box(ctx, -220, 40 + i * 44, 420 - i * 60, 8, 0, '#8d86a8'); ctx.restore();
  } }],
  machine: [{ from: 4.4, to: 6.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#3a3059'); box(ctx, 300, -v.hh - MARGIN, 900, 3000, 0, '#2b2346');
    const hears = ramp(t, 5.1, 5.25);
    sideways(ctx, { ...LOOKS.late, hair: '#6b5f5c', look: { ...LOOKS.late.look, lines: 0.55 }, x: 0, y: -10, s: near(k, 2.6, 2.8), turn: 0.12, tip: lerp(0.3, 0.7, hears), gaze: [lerp(0.6, 0.35, hears), 0.8], shut: t > 5.7 && t < 5.84 ? 1 : 0, smile: lerp(0.5, -0.35, ramp(t, 5.2, 5.9)), worry: lerp(0, 0.75, hears), tone: NIGHT, dim: 0.16, lit: 1, t: 2 });
  } }],
  // No number, no voice, no machine: she knows who it is.
  breath: [{ from: 5.4, to: 8.4, who: '母', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#c98f74'); for (let i = 0; i < 9; i++) box(ctx, -930 + i * 220, -v.hh - MARGIN, 60, 3000, 0, 'rgba(255,240,215,0.12)'); box(ctx, -v.hw - MARGIN, 240, 4000, 900, 0, TEAL);
    closeup(ctx, { ...LOOKS.oldMother, x: 0, y: -10, s: near(k, 2.6, 2.85), turn: -0.08, tip: lerp(0, 0.4, ramp(t, 6.2, 6.8)), gaze: [-0.4, 0.2], call: 1, shut: ramp(t, 6.3, 6.6), smile: lerp(-0.1, 0.65, ramp(t, 6.7, 7.6)), worry: lerp(0.5, 0.1, ramp(t, 6.6, 7.4)), tone: '#5a2f3a', dim: 0.1, lit: -1, t: 2 });
  } }],
  // The finger again, and nobody in the room can keep his hand down.
  ward: [{ from: 4, to: 5.8, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#b4cbd0'); box(ctx, -v.hw - MARGIN, 200, 4000, 900, 0, '#8fb0b6'); const go = ramp(t, 4.35, 4.55);
    closeup(ctx, { ...LOOKS.old, robe: '#dcebe6', trim: '#ffffff', x: -40, y: -20, s: near(k, 2.55, 2.75), turn: 0.06, tip: -0.2, gaze: [lerp(-0.6, 0.05, go), lerp(0.1, 0, go)], smile: lerp(0.2, 1, go), worry: -0.5, sing: 0.05, lit: 1, t: 2 });
    box(ctx, -190, 345, 300, 70, 30, '#ffffff');
    // Straight at us, a little foreshortened.
const [hx, hy, z] = [lerp(520, 312, go), lerp(640, 196, go), lerp(0.7, 1.3, go)]; const skin = LOOKS.old.skin;
    ctx.save(); ctx.translate(hx, hy); ctx.scale(z, z); ctx.rotate(-0.12); poly(ctx, [[-10, 70], [118, 40], [330, 520], [60, 560]], '#c4d6d0'); box(ctx, -72, -62, 176, 158, 58, '#7d5136'); box(ctx, -66, -66, 166, 150, 56, '#94613f');
    for (let i = 0; i < 3; i++) box(ctx, 8 + i * 8, -36 + i * 40, 84 - i * 8, 34, 17, '#8a5838');
    ctx.save(); ctx.translate(-40, 66); ctx.rotate(-0.5); box(ctx, -20, -19, 118, 38, 19, skin); ctx.restore();
    disc(ctx, -16, -18, 56, '#7d5136'); disc(ctx, -22, -22, 53, skin); ctx.fillStyle = 'rgba(255,226,196,0.28)'; ctx.beginPath(); ctx.ellipse(-30, -34, 27, 22, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  } }],
};
