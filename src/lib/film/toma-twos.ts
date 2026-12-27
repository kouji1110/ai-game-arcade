import { MARGIN, clamp01, lerp, rand, ramp, type Close, type Pt, type View } from './engine';
import { closeup, fill, near } from './closeup';
import { blend } from './figures';
import { TAU, box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';
import { DARKSEA, LAGOON, LOOKS, NIGHT, PAPER, POST, THATCH, number, wide } from './toma-props';

const top = (v: View) => -v.hh - MARGIN;
const says = (t: number, a: number, b: number) => (t > a && t < b ? 0.12 + 0.42 * Math.abs(Math.sin((t - a) * 8)) : 0);
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const edgeOf = (c: string) => blend(c, '#1a0a10', 0.62);
const strokes = (ctx: Ctx, pts: readonly Pt[], w: number, c: string) => {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [q, x] of [[edgeOf(c), w + 5], [c, w]] as const) { ctx.strokeStyle = q; ctx.lineWidth = x; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); }
  ctx.restore();
};
/** A star as the wide picture has it, `k` 0–1 how much it is lit. */
function star(ctx: Ctx, x: number, y: number, k: number) {
  const r = lerp(4, 17, k); disc(ctx, x, y, r * 2.2 * k, 'rgba(255,224,150,0.22)');
  poly(ctx, Array.from({ length: 8 }, (_, j): Pt => { const g = (j / 8) * TAU; const q = j % 2 ? r * 0.36 : r * 1.6; return [x + Math.cos(g) * q, y + Math.sin(g) * q]; }), '#ffe7a8');
}
/** The heel of a loaf, torn off: crust behind, crumb on the side `way`. The middle is at (x, y). */
function heel(ctx: Ctx, x: number, y: number, turn: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = edgeOf('#a5652f');
  ctx.fillStyle = '#b87a3e'; ctx.beginPath(); ctx.moveTo(-44, 32); ctx.bezierCurveTo(-60, -14, -34, -42, 12, -40); ctx.lineTo(16, 34); ctx.closePath(); ctx.stroke(); ctx.fill();
  const torn: readonly Pt[] = [[10, -40], [26, -44], [40, -30], [36, -14], [47, 2], [38, 18], [42, 32], [12, 35], [4, 14], [10, -4], [2, -22]]; ctx.beginPath(); torn.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.stroke(); ctx.fillStyle = '#fff6dc'; ctx.fill();
  for (const [a, b] of [[20, -22], [28, 0], [20, 16]] as const) disc(ctx, a, b, 3, edgeOf('#d9b98a')); ctx.restore();
}
/** What is left of it, on the plate: a long round loaf, scored, its torn end to the right. Its bottom is at `y`. */
function broken(ctx: Ctx, x: number, y: number) {
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = edgeOf('#a5652f');
  ctx.fillStyle = '#b87a3e'; ctx.beginPath(); ctx.moveTo(-74, 0); ctx.bezierCurveTo(-96, -50, -56, -70, 40, -64); ctx.lineTo(46, 0); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.strokeStyle = '#ffeec4'; ctx.lineWidth = 7; for (const q of [-46, -16, 14]) { ctx.beginPath(); ctx.moveTo(q - 8, -32); ctx.lineTo(q + 8, -54); ctx.stroke(); }
  ctx.strokeStyle = edgeOf('#a5652f'); ctx.lineWidth = 6; const torn: readonly Pt[] = [[38, -64], [58, -60], [52, -44], [68, -32], [58, -18], [66, 0], [40, 0], [34, -18], [42, -34], [32, -50]]; ctx.beginPath(); torn.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.stroke(); ctx.fillStyle = '#fff6dc'; ctx.fill(); ctx.restore();
}

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const TOMA_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // She sits on the high floor, he stands in the water: up to him comes a hand that can hold on to one finger.
  born: [{ from: 2.1, to: 4.3, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#eef6e6'); const w = wide(v); box(ctx, -w, 250, w * 2, 1200, 0, LAGOON);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const mx = gap * 0.68; const bx = gap * 0.2; const by = 104; const held = ramp(t, 3.05, 3.2); const comes = ramp(t, 2.3, 2.9); const shake = Math.sin((t - 3.2) * 9) * 7 * held * (1 - ramp(t, 3.9, 4.2));
      poly(ctx, [[gap * 0.1, top(v)], [1200, top(v)], [1200, -196], [gap * 0.3, -196]], THATCH); box(ctx, mx + 128, -210, 26, 700, 0, '#7b5236');
      bust(ctx, { ...LOOKS.father, x: -gap * 1.02, y: 92, face: 1, tip: -0.95, eye: -0.6, worry: lerp(0.1, 0.7, held), smile: lerp(0.2, 1, held), sing: says(t, 3.4, 4.3) * 0.6, t: 2 });
      bust(ctx, { ...LOOKS.mother, x: mx, y: -78, face: -1, tip: 0.85, eye: 0.8, smile: lerp(0.4, 0.9, held), worry: 0.2, t: 2 });
      closeup(ctx, { ...LOOKS.boy, robe: PAPER, trim: PAPER, grown: 0, x: bx, y: by, s: 0.5, tilt: -0.22, turn: -0.25, tip: 0.2, gaze: [-0.8, 0.4], smile: held * 0.8, t: 2 });
      const cloth: readonly Pt[] = [[bx - 34, by + 74], [bx + 56, by + 60], [mx + 60, 230], [mx + 60, 310], [bx, 316], [bx - 60, 240]]; poly(ctx, cloth, PAPER); ctx.strokeStyle = edgeOf('#b9a98a'); ctx.lineWidth = 3; ctx.beginPath(); cloth.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.stroke();
      const off = to([-gap * 0.62, 300], [bx - 76, 234], comes); const tip: Pt = [off[0], off[1] + shake]; const turn = -0.24; const knuckle: Pt = [tip[0] - 58, tip[1] + 26];
      strokes(ctx, [[knuckle[0] - 6, knuckle[1] - 12], tip], 25, LOOKS.father.skin);
      arm(ctx, [-gap * 1.02 - 10, 350], [-gap * 0.86, 440], knuckle, { ...LOOKS.father, pose: 'fist', turn, thumb: -1, s: 0.94 });
      const grip: Pt = held ? [tip[0] - 2, tip[1] - 2] : to([bx - 74, 196], [tip[0] + 6, tip[1] - 14], ramp(t, 2.75, 3.05));
      arm(ctx, [bx - 10, 222], [bx - 26, 226], grip, { ...LOOKS.boy, robe: PAPER, trim: PAPER, pose: held ? 'fist' : 'open', turn: Math.PI + (held ? 0 : 0.2), thumb: -1, s: 0.54 });
      arm(ctx, [mx + 26, 170], [mx + 40, 300], [bx + 40, 276], { ...LOOKS.mother, pose: 'palm', turn: Math.PI + 0.12, thumb: 1 });
    });
  } }],
  // He does not say where the star is: he takes the boy's wrist and carries the finger from one to the next.
  stars: [{ from: 2.3, to: 4.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#1d3a5e'); const w = wide(v); for (let i = 0; i < 60; i++) disc(ctx, lerp(-w, w, rand(i)), lerp(top(v), 230, rand(i + 60)), 1.6 + rand(i + 9) * 2.4, 'rgba(228,240,238,0.55)');
    box(ctx, -w, 300, w * 2, 1200, 0, DARKSEA);
    stage(ctx, v, near(k, 1, 1.03), ({ gap, wide: q }) => {
      const a: Pt = [lerp(84, 60, q), lerp(-226, -176, q)]; const b: Pt = [lerp(214, 330, q), lerp(-170, -120, q)]; const go = ramp(t, 3.2, 3.7); star(ctx, ...a, ramp(t, 2.6, 2.95)); star(ctx, ...b, ramp(t, 3.7, 4.05));
      const old = { ...LOOKS.grandfather, tone: NIGHT, dim: 0.12 } as const; const kid = { ...LOOKS.boy, tone: NIGHT, dim: 0.04 } as const; const gx = lerp(-190, -238, q); const bx = lerp(4, 0, q);
      bust(ctx, { ...old, x: gx, y: -28, face: 1, tip: lerp(-1.1, -0.75, go), eye: -0.6, smile: 0.3, sing: Math.max(says(t, 2.6, 3.1), says(t, 3.75, 4.3)), t: 2 });
      bust(ctx, { ...kid, grown: 0.3, x: bx, y: lerp(116, 104, q), s: 0.84, face: 1, tip: lerp(-1.7, -1.1, go), eye: -0.7, smile: lerp(0.1, 0.8, ramp(t, 3.8, 4.1)), worry: 0.4, sing: ramp(t, 3.75, 3.9) * 0.25, t: 2 });
      const hand: Pt = to([lerp(156, 150, q), 52], [lerp(176, 206, q), 78], go); const aim = to(a, b, go); const turn = Math.atan2(aim[1] - hand[1], aim[0] - hand[0]);
      arm(ctx, [bx + 6, 338], [bx + 118, 330], hand, { ...kid, pose: 'point', turn, thumb: -1, s: 0.72 });
      const wrist: Pt = [hand[0] - Math.cos(turn) * 62 + 6, hand[1] - Math.sin(turn) * 62 + 4];
      arm(ctx, [gx + 6, 262], [bx + 4, 330], [wrist[0] + 4, wrist[1] + 6], { ...old, pose: 'fist', turn: -0.5, thumb: -1, s: 0.96 });
    });
  } }],
  // She looks for the sea, left and right, under her hand. Then the hand comes down: and he takes it for sorrow.
  hill: [{ from: 5.2, to: 7.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#f1e7cf'); const w = wide(v); for (let y = -900; y < 900; y += 104) box(ctx, -w, y, w * 2, 4, 0, 'rgba(90,70,60,0.35)');
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const x = -gap * 0.47; const half = 154; const seek = ramp(t, 5.5, 6.1); const down = ramp(t, 6.3, 6.6);
      box(ctx, x - half - 26, -196, half * 2 + 52, 440, 2, '#a34f43'); box(ctx, x - half, -170, half * 2, 392, 0, '#f7e8c4');
      ctx.save(); ctx.beginPath(); ctx.rect(x - half, -400, half * 2, 622); ctx.clip();
      ctx.fillStyle = LOOKS.mother.hair; ctx.beginPath(); ctx.ellipse(x - lerp(lerp(-14, 14, seek), 4, down), -124, 45, 36, 0, 0, TAU); ctx.fill();
      closeup(ctx, { ...LOOKS.mother, x, y: -8, s: 0.98, turn: lerp(-0.3, 0.3, seek) * (1 - down) + down * 0.12, tip: lerp(-0.2, 0.15, down), gaze: [lerp(lerp(-0.9, 0.95, seek), 0.5, down), lerp(-0.15, 0.35, down)], shut: 0, worry: lerp(-0.4, 0.45, down), smile: lerp(-0.2, 0.75, ramp(t, 6.6, 7)), sing: says(t, 6.95, 7.5) * 0.7, lit: 1, t: 2 });
      // Both lids alike: the face's own shut eye lies in the shadow on one side and prints as a hole.
      if (t > 6.62 && t < 6.95) for (const q of [-33, 39]) { ctx.fillStyle = LOOKS.mother.skin; ctx.beginPath(); ctx.ellipse(x + q, -10, 27, 16, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1b0f10'; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + q - 19, -9); ctx.quadraticCurveTo(x + q, 5, x + q + 19, -9); ctx.stroke(); }
      ctx.restore();
      box(ctx, x - half - 40, 222, half * 2 + 80, 30, 2, '#fffaf0'); box(ctx, x - half - 40, 250, half * 2 + 80, 7, 0, '#a34f43');
      const hand = to([x - 4 + (seek - 0.5) * 20, -62], [x + 2, 214], down);
      arm(ctx, [x - 112, 214], [lerp(x - 142, x - 138, down), lerp(120, 236, down)], hand, { ...LOOKS.mother, pose: 'palm', turn: lerp(-0.12, 0.02, down), thumb: -1, s: 0.86 });
      const sad = ramp(t, 7, 7.35);
      bust(ctx, { ...LOOKS.teen, x: gap * 1.1, y: 100 + sad * 8, face: -1, tip: lerp(-0.7, 0.7, sad), eye: lerp(-0.6, 0.9, sad), smile: lerp(0.8, -0.6, sad), worry: lerp(0, 0.8, sad), t: 2 });
    });
  } }],
  // The crust they share every morning goes over the table. The father's hand stays where it was, empty: he has heard something.
  why: [{ from: 3.2, to: 5.3999, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#f2e2bd'); stage(ctx, v, near(k, 1, 1.04), ({ gap, wide: w }) => {
      box(ctx, -92, top(v), 184, lerp(-150, -120, w) - top(v), 2, '#7f5337'); box(ctx, -80, top(v), 160, lerp(-162, -132, w) - top(v), 0, '#5f8f9c'); box(ctx, -5, top(v), 10, lerp(-150, -120, w) - top(v), 0, '#f3ead6');
      const give = ramp(t, 3.35, 3.8); const reach = ramp(t, 3.9, 4.2); const took = t > 4.22; const back = ramp(t, 4.28, 4.7); const sink = ramp(t, 5, 5.35);
      bust(ctx, { ...LOOKS.father, robe: '#eef1ec', trim: '#8fb0b6', x: -gap - 10, y: -6, face: 1, tip: lerp(0.55, 0, give), eye: lerp(0.6, 0, give), worry: lerp(0, 0.7, ramp(t, 4.7, 4.95)), sing: says(t, 3.2, 3.5) * 0.6, smile: -0.1, t: 2 });
      bust(ctx, { ...LOOKS.teen, x: gap + 10, y: 14, face: -1, tip: lerp(0.5, -0.12, reach), eye: lerp(0.6, -0.1, reach), sing: Math.max(says(t, 4.4, 5.3)), worry: -0.45, smile: 0.1, t: 2 });
      const desk = lerp(330, 300, w); box(ctx, -1400, desk, 2800, 900, 0, '#8f5f3f'); box(ctx, -1400, desk, 2800, 9, 0, '#54341f');
      ctx.fillStyle = edgeOf('#8fa1a2'); ctx.beginPath(); ctx.ellipse(0, desk + 6, 114, 17, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fbf6ea'; ctx.beginPath(); ctx.ellipse(0, desk + 4, 110, 14, 0, 0, TAU); ctx.fill(); broken(ctx, 4, desk + 4);
      // Forearm and hand are one line: the elbow lies behind and a little below whatever the hand does.
      const his = to(to([-gap * 0.62, 252], [-50, 176], give), [-gap * 0.52, 252], sink); const mine = took ? to([50, 178], [gap * 0.6, 196], back) : to([gap * 0.66, 256], [50, 178], reach);
      if (!took) heel(ctx, his[0] + 50, his[1] - 4, -0.05); else heel(ctx, mine[0] - 50, mine[1] - 4, lerp(-0.05, 0.12, back));
      arm(ctx, [-gap - 34, 276], [his[0] - 168, his[1] + 74], his, { ...LOOKS.father, robe: '#eef1ec', trim: '#8fb0b6', pose: took ? 'palm' : 'pinch', thumb: -1, s: 0.94 });
      arm(ctx, [gap + 34, 290], [mine[0] + 168, mine[1] + 74], mine, { ...LOOKS.teen, pose: reach > 0.8 ? 'pinch' : 'palm', thumb: 1, s: 0.9 });
    });
  } }],
  // Past his son's shoulder: the knife goes up to the line of mud, no lower, and cuts there.
  same: [{ from: 2.7, to: 5.9, draw: (ctx, t, k, v) => {
    const q = clamp01((v.hw / v.hh - 0.8) / 0.97); const L = 186; fill(ctx, v, '#b08c62');
    stage(ctx, v, near(k, 1, 1.05), () => {
      box(ctx, -1400, L - 9, 2800, 11, 0, '#fbf3dc'); box(ctx, -1400, L, 2800, 1300, 0, '#9d7a54');
      const px = lerp(168, 262, q); const x = lerp(8, 40, q); const y = 6;
      box(ctx, px, -900, 130, 2400, 0, edgeOf(POST)); box(ctx, px + 4, -900, 122, 2400, 0, '#f6ead0'); for (let i = 0; i < 6; i++) box(ctx, px + 16 + rand(i) * 92, -300 + rand(i + 3) * 330, 5, 120, 2, 'rgba(60,30,20,0.4)'); box(ctx, px + 4, L, 122, 1300, 0, '#9d7a54'); box(ctx, px + 4, L - 2, 122, 5, 0, edgeOf(POST));
      const cut = ramp(t, 4.6, 5.25); const done = ramp(t, 5.3, 5.6); if (cut) { box(ctx, px, L - 11, 130 * cut, 20, 2, '#1c1010'); box(ctx, px, L + 9, 130 * cut, 7, 0, '#fff0c8'); }
      const knife = ramp(t, 3.1, 4.1);
      bust(ctx, { ...LOOKS.oldFather, x, y, face: 1, tip: lerp(0.42, 0.55, knife), eye: 0.8, worry: lerp(0.4, -0.35, knife), smile: lerp(-0.5, 0.05, cut), t: 2 });
      const sh: Pt = [x - 4, y + 276]; const el: Pt = [x + 50, y + 372];
      const p: Pt = to(to([px - 118, L + 128], [px - 66 + cut * 74, L + 4], knife), [px - 74, L + 84], done);
      poly(ctx, [[p[0] + 4, p[1] - 23], [p[0] + 82, p[1] - 21], [p[0] + 118, p[1] - 4], [p[0] + 4, p[1] + 7]], '#23262b'); poly(ctx, [[p[0] + 4, p[1] - 18], [p[0] + 80, p[1] - 16], [p[0] + 106, p[1] - 5], [p[0] + 4, p[1] + 2]], '#f6faf4');
      arm(ctx, sh, el, p, { ...LOOKS.oldFather, pose: 'fist', turn: -0.02, thumb: -1 });
    });
    const nod = ramp(t, 5.1, 5.5); nape(ctx, { ...LOOKS.mid, dim: 0.35, tone: NIGHT, x: lerp(-420, -800, q), y: lerp(40, 20, q) + nod * 10, s: lerp(1.45, 1.95, q), tilt: lerp(0.1, 0.16, nod) });
  } }],
  // Whoever holds the child cannot see the number: a foot is in the way. So she goes down and reads it.
  envelope: [{ from: 2.1, to: 4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#5fb3a6');
    stage(ctx, v, near(k, 1, 1.04), ({ gap, wide: q }) => {
      // The wall of stones his father piled up.
      box(ctx, -1400, 176, 2800, 1300, 0, '#f7edd4'); for (let r = 0; r < 4; r++) { box(ctx, -1400, 176 + r * 62, 2800, 5, 0, '#6b5a44'); for (let i = -8; i < 9; i++) box(ctx, i * 118 + (r % 2) * 58 + rand(r * 20 + i + 9) * 26, 176 + r * 62, 5, 62, 0, '#6b5a44'); }
      const kick = ramp(t, 2.4, 2.6); const lean = ramp(t, 2.75, 3) * (1 - ramp(t, 3.3, 3.5)); const bend = ramp(t, 2.8, 3.25); const x = -gap * 1.02 - lean * 16; const cx = lerp(16, 6, q); const cy = -22;
      bust(ctx, { ...LOOKS.old, x, y: -34, face: 1, tip: 0.75, tilt: -lean * 0.14, eye: 0.9, worry: lerp(0, 0.7, kick), smile: 0.5, t: 2 });
      const kid = { ...LOOKS.boy, robe: '#dd9a2c', trim: '#fff2d2' } as const;
      closeup(ctx, { ...kid, grown: 0, x: cx, y: cy, s: 0.62, turn: 0.1, tilt: 0.08, gaze: [-0.4, 0.3], smile: lerp(0.2, 1, kick), sing: kick * 0.35, t: 2 });
      bust(ctx, { ...LOOKS.ninaOld, x: gap * lerp(1.24, 1.1, q) - bend * 8, y: lerp(-26, 78, bend), face: -1, tip: lerp(0.2, 0.95, bend), eye: lerp(0.2, 0.9, bend), smile: 0.3, worry: 0.2, sing: says(t, 3.4, 4), t: 2 });
      // A bare foot with its toes up, before his nose.
      const [fx, fy] = to([cx - 92, 226], [lerp(-92, -122, q), 78], kick); const wag = Math.sin((t - 2.6) * 11) * 0.13 * kick; strokes(ctx, [[cx - 14, 222], [cx - 58, 206 + kick * 6], [fx + 12, fy + 34]], 44, kid.skin);
      // The sole is turned to us, light, with the big toe toward him.
      ctx.save(); ctx.translate(fx + 10, fy + 40); ctx.rotate(-0.16 + wag); for (const [c, e] of [[edgeOf(kid.skin), 3.5], ['#efd3b4', 0]] as const) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-23 - e, 0); ctx.bezierCurveTo(-22 - e, -34, -38 - e, -50, -34 - e, -82 - e); ctx.bezierCurveTo(-24, -98 - e, 26, -94 - e, 33 + e, -72 - e); ctx.bezierCurveTo(36 + e, -44, 24 + e, -34, 23 + e, 0); ctx.bezierCurveTo(20 + e, 28 + e, -20 - e, 28 + e, -23 - e, 0); ctx.fill();
        for (const [tx, ty, tr] of [[-27, -101, 14], [-5, -108, 10], [12, -104, 9], [26, -96, 8], [36, -84, 7]] as const) disc(ctx, tx, ty, tr + e * 0.7, c);
      } ctx.restore();
      arm(ctx, [x - 6, 236], [x + 24, 350], [cx + 16, 238], { ...LOOKS.old, pose: 'palm', turn: -0.06, thumb: -1 });
      // What she reads, as large as in the wide picture.
      const read = ramp(t, 3.3, 3.42); if (read) { ctx.globalAlpha *= read; box(ctx, -78, lerp(-232, -204, q), 156, 66, 9, '#22313b'); number(ctx, '70.1', 0, lerp(-181, -153, q), 54, '#fff2cf'); }
    });
  } }],
};
