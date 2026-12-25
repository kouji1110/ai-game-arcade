/**
 * The platform where the notebook of あしたの人と、交換日記 changes hands: the first screen of /nikki/, in the light
 * of the hour. Two sheets, wide 1440×640 and upright 390×640 (with 255 more on either side for tablets), both standing on their lower edge; the notebook itself
 * and the board are HTML over it (nikki.css, in the same units). What happened on the pages stays on the platform:
 * the left boots, the reader's own animal, the mark they drew for it, and after the last page what the writer promised there.
 */
import { boot, fitted, naname } from './nikki-draw';
import { PAGE_COUNT, moonAge, type Book, type Stroke } from './nikki';

const n = (v: number) => String(Math.round(v * 10) / 10);
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
/** How dark it is outside, 0 to 1, in a Japanese winter. `min` = minutes since midnight. */
export function darkness(min: number): number {
  if (min < 340 || min > 1070) return 1;
  if (min < 440) return 1 - (min - 340) / 100;
  if (min > 960) return (min - 960) / 110;
  return 0;
}
const SKY: readonly [number, string][] = [[0, '#121a3e'], [330, '#1d2450'], [385, '#8a8dc0'], [425, '#f7cfae'], [500, '#bfe0f2'], [900, '#a9d3ec'], [980, '#f3bd86'], [1030, '#a5688c'], [1080, '#2c2c60'], [1170, '#121a3e'], [1440, '#121a3e']];
export function skyOf(min: number): string {
  const i = Math.max(1, SKY.findIndex(([at]) => at > min));
  const [[a, from], [b, to]] = [SKY[i - 1]!, SKY[i]!];
  return mix(from, to, (min - a) / (b - a));
}

const at = (x: number, y: number, s: string, k = 1) => `<g transform="translate(${n(x)} ${n(y)})${k === 1 ? '' : ` scale(${k})`}">${s}</g>`;
const box = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}"/>`;

/** The moon of that evening, as much of it as is lit. */
function moon(x: number, y: number, r: number, age: number, sky: string): string {
  const lit = age / 29.53;
  const k = Math.cos(lit * Math.PI * 2) * r;
  // The lit half is on the right while the moon grows; the other edge is half an ellipse.
  const side = lit < 0.5 ? 1 : 0;
  const d = `M${x} ${y - r}A${r} ${r} 0 0 ${side} ${x} ${y + r}A${n(Math.abs(k))} ${r} 0 0 ${(k > 0) === (lit < 0.5) ? 0 : 1} ${x} ${y - r}Z`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${mix(sky, '#ffffff', 0.09)}"/><path d="${d}" fill="#fff3c9"/>`;
}

/** Roofs on the other side of the tracks, the same ones every day. */
function town(from: number, to: number, y: number, dark: number, c: (hex: string) => string): string {
  let s = '';
  let x = from;
  for (let i = 0; x < to; i++) {
    const w = 46 + ((i * 37) % 44);
    const h = 38 + ((i * 53) % 46);
    const wall = c(['#d9c9b2', '#c7d0d4', '#e2d8c8', '#b9c4b4', '#d6b9a6'][i % 5]!);
    const roof = c(['#6b7f94', '#8c5f52', '#59646e', '#7a6b58'][i % 4]!);
    s += box(x, y - h, w, h, wall) + (i % 3 ? `<path d="M${x - 6} ${y - h}L${x + w / 2} ${y - h - 20}L${x + w + 6} ${y - h}Z" fill="${roof}"/>` : box(x - 3, y - h - 6, w + 6, 8, roof));
    for (let k = 0; k < 2; k++) {
      const on = dark > 0.4 && (i * 7 + k * 5) % 3 !== 0;
      s += box(x + 9 + k * (w / 2 - 4), y - h + 14, 11, 13, on ? '#ffd680' : c('#8fa3b0'));
    }
    x += w + 5 + ((i * 29) % 16);
  }
  return s;
}

