import { MARGIN, clamp01, lerp, ramp, type Close } from './engine';
import { closeup, sideways, fill, near } from './closeup';
import { box, disc, poly } from './kit';
import { FLOOR, LOOKS } from './minjun-props';
import { MINJUN_TWOS } from './minjun-twos';

/** The faces of Minjun's film, by the id of the shot; and once, instead of a face, what somebody sees through a welder's glass. */
export const MINJUN_FACES: Readonly<Record<string, readonly Close[]>> = {
  cochin: MINJUN_TWOS.cochin!, pains: MINJUN_TWOS.pains!, same: MINJUN_TWOS.same!,
  // He has washed, and has not said anything yet. Then he looks up at the boy.
  desk: [{ from: 4, to: 7, who: '父', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#27333f'); poly(ctx, [[60, -v.hh - MARGIN], [240, -v.hh - MARGIN], [v.hw + MARGIN, 700], [-60, 700]], '#3d4a52');
    const up = ramp(t, 4.7, 4.9);
    sideways(ctx, { ...LOOKS.father, look: { ...LOOKS.father.look, beard: 'stubble' }, x: 0, y: -10, s: near(k, 2.65, 2.85), turn: 0.14, tip: lerp(0.8, 0.15, up), gaze: [lerp(0.1, 0.45, up), lerp(0.8, 0.12, up)], smile: -0.7, worry: 0.45, sing: t > 5 && t < 6.5 ? Math.abs(Math.sin(t * 7)) * 0.42 : 0, tone: '#16202b', dim: 0.2, lit: 1, t: 2 });
  } }],
  // She watches the fingers go up, and tries it without a sound.
  four: [{ from: 3.1, to: 5, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#7fb59a'); box(ctx, -v.hw - MARGIN, -v.hh - MARGIN, 330, 3000, 0, '#d9566b');
    const n = Math.floor((t - 2.8) / 0.55);
    sideways(ctx, { ...LOOKS.thu4, x: 0, y: 20, s: near(k, 2.85, 3), turn: 0.16, tip: -0.7, gaze: [0.6, lerp(-0.3, -0.9, clamp01(n / 3))], sing: 0.12 + 0.3 * Math.abs(Math.sin((t - 2.8) * (Math.PI / 0.55))), smile: 0.2, lit: 1, t: 2 });
  } }],
  // The question has come all the way. There is an answer to everything else.
  when: [{ from: 5.2, to: 7.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#1a2739'); box(ctx, -v.hw - MARGIN, 150, (v.hw + MARGIN) * 2, 900, 0, '#4a3d34');
    for (const [x, y] of [[-420, -330], [-300, -190], [370, -300], [440, -120], [-460, -40], [610, -260], [-640, -230]] as const) disc(ctx, x, y, 3.4, '#c9d6de');
    const down = ramp(t, 6.1, 6.3);
    closeup(ctx, { ...LOOKS.young, x: 0, y: -10, s: near(k, 2.7, 2.95), turn: 0.1, tip: lerp(0, 0.5, down), gaze: [lerp(0.6, 0.1, down), lerp(-0.1, 0.85, down)], shut: t > 6.95 && t < 7.1 ? 1 : 0, smile: lerp(0.3, -0.6, ramp(t, 5.4, 6)), worry: 0.75, sing: 0.16 * ramp(t, 5.5, 5.7) * (1 - ramp(t, 6, 6.2)), call: 1, tone: '#101b2e', dim: 0.24, lit: -1, t: 2 });
  } }],
  // Through the glass there is nothing in the world but the sun on the sea.
  one: [...MINJUN_TWOS.one!, { from: 4.1, to: 7.4, draw: (ctx, t, _, v) => {
    fill(ctx, v, '#07090b');
    // Inside the mask it is not all black: a sliver of the day comes in past each cheek.
    for (const s of [-1, 1]) {
      const x = s * Math.min(v.hw - 22, 650);
      ctx.fillStyle = '#e6c98f'; ctx.beginPath(); ctx.moveTo(x - s * 96, -330); ctx.quadraticCurveTo(x + s * 56, 10, x - s * 84, 360); ctx.quadraticCurveTo(x + s * 14, 10, x - s * 96, -330); ctx.fill();
    }
    const sway = Math.sin(t * 1.3) * 9; const w = Math.min(v.hw * 1.5, 1040); const h = 440;
    ctx.save(); ctx.translate(sway, -70 + Math.cos(t * 1.1) * 5);
    box(ctx, -w / 2 - 36, -h / 2 - 36, w + 72, h + 72, 30, '#5b7480'); box(ctx, -w / 2 - 22, -h / 2 - 22, w + 44, h + 44, 20, '#15191d'); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10); ctx.clip();
    ctx.fillStyle = '#0a1f16'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#071710'; ctx.fillRect(-w / 2, 40, w, h);
    const on = ramp(t, 4.9, 5.7); ctx.globalAlpha = on;
    const g = ctx.createRadialGradient(60, -36, 6, 60, -36, 250); g.addColorStop(0, 'rgba(150,240,170,0.75)'); g.addColorStop(1, 'rgba(60,160,90,0)'); ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    disc(ctx, 60, -36, 31, '#dcffd9');
    for (let i = 0; i < 11; i++) box(ctx, 60 - (34 - i * 1.6) + Math.sin(t * 3 + i * 1.7) * 9, 50 + i * 16, 68 - i * 3.2, 6, 3, `rgba(176,250,186,${0.72 - i * 0.055})`);
    ctx.restore(); ctx.globalAlpha = 1;
  } }],
  // What was coming nearer was she.
  you: [{ from: 2.5, to: 4.9, who: '娘', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#4d4654'); for (const [x, c] of [[-560, '#8fa9a2'], [-490, '#c9803a'], [-400, '#5c7da0'], [470, '#a84f4f'], [560, '#e2d3ae']] as const) box(ctx, x, -420, 62, 560, 2, c);
    box(ctx, -v.hw - MARGIN, 140, (v.hw + MARGIN) * 2, 24, 0, '#3c261a');
    const sees = ramp(t, 3.1, 3.3);
    closeup(ctx, { ...LOOKS.hayoon13, grown: 0.17, look: { ...LOOKS.hayoon13.look, wide: 0.93, long: 1.1, jaw: 0.1 }, x: 0, y: -10, s: near(k, 2.7, 2.95), turn: lerp(0.05, 0.16, sees), tip: lerp(0.4, -0.2, sees), gaze: t < 3.1 ? [0, 0.8] : t < 4.1 ? [0.65, -0.35] : [0.05, 0.85], shut: t > 3.62 && t < 3.74 ? 1 : 0, smile: lerp(-0.1, 0.85, ramp(t, 4.15, 4.7)), worry: 0.4 * sees * (1 - ramp(t, 4, 4.4)), sing: 0.13 * sees * (1 - ramp(t, 3.9, 4.1)), tone: '#241c2a', dim: 0.06, lit: 1, t: 2 });
  } }],
  // The fourth, in his own language, from behind him.
  nets: [{ from: 5.5, to: 7.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#56666e'); box(ctx, -v.hw - MARGIN, -v.hh - MARGIN, 260, 3000, 0, '#46545b'); poly(ctx, [[330, -900], [470, -900], [490, 60], [400, 330], [320, 60]], '#8f5a24');
    const hear = ramp(t, 5.8, 6);
    closeup(ctx, { ...LOOKS.mid, hair: '#77757a', look: { ...LOOKS.mid.look, eyes: hear > 0.5 ? 'droop' : 'narrow', lines: 0.65 }, x: 0, y: -10, s: near(k, 2.65, 2.85), turn: lerp(-0.12, 0.26, ramp(t, 6, 6.5)), tip: lerp(-0.4, 0, hear), gaze: [lerp(-0.3, 0.75, hear), lerp(-0.6, 0, hear)], smile: lerp(0, 0.5, ramp(t, 6.7, 7.2)), worry: 0.7 * hear, sing: 0.18 * hear * (1 - ramp(t, 6.6, 6.8)), lit: 1, t: 2 });
  } }],
  hundred: [{ from: 5.9, to: 8.2, who: '母', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#c48f69'); box(ctx, 150, -v.hh - MARGIN, 900, v.hh + MARGIN + 60, 0, '#f2a36b'); box(ctx, 132, -v.hh - MARGIN, 26, v.hh + MARGIN + 60, 0, '#7a5a3f'); box(ctx, -v.hw - MARGIN, 210, (v.hw + MARGIN) * 2, 900, 0, FLOOR);
    const wow = ramp(t, 6.4, 6.6);
    sideways(ctx, { ...LOOKS.oldMother, look: { ...LOOKS.oldMother.look, eyes: wow > 0.5 ? 'round' : 'droop' }, x: 0, y: -10, s: near(k, 2.65, 2.85), turn: 0.13, tip: lerp(0.1, -0.35, wow), gaze: t < 6.4 ? [0.6, 0.1] : t < 7.5 ? [0.75, -0.15] : [0.1, -0.4], worry: wow, smile: lerp(0, 0.7, ramp(t, 7.4, 7.8)), sing: t > 6.6 && t < 7.4 ? 0.2 + 0.35 * Math.abs(Math.sin(t * 8)) : 0, tone: '#5b2f2a', dim: 0.06, lit: 1, t: 2 });
  } }],
  // Lying down. It is the quiet that wakes him.
  silence: [{ from: 2.3, to: 4.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#8fa2ad'); poly(ctx, [[-v.hw - MARGIN, 90], [v.hw + MARGIN, 40], [v.hw + MARGIN, 900], [-v.hw - MARGIN, 900]], '#3f5868');
    ctx.save(); ctx.translate(-30, -20); ctx.rotate(-1.32);
    const wake = ramp(t, 3, 3.12);
    closeup(ctx, { ...LOOKS.late, look: { ...LOOKS.late.look, glasses: undefined }, x: 0, y: 0, s: near(k, 2.45, 2.6), turn: 0.1, shut: lerp(1, 0.38, wake), gaze: t < 3.6 ? [0, 0.2] : [0.85, 0.1], worry: 0.7 * ramp(t, 3.5, 3.8), smile: -0.2, tone: '#182638', dim: 0.4, lit: 1, t: 2 });
    ctx.restore();
  } }],
  five: [{ from: 6, to: 7.7, who: '孫', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#edd6ae'); box(ctx, -v.hw - MARGIN, 190, (v.hw + MARGIN) * 2, 900, 0, '#c99a62');
    closeup(ctx, { ...LOOKS.nami, x: 0, y: 20, s: near(k, 2.85, 3.05), turn: 0.14, tip: -0.55, gaze: [0.6, -0.5], sing: t > 6.4 && t < 7 ? 0.75 : 0, smile: lerp(0.1, 1, ramp(t, 6.95, 7.15)), worry: -0.4 * (1 - ramp(t, 6.95, 7.15)), lit: 1, t: 2 });
  } }],
};
