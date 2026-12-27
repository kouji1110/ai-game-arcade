import { MARGIN, clamp01, lerp, ramp, type Close, type Pt, type View } from './engine';
import { closeup, fill, near } from './closeup';
import { box, disc, poly, type Ctx } from './kit';
import { arm, bust, nape, stage } from './two';
import { CHALK, LAMP, LOOKS, NIGHT, PAPER, PENCIL, STRAIT, WOOD, bigShip, jacket, wallClock, wide, write } from './sevim-props';

const top = (v: View) => -v.hh - MARGIN;
const amid = (t: number, a: number, b: number, edge = 0.2) => ramp(t, a, a + edge) * (1 - ramp(t, b, b + edge));
const says = (t: number, a: number, b: number) => (t > a && t < b ? 0.12 + 0.42 * Math.abs(Math.sin((t - a) * 8)) : 0);
const to = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** The black jacket the two of them want, held by its shoulders. */
function coat(ctx: Ctx, x: number, y: number, turn: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); poly(ctx, [[-88, 4], [-34, -20], [-14, -2], [14, -2], [34, -20], [88, 4], [112, 170], [76, 178], [62, 60], [64, 260], [-64, 260], [-62, 60], [-76, 178], [-112, 170]], '#1c181c');
  ctx.strokeStyle = CHALK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 254); ctx.stroke(); ctx.lineWidth = 3; for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(q * 14, 0); ctx.lineTo(q * 34, 44); ctx.lineTo(0, 74); ctx.stroke(); } ctx.restore();
}

