import { type Ctx, type Paint, box, fill, g, gold, line, lin, mix, oval, placed, some, spot, times } from './stage';

/**
 * A rubber boot from the side, one unit tall, standing on (0, 0). A right boot points to the right and a left one to the
 * left: in this town that is how one tells them apart. Right ones are yellow, the only yellow thing in the paper.
 */
export interface BootLook {
  side?: 'right' | 'left';
  paint?: Paint;
  /** How bright it stands there. */
  lit?: number;
  /** Where the light comes from: −1 left … 1 right. */
  from?: number;
  turn?: number;
  /** Lying on the ground instead of standing. */
  flip?: boolean;
}
const BOOT = 'M-0.205 -0.99C-0.215 -0.8 -0.2 -0.52 -0.228 -0.36C-0.252 -0.25 -0.258 -0.15 -0.236 -0.05H0.618C0.632 -0.16 0.56 -0.232 0.42 -0.272C0.3 -0.304 0.2 -0.33 0.178 -0.43C0.158 -0.55 0.17 -0.76 0.178 -0.972Q-0.01 -0.935 -0.205 -0.99Z';
export function boot(c: Ctx, x: number, y: number, size: number, look: BootLook = {}): void {
  const { side = 'right', lit = 1, turn = 0, flip } = look;
  const paint = look.paint ?? (side === 'right' ? gold : (v, a) => g(v * 0.62, a));
  const m = side === 'right' ? 1 : -1;
  const from = (look.from ?? -1) * m;
  const v = (t: number, a = 1) => paint(t * lit, a);
  placed(c, x, y, size * m, flip ? -size : size, turn * m, () => {
    const shape = new Path2D(BOOT);
    // The sole first, with its heel.
    fill(c, v(0.2), 'M-0.246 -0.058H0.632V-0.018Q0.62 0 0.58 0H0.12L0.06 -0.026H-0.01L-0.03 0H-0.23Q-0.248 -0.004 -0.246 -0.058Z');
    fill(c, from < 0 ? lin(c, -0.24, 0, 0.62, 0, [0, v(0.86)], [0.16, v(1)], [0.34, v(0.94)], [0.52, v(0.66)], [1, v(0.72)]) : lin(c, -0.24, 0, 0.62, 0, [0, v(0.5)], [0.2, v(0.62)], [0.4, v(0.96)], [0.7, v(1)], [1, v(0.84)]), shape);
    c.save();
    c.clip(shape);
    // The shaft turns away into the dark on the far side, the foot is lit from above.
    c.fillStyle = from < 0 ? lin(c, -0.02, 0, 0.19, 0, [0, v(0.3, 0)], [0.6, v(0.35, 0.4)], [1, v(0.25, 0.75)]) : lin(c, -0.23, 0, 0, 0, [0, v(0.25, 0.75)], [0.5, v(0.35, 0.35)], [1, v(0.3, 0)]);
    c.fillRect(-0.3, -1.05, 0.5, 0.68);
    c.fillStyle = lin(c, 0, -0.2, 0, -0.04, [0, v(0.4, 0)], [1, v(0.22, 0.72)]);
    c.fillRect(-0.3, -0.24, 1, 0.24);
    // Creases of the ankle.
    line(c, v(0.3, 0.75), 0.013, 'M0.17 -0.42Q0.08 -0.36 -0.04 -0.385M0.172 -0.475Q0.09 -0.43 0.01 -0.45M-0.225 -0.33Q-0.15 -0.29 -0.1 -0.3');
    line(c, v(0.36, 0.6), 0.01, 'M0.22 -0.31Q0.26 -0.16 0.2 -0.055');
    // The wet shine: a long one on the shaft, one on the toe.
    line(c, g(1, 0.85 * lit), 0.032, from < 0 ? 'M-0.13 -0.86Q-0.135 -0.65 -0.145 -0.47' : 'M0.09 -0.86Q0.08 -0.68 0.07 -0.53');
    oval(c, g(1, 0.8 * lit), 0.43, -0.215, 0.07, 0.016, 0.28);
    c.restore();
    // The band and the dark opening.
    line(c, v(0.42), 0.012, 'M-0.206 -0.9Q0 -0.85 0.172 -0.885');
    oval(c, v(0.55), -0.013, -0.98, 0.193, 0.04, 0.04);
    oval(c, v(0.12), -0.013, -0.976, 0.165, 0.027, 0.04);
  });
}
/** The dark it casts, so that it stands on something. */
export const standing = (c: Ctx, x: number, y: number, size: number, a = 0.6, away = 0.5): void => {
  spot(c, g, 0, a, x + size * 0.16, y + size * 0.005, size * 0.56, size * 0.07);
  placed(c, x, y, 1, 1, 0, () => {
    c.fillStyle = lin(c, 0, 0, size * away, -size * 0.1, [0, g(0, a * 0.6)], [1, g(0, 0)]);
    c.beginPath();
    c.moveTo(-size * 0.22, 0);
    c.lineTo(size * 0.62, 0);
    c.lineTo(size * (0.62 + away), -size * 0.14);
    c.lineTo(size * (0.2 + away), -size * 0.14);
    c.fill();
  });
};

export const flakes = (c: Ctx, n: number, seed: number, small: number, big: number, a = 0.95): void =>
  times(n, (i) => {
    const r = small + mix(i + seed + 0.5) ** 3 * (big - small);
    spot(c, g, 1, a, mix(i + seed) * 1200, mix(i * 1.7 + seed + 300) * 800, r, r * some(i, 0.85, 1.25));
  });

