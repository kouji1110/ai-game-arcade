/** Shapes for the pictures of 「傘を、お返しします」: soft outlines through a few points, and light laid over them. */
import { mix } from '../draw';

export const TAU = Math.PI * 2;
/** A point; a third number marks a corner, where the outline does not flow. */
export type Dot = readonly [number, number, 1?];

export interface Pen {
  ctx: CanvasRenderingContext2D;
  rect(x: number, y: number, w: number, h: number, fill: string, r?: number): void;
  oval(x: number, y: number, rx: number, ry: number, fill: string, turn?: number): void;
  /** Straight edges. */
  poly(pts: readonly Dot[], fill: string): void;
  /** A closed soft outline. */
  blob(pts: readonly Dot[], fill: string): void;
  /** A line, straight or flowing. */
  line(pts: readonly Dot[], stroke: string, w: number): void;
  flow(pts: readonly Dot[], stroke: string, w: number): void;
  arc(x: number, y: number, r: number, from: number, to: number, stroke: string, w: number): void;
  text(words: string, x: number, y: number, size: number, fill: string): void;
  /** Light that fades out to nothing at `r`. `rgb` is 「255,220,150」. */
  glow(x: number, y: number, r: number, rgb: string, a: number): void;
  /** Draws `inside` only within a soft outline that has just been filled. */
  within(pts: readonly Dot[], inside: () => void): void;
  at(x: number, y: number, turn: number, draw: () => void, k?: number): void;
}

/** The outline as curves (Catmull-Rom); corners get no handles. */
function trace(ctx: CanvasRenderingContext2D, pts: readonly Dot[], closed: boolean): void {
  const n = pts.length;
  const p = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const k = 1 / 6;
    const out = b[2] ? 0 : k;
    const into = c[2] ? 0 : k;
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) * out, b[1] + (c[1] - a[1]) * out, c[0] - (d[0] - b[0]) * into, c[1] - (d[1] - b[1]) * into, c[0], c[1]);
  }
  if (closed) ctx.closePath();
}

export function penOn(ctx: CanvasRenderingContext2D): Pen {
  const straight = (pts: readonly Dot[]) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  const pen: Pen = {
    ctx,
    rect(x, y, w, h, fill, r = 0) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      if (r) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
      ctx.fill();
    },
    oval(x, y, rx, ry, fill, turn = 0) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, turn, 0, TAU);
      ctx.fill();
    },
    poly(pts, fill) {
      ctx.fillStyle = fill;
      straight(pts);
      ctx.closePath();
      ctx.fill();
    },
    blob(pts, fill) {
      ctx.fillStyle = fill;
      trace(ctx, pts, true);
      ctx.fill();
    },
    line(pts, stroke, w) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w;
      straight(pts);
      ctx.stroke();
    },
    flow(pts, stroke, w) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w;
      trace(ctx, pts, false);
      ctx.stroke();
    },
    arc(x, y, r, from, to, stroke, w) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(x, y, r, from, to);
      ctx.stroke();
    },
    text(words, x, y, size, fill) {
      ctx.fillStyle = fill;
      ctx.font = `800 ${size}px "Zen Kaku Gothic New", "Hiragino Sans", "Noto Sans JP", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(words, x, y);
    },
    glow(x, y, r, rgb, a) {
      if (a <= 0.005) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(${rgb},${(a * 0.38).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    },
    within(pts, inside) {
      ctx.save();
      trace(ctx, pts, true);
      ctx.clip();
      inside();
      ctx.restore();
    },
    at(x, y, turn, draw, k = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      if (k !== 1) ctx.scale(k, k);
      draw();
      ctx.restore();
    },
  };
  return pen;
}

const mixed = new Map<string, string>();
/** `mix`, remembered: the same few colours come back in every picture. */
export function blend(a: string, b: string, k: number): string {
  const step = Math.round(k * 40) / 40;
  const key = `${a}${b}${step}`;
  let c = mixed.get(key);
  if (!c) {
    if (mixed.size > 4000) mixed.clear();
    mixed.set(key, (c = mix(a, b, step)));
  }
  return c;
}
/** A colour in its own shade, and in the light. */
export const shade = (c: string, k = 0.28) => blend(c, '#1c1836', k);
export const lit = (c: string, k = 0.3) => blend(c, '#fff4dc', k);
