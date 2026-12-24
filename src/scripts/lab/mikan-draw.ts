/** Mikans on a 2D canvas (lab/mikan.astro): flat colours, a few dimples, a stem. A mikan is orange in both themes. */
import { BOX, bestPass, chance, type Tally } from '../../lib/lab/mikan';
import { font, hiLine, pen } from './kit';

const PEEL = '#ff9412';
const RIND = '#c25e00';
const LIGHT = '#ffb24a';
const LEAF = '#2f7d32';

/** A mikan `d` wide, sitting with its foot at (x, foot). */
export function drawMikan(c: CanvasRenderingContext2D, x: number, foot: number, d: number) {
  const [rx, ry] = [d / 2, d * 0.43];
  const y = foot - ry;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  c.fillStyle = PEEL;
  c.fill();
  c.lineWidth = Math.max(1, d * 0.018);
  c.strokeStyle = RIND;
  c.stroke();
  if (d >= 26) {
    // The shine is a flat patch, and the peel has its dimples.
    c.beginPath();
    c.ellipse(x - rx * 0.45, y - ry * 0.34, rx * 0.2, ry * 0.3, 0.8, 0, 7);
    c.fillStyle = LIGHT;
    c.fill();
    c.fillStyle = RIND;
    for (const [dx, dy] of [[0.5, 0.1], [0.3, 0.45], [0.62, 0.34], [-0.05, 0.6], [0.12, 0.22], [-0.55, 0.28], [-0.28, 0.5], [0.7, -0.12]]) {
      c.beginPath();
      c.arc(x + dx! * rx, y + dy! * ry, Math.max(0.7, d * 0.011), 0, 7);
      c.fill();
    }
  }
  // The stem: a small green star, and a leaf when there is room for one.
  const top = y - ry * 0.86;
  const s = Math.max(2, d * 0.08);
  c.fillStyle = LEAF;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const [a, r] = [(i / 10) * Math.PI * 2 - Math.PI / 2, i % 2 ? s * 0.45 : s];
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, top + Math.sin(a) * r * 0.6);
  }
  c.fill();
  if (d < 40) return;
  c.beginPath();
  c.moveTo(x + s * 0.3, top);
  c.quadraticCurveTo(x + d * 0.14, top - d * 0.18, x + d * 0.32, top - d * 0.07);
  c.quadraticCurveTo(x + d * 0.18, top + d * 0.05, x + s * 0.3, top);
  c.fill();
}

/** The belt, and the one mikan on it. `shift` moves it: 0 is in front of the eye, 1 gone to the left, -1 still to the right. */
export function drawBelt(canvas: HTMLCanvasElement, now: { width: number; shift: number } | null, count: string) {
  if (!canvas.clientWidth) return;
  const { c, w, h, t } = pen(canvas);
  const widest = Math.min(w * 0.9, h - 50, 330);
  const floor = h - 40;
  const move = now?.shift ?? 0;
  c.fillStyle = t.soft;
  c.beginPath();
  c.roundRect(0, floor, w, 30, 15);
  c.fill();
  // The rollers turn as the mikan goes by.
  c.fillStyle = t.muted;
  const step = 34;
  for (let x = ((-move * w) % step + step) % step; x < w; x += step) {
    if (x < 8 || x > w - 8) continue;
    c.beginPath();
    c.arc(x, floor + 15, 6, 0, 7);
    c.fill();
  }
  if (now) drawMikan(c, w / 2 - now.shift * (w / 2 + widest / 2), floor + 1, now.width * widest);
  c.fillStyle = t.muted;
  c.font = font(15);
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.fillText(count, 4, 4);
}

export interface Tray {
  widths: readonly number[];
  /** How many have gone by and can be seen here. */
  shown: number;
  mine?: number;
  /** Told only when the round is over. */
  largest?: number;
}
/** The ones that went by, in their order, six to a row and all to the same scale. */
export function drawTray(canvas: HTMLCanvasElement, tray: Tray) {
  if (!canvas.clientWidth) return;
  const { c, w, t } = pen(canvas);
  const cell = w / 6;
  const rows = Math.ceil(tray.widths.length / 6);
  const tall = canvas.clientHeight / rows;
  const widest = Math.min(cell - 8, tall - 22);
  tray.widths.forEach((width, i) => {
    const [x, y] = [(i % 6) * cell, Math.floor(i / 6) * tall];
    c.beginPath();
    c.roundRect(x + 2, y + 2, cell - 4, tall - 4, 12);
    c.fillStyle = i === tray.mine ? t.hi : t.bg;
    c.fill();
    if (i === tray.largest) {
      c.lineWidth = 3;
      c.strokeStyle = t.text;
      c.stroke();
    }
    c.fillStyle = i === tray.mine ? t.onHi : t.muted;
    c.font = font(11);
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillText(String(i + 1), x + 8, y + 6);
    if (i < tray.shown) drawMikan(c, x + cell / 2, y + tall - 8, width * widest);
  });
}

