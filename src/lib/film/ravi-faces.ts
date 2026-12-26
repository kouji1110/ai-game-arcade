import { MARGIN, ease, lerp, ramp, type Close, type View } from './engine';
import { closeup } from './closeup';
import { box, disc, poly, type Ctx } from './kit';
import { CHALK, LOOKS, ORANGE } from './ravi-props';

/**
 * The faces of Ravi's film, seen close, one for each time the picture comes down to what somebody sees, hears or
 * understands. By the id of the shot. What is behind a face is out of the eye's reach: large plain pieces only.
 */
const fill = (ctx: Ctx, v: View, colour: string) => { ctx.fillStyle = colour; ctx.fillRect(-v.hw - MARGIN, -v.hh - MARGIN, (v.hw + MARGIN) * 2, (v.hh + MARGIN) * 2); };
const near = (k: number, from: number, to: number) => lerp(from, to, ease(k));

/** When the light under the rule goes out (the pluck in the score is at 6.6). */
const OUT = 6.6;

export const RAVI_FACES: Readonly<Record<string, readonly Close[]>> = {
  // The light through the gap lies across his eyes. When the iron is flat it is gone.
  file: [{ from: 5, to: 8, draw: (ctx, t, k, v) => {
    const face = (dim: number) => closeup(ctx, { ...LOOKS.young, x: 0, y: -30, s: near(k, 3, 3.25), turn: 0.05, tip: 0.2, gaze: [0, t < OUT ? 0.15 : lerp(0.15, -0.35, ramp(t, 7, 7.3))], shut: t < OUT ? 0.22 : 0, smile: lerp(-0.2, 1, ramp(t, 7, 7.5)), tone: '#141d20', dim, lit: 1, t: 2 });
    fill(ctx, v, '#192225');
    const day = ramp(t, OUT + 0.15, 7.1);
    box(ctx, 250, -v.hh - MARGIN, 230, (v.hh + MARGIN) * 2, 0, '#2f4144');
    face(lerp(0.74, 0.3, day));
    const half = 52 * (1 - ramp(t, 5.3, OUT)); if (half < 0.4) return;
    ctx.save(); ctx.beginPath(); ctx.moveTo(-v.hw - MARGIN, -34 - half); ctx.lineTo(v.hw + MARGIN, -34 - half * 0.8); ctx.lineTo(v.hw + MARGIN, -34 + half * 0.8); ctx.lineTo(-v.hw - MARGIN, -34 + half); ctx.clip();
    fill(ctx, v, '#5d6c62'); face(0); ctx.restore();
  } }],
  // The second of nineteen. He has seen it in the mirror.
  hair: [{ from: 4.2, to: 6.5, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#9ccbd0'); box(ctx, -v.hw - MARGIN, 96, (v.hw + MARGIN) * 2, 900, 0, '#4f97a3');
    box(ctx, -v.hw - MARGIN, 210, (v.hw + MARGIN) * 2, 26, 0, CHALK);
    closeup(ctx, { skin: '#c98d66', robe: '#e2c23c', trim: CHALK, head: 'short', hair: '#241a18', hacked: true, look: { wide: 1.02, jaw: 0.55, brow: 1.8, eyes: 'droop', nose: 'round' }, x: 0, y: -10, s: near(k, 2.55, 2.75), smile: -1, worry: 0.7, gaze: t < 5.1 ? [0, 0] : t < 5.8 ? [-0.1, -1] : [0, 0], shut: t > 5.85 && t < 6 ? 1 : 0, t });
  } }],
  ears: [
    { from: 2.3, to: 3.8, draw: (ctx, t, k, v) => {
      fill(ctx, v, '#8fbdb4'); box(ctx, -v.hw - MARGIN, 170, (v.hw + MARGIN) * 2, 900, 0, '#f1f3ee');
      const x = Math.sin(t * 40) * 1.4;
      closeup(ctx, { ...LOOKS.mina12, grown: 0.55, x, y: 0, s: near(k, 2.7, 2.95), shut: 1, worry: 1, smile: -1, tip: 0.6, ears: 1, t: 2 });
    } },
    // He listens. There is the water, and nothing else.
    { from: 6.2, to: 8.7, draw: (ctx, t, k, v) => {
      fill(ctx, v, '#a9cdc4'); box(ctx, -v.hw - MARGIN, 190, (v.hw + MARGIN) * 2, 900, 0, '#f1f3ee');
      const side = lerp(0, 0.4, ramp(t, 6.9, 7.6));
      closeup(ctx, { ...LOOKS.late, robe: '#2f8f86', x: 0, y: -20, s: near(k, 2.8, 3), turn: side, tilt: lerp(0, 0.09, ramp(t, 6.9, 7.6)), gaze: t < 6.9 ? [-0.6, 0.1] : t < 7.9 ? [0.7, -0.5] : [0, 0], worry: 0.5 * ramp(t, 7.4, 8), smile: 0, cup: -1, lit: -1, t });
    } },
  ],
  // Her ear on his shirt. The fifth beat is late (HEART in ravi.ts: 4.9, then 6.3).
  heart: [{ from: 4.2, to: 7.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#f0e7d2');
    const beat = (h: number) => Math.max(0, 1 - Math.abs(t - h - 0.08) / 0.16);
    const b = (beat(4.9) + beat(6.3)) * 7;
    // The shirt: the row of buttons, a fold, his collar bone's shadow.
    poly(ctx, [[-190 + b, -900], [-90 + b, -900], [-120 + b, 900], [-240 + b, 900]], '#e2d6bb');
    for (let i = -2; i < 4; i++) { disc(ctx, -168 + b - i * 5, i * 210 + 40, 17, '#c9b893'); disc(ctx, -168 + b - i * 5, i * 210 + 38, 13, '#fbf5e4'); }
    poly(ctx, [[-v.hw - MARGIN, -330], [-330 + b, -200], [-300 + b, 900], [-v.hw - MARGIN, 900]], '#e2d6bb');
    // The shadow she lays on the cloth.
    ctx.fillStyle = '#cdbf9f'; ctx.beginPath(); ctx.ellipse(-10 + b, 70, 270, 330, -0.5, 0, Math.PI * 2); ctx.fill();
    const wake = ramp(t, 5.86, 5.96);
    closeup(ctx, { ...LOOKS.mina19, x: 120 + b, y: 10, s: near(k, 2.7, 2.95), tilt: -0.5, turn: -0.12, shut: 1 - wake * (1 - ramp(t, 6.95, 7.1)), gaze: t < 6.36 ? [0, 0] : [-0.2, 0.5], worry: wake * (1 - ramp(t, 6.4, 6.9)), smile: lerp(0, 0.5, ramp(t, 6.5, 7)), lit: 1, t: 2 });
  } }],
  // The hand has said: put it down, go up. She has understood before she stands.
  fifth: [{ from: 5.2, to: 7, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#26464b');
    poly(ctx, [[120, -v.hh - MARGIN], [v.hw + MARGIN, -v.hh - MARGIN], [v.hw + MARGIN, 60]], '#4d7a78');
    const up = ramp(t, 5.75, 6);
    closeup(ctx, { ...LOOKS.mina19, robe: ORANGE, trim: '#f7d9a6', x: 0, y: -10, s: near(k, 2.75, 3), turn: lerp(0.16, 0.24, up), tip: lerp(0.1, -0.7, up), gaze: [lerp(0.6, 0.55, up), lerp(0.2, -0.95, up)], worry: up, sing: 0.3 * ramp(t, 6.1, 6.5), smile: -0.6, tone: '#1c3a40', dim: 0.16, lit: 1, t: 2 + k });
  } }],
};
