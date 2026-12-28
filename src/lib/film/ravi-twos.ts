import { MARGIN, lerp, rand, ramp, type Close, type Pt, type View } from './engine';
import { fill, near } from './closeup';
import { blend } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, stage } from './two';
import { LOOKS as LUCIAS } from './lucia-props';
import { BRASS, CHALK, DARKTEAK, IRON, LOOKS, PENCIL, TEAK, palm } from './ravi-props';

const top = (v: View) => -v.hh - MARGIN;
const wide = (v: View) => v.hw + MARGIN;
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const says = (t: number, a: number, b: number) => (t > a && t < b ? 0.12 + 0.42 * Math.abs(Math.sin((t - a) * 8)) : 0);
const edgeOf = (c: string) => blend(c, '#1a0a10', 0.62);
const line = (ctx: Ctx, pts: readonly Pt[], w: number, c: string) => {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); ctx.restore();
};
/** A sheet of paper held up to be seen, its middle at (x, y). */
function paper(ctx: Ctx, x: number, y: number, w: number, h: number, tilt: number, draw: () => void) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  box(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 4, edgeOf('#c8b896')); box(ctx, -w / 2, -h / 2, w, h, 3, '#fffaf0');
  draw(); ctx.restore();
}

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const RAVI_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // The chief's finger goes down the page, one line, two, and stays on the third. Ravi looks from him to it.
  third: [{ from: 6.9, to: 8.65, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#3d6472'); const w = wide(v); for (let x = -w; x < w; x += 150) box(ctx, x, top(v), 11, 2000, 0, 'rgba(0,0,0,0.2)');
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      disc(ctx, 0, -150, 66, BRASS); disc(ctx, 0, -150, 53, '#f3c884'); box(ctx, -53, -136, 106, 3, 0, '#5f8d8b');
      const down = ramp(t, 7, 7.55); const look = ramp(t, 7.25, 7.5);
      bust(ctx, { ...LOOKS.work, x: -gap * 1.02, y: -4, face: 1, tip: lerp(0, 0.45, look), eye: lerp(-0.2, 0.9, look), worry: lerp(0.1, 0.6, look), smile: 0, t: 2 });
      bust(ctx, { ...LOOKS.chief, x: gap * 1.04, y: -30, face: -1, tip: 0.4, eye: t > 8.05 ? -0.2 : 0.8, worry: -0.5, smile: -0.4, sing: says(t, 7.75, 8.6), t: 2 });
      const cy = 204;
      paper(ctx, -12, cy, 226, 150, -0.03, () => {
        box(ctx, -102, 26, 204, 36, 6, t > 7.55 ? '#ffdc6a' : '#fffaf0');
        for (const [row, f] of [[-44, 24], [0, 11], [44, 6]] as const) line(ctx, Array.from({ length: 81 }, (_, i): Pt => { const x = -92 + i * 2.3; return [x, row + Math.sin(x / f) * (row > 0 ? 14 * rand(Math.floor(x / 22) + 60) : 9) + (row > 0 ? (rand(i + 7) - 0.5) * 11 : 0)]; }), 4, PENCIL);
      });
      arm(ctx, [-gap * 1.02 - 10, 280], [-gap * 0.9, 390], [-112, cy + 40], { ...LOOKS.work, pose: 'pinch', turn: -0.25, thumb: -1, s: 0.86 });
      const tip: Pt = [lerp(72, 82, down), cy + lerp(-50, 38, down)];
      arm(ctx, [gap * 1.04 + 16, 262], [gap * 0.98, 340], [tip[0] + 66, tip[1] + 18], { ...LOOKS.chief, pose: 'point', turn: Math.PI + 0.27, thumb: -1, s: 0.8 });
    });
  } }],
  // She asks with her empty hand. He has no town to tell her: he looks one way, and turns the page to her.
  lost: [{ from: 5.8, to: 7.45, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#d9c6a4'); const w = wide(v); box(ctx, -w, 150, w * 2, 1200, 0, '#5b7f86');
    stage(ctx, v, near(k, 1, 1.04), ({ gap }) => {
      box(ctx, -w, -196, w * 2, 12, 0, '#54636a'); box(ctx, -w, -150, w * 2, 8, 0, '#54636a'); for (let x = -w; x < w; x += 92) { line(ctx, [[x, -190], [x + 46, -146], [x + 92, -190]], 6, '#54636a'); }
      const away = ramp(t, 5.95, 6.15) * (1 - ramp(t, 6.45, 6.65)); const show = ramp(t, 6.5, 6.95);
      bust(ctx, { ...LOOKS.young, x: -gap, y: 34, face: 1, tip: lerp(-0.1, 0.1, show), eye: lerp(-0.25, 0.3, show) - away * 0.5, aside: away, worry: lerp(0.8, 0.1, show), smile: lerp(-0.2, 0.7, ramp(t, 6.8, 7.2)), t: 2 });
      bust(ctx, { ...LUCIAS.old, x: gap * 1.02, y: -28, face: -1, tip: lerp(0.1, 0.45, show), eye: lerp(0.2, 0.9, show), worry: lerp(0.6, -0.1, show), smile: lerp(-0.2, 0.3, show), sing: says(t, 5.8, 6.4) * 0.8, t: 2 });
      const at = to([-gap * 0.5, 262], [-4, 182], show);
      paper(ctx, at[0], at[1], 190, 132, lerp(-0.35, 0.04, show), () => {
        line(ctx, [[-78, 44], [-44, 44], [-40, -42], [-36, 44], [-40, -42], [-66, -42], [52, -42], [34, 44], [52, -42], [56, 44], [80, 44]], 5, PENCIL);
        line(ctx, [[-80, 56], [-30, 52], [20, 58], [80, 53]], 3, '#5b7f86');
      });
      arm(ctx, [-gap - 6, 310], [-gap * 0.84, 390], [at[0] - 84, at[1] + 46], { ...LOOKS.young, pose: 'pinch', turn: -0.2, thumb: -1, s: 0.86 });
      // Her hand, open over nothing, until there is something to look at.
      const hand = to([gap * 0.2, 164], [gap * 0.96, 440], show);
      if (show < 0.9) arm(ctx, [gap * 1.02 + 6, 266], [gap * 0.92, 330], hand, { ...LUCIAS.old, pose: 'open', turn: Math.PI + 0.25, thumb: -1, s: 0.78 });
    });
  } }],
  // Six visits. She looks in once more, looks away, looks back, and takes the mirror out.
  teeth: [{ from: 5.6, to: 7.8, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#bfe0d3'); const w = wide(v); box(ctx, -w, 210, w * 2, 1200, 0, '#93c6b6');
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      poly(ctx, [[-44, -238], [-22, -276], [32, -276], [54, -238]], '#f8faf3'); line(ctx, [[5, top(v)], [5, -272]], 9, '#dfe6df');
      const away = ramp(t, 6, 6.2) * (1 - ramp(t, 6.55, 6.75)); const out = ramp(t, 6.8, 7.25); const shut = ramp(t, 7, 7.3);
      // The back of the chair.
      line(ctx, [[-gap - 196, -40], [-gap - 110, 420]], 82, '#2f6d63');
      bust(ctx, { ...LOOKS.mid, x: -gap * 0.98, y: 36, face: 1, tilt: -0.16, tip: -0.1, eye: -0.3, sing: 1 - shut, smile: lerp(0, 1, shut), worry: (1 - shut) * 0.3, t: 2 });
      bust(ctx, { ...LOOKS.nisha, x: gap * 1.04, y: -40, face: -1, tip: lerp(0.45, -0.05, away) - out * 0.2, eye: lerp(0.6, -0.4, away), aside: away, smile: lerp(0, 0.9, ramp(t, 6.75, 7.2)), t: 3 });
      const head: Pt = to([-gap * 0.98 + 110, 120], [gap * 0.12, 214], out);
      const grip: Pt = [head[0] + 82, head[1] + 24];
      line(ctx, [head, [grip[0] + 16, grip[1] + 5]], 13, edgeOf('#aeb8b8')); line(ctx, [head, [grip[0] + 16, grip[1] + 5]], 8, '#dfe6df');
      disc(ctx, head[0], head[1], 17, edgeOf('#aeb8b8')); disc(ctx, head[0], head[1], 12, '#e8f4f6');
      arm(ctx, [gap * 1.04 + 14, 250], [gap * 1.02, 340], grip, { ...LOOKS.nisha, pose: 'pinch', turn: Math.PI + 0.3, thumb: -1, s: 0.74 });
    });
  } }],
  // His father's left hand, at the screw. His own goes out to take it; his mother has him by the wrist.
  screw: [{ from: 3.8, to: 6.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#c9bd9c'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      box(ctx, -42, -236, 100, 14, 3, DARKTEAK); for (const [x, h] of [[-32, 74], [2, 56], [36, 80]] as const) box(ctx, x, -224, 12, h, 3, '#6d5640');
      const reach = ramp(t, 3.9, 4.45); const held = ramp(t, 4.45, 4.65); const back = ramp(t, 4.9, 5.4); const look = ramp(t, 4.6, 4.8);
      const shake = ramp(t, 5.35, 5.6) * (1 - ramp(t, 5.95, 6.15));
      bust(ctx, { ...LOOKS.mid, x: -gap * 1.06, y: 2, face: 1, tip: lerp(0.45, -0.05, look) + ramp(t, 5.8, 6.1) * 0.45, eye: lerp(0.8, -0.1, look) + ramp(t, 5.8, 6.1) * 0.8, worry: lerp(0.2, 0.8, look), smile: -0.4, t: 2 });
      bust(ctx, { ...LOOKS.oldMother, x: gap * 1.06, y: 16, face: -1, tip: 0.05 + Math.sin((t - 5.35) * 16) * 0.2 * shake, eye: 0, worry: 0.6, smile: -0.2, t: 3 });
      // The father sits across the table, below the picture: only the hand that still works.
      const desk = 318;
      const turnIt = Math.sin(t * 4) * 6;
      arm(ctx, [-170, 560], [-86, 372], [-4 + turnIt, 236], { ...LOOKS.oldFather, pose: 'fist', turn: -0.1, thumb: -1, s: 0.82 });
      box(ctx, -w, desk, w * 2, 1200, 0, TEAK); box(ctx, -w, desk, w * 2, 9, 0, DARKTEAK);
      box(ctx, 22, 284, 62, 36, 6, IRON); box(ctx, 42, 266, 22, 22, 3, '#7f8b8d');
      line(ctx, [[53, 270], [28 + turnIt, 250]], 12, '#d8dede'); line(ctx, [[30 + turnIt, 252], [-8 + turnIt, 220]], 30, edgeOf('#c9512f')); line(ctx, [[30 + turnIt, 252], [-8 + turnIt, 220]], 23, '#c9512f');
      const hand: Pt = to(to([-gap * 0.55, 250], [-4, 134], reach), [-gap * 0.3, 146], back);
      arm(ctx, [-gap * 1.06 - 4, 280], [-gap * 0.78, lerp(360, 280, reach * (1 - back * 0.3))], hand, { ...LOOKS.mid, pose: 'open', turn: lerp(0.3, 0.55, reach), thumb: -1, s: 0.8 });
      const wrist: Pt = [hand[0] - 48, hand[1] - 20];
      const grip = to([gap * 0.9, 420], [wrist[0] + 6, wrist[1] + 2], ramp(t, 4.1, 4.55));
      if (t > 4.1) arm(ctx, [gap * 1.06 + 10, 282], [gap * 0.72, lerp(420, 270, held)], grip, { ...LOOKS.oldMother, pose: 'fist', turn: Math.PI + 0.15, thumb: -1, s: 0.86 });
    });
  } }],
  // He looks up from the floor and asks when they leave. His son looks out at the bank going by, and back.
  phone: [{ from: 6.4, to: 8.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#cfe4e2'); const w = wide(v); box(ctx, -w, -118, w * 2, 1200, 0, '#5d9a94');
    for (let i = 0; i < 26; i++) box(ctx, lerp(-w, w, rand(i)) - (t - 6.4) * 46, lerp(-90, 260, rand(i + 40)), 46 + rand(i + 9) * 50, 4, 2, '#d5ebe6');
    stage(ctx, v, near(k, 1, 1.04), ({ gap }) => {
      for (let i = -9; i < 16; i++) { const x = i * 150 - (t - 6.4) * 110; const h = 40 + rand(i + 13) * 46; box(ctx, x, -114 - h, 96, h, 3, ['#d98d63', '#e9d59a', '#8fb7a4'][Math.abs(i) % 3]!); palm(ctx, x + 120, -114, 108 + rand(i + 30) * 46, t, '#5f9a7a', '#7d7a5f'); }
      const away = ramp(t, 7.55, 7.8) * (1 - ramp(t, 8.2, 8.4)); const know = ramp(t, 8.35, 8.6);
      // The deck is behind them: in front of it his arm lay on the boards by itself.
      const deck = 264;
      box(ctx, -w, deck, w * 2, 1200, 0, '#3d5a66'); box(ctx, -w, deck, w * 2, 9, 0, '#2f8f86');
      bust(ctx, { ...LOOKS.oldFather, x: -gap * 1.02, y: 56, face: 1, tip: -0.6, eye: -0.6, worry: 0.5, smile: -0.2, sing: says(t, 6.55, 7.6), t: 2 });
      bust(ctx, { ...LOOKS.late, robe: '#2f8f86', x: gap * 1.04, y: -48, face: -1, tip: lerp(0.55, -0.15, away), eye: lerp(0.6, -0.5, away), aside: away, smile: lerp(0.3, 0.9, know), t: 3 });
      // One hand flat on the deck, where the engine was.
      const pat = Math.abs(Math.sin(t * 7)) * 18 * ramp(t, 6.6, 6.8) * (1 - ramp(t, 7.5, 7.7));
      arm(ctx, [-gap * 1.02 - 4, 310], [-gap * 0.72, 392], [-gap * 0.12, deck + 34 - pat], { ...LOOKS.oldFather, pose: 'palm', turn: 0.08, thumb: -1, s: 0.88 });
      // And the other answer: the river.
      const tell = ramp(t, 7.7, 8.15);
      if (tell > 0) arm(ctx, [gap * 1.04 + 6, 236], [gap * 0.9, lerp(400, 330, tell)], to([gap * 0.92, 420], [gap * 0.12, 150], tell), { ...LOOKS.late, robe: '#2f8f86', pose: 'open', turn: Math.PI + 0.45, thumb: -1, s: 0.82 });
    });
  } }],
  // He puts out his hand for the paper. She draws it in to herself: not finished yet.
  heart: [{ from: 7.75, to: 9.45, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#e6c9a2'); const w = wide(v); box(ctx, -w, 300, w * 2, 1200, 0, '#8f5a41');
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      box(ctx, -52, -232, 112, 138, 4, DARKTEAK); box(ctx, -42, -222, 92, 118, 0, '#f7f0cf'); box(ctx, 0, -222, 8, 118, 0, DARKTEAK); box(ctx, -42, -168, 92, 8, 0, DARKTEAK);
      const ask = ramp(t, 7.8, 8.15); const keep = ramp(t, 8.3, 8.65); const away = ramp(t, 8.4, 8.6) * (1 - ramp(t, 8.95, 9.1)); const back = ramp(t, 9, 9.25);
      bust(ctx, { ...LOOKS.late, x: gap * 1.04, y: -22, face: -1, tip: 0.3, eye: 0.5, worry: lerp(0.1, 0.5, keep), smile: lerp(0.5, 0.1, keep) + back * 0.5, sing: says(t, 7.9, 8.5), t: 2 });
      bust(ctx, { ...LOOKS.mina19, x: -gap * 1.02, y: 22 + away * 6, face: 1, tip: lerp(0.2, -0.1, back), eye: lerp(0.5, -0.3, away), aside: away, smile: lerp(-0.1, 0.6, back), worry: away * 0.3, t: 2 });
      const at = to([-gap * 0.06, 186], [-gap * 0.66, 222], keep);
      paper(ctx, at[0], at[1], 168, 116, lerp(-0.06, -0.3, keep), () => {
        line(ctx, Array.from({ length: 62 }, (_, i): Pt => [-66 + i * 1.6, i % 17 === 7 ? -28 : i % 17 === 9 ? 16 : 0]), 4.5, PENCIL);
      });
      arm(ctx, [-gap * 1.02 - 8, 296], [-gap * 0.9, 390], [at[0] - 66, at[1] + 38], { ...LOOKS.mina19, pose: 'pinch', turn: -0.3, thumb: -1, s: 0.82 });
      const hand = to([gap * 0.92, 640], [gap * 0.36, 196], ask);
      if (ask > 0) arm(ctx, [gap * 1.04 + 10, 260], [gap * 0.92, 340], hand, { ...LOOKS.late, pose: 'open', turn: Math.PI + 0.2, thumb: -1, s: 0.86 });
    });
  } }],
};
