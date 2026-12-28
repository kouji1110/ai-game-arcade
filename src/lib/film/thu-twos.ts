import { MARGIN, lerp, ramp, type Close, type Pt, type View } from './engine';
import { fill, near } from './closeup';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';
import { DAY, DEEP, FERN, INK, LEAF, LOOKS, MOSS, SNOW, awning, dial, extra, hub, key, paper, rod } from './thu-props';

const wide = (v: View) => v.hw + MARGIN;
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** A bank note, flat in the hand. */
function note(ctx: Ctx, x: number, y: number, turn: number, c: string) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); box(ctx, -54, -28, 108, 56, 3, INK); box(ctx, -49, -23, 98, 46, 2, c); disc(ctx, 0, 0, 13, INK); disc(ctx, 0, 0, 8, c); ctx.restore();
}

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const THU_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // The old scale goes into her arms. Her mother's fingers come away last, and the needle shivers.
  scale: [{ from: 2.9, to: 5.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, MOSS); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      awning(ctx, v, -250);
      const give = ramp(t, 3.0, 3.9); const held = ramp(t, 3.9, 4.2); const go = ramp(t, 4.3, 4.8);
      const x = -gap * 1.04; const mx = gap * 1.06;
      bust(ctx, { ...LOOKS.thu, x, y: -34, face: 1, tip: lerp(0.05, 0.36, held), eye: lerp(0.2, 0.8, held), smile: held * 0.5, t: 2 });
      bust(ctx, { ...LOOKS.maMid, x: mx, y: -6, face: -1, tip: lerp(0.3, -0.05, go), eye: lerp(0.75, -0.2, go), worry: 0.4, smile: go * 0.4, t: 3 });
      const at = to([mx - 186, 196], [x + 196, 206], give); const r = 50;
      dial(ctx, at[0], at[1], r);
      const a = Math.sin(t * 17) * 0.55 * Math.exp(-Math.max(0, t - 3.9) * 2.2) * (t > 3 ? 1 : 0);
      rod(ctx, at, [at[0] + Math.sin(a) * 40, at[1] - Math.cos(a) * 40], 7, INK); hub(ctx, at[0], at[1], r);
      arm(ctx, [x + 20, 320], [x + 60, 410], to([x + 90, 700], [at[0] - 50, at[1] + 52], give), { ...LOOKS.thu, pose: 'palm', turn: -0.25, thumb: -1, s: 0.86 });
      const hers = to([at[0] + 56, at[1] + 46], [mx - 56, 330], go);
      arm(ctx, [mx - 20, 320], [mx - 60, 420], hers, { ...LOOKS.maMid, pose: 'palm', turn: Math.PI + 0.25, thumb: 1, s: 0.86 });
      box(ctx, -w, 500, w * 2, 900, 0, DEEP);
    });
  } }],
  // Sold out by seven. Mid-scolding her mother's eye drops to the money, and her hand closes on it.
  stall: [{ from: 6.4, to: 8.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, LEAF); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      awning(ctx, v, -262);
      const out = ramp(t, 6.8, 7.3); const see = ramp(t, 7.3, 7.5); const take = ramp(t, 7.55, 7.9); const off = ramp(t, 7.95, 8.35);
      const x = -gap * 1.02; const mx = gap * 1.02;
      bust(ctx, { ...LOOKS.thu, x, y: -54, face: 1, tip: lerp(0.3, 0.1, take), eye: lerp(0.5, 0.2, take), worry: lerp(0.8, 0.2, off), smile: lerp(-0.2, 0.6, off), t: 2 });
      bust(ctx, { ...LOOKS.maMid, x: mx - 14 * (1 - see), y: 46, face: -1, tip: lerp(-0.3, 0.45, see), eye: lerp(-0.5, 0.85, see), worry: -0.8, smile: -0.8, sing: t < 7.3 ? 0.15 + 0.4 * Math.abs(Math.sin(t * 11)) : 0, t: 3 });
      const money = to(to([x + 120, 300], [-8, 214], out), [mx - 160, 252], off);
      for (const [i, c] of [SNOW, DAY, SNOW].entries()) note(ctx, money[0] + i * 7, money[1] - i * 9, -0.2 + i * 0.12, c);
      arm(ctx, [x + 30, 310], [x + 100, 380], [money[0] - 44 - off * 26, money[1] + 14 + off * 60], { ...LOOKS.thu, pose: 'pinch', turn: -0.2, thumb: -1, s: 0.84 });
      const hers = to([mx - 70, 420], [money[0] + 50, money[1] + 4], take);
      if (t > 7.5) arm(ctx, [mx - 20, 360], [mx - 70, 420], hers, { ...LOOKS.maMid, pose: 'pinch', turn: Math.PI + 0.3, thumb: -1, s: 0.86 });
      box(ctx, -w, 330, w * 2, 1000, 0, MOSS); box(ctx, -w, 322, w * 2, 18, 0, INK); box(ctx, -w, 325, w * 2, 8, 0, SNOW);
    });
  } }],
  // Five keys from the pan of the scale, on Fon's palm. Thu takes one and holds it to her eye.
  keys: [{ from: 3.5, to: 5.7, draw: (ctx, t, k, v) => {
    fill(ctx, v, FERN);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (let i = -5; i < 6; i++) { box(ctx, i * 170 - 6, -600, 12, 1700, 0, LEAF); }
      const pick = ramp(t, 3.7, 4.2); const lift = ramp(t, 4.35, 4.95);
      const fx = -gap * 1.04; const x = gap * 1.04;
      const palm: Pt = [-34, 252];
      const k1 = to([palm[0] + 30, palm[1] - 30], [x - 214, 26], lift);
      bust(ctx, { ...LOOKS.fon, x: fx, y: 38, face: 1, tip: lerp(0.45, -0.2, lift), eye: lerp(0.75, -0.55, lift), smile: 0.2 + lift * 0.4, sing: t > 5 ? 0.3 : 0, t: 2 });
      bust(ctx, { ...LOOKS.mid, x, y: -40, face: -1, tip: lerp(0.45, -0.05, lift), eye: lerp(0.8, 0, lift), worry: 0.3, smile: lift * 0.5, t: 3 });
      arm(ctx, [fx + 30, 340], [fx + 70, 430], [palm[0] - 6, palm[1] + 14], { ...LOOKS.fon, pose: 'palm', turn: -0.12, thumb: -1, s: 0.9 });
      for (let i = 0; i < 4; i++) key(ctx, palm[0] - 40 + i * 20, palm[1] - 22 - (i % 2) * 8, 0.85, -0.5 - i * 0.35, i % 2 ? DAY : SNOW);
      const hand: Pt = to([x - 60, 1100], [k1[0] + 22, k1[1] + lerp(-6, 8, lift)], pick);
      if (t > 4.15) key(ctx, k1[0], k1[1], 1.25, lerp(0.3, Math.PI - 0.15, lift), SNOW); else key(ctx, k1[0], k1[1], 0.85, 0.3, SNOW);
      arm(ctx, [x - 30, 330], [x - lerp(70, 110, lift), lerp(400, 310, lift)], hand, { ...LOOKS.mid, pose: 'pinch', turn: lerp(Math.PI - 0.35, Math.PI * 2 - 2.2, lift), thumb: -1, s: 0.84 });
    });
  } }],
  // Water comes in at the seam. Both bend to it; her finger runs along the weld, and only Fon's eye comes up to her.
  boat: [{ from: 5.4, to: 7.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, DAY); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      // The houses over the river, small and pale.
      for (let i = -6; i < 7; i++) { const h = 50 + ((i * 47 + 500) % 5) * 26; box(ctx, i * 118 - 46, -170 - h, 92, h, 0, i % 2 ? LEAF : FERN); for (let q = 0; q < 2; q++) box(ctx, i * 118 - 28 + q * 36, -154 - h, 18, 20, 0, SNOW); }
      box(ctx, -w, -170, w * 2, 26, 0, MOSS); box(ctx, -w, -144, w * 2, 1200, 0, LEAF);
      const run = ramp(t, 5.6, 6.6); const stop = ramp(t, 6.65, 6.85); const up = ramp(t, 6.9, 7.1);
      const fx = -gap * 1.02; const x = gap * 1.02;
      bust(ctx, { ...LOOKS.fon, x: fx + 16, y: 30, face: 1, tip: lerp(0.5, 0.05, up), eye: lerp(0.8, -0.4, up), worry: lerp(0.5, -0.4, up), smile: up * -0.3, t: 2 });
      bust(ctx, { ...LOOKS.mid, x: x - 16, y: 8, face: -1, tip: 0.5, eye: 0.85, shut: stop * (1 - ramp(t, 7.3, 7.45)), worry: stop, smile: -0.2 - stop * 0.4, t: 3 });
      // The side of the boat in front of them, and the joint she made.
      box(ctx, -w, 250, w * 2, 1000, 0, MOSS); box(ctx, -w, 232, w * 2, 26, 0, INK); box(ctx, -w, 238, w * 2, 10, 0, SNOW); box(ctx, -w, 372, w * 2, 12, 0, INK);
      for (let i = 0; i < 16; i++) disc(ctx, -76 + i * 9, 292 + (i % 2) * 3, 10, SNOW);
      for (let i = 0; i < 3; i++) { const q = (t * 1.3 + i / 3) % 1; disc(ctx, 40 + i * 4, 308 + q * 62, 10 - q * 3, SNOW); }
      const at = to([-62, 280], [44, 284], run);
      arm(ctx, [x - 10, 176], [x - 78, 196], at, { ...LOOKS.mid, pose: 'point', turn: Math.PI - 0.55, thumb: -1, s: 0.8 });
    });
  } }],
  // The two prices lie open on the table. She looks at Fon's, and then her own goes into her fist.
  two: [{ from: 5.3, to: 7.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, MOSS); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      box(ctx, -74, -330, 148, 180, 4, INK); box(ctx, -66, -322, 132, 164, 2, FERN);
      const look = ramp(t, 5.5, 5.75); const crush = ramp(t, 6.4, 6.9); const up = ramp(t, 7.05, 7.25);
      const x = -gap * 1.02; const fx = gap * 1.02;
      bust(ctx, { ...LOOKS.late, x, y: -30, face: 1, tip: lerp(lerp(0.3, 0.45, look), -0.02, up), eye: lerp(lerp(0.3, 0.7, look), 0, up), smile: up * 0.7, t: 2 });
      bust(ctx, { ...LOOKS.fonOld, x: fx, y: -8, face: -1, tip: lerp(0.3, 0, up), eye: lerp(0.7, 0, up), worry: up * 0.7, sing: t > 7.2 ? 0.3 : 0, t: 3 });
      const desk = 236;
      box(ctx, -w, desk, w * 2, 1000, 0, DEEP); box(ctx, -w, desk - 6, w * 2, 16, 0, INK); box(ctx, -w, desk - 3, w * 2, 8, 0, SNOW);
      // Seen from the side the sheets lie nearly flat: no figure is to be read.
      const sheet = (cx: number) => { poly(ctx, [[cx - 58, desk + 16], [cx + 46, desk + 16], [cx + 60, desk + 58], [cx - 44, desk + 58]], INK); poly(ctx, [[cx - 52, desk + 21], [cx + 42, desk + 21], [cx + 52, desk + 53], [cx - 40, desk + 53]], SNOW); };
      sheet(gap * 0.3);
      const mine = -gap * 0.3;
      if (crush < 0.4) sheet(mine);
      const hand = to(to([x + 110, 330], [mine - 44, desk + 16], ramp(t, 5.9, 6.4)), [mine - 30, desk], crush);
      arm(ctx, [x + 14, 160], [x + 74, 192], hand, { ...LOOKS.late, pose: crush > 0.4 ? 'fist' : 'open', turn: -0.05, thumb: -1, s: 0.86 });
      if (crush >= 0.4) { const r = lerp(56, 40, crush); const cx = mine + 16; const cy = desk - 14; poly(ctx, [[cx - r, cy + 12], [cx - r * 0.7, cy - r * 0.7], [cx - 4, cy - r * 0.95], [cx + r * 0.8, cy - r * 0.55], [cx + r, cy + 14], [cx + r * 0.3, cy + 28], [cx - r * 0.5, cy + 26]], INK); poly(ctx, [[cx - r * 0.78, cy + 10], [cx - r * 0.54, cy - r * 0.52], [cx - 2, cy - r * 0.74], [cx + r * 0.64, cy - r * 0.4], [cx + r * 0.76, cy + 10], [cx + r * 0.2, cy + 20], [cx - r * 0.36, cy + 19]], SNOW); rod(ctx, [cx - 16, cy - 14], [cx + 6, cy + 6], 4, INK); rod(ctx, [cx + 6, cy + 6], [cx + 20, cy - 8], 4, INK); }
      arm(ctx, [fx - 14, 172], [fx - 74, 198], [gap * 0.3 + 62, desk + 26], { ...LOOKS.fonOld, pose: 'palm', turn: Math.PI - 0.05, thumb: 1, s: 0.8 });
    });
  } }],
  // Over the shoulder of the one who rented the half: the brother holds her deposit out, and her hand sends it back.
  half: [{ from: 3.7, to: 5.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, FERN); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap, wide: wd }) => {
      box(ctx, -w, 70, w * 2, 22, 0, INK); box(ctx, -w, 92, w * 2, 1000, 0, MOSS); awning(ctx, v, -262);
      const offer = ramp(t, 3.75, 4.3); const push = ramp(t, 4.5, 5.0); const droop = ramp(t, 5.2, 5.6);
      const qx = -gap * 0.76; const wx = lerp(gap * 1.1, gap * 0.86, wd);
      bust(ctx, { ...LOOKS.quanOld, x: qx - push * 16, y: -36, face: 1, tip: lerp(0.05, 0.4, droop), eye: lerp(0.1, 0.8, droop), worry: lerp(0.3, 0.9, push), smile: -0.4, t: 2 });
      const money = to(to([qx + 110, 320], [wx - 190, 170], offer), [qx + 196, 222], push);
      paper(ctx, money[0], money[1], 112, 62); rod(ctx, [money[0] - 54, money[1] - 29], [money[0], money[1] + 4], 4, INK); rod(ctx, [money[0] + 54, money[1] - 29], [money[0], money[1] + 4], 4, INK);
      arm(ctx, [qx + 30, 330], [qx + 70, 400], [money[0] - 40, money[1] + 24], { ...LOOKS.quanOld, pose: 'pinch', turn: -0.3, thumb: -1, s: 0.84 });
      const her = extra(1);
      arm(ctx, [wx - 60, 340], [wx - 150, 380], to([wx - 130, 420], [money[0] + 70, money[1] + 8], ramp(t, 4.2, 4.55)), { skin: her.skin!, robe: SNOW, trim: INK, pose: 'open', turn: Math.PI + 0.6, thumb: -1, s: 0.84 });
      const x = wx + 40; const y = 70; const s = 1.24;
      nape(ctx, { ...her, robe: SNOW, trim: INK, x, y, s, face: -1, tilt: Math.sin(t * 9) * 0.06 * push });
      ctx.save(); ctx.translate(x, y); ctx.scale(-s, s); ctx.fillStyle = '#1d1211'; ctx.beginPath(); ctx.ellipse(-6, -100, 44, 34, 0, 0, 7); ctx.fill(); ctx.strokeStyle = LEAF; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(-6, -100, 24, 17, 0.3, 0, 5); ctx.stroke(); ctx.restore();
    });
  } }],
};
