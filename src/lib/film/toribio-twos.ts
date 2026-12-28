import { MARGIN, lerp, ramp, type Close, type Pt, type View } from './engine';
import { fill, near } from './closeup';
import { blend } from './figures';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';
import { BLUE, DAY, GREEN, INK, LOOKS, PALE, SNOW } from './toribio-props';

const top = (v: View) => -v.hh - MARGIN;
const wide = (v: View) => v.hw + MARGIN;
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const line = (ctx: Ctx, pts: readonly Pt[], w: number, c: string) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); };
/** The number card of the auction, on whose back the sea was written down. */
function card(ctx: Ctx, x: number, y: number, tilt: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  box(ctx, -66, -44, 132, 88, 6, INK); box(ctx, -60, -38, 120, 76, 3, SNOW);
  for (const [q, w] of [[-24, 74], [-4, 92], [16, 60]] as const) box(ctx, -46, q, w, 9, 3, INK);
  ctx.restore();
}
/** Four years of wages. */
function envelope(ctx: Ctx, x: number, y: number, tilt: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  box(ctx, -76, -50, 152, 100, 6, INK); box(ctx, -70, -44, 140, 88, 3, SNOW); poly(ctx, [[-70, -44], [0, 6], [70, -44]], PALE); line(ctx, [[-70, -44], [0, 6], [70, -44]], 5, INK);
  ctx.restore();
}

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const TORIBIO_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // Through the window of the bus. She puts the fare into his father's hand, and his fingers do not close at once.
  leave: [{ from: 3.9, to: 6.2, draw: (ctx, t, k, v) => {
    fill(ctx, v, DAY); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      box(ctx, -w, 30, w * 2, 1100, 0, BLUE); for (let i = 0; i < 14; i++) box(ctx, -w + ((i * 173 + t * 40) % (w * 2)), 52 + (i % 5) * 34, 70, 7, 3, SNOW);
      const give = ramp(t, 4.25, 4.95); const got = ramp(t, 4.95, 5.05); const shut = ramp(t, 5.45, 5.75);
      const fx = -gap * 1.04; const mx = gap * 1.1; const edge = -6;
      // The bus, and the lit window she sits in.
      box(ctx, edge - 22, -300, w + 300, 1400, 36, INK); box(ctx, edge - 8, -286, w + 300, 1400, 26, GREEN);
      box(ctx, edge + 18, -250, w + 300, 442, 24, INK); box(ctx, edge + 30, -238, w + 300, 418, 16, '#ffe9b0');
      ctx.save(); ctx.beginPath(); ctx.rect(edge + 30, -238, w + 300, 418); ctx.clip();
      // The blue bundle behind her.
      disc(ctx, mx + 170, 142, 78, BLUE); poly(ctx, [[mx + 148, 76], [mx + 112, 14], [mx + 170, 52], [mx + 226, 10], [mx + 192, 76]], BLUE); line(ctx, [[mx + 140, 76], [mx + 200, 76]], 11, SNOW);
      bust(ctx, { ...LOOKS.mother, x: mx, y: -40, face: -1, tip: lerp(0.1, 0.3, give) - shut * 0.2, eye: lerp(0.7, -0.1, shut), worry: 0.5, smile: lerp(0, 0.35, shut), t: 2 });
      ctx.restore();
      box(ctx, edge - 8, 180, w + 300, 1000, 0, GREEN); box(ctx, edge - 8, 180, w + 300, 14, 0, INK); box(ctx, edge - 8, 330, w + 300, 34, 0, INK);
      bust(ctx, { ...LOOKS.father, x: fx, y: -62, face: 1, tip: lerp(0.4, 0.05, shut), eye: lerp(0.8, 0, shut), worry: shut * 0.6, smile: -0.3, t: 3 });
      const palm: Pt = [-52, 222];
      arm(ctx, [fx + 40, 300], [fx + 100, 370], [palm[0], palm[1] + 14 - shut * 16], { ...LOOKS.father, pose: t > 5.6 ? 'fist' : 'palm', turn: -0.2, thumb: -1, s: 0.86 });
      const hold = to([mx - 180, 150], [palm[0] + 34, palm[1] - 22], give);
      const coin = to(hold, [palm[0] + 8, palm[1] - 18], got);
      if (t < 5.6) { disc(ctx, coin[0], coin[1], 28, INK); disc(ctx, coin[0], coin[1], 21, SNOW); disc(ctx, coin[0], coin[1], 9, GREEN); }
      const back = ramp(t, 5.1, 5.5);
      arm(ctx, [mx - 20, 112], [mx - 84, 136], to([hold[0] + 20, hold[1] - 14], [mx - 116, 166], back), { ...LOOKS.mother, pose: 'pinch', turn: Math.PI + 0.35, thumb: -1, s: 0.74 });
    });
  } }],
  // A card is all there is to show for it. It goes from the seller to him, and he looks down at what he has bought.
  sea: [{ from: 2.9, to: 5.1, draw: (ctx, t, k, v) => {
    fill(ctx, v, DAY); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      box(ctx, -w, -18, w * 2, 1100, 0, BLUE); box(ctx, -w, -24, w * 2, 10, 0, INK);
      for (let i = 0; i < 18; i++) box(ctx, -w + ((i * 191 + t * 30) % (w * 2)), 8 + (i % 6) * 40, 60 + (i % 3) * 20, 8, 4, SNOW);
      const pass = ramp(t, 3.2, 3.9); const look = ramp(t, 3.85, 4.2); const up = ramp(t, 4.5, 4.8);
      const gx = -gap * 1.04; const tx = gap * 1.06;
      bust(ctx, { ...LOOKS.gilson, x: gx, y: -36, face: 1, tip: -0.05, eye: lerp(0.4, 0, up), smile: 1, sing: t < 3.6 ? 0.1 + 0.3 * Math.abs(Math.sin(t * 9)) : 0, t: 2 });
      bust(ctx, { ...LOOKS.man, x: tx, y: -8, face: -1, tip: lerp(0.05, 0.4, look) - up * 0.4, eye: lerp(lerp(0.1, 0.9, look), 0, up), worry: -0.1, smile: up * 0.5, t: 3 });
      const at = to([gx + 196, 176], [tx - 188, 206], pass);
      card(ctx, at[0], at[1], lerp(-0.18, 0.08, pass));
      arm(ctx, [gx + 40, 300], [gx + 90, 380], to([at[0] - 52, at[1] + 26], [gx + 110, 720], ramp(t, 4.0, 4.5)), { ...LOOKS.gilson, pose: 'pinch', turn: -0.35, thumb: -1, s: 0.8 });
      arm(ctx, [tx - 40, 300], [tx - 90, 390], to([tx - 80, 720], [at[0] + 54, at[1] + 28], ramp(t, 3.35, 3.9)), { ...LOOKS.man, pose: 'pinch', turn: Math.PI + 0.35, thumb: -1, s: 0.8 });
    });
  } }],
  // He has not left the step. The envelope comes down to him, and only then does his hand go up.
  stairs: [{ from: 7.7, to: 9.7, draw: (ctx, at_, k, v) => {
    const t = at_ + 0.1;
    fill(ctx, v, '#5f8a58'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (let r = 0; r < 14; r++) for (let i = -10; i < 11; i++) box(ctx, i * 150 + (r % 2) * 75, -520 + r * 62, 140, 52, 2, '#7a9f6c');
      const bx = gap * 1.04; const tx = -gap * 1.02;
      box(ctx, bx - 150, top(v), w + 300, 1600, 0, INK); box(ctx, bx - 136, top(v), w + 300, 1600, 0, '#ffedbd');
      const come = ramp(t, 8.0, 8.6); const hand = ramp(t, 8.65, 9.1); const up = ramp(t, 8.3, 8.6); const down = ramp(t, 9.15, 9.45);
      bust(ctx, { ...LOOKS.boss, look: { ...LOOKS.boss.look, beard: 'moustache' }, x: bx, y: -120, face: -1, tip: 0.36, eye: 0.6, worry: 0.6, smile: -0.4, t: 2 });
      bust(ctx, { ...LOOKS.man, x: tx, y: 74, face: 1, tip: lerp(lerp(0, -0.36, up), 0.1, down), eye: lerp(lerp(0, -0.6, up), 0.5, down), smile: down * 0.45, t: 3 });
      const at = to([bx - 130, 110], [2, 232], come);
      envelope(ctx, at[0], at[1], lerp(0.1, -0.22, come));
      arm(ctx, [bx - 30, 250], [bx - 100, 280], to([at[0] + 58, at[1] - 4], [bx - 100, 560], down), { ...LOOKS.boss, pose: 'pinch', turn: Math.PI - 0.25, thumb: -1, s: 0.8 });
      arm(ctx, [tx + 30, 320], [tx + 120, 420], to([tx + 140, 580], [at[0] - 56, at[1] + 34], hand), { ...LOOKS.man, pose: 'pinch', turn: -0.55, thumb: -1, s: 0.82 });
      // The step he sits on hides the rest of both arms.
      box(ctx, -w, 322, w * 2, 16, 0, SNOW); box(ctx, -w, 338, w * 2, 900, 0, '#35573a');
    });
  } }],
  // Over the shoulder of the child who played the sea: twice a day, on two fingers. The seam runs down behind them.
  seam: [{ from: 6.7, to: 8.8, draw: (ctx, at_, k, v) => {
    const t = at_ + 0.5;
    fill(ctx, v, BLUE);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (const x of [-520, -300, 330, 540]) line(ctx, Array.from({ length: 26 }, (_, i): Pt => [x + Math.sin(i * 0.7 + x) * 14, -640 + i * 50]), 9, '#1d3d6b');
      for (let i = -13; i < 14; i++) line(ctx, [[-22 + (i % 2) * 6, i * 50], [-4 + (i % 2) * 6, i * 50 + 26]], 10, SNOW);
      const raise = ramp(t, 7.45, 7.95); const nod = ramp(t, 8.3, 8.5) * (1 - ramp(t, 8.6, 8.85));
      const tx = gap * 0.98;
      bust(ctx, { ...LOOKS.man, x: tx, y: -40, face: -1, tip: 0.2 + nod * 0.14, eye: 0.45, worry: -0.2, smile: lerp(0.2, 0.8, raise), t: 2 });
      const at = to([tx - 130, 420], [tx - 196, 196], raise); const s = 0.92;
      arm(ctx, [tx - 30, 330], [tx - 100, 420], at, { ...LOOKS.man, pose: 'point', turn: -Math.PI / 2 - 0.08, thumb: 1, s });
      const skin = LOOKS.man.skin; const edge = blend(skin, '#1a0a10', 0.62);
      const second: Pt[] = [[at[0] - 4 * s, at[1] - 2 * s], [at[0] - 30 * s, at[1] - 86 * s]];
      line(ctx, second, 23 * s, edge); line(ctx, second, 18 * s, skin);
      nape(ctx, { skin: LOOKS.girl.skin, robe: '#a9c795', trim: INK, hair: '#17100f', head: 'short', look: LOOKS.girl.look, x: -gap * 0.9, y: 128, s: 0.86, face: 1, tilt: -0.08 + nod * 0.05 });
    });
  } }],
  // Forty days of thinking, numbered. She lets the paper drop open between them and watches him read down it.
  elsa: [{ from: 7.1, to: 9.3, draw: (ctx, at_, k, v) => {
    const t = at_ + 0.2;
    fill(ctx, v, '#35573a'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      for (let i = -7; i < 8; i++) box(ctx, i * 130 - 4, top(v), 8, 2000, 0, '#4d7a48');
      box(ctx, -w, 250, w * 2, 900, 0, '#2a4630');
      const open = ramp(t, 7.5, 8.5); const glad = ramp(t, 8.85, 9.2);
      const tx = -gap * 1.06; const ex = gap * 1.06;
      bust(ctx, { ...LOOKS.man, x: tx, y: -26, face: 1, tip: lerp(-0.05, 0.36, open) - glad * 0.3, eye: lerp(lerp(-0.1, 0.9, open), 0, glad), worry: lerp(0.3, 0, glad), smile: glad * 0.8, t: 2 });
      bust(ctx, { ...LOOKS.elsa, x: ex, y: 6, face: -1, tip: -0.05, eye: -0.1, smile: lerp(-0.05, 0.3, glad), t: 3 });
      const y0 = lerp(330, 14, open); const h = 270;
      box(ctx, -66, y0 - 5, 124, h + 10, 4, INK); box(ctx, -61, y0, 114, h, 2, SNOW);
      for (let i = 0; i < 11; i++) { const y = y0 + 14 + i * 23; disc(ctx, -44, y + 4, 5, INK); box(ctx, -30, y, 40 + ((i * 29) % 34), 8, 3, INK); }
      box(ctx, -70, y0 + h - 8, 132, 18, 9, PALE);
      arm(ctx, [ex - 30, 300], [ex - 100, 400], [66, y0 + 224], { ...LOOKS.elsa, pose: 'pinch', turn: Math.PI + 0.2, thumb: -1, s: 0.78 });
    });
  } }],
  // The third time through the door she does not push him out. She holds the gown out to him through it.
  again: [{ from: 6.35, to: 8.4, draw: (ctx, at_, k, v) => {
    const t = at_ + 0.2;
    fill(ctx, v, '#35573a'); const w = wide(v);
    stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      const nx = gap * 1.1; const tx = -gap * 1.02;
      // The door, and the light of the ward behind her.
      box(ctx, -30, top(v), w + 300, 2000, 0, INK); box(ctx, -14, top(v), w + 300, 2000, 0, '#ffedbd');
      const give = ramp(t, 6.8, 7.4); const take = ramp(t, 7.35, 7.75); const let_ = ramp(t, 7.85, 8.2);
      bust(ctx, { ...LOOKS.nurse, robe: '#4d7a48', trim: SNOW, x: nx, y: -18, face: -1, tip: 0.08, eye: 0.2, worry: lerp(-0.6, 0.1, take), smile: lerp(-0.5, 0.45, let_), t: 2 });
      bust(ctx, { ...LOOKS.mid, x: tx, y: -44, face: 1, tip: lerp(0, 0.34, take) - let_ * 0.22, eye: lerp(lerp(0, 0.8, take), 0.1, let_), worry: lerp(0.8, 0, take), smile: lerp(-0.4, 0.5, let_), t: 3 });
      const at = to([nx - 160, 212], [-34, 212], give);
      ctx.save(); ctx.translate(...at); ctx.scale(1.3, 1.3);
      const cloth: Pt[] = [[-70, -30], [-24, -42], [0, -14], [24, -42], [72, -28], [84, 40], [62, 118], [34, 92], [4, 128], [-28, 96], [-66, 110], [-82, 34]];
      poly(ctx, cloth, GREEN); line(ctx, [...cloth, cloth[0]!], 7, INK); line(ctx, [[-24, -42], [0, -14], [24, -42]], 10, SNOW);
      for (const q of [-36, 34]) line(ctx, [[q, 6], [q * 1.15, 84]], 6, INK);
      line(ctx, [[60, 30], [96, 66], [86, 104]], 9, SNOW); ctx.restore();
      arm(ctx, [nx - 30, 310], [nx - 90, 380], to([at[0] + 80, at[1]], [nx - 100, 720], let_), { ...LOOKS.nurse, robe: '#4d7a48', trim: SNOW, pose: 'pinch', turn: Math.PI + 0.25, thumb: -1, s: 0.8 });
      arm(ctx, [tx + 30, 300], [tx + 80, 390], to([tx + 90, 720], [at[0] - 80, at[1] + 4], take), { ...LOOKS.mid, pose: 'pinch', turn: -0.35, thumb: -1, s: 0.82 });
    });
  } }],
};
