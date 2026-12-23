import { type Ctx, box, fill, g, line, lin, mix, oval, placed, some, spot, times } from './stage';
import { boot } from './things';

/** One of the scarecrows east of the fields: a pole, a crossbar, somebody's old jacket. (x, y) is its foot, h how tall. */
export interface Crow {
  k: number;
  /** Bare: the pole has nothing on. */
  bare?: boolean;
  dark?: number;
  light?: number;
  from?: number;
  rim?: number;
  /** Swing of the hanging sleeves, by the wind. */
  wind?: number;
}
export function scarecrow(c: Ctx, x: number, y: number, h: number, { k, bare, dark = 0.1, light = 0.6, from = 1, rim = 0, wind = 0 }: Crow): void {
  const own = dark + (light - dark) * some(k + 2, 0.12, 0.7);
  const shade = (v: number, far = 0.3) => lin(c, -far, 0, far, 0, ...(from < 0 ? ([[0, g(v * 1.35 + 0.06)], [0.5, g(v)], [1, g(v * 0.5)]] as const) : ([[0, g(v * 0.5)], [0.5, g(v)], [1, g(v * 1.35 + 0.06)]] as const)));
  placed(c, x, y, h, h, some(k, -0.035, 0.035), () => {
    // The pole and the crossbar.
    box(c, shade(light * 0.5, 0.02), -0.014, -0.8, 0.028, 0.8);
    line(c, shade(light * 0.5, 0.4), 0.02, 'M-0.37 -0.725L0.37 -0.715');
    if (!bare) boot(c, -0.008, 0.012, 0.2, { from });
    // Straw at the ends of the sleeves and under the hem.
    times(26, (i) => {
      const m = i % 2 ? 1 : -1;
      const a = some(i + k, -0.7, 0.9);
      line(c, g(light * some(i, 0.7, 1.3)), 0.006, `M${m * 0.34} -0.71L${m * (0.34 + 0.085 * Math.cos(a))} ${-0.71 + 0.085 * Math.sin(a)}`);
    });
    const jacket = new Path2D(`M-0.05 -0.775Q-0.2 -0.765 -0.36 -0.75L${-0.365 + wind * 0.03} -0.665Q${-0.24 + wind * 0.04} -0.655 -0.135 -0.63L${-0.16 + wind * 0.05} -0.36L${-0.1 + wind * 0.05} -0.375L${-0.05 + wind * 0.05} -0.345L${0.02 + wind * 0.05} -0.37L${0.085 + wind * 0.05} -0.34L${0.15 + wind * 0.05} -0.365L0.135 -0.63Q${0.25 + wind * 0.04} -0.655 ${0.365 + wind * 0.03} -0.66L0.36 -0.745Q0.2 -0.765 0.05 -0.775Z`);
    fill(c, shade(own), jacket);
    c.save();
    c.clip(jacket);
    if (k % 3 === 0) times(9, (i) => line(c, g(own + 0.2, 0.55), 0.008, `M${-0.36 + i * 0.09} -0.8V-0.3M-0.4 ${-0.74 + i * 0.05}H0.4`));
    line(c, g(own * 0.3, 0.8), 0.01, 'M0.005 -0.78L0.012 -0.34M-0.13 -0.63L-0.11 -0.52M0.135 -0.63L0.1 -0.5');
    line(c, g(own * 0.4, 0.5), 0.022, 'M-0.3 -0.69Q-0.18 -0.67 -0.1 -0.6M0.3 -0.69Q0.18 -0.67 0.1 -0.6M-0.09 -0.5L-0.12 -0.36M0.08 -0.48L0.1 -0.36');
    // Snow on the shoulders.
    line(c, g(0.96, 0.9), 0.022, 'M-0.34 -0.757Q-0.2 -0.772 -0.07 -0.78M0.09 -0.78Q0.2 -0.772 0.34 -0.752');
    if (rim) line(c, g(rim), 0.012, jacket);
    c.restore();
    // The head: a stuffed cloth with a face drawn on it.
    fill(c, shade(light * 0.6 + 0.16, 0.08), 'M-0.03 -0.77Q-0.085 -0.82 -0.07 -0.89Q-0.05 -0.955 0.002 -0.955Q0.056 -0.955 0.072 -0.89Q0.084 -0.82 0.03 -0.77Z');
    line(c, g(0.14), 0.009, 'M-0.035 -0.862h0.02M0.018 -0.862h0.02M0.002 -0.85V-0.825');
    line(c, g(0.14), 0.008, k % 2 ? 'M-0.025 -0.805Q0.002 -0.79 0.028 -0.807' : 'M-0.026 -0.8H0.028');
    line(c, g(light * 0.55), 0.016, 'M-0.034 -0.775H0.034');
    const hat = k % 4;
    if (hat === 1) {
      fill(c, shade(own * 0.7 + 0.05, 0.09), 'M-0.062 -0.905Q-0.062 -0.99 0 -0.99Q0.064 -0.99 0.064 -0.905ZM-0.064 -0.905H0.12L0.118 -0.89H-0.064Z');
    } else if (hat === 2) {
      fill(c, shade(own * 0.6 + 0.06, 0.1), 'M-0.056 -0.92L-0.05 -1.01H0.052L0.058 -0.92L0.115 -0.905Q0 -0.885 -0.115 -0.905Z');
    } else {
      fill(c, shade(light * 0.72 + 0.05, 0.13), 'M-0.15 -0.893Q-0.06 -0.93 -0.045 -0.99Q0 -1.012 0.045 -0.99Q0.06 -0.93 0.15 -0.893Q0 -0.862 -0.15 -0.893Z');
      line(c, g(light * 0.35), 0.006, 'M-0.052 -0.945Q0 -0.93 0.052 -0.945M-0.1 -0.89Q0 -0.872 0.1 -0.89');
    }
    if (rim) line(c, g(rim), 0.009, from < 0 ? 'M-0.072 -0.88Q-0.08 -0.82 -0.036 -0.78' : 'M0.074 -0.88Q0.082 -0.82 0.036 -0.78');
  });
}
/** What a figure throws on the snow when the sun stands low. */
export const longShadow = (c: Ctx, x: number, y: number, h: number, dx: number, dy: number, a = 0.4): void => {
  c.save();
  c.globalAlpha = a;
  c.strokeStyle = g(0.1);
  c.lineCap = 'round';
  c.lineWidth = h * 0.05;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + dx, y + dy);
  c.stroke();
  c.lineWidth = h * 0.12;
  c.beginPath();
  c.moveTo(x + dx * 0.45, y + dy * 0.45);
  c.lineTo(x + dx * 0.8, y + dy * 0.8);
  c.stroke();
  c.restore();
};
/** Hills far off, dark enough for breath to show before them. */
export const hills = (c: Ctx, y: number, v: number, high = 120, seed = 0): void => {
  const p = new Path2D(`M-20 ${y + 60}V${y}`);
  times(9, (i) => p.quadraticCurveTo(i * 150 + 40, y - high * some(i + seed, 0.35, 1.1), i * 150 + 130, y - high * some(i + seed + 40, 0.2, 0.7)));
  p.lineTo(1260, y + 60);
  fill(c, v, p);
  function fill(ctx: Ctx, tone: number, d: Path2D) {
    ctx.fillStyle = lin(ctx, 0, y - high, 0, y + 40, [0, g(tone)], [1, g(tone + 0.16)]);
    ctx.fill(d);
  }
  times(60, (i) => spot(c, g, v * 0.5, 0.5, mix(i + seed) * 1240, y - mix(i + 9) * high * 0.4, 26, 15));
};