/** A whole box of 100 at once, ten to a row: those let go are pale, the taken one stands on yellow. */
export function drawBox(canvas: HTMLCanvasElement, sizes: readonly number[], pass: number, mine: number, largest: number) {
  if (!canvas.clientWidth) return;
  const { c, w, t } = pen(canvas);
  const cell = w / 10;
  sizes.forEach((size, i) => {
    const [x, y] = [(i % 10) * cell, Math.floor(i / 10) * cell];
    c.beginPath();
    c.roundRect(x + 1.5, y + 1.5, cell - 3, cell - 3, cell * 0.2);
    c.fillStyle = i === mine ? t.hi : i < pass ? t.soft : t.bg;
    c.fill();
    if (i === largest) {
      c.lineWidth = 3;
      c.strokeStyle = t.text;
      c.stroke();
    }
    drawMikan(c, x + cell / 2, y + cell * 0.93, cell * 0.86 * (0.3 + 0.7 * size));
  });
}

export interface Curve {
  /** One tally for each number let pass that has been tried in the sweep. */
  swept: readonly (Tally | undefined)[];
  /** The number the knob stands at. */
  pass: number;
  /** The whole sweep is done: the best is marked and the exact line drawn. */
  full: boolean;
}
export function bestOf(swept: Curve['swept']): number {
  let best = 0;
  swept.forEach((s, i) => {
    if (s && s.won / s.times > (swept[best]?.won ?? 0) / (swept[best]?.times ?? 1)) best = i;
  });
  return best;
}
export function drawCurve(canvas: HTMLCanvasElement, { swept, pass, full }: Curve) {
  if (!canvas.clientWidth) return;
  const { c, w, h, t } = pen(canvas);
  const [left, right, top, foot] = [40, w - 12, 34, h - 44];
  const most = 0.45;
  const X = (r: number) => left + (r / (BOX - 1)) * (right - left);
  const Y = (p: number) => foot - (p / most) * (foot - top);
  c.font = font(12, false);
  c.textBaseline = 'middle';
  for (const p of [0, 0.1, 0.2, 0.3, 0.4]) {
    c.fillStyle = t.line;
    c.fillRect(left, Y(p), right - left, 1);
    c.fillStyle = t.muted;
    c.textAlign = 'right';
    c.fillText(`${p * 100}%`, left - 6, Y(p));
  }
  c.textAlign = 'center';
  c.textBaseline = 'top';
  for (const r of [0, 20, 40, 60, 80, 99]) c.fillText(String(r), X(r), foot + 6);
  c.fillText('はじめに見送る数（個）', (left + right) / 2, foot + 24);
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.fillText('いちばん大きいのが取れた割合', 4, 4);
  // Where the knob stands.
  c.fillStyle = t.muted;
  c.fillRect(X(pass), top, 1, foot - top);
  c.fillStyle = t.muted;
  swept.forEach((s, r) => {
    if (!s) return;
    c.beginPath();
    c.arc(X(r), Y(s.won / s.times), Math.max(2.2, Math.min(4, w / 200)), 0, 7);
    c.fill();
  });
  if (!full) return;
  c.beginPath();
  for (let r = 0; r < BOX; r++) c[r ? 'lineTo' : 'moveTo'](X(r), Y(chance(r)));
  c.strokeStyle = t.text;
  c.lineWidth = 2;
  c.lineJoin = 'round';
  c.stroke();
  // The top of the computed line: the dots near it are too close together for one experiment to choose.
  const best = bestPass();
  const at: [number, number] = [X(best), Y(chance(best))];
  hiLine(c, t, 4, () => {
    c.moveTo(at[0], foot);
    c.lineTo(...at);
  });
  c.beginPath();
  c.arc(...at, 8, 0, 7);
  c.fillStyle = t.hi;
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = t.text;
  c.stroke();
  c.fillStyle = t.text;
  c.font = font(14);
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  const says = `てっぺんは${best}個`;
  c.lineWidth = 8;
  c.lineJoin = 'round';
  c.strokeStyle = t.surface;
  c.strokeText(says, at[0] + 14, at[1] - 16);
  c.fillText(says, at[0] + 14, at[1] - 16);
  c.font = font(12, false);
  c.textAlign = 'right';
  c.fillStyle = t.text;
  c.fillText('線は計算、点は実験', right, Y(0.42));
}

