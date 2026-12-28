import { MARGIN, lerp, ramp, type Close, type Pt, type View } from './engine';
import { fill, near } from './closeup';
import { blend } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';
import { INK, LOOKS, MID, ROCK, SNOW, WOOD, YELLOW, butter, cup, stone } from './edna-props';

const top = (v: View) => -v.hh - MARGIN;
const wide = (v: View) => v.hw + MARGIN;
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const says = (t: number, a: number, b: number) => (t > a && t < b ? 0.12 + 0.42 * Math.abs(Math.sin((t - a) * 8)) : 0);
const edgeOf = (c: string) => blend(c, '#1a0a10', 0.62);
/** The library book that stays out for thirty-six years and seven months: dark blue, the same in both cuts. */
function book(ctx: Ctx, x: number, y: number, tilt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  box(ctx, -58, -78, 116, 156, 6, SNOW); box(ctx, -53, -73, 106, 146, 4, '#38457e'); box(ctx, -37, -73, 8, 146, 0, INK); box(ctx, -12, -46, 52, 34, 3, SNOW); box(ctx, -4, -36, 36, 4, 0, INK); box(ctx, -4, -26, 26, 4, 0, INK);
  ctx.restore();
}
/** The wall of the library van: shelves of spines, one place empty. */
function shelves(ctx: Ctx, v: View) {
  const w = wide(v); fill(ctx, v, '#5a5f88');
  for (const y of [-190, -30, 130]) {
    for (let i = -16; i < 17; i++) { const h = 96 + ((i * 37 + y * 7) % 29 + 29) % 29; box(ctx, i * 46, y - h, 38, h, 2, ['#38457e', '#929bcb', '#232c56', '#c9c4d2'][((i * 5 + y / 160) % 4 + 4) % 4]!); }
    box(ctx, -w, y, w * 2, 16, 0, INK);
  }
}

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const EDNA_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // Everybody's arm is up. The child looks, and begins to put hers up too; her grandmother, not looking, hands her the cup to hold.
  vote: [{ from: 2.7, to: 4.999, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#8791b6'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (const x of [-430, -30, 370]) { box(ctx, x - 62, -520, 124, 330, 62, SNOW); box(ctx, x - 48, -506, 96, 300, 48, '#a9b0d8'); box(ctx, x - 4, -520, 8, 330, 0, INK); }
      // The neighbours' arms, behind: sleeves and open hands.
      for (let i = -6; i <= 6; i++) { const x = i * 104 + 30; const y = -70 - ((i * i * 29) % 90); const c = ['#38457e', '#232c56', '#5a4a68'][(i + 9) % 3]!; poly(ctx, [[x - 28, 700], [x - 15, y], [x + 17, y], [x + 34, 700]], c); disc(ctx, x + 1, y - 18, 19, '#eecbb0'); for (const q of [-13, -4, 5, 13]) box(ctx, x + q - 3, y - 50, 7, 30, 4, '#eecbb0'); }
      const copy = ramp(t, 2.8, 3.3); const offer = ramp(t, 3.35, 3.9); const taken = ramp(t, 4.0, 4.4); const look = ramp(t, 3.45, 3.7);
      const nx = gap * 1.04; const ex = -gap * 1.04;
      bust(ctx, { ...LOOKS.nan, x: nx, y: -58, face: -1, tip: lerp(-0.05, 0.22, taken), eye: taken * 0.8, worry: -0.6, smile: lerp(-0.45, 0.05, ramp(t, 4.4, 4.8)), t: 2 });
      bust(ctx, { ...LOOKS.child, grown: 0.5, x: ex, y: 88, face: 1, tip: lerp(lerp(-0.2, -0.55, copy), 0.2, look), eye: lerp(lerp(0, -0.7, copy), 0.6, look) - ramp(t, 4.5, 4.8) * 1.1, worry: lerp(0.5, 0, taken), smile: lerp(-0.1, 0.5, ramp(t, 4.45, 4.85)), t: 3 });
      // The knot of her black scarf, so that it does not read as black hair.
      disc(ctx, nx + 112, 2, 24, INK); poly(ctx, [[nx + 112, 10], [nx + 152, 72], [nx + 118, 84], [nx + 94, 14]], INK);
      const at = to([nx - 190, 190], [ex + 236, 224], ramp(t, 3.35, 4.2));
      const c: Pt = to([nx - 60, 500], at, offer);
      // Her hand starts up like all the others, and comes down to the cup.
      const hand = to(to([ex + 150, 300], [ex + 168, -34], copy), [c[0] - 42, c[1] + 20], ramp(t, 3.7, 4.2));
      arm(ctx, [ex + 30, 350], [ex + 120, lerp(420, 310, copy * (1 - ramp(t, 3.7, 4.2)))], hand, { ...LOOKS.child, pose: 'open', turn: lerp(lerp(0, -1.25, copy), -0.1, ramp(t, 3.7, 4.2)), thumb: -1, s: 0.72 });
      ctx.save(); ctx.translate(...c); ctx.scale(3.4, 3.4); cup(ctx, 0, 0); ctx.restore();
      arm(ctx, [nx - 40, 300], [nx - 110, 370], [c[0] + 66, c[1] - 14], { ...LOOKS.nan, pose: 'pinch', turn: Math.PI + 0.12, thumb: -1, s: 0.82 });
    });
  } }],
  // The front door and the rock. Her brother sets the butter on the stone, looks at her and is pleased; she looks from it to him.
  rock: [{ from: 6.65, to: 8.05, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#929bcb'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      stone(ctx, -gap * 0.58, top(v), gap * 0.58, 900);
      for (const q of [-1, 1]) box(ctx, q * gap * 0.58 - 14, top(v), 28, 2000, 0, SNOW);
      const set = ramp(t, 6.7, 7.0); const pleased = ramp(t, 7.05, 7.3); const sees = ramp(t, 7.4, 7.6); const b = ramp(t, 7.55, 7.85);
      const x = -gap * 1.04; const tx = gap * 1.06;
      bust(ctx, { ...LOOKS.wince, x: x + set * 18, y: 4, face: 1, tip: lerp(0.45, -0.15, pleased), eye: lerp(0.6, 0, pleased), sing: says(t, 7.25, 7.75), smile: lerp(0, 1, pleased), t: 2 });
      bust(ctx, { ...LOOKS.teen, x: tx - b * 8, y: 24, face: -1, tip: lerp(0.3, 0, sees), eye: lerp(0.75, -0.1, sees), worry: lerp(0.4, 0, b), smile: lerp(0, 1, b), shut: t > 7.9 ? 1 : 0, sing: says(t, 7.7, 8.05) * 0.6, t: 3 });
      // A ledge of stone, and the butter on it.
      const ledge = 248;
      poly(ctx, [[-110, ledge], [118, ledge], [96, ledge + 40], [-80, ledge + 48]], '#8f8bb0'); box(ctx, -110, ledge - 5, 228, 9, 2, SNOW);
      const at = to([x + 232, 222], [2, ledge - 3], set);
      butter(ctx, at[0], at[1], 2.6);
      const hand: Pt = to([at[0] - 46, at[1] - 24], [x + 230, 330], ramp(t, 7.15, 7.55));
      arm(ctx, [x + 40, 300], [x + 140, 350], hand, { ...LOOKS.wince, pose: 'pinch', turn: lerp(0.5, 0.1, ramp(t, 7.15, 7.55)), thumb: -1, s: 0.82 });
    });
  } }],
  // The door is open on the rock. She takes a flower from her own bunch and puts it on him.
  wedding: [{ from: 3.4, to: 5.1, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#5a5f88'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      box(ctx, gap * 0.46, top(v), 34, 2000, 0, SNOW); stone(ctx, gap * 0.46 + 34, top(v), w, 900);
      const laugh = ramp(t, 3.75, 3.95); const meet = ramp(t, 4.0, 4.2); const put = ramp(t, 4.2, 4.6);
      const gx = -gap * 0.98; const bx = gap * 0.78;
      // Both look at the rock; then at each other.
      bust(ctx, { ...LOOKS.groom, x: gx, y: -52, face: 1, tip: lerp(-0.05, 0.55, put), eye: lerp(lerp(-0.1, 0.1, meet), 0.85, put), worry: lerp(0.5, 0, meet), smile: lerp(-0.2, 1, ramp(t, 4.45, 4.75)), t: 2 });
      const side = t < 3.95 ? 1 : -1;
      bust(ctx, { ...LOOKS.bride, x: bx, y: 30, face: side as 1 | -1, tip: lerp(0, 0.1, put), eye: lerp(0, -0.35, meet), smile: lerp(0, 1, laugh), shut: t > 3.8 && t < 3.98 ? 1 : 0, sing: says(t, 3.8, 4.1), t: 3 });
      // The bunch, held low.
      const bunch: Pt = [bx - 70, 262];
      for (let i = 0; i < 7; i++) { const q: Pt = [bunch[0] + Math.cos(i * 0.9) * 40, bunch[1] - 26 + Math.sin(i * 1.7) * 18]; disc(ctx, q[0], q[1], 19, INK); disc(ctx, q[0], q[1], 16, i % 2 ? YELLOW : MID); disc(ctx, q[0], q[1], 5, INK); }
      poly(ctx, [[bunch[0] - 34, bunch[1] - 8], [bunch[0] + 34, bunch[1] - 8], [bunch[0] + 8, bunch[1] + 66], [bunch[0] - 8, bunch[1] + 66]], '#38457e');
      arm(ctx, [bx + 40, 320], [bx + 30, 420], [bunch[0] + 16, bunch[1] + 36], { ...LOOKS.bride, pose: 'fist', turn: Math.PI + 0.15, thumb: -1, s: 0.78 });
      // The one flower: from the bunch to his coat.
      const at = to([bunch[0] - 20, bunch[1] - 46], [gx + 106, 222], put); const y = at[1] - Math.sin(put * Math.PI) * 60;
      disc(ctx, at[0], y, 30, INK); disc(ctx, at[0], y, 26, SNOW); disc(ctx, at[0], y, 9, YELLOW);
      if (t > 3.95) arm(ctx, [bx - 20, 340], [bx - 100, 390], [at[0] + 46, y + 20], { ...LOOKS.bride, pose: 'pinch', turn: Math.PI + 0.45, thumb: -1, s: 0.76 });
    });
  } }],
  // Two weeks more: she stamps the card, twice, and pushes the book back. The other woman looks at the card, then at her, and takes it.
  weeks: [{ from: 2.1, to: 3.85, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#5a5f88'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      // Her side is the van, with its shelves; the other stands outside under the sky.
      box(ctx, -w, top(v), w - 20, 2000, 0, SNOW); box(ctx, -w, -360, w - 56, 560, 8, '#232c56');
      for (const y of [-190, -30]) { for (let i = -12; i < 0; i++) { const h = 100 + ((i * 31 + y) % 27 + 27) % 27; box(ctx, i * 46 - 36, y - h, 37, h, 2, ['#38457e', '#929bcb', '#c9c4d2'][((i % 3) + 3) % 3]!); } box(ctx, -w, y, w - 56, 14, 0, INK); }
      const look = ramp(t, 2.7, 2.9); const up = ramp(t, 3.3, 3.5); const push = ramp(t, 3.05, 3.4); const take = ramp(t, 3.45, 3.75);
      const ex = -gap * 1.04; const dx = gap * 1.04;
      bust(ctx, { ...LOOKS.edna, x: ex + push * 16, y: -36, face: 1, tip: lerp(0.4, 0, up), eye: lerp(0.7, 0, up), smile: up * 0.35, sing: says(t, 3.35, 3.85) * 0.6, t: 2 });
      bust(ctx, { ...LOOKS.dorothy, hair: '#8d8580', x: dx, y: 26, face: -1, tip: lerp(lerp(0.1, 0.4, look), -0.05, up), eye: lerp(lerp(0, 0.8, look), 0, up), worry: 0.8, smile: -0.5, shut: t > 3.55 && t < 3.68 ? 1 : 0, t: 3 });
      const desk = 222;
      box(ctx, -w, desk, w * 2, 1200, 0, '#5d5470'); box(ctx, -w, desk - 4, w * 2, 16, 0, WOOD);
      // The card on the counter, a stamp at each knock.
      box(ctx, -168, desk + 6, 190, 70, 4, edgeOf('#c8b896')); box(ctx, -164, desk + 10, 182, 62, 3, SNOW); for (const q of [26, 44, 60]) box(ctx, -152, desk + q, 158, 3, 0, MID);
      if (t >= 2.9) { box(ctx, -138, desk + 20, 56, 30, 3, '#38457e'); box(ctx, -128, desk + 29, 36, 4, 0, SNOW); box(ctx, -128, desk + 38, 24, 4, 0, SNOW); }
      const b = to(to([46, desk - 62], [dx - 210, desk - 66], push), [dx - 156, 156], take);
      book(ctx, b[0], b[1], lerp(-0.06, 0.12, take));
      // Stamp, then the same hand to the book.
      const lift = 1 - ramp(t, 2.75, 2.9) * (1 - ramp(t, 2.95, 3.05)); const move = ramp(t, 2.98, 3.12);
      const stamp: Pt = [-112, desk + 26 - lift * 74];
      const hand = to(stamp, [b[0] - 56, b[1] + 30], move);
      const rest = to(hand, [ex + 76, 256], ramp(t, 3.45, 3.8));
      if (t < 3.02) { box(ctx, rest[0] - 34, rest[1] - 10, 68, 42, 6, SNOW); box(ctx, rest[0] - 29, rest[1] - 5, 58, 32, 4, INK); box(ctx, rest[0] - 13, rest[1] - 42, 26, 40, 8, SNOW); box(ctx, rest[0] - 9, rest[1] - 38, 18, 36, 6, INK); }
      arm(ctx, [ex + 10, 250], [ex + 70, 282], [rest[0] - (move > 0.5 ? 0 : 4), rest[1] - (move > 0.5 ? 0 : 32)], { ...LOOKS.edna, pose: 'pinch', turn: -0.1, thumb: -1, s: 0.8 });
      if (t > 3.3) arm(ctx, [dx - 10, 260], [dx - 70, 280], to([dx - 110, 420], [b[0] + 46, b[1] + 34], ramp(t, 3.3, 3.55)), { ...LOOKS.dorothy, pose: 'pinch', turn: Math.PI + 0.35, thumb: -1, s: 0.8 });
    });
  } }],
  // Over her shoulder, thirty-six years on. The book comes back; her fingers stay on it a moment longer than they need to.
  back: [{ from: 1.95, to: 3.999, draw: (ctx, t, k, v) => {
    shelves(ctx, v);
    stage(ctx, v, near(k, 1, 1.04), ({ gap, wide: w }) => {
      const give = ramp(t, 2.15, 2.75); const hold = ramp(t, 2.75, 3.05); const go = ramp(t, 3.4, 3.75); const up = ramp(t, 3.2, 3.45);
      const ex = -gap * 0.72; const dx = gap * 1.06;
      bust(ctx, { ...LOOKS.late, x: ex - go * 14, y: -30, s: 1.04, face: 1, tip: lerp(lerp(0, 0.35, give), -0.02, up), eye: lerp(lerp(0, 0.8, give), 0.1, up), smile: lerp(0, 0.8, up), worry: 0.2, t: 2 });
      const b: Pt = to(to([dx - 90, 300], [ex + 290, 188], give), [ex + 232, 208], go);
      book(ctx, b[0], b[1], lerp(0.3, -0.08, give));
      arm(ctx, [ex + 10, 330], [ex + 90, 420], to([ex + 80, 620], [b[0] - 54, b[1] + 30], hold), { ...LOOKS.late, pose: 'pinch', turn: -0.2, thumb: -1, s: 0.82 });
      const fingers = to([b[0] + 56, b[1] + 16], [dx - 30, 420], ramp(t, 3.5, 3.95));
      arm(ctx, [dx - 20, 330], [dx - 90, 390], fingers, { ...LOOKS.dorothyOld, pose: 'pinch', turn: Math.PI + 0.25, thumb: -1, s: 0.86 });
      // Dorothy from behind, near us: her grey knot and the arm of her glasses.
      const x = lerp(dx + 92, dx + 40, w); const y = 70; const s = 1.34;
      nape(ctx, { ...LOOKS.dorothyOld, hair: '#8f8bb0', x, y, s, face: -1, tilt: lerp(0, -0.08, up) });
      ctx.save(); ctx.translate(x, y); ctx.scale(-s, s);
      ctx.fillStyle = '#8f8bb0'; ctx.beginPath(); ctx.ellipse(-6, -96, 46, 36, 0, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.ellipse(-6, -96, 24, 17, 0.3, 0, 5); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(90, 8); ctx.lineTo(76, 2); ctx.stroke();
      ctx.restore();
    });
  } }],
  // She says it to his back. He goes on stirring; the spoon stops; only his eye comes round. Then it goes on.
  moss: [{ from: 5.1, to: 6.799, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#929bcb'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (let r = 0; r < 9; r++) for (let i = -9; i < 10; i++) { const x = i * 130 + (r % 2) * 65; const y = -460 + r * 96; box(ctx, x - 4, y - 14, 8, 28, 0, '#4a5590'); box(ctx, x - 14, y - 4, 28, 8, 0, '#4a5590'); }
      // The open door with the rock in it, behind her.
      box(ctx, gap * 0.5 - 26, -400, 340, 900, 0, SNOW); stone(ctx, gap * 0.5, -374, gap * 0.5 + 288, 500, 1);
      const heard = ramp(t, 5.55, 5.75); const again = ramp(t, 6.35, 6.5);
      const rx = -gap * 0.9; const ex = gap * 0.92;
      // Her pillows, and she on them.
      box(ctx, ex - 40, 40, 300, 700, 90, SNOW);
      bust(ctx, { ...LOOKS.old, x: ex + 12, y: 66, face: -1, tilt: 0.14, tip: lerp(0, -0.12, ramp(t, 5.2, 5.5)), eye: -0.1, worry: -0.2, smile: ramp(t, 6.3, 6.6) * 0.7 + 0.15, sing: says(t, 5.15, 6.15) * 0.8, t: 3 });
      box(ctx, rx + 190, 274, w, 900, 46, '#38457e'); for (let q = rx + 250; q < w; q += 130) box(ctx, q, 276, 34, 900, 0, YELLOW); box(ctx, rx + 190, 262, w, 26, 12, SNOW);
      // His back half to her.
      bust(ctx, { ...LOOKS.renLate, head: 'grey', look: { ...LOOKS.ren.look, lines: 1 }, x: rx - heard * 6, y: -46, face: -1, tip: lerp(0.45, 0.2, heard) + again * 0.25, aside: heard * (1 - again), eye: lerp(0.8, -0.1, heard) + again * 0.9, worry: heard * 0.7, smile: -0.4, t: 2 });
      const stir = t < 5.6 ? Math.sin(t * 9) : again ? Math.sin((t - 6.35) * 15) : Math.sin(5.6 * 9);
      const c: Pt = [rx - 118, 282];
      ctx.save(); ctx.translate(...c); ctx.scale(3, 3); cup(ctx, 0, 0); ctx.restore();
      const spoon: Pt = [c[0] + stir * 30, c[1] - 142];
      ctx.strokeStyle = ROCK; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(c[0] + stir * 14, c[1] - 44); ctx.lineTo(...spoon); ctx.stroke(); ctx.strokeStyle = SNOW; ctx.lineWidth = 8; ctx.stroke();
      arm(ctx, [rx + 40, 300], [rx + 20, 400], [spoon[0] + 2, spoon[1] + 8], { ...LOOKS.renLate, pose: 'pinch', turn: Math.PI + 0.6, thumb: -1, s: 0.82 });
    });
  } }],
};
