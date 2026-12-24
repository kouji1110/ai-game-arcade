/**
 * For the pictures of the radio that show things from close by: a sheet for what stands still, forms with a lit side
 * and a shaded one, and people. The shapes themselves come from kasa/pen.ts.
 */
import type { Sky } from './clock';
import { drawTown, type Near } from './draw';
import { TAU, lit, penOn, shade, type Dot, type Pen } from './kasa/pen';

const sheets = new WeakMap<object, Map<string, { key: string; sheet: HTMLCanvasElement }>>();
/**
 * Paints what stands still once for every `key` and lays it down; without a document it is painted straight on.
 * A picture with more than one such sheet gives each a `name`.
 */
export function still(ctx: CanvasRenderingContext2D, width: number, height: number, key: string, paint: (ctx: CanvasRenderingContext2D) => void, name = ''): void {
  const owner = ctx.canvas ?? ctx;
  const mine = sheets.get(owner) ?? new Map();
  sheets.set(owner, mine);
  const there = mine.get(name);
  const full = `${key}|${width}x${height}`;
  let sheet: HTMLCanvasElement | undefined = there?.key === full ? there.sheet : undefined;
  if (!sheet && typeof document !== 'undefined') {
    sheet = there?.sheet ?? document.createElement('canvas');
    sheet!.width = width;
    sheet!.height = height;
    const own = sheet!.getContext('2d');
    if (own) paint(own);
    mine.set(name, { key: full, sheet });
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (sheet) ctx.drawImage(sheet, 0, 0);
  else paint(ctx);
}

const panes = new WeakMap<object, HTMLCanvasElement>();
/** The town through a window, `x y w h` in pixels of the canvas: painted small on a canvas of its own. */
export function townBehind(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, sec: number, sky: Sky, quiet: boolean, near?: Near): void {
  if (typeof document === 'undefined' || w < 2 || h < 2) return;
  const owner = ctx.canvas ?? ctx;
  const pane = panes.get(owner) ?? document.createElement('canvas');
  panes.set(owner, pane);
  if (pane.width !== Math.round(w) || pane.height !== Math.round(h)) {
    pane.width = Math.round(w);
    pane.height = Math.round(h);
  }
  const own = pane.getContext('2d');
  if (!own) return;
  drawTown(own, pane.width, pane.height, sec, { title: '', start: sec, sky, lines: [] }, false, quiet, near);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(pane, x, y);
}

export interface Forms {
  /** A soft outline with its shade on the side away from the light and a thin bright edge towards it. */
  form(pts: readonly Dot[], fill: string, deep?: number, rim?: number): void;
  ball(x: number, y: number, rx: number, ry: number, fill: string, turn?: number): void;
  /** A limb: a thick flowing line with a lit side. */
  limb(pts: readonly Dot[], fill: string, w: number): void;
}
/** `side` is where the light comes from: -1 the left, 1 the right. */
export function formsOn(pen: Pen, side: 1 | -1): Forms {
  const { ctx } = pen;
  const ring = (x: number, y: number, rx: number, ry: number, turn: number): Dot[] =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * TAU;
      const [px, py] = [Math.cos(a) * rx, Math.sin(a) * ry];
      return [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)] as const;
    });
  const form = (pts: readonly Dot[], fill: string, deep = 9, rim = 2) => {
    pen.blob(pts, shade(fill, 0.3));
    pen.within(pts, () => {
      ctx.translate(side * deep, -deep * 0.5);
      pen.blob(pts, fill);
      ctx.translate(-side * (deep + rim * 0.8), deep * 0.5 + rim * 0.8);
      if (rim) pen.flow([...pts, pts[0]], lit(fill, 0.42), rim);
    });
  };
  return {
    form,
    ball: (x, y, rx, ry, fill, turn = 0) => form(ring(x, y, rx, ry, turn), fill, Math.min(rx, ry) * 0.34, Math.min(rx, ry) * 0.1),
    limb(pts, fill, w) {
      pen.flow(pts, shade(fill, 0.3), w);
      ctx.save();
      ctx.translate(side * w * 0.12, -w * 0.08);
      pen.flow(pts, fill, w * 0.7);
      ctx.restore();
    },
  };
}