/** The tortoise, called 部長. Seen from the side at the height of his eye; (x, y) under the middle of the shell, one unit = the shell's length. */
export function tortoise(c: Ctx, x: number, y: number, size: number, { from = -1, flip = false, lit = 0.6 } = {}): void {
  placed(c, x, y, flip ? -size : size, size, 0, () => {
    const f = flip ? -from : from;
    const side = (v: number) => lin(c, -0.5, 0, 0.6, 0, ...(f < 0 ? ([[0, g(v * 1.3)], [1, g(v * 0.6)]] as const) : ([[0, g(v * 0.55)], [1, g(v * 1.35)]] as const)));
    // Legs of the far side, then the near ones, thick and scaled.
    for (const [lx, v] of [[-0.24, 0.16], [0.24, 0.16], [-0.34, 0.34], [0.33, 0.36]] as const) {
      fill(c, lin(c, 0, -0.26, 0, 0, [0, g(v * lit * 0.7)], [1, g(v * lit * 1.8)]), `M${lx - 0.075} -0.24Q${lx - 0.095} -0.08 ${lx - 0.1} 0H${lx + 0.085}Q${lx + 0.1} -0.1 ${lx + 0.09} -0.24Z`);
      times(7, (i) => oval(c, g(v * lit * 2.6, 0.45), lx - 0.06 + (i % 3) * 0.05, -0.18 + Math.floor(i / 3) * 0.055, 0.017, 0.013));
      for (const t of [-0.075, -0.025, 0.03]) oval(c, g(lit * 1.2), lx + t, -0.008, 0.017, 0.012);
    }
    // The neck comes out far, wrinkled; the head looks at the camera's hand.
    fill(c, side(lit * 0.78), 'M0.36 -0.3Q0.52 -0.33 0.58 -0.46Q0.63 -0.56 0.73 -0.545Q0.86 -0.53 0.87 -0.44Q0.87 -0.38 0.79 -0.365Q0.72 -0.35 0.7 -0.28Q0.64 -0.13 0.4 -0.13Z');
    line(c, g(lit * 0.24, 0.8), 0.008, 'M0.5 -0.29Q0.55 -0.24 0.55 -0.15M0.56 -0.33Q0.62 -0.27 0.62 -0.18M0.6 -0.39Q0.66 -0.33 0.675 -0.25M0.45 -0.29Q0.48 -0.22 0.47 -0.14');
    oval(c, g(lit * 0.9), 0.745, -0.478, 0.032, 0.03);
    oval(c, g(0.02), 0.75, -0.476, 0.022, 0.022);
    oval(c, g(1), 0.758, -0.484, 0.007, 0.007);
    line(c, g(lit * 0.18), 0.01, 'M0.87 -0.425Q0.8 -0.39 0.72 -0.412');
    line(c, g(lit * 0.3), 0.01, 'M0.7 -0.515Q0.745 -0.53 0.79 -0.505');
    oval(c, g(0.05), 0.853, -0.468, 0.007, 0.006);
    // The shell, plate by plate.
    const shell = new Path2D('M-0.52 -0.19C-0.54 -0.44 -0.33 -0.66 0 -0.665C0.3 -0.665 0.49 -0.46 0.5 -0.22Q0.51 -0.17 0.45 -0.16Q0 -0.11 -0.46 -0.15Q-0.52 -0.155 -0.52 -0.19Z');
    fill(c, lin(c, f < 0 ? -0.4 : 0.4, -0.7, f < 0 ? 0.4 : -0.35, 0, [0, g(lit * 1.25)], [0.4, g(lit * 0.7)], [1, g(lit * 0.16)]), shell);
    c.save();
    c.clip(shell);
    const plates = ['M-0.17 -0.62L0.13 -0.63L0.22 -0.44L0.05 -0.3L-0.18 -0.32L-0.26 -0.47Z', 'M0.14 -0.63L0.34 -0.52L0.43 -0.36L0.32 -0.28L0.22 -0.44Z', 'M-0.18 -0.62L-0.38 -0.51L-0.46 -0.34L-0.33 -0.29L-0.26 -0.47Z', 'M0.05 -0.3L0.22 -0.44L0.32 -0.28L0.27 -0.18L0.04 -0.17Z', 'M-0.18 -0.32L0.05 -0.3L0.04 -0.17L-0.2 -0.17Z', 'M-0.33 -0.29L-0.26 -0.47L-0.18 -0.32L-0.2 -0.17L-0.38 -0.18Z'];
    for (const [i, d] of plates.entries()) {
      const p = new Path2D(d);
      line(c, g(lit * 0.1), 0.026, p);
      c.save();
      c.clip(p);
      line(c, g(lit * 1.5, 0.35), 0.05, p);
      line(c, g(lit * 0.3, 0.5), 0.012, p);
      const m = [[0, -0.47], [0.29, -0.43], [-0.33, -0.42], [0.18, -0.29], [-0.07, -0.24], [-0.27, -0.29]][i];
      spot(c, g, lit * 1.5, 0.4, m[0], m[1] - 0.03, 0.09, 0.06);
      c.restore();
    }
    line(c, g(lit * 0.14), 0.02, 'M-0.53 -0.2Q0 -0.13 0.51 -0.21');
    c.restore();
  });
}

