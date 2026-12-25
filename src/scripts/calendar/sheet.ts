import { SITE_NAME } from '../../lib/site';
import { WEEK, YEAR, daysOf, holidayOf, rowsOf, weekdayOf } from '../../lib/calendar/year';
import { marksOf, notesOf, type Hand, type Note } from '../../lib/calendar/story';

/** 紙は A4 たて。長さは mm。 */
export const PAPER = { w: 210, h: 297 } as const;
const TOP = 134; // 絵の帯の高さ
const PIC = TOP * 0.75; // 絵（3:4）の幅
const PAD = 7;
const GRID = { x: PAD, y: TOP + 11, w: PAPER.w - PAD * 2, h: PAPER.h - TOP - 11 - 9 };
const HEAD = 7;
const INK = '#17171a';
const PEN: Record<Hand, { color: string; font: string; size: number }> = {
  n: { color: '#46454c', font: '"Calendar Child"', size: 4.5 },
  h: { color: '#c0281c', font: '"Calendar Red"', size: 3.7 },
  c: { color: '#1d4fae', font: '"Calendar Blue"', size: 3.8 },
  s: { color: '#17171a', font: '"Calendar Brush"', size: 4.6 },
};
const GOTHIC = '"Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", sans-serif';
const FIGURES = '"Bricolage Grotesque Variable", "Hiragino Sans", "Noto Sans JP", sans-serif';

export interface SheetLook {
  month: number;
  first: 0 | 1;
  picture: HTMLImageElement | null;
  /** 絵の題と、作品の種類。紙のいちばん下に、小さく。 */
  credit: string;
  /** よその家の書きこみを出すか。 */
  story: boolean;
  /** 自分の予定。日 → ひとこと。 */
  own: Readonly<Record<number, string>>;
}

/** 毎回おなじ、手書きのゆれ。 */
const shake = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return r! * 0.2126 + g! * 0.7152 + b! * 0.0722;
};
const tones = new WeakMap<HTMLImageElement, string>();
/** 絵のふちに、いちばん多い色。帯は、この色になる。 */
export function toneOf(img: HTMLImageElement): string {
  const known = tones.get(img);
  if (known) return known;
  const c = Object.assign(document.createElement('canvas'), { width: 45, height: 60 }).getContext('2d', { willReadFrequently: true })!;
  c.drawImage(img, 0, 0, 45, 60);
  const bins = new Map<string, number[]>();
  for (const x of [0, 1]) {
    for (let y = 0; y < 60; y++) {
      const [r, g, b] = c.getImageData(x, y, 1, 1).data;
      const key = [r, g, b].map((v) => v! >> 5).join();
      const bin = bins.get(key) ?? [0, 0, 0, 0];
      bins.set(key, [bin[0]! + r!, bin[1]! + g!, bin[2]! + b!, bin[3]! + 1]);
    }
  }
  const [r, g, b, n] = [...bins.values()].sort((p, q) => q[3]! - p[3]!)[0]!;
  const tone = `#${[r, g, b].map((v) => Math.round(v! / n!).toString(16).padStart(2, '0')).join('')}`;
  tones.set(img, tone);
  return tone;
}

/** 紙の上の場所（mm）は、何日か。絵の帯なら 'picture'。 */
export function placeAt(month: number, first: 0 | 1, x: number, y: number): number | 'picture' | null {
  if (x < 0 || x > PAPER.w || y < 0 || y > PAPER.h) return null;
  if (y < TOP) return 'picture';
  const cell = { w: GRID.w / 7, h: (GRID.h - HEAD) / rowsOf(month, first) };
  const [col, row] = [Math.floor((x - GRID.x) / cell.w), Math.floor((y - GRID.y - HEAD) / cell.h)];
  return daysOf(month, first).find((d) => d.col === col && d.row === row)?.day ?? null;
}

/** その日のます（mm）。 */
export function cellOf(month: number, first: 0 | 1, day: number): { x: number; y: number; w: number; h: number } {
  const cell = { w: GRID.w / 7, h: (GRID.h - HEAD) / rowsOf(month, first) };
  const { row, col } = daysOf(month, first)[day - 1]!;
  return { x: GRID.x + col * cell.w, y: GRID.y + HEAD + row * cell.h, ...cell };
}

