import { clamp01, lerp, type Pt } from './engine';

/** What keeps the people of the films from looking like jointed dolls: limbs that taper, cloth that creases where it bends, hands that close. */
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/**
 * The bend at a joint, 0 for a straight limb and 1 for one folded right up, and the way to its inner side.
 */
export function bendOf([a, j, b]: readonly [Pt, Pt, Pt]): { much: number; inside: Pt } {
  const one = [a[0] - j[0], a[1] - j[1]] as const;
  const two = [b[0] - j[0], b[1] - j[1]] as const;
  const [m, n] = [Math.hypot(...one) || 1, Math.hypot(...two) || 1];
  const mid: Pt = [one[0] / m + two[0] / n, one[1] / m + two[1] / n];
  const d = Math.hypot(...mid);
  return { much: clamp01(d / 2), inside: d < 0.001 ? [0, 0] : [mid[0] / d, mid[1] / d] };
}

/** A limb of three widths: shoulder, elbow, wrist (or hip, knee, ankle). `flat` ends like cloth, else like a bone, round. */
export function sleeve(ctx: Ctx, [a, j, b]: readonly [Pt, Pt, Pt], [w0, w1, w2]: readonly [number, number, number], fill: string, flat = false): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  const piece = (p: Pt, q: Pt, wp: number, wq: number) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [nx, ny] = [-(q[1] - p[1]) / d / 2, (q[0] - p[0]) / d / 2];
    ctx.moveTo(p[0] + nx * wp, p[1] + ny * wp);
    ctx.lineTo(p[0] - nx * wp, p[1] - ny * wp);
    ctx.lineTo(q[0] - nx * wq, q[1] - ny * wq);
    ctx.lineTo(q[0] + nx * wq, q[1] + ny * wq);
    ctx.closePath();
  };
  // Every piece turns the same way round, so that they add up to one shape.
  const dot = (p: Pt, w: number) => {
    ctx.moveTo(p[0] + w / 2, p[1]);
    ctx.arc(p[0], p[1], w / 2, 0, TAU);
  };
  dot(a, w0);
  piece(a, j, w0, w1);
  dot(j, w1);
  piece(j, b, w1, w2);
  if (!flat) dot(b, w2);
  ctx.fill();
}

/** Creases that fan out from the inner side of a bend: none in a limb that is nearly straight, three in a folded one. */
export function creases(ctx: Ctx, limb: readonly [Pt, Pt, Pt], width: number, colour: string): void {
  const { much, inside } = bendOf(limb);
  if (much < 0.3) return;
  const j = limb[1];
  // Across the limb from the inside outward, and along it.
  const [ox, oy] = [-inside[0], -inside[1]];
  const at = (out: number, along: number): Pt => [j[0] + (ox * out - oy * along) * width, j[1] + (oy * out + ox * along) * width];
  const long = lerp(0.35, 0.75, much);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 0.7;
  for (const side of much > 0.55 ? [-1, 0, 1] : [-1, 1]) {
    const [p, m, q] = [at(-0.5, side * 0.1), at(-0.5 + long * 0.5, side * 0.2), at(-0.5 + long * (side ? 1 : 0.7), side * 0.42)];
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.quadraticCurveTo(m[0], m[1], q[0], q[1]);
    ctx.stroke();
  }
}

/** A foot from the side, standing on `y` 0: bare, or a shoe with a heel. */
export function shoe(ctx: Ctx, x: number, colour: string, bare: boolean): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  const high = bare ? 3.6 : 4.6;
  ctx.moveTo(x - 5.2, 0.7);
  ctx.quadraticCurveTo(x - 6.2, -high, x - 3.4, -high - 0.6);
  ctx.quadraticCurveTo(x + 0.4, -high, x + 2.6, -2.8);
  ctx.quadraticCurveTo(x + 6.4, -2.3, x + 6.2, 0.7);
  ctx.closePath();
  ctx.fill();
}

/**
 * A hand at the end of a forearm that points along `a`. `grip` 0 is flat, 1 a fist. Whatever it holds is drawn
 * after the palm and before the fingers, so that the fingers go round it.
 */
export function hand(ctx: Ctx, at: Pt, a: number, tint: string, grip: number, held?: () => void): void {
  const g = held ? Math.max(0.9, grip) : grip;
  const line = (pts: readonly Pt[], w: number, colour: string) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.rotate(a);
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.ellipse(1.5, 0.1, 2.9, 2.35, 0, 0, TAU);
  ctx.fill();
  if (held) {
    ctx.save();
    held();
    ctx.restore();
  }
  const shade = 'rgba(40,12,8,0.26)';
  if (g > 0.75) {
    // Closed: four knuckles side by side, the thumb over them.
    for (let i = 0; i < 4; i++) line([[4.1 - Math.abs(i - 1.2) * 0.3, -1.7 + i * 1.15], [1.7, -1.5 + i * 1.1]], 1.45, tint);
    for (let i = 0; i < 3; i++) line([[4.3, -1.1 + i * 1.15], [2.3, -0.95 + i * 1.1]], 0.28, shade);
    line([[0.3, -1.9], [2.2, -2.7], [3.6, -1.9]], 1.5, tint);
  } else {
    // Open: the fingers lie side by side and bend together toward the palm.
    const finger = (i: number): Pt[] => {
      const long = [2.5, 2.8, 2.65, 2.1][i]!;
      const [x, y] = [3, -1.45 + i * 0.95];
      const [p, q] = [g * 0.8 + i * 0.05, g * 2 + i * 0.07];
      return [[x, y], [x + Math.cos(p) * long, y + Math.sin(p) * long], [x + Math.cos(p) * long + Math.cos(q) * long * 0.8, y + Math.sin(p) * long + Math.sin(q) * long * 0.8]];
    };
    for (let i = 3; i >= 0; i--) line(finger(i), 1.4, tint);
    for (let i = 0; i < 3; i++) line(finger(i).map(([x, y]) => [x - Math.sin(g) * 0.3, y + 0.5] as const).slice(0, 2), 0.22, shade);
    line([[0.2, -1.5], [2, -2.9], [3.9, -2.9 + g]], 1.45, tint);
  }
  ctx.restore();
}
