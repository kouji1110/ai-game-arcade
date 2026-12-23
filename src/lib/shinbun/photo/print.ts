/**
 * The press of となり町日報: a grey picture becomes dots of black ink (a screen at 45°), and whatever is yellow in it
 * goes on a second plate that never sits quite where it should. The night edition (dark theme) is white ink on black
 * paper: there the dots carry the light instead of the shadow, so that the photograph stays a positive.
 */
export interface Press {
  /** Distance between two dots, in pixels of the picture. */
  pitch: number;
  night: boolean;
  /** How far the yellow plate is off, in pixels. */
  slip: readonly [number, number];
}
const YELLOW = [255, 229, 0] as const;
const DAY = { paper: [255, 255, 255], ink: [15, 16, 20] } as const;
const NIGHT = { paper: [12, 13, 16], ink: [236, 237, 240] } as const;

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Newspaper keeps little between black and white: a gentle S. */
const curve = (v: number) => clamp(v + 0.16 * Math.sin((v - 0.5) * Math.PI * 1.5) * (1 - Math.abs(2 * v - 1)));

/** `data` holds red, green, blue, alpha; it is printed over in place. */
export function printPlates(data: Uint8ClampedArray, w: number, h: number, { pitch, night, slip }: Press): void {
  const { paper, ink } = night ? NIGHT : DAY;
  // The two waves of the 45° screen depend on x + y and x − y only; those of the yellow plate on x and on y.
  const step = (Math.PI * Math.SQRT2) / pitch;
  const up = Float32Array.from({ length: w + h }, (_, i) => Math.cos(i * step) / 4);
  const down = Float32Array.from({ length: w + h }, (_, i) => Math.cos((i - h) * step) / 4);
  const flat = Float32Array.from({ length: Math.max(w, h) }, (_, i) => Math.cos((i * 2 * Math.PI) / (pitch * 0.9)) / 4);
  const tone = Float32Array.from({ length: 256 }, (_, i) => curve(i / 255));
  const sharp = pitch * 0.55;
  const black = new Float32Array(w * h);
  const yellow = new Float32Array(w * h);
  let grain = 9;
  for (let i = 0, k = 0; i < black.length; i++, k += 4) {
    const most = Math.max(data[k], data[k + 1], data[k + 2]);
    const least = Math.min(data[k], data[k + 1], data[k + 2]);
    grain = (grain * 16807) % 2147483647;
    const rough = ((grain & 1023) / 1023 - 0.5) * 0.09;
    const pure = most ? (most - least) / most : 0;
    yellow[i] = night ? pure * tone[most] : pure;
    black[i] = (night ? tone[least] : tone[most]) + rough;
  }
  const [sx, sy] = slip;
  for (let y = 0, k = 0; y < h; y++) {
    for (let x = 0; x < w; x++, k += 4) {
      const dot = 0.5 + up[x + y] + down[x - y + h];
      const light = black[y * w + x];
      const b = clamp((night ? light - dot : dot - light) * sharp + 0.5);
      const from = clampIndex(y - sy, h) * w + clampIndex(x - sx, w);
      const pure = yellow[from];
      const s = pure < 0.04 ? 0 : clamp((pure * 1.15 - (0.5 + flat[x] + flat[y])) * sharp + 0.5);
      for (let c = 0; c < 3; c++) {
        const under = paper[c] + (YELLOW[c] - paper[c]) * s;
        data[k + c] = under + (ink[c] - under) * b;
      }
      data[k + 3] = 255;
    }
  }
}
const clampIndex = (i: number, n: number) => (i < 0 ? 0 : i >= n ? n - 1 : i);
