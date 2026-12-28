import { MARGIN, clear, lerp, rand, ramp, type Close, type Pt, type View } from './engine';
import { fill, near } from './closeup';
import { blend } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, stage } from './two';
import { figure } from './minjun-props';
import { CORAL, CREAM, DARKWOOD, HALL, INK, LOOKS, SEA, TEAL, WOOD, crown, extra, hammer, hand, roll } from './gilson-props';

const top = (v: View) => -v.hh - MARGIN;
const wide = (v: View) => v.hw + MARGIN;
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const says = (t: number, a: number, b: number) => (t > a && t < b ? 0.12 + 0.42 * Math.abs(Math.sin((t - a) * 9)) : 0);
const edgeOf = (c: string) => blend(c, '#1a0a10', 0.62);
const coin = (ctx: Ctx, x: number, y: number) => { disc(ctx, x, y, 27, edgeOf('#f6c945')); disc(ctx, x, y, 24, '#f6c945'); disc(ctx, x, y, 18, '#c98a1e'); disc(ctx, x, y, 14.5, '#f6c945'); };

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const GILSON_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // His father, still shouting, lays one more roll on a customer's shoulder. She makes room with her head, and laughs.
  born: [{ from: 2.05, to: 3.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#2d5f74'); const w = wide(v); const n = Math.ceil(w / 90);
    for (let i = -n; i <= n; i++) { ctx.fillStyle = i % 2 ? CREAM : CORAL; ctx.beginPath(); ctx.moveTo(i * 90 - 45, top(v)); ctx.lineTo(i * 90 + 45, top(v)); ctx.lineTo(i * 90 + 45, -300); ctx.arc(i * 90, -300, 45, 0, Math.PI); ctx.fill(); }
    stage(ctx, v, near(k, 1, 1.04), ({ gap }) => {
      const lay = ramp(t, 2.15, 2.62); const laid = ramp(t, 2.6, 2.9);
      const fx = -gap * 1.04; const bx = gap * 1.02;
      bust(ctx, { ...LOOKS.father, x: fx + lay * 26, y: -54, face: 1, tip: lerp(-0.3, 0.05, lay), eye: lerp(-0.5, 0.2, lay), sing: says(t, 2.05, 3.9), smile: 1, t: 2 });
      bust(ctx, { ...extra(1), x: bx + laid * 14, y: 36 + laid * 16, face: -1, tip: lerp(0, -0.25, laid), tilt: -laid * 0.14, eye: lerp(-0.6, 0, ramp(t, 3.05, 3.35)), shut: t > 2.66 && t < 2.92 ? 1 : 0, smile: lerp(0.1, 1, ramp(t, 2.95, 3.35)), t: 3 });
      // The roll from his arms to her shoulder, behind her cheek.
      const from: Pt = [-gap * 0.2, 330]; const on: Pt = [bx + 70, 196 + laid * 16]; const at = to(from, on, lay);
      const y = at[1] - Math.sin(lay * Math.PI) * 30;
      ctx.save(); ctx.translate(at[0], y); ctx.rotate(lerp(-0.4, -0.1, lay)); ctx.scale(1.7, 1.7); roll(ctx, 0, 0, 0, '#f6c453'); ctx.restore();
      const hold: Pt = [at[0] - 130, y + 60 - lay * 8];
      arm(ctx, [fx + 40, 330], [fx + 190, 350], hold, { ...LOOKS.father, pose: 'palm', turn: -0.2, thumb: -1, s: 0.9 });
    });
  } }],
  // He lowers a crown onto her head. Her eyes go up after it.
  crowns: [{ from: 2.95, to: 4.5, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#e9d6b2'); const w = wide(v); box(ctx, -w, 250, w * 2, 1400, 0, '#a7c0a4');
    for (let i = -6; i <= 6; i++) { box(ctx, i * 230 - 60, -330, 120, 240, 4, '#6fa3a3'); box(ctx, i * 230 - 4, -330, 8, 240, 0, '#e9d6b2'); }
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const down = ramp(t, 3.05, 3.6); const on = ramp(t, 3.6, 3.75); const glad = ramp(t, 3.85, 4.2);
      const x = -gap * 1.02; const bx = gap * 0.9; const by = 62 + on * 10;
      bust(ctx, { ...LOOKS.teen, x: x + down * 12, y: -40, face: 1, tip: lerp(0, 0.3, down), eye: 0.5, sing: says(t, 3.65, 4.5), smile: 1, t: 2 });
      bust(ctx, { ...extra(3), x: bx, y: by, face: -1, tip: lerp(lerp(0, -0.45, down), 0.05, glad), eye: lerp(lerp(0.1, -1, down), 0, glad), worry: lerp(0.5 * down, 0, glad), smile: lerp(-0.1, 1, glad), t: 3 });
      const at = to([-gap * 0.14, -40], [bx + 8, by - 112], down); const y = at[1] - Math.sin(down * Math.PI) * 120;
      crown(ctx, at[0], y, 190, lerp(-0.35, 0.08, down));
      const hold: Pt = to([at[0] - 80, y - 12], [x + 210, 330], ramp(t, 3.8, 4.25));
      arm(ctx, [x + 40, 300], [x + 170, lerp(230, 440, ramp(t, 3.8, 4.25))], hold, { ...LOOKS.teen, pose: 'pinch', turn: lerp(-0.25, 0.2, ramp(t, 3.8, 4.25)), thumb: -1, s: 0.82 });
    });
  } }],
  // The sea is behind them. The buyer looks at it a long while, then lays his coins in the seller's hand.
  sea: [{ from: 4.8, to: 7, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#9fd6da'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.04), ({ gap }) => {
      box(ctx, -w, 40, w * 2, 180, 0, SEA); for (let i = 0; i < 26; i++) box(ctx, -w + rand(i) * w * 2, 60 + rand(i + 30) * 140 + Math.sin(t * 2 + i) * 3, 60, 6, 3, '#d3f1ea');
      box(ctx, -w, 214, w * 2, 16, 0, '#fff8ea'); box(ctx, -w, 228, w * 2, 1400, 0, '#efcd93');
      const look = ramp(t, 4.9, 5.2) * (1 - ramp(t, 5.55, 5.8)); const pay = ramp(t, 5.75, 6.2); const got = ramp(t, 6.3, 6.55);
      const x = -gap * 1.02; const bx = gap * 1.04;
      bust(ctx, { ...LOOKS.young, x, y: -48 + got * 14, face: 1, tip: got * 0.4, eye: lerp(0.1, 0.8, got), sing: says(t, 4.8, 5.7) + says(t, 6.45, 7), smile: 1, t: 2 });
      bust(ctx, { ...LOOKS.toribio, x: bx - pay * 20, y: 16, face: -1, tip: lerp(lerp(0, -0.25, look), 0.25, pay), eye: lerp(lerp(0.1, -0.2, look), 0.6, pay), worry: lerp(-0.5 * look, 0.1, pay), smile: lerp(-0.4, 0.6, ramp(t, 6.4, 6.8)), t: 3 });
      const palmAt: Pt = [-gap * 0.14, 228 + got * 8];
      arm(ctx, [x + 40, 330], [x + 120, 370], palmAt, { ...LOOKS.young, pose: 'open', turn: -0.12, thumb: -1, s: 0.86 });
      // Coins already paid lie in the palm; the next comes down in his fingers.
      const give: Pt = to([bx - 150, 300], [palmAt[0] + 14, palmAt[1] - 92], pay);
      const back = to(give, [bx - 130, 260], ramp(t, 6.45, 6.85));
      coin(ctx, palmAt[0] - 38, palmAt[1] - 14); if (got > 0) coin(ctx, palmAt[0] + 4, palmAt[1] - 24);
      arm(ctx, [bx - 40, 300], [bx - 60, 370], back, { ...LOOKS.toribio, pose: 'pinch', turn: Math.PI + 0.45, thumb: -1, s: 0.86 });
      if (got <= 0) coin(ctx, back[0] - 26, back[1] - 6 + ramp(t, 6.2, 6.3) * 40);
    });
  } }],
  // She shows him the true weight on a card. His raised finger comes down to it.
  weight: [{ from: 5.9, to: 8, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#4f8a80'); const w = wide(v); box(ctx, -w, 150, w * 2, 1400, 0, '#8fc0b4'); box(ctx, -w, 140, w * 2, 12, 0, '#cfe8df');
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const sink = ramp(t, 6.1, 6.7); const laugh = ramp(t, 7.35, 7.75);
      const x = -gap * 1.02; const nx = gap * 1.04; const y = lerp(-30, 82, sink);
      bust(ctx, { ...LOOKS.young, x, y, face: 1, tip: lerp(lerp(-0.2, 0.45, sink), -0.35, laugh), eye: lerp(lerp(0, 0.7, sink), -0.3, laugh), worry: lerp(0.6, 0.9, sink) * (1 - laugh), smile: lerp(lerp(0.5, -0.4, sink), 1, laugh), sing: t < 6.1 ? 0.5 : laugh * 0.45, t: 2 });
      bust(ctx, { ...LOOKS.nurse, x: nx, y: -62, face: -1, tip: lerp(0, 0.25, sink), eye: lerp(0.1, 0.6, sink), sing: says(t, 5.9, 6.6), smile: lerp(0, 0.8, laugh), t: 3 });
      const card: Pt = [gap * 0.18, lerp(420, 134, ramp(t, 6.05, 6.5))];
      ctx.save(); ctx.translate(...card); ctx.rotate(-0.05); box(ctx, -96, -54, 192, 108, 9, edgeOf('#b9a98a')); box(ctx, -92, -50, 184, 100, 7, '#fffaf0'); figure(ctx, '3100', 0, 4, 58, CORAL); ctx.restore();
      arm(ctx, [nx - 30, 280], [nx - 70, 330], [card[0] + 98, card[1] + 24], { ...LOOKS.nurse, pose: 'pinch', turn: Math.PI + 0.25, thumb: -1, s: 0.8 });
      // The finger he was bidding with.
      const up: Pt = [x + 250, -90]; const low: Pt = [x + 150, 262]; const hold = to(up, low, sink);
      arm(ctx, [x + 10, lerp(300, 360, sink)], [x + lerp(170, 40, sink), lerp(190, 450, sink)], hold, { ...LOOKS.young, pose: 'point', turn: lerp(-1.35, -0.2, sink), thumb: 1, s: 0.86 });
    });
  } }],
  // He leans over her desk to say it. The hammer comes down under his nose, twice.
  sister: [{ from: 3.3, to: 6.1, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#c9b2dc'); const w = wide(v); for (const x of [-520, -180, 180, 520]) { box(ctx, x - 2, top(v), 4, 260, 0, HALL); disc(ctx, x, top(v) + 270, 24, '#fff2c8'); }
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const bang = Math.max(...[4.2, 5.7].map((s) => ramp(t, s - 0.12, s) * (1 - ramp(t, s + 0.18, s + 0.45))));
      const hit = Math.max(...[4.2, 5.7].map((s) => ramp(t, s, s + 0.14) * (1 - ramp(t, s + 0.4, s + 0.8))));
      const begins = (t > 3.4 && t < 4.2) || (t > 4.9 && t < 5.7);
      const rise = Math.max(ramp(t, 3.35, 3.9) * (1 - ramp(t, 4.2, 4.34)), ramp(t, 4.95, 5.55) * (1 - ramp(t, 5.7, 5.84)));
      const x = -gap * 1.04; const sx = gap * 1.04; const hx = x + rise * 34 - hit * 30; const hy = lerp(56, 2, rise) + hit * 26;
      bust(ctx, { ...LOOKS.late, x: hx, y: hy, face: 1, tip: hit * 0.4 - rise * 0.15, eye: hit * 0.6, shut: hit > 0.5 ? 1 : 0, worry: hit, sing: begins ? 0.25 + 0.5 * Math.abs(Math.sin(t * 11)) : 0, smile: begins ? 0.9 : -0.6, t: 2 });
      bust(ctx, { ...LOOKS.sister, x: sx, y: -66 + bang * 8, face: -1, tip: 0.18 + bang * 0.1, eye: lerp(0.5, 0.1, rise), smile: bang ? 0 : 0.15, t: 3 });
      const desk = 232; box(ctx, -gap * 0.08, desk, w, 1200, 0, WOOD); box(ctx, -gap * 0.08 - 12, desk, w, 20, 5, DARKWOOD);
      // His hand, raised to go on, drops with each blow.
      arm(ctx, [hx, 340], [hx + 100, lerp(400, 310, rise)], to([hx + 150, 380], [hx + 186, 178], rise), { ...LOOKS.late, pose: 'open', turn: lerp(0, -0.9, rise), thumb: -1, s: 0.82 });
      const fist: Pt = to([sx - 170, 112], [sx - 190, 164], bang);
      hammer(ctx, fist[0] - lerp(14, 60, bang), lerp(fist[1] - 62, desk - 36, bang), lerp(0.3, -0.05, bang), 1.25);
      arm(ctx, [sx - 30, 250], [sx - 95, lerp(222, 226, bang)], fist, { ...LOOKS.sister, pose: 'fist', turn: Math.PI + lerp(0.6, -0.1, bang), thumb: -1, s: 0.86 });
      if (hit > 0.2) { ctx.strokeStyle = clear(CREAM, hit); ctx.lineWidth = 8; const cx = sx - 250; for (let i = 0; i < 4; i++) { const g = -2.9 + i * 0.5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(g) * 60, desk - 26 + Math.sin(g) * 54); ctx.lineTo(cx + Math.cos(g) * 100, desk - 26 + Math.sin(g) * 90); ctx.stroke(); } }
    });
  } }],
  // With no voice he lifts the board to the nurse. She bends to read it, word and face.
  board: [{ from: 4.6, to: 6.9, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#4f8a80'); const w = wide(v); box(ctx, -w, 160, w * 2, 1400, 0, '#3f6f6a');
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const up = ramp(t, 4.75, 5.3); const reads = ramp(t, 5.15, 5.6); const smiles = ramp(t, 5.9, 6.35);
      const x = -gap * 1.02; const nx = gap * 1.06;
      // Propped on white: the back of the bed.
      box(ctx, x - 250, -20, 150, 900, 40, '#ffffff');
      bust(ctx, { ...LOOKS.old, robe: '#bfe0da', trim: '#ffffff', x: x + up * 14, y: 14, face: 1, tip: lerp(0.45, -0.15, up), eye: lerp(0.7, -0.1, up), worry: lerp(0, 0.5, up) * (1 - smiles), smile: lerp(-0.2, 0.7, smiles), t: 2 });
      bust(ctx, { ...LOOKS.nurse, x: nx - reads * 30 + smiles * 14, y: lerp(-76, -34, reads) - smiles * 20, face: -1, tip: lerp(0, 0.45, reads) - smiles * 0.4, eye: lerp(0, 0.9, reads) - smiles * 0.8, smile: lerp(0.1, 1, smiles), sing: says(t, 6.3, 6.9) * 0.5, t: 3 });
      const at = to([-gap * 0.1, 330], [gap * 0.02, 178], up); const tap = Math.max(0, Math.sin((t - 6.35) * 14)) * ramp(t, 6.35, 6.45) * 10;
      ctx.save(); ctx.translate(...at); ctx.rotate(-0.06); box(ctx, -114, -72, 228, 144, 8, '#5f6f77'); box(ctx, -104, -62, 208, 124, 4, '#ffffff'); hand(ctx, 'Quanto?', 0, 17, 52, INK); ctx.restore();
      arm(ctx, [x + 20, 340], [x + 100, 390], [at[0] - 112 + tap * 0.4, at[1] + 40 - tap], { ...LOOKS.old, robe: '#bfe0da', trim: TEAL, pose: 'pinch', turn: -0.2, thumb: -1, s: 0.82 });
    });
  } }],
};
