import { MARGIN, lerp, ramp, type Close, type Pt, type View } from './engine';
import { closeup, fill, near } from './closeup';
import { blend } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';
import { DREDGER, FLOOR, LOOKS, PAPER, PENCIL, mask } from './minjun-props';

const wide = (v: View) => v.hw + MARGIN;
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const edgeOf = (c: string) => blend(c, '#1a0a10', 0.62);
const strokes = (ctx: Ctx, pts: readonly Pt[], w: number, c: string) => {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [q, x] of [[edgeOf(c), w + 5], [c, w]] as const) { ctx.strokeStyle = q; ctx.lineWidth = x; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); }
  ctx.restore();
};
const shape = (ctx: Ctx, pts: readonly Pt[], c: string, line: string) => { poly(ctx, pts, c); ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.stroke(); };

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const MINJUN_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // His father is off the night shift and goes first to the feet. His mother, higher up, holds her nose.
  // Over his shoulder: the boy holds up his ship, looking for what will be said. Then a thumb comes up.
  cochin: [{ from: 5.3, to: 7.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#f2cf93'); const w = wide(v); box(ctx, -w, 40, w * 2, 1400, 0, '#5c948f');
    for (const [a, b] of [[-520, 84], [-330, 130], [260, 100], [420, 160], [90, 72]] as const) box(ctx, a, b, 90, 7, 3, '#d5ebdf');
    stage(ctx, v, near(k, 1, 1.04), ({ gap, wide: q }) => {
      const up = ramp(t, 6.05, 6.45); const glad = ramp(t, 6.5, 6.9);
      const rx = gap * lerp(0.82, 0.7, q); const px = gap * lerp(0.2, 0.22, q); const py = lerp(196, 176, q);
      closeup(ctx, { ...LOOKS.ravi, x: rx, y: -44, s: 1, turn: lerp(-0.38, -0.3, q), tip: lerp(0.25, -0.1, up), gaze: t < 6.05 ? [-0.2, 0.8] : [-0.9, lerp(0.8, -0.1, up)], worry: lerp(0.7, 0, glad), smile: lerp(-0.1, 1, glad), sing: glad * 0.35, t: 2 });
      box(ctx, rx - 172, 270, 344, 900, 30, LOOKS.ravi.robe);
      // The drawing, the same ship that the line draws.
      ctx.save(); ctx.translate(px, py); ctx.rotate(-0.06); box(ctx, -132, -92, 264, 178, 5, edgeOf('#b9a98a')); box(ctx, -128, -88, 256, 170, 3, '#fffaf0');
      ctx.strokeStyle = PENCIL; ctx.lineWidth = 6 / 0.44; ctx.lineJoin = 'round'; ctx.translate(2, 52); ctx.scale(0.44, 0.44); ctx.beginPath(); DREDGER.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); for (let x = -270; x <= 270; x += 30) ctx.lineTo(x, 40 + (x % 60 ? 14 : 0)); ctx.stroke(); ctx.restore();
      for (const s of [-1, 1] as const) arm(ctx, [rx + s * 140, 300], [rx + s * 190 - 20, 380], [px + s * 122 + 4, py + 40 - s * 8], { ...LOOKS.ravi, pose: 'pinch', turn: s < 0 ? -0.4 : Math.PI + 0.4, thumb: s < 0 ? 1 : -1, s: 0.66 });
      // Him, from behind, with the arm of his glasses past the ear.
      const nx = -gap * lerp(1.02, 1.1, q); const ny = lerp(30, 20, q);
      nape(ctx, { ...LOOKS.young, x: nx, y: ny, s: 1.32, face: 1 });
      strokes(ctx, [[nx + 100, ny + 6], [nx + 128, ny - 2], [nx + 130, ny + 22]], 4, LOOKS.young.look.glasses);
      const fist = to([nx + 240, 780], [-gap * 0.4, lerp(200, 190, q)], ramp(t, 5.6, 6.15));
      arm(ctx, [nx + 180, 290], [nx + 250, 430], fist, { ...LOOKS.young, pose: 'fist', turn: -0.7, thumb: -1, s: 0.92 });
      if (up > 0) strokes(ctx, [[fist[0] - 44, fist[1] - 8], [fist[0] - 45 + up * 6, fist[1] - 22 - up * 44]], 35, LOOKS.young.skin);
    });
  } }],
  // Her mother takes the notebook: it goes up out of his fingers, and the pencil stays where the page was.
  pains: [{ from: 6.75, to: 8.6999, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#56757a'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap, wide: q }) => {
      const take = ramp(t, 6.95, 7.3); const born = ramp(t, 7.5, 7.9);
      // The door she has come from: the red lamp goes out and light comes through.
      box(ctx, -88, -900, 176, 900 + lerp(10, 0, q), 4, '#23383f'); box(ctx, -74, -900, 148, 890, 2, '#7fa19c');
      if (born) { ctx.save(); ctx.globalAlpha *= born; box(ctx, -74, -900, 148, 890, 2, '#fff4d0'); ctx.restore(); }
      disc(ctx, 120, -150, 20, born ? '#3c5960' : '#e05a48');
      const x = -gap * 1.02; const hx = gap * 1.04;
      bust(ctx, { ...LOOKS.young, x, y: 74, face: 1, tip: lerp(0.55, -0.55, take), eye: lerp(0.7, -0.7, take), worry: lerp(0, 0.9, take), smile: -0.2, sing: take * (1 - born) * 0.45, tone: '#1c343c', dim: 0.04, t: 2 });
      bust(ctx, { ...LOOKS.inlaw, x: hx, y: -92, face: -1, tip: lerp(0.45, 0.6, take), eye: 0.85, worry: -0.9, smile: -0.8, tone: '#1c343c', dim: 0.04, t: 2 });
      // The notebook: the same green covers and paper as in his hand.
      const at = to([x + 150, 222], [hx - 232, -56], take);
      ctx.save(); ctx.translate(...at); ctx.rotate(lerp(-0.2, 0.5, take)); box(ctx, -70, -48, 140, 96, 8, '#2d5a48'); box(ctx, -61, -40, 122, 80, 3, PAPER); box(ctx, -2, -40, 4, 80, 0, '#c4b79c');
      for (let i = 0; i < 4; i++) { box(ctx, -50, -28 + i * 17, 36, 4, 2, PENCIL); box(ctx, 14, -28 + i * 17, 30, 4, 2, PENCIL); } ctx.restore();
      arm(ctx, [hx + 20, 190], [hx - 40, lerp(270, 140, take)], [at[0] + 62, at[1] + 22], { ...LOOKS.inlaw, pose: 'pinch', turn: Math.PI + lerp(0.1, 0.45, take), thumb: -1, s: 0.86, tone: '#1c343c', dim: 0.04 });
      // His other hand under nothing, and the pencil still writing.
      const pen: Pt = [x + 190 + Math.sin(t * 14) * 4 * (1 - take), 206];
      strokes(ctx, [[pen[0] - 20, pen[1] - 52], [pen[0] + 26, pen[1] + 30]], 12, '#23262b'); poly(ctx, [[pen[0] + 21, pen[1] + 32], [pen[0] + 31, pen[1] + 26], [pen[0] + 36, pen[1] + 48]], '#ffcf5a');
      arm(ctx, [x - 10, 340], [x + 60, 390], pen, { ...LOOKS.young, pose: 'pinch', turn: -0.2, thumb: 1, s: 0.86, tone: '#1c343c', dim: 0.04 });
    });
  } }],
  // "One", both of them. Two fingers side by side, and their eyes find each other.
  same: [{ from: 6.6, to: 9.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#8fc0d0'); const w = wide(v);
    box(ctx, -w, 70, w * 2, 1400, 0, '#4f7f95'); box(ctx, -14, -900, 28, 1300, 0, '#7a5a3f'); box(ctx, -w, 70 - 8, w * 2, 8, 0, '#7a5a3f');
    stage(ctx, v, near(k, 1, 1.05), ({ gap, wide: q }) => {
      const look = ramp(t, 7.15, 7.5); const glad = ramp(t, 7.5, 8); const lean = ramp(t, 8.1, 8.7);
      const mx = -gap * lerp(1, 0.86, q) + lean * 16; const hx = gap * lerp(1, 0.86, q) - lean * 16;
      const old = { ...LOOKS.oldMother, x: mx, y: 6, s: 0.94 } as const; const son = { ...LOOKS.late, hair: '#8d8b8e', x: hx, y: -34, s: 0.98 } as const;
      for (const f of [old, son]) {
        closeup(ctx, { ...f, turn: f === old ? lerp(0.05, 0.36, look) : lerp(-0.05, -0.36, look), tip: lerp(-0.45, 0.05, look), tilt: (f === old ? 1 : -1) * lean * 0.1, gaze: f === old ? [lerp(0.2, 0.95, look), lerp(-0.8, -0.1, look)] : [lerp(-0.2, -0.95, look), lerp(-0.8, 0.15, look)], smile: lerp(0.1, 1, glad), worry: 0.2, shut: glad > 0.9 && f === old ? 0.55 : 0, t: 2 });
        box(ctx, f.x - 185 * f.s, f.y + 370 * f.s, 370 * f.s, 900, 20, f.robe);
      }
      const hands: readonly [typeof old | typeof son, number][] = [[old, 1], [son, -1]];
      for (const [f, s] of hands) {
        const knuckle: Pt = [f.x + s * lerp(128, 112, q), 204 + (s < 0 ? -14 : 0)];
        arm(ctx, [f.x + s * 30, 330], [f.x + s * 150, 390], knuckle, { ...f, s: 0.9, pose: 'point', turn: -Math.PI / 2 + s * 0.1, thumb: s as 1 | -1 });
      }
    });
  } }],
  // His grandfather lets the mask down over her, with both hands: the eyes go, and there is only what comes through the glass.
  one: [{ from: 1.9, to: 4.0999, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#f3d7a2'); const w = wide(v); box(ctx, -w, 30, w * 2, 1400, 0, '#a9b7a4'); box(ctx, -w, 260, w * 2, 1200, 0, FLOOR); box(ctx, -w, 250, w * 2, 16, 0, '#7a5a3f');
    stage(ctx, v, near(k, 1, 1.05), ({ gap, wide: q }) => {
      const down = ramp(t, 2.3, 3.25); const x = gap * lerp(0.42, 0.3, q); const s = 0.86; const y = 56;
      const gx = -gap * lerp(1.06, 0.98, q);
      bust(ctx, { ...LOOKS.oldFather, x: gx, y: -64, face: 1, tip: lerp(0.3, 0.6, down), eye: 0.8, smile: lerp(0.3, 0.9, down), t: 2 });
      // The far hand first: it goes behind her head.
      const my = lerp(-124, y + 14, down);
      arm(ctx, [gx - 30, 210], [gx + 190, lerp(20, 130, down)], [x + 86, my - 16], { ...LOOKS.oldFather, pose: 'palm', turn: 0.3, thumb: 1, s: 0.82, dim: 0.14 });
      closeup(ctx, { ...LOOKS.hayoon6, x, y, s, tip: lerp(-0.5, 0, down), gaze: [lerp(-0.5, 0, down), lerp(-0.8, 0, down)], worry: 0.2, smile: 0.3, sing: 0.2 * ramp(t, 2.6, 2.8), t: 2 });
      shape(ctx, [[x - 112, y + 360 * s], [x + 112, y + 360 * s], [x + 126, 1100], [x - 126, 1100]], LOOKS.hayoon6.robe, LOOKS.hayoon6.robe);
      mask(ctx, x, my, 1.7, lerp(-0.1, 0.03, down));
      arm(ctx, [gx + 20, 300], [gx + 120, lerp(150, 300, down)], [x - 80, my + 24], { ...LOOKS.oldFather, pose: 'palm', turn: lerp(-0.1, -0.25, down), thumb: -1, s: 0.86 });
    });
  } }],
};
