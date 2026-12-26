/** その貼り紙、何m先から読める？: the sheet itself (screen, print and PDF are one drawing, in mm) and the street with its reader. */
import { MARGIN, cellsOf, type Sheet } from '../lib/harigami';

const FONT = '"Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", sans-serif';
const INK = '#14131c';

/** The tortoise, bowing as far as he goes. Drawn in a box of 100 × 40, his feet on the lower edge. */
function bow(g: CanvasRenderingContext2D) {
  const shape = (color: string, d: string) => {
    g.fillStyle = color;
    g.fill(new Path2D(d));
  };
  shape('#7d9a4f', 'M27 26h13v14H25zM62 26h13l3 14H65zM80 27l12 3-11 4z');
  shape('#a9c074', 'M31 22C22 17 14 19 10 25 6 31 7 37 13 38 20 39 24 34 33 33z');
  shape('#5d7340', 'M24 31C26 10 40 2 54 2 69 2 81 12 84 31z');
  g.strokeStyle = '#40522b';
  g.lineWidth = 1.6;
  g.stroke(new Path2D('M42 30L46 15H62L66 30M46 15L39 7M62 15L69 8M46 15'));
  g.stroke(new Path2D('M13 31q3 2 5 0'));
  g.fillStyle = INK;
  g.fill(new Path2D('M9 35.5h4v1.2H9z'));
}

/** Signs that lie down in upright writing, and those that keep to the upper right of their square. */
const LYING = /^[ー〜～―…‥（）()「」『』【】［］〈〉《》：；＝=\-−–|]$/;
/** One column from `y` down, `x` its middle. */
function column(g: CanvasRenderingContext2D, text: string, size: number, x: number, y: number) {
  g.font = `800 ${size}px ${FONT}`;
  for (const cell of cellsOf(text)) {
    if (/^\s$/.test(cell)) { y += size / 2; continue; }
    g.save();
    g.translate(x, y + size / 2);
    if (/^[、。，．]$/.test(cell)) g.translate(size * 0.6, -size * 0.58);
    else if (/^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]$/.test(cell)) g.translate(size * 0.1, -size * 0.09);
    if (LYING.test(cell)) { g.rotate(Math.PI / 2); if (/^[ー〜～]$/.test(cell)) g.scale(1, -1); }
    // Two figures share one square.
    if (cell.length > 1) g.scale(Math.min(1, (size * 0.96) / g.measureText(cell).width), 1);
    g.fillText(cell, 0, size * 0.04);
    g.restore();
    y += size;
  }
}

/** The whole notice on `g`, whose unit is 1 mm and whose origin is the corner of the first margin. */
export function drawNotice(g: CanvasRenderingContext2D, s: Sheet, kame: boolean) {
  g.fillStyle = INK;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  for (const r of s.lines) {
    if (s.tate) { column(g, r.text, r.size, s.w - r.y - r.size / 2, s.head); continue; }
    g.font = `800 ${r.size}px ${FONT}`;
    const wide = g.measureText(r.text).width;
    g.save();
    g.translate(s.w / 2, r.y + r.size / 2);
    if (wide > s.w) g.scale(s.w / wide, 1);
    g.fillText(r.text, 0, r.size * 0.04);
    g.restore();
  }
  if (!kame) return;
  const k = (s.h * 0.2) / 40;
  g.save();
  g.translate(s.w / 2 - 50 * k, s.h - 40 * k);
  g.scale(k, k);
  bow(g);
  g.restore();
}

/** The notice as it hangs, all its sheets together. */
export function drawHanging(canvas: HTMLCanvasElement, s: Sheet, kame: boolean, long: number) {
  const [w, h] = [s.w + 2 * MARGIN, s.h + 2 * MARGIN];
  const k = long / Math.max(w, h);
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  canvas.style.aspectRatio = `${w} / ${h}`;
  const g = canvas.getContext('2d')!;
  g.scale(k, k);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#e4e1da';
  for (let i = 1; i < s.cols; i++) g.fillRect(MARGIN + (s.w * i) / s.cols - 0.4, 0, 0.8, h);
  for (let i = 1; i < s.rows; i++) g.fillRect(0, MARGIN + (s.h * i) / s.rows - 0.4, w, 0.8);
  g.translate(MARGIN, MARGIN);
  drawNotice(g, s, kame);
}