/** Two people in one picture, by the id of the shot: each time another height, another side, another thing between them (two.ts). */
export const SEVIM_TWOS: Readonly<Record<string, readonly Close[]>> = {
  // Her mother has turned her back, held by the arm. She does not look round; only her eye does.
  bridge: [{ from: 3.8, to: 5.75, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#d9ece6'); const w = wide(v); box(ctx, -w, 210, w * 2, 1200, 0, STRAIT);
    ctx.strokeStyle = '#8fa49f'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-w, -470); ctx.quadraticCurveTo(-100, 60, w, 150); ctx.stroke(); ctx.lineWidth = 4; for (let x = -w; x < w; x += 118) { ctx.beginPath(); const q = (x + w) / (w * 2); ctx.moveTo(x, -470 * (1 - q) ** 2 + 150 * q * q + 120 * q * (1 - q)); ctx.lineTo(x, 330); ctx.stroke(); }
    box(ctx, -w, 300, w * 2, 26, 0, '#8fa49f');
    stage(ctx, v, near(k, 1, 1.04), ({ gap }) => {
      const pull = Math.sin(t * 5.2) * 8; const looks = ramp(t, 4.75, 4.9); const hold: Pt = [-gap * 0.36 + pull, 262];
      bust(ctx, { ...LOOKS.mother, x: gap * 0.62 + pull * 0.6, y: -48, face: 1, tip: lerp(-0.5, -0.2, looks), aside: looks, eye: looks * 0.4, shut: t > 4.1 && t < 4.7 ? 1 : 0, worry: -0.5, smile: -0.7, t: 2 });
      arm(ctx, [gap * 0.62 - 90, 230], [gap * 0.62 - 100, 372], hold, { ...LOOKS.mother, pose: 'open', turn: Math.PI * 1.06, thumb: -1 });
      bust(ctx, { ...LOOKS.kid12, x: -gap * 1.02 + pull, y: 96, s: 0.86, face: 1, tip: -0.75, eye: -0.6, worry: -0.7, smile: -0.4, sing: Math.max(says(t, 3.8, 4.7), says(t, 5.05, 5.75)), t: 2 });
      arm(ctx, [-gap * 1.02 - 20, 320], [-gap * 0.9, 440], [hold[0] + 26, 292], { ...LOOKS.kid12, pose: 'fist', turn: -0.5, thumb: -1, s: 0.86 });
    });
  } }],
  // Over her shoulder: the grandmother, who is right as well, only not so loud.
  white: [{ from: 3.8, to: 5.8, draw: (ctx, t, k, v) => {
    const w = clamp01((v.hw / v.hh - 0.8) / 0.97); fill(ctx, v, '#5a566a'); const low = { tone: NIGHT, dim: 0.14 } as const;
    ctx.save(); ctx.globalAlpha *= 0.3; poly(ctx, [[-60, top(v)], [90, top(v)], [620, 900], [-460, 900]], LAMP); ctx.restore();
    box(ctx, lerp(150, 430, w), -430, 330, 300, 0, '#efe2c4'); box(ctx, lerp(170, 450, w), -410, 290, 260, 0, NIGHT);
    const hush = ramp(t, 4.35, 4.6); const s = near(k, lerp(1.72, 1.95, w), lerp(1.8, 2.04, w)); const x = lerp(130, 190, w); const side = amid(t, 5, 5.5, 0.08);
    closeup(ctx, { ...LOOKS.gran, ...low, x, y: -60, s, turn: -0.24, tip: 0.1, tilt: -0.03, gaze: [lerp(-0.55, 0.9, side), 0.1], sing: 0.1 * Math.abs(Math.sin(t * 7)) * (1 - hush), worry: -0.55, smile: -0.3, lit: -1, t: 2 });
    if (hush) { ctx.save(); ctx.translate(x, -60); ctx.scale(s, s); arm(ctx, [150, 420], [120, 330 + (1 - hush) * 260], [4, 146 + (1 - hush) * 300], { ...LOOKS.gran, ...low, pose: 'point', turn: -Math.PI / 2 - 0.1, thumb: -1, s: 0.86 }); ctx.restore(); }
    const nods = 1 - hush; nape(ctx, { ...LOOKS.teen, ...low, dim: 0.45, x: lerp(-330, -470, w), y: 60 + Math.sin(t * 8) * 5 * nods + hush * 22, s: lerp(2.1, 2.6, w), tilt: 0.06 + Math.sin(t * 8) * 0.025 * nods - hush * 0.05 });
  } }],
  // Which of them is right? He holds up one more, and it says something else again.
  about: [{ from: 2.5, to: 4.6, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#f0dfb8'); stage(ctx, v, near(k, 1, 1.04), ({ gap, wide: w }) => {
      for (const [x, y, min] of [[-0.68, -262, 125], [0.02, -190, 609], [0.72, -230, 340]] as const) wallClock(ctx, x * gap * lerp(1, 0.6, w), y * lerp(1, 0.55, w) - 14 * w, lerp(1.05, 0.95, w), min, t, '#54392c');
      const up = ramp(t, 3.15, 3.5); const lean = ramp(t, 3.5, 3.9);
      bust(ctx, { ...LOOKS.murat, x: gap + 12, y: 74, face: -1, tip: lerp(0.9, 0.05, up), eye: lerp(0.8, -0.3, up), smile: 0.35, worry: 0.3, t: 2 });
      bust(ctx, { ...LOOKS.young, x: -gap - 6 + lean * 22, y: -26 + lean * 26, face: 1, tip: lerp(-0.5, 0.55, lean), eye: lerp(-0.7, 0.4, lean), worry: lerp(-0.8, -0.4, lean), sing: says(t, 2.5, 3.3), smile: -0.4, t: 2 });
      const desk = lerp(398, 312, w); box(ctx, -1400, desk, 2800, 40, 0, '#b5794c'); box(ctx, -1400, desk + 36, 2800, 900, 0, '#6d4430');
      const at: Pt = [lerp(gap * 0.2, 6, up), lerp(330, 184, up)]; arm(ctx, [gap - 10, 350], [gap * 0.94, 420], at, { ...LOOKS.murat, pose: 'pinch', turn: Math.PI * 1.12, thumb: -1 });
      const [wx, wy] = [at[0] - 42, at[1] + 6]; ctx.strokeStyle = PENCIL; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(wx, wy, 11, 0, 7); ctx.stroke(); disc(ctx, wx, wy + 56, 50, PENCIL); disc(ctx, wx, wy + 56, 42, PAPER); for (let i = 0; i < 12; i++) disc(ctx, wx + Math.sin(i * 0.5236) * 34, wy + 56 - Math.cos(i * 0.5236) * 34, 2.6, PENCIL); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(wx - 18, wy + 48); ctx.lineTo(wx, wy + 56); ctx.lineTo(wx + 10, wy + 28); ctx.stroke();
      if (up < 1) arm(ctx, [-gap - 40, 280], [-gap + 30, lerp(300, 420, up)], [-gap * 0.2, lerp(96, 420, up)], { ...LOOKS.young, pose: 'point', turn: -1.05 + up, thumb: -1 });
    });
  } }],
  // As tall, as loud, as stubborn: one jacket, and then she lets go.
  hanna: [{ from: 3, to: 5.85, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#ecd3a4'); stage(ctx, v, near(k, 1, 1.05), ({ gap }) => {
      box(ctx, -1400, -330, 2800, 12, 0, '#4a3026'); for (let i = -4; i < 5; i++) jacket(ctx, i * 176 + 88, -308, 0.9, ['#5a3424', '#2f2a2c', '#6e2f2a'][(i + 9) % 3]!);
      const free = ramp(t, 4.95, 5.15); const pull = Math.sin((t - 3) * 4.4) * (1 - free); const x = pull * 26 + free * 74; const glad = ramp(t, 5.2, 5.5);
      const me = -gap - 8 + pull * 16 - free * 6; const she = gap + 8 + pull * 16 + free * 22;
      bust(ctx, { ...LOOKS.mid, look: { ...LOOKS.mid.look, lines: 0.1 }, hair: '#2a1a15', x: me, y: 0, face: 1, tip: 0.15 + pull * 0.35, tilt: pull * 0.05, worry: lerp(-0.9, 0.2, glad), smile: lerp(-0.6, 0.9, glad), sing: pull < -0.15 ? 0.45 : 0, t: 2 });
      bust(ctx, { ...LOOKS.hanna, x: she, y: -4, face: -1, tip: 0.15 - pull * 0.35 - free * 0.4 * (1 - glad), tilt: -pull * 0.05 + free * 0.08 * (1 - glad), worry: lerp(-0.8, 0.8, free), smile: lerp(-0.5, 0.2, glad), sing: pull > 0.15 ? 0.45 : 0, t: 3.4 });
      coat(ctx, x, 214, pull * 0.1 + free * 0.16);
      arm(ctx, [she - 14, 280], [she - 6, 400], [x + 74, 224 + free * 14], { ...LOOKS.hanna, pose: 'fist', thumb: -1 });
      const mine = to([x - 74, 224], [-gap * 0.42, 206], free); arm(ctx, [me + 14, 280], [me + 6, 400], mine, { ...LOOKS.mid, pose: free > 0.3 ? 'open' : 'fist', turn: free > 0.3 ? -0.5 : undefined, thumb: free > 0.3 ? -1 : 1 });
    });
  } }],
  // Two brothers who do not talk. The ship sounds, and both do the same.
  ship: [{ from: 3.4, to: 5.8, draw: (ctx, t, k, v) => {
    const w = wide(v); fill(ctx, v, '#e9e4d2'); box(ctx, -w, 90, w * 2, 1200, 0, STRAIT); const horn = ramp(t, 4, 4.18); const open = ramp(t, 5, 5.12);
    // Smaller than in the wide picture, so that its funnel and the white breath of the horn stand between the two.
    const sail = lerp(40, -200, clamp01((t - 3.4) / 2.4)); for (const s of [3.95, 4.25, 4.55]) { const q = clamp01((t - s) / 1.3); if (q > 0 && q < 1) { disc(ctx, sail + 189 - q * 40, -66 - q * 170, 14 + q * 44, '#6f6a62'); disc(ctx, sail + 189 - q * 40, -66 - q * 170, 9 + q * 44, '#fbf7ea'); } }
    bigShip(ctx, sail, 110, 0.45);
    stage(ctx, v, near(k, 1, 1.04), ({ gap }) => {
      const jolt = horn * (1 - ramp(t, 4.25, 4.7)); const hands = (x: number, y: number, face: 1 | -1, who: typeof LOOKS.boardMan | typeof LOOKS.fisher) => arm(ctx, [x - face * 50, y + 310], to([x - face * 10, y + 420], [x + face * 92, y + 250], horn), to([x + face * 40, y + 420], [x - face * 28, y + 14], horn), { ...who, pose: 'palm', turn: face > 0 ? lerp(0, -Math.PI * 0.64, horn) : lerp(Math.PI, Math.PI * 1.64, horn), thumb: face > 0 ? -1 : 1 });
      for (const [who, x, y, face] of [[LOOKS.boardMan, -gap - 14, -24, 1], [LOOKS.fisher, gap + 14, 44, -1]] as const) {
        bust(ctx, { ...who, x: x - face * jolt * 8, y: y + jolt * 12, face, tip: lerp(0.75, 0.3, horn) * (1 - open * 0.7), eye: lerp(0.9, 0, open), aside: (1 - horn) * 0.8, shut: horn * (1 - open), worry: lerp(-0.4, 0.9, horn), smile: lerp(-0.7, 0.1, open), t: 2 });
        if (horn) hands(x - face * jolt * 8, y + jolt * 12, face, who);
      }
    });
  } }],
  // The child has found the row without its circle. No word: the pencil goes over the table.
  elif: [{ from: 3.2, to: 5.35, draw: (ctx, t, k, v) => {
    fill(ctx, v, '#f0dfb8'); stage(ctx, v, near(k, 1, 1.04), ({ gap, wide: w }) => {
      wallClock(ctx, 0, lerp(-250, -124, w), 1.1, 964, t, '#54392c'); const give = ramp(t, 4, 4.35); const took = t > 4.6; const back = ramp(t, 4.65, 5); const lift = ramp(t, 4.7, 5.05);
      bust(ctx, { ...LOOKS.late, x: -gap - 8, y: -44, face: 1, tip: lerp(0.95, 0.6, give), eye: lerp(0.9, 0.5, give), worry: lerp(-0.5, 0.2, back), smile: lerp(-0.4, 0.55, back), t: 2 });
      bust(ctx, { ...LOOKS.elif6, x: gap + 6, y: 58, s: 0.84, face: -1, tip: lerp(-0.6, 0.35, give), eye: lerp(-0.5, 0.5, give), sing: says(t, 3.2, 3.95), worry: lerp(-0.6, 0.3, give), smile: lerp(-0.3, 0.8, back), t: 2 });
      ctx.save(); ctx.translate(0, -62); box(ctx, -1400, 330, 2800, 900, 0, '#b5794c'); box(ctx, -1400, 330, 2800, 12, 0, WOOD); poly(ctx, [[-150, 344], [146, 344], [196, 452], [-206, 452]], '#3a4a63'); poly(ctx, [[-142, 338], [-4, 346], [-8, 440], [-192, 440]], PAPER); poly(ctx, [[0, 346], [138, 338], [184, 440], [-2, 440]], PAPER); ctx.restore();
      write(ctx, 'エリフ', 74, 312, 34, PENCIL, 'center');
      const hold = to([-gap * 0.5, 250], [-20, 200], give); const his: Pt = took ? to([32, 194], [92, 226], lift) : to([gap * 0.5, 250], [32, 194], ramp(t, 4.2, 4.58));
      const pen = (x: number, y: number, turn: number) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); box(ctx, -80, -10, 136, 20, 3, PENCIL); poly(ctx, [[56, -10], [90, 0], [56, 10]], '#c98f17'); ctx.restore(); };
      if (took) pen(his[0] - 34, his[1] + 8, lerp(0, 2.2, lift)); else pen(hold[0] + 42, hold[1], 0);
      arm(ctx, [-gap - 20, 260], [-gap + 20, 360], to(hold, [-gap * 0.62, 240], back), { ...LOOKS.late, pose: took ? 'open' : 'pinch', turn: -0.1 - back * 0.3, thumb: -1 });
      arm(ctx, [gap + 24, 330], [gap + 14, 372], his, { ...LOOKS.elif6, pose: ramp(t, 4.2, 4.58) < 0.8 ? 'open' : 'pinch', turn: Math.PI + (took ? -lift * 0.7 : 0), thumb: 1, s: 0.74 });
    });
  } }],
};
