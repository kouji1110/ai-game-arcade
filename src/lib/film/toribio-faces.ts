import { lerp, ramp, type Close } from './engine';
import { closeup, fill, near, profile } from './closeup';
import { BLUE, DAY, LOOKS, NIGHT, PALE, SNOW, INK, stars } from './toribio-props';
import { box, disc, poly } from './kit';
import { TORIBIO_TWOS } from './toribio-twos';

/** The faces of Toribio's film, most of them from the side: he looks at what he waits for, and we look at him looking. */
export const TORIBIO_FACES: Readonly<Record<string, readonly Close[]>> = {
  market: [{ from: 6.4, to: 8.1, draw: (ctx, t, k, v) => { fill(ctx, v, NIGHT); stars(ctx, v, 200); profile(ctx, { ...LOOKS.child, x: -40, y: 0, s: near(k, 1.9, 2.02), grown: 0.12, smile: 0, t }); } }],
  play: [{ from: 7.7, to: 9.5, draw: (ctx, t, k, v) => { fill(ctx, v, PALE); closeup(ctx, { ...LOOKS.boy, x: 0, y: 20, s: near(k, 1.7, 1.82), hacked: true, gaze: [t < 8.6 ? 0.8 : -0.6, 0.5], worry: 0.5, smile: -0.2, t }); for (let i = -5; i < 6; i++) poly(ctx, [[i * 26 - 16, -170 + Math.abs(i) * 11], [i * 44, -300 + Math.abs(i) * 26 + Math.sin(t * 9 + i) * 3], [i * 26 + 16, -170 + Math.abs(i) * 11]], '#17100f'); } }],
  leave: TORIBIO_TWOS.leave!,
  stairs: TORIBIO_TWOS.stairs!,
  seam: TORIBIO_TWOS.seam!,
  elsa: TORIBIO_TWOS.elsa!,
  again: TORIBIO_TWOS.again!,
  sea: [...TORIBIO_TWOS.sea!, { from: 6.4, to: 8.4, draw: (ctx, t, k, v) => { fill(ctx, v, DAY); box(ctx, -v.hw - 400, 20, v.hw * 2 + 800, 1400, 0, BLUE); for (const q of [0, 0.5]) { const p = (t * 0.3 + q) % 1; box(ctx, -v.hw - 400, 30 + p * p * 330, v.hw * 2 + 800, 6 + p * 26, 8, SNOW); } profile(ctx, { ...LOOKS.man, x: -70, y: 0, s: near(k, 2.1, 2.25), eye: Math.sin(t * 1.9) * 0.6, smile: ramp(t, 7.2, 8) * 0.6, t }); } }],
  // The same nose, one behind the other.
  bench: [{ from: 5.6, to: 8.9, draw: (ctx, t, k, v) => { fill(ctx, v, '#35573a'); const down = ramp(t, 6.8, 7.2); const slim = v.hw < v.hh; profile(ctx, { ...LOOKS.motherLate, x: slim ? -190 : -330, y: slim ? -170 : 0, s: near(k, 1.72, 1.8), smile: -0.1, t }); profile(ctx, { ...LOOKS.man, x: slim ? 120 : 220, y: slim ? 190 : 40, s: near(k, 1.86, 1.96), eye: lerp(0, 0.9, down), aside: down, worry: ramp(t, 7.4, 8.2) * 0.8, tip: down * 0.4, t }); } }],
  corridor: [{ from: 5.2, to: 8.1, draw: (ctx, t, k, v) => { fill(ctx, v, '#3d6645'); box(ctx, Math.min(330, v.hw * 0.52), -1200, 2000, 2600, 0, '#ffedbd'); profile(ctx, { ...LOOKS.man, x: -60, y: 0, s: near(k, 2.1, 2.3), worry: 0.9, smile: -0.7, sing: t > 6.6 && t < 7.2 ? 0.16 : 0, eye: 0.1, t }); } }],
  order: [{ from: 4.4, to: 7, draw: (ctx, t, k, v) => { fill(ctx, v, '#3d6645'); profile(ctx, { ...LOOKS.sergeantOld, x: 60, y: 0, s: near(k, 2.05, 2.2), face: -1, eye: t < 5.5 ? 0.9 : 0, tip: t < 5.5 ? 0.6 : 0, worry: 0.8, sing: t > 5.9 && t < 6.7 ? 0.2 + 0.4 * Math.abs(Math.sin(t * 6)) : 0, t }); } }],
  waves: [{ from: 6.4, to: 8.6, draw: (ctx, t, k, v) => { fill(ctx, v, DAY); const y = 300 + Math.sin(t * 1.9) * 40; const slim = v.hw < v.hh; profile(ctx, { ...LOOKS.old, x: slim ? -210 : -270, y: slim ? -230 : -30, s: near(k, 1.7, 1.78), eye: 0.3 + Math.sin(t * 1.9) * 0.5, tip: 0.2, smile: 0.2, t }); profile(ctx, { ...LOOKS.girlTall, grown: 0.5, x: slim ? 130 : 210, y: 130, s: near(k, 1.45, 1.52), eye: 0.3 + Math.sin(t * 1.9) * 0.5, smile: 0, t }); box(ctx, -v.hw - 400, y + 60, v.hw * 2 + 800, 1200, 0, BLUE); box(ctx, -v.hw - 400, y + 54, v.hw * 2 + 800, 12, 5, SNOW); } }],
  night: [{ from: 2.2, to: 4.2, draw: (ctx, t, k, v) => { fill(ctx, v, '#1a2a20'); disc(ctx, 0, -60, 0, INK); ctx.save(); ctx.translate(0, 60); ctx.rotate(-1.05); poly(ctx, [[-330, 330], [-330, -700], [-120, -700], [-110, 330]], SNOW); profile(ctx, { ...LOOKS.old, x: 0, y: 0, s: near(k, 1.75, 1.85), shut: ramp(t, 3, 3.5), smile: 0.4, t }); ctx.restore(); } }],
};
