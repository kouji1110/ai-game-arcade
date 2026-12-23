/** What a scene of となり町日報 is painted with: greys, one yellow, light from a side, and things out of focus. */
export type Ctx = CanvasRenderingContext2D;
export const W = 1200;
export const H = 800;

const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
/** A grey, 0 black … 1 white. */
export const g = (v: number, a = 1): string => `rgba(${byte(v)},${byte(v)},${byte(v)},${a})`;
/** The yellow of the boot, 0 in the dark … 1 in full light. */
export const gold = (v: number, a = 1): string => `rgba(${byte(v)},${byte(v * 0.898)},0,${a})`;
export type Paint = (v: number, a?: number) => string;

export const mix = (n: number): number => {
  const x = Math.sin(n * 91.7 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Between a and b, always the same for the same n. */
export const some = (n: number, a: number, b: number): number => a + mix(n) * (b - a);
export const times = (n: number, f: (i: number) => void): void => {
  for (let i = 0; i < n; i++) f(i);
};

type Stop = readonly [number, string];
const stops = (grad: CanvasGradient, list: readonly Stop[]) => {
  for (const [at, colour] of list) grad.addColorStop(at, colour);
  return grad;
};
export const lin = (c: Ctx, x0: number, y0: number, x1: number, y1: number, ...list: Stop[]): CanvasGradient => stops(c.createLinearGradient(x0, y0, x1, y1), list);
export const rad = (c: Ctx, x: number, y: number, r0: number, r1: number, ...list: Stop[]): CanvasGradient => stops(c.createRadialGradient(x, y, r0, x, y, r1), list);

export const fill = (c: Ctx, colour: string | CanvasGradient, d: string | Path2D): void => {
  c.fillStyle = colour;
  c.fill(typeof d === 'string' ? new Path2D(d) : d);
};
export const line = (c: Ctx, colour: string | CanvasGradient, width: number, d: string | Path2D): void => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(typeof d === 'string' ? new Path2D(d) : d);
};
export const box = (c: Ctx, colour: string | CanvasGradient, x: number, y: number, w: number, h: number): void => {
  c.fillStyle = colour;
  c.fillRect(x, y, w, h);
};
export const oval = (c: Ctx, colour: string | CanvasGradient, x: number, y: number, rx: number, ry = rx, turn = 0): void => {
  c.fillStyle = colour;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  c.fill();
};
/** A soft spot of light or shadow. */
export const spot = (c: Ctx, paint: Paint, v: number, a: number, x: number, y: number, rx: number, ry = rx): void => {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  c.fillStyle = rad(c, 0, 0, 0, rx, [0, paint(v, a)], [0.45, paint(v, a * 0.55)], [1, paint(v, 0)]);
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
};
export const placed = (c: Ctx, x: number, y: number, sx: number, sy: number, turn: number, f: () => void): void => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(sx, sy);
  f();
  c.restore();
};

export type MakeCanvas = (w: number, h: number) => HTMLCanvasElement;
export interface Stage {
  c: Ctx;
  /** Paint something out of focus: `r` is how much, in the units of the scene. Painted small and drawn up again, which every browser can do. */
  soft(r: number, f: (c: Ctx) => void): void;
}
/** `keep`: where a picture wider than the scene is cut, 0 only below … 1 only above. */
export function stage(canvas: HTMLCanvasElement, make: MakeCanvas, keep = 0.5): Stage {
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  // The scene covers the canvas, whatever its shape.
  const s = Math.max(canvas.width / W, canvas.height / H);
  const [ox, oy] = [(canvas.width - W * s) / 2, (canvas.height - H * s) * keep];
  c.setTransform(s, 0, 0, s, ox, oy);
  return {
    c,
    soft(r, f) {
      const k = r * s;
      if (k < 1.2) return f(c);
      const t = make(Math.ceil(canvas.width / k) + 1, Math.ceil(canvas.height / k) + 1);
      const tc = t.getContext('2d')!;
      tc.setTransform(s / k, 0, 0, s / k, ox / k, oy / k);
      f(tc);
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(t, 0, 0, t.width * k, t.height * k);
      c.restore();
    },
  };
}
