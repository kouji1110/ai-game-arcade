/**
 * Six tools for the same shapes (lib/nigaoe-draw.ts). A tool turns a stroke into many small steps, so that the page can
 * show the hand at work; what a tool cannot do (a ball pen has no yellow) it does not do.
 */
import type { Stroke } from '../../lib/nigaoe-draw';
import type { Tool } from '../../lib/nigaoe';

type G = CanvasRenderingContext2D;
export type Step = (g: G) => void;
type Pt = readonly [number, number];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const light = (hex: string) => { const [r, g, b] = rgb(hex); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const isRed = (hex: string) => { const [r, g, b] = rgb(hex); return r > 170 && g < 130 && b < 150; };

/** A line as points about `step` apart, one list for every time the hand is lifted. */
function trace(d: string, step: number): Pt[][] {
  return d.split(/(?=M)/).filter(Boolean).map((piece) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', piece);
    const long = path.getTotalLength();
    const n = Math.max(1, Math.round(long / step));
    return Array.from({ length: n + 1 }, (_, i) => { const p = path.getPointAtLength((long * i) / n); return [p.x, p.y] as const; });
  });
}
/** The hand is never still: a slow wave of its own in each direction. */
function shaky(pts: readonly Pt[], size: number, dice: () => number): Pt[] {
  const [a, b, c, d] = [dice() * 7, dice() * 7, 0.05 + dice() * 0.05, 0.13 + dice() * 0.08];
  return pts.map(([x, y], i) => [x + size * (Math.sin(a + i * c) + 0.5 * Math.sin(b + i * d)), y + size * (Math.cos(b + i * c) + 0.5 * Math.sin(a + i * d))]);
}
const run = (g: G, pts: readonly Pt[]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
const inside = (g: G, d: string, draw: () => void) => { g.save(); g.clip(new Path2D(d)); draw(); g.restore(); };
/** The box round some points. */
const boxOf = (lines: readonly Pt[][]) => { const all = lines.flat(); const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])]; return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const; };

/** Slanting lines over a shape, `gap` apart, going to and fro as a hand does. */
function hatch(d: string, gap: number, slope: number, dice: () => number, draw: (g: G, pts: Pt[]) => void): Step[] {
  const [x0, y0, x1, y1] = boxOf(trace(d, 12));
  const steps: Step[] = [];
  const reach = (y1 - y0) * slope;
  for (let x = x0 - Math.max(0, reach); x < x1 + Math.max(0, -reach) + gap; x += gap * (0.8 + dice() * 0.4)) {
    const [from, to] = [[x + (dice() - 0.5) * 8, y0 - 4], [x + reach + (dice() - 0.5) * 8, y1 + 4]] as const;
    const n = Math.max(2, Math.round((y1 - y0) / 12));
    const pts = shaky(Array.from({ length: n + 1 }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n] as const), 1.6, dice);
    steps.push((g) => inside(g, d, () => draw(g, pts)));
  }
  return steps;
}
const blankOut = (d: string): Step => (g) => { g.fillStyle = '#ffffff'; g.fill(new Path2D(d)); };

/** Wax that only takes on the tops of the paper's grain. */
function wax(g: G, pts: readonly Pt[], wide: number, colour: string, dice: () => number) {
  g.fillStyle = colour;
  for (const [x, y] of pts) {
    for (let k = 0; k < wide * 1.1; k++) {
      const [r, t] = [Math.sqrt(dice()) * wide * 0.5, dice() * 6.283];
      const [px, py] = [x + r * Math.cos(t), y + r * Math.sin(t)];
      const grain = Math.sin(px * 1.9 + Math.sin(py * 0.7) * 2) * Math.sin(py * 2.3 + Math.sin(px * 0.9) * 2);
      if (grain < -0.28) continue;
      g.globalAlpha = 0.5 + dice() * 0.45;
      g.fillRect(px, py, 1.6 + dice() * 1.5, 1.6 + dice() * 1.5);
    }
  }
  g.globalAlpha = 1;
}
const pull = (g: G, pts: readonly Pt[], wide: number, colour: string, alpha = 1) => {
  g.globalAlpha = alpha; g.strokeStyle = colour; g.lineWidth = wide; g.lineCap = g.lineJoin = 'round';
  run(g, pts); g.stroke(); g.globalAlpha = 1;
};