/** 1か月ぶんを描く。width は、できあがりの画素の幅。at は、紙の左上のかどを置く所（画素）。 */
export function drawSheet(c: CanvasRenderingContext2D, width: number, look: SheetLook, at: readonly [number, number] = [0, 0]): void {
  const { month, first, picture, own } = look;
  c.setTransform(width / PAPER.w, 0, 0, width / PAPER.w, at[0], at[1]);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, PAPER.w, PAPER.h);

  const tone = picture ? toneOf(picture) : '#ffe500';
  const ink = light(tone) > 0.32 ? INK : '#ffffff';
  c.fillStyle = tone;
  c.fillRect(0, 0, PAPER.w, TOP);
  if (picture) c.drawImage(picture, PAPER.w - PIC, 0, PIC, TOP);
  // 月の数字。帯の左いっぱいに
  const text = String(month);
  const room = PAPER.w - PIC - PAD * 2;
  c.fillStyle = ink;
  c.font = `800 100px ${FIGURES}`;
  const m = c.measureText(text);
  const [mw, mh] = [m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent];
  const k = Math.min(room / mw, 96 / mh);
  c.save();
  c.translate(PAD + m.actualBoundingBoxLeft * k, TOP - PAD);
  c.scale(k, k);
  c.fillText(text, 0, 0);
  c.restore();
  c.font = `800 11px ${FIGURES}`;
  c.fillText(String(YEAR), PAD, PAD + 8);

  // 曜日と、日にち
  const rows = rowsOf(month, first);
  const cell = { w: GRID.w / 7, h: (GRID.h - HEAD) / rows };
  c.textAlign = 'center';
  c.fillStyle = INK;
  c.font = `800 4px ${GOTHIC}`;
  for (let i = 0; i < 7; i++) c.fillText(WEEK[(i + first) % 7]!, GRID.x + cell.w * i + 4.2, GRID.y + 3.4);
  c.strokeStyle = INK;
  c.lineWidth = 0.28;
  for (let r = 0; r <= rows; r++) {
    c.globalAlpha = r ? 0.22 : 1;
    c.beginPath();
    c.moveTo(GRID.x, GRID.y + HEAD + r * cell.h);
    c.lineTo(GRID.x + GRID.w, GRID.y + HEAD + r * cell.h);
    c.stroke();
  }
  c.globalAlpha = 1;
  const marks = marksOf(month);
  const spots = new Map<number, [number, number]>();
  for (const { day, row, col } of daysOf(month, first)) {
    const [x, y] = [GRID.x + col * cell.w, GRID.y + HEAD + row * cell.h];
    spots.set(day, [x, y]);
    const holiday = holidayOf(month, day);
    if (holiday || weekdayOf(month, day) === 0) {
      c.fillStyle = '#ffe500';
      c.beginPath();
      c.arc(x + 4.2, y + 4.7, 3.7, 0, 7);
      c.fill();
    }
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.font = `800 5px ${FIGURES}`;
    c.fillText(String(day), x + 4.2, y + 6.5);
    if (holiday) {
      c.textAlign = 'left';
      c.font = `600 ${holiday.length > 6 ? 2 : 2.4}px ${GOTHIC}`;
      const from = look.story && marks[day - 1] !== '-' ? 14.6 : 8.8;
      c.fillText(holiday, x + from, y + 5.6, cell.w - from - 0.6);
    }
    if (look.story) mark(c, marks[day - 1]!, x + 11.2, y + 4.7, day + month * 40);
  }
  if (look.story) for (const n of notesOf(month)) write(c, n, spots.get(n.day)!, cell, month);
  for (const [day, words] of Object.entries(own)) {
    const at = spots.get(Number(day));
    if (at && words) label(c, words, at[0], at[1] + cell.h, cell.w);
  }

  c.textAlign = 'left';
  c.fillStyle = INK;
  c.font = `500 2.4px ${GOTHIC}`;
  c.fillText(`絵: ${look.credit}`, PAD, PAPER.h - 4.6);
  c.textAlign = 'right';
  c.fillText(`${SITE_NAME}  ai.degucha.com`, PAPER.w - PAD, PAPER.h - 4.6);
}