export type Hair = 'short' | 'bob' | 'bun' | 'cap' | 'hat' | 'bald' | 'nightcap' | 'child';
export interface Look {
  coat: string;
  hair: Hair;
  tone: string;
  skin?: string;
  scarf?: string;
  glasses?: boolean;
  headset?: boolean;
  tie?: string;
  collar?: string;
}
/**
 * Somebody from the waist up; (x, y) is the middle of the face, `k` 1 = a head 36 wide. `eyes`: open, shut, or behind
 * both hands. `mouth` 0–1 is how far it is open.
 */
export function person(pen: Pen, f: Forms, x: number, y: number, k: number, look: Look, eyes: 'open' | 'shut' | 'hands', long = 92, mouth = 0): void {
  const { hair, tone, coat } = look;
  const skin = look.skin ?? '#ecc4a0';
  const dark = shade(tone, 0.5);
  pen.at(x, y, 0, () => {
    if (hair === 'bob') f.form([[-23, -4], [-18, -21], [0, -28], [18, -21], [23, -4], [24, 20], [14, 26], [-14, 26], [-24, 20]], tone, 6, 0);
    // Shoulders and coat, open at the foot
    f.form([[-27, long, 1], [-29, 48], [-21, 27], [-8, 21], [8, 21], [21, 27], [29, 48], [27, long, 1]], coat, 9, 2);
    pen.line([[0, 34], [0, long]], shade(coat, 0.22), 1.6);
    for (let b = 46; b < long - 6; b += 17) pen.oval(5, b, 1.8, 1.8, lit(coat, 0.5));
    pen.poly([[-7, 10], [7, 10], [8, 25], [-8, 25]], shade(skin, 0.2));
    if (look.collar) pen.poly([[-11, 21], [0, 34], [11, 21], [7, 18], [-7, 18]], look.collar);
    if (look.tie) pen.poly([[-3.5, 26], [3.5, 26], [5, 52], [0, 58], [-5, 52]], look.tie);
    // Face, ears
    for (const e of [-18, 18]) pen.oval(e, 1, 3.6, 5, shade(skin, 0.12));
    f.form([[-18, -4], [-14, -17], [0, -21], [14, -17], [18, -4], [15, 11], [6, 19], [-6, 19], [-15, 11]], skin, 5, 0);
    for (const e of [-10, 10]) pen.oval(e, 7, 4.2, 2.8, 'rgba(222,106,84,0.26)');
    pen.line([[0, 0], [1.6, 4.4], [-1, 5]], shade(skin, 0.3), 1.5);
    if (eyes === 'open') for (const e of [-7, 7]) pen.oval(e, -1.6, 1.9, 2.5, '#1b1b22');
    else if (eyes === 'shut') for (const e of [-7, 7]) pen.flow([[e - 3.6, -1.8], [e, 0], [e + 3.6, -1.8]], '#2a2226', 1.7);
    for (const e of [-7, 7]) pen.flow([[e - 4, -7.4], [e, -8.8], [e + 4, -7.6]], dark, 1.7);
    if (mouth > 0.1) pen.oval(0, 11, 3.6, 1.4 + mouth * 3.2, '#7c2f2b');
    else pen.flow([[-4.4, 10.4], [0, 12], [4.4, 10.4]], '#9a4b3f', 1.7);
    if (look.glasses) for (const e of [-7, 7]) pen.arc(e, -1.4, 5.4, 0, TAU, '#3a3a44', 1.5);
    // Hair
    const top: Dot[] = [[-20, -3, 1], [-21, -16], [-10, -27], [4, -28], [17, -21], [20, -3, 1], [15, -11], [5, -15], [-9, -13]];
    if (hair === 'bald') for (const e of [-1, 1]) f.form([[e * 20, 2], [e * 21, -9], [e * 16, -14], [e * 15, -4]], tone, 2, 0);
    else if (hair !== 'cap' && hair !== 'nightcap') f.form(top, tone, 5, 1.6);
    if (hair === 'bun') f.ball(3, -32, 9, 8, tone);
    if (hair === 'child') f.form([[-3, -26], [2, -36], [7, -25]], tone, 1, 0);
    if (hair === 'cap') {
      f.form([[-21, -9, 1], [-19, -24], [0, -34], [19, -24], [21, -9, 1]], tone, 6, 1.6);
      for (let i = -2; i <= 2; i++) pen.line([[i * 7, -30 + Math.abs(i) * 3], [i * 8.4, -13]], shade(tone, 0.16), 1.4);
      pen.rect(-22, -15, 44, 9, lit(tone, 0.3), 4);
      f.ball(0, -36, 6, 6, lit(tone, 0.5));
    }
    if (hair === 'hat') {
      pen.oval(0, -15, 29, 5, shade(tone, 0.4));
      f.form([[-17, -16, 1], [-16, -34], [-3, -33], [14, -35], [17, -16, 1]], shade(tone, 0.2), 5, 1.5);
      pen.rect(-17, -22, 34, 5, shade(tone, 0.6));
    }
    if (hair === 'nightcap') {
      f.form([[-21, -9, 1], [-17, -25], [2, -34], [26, -28], [36, -8], [27, -13], [20, -9, 1]], tone, 5, 1.6);
      pen.rect(-22, -14, 43, 8, '#f1ead9', 4);
      f.ball(36, -5, 5, 5, '#f1ead9');
    }
    if (look.headset) {
      pen.arc(0, -4, 22, Math.PI * 1.04, Math.PI * 1.96, '#2b2d36', 4);
      f.ball(-21, 1, 5, 8, '#3a3d49');
      f.ball(21, 1, 5, 8, '#3a3d49');
      pen.flow([[-21, 7], [-17, 17], [-7, 16]], '#2b2d36', 2.4);
      pen.oval(-6, 15.6, 3, 2.4, '#17181d');
    }
    if (look.scarf) {
      f.form([[-15, 18], [0, 22], [15, 18], [17, 27], [0, 32], [-17, 27]], look.scarf, 4, 1.4);
      f.form([[5, 26], [14, 26], [15, 50], [6, 51]], look.scarf, 3, 1);
    }
    if (eyes === 'hands')
      for (const e of [-1, 1]) {
        f.limb([[e * 25, 46], [e * 25, 22], [e * 13, 4]], coat, 12);
        f.form([[e * 1, -5], [e * 4, -10], [e * 14, -8], [e * 17, 1], [e * 10, 7], [e * 2, 4]], skin, 3, 1.2);
      }
  }, k);
}