/** Snow on the ground: heaps, hollows and trodden places, seen along the ground from `top` down. */
export function snowfield(c: Ctx, top: number, { lit = 0.93, low = 0.6, from = -1, seed = 0, rough = 1 } = {}): void {
  c.fillStyle = lin(c, 0, top, 0, 800, [0, g(lit * 0.9)], [0.3, g(lit)], [1, g((lit + low) / 2)]);
  c.fillRect(-50, top, 1300, 860 - top);
  times(90, (i) => {
    const d = mix(i + seed + 40) ** 1.7;
    const y = top + 6 + d * (790 - top);
    const size = (26 + d * 210) * some(i + seed, 0.6, 1.4);
    const x = mix(i + seed) * 1300 - 50;
    spot(c, g, low, 0.34 * rough, x, y, size, size * 0.16);
    spot(c, g, 1, 0.4 * rough, x + from * size * 0.35, y - size * 0.07, size * 0.7, size * 0.09);
  });
}
/** The print of a right boot in the snow, seen from above and pressed flat by the distance; `len` long, heading up the picture. */
export function print(c: Ctx, x: number, y: number, len: number, squash: number, { deep = 0.35, edge = 0.98, turn = 0 } = {}): void {
  placed(c, x, y, len, len * squash, 0, () => {
    c.rotate(turn);
    const sole = 'M-0.1 -0.47C0.02 -0.56 0.2 -0.44 0.2 -0.26C0.2 -0.12 0.12 -0.06 0.12 0.06H-0.1C-0.1 -0.08 -0.2 -0.16 -0.19 -0.3C-0.185 -0.39 -0.15 -0.44 -0.1 -0.47Z';
    const heel = 'M-0.11 0.13H0.12C0.15 0.3 0.12 0.44 0 0.45C-0.12 0.44 -0.14 0.3 -0.11 0.13Z';
    c.save();
    c.translate(0.02, 0.05);
    for (const d of [sole, heel]) line(c, g(edge), 0.09, d);
    c.restore();
    for (const d of [sole, heel]) {
      const p = new Path2D(d);
      fill(c, lin(c, -0.2, -0.4, 0.2, 0.4, [0, g(deep * 0.45)], [0.6, g(deep)], [1, g(deep + 0.22)]), p);
      c.save();
      c.clip(p);
      line(c, g(deep + 0.3, 0.8), 0.035, 'M-0.3 -0.36L0.3 -0.42M-0.3 -0.26L0.3 -0.32M-0.3 -0.16L0.3 -0.22M-0.3 -0.06L0.3 -0.12M-0.3 0.26L0.3 0.2M-0.3 0.37L0.3 0.31');
      c.restore();
    }
  });
}

/** One rail of the bridge going away from the camera, posts and all: from x at the near end to the point it vanishes at. */
export function railing(c: Ctx, near: number, vx: number, vy: number, foot: number, tall: number, v: number, n = 15): void {
  const at = (t: number) => ({ x: near + (vx - near) * t, y: foot + (vy - foot) * t, k: 1 - t });
  times(n, (j) => {
    const i = n - 1 - j;
    const t = 1 - 1 / (1 + i * 0.42);
    const p = at(t);
    const w = 26 * p.k;
    const far = 0.55 + (v - 0.55) * Math.min(1, p.k + 0.25);
    box(c, lin(c, p.x - w / 2, 0, p.x + w / 2, 0, [0, g(far * 1.35)], [0.5, g(far)], [1, g(far * 0.5)]), p.x - w / 2, p.y - tall * p.k, w, tall * p.k);
    box(c, g(far * 0.5), p.x - w * 0.9, p.y - 16 * p.k, w * 1.8, 16 * p.k);
  });
  for (const [up, thick] of [[1, 34], [0.52, 15]] as const) {
    const [a, b] = [at(0), at(0.97)];
    c.fillStyle = lin(c, a.x, 0, b.x, 0, [0, g(v)], [1, g(0.6 + (v - 0.6) * 0.3)]);
    c.beginPath();
    c.moveTo(a.x, a.y - tall * up - thick / 2);
    c.lineTo(b.x, b.y - tall * up * b.k - (thick * b.k) / 2);
    c.lineTo(b.x, b.y - tall * up * b.k + (thick * b.k) / 2);
    c.lineTo(a.x, a.y - tall * up + thick / 2);
    c.fill();
    // Snow lies on the handrail.
    if (up === 1) line(c, g(1, 0.9), 7, `M${a.x} ${a.y - tall - thick / 2}L${b.x} ${b.y - tall * b.k - 1}`);
  }
}

/** A plain wooden stand seen from the front; (x, y) is the middle of its top. */
export function stand(c: Ctx, x: number, y: number, w: number, tall: number, lit = 0.62): void {
  for (const m of [-1, 1]) box(c, lin(c, x + m * w * 0.36 - w * 0.05, 0, x + m * w * 0.36 + w * 0.05, 0, [0, g(lit * 0.8)], [1, g(lit * 0.3)]), x + m * w * 0.36 - w * 0.05, y, w * 0.1, tall);
  box(c, lin(c, x - w / 2, 0, x + w / 2, 0, [0, g(lit * 0.75)], [1, g(lit * 0.45)]), x - w * 0.42, y + w * 0.22, w * 0.84, w * 0.07);
  box(c, lin(c, x - w / 2, 0, x + w / 2, 0, [0, g(lit * 0.95)], [1, g(lit * 0.55)]), x - w / 2, y, w, w * 0.12);
  fill(c, g(lit * 1.15), `M${x - w / 2} ${y}L${x - w * 0.42} ${y - w * 0.08}H${x + w * 0.42}L${x + w / 2} ${y}Z`);
  line(c, g(lit * 0.4, 0.7), 2, `M${x - w * 0.46} ${y + w * 0.045}H${x + w * 0.2}M${x - w * 0.1} ${y + w * 0.085}H${x + w * 0.46}`);
}