/** One canvas for every sheet of A4. */
export function pagesOf(s: Sheet, kame: boolean): HTMLCanvasElement[] {
  const [pw, ph] = s.wide ? [297, 210] : [210, 297];
  const k = 6;
  return Array.from({ length: s.cols * s.rows }, (_, n) => {
    const [c, r] = [n % s.cols, Math.floor(n / s.cols)];
    const canvas = document.createElement('canvas');
    canvas.width = pw * k;
    canvas.height = ph * k;
    const g = canvas.getContext('2d')!;
    g.scale(k, k);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, pw, ph);
    g.save();
    g.beginPath();
    g.rect(MARGIN, MARGIN, pw - 2 * MARGIN, ph - 2 * MARGIN);
    g.clip();
    g.translate(MARGIN - c * (pw - 2 * MARGIN), MARGIN - r * (ph - 2 * MARGIN));
    drawNotice(g, s, kame);
    g.restore();
    // Where this sheet goes under the next one: cut along the dashes.
    g.strokeStyle = '#9a978f';
    g.lineWidth = 0.25;
    g.setLineDash([2, 2]);
    g.beginPath();
    if (c < s.cols - 1) g.moveTo(pw - MARGIN, 0), g.lineTo(pw - MARGIN, ph);
    if (r < s.rows - 1) g.moveTo(0, ph - MARGIN), g.lineTo(pw, ph - MARGIN);
    g.stroke();
    return canvas;
  });
}

/* ---------- the street ---------- */
const SHOPS = ['#8fa9a3', '#e2b36b', '#b9cbd3', '#c98a72', '#d9cba4', '#7f97a6'];
export const EDGE = 26;
export interface Street { x: (d: number) => number; html: string; ground: number }
/** `road` metres of a street, the notice at the right end; every shop is 5 m wide, so that the street is a ruler. */
export function street(width: number, height: number, road: number): Street {
  const ground = height - 24;
  const x = (d: number) => width - EDGE - (d / road) * (width - 2 * EDGE);
  let html = '';
  for (let d = 0, i = 0; d < road; d += 5, i++) {
    const [r, l] = [x(d), Math.max(0, x(d + 5))];
    const w = r - l;
    const top = ground - height * (0.5 + 0.13 * ((i * 7) % 4) * 0.5);
    html += `<path d="M${l} ${ground}V${top}H${r}V${ground}z" fill="${SHOPS[i % 6]}"/>`;
    const door = ground - height * 0.27;
    if (i % 3 === 1) html += `<path d="M${l + w * 0.12} ${ground}V${door}H${r - w * 0.12}V${ground}z" fill="#fff0c9"/><path d="M${l + w * 0.5} ${door}V${ground}" stroke="#1d1c2a" stroke-width="1.500" opacity=".5"/>`;
    else html += `<path d="M${l + w * 0.12} ${ground}V${door}H${r - w * 0.12}V${ground}z" fill="#1d1c2a" opacity=".22"/><path d="M${l + w * 0.12} ${door + 9}H${r - w * 0.12}M${l + w * 0.12} ${door + 18}H${r - w * 0.12}M${l + w * 0.12} ${door + 27}H${r - w * 0.12}" stroke="#1d1c2a" stroke-width="1" opacity=".25"/>`;
    html += `<path d="M${l + w * 0.06} ${door}h${w * 0.88}l-3 -9H${l + w * 0.06 + 3}z" fill="${i % 2 ? '#fff8ea' : '#cf3f2b'}"/>`;
  }
  html += `<path d="M0 ${ground}H${width}V${height}H0z" fill="#3a3950"/>`;
  for (let d = 5; d < road; d += 5) html += `<text x="${x(d)}" y="${ground + 17}" text-anchor="middle" fill="#fff3dc" font-size="13" font-weight="800">${d}${d === 5 ? 'm' : ''}</text>`;
  // The wall the notice hangs on, seen from its edge.
  html += `<path d="M${x(0) + 5} ${ground}V${ground - height * 0.62}H${width}V${ground}z" fill="#2f6b6e"/><path d="M${x(0) + 1} ${ground - 50}h4v26h-4z" fill="#fff"/>`;
  return { x, html, ground };
}
/** Somebody in a coat, leaning forward to read; feet at 0, 0, looking to the right. */
export const READER =
  '<g class="hg-legs"><path d="M-2 -22L-6 0h5" fill="none" stroke="#1d1c2a" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 -22L5 0h5" fill="none" stroke="#1d1c2a" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/></g>' +
  '<path d="M-11 -18C-11 -36 -4 -47 4 -47 11 -47 12 -36 10 -18z" fill="#cf3f2b"/><path d="M1 -38L7 -26l9 1" fill="none" stroke="#a52f1f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<circle cx="9" cy="-56" r="9.500" fill="#f2c79e"/><path d="M-1 -56C-3 -69 14 -72 18 -61 12 -62 6 -61 5 -53z" fill="#2b2622"/><path d="M18.500 -57l3 3-3.500 1z" fill="#f2c79e"/><circle cx="14" cy="-56" r="1.400" fill="#1d1c2a"/>' +
  '<path d="M-3 -46C3 -42 10 -43 15 -47L13 -41C8 -38 1 -38 -4 -41zM-2 -43l-9 7 1 5 10 -8z" fill="#ffe9b8"/>';
