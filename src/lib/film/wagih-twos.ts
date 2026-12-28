import { MARGIN, lerp, ramp, type Close, type Pt, type View } from './engine';
import { closeup, fill, near } from './closeup';
import { TAU, box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';
import { INK, LIGHT, LOOKS, WOOD, extra } from './wagih-props';

const top = (v: View) => -v.hh - MARGIN;
const wide = (v: View) => v.hw + MARGIN;
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** His blue, one tone lower than in the sets, so that in print the shirt is not the same block as the face. */
const SHIRT = '#17708e';
const line = (ctx: Ctx, pts: readonly Pt[], w: number, c: string) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); };
/** The scissors she cuts film with; (x, y) is the screw, the blades point along `turn`. */
function scissors(ctx: Ctx, x: number, y: number, turn: number, open: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  for (const q of [-1, 1]) { ctx.save(); ctx.rotate(q * open * 0.42); poly(ctx, [[-4, -9], [112, q * 2], [-4, 9]], INK); poly(ctx, [[6, -4], [88, q], [6, 4]], '#b9b4c0'); line(ctx, [[0, 0], [-38, -q * 17]], 11, INK); ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(-56, -q * 24, 22, 17, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  disc(ctx, 0, 0, 7, LIGHT); ctx.restore();
}
/** One picture of the film she cuts: a star in the middle of it, and at its edge him. */
function cell(ctx: Ctx, x: number, y: number) {
  box(ctx, x - 44, y - 50, 88, 100, 3, INK); for (const q of [-30, -6, 18]) { box(ctx, x + q, y - 46, 12, 9, 2, LIGHT); box(ctx, x + q, y + 37, 12, 9, 2, LIGHT); }
  box(ctx, x - 37, y - 32, 74, 64, 2, '#e4d8be'); disc(ctx, x - 12, y - 6, 13, '#6a5a58'); box(ctx, x - 30, y + 8, 36, 24, 9, '#6a5a58');
  disc(ctx, x + 23, y - 9, 12, '#a97a58'); disc(ctx, x + 23, y - 19, 11, INK); box(ctx, x + 15, y - 5, 17, 6, 3, INK); box(ctx, x + 9, y + 5, 28, 27, 8, SHIRT);
}
/** The paper from abroad: the top of a street lamp's post, a crowd, and two trouser legs that end where the photograph ends. */
function paper(ctx: Ctx) {
  box(ctx, -118, -46, 250, 380, 4, '#f4ecd8'); for (const [y, w] of [[-30, 200], [-12, 140]] as const) box(ctx, -96, y, w, 10, 2, INK);
  box(ctx, -100, 14, 214, 224, 0, '#6d6072'); box(ctx, -2, 14, 22, 224, 0, INK);
  // The knees and below; the rest is past the edge.
  for (const x of [-30, 28]) { box(ctx, x, 14, 34, 130, 4, '#f7efdc'); box(ctx, x + 15, 18, 4, 122, 0, '#8a7a64'); box(ctx, x - 6, 140, 46, 22, 9, INK); }
  for (let i = 0; i < 9; i++) { const x = -86 + i * 24; disc(ctx, x, 198 + (i % 3) * 8, 14, i % 2 ? INK : '#a99a8c'); box(ctx, x - 15, 208 + (i % 3) * 8, 30, 22, 9, i % 2 ? INK : '#a99a8c'); }
  for (const y of [256, 274, 292, 310]) for (const x of [-100, 10]) box(ctx, x, y, 98, 6, 0, '#8a7f86');
}

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const WAGIH_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // He is still dying, one hand to the sky. The assistant looks at his watch; the dead man opens an eye to see if he is being watched.
  long: [{ from: 4.6, to: 6.7, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#e6d6ae');
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (let i = -4; i < 5; i++) { box(ctx, i * 270 - 60, -330, 130, 1300, 65, '#b69768'); }
      const sink = ramp(t, 4.6, 6.0); const up = ramp(t, 6.15, 6.45); const peek = ramp(t, 5.75, 5.9);
      const x = -gap * 0.92 + Math.sin(t * 5) * 10; const y = lerp(0, 92, sink) - up * 44; const dx = gap * 1.08;
      const watch: Pt = [dx - 190, 150];
      const look = ramp(t, 5.0, 5.25); const back = ramp(t, 6.0, 6.2);
      bust(ctx, { ...LOOKS.teen, x: dx, y: -70, face: -1, tip: lerp(0, 0.5, look) - back * 0.35, eye: lerp(0, 0.85, look) - back * 0.6, robe: '#4c4a68', trim: LIGHT, head: 'short', hair: '#4a3a34', skin: extra(2).skin, look: { wide: 1.06, long: 1, jaw: 0.8, nose: 'hook', eyes: 'narrow', brow: 1.8, glasses: INK, lines: 0.3 }, worry: -0.7, smile: -0.8, t: 2 });
      // His far hand, up from behind the back to where the angels are.
      const sky: Pt = [x - 62 + Math.sin(t * 7) * 8, lerp(-196, -112, sink) - up * 70];
      arm(ctx, [x - 80, y + 310], [x - 156, y + 70], sky, { ...LOOKS.teen, pose: 'open', turn: -1.55, thumb: 1, s: 0.82, dim: 0.14 });
      bust(ctx, { ...LOOKS.teen, x, y, face: 1, tip: lerp(-0.35, -0.8, sink) + up * 0.3, tilt: -0.1 * sink, eye: peek * 0.3, shut: peek > 0 && t < 6.35 ? 1 - peek : 1, worry: 1, smile: -0.6, sing: t < 5.75 ? 0.75 : t > 6.2 ? 0.9 : 0, t: 3 });
      arm(ctx, [x + 10, y + 330], [x + 80, y + 420], [x + 104, y + 236], { ...LOOKS.teen, pose: 'palm', turn: -2.7, thumb: -1, s: 0.8 });
      // The watch, on its chain.
      line(ctx, [[watch[0] + 20, watch[1] - 20], [watch[0] + 70, watch[1] + 90], [dx - 40, 300]], 6, INK);
      disc(ctx, watch[0], watch[1], 52, INK); disc(ctx, watch[0], watch[1], 42, '#fff8e6'); box(ctx, watch[0] - 8, watch[1] - 66, 16, 18, 4, INK);
      const a = t * 4.2; line(ctx, [watch, [watch[0] + Math.sin(a) * 34, watch[1] - Math.cos(a) * 34]], 6, INK); line(ctx, [watch, [watch[0] + 20, watch[1] + 6]], 8, INK);
      arm(ctx, [dx - 20, 320], [dx - 90, 390], [watch[0] + 34, watch[1] + 34], { skin: extra(2).skin, robe: '#4c4a68', trim: LIGHT, pose: 'pinch', turn: Math.PI + 0.7, thumb: -1, s: 0.84 });
    });
  } }],
  // The set is empty and he has said it to nobody. High up behind the lamp a man lifts his hand: coming.
  line: [{ from: 6.4, to: 8.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#4b3d49'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const x = -gap * 0.66; const sx = gap * 1.02;
      // What is left of the light falls on the empty door.
      ctx.fillStyle = '#b08a70'; ctx.beginPath(); ctx.moveTo(x + 150, -110); ctx.lineTo(sx + 260, -60); ctx.lineTo(sx + 250, 900); ctx.lineTo(sx - 240, 900); ctx.closePath(); ctx.fill();
      box(ctx, sx + 80, -200, 190, 1100, 6, '#3a2a2c'); box(ctx, sx + 96, -184, 158, 1100, 0, '#e9d3a0');
      const hears = ramp(t, 6.75, 7.0); const lift = ramp(t, 6.6, 7.0); const glad = ramp(t, 7.35, 7.7);
      const man = extra(6);
      bust(ctx, { ...man, head: 'short', hair: '#1d1412', robe: '#d9a441', trim: INK, look: { wide: 1.1, long: 0.98, jaw: 0.7, nose: 'round', eyes: 'droop', brow: 1.4, beard: 'stubble' }, x, y: -150, s: 0.92, face: 1, tip: 0.45, eye: 0.6, smile: lerp(-0.1, 0.8, lift), t: 2 });
      // The rail he sits on, and the lamp on it.
      box(ctx, -w, 124, x + 150 + w, 22, 4, INK); for (const q of [x - 190, x + 120]) box(ctx, q - 7, top(v), 14, 124 - top(v), 0, INK);
      ctx.save(); ctx.translate(x + 106, 176); ctx.rotate(0.5); box(ctx, -56, -46, 112, 92, 22, INK); disc(ctx, 56, 0, 46, INK); disc(ctx, 58, 0, 32, '#fff1c4'); ctx.restore();
      arm(ctx, [x - 40, 150], [x - 146, 84], to([x - 70, 150], [x - 118, -82], lift), { skin: man.skin!, robe: '#d9a441', trim: INK, pose: 'open', turn: lerp(-0.4, -1.5, lift), thumb: 1, s: 0.72 });
      bust(ctx, { ...LOOKS.servant, x: sx, y: 68, face: -1, tip: lerp(0.3, -0.55, hears), eye: lerp(0.75, -0.6, hears), worry: lerp(0.8, 0, glad), smile: lerp(-0.5, 0.9, glad), t: 3 });
    });
  } }],
  // A table between them. She cuts, and the piece with his face in it drops. He watches it go, and then he looks at her.
  cutter: [{ from: 2.5, to: 4.999, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#b7cdbf'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (const x of [-340, 0, 340]) { disc(ctx, x, -250, 74, '#4f6a60'); disc(ctx, x, -250, 18, '#b7cdbf'); for (let i = 0; i < 5; i++) disc(ctx, x + Math.cos(i * 1.257) * 44, -250 + Math.sin(i * 1.257) * 44, 14, '#b7cdbf'); }
      box(ctx, -w, -160, w * 2, 14, 0, '#4f6a60');
      const cut = ramp(t, 3.15, 3.25); const fall = ramp(t, 3.25, 3.8); const look = ramp(t, 3.4, 3.75); const at = ramp(t, 4.2, 4.45);
      const ex = -gap * 1.06; const dx = gap * 1.08; const y = 168;
      bust(ctx, { ...LOOKS.samiha, x: ex, y: -28, face: 1, tip: 0.3 - at * 0.34, eye: lerp(0.6, 0, at), smile: at * 0.7, t: 2 });
      bust(ctx, { ...LOOKS.young, robe: SHIRT, x: dx, y: -4, face: -1, tip: lerp(lerp(0.05, 0.6, look), 0, at), eye: lerp(lerp(0.2, 0.9, look), 0, at), worry: lerp(0.1, 0.8, look) - at * 0.6, smile: lerp(0.2, -0.5, look) + at * 1.1, t: 3 });
      box(ctx, -w, 288, w * 2, 1200, 0, '#6f5a4c'); box(ctx, -w, 280, w * 2, 16, 0, WOOD);
      // The strip in her left hand, and the last picture of it.
      const film = (p: Pt, turn: number) => { ctx.save(); ctx.translate(...p); ctx.rotate(turn); ctx.scale(1.12, 1.12); cell(ctx, 0, 0); ctx.restore(); };
      film([-94, y], 0); film([6, y], 0);
      arm(ctx, [ex - 10, 236], [ex + 30, 320], [-132, y + 40], { ...LOOKS.samiha, pose: 'pinch', turn: -0.75, thumb: -1, s: 0.72 });
      film(to([108, y], [146, 244], fall * fall), cut * 0.1 + fall * 1.25);
      scissors(ctx, 57, y + 74 + cut * 4, -1.57, 1 - cut);
      arm(ctx, [ex + 30, 260], [ex + 150, 390], [48, y + 138], { ...LOOKS.samiha, pose: 'fist', turn: -0.5, thumb: -1, s: 0.74 });
      // One finger after the piece.
      if (t > 3.5) arm(ctx, [dx - 10, 236], [dx - 40, 330], to([dx - 90, 420], [206, 252], ramp(t, 3.55, 4.0)), { ...LOOKS.young, robe: SHIRT, pose: 'point', turn: Math.PI + 0.12, thumb: -1, s: 0.8 });
    });
  } }],
  // Over his shoulder. His father keeps the glass on the crease of the trousers; the son points at where his head would be, past the paper.
  lamp: [{ from: 6.45, to: 8.45, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#cdb990'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (let i = -6; i < 7; i++) { box(ctx, i * 190 - 8, top(v), 16, 2000, 0, '#b39c74'); }
      const up = ramp(t, 6.6, 7.0); const nod = ramp(t, 7.45, 7.65) * (1 - ramp(t, 7.75, 7.95)); const glad = ramp(t, 7.6, 7.95);
      const fx = -gap * 1.08; const hx = gap * 1.04;
      bust(ctx, { ...LOOKS.father, head: 'cap', x: fx, y: -34, face: 1, tip: 0.34 + nod * 0.4, eye: 0.6, worry: lerp(-0.3, 0.1, glad), smile: lerp(-0.2, 0.75, glad), t: 2 });
      paper(ctx);
      // The glass, and the crease in it.
      const g: Pt = [-32 + Math.sin(t * 2) * 5, 92];
      line(ctx, [[g[0] - 40, g[1] + 46], [g[0] - 80, g[1] + 104]], 26, INK);
      disc(ctx, g[0], g[1], 68, INK); ctx.save(); ctx.beginPath(); ctx.arc(g[0], g[1], 56, 0, TAU); ctx.clip(); box(ctx, g[0] - 70, g[1] - 70, 140, 140, 0, '#6d6072'); for (const q of [-58, 12]) { box(ctx, g[0] + q, g[1] - 70, 46, 140, 0, '#f7efdc'); box(ctx, g[0] + q + 19, g[1] - 70, 7, 140, 0, INK); } ctx.restore();
      arm(ctx, [fx - 10, 310], [fx + 70, 340], [g[0] - 72, g[1] + 90], { ...LOOKS.father, pose: 'fist', turn: -0.55, thumb: -1, s: 0.82 });
      arm(ctx, [hx - 70, 290], [hx - 140, 150], to([hx - 100, 130], [62, -106], up), { ...LOOKS.young, robe: SHIRT, pose: 'point', turn: Math.PI + lerp(0.3, 0.12, up), thumb: -1, s: 0.8 });
      nape(ctx, { ...LOOKS.young, robe: SHIRT, x: hx + 14, y: 36, s: 1.22, face: -1, tilt: lerp(0, -0.12, up) });
    });
  } }],
  // Behind her, looking the same way: the wedding picture against the window. The scissors come up to it, wait, and go down again.
  both: [{ from: 6.3, to: 8.25, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#8f5f52'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const px = gap * 0.88;
      box(ctx, px - 170, -330, w, 1300, 0, INK); box(ctx, px - 150, -310, w, 1300, 0, '#fff3d6'); box(ctx, px - 30, -310, 14, 1300, 0, INK); box(ctx, px - 150, -150, w, 14, 0, INK);
      const none = ramp(t, 7.35, 7.7); const smile = ramp(t, 7.5, 7.9);
      const hx = -gap * 1.22; const sx = -gap * 0.42;
      // He cranes over her.
      bust(ctx, { ...LOOKS.groom, x: hx + ramp(t, 6.3, 6.9) * 34, y: -108, face: 1, tip: lerp(0.2, 0.36, ramp(t, 6.3, 6.9)) - smile * 0.2, eye: 0.3, worry: lerp(0.8, 0, smile), smile: lerp(-0.3, 1, smile), t: 2 });
      bust(ctx, { ...LOOKS.samiha, robe: '#fdf6e6', trim: '#a33f63', x: sx, y: 56, face: 1, tip: -0.12, eye: -0.15 + none * 0.3, aside: none, smile: smile * 0.8, worry: (1 - none) * -0.4, t: 3 });
      // The picture, both of them in it.
      const q: Pt = [px, -8];
      ctx.save(); ctx.translate(...q); ctx.rotate(0.04); box(ctx, -86, -74, 172, 150, 3, INK); box(ctx, -82, -70, 164, 142, 2, '#fffaf0'); box(ctx, -70, -58, 140, 112, 0, '#b9a48e');
      ctx.beginPath(); ctx.rect(-70, -58, 140, 112); ctx.clip();
      for (const [look, x, face] of [[LOOKS.groom, -34, 1], [LOOKS.samiha, 38, -1]] as const) { box(ctx, x - 32, 24, 64, 40, 18, look === LOOKS.groom ? '#2f3350' : '#fdf6e6'); closeup(ctx, { ...look, x, y: -12, s: 0.27, turn: 0.15 * face, gaze: [0, 0], smile: 0.5, t: 1 }); }
      ctx.restore();
      arm(ctx, [sx - 20, 370], [sx + 170, 280], [q[0] - 34, q[1] + 90], { ...LOOKS.samiha, robe: '#fdf6e6', trim: '#a33f63', pose: 'pinch', turn: -1.15, thumb: -1, s: 0.8 });
      const down = ramp(t, 7.3, 7.75); const s = to(to([q[0] + 60, 300], [q[0] + 26, 134], ramp(t, 6.35, 6.75)), [q[0] + 40, 262], down);
      scissors(ctx, s[0], s[1], lerp(-1.62, 0.3, down), (1 - down) * (0.6 + 0.4 * Math.sin(Math.min(t, 7.2) * 9)));
      arm(ctx, [sx + 10, 390], [q[0] - 60, 420], [s[0] - 8, s[1] + 48], { ...LOOKS.samiha, robe: '#fdf6e6', trim: '#a33f63', pose: 'fist', turn: -0.9, thumb: -1, s: 0.76 });
    });
  } }],
  // He takes off his cap and shows her the sun. His daughter, twelve, turns the other way; only her eye comes back.
  neighbour: [{ from: 4.7, to: 7.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#e7c894'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap, wide: broad }) => {
      for (const x of [-440, 560]) { box(ctx, x - 70, -110, 140, 190, 6, '#5d8079'); for (let y = -90; y < 70; y += 26) box(ctx, x - 70, y, 140, 6, 0, '#38504c'); }
      const sun: Pt = [gap * 0.12, lerp(-250, -185, broad)];
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.2; line(ctx, [[sun[0] + Math.cos(a) * 68, sun[1] + Math.sin(a) * 68], [sun[0] + Math.cos(a) * 98, sun[1] + Math.sin(a) * 98]], 12, '#c0503c'); }
      disc(ctx, ...sun, 54, '#c0503c');
      const off = ramp(t, 4.9, 5.35); const point = ramp(t, 5.4, 5.85); const peek = ramp(t, 6.35, 6.55);
      const nx = -gap * 0.96; const dx = gap * 0.98;
      const away = t > 5.25;
      bust(ctx, { ...LOOKS.najma12, x: nx + (away ? -14 : 0), y: 76, s: 0.94, face: away ? -1 : 1, tip: away ? -0.15 : 0.05, eye: away ? -0.1 : 0.3, aside: away ? peek : 0, worry: 0.2, smile: -0.5, t: 2 });
      // The cap, lifted clear off his head, as one greets a neighbour.
      if (off > 0) {
        const c = to([dx - 12, -176], [dx + lerp(26, 196, broad), lerp(-268, -138, broad)], off);
        arm(ctx, [dx + 70, 320], to([dx + 130, 300], [dx + 190 + broad * 40, 40 + broad * 110], off), [c[0] + 50, c[1] + 4], { ...LOOKS.mid, robe: SHIRT, pose: 'pinch', turn: -2.4, thumb: 1, s: 0.8 });
        ctx.save(); ctx.translate(...c); ctx.rotate(off * 0.22); ctx.fillStyle = '#4d4a56'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-72, 8); ctx.bezierCurveTo(-86, -70, 72, -80, 74, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); poly(ctx, [[-60, -6], [-126, 18], [-52, 14]], INK); ctx.restore();
      }
      bust(ctx, { ...LOOKS.mid, ...(off > 0 ? {} : { head: 'flat' as const, cloth: '#4d4a56' }), robe: SHIRT, x: dx, y: -36, face: -1, tip: lerp(0.1, 0.3, off) - point * 0.2, eye: lerp(0.4, -0.2, point), worry: 0.4, smile: lerp(0.9, 0.4, ramp(t, 6.4, 6.9)), sing: t > 5.5 && t < 7.2 ? 0.1 + 0.3 * Math.abs(Math.sin((t - 5.5) * 7)) : 0, t: 3 });
      // One hand up to the sky, well clear of his face.
      if (t > 5.35) arm(ctx, [dx - 50, 320], to([dx - 130, 420], [dx - 230, 230], point), to([dx - 190, 330], [dx - 236, 4], point), { ...LOOKS.mid, robe: SHIRT, pose: 'point', turn: lerp(-2.6, -2.2, point), thumb: 1, s: 0.8 });
    });
  } }],
};