/** A gloved hand reaching in from the right: the wrist at (x, y), about `s` long. */
export const glove = (c: Ctx, x: number, y: number, s: number, turn: number, v = 0.2, m = 1): void =>
  placed(c, x, y, s * m, s, turn, () => {
    fill(c, lin(c, 0, -0.3, 0, 0.35, [0, g(v * 2.2 + 0.08)], [0.5, g(v)], [1, g(v * 0.35)]), 'M0.05 -0.2C-0.2 -0.24 -0.5 -0.26 -0.74 -0.2C-0.86 -0.17 -0.88 -0.07 -0.76 -0.06L-0.6 -0.06C-0.8 -0.05 -0.9 0.04 -0.78 0.08L-0.6 0.07C-0.76 0.1 -0.82 0.19 -0.7 0.21L-0.52 0.18C-0.62 0.23 -0.62 0.3 -0.52 0.3C-0.3 0.31 -0.1 0.26 0.05 0.22Z');
    fill(c, lin(c, 0, -0.42, 0, -0.1, [0, g(v * 2.2 + 0.06)], [1, g(v * 0.8)]), 'M-0.12 -0.16C-0.24 -0.3 -0.34 -0.42 -0.44 -0.44C-0.53 -0.45 -0.54 -0.36 -0.47 -0.3C-0.4 -0.23 -0.34 -0.18 -0.3 -0.12Z');
    line(c, g(v * 0.3, 0.8), 0.016, 'M-0.6 -0.06L-0.4 -0.045M-0.6 0.07L-0.4 0.07M-0.52 0.18L-0.38 0.165');
    // The cuff and the sleeve.
    fill(c, g(v * 1.7 + 0.1), 'M0 -0.24H0.13V0.26H0Z');
    line(c, g(v * 0.6), 0.012, 'M0.04 -0.23V0.25M0.09 -0.23V0.25');
    fill(c, lin(c, 0, -0.34, 0, 0.42, [0, g(v * 1.3 + 0.08)], [0.5, g(v * 0.6)], [1, g(v * 0.2)]), 'M0.12 -0.3L1.9 -0.62V0.7L0.12 0.32Z');
  });