/** The hands stand where the station clock has them: three minutes ahead. `min` with its fraction. */
export function hands(min: number): string {
  const m = (min + 3) % 1440;
  const hand = (turn: number, length: number, w: number) => {
    const a = turn * Math.PI * 2;
    return `<path d="M${n(-Math.sin(a) * 10)} ${n(Math.cos(a) * 10)}L${n(Math.sin(a) * length)} ${n(-Math.cos(a) * length)}" stroke="#0f1014" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  return hand((m / 720) % 1, 42, 9) + hand((m / 60) % 1, 64, 6) + '<circle r="7" fill="#0f1014"/>';
}
const clock = (min: number, dark: number, c: (hex: string) => string) =>
  (dark > 0.3 ? `<circle r="128" fill="#ffe500" opacity="${n(dark * 0.1)}"/><circle r="104" fill="#ffe500" opacity="${n(dark * 0.13)}"/>` : '') +
  `<circle r="88" fill="${c('#2a2f38')}"/><circle r="78" fill="${dark > 0.3 ? '#ffe500' : '#fbe53a'}"/>` +
  Array.from({ length: 12 }, (_v, i) => `<path d="M0-68V${i % 3 ? -62 : -54}" stroke="#0f1014" stroke-width="${i % 3 ? 3 : 7}" transform="rotate(${i * 30})"/>`).join('') +
  `<g data-hands>${hands(min)}</g>`;

/** A long bench seen from the front: `w` wide, the front edge of its seat at 0. */
const bench = (w: number, c: (hex: string) => string) => {
  const [wood, light, iron] = [c('#b5794a'), c('#cf9560'), c('#3a4048')];
  const leg = (x: number) => box(x - 7, -120, 14, 120, iron, 4) + box(x - 7, 10, 14, 78, iron) + box(x - 26, 82, 52, 9, iron, 4);
  return leg(44) + leg(w - 44) + (w > 420 ? leg(w / 2) : '') +
    [-116, -84, -52].map((y) => box(0, y, w, 25, wood, 5) + box(0, y, w, 6, light, 3)).join('') +
    box(-10, -14, w + 20, 11, light, 4) + box(-10, -4, w + 20, 18, wood, 5);
};

/** The new notebook, leaning on the back of the bench; its foot at 0,0. */
const second = (c: (hex: string) => string) =>
  `<g transform="rotate(4)">${box(-52, -150, 112, 150, 'rgba(15,16,20,.28)', 5)}${box(-60, -154, 112, 152, c('#2f6f9f'), 5)}${box(-60, -154, 15, 152, c('#1f4d72'), 4)}` +
  `${box(-34, -132, 72, 34, c('#fbf6e8'), 3)}${box(-24, -118, 52, 3, c('#9aa3b2'))}${box(-24, -109, 52, 3, c('#9aa3b2'))}` +
  `${box(-62, -62, 116, 30, c('#fbf6e8'))}${box(-62, -58, 116, 2, c('#d3122f'))}${box(-62, -38, 116, 2, c('#d3122f'))}<path d="M-6-52q8-7 15 0-2 9-15 0Z" fill="${c('#d3122f')}"/></g>` +
  at(64, -3, `<path d="M-30-10l14 8-14 9ZM30-10l-14 8 14 9Z" fill="${c('#ffe98a')}" stroke="${c('#b98a1c')}" stroke-width="2" stroke-linejoin="round"/><circle cy="-3" r="17" fill="${c('#ffd21f')}" stroke="${c('#b98a1c')}" stroke-width="2"/><path d="M-9-7q5-7 11-6" stroke="${c('#fff6cf')}" stroke-width="3.500" fill="none" stroke-linecap="round"/>`, 0.8);

export interface Platform {
  tall?: boolean;
  /** Minutes since midnight in Japan. */
  min: number;
  day: string;
  book: Book;
}
const lines = (a: unknown): Stroke[] => (Array.isArray(a) ? (a as Stroke[]) : []);

export function platform({ tall = false, min, day, book }: Platform): string {
  const dark = darkness(min);
  const sky = skyOf(min);
  const c = (hex: string) => mix(hex, '#141a3c', dark * 0.66);
  const [left, w, h] = tall ? [-255, 900, 640] : [0, 1440, 640];
  const floor = tall ? 420 : 462;
  const iron = c('#4b5663');
  let s = box(left, -400, w, h + 400, sky);
  if (dark > 0.55) {
    const stars = Array.from({ length: tall ? 30 : 44 }, (_v, i) => [left + ((i * 331 + 47) % w), (i * 97 + 20) % (tall ? 250 : 270)] as const);
    s += `<g opacity="${n(dark)}">${stars.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 4 ? 1.5 : 2.4}" fill="#f3f4f6"/>`).join('')}</g>`;
    s += moon(tall ? 58 : 1268, tall ? 196 : 104, tall ? 22 : 34, moonAge(day), sky);
  } else {
    const white = mix('#ffffff', sky, 0.25);
    const cloud = (x: number, y: number, k: number) => at(x, y, `<path d="M0 0Q4-26 34-24 48-48 78-36 112-40 118-14 146-14 148 0Z" fill="${white}"/>`, k);
    s += tall ? cloud(34, 236, 0.5) + cloud(470, 250, 1) + cloud(-210, 220, 0.8) : cloud(520, 300, 1) + cloud(1200, 330, 1.2) + cloud(60, 130, 0.9);
  }
  // Far hills, the town behind the tracks, a fence, the rails.
  let g = `<path d="M0 ${floor - 88}Q${w * 0.16} ${floor - 186} ${w * 0.34} ${floor - 112}T${w * 0.68} ${floor - 128}T${w} ${floor - 104}V${floor}H0Z" fill="${mix(c('#7fa08e'), sky, 0.42)}"/>`;
  g += town(-10, w, floor - 26, dark, (x) => mix(c(x), sky, 0.12));
  g += box(0, floor - 30, w, 30, c('#8d8578'));
  g += Array.from({ length: Math.ceil(w / 34) }, (_v, i) => box(i * 34 + 8, floor - 62, 4, 34, c('#e9ecef'))).join('') + box(0, floor - 56, w, 4, c('#e9ecef')) + box(0, floor - 42, w, 4, c('#e9ecef'));
  g += box(0, floor - 14, w, 4, c('#c3c8cf')) + box(0, floor - 5, w, 5, c('#5a5650'));
  // The platform: its edge, the yellow line one stands behind, the floor.
  g += box(0, floor, w, h - floor, c('#b9bcc0')) + box(0, floor, w, 9, c('#e6e8ea'));
  g += box(0, floor + 20, w, 22, mix(c('#f0c52a'), '#f0c52a', 0.3)) + Array.from({ length: Math.ceil(w / 22) }, (_v, i) => `<circle cx="${i * 22 + 11}" cy="${floor + 31}" r="4.5" fill="${c('#c99a12')}"/>`).join('');
  for (const x of tall ? [-60, 130, 320, 510, 700, 890] : [-60, 180, 420, 660, 900, 1140, 1380]) g += `<path d="M${n(w / 2 + (x - w / 2) * 0.93)} ${floor + 42}L${x} ${h}" stroke="${c('#a4a8ad')}" stroke-width="3"/>`;
  s += at(left, 0, g);
  if (dark > 0.3) {
    const [x, r] = tall ? [190, 300] : [530, 640];
    for (const k of [1, 0.84, 0.68, 0.5]) s += `<ellipse cx="${x}" cy="${h - 44}" rx="${n(r * k)}" ry="${n(92 * k)}" fill="#ffe9a8" opacity="${n(dark * 0.08 * 100) }%"/>`;
  }
  // The clock hangs from the roof; the roof itself is only its edge.
  const [cx, cy, ck] = tall ? [306, 262, 0.56] : [1150, 214, 1];
  s += box(cx - 4, -400, 8, 400 + cy, mix(iron, '#9aa3b2', 0.45)) + at(cx, cy, clock(min, dark, c), ck);
  // What the days left behind.
  const wear = `--text:${dark > 0.5 ? '#f3f4f6' : '#0f1014'};--bg:${c('#ffffff')};--surface-2:${c('#8a93a3')}`;
  const boots = book.length > 3 ? 9 : book.length > 1 ? 11 : 0;
  const under = Array.from({ length: boots }, (_v, i) => `<g transform="rotate(${((i * 7) % 5) * 2 - 4} ${tall ? 80 + i * 21 : 560 + i * 34} ${h - 60})">${at((tall ? 72 : 540) + i * (tall ? 20 : 30) + ((i * 5) % 4) * (tall ? 2 : 4), h - (tall ? 112 : 62) - (i % 3) * 4, boot(), tall ? 0.56 : 0.76)}</g>`).join('');
  const [bx, bw, by] = tall ? [22, 300, 476] : [214, 640, 512];
  s += at(bx, by, bench(bw, c));
  // The notebook (HTML, over this) weighs on the wood: its shadow on the back and on the seat.
  const [sx, sw] = tall ? [248, 22] : [532, 34];
  s += [-116, -84, -52].map((y) => box(sx, by + y, sw, 25, 'rgba(15,16,20,.3)')).join('') + box(sx - (tall ? 176 : 240), by - 14, sw + (tall ? 170 : 232), 8, 'rgba(15,16,20,.34)', 4);
  s += `<g style="${wear}">${under}</g>`;
  // From the day after the fourteenth answer there is a second notebook, still in the band of the shop, one candy on it.
  const last = book.length >= PAGE_COUNT ? book.at(-1)?.on : undefined;
  if (last && day > last) s += at(tall ? 282 : 706, by - 13, second(c), tall ? 0.52 : 0.92);
  const animal = lines(book[2]?.a);
  if (book.length > 3 && animal.length) s += `<g style="${wear}">${tall ? naname(animal, 246, 566, 76, 112) : naname(animal, 890, 604, 150, 190)}</g>`;
  const mark = lines(book[8]?.a);
  if (book.length > 9 && mark.length) {
    const sign = `${box(-5, -170, 10, 170, iron)}${box(-82, -262, 164, 112, '#ffe500', 8)}<g style="--text:#0f1014">${fitted(mark, -70, -254, 140, 96)}</g>`;
    s += tall ? at(316, 440, sign, 0.4) : at(1150, 604, sign, 0.86);
  }
  return s;
}
