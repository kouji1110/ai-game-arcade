/** The walk between home and work, and the chart of how often one gets wet (lab/kasa.astro). */
import { LIMIT, MOST, needed, share } from '../../lib/lab/kasa';
import { font, hiLine, pen, type Tones } from './kit';

type C = CanvasRenderingContext2D;

/** An open umbrella `r` wide to each side, its rim at (x, y). */
function open(c: C, t: Tones, x: number, y: number, r: number) {
  c.lineCap = 'round';
  c.strokeStyle = t.text;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y + r * 1.25);
  c.stroke();
  c.beginPath();
  c.moveTo(x - r, y);
  c.bezierCurveTo(x - r, y - r, x + r, y - r, x + r, y);
  for (let i = 3; i > 0; i--) {
    const a = x - r + (r * 2 * i) / 3;
    c.quadraticCurveTo(a - r / 3, y - r * 0.22, a - (r * 2) / 3, y);
  }
  c.fillStyle = t.hi;
  c.fill();
  c.stroke();
}
/** A shut umbrella standing on its tip at (x, foot), `h` tall. */
function shut(c: C, t: Tones, x: number, foot: number, h: number) {
  c.strokeStyle = t.text;
  c.lineWidth = 2.5;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x, foot);
  c.lineTo(x, foot - h * 0.86);
  c.arc(x + h * 0.08, foot - h * 0.86, h * 0.08, Math.PI, 0);
  c.stroke();
  c.beginPath();
  c.moveTo(x, foot - h * 0.04);
  c.lineTo(x - h * 0.13, foot - h * 0.62);
  c.lineTo(x + h * 0.13, foot - h * 0.62);
  c.closePath();
  c.fillStyle = t.hi;
  c.fill();
  c.stroke();
}

function house(c: C, t: Tones, x: number, floor: number, w: number, work: boolean) {
  // Pale, so that the walker stands out in front.
  c.save();
  c.globalAlpha = 0.55;
  c.fillStyle = t.muted;
  if (work) {
    const h = w * 1.35;
    c.fillRect(x - w / 2, floor - h, w, h);
    c.fillStyle = t.bg;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) c.fillRect(x - w * 0.34 + col * w * 0.27, floor - h + w * 0.14 + row * w * 0.25, w * 0.14, w * 0.14);
    c.restore();
    return;
  }
  c.fillRect(x - w * 0.42, floor - w * 0.66, w * 0.84, w * 0.66);
  c.beginPath();
  c.moveTo(x - w * 0.56, floor - w * 0.62);
  c.lineTo(x, floor - w * 1.12);
  c.lineTo(x + w * 0.56, floor - w * 0.62);
  c.fill();
  c.fillStyle = t.bg;
  c.fillRect(x - w * 0.12, floor - w * 0.4, w * 0.24, w * 0.4);
  c.restore();
}

function walker(c: C, t: Tones, x: number, floor: number, s: number, stride: number, umbrella: boolean, wet: boolean) {
  c.strokeStyle = t.text;
  c.fillStyle = t.text;
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = s * 0.09;
  const hip = floor - s * 0.36;
  const leg = Math.sin(stride) * s * 0.2;
  c.beginPath();
  c.moveTo(x - leg, floor);
  c.lineTo(x, hip);
  c.lineTo(x + leg, floor);
  c.moveTo(x, hip);
  c.lineTo(x, floor - s * 0.68);
  c.moveTo(x - s * 0.18, floor - s * 0.42);
  c.lineTo(x, floor - s * 0.62);
  c.lineTo(x + s * 0.18, floor - s * (umbrella ? 0.66 : 0.42));
  c.stroke();
  c.beginPath();
  c.arc(x, floor - s * 0.83, s * 0.15, 0, 7);
  c.fill();
  if (umbrella) open(c, t, x + s * 0.18, floor - s * 1.08, s * 0.55);
  if (!wet) return;
  // Drops fly off somebody who has none.
  c.lineWidth = s * 0.06;
  c.beginPath();
  for (const [dx, dy] of [[-0.34, 0.98], [0.34, 0.98], [-0.42, 0.74], [0.42, 0.74], [0, 1.15]]) {
    c.moveTo(x + dx! * s * 0.8, floor - dy! * s);
    c.lineTo(x + dx! * s * 1.2, floor - (dy! + 0.08) * s);
  }
  c.stroke();
}

