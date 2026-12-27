import { MARGIN, lerp, rand, ramp, type Close, type Pt, type View } from './engine';
import { closeup, fill, near } from './closeup';
import { blend } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';
import { BRASS, CORD, CREAM, DARKWOOD, GREEN, LAMP, LOOKS, RED, STEEL, WOOD, boat, tin } from './lucia-props';

const top = (v: View) => -v.hh - MARGIN;
const wide = (v: View) => v.hw + MARGIN;
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const says = (t: number, a: number, b: number) => (t > a && t < b ? 0.12 + 0.42 * Math.abs(Math.sin((t - a) * 8)) : 0);
const edgeOf = (c: string) => blend(c, '#1a0a10', 0.62);
const line = (ctx: Ctx, pts: readonly Pt[], w: number, c: string) => {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); ctx.restore();
};
// The clothes of the small figures in the same scenes (lucia.ts).
const TITO = { ...LOOKS.tito, look: { wide: 0.92, long: 1.1, jaw: 0.8, nose: 'hook', eyes: 'narrow', brow: 1.9 }, hair: '#2a1d1a', head: 'short', robe: '#2d2b36', trim: CREAM } as const;
const BRIDE = { ...LOOKS.rosa, look: { wide: 1.02, jaw: 0.1, eyes: 'round', brow: 0.7 }, robe: '#fbf6ea', trim: '#e3d6bd', head: 'bob' } as const;
const MOVING = { ...LOOKS.young, robe: '#f4ead6', trim: RED } as const;
const DANIEL = { skin: '#d6a07a', robe: '#4f86a0', trim: CREAM, hair: '#3a2620', head: 'short', grown: 0.4, look: {} } as const;
const PABLO = { skin: '#cc946d', robe: '#d99a3c', trim: CREAM, hair: '#171214', head: 'short', grown: 0.4, look: {} } as const;
const BLUE = '#3f74b5';
const SOOT = '#2a2528';

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const LUCIA_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // Over her mother's shoulder: her father, fresh from the wall, puts a green dot on her nose. Her mother does not see.
  wall: [{ from: 2.5, to: 4.7, draw: (ctx, t, k, v) => {
    const w = wide(v); tin(ctx, -w, top(v), w, 2000, GREEN, 0.1); tin(ctx, 0, top(v), w, 2000, RED, 0.1);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const go = ramp(t, 2.75, 3.3); const left = ramp(t, 3.6, 4.05);
      const bx = -gap * 0.07; const by = 24; const dx = gap * 0.98;
      closeup(ctx, { ...LOOKS.meo, x: dx - go * 14, y: -46 + go * 16, s: 0.94, turn: -0.3, tip: 0.2, tilt: -0.1, gaze: [lerp(-0.9, -0.6, left), t > 3.75 && t < 4.3 ? 0.1 : 0.6], smile: lerp(0.2, 1, left), t: 2 });
      // The child lies with her chin on the shoulder.
      closeup(ctx, { ...LOOKS.child, head: 'short', robe: CREAM, trim: CREAM, grown: 0, x: bx, y: by, s: 0.68, tilt: 0.1, turn: 0.25, gaze: left ? [0.1, 0.9] : [0.9, -0.2], smile: left * 0.3, sing: says(t, 4.1, 4.7) * 0.6, t: 2 });
      nape(ctx, { ...LOOKS.rosa, x: -gap * 0.8, y: 76, s: 1.12, face: 1, tilt: 0.04 });
      disc(ctx, -gap * 0.8 - 8, -40, 46, edgeOf(LOOKS.rosa.hair)); disc(ctx, -gap * 0.8 - 8, -40, 41, LOOKS.rosa.hair);
      // Her hand at the child's back.
      arm(ctx, [-gap * 0.8 + 40, 420], [bx + 100, 330], [bx - 8, 164], { ...LOOKS.rosa, pose: 'palm', turn: Math.PI + 0.25, thumb: 1 });
      const nose: Pt = [bx + 9, by + 15];
      const tip = to(to([dx - 120, 260], [nose[0] + 8, nose[1] + 2], go), [nose[0] + 108, nose[1] + 70], left);
      const knuckle: Pt = [tip[0] + 58, tip[1] + 26];
      arm(ctx, [dx + 40, 340], [dx + 10, 280], [knuckle[0] + 4, knuckle[1]], { ...LOOKS.meo, pose: 'fist', turn: Math.PI + 0.42, thumb: 1, s: 0.86 });
      const grip = to(knuckle, tip, -0.55); const neck = to(knuckle, tip, 0.62); line(ctx, [grip, neck], 17, edgeOf(WOOD)); line(ctx, [grip, neck], 11, WOOD); line(ctx, [neck, to(neck, tip, 0.35)], 21, STEEL); line(ctx, [to(neck, tip, 0.45), tip], 25, '#1f5c46');
      if (t > 3.3) { disc(ctx, ...nose, 13, CREAM); disc(ctx, ...nose, 10.5, '#1f5c46'); }
    });
  } }],
  // Neither of them has a word of it. The bride looks round at him; he turns up his hand.
  song: [{ from: 3, to: 5.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#3d4a5a'); const w = wide(v); for (let x = -w; x < w; x += 46) box(ctx, x, top(v), 16, 2000, 0, 'rgba(10,12,30,0.25)');
    stage(ctx, v, near(k, 1, 1.04), ({ gap }) => {
      const sag = (x: number) => -258 + Math.abs(Math.sin(x / 130)) * 40; line(ctx, Array.from({ length: 81 }, (_, i): Pt => { const x = lerp(-w, w, i / 80); return [x, sag(x)]; }), 6, CORD);
      for (let x = -w; x < w; x += 74) { disc(ctx, x, sag(x) + 14, 26, 'rgba(255,210,122,0.25)'); disc(ctx, x, sag(x) + 14, 11, '#fff0c4'); }
      const round = t > 3.65 && t < 4.85; const look = ramp(t, 3.65, 3.9); const shrug = ramp(t, 4, 4.35);
      // Both face where the singing comes from.
      bust(ctx, { ...TITO, x: -gap * 0.86, y: -52 - shrug * 8, face: 1, tip: lerp(-0.05, -0.25, shrug), eye: lerp(-0.1, 0.5, ramp(t, 3.85, 4.05) * (1 - ramp(t, 4.3, 4.5))), aside: shrug, worry: lerp(0, 0.9, shrug), smile: lerp(0.3, -0.5, shrug), t: 2 });
      bust(ctx, { ...BRIDE, x: gap * 0.92, y: 62, face: round ? -1 : 1, tip: round ? -0.25 : 0, eye: round ? -0.5 : 0, worry: round ? 0.7 * look : ramp(t, 4.85, 5) * 0.4, smile: round ? 0 : 0.6, t: 2 });
      // A flower in her hair, behind the ear: the bride.
      const fx = gap * 0.92 + (round ? 30 : -30);
      for (let i = 0; i < 6; i++) disc(ctx, fx + Math.cos(i) * 20, -46 + Math.sin(i) * 20, 15, CREAM); disc(ctx, fx, -46, 11, '#d08a3c');
      const hand = to([-gap * 0.3, 640], [-gap * 0.02, 184], shrug);
      arm(ctx, [-gap * 0.86 - 20, 280], [-gap * 0.56, lerp(560, 338, shrug)], hand, { ...TITO, pose: 'open', turn: lerp(-1.2, -0.3, shrug), thumb: -1, s: 0.94 });
    });
  } }],
  // Above her on the stairs, both his arms are full. She sets her plant on top of his load: only his eye comes back.
  stairs: [{ from: 2.6, to: 4.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#e8d0a0'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const steps: Pt[] = [[-w, 420]]; for (let i = -9; i < 10; i++) { const x = i * 130; const y = 150 - i * 76; steps.push([x, y + 76], [x, y]); } steps.push([w, -600], [w, 1400], [-w, 1400]); poly(ctx, steps, '#8f5b3f'); line(ctx, steps.slice(0, -2), 9, DARKWOOD);
      const set = ramp(t, 2.95, 3.45); const let_ = ramp(t, 3.65, 4); const felt = ramp(t, 3.7, 3.95);
      const hx = gap * 0.62; const hy = -56 + set * (1 - ramp(t, 3.45, 3.6)) * 4 + felt * 10;
      bust(ctx, { ...LOOKS.alberto, x: hx, y: hy, face: 1, tip: lerp(0.1, 0.3, felt), eye: felt * -0.7, aside: ramp(t, 3.85, 4.05), worry: lerp(0.1, 0.5, felt), smile: lerp(0.3, -0.1, felt) + ramp(t, 4.4, 4.8) * 0.9, t: 2 });
      // The case on his back.
      const cx = hx - 176; const cy = hy + 100 + felt * 12;
      box(ctx, cx - 112, cy - 4, 210, 232, 18, edgeOf('#8a5a34')); box(ctx, cx - 106, cy + 2, 198, 220, 14, '#8a5a34'); for (const q of [-58, 38]) box(ctx, cx + q, cy + 2, 18, 220, 0, '#4a2c18');
      arm(ctx, [hx - 40, hy + 290], [hx - 10, hy + 410], [cx + 60, cy + 214], { ...LOOKS.alberto, pose: 'fist', turn: Math.PI + 0.3, thumb: 1 });
      const sx = -gap * 1.04;
      bust(ctx, { ...MOVING, x: sx, y: 96, face: 1, tip: lerp(-0.25, -0.05, let_), eye: -0.5, smile: lerp(0.4, 1, let_), worry: lerp(0.3, -0.2, let_), sing: says(t, 4.3, 4.9) * 0.5, t: 2 });
      const at = to([sx + 196, 176], [cx - 16, cy - 56], set); const py = at[1] - Math.sin(set * Math.PI) * 70;
      const [px] = at;
      for (const [dx, dy, r] of [[-44, -76, 0], [-6, -108, 1], [38, -84, 2], [4, -62, 3]] as const) { line(ctx, [[px, py], [px + dx, py + dy]], 7, '#1f5c46'); ctx.fillStyle = GREEN; ctx.beginPath(); ctx.ellipse(px + dx, py + dy, 26, 15, r * 0.9 - 0.6, 0, Math.PI * 2); ctx.fill(); }
      poly(ctx, [[px - 50, py - 6], [px + 50, py - 6], [px + 36, py + 60], [px - 36, py + 60]], '#b5533c'); box(ctx, px - 56, py - 18, 112, 20, 5, '#d5744f');
      const hand = to([px - 42, py + 44], [sx + 60, 640], let_);
      arm(ctx, [sx - 10, 372], [sx + 90, lerp(330, 560, let_)], hand, { ...MOVING, pose: 'palm', turn: lerp(-0.45, 0, let_), thumb: 1, s: 0.84 });
    });
  } }],
  // The same ship between them. His friend's eyes go up to its black funnel, and down: he colours his own blue.
  boat: [{ from: 4.2, to: 6.4, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#a98450'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.04), ({ gap, wide: q }) => {
      const up = ramp(t, 4.4, 4.6) * (1 - ramp(t, 5, 5.2)); const draw = ramp(t, 5.2, 5.5); const sees = ramp(t, 5.55, 5.8);
      bust(ctx, { ...DANIEL, x: -gap, y: -6 + sees * 14, s: 0.9, face: 1, tip: lerp(0.15, 0.6, sees), eye: lerp(-0.3, 0.9, sees), worry: lerp(0, -0.5, sees), smile: lerp(0.5, -0.4, sees), t: 2 });
      bust(ctx, { ...PABLO, x: gap, y: 24, s: 0.9, face: -1, tip: lerp(lerp(0.6, -0.35, up), 0.6, draw), eye: lerp(lerp(0.8, -0.7, up), 0.8, draw), smile: lerp(0.1, 0.8, ramp(t, 5.8, 6.2)), t: 3 });
      const desk = 196; box(ctx, -w, desk, w * 2, 1200, 0, WOOD); box(ctx, -w, desk, w * 2, 9, 0, DARKWOOD);
      const s = lerp(0.9, 1.14, q); boat(ctx, 0, desk - 33 * s, s, SOOT, 1, true);
      // His own paper, the chimney still white.
      const px = gap * 0.34; const py = desk + 18;
      poly(ctx, [[px - 112, py - 10], [px + 112, py - 6], [px + 124, py + 168], [px - 124, py + 164]], '#fffaf0'); line(ctx, [[px - 112, py - 10], [px + 112, py - 6], [px + 124, py + 168], [px - 124, py + 164], [px - 112, py - 10]], 3, edgeOf('#c8b896'));
      const sx = px - 8; const sy = py + 92;
      line(ctx, [[sx - 82, sy], [sx - 60, sy + 42], [sx + 56, sy + 42], [sx + 82, sy - 4], [sx + 46, sy + 4], [sx - 54, sy + 4], [sx - 82, sy]], 6, SOOT);
      box(ctx, sx - 40, sy - 22, 70, 24, 3, SOOT); box(ctx, sx - 35, sy - 17, 60, 16, 2, '#fffaf0');
      const full = ramp(t, 5.45, 6.1); box(ctx, sx - 24, sy - 78, 46, 58, 2, SOOT); box(ctx, sx - 19, sy - 73, 36, 52, 1, '#fffaf0'); box(ctx, sx - 19, sy - 21 - 52 * full, 36, 52 * full, 1, BLUE);
      const scrub = Math.sin(t * 24) * 8 * draw * (1 - ramp(t, 6, 6.2));
      const point: Pt = to([sx + 128, sy - 14], [sx + scrub, sy - 52], draw);
      const grip: Pt = [point[0] + 46, point[1] - 30];
      line(ctx, [[point[0] + 8, point[1] - 5], [point[0] + 96, point[1] - 62]], 24, CREAM); line(ctx, [[point[0] + 8, point[1] - 5], [point[0] + 96, point[1] - 62]], 17, BLUE); disc(ctx, point[0] + 5, point[1] - 3, 7, BLUE);
      arm(ctx, [gap + 40, 180], [Math.min(gap + 30, grip[0] + 130), desk + 112], grip, { ...PABLO, pose: 'pinch', turn: Math.PI - 0.35, thumb: -1, s: 0.72 });
    });
  } }],
  // The child holds the fourth screw up between their eyes. Her grandmother looks away.
  build: [{ from: 5.5, to: 7.05, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#8d7358'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      // The lamp over the table, and behind them the dark of the evening.
      disc(ctx, 0, -150, 34, LAMP); poly(ctx, [[-30, -232], [30, -232], [112, -154], [-112, -154]], GREEN); line(ctx, [[0, top(v)], [0, -232]], 6, CORD);
      const up = ramp(t, 5.6, 6); const away = ramp(t, 6.15, 6.4); const back = ramp(t, 6.65, 6.85);
      const at = to([-gap * 0.3, 270], [gap * 0.02, -2], up);
      bust(ctx, { ...LOOKS.old, x: gap * 1.04, y: -40, face: -1, tip: lerp(0.15, -0.2, away), eye: lerp(0.3, -0.8, away) + back * 0.9, aside: away * (1 - back), worry: lerp(0.3, 0.6, away) * (1 - back), smile: lerp(-0.1, 0.9, back), t: 2 });
      bust(ctx, { ...LOOKS.martina, grown: 0.4, x: -gap * 0.98, y: 82, s: 0.86, face: 1, tip: -0.35, eye: -0.6, worry: -0.2, smile: lerp(0.2, 0.9, up), sing: says(t, 6.2, 7) * 0.6, t: 3 });
      const desk = 300; box(ctx, -w, desk, w * 2, 1200, 0, WOOD); box(ctx, -w, desk, w * 2, 9, 0, DARKWOOD);
      arm(ctx, [-gap * 0.98 - 6, 300], [-gap * 0.5, 320], [at[0] - 30, at[1] + 26], { ...LOOKS.martina, pose: 'pinch', turn: -0.6, thumb: -1, s: 0.8 });
      // Seen from the side, so that it is a screw and not a coin.
      {
        const [x, y] = [at[0] + 6, at[1]]; const shank: Pt[] = [[x - 12, y - 30], [x + 12, y - 30], [x + 11, y + 34], [x, y + 56], [x - 11, y + 34]];
        line(ctx, [...shank, shank[0]!], 9, CORD); poly(ctx, shank, BRASS); for (let i = 0; i < 5; i++) line(ctx, [[x - 17, y - 10 + i * 13], [x + 17, y - 19 + i * 13]], 6, CORD);
        box(ctx, x - 34, y - 58, 68, 30, 12, CORD); box(ctx, x - 29, y - 53, 58, 20, 8, BRASS); box(ctx, x - 6, y - 58, 12, 17, 2, CORD);
      }
      // Her empty purse, still in her hand.
      const px = gap * 0.6; ctx.fillStyle = RED; ctx.beginPath(); ctx.ellipse(px - 30, desk - 24, 62, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = CREAM; ctx.lineWidth = 9; ctx.stroke(); line(ctx, [[px - 86, desk - 46], [px + 26, desk - 46]], 8, CORD);
      arm(ctx, [gap * 1.04 + 20, 270], [gap * 0.98, 330], [px - 2, desk - 26], { ...LOOKS.old, pose: 'fist', turn: Math.PI + 0.2, thumb: 1, s: 0.86 });
    });
  } }],
};