const seen = new Map<string, string>();
/** A pen whose colours all stand in the light of the hour (`wash`, `rgb(…)`): daylight colours go in. */
export function litPen(ctx: CanvasRenderingContext2D, wash: string): Pen {
  const by = (wash.match(/\d+/g) ?? []).map(Number);
  const c = (color: string) => {
    if (color.startsWith('rgba')) return color;
    const key = color + wash;
    let out = seen.get(key);
    if (!out) {
      const own = color.startsWith('#') ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) : (color.match(/\d+/g) ?? []).map(Number);
      out = `rgb(${own.map((v, i) => Math.round((v * by[i]) / 255)).join(',')})`;
      if (seen.size > 3000) seen.clear();
      seen.set(key, out);
    }
    return out;
  };
  const p = penOn(ctx);
  return {
    ...p,
    rect: (x, y, w, h, fill, r) => p.rect(x, y, w, h, c(fill), r),
    oval: (x, y, rx, ry, fill, turn) => p.oval(x, y, rx, ry, c(fill), turn),
    poly: (pts, fill) => p.poly(pts, c(fill)),
    blob: (pts, fill) => p.blob(pts, c(fill)),
    line: (pts, stroke, w) => p.line(pts, c(stroke), w),
    flow: (pts, stroke, w) => p.flow(pts, c(stroke), w),
    arc: (x, y, r, from, to, stroke, w) => p.arc(x, y, r, from, to, c(stroke), w),
    text: (words, x, y, size, fill) => p.text(words, x, y, size, c(fill)),
  };
}
