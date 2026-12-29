import { lerp, ramp, type Close } from './engine';
import { closeup, sideways, fill, near } from './closeup';
import { LOOKS } from './wagih-props';
import { WAGIH_TWOS } from './wagih-twos';

/** The faces of Wagih's film. The first is one nobody finds a word of praise for; the photograph does not move, on purpose. */
export const WAGIH_FACES: Readonly<Record<string, readonly Close[]>> = {
  long: WAGIH_TWOS.long!,
  line: WAGIH_TWOS.line!,
  lamp: WAGIH_TWOS.lamp!,
  both: WAGIH_TWOS.both!,
  neighbour: WAGIH_TWOS.neighbour!,
  born: [{ from: 4.1, to: 6.3, draw: (ctx, t, k, v) => { fill(ctx, v, '#c98f5e'); closeup(ctx, { ...LOOKS.baby, x: 0, y: 0, s: near(k, 2.5, 2.7), turn: lerp(-0.25, 0.25, ramp(t, 4.9, 5.3)), gaze: [lerp(-0.7, 0.7, ramp(t, 4.9, 5.3)), -0.2], worry: 0.7, smile: -0.5, t }); } }],
  husband: [{ from: 2.5, to: 4.9, draw: (ctx, _, k, v) => { fill(ctx, v, '#8f8478'); closeup(ctx, { ...LOOKS.photo, x: 0, y: 0, s: near(k, 2.3, 2.75), turn: 0, gaze: [0, 0], worry: -0.1, smile: 0, t: 1 }); } }],
  cutter: [...WAGIH_TWOS.cutter!, { from: 5.1, to: 7.5, who: 'フィルムを切る人', draw: (ctx, t, k, v) => { fill(ctx, v, '#7d9a8c'); sideways(ctx, { ...LOOKS.samiha, x: 0, y: 0, s: near(k, 2.4, 2.6), turn: -0.2, gaze: [-0.6, t < 5.8 ? 0.4 : 0], smile: 0.25, sing: t > 5.7 && t < 7.2 ? 0.1 + 0.25 * Math.abs(Math.sin((t - 5.7) * 7)) : 0, t }); } }],
  baba: [{ from: 4.4, to: 6.7, who: '娘', draw: (ctx, t, k, v) => { fill(ctx, v, '#241e33'); closeup(ctx, { ...LOOKS.najma1, x: 0, y: 0, s: near(k, 2.4, 2.7), turn: 0.15, tip: -0.2, gaze: [0.3, -0.7], worry: 0.2, smile: ramp(t, 5.2, 5.8), sing: t > 5.2 && t < 6.4 ? 0.12 + 0.45 * Math.abs(Math.sin((t - 5.2) * 5.2)) : 0, lit: 1, t }); } }],
  quake: [{ from: 5.4, to: 7.3, who: '娘', draw: (ctx, t, k, v) => { fill(ctx, v, '#b99a78'); sideways(ctx, { ...LOOKS.najma17, x: 0, y: 0, s: near(k, 2.4, 2.75), turn: -0.1, gaze: [-0.3, 0], worry: 1, smile: -0.2, sing: ramp(t, 5.9, 6.1) * (1 - ramp(t, 6.9, 7.2)) * 0.85, t }); } }],
  nine: [{ from: 4.9, to: 7.3, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#1f1d30'); const lit = 0.5 + 0.5 * Math.sin(t * 5); fill(ctx, v, `rgba(120,150,190,${0.1 + lit * 0.06})`);
    closeup(ctx, { ...LOOKS.old, x: 0, y: 0, s: near(k, 2.4, 2.65), turn: -0.12, gaze: [-0.35, 0.05], worry: lerp(0, 0.45, ramp(t, 5.6, 6.2)), smile: ramp(t, 6.4, 7), sing: t > 5.7 && t < 6.3 ? 0.2 : 0, lit: -1, t });
  } }],
};