export interface Scene {
  /** Umbrellas standing at home and at work; one that is being carried is in neither. */
  stands: readonly [number, number];
  /** 0 at home, 1 at work, between while walking. */
  where: number;
  rain: boolean | null;
  carrying: boolean;
  wet: boolean;
  /** Runs the rain and the legs. */
  clock: number;
}
export function drawScene(canvas: HTMLCanvasElement, s: Scene) {
  if (!canvas.clientWidth) return;
  const { c, w, h, t } = pen(canvas);
  const floor = h - 92;
  c.save();
  c.beginPath();
  c.roundRect(0, 0, w, h, 16);
  c.clip();
  c.fillStyle = s.rain ? t.soft : t.bg;
  c.fillRect(0, 0, w, h);
  if (s.rain) {
    c.strokeStyle = t.muted;
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < w / 9; i++) {
      // Two irrational steps scatter the drops without rows.
      const x = ((i * 0.618034) % 1) * w;
      const y = (((i * 0.754878) % 1) * floor + s.clock * 420) % (floor - 16);
      c.moveTo(x, y);
      c.lineTo(x - 4, y + 12);
    }
    c.stroke();
  } else {
    c.beginPath();
    c.arc(w / 2, 46, 24, 0, 7);
    c.fillStyle = t.hi;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = t.text;
    c.stroke();
  }
  const bw = Math.min(110, w * 0.24);
  const ends: [number, number] = [bw * 0.62 + 4, w - bw * 0.62 - 4];
  house(c, t, ends[0], floor, bw, false);
  house(c, t, ends[1], floor, bw, true);
  c.fillStyle = t.muted;
  c.fillRect(0, floor, w, 2);
  const x = ends[0] + (ends[1] - ends[0]) * s.where;
  walker(c, t, x, floor, Math.min(84, w * 0.2), s.where * 40, s.carrying, s.wet);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  ends.forEach((ex, i) => {
    const n = s.stands[i]!;
    // The stand under each place.
    for (let k = 0; k < n; k++) shut(c, t, ex + (k - (n - 1) / 2) * 22 - 2, floor + 52, 44);
    c.fillStyle = t.muted;
    c.beginPath();
    c.roundRect(ex - 34, floor + 38, 68, 20, 6);
    c.fill();
    c.fillStyle = t.text;
    c.font = font(15);
    c.fillText(`${i ? '会社' : '家'} ${n}本`, ex, floor + 75);
  });
  if (s.rain !== null) {
    c.textAlign = 'left';
    c.font = font(16);
    const word = s.rain ? '雨' : '晴れ';
    const wide = c.measureText(word).width + 22;
    c.fillStyle = t.text;
    c.beginPath();
    c.roundRect(10, 10, wide, 32, 16);
    c.fill();
    c.fillStyle = t.bg;
    c.fillText(word, 21, 27);
  }
  c.restore();
}

export interface Chart {
  /** Share of wet walks for each number tried, at index n. */
  dots: readonly (number | undefined)[];
  /** The number the knob stands at. */
  n: number;
  /** The visitor's guess. */
  guess?: number;
  /** Everything has been tried: the computed line is drawn. */
  full: boolean;
}
export function drawChart(canvas: HTMLCanvasElement, { dots, n, guess, full }: Chart) {
  if (!canvas.clientWidth) return;
  const { c, w, h, t } = pen(canvas);
  const [left, right, top, foot] = [40, w - 14, 58, h - 46];
  const most = 0.14;
  const X = (v: number) => left + ((v - 1) / (MOST - 1)) * (right - left);
  const Y = (p: number) => foot - (p / most) * (foot - top);
  c.textBaseline = 'middle';
  c.font = font(12, false);
  for (const p of [0, 0.04, 0.08, 0.12]) {
    c.fillStyle = t.line;
    c.fillRect(left, Y(p), right - left, 1);
    c.fillStyle = t.muted;
    c.textAlign = 'right';
    c.fillText(`${p * 100}%`, left - 6, Y(p));
  }
  c.textAlign = 'center';
  for (const v of [1, 5, 10, 15, 20, 25, 30]) c.fillText(String(v), X(v), foot + 13);
  c.fillText('傘の本数（本）', (left + right) / 2, foot + 34);
  c.textAlign = 'left';
  c.fillText('ぬれた割合', 4, 12);
  // Where the knob stands.
  c.fillStyle = t.muted;
  c.fillRect(X(n), top, 1, foot - top);
  // The 1% line.
  c.strokeStyle = t.text;
  c.lineWidth = 2;
  c.setLineDash([6, 5]);
  c.beginPath();
  c.moveTo(left, Y(LIMIT));
  c.lineTo(right, Y(LIMIT));
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = t.text;
  c.font = font(13);
  // At the left, where the dots are all high above it.
  c.textAlign = 'left';
  c.fillText('1%の線', left + 6, Y(LIMIT) - 11);
  if (guess !== undefined) {
    const x = X(guess);
    c.setLineDash([3, 4]);
    c.beginPath();
    c.moveTo(x, 42);
    c.lineTo(x, foot);
    c.stroke();
    c.setLineDash([]);
    const says = `予想 ${guess}本`;
    const wide = c.measureText(says).width + 18;
    const bx = Math.max(left, Math.min(right - wide, x - wide / 2));
    c.fillStyle = t.hi;
    c.beginPath();
    c.roundRect(bx, 26, wide, 24, 12);
    c.fill();
    c.fillStyle = t.onHi;
    c.textAlign = 'center';
    c.fillText(says, bx + wide / 2, 39);
  }
  if (full) {
    hiLine(c, t, 3, () => {
      for (let v = 1; v <= MOST; v++) c[v > 1 ? 'lineTo' : 'moveTo'](X(v), Y(share(v)));
    });
  }
  c.fillStyle = t.text;
  dots.forEach((p, v) => {
    if (p === undefined) return;
    c.beginPath();
    c.arc(X(v), Y(Math.min(most, p)), v === n ? 6 : 3.5, 0, 7);
    c.fill();
  });
  if (!full) return;
  const best = needed();
  const at: [number, number] = [X(best), Y(share(best))];
  c.beginPath();
  c.arc(...at, 8, 0, 7);
  c.fillStyle = t.hi;
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = t.text;
  c.stroke();
  c.beginPath();
  c.moveTo(at[0], at[1] - 10);
  c.lineTo(at[0], Y(0.05));
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = t.text;
  c.font = font(14);
  c.textAlign = 'center';
  c.fillText(`${best}本で下回る`, Math.min(at[0], right - 52), Y(0.05) - 12);
  c.font = font(12, false);
  c.textAlign = 'right';
  c.fillText('線は計算、点は実験', right, 12);
}