/** 書きこみ。すこし傾き、行の頭もそろわない。 */
function write(c: CanvasRenderingContext2D, n: Note, [x, y]: [number, number], cell: { w: number; h: number }, month: number) {
  const pen = PEN[n.who];
  const lines = n.text.split('\n');
  const room = cell.w * (n.wide ? 2 : 1) - 2.2;
  let size = pen.size;
  c.font = `${pen.size}px ${pen.font}, ${GOTHIC}`;
  const widest = Math.max(...lines.map((l) => c.measureText(l).width));
  if (widest > room) size *= room / widest;
  size = Math.min(size, (cell.h - 9.4) / (lines.length * 1.14));
  const [a, b] = [shake(n.day, month), shake(month, n.day * 3)];
  c.save();
  const top = y + 8.6 + (cell.h - 9.4 - lines.length * size * 1.14) * (0.3 + b * 0.18);
  c.translate(x + 1.3 + (room - Math.min(widest, room)) * (0.3 + a * 0.24), top);
  c.rotate(a * (n.who === 'n' ? 0.05 : 0.022));
  c.fillStyle = pen.color;
  c.textAlign = 'left';
  c.font = `${size}px ${pen.font}, ${GOTHIC}`;
  // 鉛筆は、書体のままだと細くて、離れると読めない
  c.strokeStyle = pen.color;
  c.lineWidth = n.who === 'n' ? 0.16 : 0;
  c.lineJoin = 'round';
  lines.forEach((line, i) => {
    const at = [i ? shake(i, n.day) * 0.5 : 0, size * (0.88 + i * 1.14)] as const;
    c.fillText(line, ...at);
    if (n.who === 'n') c.strokeText(line, ...at);
  });
  c.restore();
}

/** 自分の予定。活字で、黄色い線の上に。 */
function label(c: CanvasRenderingContext2D, words: string, x: number, bottom: number, w: number) {
  c.font = `700 3.1px ${GOTHIC}`;
  const wide = Math.min(c.measureText(words).width, w - 2.6);
  c.fillStyle = '#ffe500';
  c.fillRect(x + 0.6, bottom - 5, wide + 1.6, 4.2);
  c.fillStyle = INK;
  c.textAlign = 'left';
  c.fillText(words, x + 1.4, bottom - 1.8, w - 2.6);
}

/** 朝のさんぽの、しるし。 */
function mark(c: CanvasRenderingContext2D, kind: string, x: number, y: number, seed: number) {
  if (kind === '-') return;
  const [a, b] = [shake(seed, 1), shake(seed, 2)];
  c.save();
  c.translate(x + a * 0.3, y + b * 0.3);
  c.rotate(a * 0.25);
  c.strokeStyle = c.fillStyle = kind === 'c' ? PEN.c.color : PEN.n.color;
  c.lineWidth = 0.42;
  c.lineCap = 'round';
  c.beginPath();
  if (kind === 'x') {
    c.moveTo(-1.7, -1.6);
    c.lineTo(1.7, 1.7);
    c.moveTo(1.6, -1.8);
    c.lineTo(-1.6, 1.7);
    c.stroke();
  } else if (kind === 'p') {
    // 足あと
    c.ellipse(0, 1.05, 1.3, 1.05, 0, 0, 7);
    c.fill();
    for (const [tx, ty] of [[-1.75, -0.35], [-0.65, -1.35], [0.65, -1.35], [1.75, -0.35]] as const) {
      c.beginPath();
      c.ellipse(tx, ty, 0.46, 0.66, tx * 0.25, 0, 7);
      c.fill();
    }
  } else {
    c.ellipse(0, 0, 2 + b * 0.15, 1.85, 0, -1.3 + a * 0.3, 5.25 + a * 0.3);
    c.stroke();
  }
  c.restore();
}
