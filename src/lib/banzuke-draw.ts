import type { Contest, Ringed } from './banzuke';
import { sayGot } from './banzuke';

/** The ranking sheet as a picture: black on white paper, the first at the right in letters as wide as a hand, the last a thin line. */
export const SHEET = { w: 1080, h: 1440 } as const;
export const FONT = "'Banzuke', 'Hiragino Sans', 'Hiragino Kaku Gothic StdN', 'Noto Sans JP', 'Yu Gothic', sans-serif";
const INK = '#14120f';
const PAPER = '#fdfaf1';
const RED = '#c8281c';

/** One word from top to bottom, every letter stretched to fill the box: that is how the letters of sumo look. */
function column(ctx: CanvasRenderingContext2D, word: string, x: number, y: number, w: number, h: number, fill = INK) {
  const letters = [...word];
  const each = h / letters.length;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 200px ${FONT}`;
  for (const [i, c] of letters.entries()) {
    const m = ctx.measureText(c);
    // What the letter really covers, not its box: no gaps between the letters.
    const [l, r, a, d] = [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
    const small = /[ー・―一]/.test(c);
    const gap = Math.min(each * 0.05, 9);
    ctx.save();
    ctx.translate(x + w / 2, y + each * i + each / 2);
    if (small) {
      if (c !== '・' && c !== '一') ctx.rotate(Math.PI / 2);
      const s = Math.min(w, each) / 200;
      ctx.scale(s, s);
    } else ctx.scale(w / Math.max(60, l + r), (each - gap) / Math.max(60, a + d));
    ctx.fillText(c, (l - r) / 2, (a - d) / 2);
    ctx.restore();
  }
  ctx.restore();
}

/** How wide the columns stand, the first the widest. */
const WIDTHS: Record<number, readonly number[]> = { 2: [62, 38], 3: [46, 32, 22], 4: [38, 27, 20, 15], 5: [33, 24, 18, 14, 11], 6: [30, 22, 16.5, 13, 10, 8.5], 7: [27, 20.5, 15, 12, 10, 8.5, 7], 8: [25, 19, 14, 11.5, 9.5, 8, 7, 6] };

export function drawBanzuke(ctx: CanvasRenderingContext2D, c: Contest, rows: readonly Ringed[]): void {
  const { w, h } = SHEET;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 46, w - 92, h - 92);
  // The left strip: what this is, and who watched over it.
  const strip = 150;
  const left = 46;
  ctx.fillStyle = INK;
  ctx.fillRect(left, 46, strip, h - 92);
  column(ctx, 'うちの番付', left + 27, 76, strip - 54, 660, PAPER);
  const [, m, d] = c.day.split('-').map(Number);
  column(ctx, `${m}月${d}日`, left + 82, 790, 44, 330, '#e9dfc8');
  column(ctx, '行司カメの部長', left + 26, 790, 36, 420, '#e9dfc8');
  // The tortoise with his fan, who lets go of it late.
  ctx.save();
  ctx.translate(left + strip / 2, h - 142);
  ctx.fillStyle = '#8d9d48';
  ctx.beginPath(); ctx.ellipse(40, 8, 17, 13, -0.4, 0, 7); ctx.fill();
  ctx.fillRect(-36, 18, 16, 20); ctx.fillRect(14, 18, 16, 20);
  ctx.fillStyle = '#c78f4f';
  ctx.beginPath(); ctx.moveTo(-50, 24); ctx.quadraticCurveTo(-46, -42, -4, -42); ctx.quadraticCurveTo(34, -42, 38, 24); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(46, 4, 3, 0, 7); ctx.fill();
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.ellipse(46, -52, 17, 20, 0.3, 0, 7); ctx.fill();
  ctx.fillRect(38, -34, 5, 40);
  ctx.restore();

  const x0 = left + strip + 14;
  const room = w - 46 - 14 - x0;
  const parts = WIDTHS[rows.length] ?? WIDTHS[8]!;
  let right = x0 + room;
  for (const [k, r] of rows.entries()) {
    const cw = (room * parts[k]!) / 100;
    const x = right - cw;
    const pad = Math.max(7, cw * 0.07);
    const inner = cw - pad * 2;
    // The rank on top, the name in the ring down to the foot, and below it who that is.
    const rank = Math.min(inner, 120);
    column(ctx, r.rank, x + (cw - rank) / 2, 74, rank, Math.max(150, rank * 1.7), k ? INK : RED);
    const top = 74 + Math.max(150, rank * 1.7) + 26;
    column(ctx, r.ring, x + pad, top, inner, 1012 - top);
    ctx.fillStyle = INK;
    ctx.fillRect(x + pad, 1034, inner, 5);
    const name = Math.min(inner, 64, 250 / Math.max(3, [...r.name].length) + 8);
    column(ctx, r.name, x + (cw - name) / 2, 1056, name, Math.min(236, [...r.name].length * name * 1.04));
    // White stars and black ones.
    const stars = [...Array<number>(r.win).fill(1), ...Array<number>(r.even).fill(2), ...Array<number>(r.lose).fill(0)];
    const across = rows.length < 5 ? Math.min(5, stars.length) : inner > 90 ? 5 : 3;
    const down = Math.ceil(stars.length / across);
    const star = Math.min(13, inner / (across * 2.3), 88 / (down * 2.1));
    for (const [i, s] of stars.entries()) {
      const line = Math.min(across, stars.length - Math.floor(i / across) * across);
      const sx = x + cw / 2 + ((i % across) - (line - 1) / 2) * star * 2.3;
      const sy = 1306 + star + Math.floor(i / across) * star * 2.1;
      ctx.beginPath();
      ctx.arc(sx, sy, star * 0.82, 0, 7);
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.fillStyle = s === 0 ? INK : s === 1 ? '#ffffff' : '#b9b2a2';
      ctx.fill();
      ctx.stroke();
    }
    if (k < rows.length - 1) { ctx.fillStyle = INK; ctx.fillRect(x - 1.5, 60, 3, h - 120); }
    right = x;
  }
}

/** The sheet in words, for whoever cannot see it and for a message. */
export const wordsOf = (rows: readonly Ringed[]): string =>
  rows.map((r) => `${r.rank} ${r.ring}（${r.name}）${r.win}勝${r.lose}敗${r.even ? `${r.even}分` : ''}・${sayGot(r.got, r.best)}`).join('\n');
