import { ramp, type Close, type View } from './engine';
import { closeup } from './closeup';
import { LOOKS, SNOW, INK } from './edna-props';
import { box, disc, type Ctx } from './kit';
import { EDNA_TWOS } from './edna-twos';

const fill = (ctx: Ctx, v: View, colour: string) => box(ctx, -v.hw - 60, -v.hh - 160, v.hw * 2 + 120, v.hh * 2 + 320, 0, colour);
const near = (k: number, a: number, b: number) => a + (b - a) * k;
/** The faces of Edna's film: her grandmother drinks and shouts, her husband looks away; she is seen when somebody else has said something. */
export const EDNA_FACES: Readonly<Record<string, readonly Close[]>> = {
  // Not a face: the hole she knows, because she made it.
  cloth: [{ from: 3.1, to: 5, draw: (ctx, t, k, v) => { fill(ctx, v, '#7b83a8'); box(ctx, -1400, 150, 2800, 1400, 0, INK); ctx.save(); ctx.translate(60, -10); const s = near(k, 1, 1.08); ctx.scale(s, s); box(ctx, 60, -900, 190, 900, 0, SNOW); for (const q of [-330, -250]) box(ctx, 60, q, 190, 38, 0, '#38457e'); box(ctx, -330, -60, 580, 214, 106, SNOW); disc(ctx, -226, 48, 82, INK); const up = Math.sin(t * 8) * 9; disc(ctx, -240, 50 - up, 66, LOOKS.father.skin); box(ctx, -300, 18 - up, 44, 50, 18, '#fff6e6'); for (const [x, y, q] of [[-150, -28, 0.7], [-138, 30, 0.1], [-150, 96, -0.6]] as const) { ctx.save(); ctx.translate(x, y); ctx.rotate(q); box(ctx, 0, -4, 38, 8, 4, '#38457e'); ctx.restore(); } ctx.restore(); } }],
  wedding: EDNA_TWOS.wedding!,
  weeks: EDNA_TWOS.weeks!,
  rock: EDNA_TWOS.rock!,
  vote: [...EDNA_TWOS.vote!, { from: 5, to: 7.1, who: '祖母', draw: (ctx, t, k, v) => { fill(ctx, v, '#8791b6'); closeup(ctx, { ...LOOKS.nan, x: 0, y: 0, s: near(k, 2.2, 2.4), turn: 0.1, gaze: [t < 6 ? 0 : 0.6, 0], smile: -0.5, worry: -0.6, t }); } }],
  tow: [{ from: 7, to: 9.6, who: '祖母', draw: (ctx, t, k, v) => { fill(ctx, v, SNOW); for (let i = -9; i < 10; i++) box(ctx, i * 130, -900, 12, 1900, 0, INK); box(ctx, -330, -900, 660, 1900, 0, '#929bcb'); closeup(ctx, { ...LOOKS.nan, x: 0, y: 10, s: near(k, 2, 2.15), turn: 0.2, tip: 0.15, gaze: [0.5, 0.5], worry: -0.8, smile: -0.4, sing: t > 7.7 && t < 9 ? 0.25 + 0.5 * Math.abs(Math.sin((t - 7.7) * 6)) : 0, t }); } }],
  stuck: [{ from: 3.2, to: 4.8, who: '孫', draw: (ctx, t, k, v) => { fill(ctx, v, SNOW); box(ctx, -v.hw - 600, -900, v.hw + 430, 1900, 0, INK); box(ctx, 150, -900, 1600, 1900, 0, '#3d3a55'); closeup(ctx, { ...LOOKS.marie5, x: 0, y: 0, s: near(k, 1.72, 1.8), turn: t < 4 ? -0.35 : 0.35, gaze: [t < 4 ? -0.9 : 0.9, 0], worry: 0.9, smile: -0.4, grown: 0.02, t }); } }],
  back: [...EDNA_TWOS.back!, { from: 4, to: 5.7, draw: (ctx, t, k, v) => { fill(ctx, v, '#5a5f88'); closeup(ctx, { ...LOOKS.late, x: 0, y: 0, s: near(k, 2.2, 2.4), turn: 0.15, gaze: [0.3, t < 4.8 ? 0.7 : 0], worry: 0.3, smile: ramp(t, 4.8, 5.3) * 0.7, t }); } }],
  moss: [...EDNA_TWOS.moss!, { from: 6.8, to: 8.4, who: '夫', draw: (ctx, t, k, v) => { fill(ctx, v, '#4a5590'); closeup(ctx, { ...LOOKS.renLate, head: 'grey', look: { ...LOOKS.renLate.look, lines: 1 }, x: 0, y: 0, s: near(k, 2.2, 2.35), turn: -0.45, gaze: [-1, t < 7.7 ? 0 : -0.3], worry: 0.5, smile: -0.4, t }); } }],
  out: [{ from: 4.2, to: 5.9, who: '夫', draw: (ctx, t, k, v) => { fill(ctx, v, '#eeeada'); closeup(ctx, { ...LOOKS.renCoat, x: 0, y: 0, s: near(k, 2.2, 2.4), turn: 0.15, gaze: [0.25, 0], worry: 0.35, smile: ramp(t, 4.9, 5.5) * 0.6, t }); } }],
};