type Hand = (s: Stroke, dice: () => number) => Step[];
const HANDS: Readonly<Record<Tool, Hand>> = {
  crayon: ({ d, f, s, w = 1 }, dice) => [
    ...(f ? [blankOut(d), ...(f === '#ffffff' ? [] : hatch(d, 11, 0.45, dice, (g, pts) => wax(g, pts.flatMap((p, i) => (i ? [[(p[0] + pts[i - 1]![0]) / 2, (p[1] + pts[i - 1]![1]) / 2] as const, p] : [p])), 13, f, dice)))] : []),
    ...(s ? trace(d, 3).map((pts): Step => (g) => wax(g, shaky(pts, 2.6, dice), 9 * w ** 0.7, s === '#23262f' ? '#3b2f2c' : s, dice)) : []),
  ],
  pencil: ({ d, f, s, w = 1 }, dice) => {
    const dark = f ? 1 - light(f) : 0;
    return [
      ...(f ? [blankOut(d), ...(dark < 0.1 ? [] : hatch(d, dark > 0.75 ? 4.5 : dark > 0.4 ? 8 : 15, -0.7, dice, (g, pts) => pull(g, pts, dark > 0.75 ? 4 : 2.2, '#4a4c54', dark > 0.75 ? 0.8 : 0.5)))] : []),
      ...(s ? trace(d, 5).flatMap((pts) => [0, 1, 2].map((): Step => (g) => pull(g, shaky(pts, 1.9, dice), 2.6 * w ** 0.6, '#3a3c44', 0.55))) : []),
    ];
  },
  pen: ({ d, f, s, w = 1 }, dice) => {
    const [dark, ink] = [f ? 1 - light(f) : 0, f && isRed(f) ? '#c8322c' : '#2540a4'];
    return [
      ...(f ? [blankOut(d), ...(dark < 0.2 ? [] : [0.5, -0.5].slice(0, dark > 0.5 ? 2 : 1).flatMap((slope) => hatch(d, dark > 0.75 ? 6 : 10, slope, dice, (g, pts) => pull(g, pts, 2, ink, 0.85))))] : []),
      ...(s ? trace(d, 5).flatMap((pts) => [0, 1].slice(0, w < 0.7 ? 1 : 2).map((): Step => (g) => pull(g, shaky(pts, 2, dice), 2.5 * w ** 0.5, isRed(s) ? '#c8322c' : '#2540a4', 0.9))) : []),
    ];
  },
  brush: ({ d, f, s, w = 1 }, dice) => [
    ...(f ? [blankOut(d), ((g) => { if (f === '#ffffff') return; const dark = light(f) < 0.3; g.globalAlpha = dark ? 0.86 : light(f) > 0.8 ? 0.28 : 0.5; g.fillStyle = dark ? '#2a2927' : isRed(f) ? '#c8322c' : light(f) > 0.8 ? f : '#8d8a84'; g.fill(new Path2D(d)); g.globalAlpha = 1; }) as Step] : []),
    ...(s ? trace(d, 2.5).map((raw): Step => (g) => {
      const pts = shaky(raw, 1.8, dice);
      const [n, full, drop] = [pts.length, 13 * w ** 0.7, dice() * 6];
      g.fillStyle = '#1f1e1c';
      pts.forEach(([x, y], i) => {
        const t = i / Math.max(1, n - 1);
        // Pressed at the start, thin on the way, and let go at the end
        const press = full * (0.36 + 0.5 * Math.exp(-i / 9) + 0.24 * Math.sin(drop + t * 9)) * Math.min(1, (n - i) / 14 + 0.12);
        g.beginPath(); g.ellipse(x, y, Math.max(0.8, press * 0.62), Math.max(0.6, press * 0.46), -0.7, 0, 7); g.fill();
      });
    }) : []),
  ],
  marker: ({ d, f, s, w = 1 }, dice) => [
    ...(f ? [blankOut(d), ...(f === '#ffffff' ? [] : [((g) => { g.globalAlpha = 0.72; g.fillStyle = f; g.fill(new Path2D(d)); g.globalAlpha = 1; }) as Step, ...hatch(d, 24, 0.1, dice, (g, pts) => pull(g, pts, 17, f, 0.35))])] : []),
    ...(s ? trace(d, 6).map((pts): Step => (g) => pull(g, shaky(pts, 1.7, dice), 9.5 * w ** 0.7, s === '#23262f' ? '#17181c' : s)) : []),
  ],
  // Paper has no lines: what others draw as one is a narrow strip here, and curves have corners.
  scissors: ({ d, f, s, w = 1 }, dice) => {
    const cut = (gap: number) => trace(d, gap).map((pts) => pts.map(([x, y]) => [x + (dice() - 0.5) * 3, y + (dice() - 0.5) * 3] as const));
    if (f) return cut(17).map((pts): Step => (g) => { run(g, pts); g.closePath(); g.fillStyle = f === '#ffffff' ? '#eceae4' : f; g.fill(); });
    return s ? cut(22).map((pts): Step => (g) => { g.lineCap = 'butt'; g.lineJoin = 'bevel'; g.strokeStyle = s; g.lineWidth = 8.5 * w ** 0.7; run(g, pts); g.stroke(); }) : [];
  },
};
export const stepsOf = (tool: Tool, strokes: readonly Stroke[], dice: () => number): Step[] => strokes.flatMap((s) => HANDS[tool](s, dice));
