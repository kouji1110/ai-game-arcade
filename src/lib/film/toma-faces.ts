import { MARGIN, clamp01, lerp, ramp, type Close, type View } from './engine';
import { closeup, sideways, fill, near } from './closeup';
import { TOMA_TWOS } from './toma-twos';
import { box, disc, poly, type Ctx } from './kit';
import { DARKSEA, FOAM, LOOKS, NIGHT, PAPER, number, octopus, surface, water } from './toma-props';
import { swell } from './ravi-props';

const side = (v: View) => -v.hw - MARGIN;
/** The post as near as the knife is, with the water at its true height. */
function grain(ctx: Ctx) { box(ctx, -230, -900, 460, 2400, 0, '#8a5f3d'); box(ctx, 90, -900, 140, 2400, 0, 'rgba(40,20,20,0.22)'); for (let i = 0; i < 9; i++) box(ctx, -200 + i * 43, -900 + (i % 4) * 210, 7, 900, 3, 'rgba(40,20,20,0.16)'); }

/** The faces of Toma's film, by the id of the shot; what is seen down the pipe, on the post, on the envelope; and the scenes with two people (toma-twos.ts). */
export const TOMA_FACES: Readonly<Record<string, readonly Close[]>> = {
  born: TOMA_TWOS.born!, hill: TOMA_TWOS.hill!, same: TOMA_TWOS.same!,
  // She listens to what is under the floor.
  flood: [{ from: 4, to: 5.9, who: '母', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#c98f55'); box(ctx, side(v), -v.hh - MARGIN, 4000, v.hh + MARGIN - 300, 0, '#8b5a3d');
    sideways(ctx, { ...LOOKS.mother, x: 0, y: 0, s: near(k, 2.6, 2.8), turn: 0.08, tip: 0.25, gaze: [lerp(0.1, 0.5, ramp(t, 4.6, 4.8)), 0.85], smile: -0.35, worry: 0.7, tone: '#5a3a2a', dim: 0.1, lit: 1, t: 2 });
  } }],
  stars: [...TOMA_TWOS.stars!, { from: 5.6, to: 7.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#1d3a5e'); for (let i = 0; i < 26; i++) disc(ctx, Math.sin(i * 7.3) * 900, Math.cos(i * 4.1) * 420 - 60, 3 + (i % 3), 'rgba(228,240,238,0.5)');
    // Three fingers for three names: his lips go over them again.
    const i = Math.min(2, Math.floor((t - 5.7) / 0.55));
    closeup(ctx, { ...LOOKS.boy, grown: 0.16, x: 0, y: 10, s: near(k, 2.7, 2.85), turn: 0.06, tip: -0.7, gaze: [[-0.7, 0.1, 0.8][Math.max(0, i)]!, -0.75], sing: 0.1 + 0.22 * Math.abs(Math.sin((t - 5.7) * 5.7)), smile: 0.4, worry: 0.15, tone: NIGHT, dim: 0.2, lit: 1, t: 2 });
  } }],
  why: [...TOMA_TWOS.why!, { from: 5.4, to: 7.4, who: '父', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#e2bd8d'); box(ctx, -760, -500, 330, 420, 0, '#f3ead6'); box(ctx, -740, -480, 290, 380, 0, '#8fb3bf'); const got = ramp(t, 6.1, 6.3);
    sideways(ctx, { ...LOOKS.father, robe: '#eef1ec', trim: '#8fb0b6', x: 0, y: -10, s: near(k, 2.55, 2.75), turn: lerp(0.14, 0.02, got), tip: lerp(0, 0.35, got), gaze: [lerp(0.7, -0.5, got), lerp(0, 0.6, got)], smile: lerp(-0.1, 0.9, ramp(t, 6.4, 6.9)), worry: lerp(0.1, 0.4, got), lit: 1, t: 2 });
  } }],
  // Two fingers between the water and the cut.
  lower: [{ from: 5.4, to: 7.8, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#dcbda6'); ctx.save(); const z = near(k, 1, 1.07); ctx.scale(z, z); grain(ctx);
    box(ctx, -232, 98, 464, 20, 3, '#3a221c'); box(ctx, -232, 116, 464, 6, 0, '#d9a878');
    const f = (x: number) => -104 + swell(x, t, 7); water(ctx, v, f, '#4b8f93', 1, 0.5); ctx.strokeStyle = FOAM; ctx.lineWidth = 13; ctx.beginPath(); for (let x = -v.hw - 200; x < v.hw + 200; x += 20) ctx.lineTo(x, f(x)); ctx.stroke();
    const on = ramp(t, 5.7, 6.4); const x = lerp(-900, 0, on); const skin = LOOKS.uncle.skin;
    for (const [i, long] of [[0, 170], [1, 214]] as const) { const y = -88 + i * 92; box(ctx, x - 1300, y, 1300 + long, 86, 42, skin); box(ctx, x - 1300, y + 62, 1290 + long, 22, 12, 'rgba(40,16,12,0.18)'); box(ctx, x + long - 58, y + 14, 46, 44, 18, '#c99a7a'); for (const j of [-70, -190]) box(ctx, x + long + j - 60, y + 16, 5, 50, 2, 'rgba(40,16,12,0.22)'); }
    ctx.restore();
  } }],
  // Down the pipe, by the light of a torch.
  octopus: [{ from: 4.2, to: 6.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#0b1a26'); disc(ctx, 0, 0, 455, '#e9efe8'); disc(ctx, 0, 0, 425, '#7f989c'); disc(ctx, 0, 14, 372, '#2c7486'); disc(ctx, -40, -10, 300, 'rgba(230,240,190,0.2)'); ctx.save(); ctx.beginPath(); ctx.arc(0, 14, 372, 0, 7); ctx.clip(); box(ctx, -96, -300, 192, 150, 40, '#e9713c'); box(ctx, -96, -226, 192, 26, 0, '#f2f4ee');
    octopus(ctx, 0, -20, near(k, 2.5, 2.7), t, t < 5.1 ? -0.9 : 0); ctx.restore();
  } }],
  loud: [{ from: 4.6, to: 6.8, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#31476b'); water(ctx, v, (x) => 60 - Math.abs(Math.sin(x / 210 + t)) ** 1.5 * 150, '#17506a', 1, 1);
    closeup(ctx, { ...LOOKS.young, x: 0, y: -10, s: near(k, 2.55, 2.75), turn: 0.1, tip: 0.05, cup: -1, gaze: [lerp(0.7, 0, ramp(t, 5.7, 5.85)), lerp(0.1, 0, ramp(t, 5.7, 5.85))], worry: lerp(-0.1, 0.7, ramp(t, 5.2, 5.5)), smile: lerp(0, -0.35, ramp(t, 5.2, 5.5)), tone: NIGHT, dim: 0.14, lit: 1, t: 2 });
  } }],
  // The sum on the back of the electricity bill, and then who did it.
  weigh: [{ from: 4.7, to: 6.5, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#a9774f'); ctx.save(); const z = near(k, 1, 1.08); ctx.scale(z, z); ctx.rotate(-0.035); box(ctx, -420, -260, 860, 540, 6, 'rgba(30,14,10,0.25)'); box(ctx, -430, -272, 860, 540, 6, PAPER); poly(ctx, [[-430, -272], [0, -90], [430, -272]], '#e9dcbb');
    for (const [i, [text, s]] of ([['104.3', 0], ['− 36.7', 0], ['67.6', 5.3]] as const).entries()) if (t > s) number(ctx, text, 210, -20 + i * 104 + (i === 2 ? 12 : 0), 92, i === 2 ? '#b8344a' : '#26324a', 0, 'right');
    box(ctx, -110, 106, 340, 6, 1, '#26324a'); ctx.restore();
  } }, { from: 6.5001, to: 8.1, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#c79a76'); const up = ramp(t, 7.1, 7.22);
    sideways(ctx, { ...LOOKS.midMother, x: 0, y: -5, s: near(k, 2.6, 2.75), turn: -0.1, tip: lerp(0.5, 0, up), gaze: [lerp(-0.2, -0.85, up), lerp(0.9, 0, up)], smile: -0.25, worry: lerp(0.15, 0.6, up), lit: 1, t: 2 });
  } }],
  asleep: [{ from: 5.6, to: 8.2, who: '母', draw: (ctx, t, k, v) => {
    fill(ctx, v, '#2a3f58'); box(ctx, side(v), 330, 4000, 900, 0, DARKSEA); ctx.save(); ctx.rotate(-0.12); box(ctx, -560, -260, 1120, 620, 120, '#f1e8d4'); box(ctx, -560, 220, 1120, 140, 90, 'rgba(60,50,70,0.16)'); ctx.restore();
    closeup(ctx, { ...LOOKS.oldMother, x: 0, y: 0, s: near(k, 2.5, 2.7), tilt: -0.3, turn: -0.06, shut: 1, smile: 0.25, worry: -0.1, sing: 0.05 + 0.05 * Math.sin(t * 1.6), tone: NIGHT, dim: 0.12, lit: -1, t: 2 });
  } }],
  praise: [{ from: 6.2, to: 8.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#ecd9b7'); box(ctx, 330, -v.hh - MARGIN, 900, 3000, 0, '#a7d3d6'); const got = ramp(t, 7.1, 7.3);
    closeup(ctx, { ...LOOKS.late, x: 0, y: -10, s: near(k, 2.55, 2.75), turn: -0.1, tip: lerp(0, -0.1, got), gaze: [lerp(-0.7, 0.1, got), lerp(0.1, -0.2, got)], shut: t > 7 && t < 7.13 ? 1 : 0, sing: 0.14 * got, worry: lerp(0.5, 0.2, got), smile: lerp(-0.2, 0.5, ramp(t, 7.6, 8.2)), lit: 1, t: 2 });
  } }],
  envelope: [...TOMA_TWOS.envelope!, { from: 5, to: 7.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#8fd0cb'); const f = surface(150, t, 12); water(ctx, v, f, '#2f9c9a', 1, 1); const got = ramp(t, 5.9, 6.05); const laugh = ramp(t, 6.7, 7.1);
    closeup(ctx, { ...LOOKS.old, x: 0, y: -10, s: near(k, 2.6, 2.8), turn: 0.04, tip: lerp(0.6, 0.1, got), gaze: [lerp(-0.4 + 0.8 * clamp01((t - 5.1) / 0.7), 0.3, got), lerp(0.85, -0.1, got)], sing: 0.14 * got * (1 - laugh), worry: lerp(0.2, 0.75, got), smile: lerp(-0.1, 0.7, laugh), lit: -1, t: 2 });
  } }],
};
