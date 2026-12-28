/** The pictures of /lab/gyakuten/: one year as a line above and below the middle, bars of many homes, a square of dots. */
import { font, type Tones } from './kit';

type C = CanvasRenderingContext2D;

/** The year as far as `upto` days; a ring where the lead has passed to the other. */
export function drawYear(c: C, w: number, h: number, t: Tones, path: readonly number[] | null, upto: number, turns: readonly number[]): void {
  const [left, right, top, low] = [8, 10, 30, h - 28];
  const mid = (top + low) / 2;
  const days = path ? path.length - 1 : 365;
  const most = Math.max(24, ...(path ?? []).map(Math.abs));
  const x = (d: number) => left + (d / days) * (w - left - right);
  const y = (v: number) => mid - (v / most) * ((low - top) / 2);
  c.fillStyle = t.soft;
  c.fillRect(left, mid, w - left - right, low - mid);
  c.fillStyle = t.text;
  c.fillRect(left, mid - 1, w - left - right, 2);
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.font = font(14);
  c.fillText('上は兄がリード', left, 18);
  c.fillText('下は妹がリード', left, h - 8);
  c.textAlign = 'right';
  c.fillStyle = t.muted;
  c.font = font(13);
  c.fillText(path && upto < days ? `${upto}日め` : '1年後', w - right, h - 8);
  if (!path) return;
  c.beginPath();
  c.moveTo(x(0), y(0));
  for (let d = 1; d <= upto; d++) c.lineTo(x(d), y(path[d]!));
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = t.text;
  c.lineWidth = 2;
  c.stroke();
  for (const d of turns) {
    if (d > upto) break;
    // The ring stands on the middle line, where the two were level just before.
    c.beginPath();
    c.arc(x(d - 1), mid, 5, 0, 7);
    c.fillStyle = t.bg;
    c.fill();
    c.lineWidth = 2.5;
    c.stroke();
  }
}

/**
 * Bars of how many homes fell on each place. `shown`: 0 to 1, how far they have risen. `calc`: what the sum says,
 * a mark over each bar. `labels`: words under some of them.
 */
export function drawBars(c: C, w: number, h: number, t: Tones, bars: readonly number[], shown: number, labels: readonly (readonly [number, string])[], calc?: readonly number[], values = false): void {
  const [left, top, low] = [8, values ? 24 : 10, h - 26];
  const bw = (w - left * 2) / bars.length;
  const most = Math.max(...bars, ...(calc ?? []));
  const tall = (v: number) => (v / most) * (low - top);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'center';
  bars.forEach((v, i) => {
    const at = left + i * bw;
    c.fillStyle = t.text;
    const high = tall(v) * shown;
    c.fillRect(at + 1, low - high, Math.max(1.5, bw - 2), high);
    if (values && shown >= 1) {
      c.font = font(13);
      c.fillText(String(v), at + bw / 2, low - high - 6);
    }
  });
  if (calc) {
    c.fillStyle = t.muted;
    calc.forEach((v, i) => c.fillRect(left + i * bw, low - tall(v) - 1.5, bw, 3));
  }
  c.fillStyle = t.line;
  c.fillRect(left, low, w - left * 2, 1.5);
  c.font = font(13);
  c.fillStyle = t.muted;
  for (const [i, words] of labels) {
    const half = c.measureText(words).width / 2;
    c.fillText(words, Math.max(half + 2, Math.min(w - half - 2, left + (i + 0.5) * bw)), h - 8);
  }
}

/** A thousand homes as dots, the first `dark` of them filled. */
export function drawHomes(c: C, w: number, h: number, t: Tones, dark: number): void {
  const cols = w > 520 ? 50 : 40;
  const cell = Math.min(w / cols, h / Math.ceil(1000 / cols));
  const left = (w - cols * cell) / 2;
  for (let i = 0; i < 1000; i++) {
    c.fillStyle = i < dark ? t.text : t.line;
    c.fillRect(left + (i % cols) * cell + 1, Math.floor(i / cols) * cell + 1, cell - 2, cell - 2);
  }
}
