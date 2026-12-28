/** Thick letters that stand on the glass, for 「机に置くと、立つ」 (src/lib/tatsu.ts). */
import { eyeAt, flat, itemOf, rowsOf, SHEET, SHEET_H } from '../lib/tatsu';

const FACE = "900 100px 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Noto Sans CJK JP', 'Yu Gothic', Meiryo, sans-serif";
const FRONT = ['#d8402c', '#20325c'];
const SIDE = ['#9c2c1c', '#131f3f'];
const THICK = 4.5;
/** The shadow goes to the right and towards the eye, as in the pictures. */
const SUN = { x: 0.42, y: -0.5 };

/** One row of letters in one colour, `q` pixels to the millimetre: `mm` wide each and `tall` times as high. */
function row(text: string, mm: number, tall: number, q: number, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const x = c.getContext('2d')!;
  const size = mm * q;
  const font = FACE.replace('100px', `${size}px`);
  x.font = font;
  c.width = Math.ceil([...text].reduce((sum, l) => sum + x.measureText(l).width, 0) + size * 0.1);
  c.height = Math.ceil(size * tall);
  x.font = font;
  x.fillStyle = color;
  // Every letter stands on its own lowest ink: on one line some of them would float.
  x.setTransform(1, 0, 0, tall, 0, 0);
  let left = size * 0.05;
  for (const l of text) {
    const ink = x.measureText(l);
    x.fillText(l, left, size - ink.actualBoundingBoxDescent);
    left += ink.width;
  }
  return c;
}

export function drawJi(canvas: HTMLCanvasElement, text: string, deg: number, px: number): void {
  const eye = eyeAt(deg);
  canvas.width = Math.round(SHEET.w * px);
  canvas.height = Math.round(SHEET_H * px);
  const g = canvas.getContext('2d')!;
  g.fillStyle = itemOf('ji').ground;
  g.fillRect(0, 0, canvas.width, canvas.height);
  const at = (x: number, y: number) => [(x + SHEET.w / 2) * px, (SHEET.y1 - y) * px] as const;
  const rows = rowsOf(text);
  const most = Math.max(...rows.map((r) => [...r].length));
  // The letters may be as wide as the narrowest phone shows, larger when there are few of them.
  const mm = Math.min(rows.length > 1 ? 19 : 28, 53 / most);
  // Small ones stand tall, so that there is something to stand up.
  const tall = Math.min(1.9, (rows.length > 1 ? 21 : 28) / mm);
  const lines = rows.map((r, i) => ({ text: r, y: rows.length > 1 ? (i === 0 ? 16 : -9) : 0, i }));

  const dark = document.createElement('canvas');
  dark.width = canvas.width;
  dark.height = canvas.height;
  const s = dark.getContext('2d')!;
  for (const l of lines) {
    const ink = row(l.text, mm, tall, px, '#3a2412');
    for (let t = 0; t <= THICK; t += 0.25) {
      const [x0, y0] = at(0, l.y + t);
      // Upright (x, z) falls on (x + z·SUN.x, y + z·SUN.y): a slanted copy of the same letters.
      s.setTransform(1, 0, -SUN.x, SUN.y, x0, y0);
      s.drawImage(ink, -ink.width / 2, -ink.height);
    }
  }
  // Soft at the edge without `filter`, which older Safari does not know.
  for (let i = 0; i < 24; i++) {
    g.globalAlpha = 0.018;
    // A sunflower's seeds: spread evenly, no rings.
    const [a, r] = [i * 2.4, Math.sqrt(i / 24) * px * 0.8];
    g.drawImage(dark, Math.cos(a) * r, Math.sin(a) * r);
  }
  g.globalAlpha = 1;

  for (const l of lines) {
    const layers = Math.max(12, Math.round(THICK * px * 0.7));
    const [front, side] = [row(l.text, mm, tall, px, FRONT[l.i]!), row(l.text, mm, tall, px, SIDE[l.i]!)];
    for (let n = 0; n <= layers; n++) {
      const ink = n === layers ? front : side;
      const y = l.y + THICK * (1 - n / layers);
      // A line across an upright letter stays a line across the glass, only longer and farther away.
      for (let v = 0; v < ink.height; v++) {
        const low = flat(eye, 0, y, (ink.height - v - 1) / px);
        const high = flat(eye, 0, y, (ink.height - v) / px);
        const w = (ink.width / px) * high.k;
        const [x0, y0] = at(-w / 2, high.y);
        g.drawImage(ink, 0, v, ink.width, 1, x0, y0, w * px, (high.y - low.y) * px + 0.6);
      }
    }
  }
}
