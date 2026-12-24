/** The envelopes on the red cloth and the money that looks out of them, as SVG text. */
import { MONEY, type Counts } from '../../lib/otoshidama';

/** Paper and ink of the twelve envelopes, and one tile of each pattern. Bars in the years use the paper. */
interface Paper {
  paper: string;
  ink: string;
  /** Size of the tile. */
  w: number;
  h: number;
  tile: string;
}

const line = (d: string, width = 1.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}"/>`;
const dots = (list: [number, number, number][]) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`).join('');

export const PAPERS: Paper[] = [
  // 青海波
  { paper: '#1f3a68', ink: '#e9e0c8', w: 24, h: 12, tile: [[12, 12], [0, 6], [24, 6], [12, 0], [0, 18], [24, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y! + 6}" r="11" fill="#1f3a68" stroke="currentColor" stroke-width="1.2"/><circle cx="${x}" cy="${y! + 6}" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/>`).join('') },
  // 麻の葉
  { paper: '#f6ecd2', ink: '#d0674f', w: 24, h: 42, tile: line('M0 0L24 42M24 0L0 42M12 0V42M0 14L12 21 24 14M0 28L12 21 24 28M0 14V28M24 14V28M0 0L12 7 24 0M0 42L12 35 24 42', 1.1) },
  // 市松
  { paper: '#e7ab2e', ink: '#b9552a', w: 20, h: 20, tile: '<path d="M0 0h10v10H0zM10 10h10v10H10z" fill="currentColor"/>' },
  // 矢がすり
  { paper: '#1f7a72', ink: '#d5e4cf', w: 20, h: 26, tile: '<path d="M0 6L5 0V13L0 19zM10 6L5 0V13L10 19zM10 19L15 13V26L10 32zM20 19L15 13V26L20 32zM10 -7L15 -13V0L10 6zM20 -7L15 -13V0L20 6z" fill="currentColor"/>' },
  // 梅
  { paper: '#f0b4b0', ink: '#b23246', w: 34, h: 34, tile: dots([0, 1, 2, 3, 4].flatMap((n): [number, number, number][] => { const a = (n * 72 - 90) * (Math.PI / 180); return [[9 + 4.6 * Math.cos(a), 9 + 4.6 * Math.sin(a), 3.4], [26 + 4.6 * Math.cos(a), 26 + 4.6 * Math.sin(a), 3.4]]; })) },
  // 亀甲
  { paper: '#23201f', ink: '#d9a441', w: 24, h: 42, tile: line('M12 0V7M0 14L12 7 24 14V28L12 35 0 28zM12 35V42', 1.3) + dots([[12, 21, 2.2], [0, 0, 2.2], [24, 0, 2.2], [0, 42, 2.2], [24, 42, 2.2]]) },
  // 雪
  { paper: '#9cc7dc', ink: '#ffffff', w: 26, h: 26, tile: dots([[6, 6, 3.6], [19, 19, 3.6], [19, 6, 1.6], [6, 19, 1.6]]) },
  // しま
  { paper: '#5f8a3a', ink: '#e6edc4', w: 16, h: 16, tile: '<path d="M2 0h5v16H2zM11 0h1.6v16H11z" fill="currentColor"/>' },
  // 七宝
  { paper: '#5d3f74', ink: '#ecc9dc', w: 24, h: 24, tile: [[0, 0], [24, 0], [0, 24], [24, 24], [12, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="currentColor" stroke-width="1.2"/>`).join('') },
  // ひつじ（2027年は、ひつじ年）
  { paper: '#fffdf7', ink: '#3b6b9a', w: 34, h: 30, tile: [[8, 9], [25, 24]].map(([x, y]) => `<path d="M${x! - 3} ${y! + 3}v4M${x! + 3} ${y! + 3}v4" stroke="currentColor" stroke-width="1.6"/><path d="M${x! - 6} ${y}a3 3 0 0 1 3-4 3.400 3.400 0 0 1 6 0 3 3 0 0 1 3 4 3 3 0 0 1-3 4h-6a3 3 0 0 1-3-4z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="${x! + 7}" cy="${y! - 1}" r="2.200" fill="currentColor"/>`).join('') },
  // みかん
  { paper: '#ee7f3b', ink: '#fff0d2', w: 30, h: 30, tile: '<circle cx="8" cy="9" r="5.500" fill="currentColor"/><circle cx="23" cy="24" r="5.500" fill="currentColor"/><path d="M8 4q3-4 6-2-2 3-6 2zM23 19q3-4 6-2-2 3-6 2z" fill="#3f6b34"/>' },
  // こうし
  { paper: '#8d99a0', ink: '#26323a', w: 22, h: 22, tile: line('M5 0V22M9 0V22M0 5H22M0 9H22', 1.2) },
];

export const paperOf = (index: number): Paper => PAPERS[index % PAPERS.length]!;

const NOTE: Partial<Record<number, { fill: string; edge: string; text: string }>> = {
  10000: { fill: '#c79a5e', edge: '#8c6431', text: '1万' },
  5000: { fill: '#9d7dba', edge: '#66478a', text: '5千' },
  1000: { fill: '#6d9cbd', edge: '#3a6888', text: '千' },
};

/** The pieces of one envelope, the largest first. */
export const piecesOf = (counts: Counts): number[] => MONEY.flatMap((m) => Array.from({ length: counts[m] }, () => m));

const note = (m: number, x: number, y: number, w: number, h: number, size: number): string => {
  const n = NOTE[m]!;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${n.fill}" stroke="${n.edge}" stroke-width="1.2"/><text x="${x + 7}" y="${y + size + 3}" font-size="${size}" font-weight="800" fill="#fff" stroke="${n.edge}" stroke-width="2.500" paint-order="stroke">${n.text}</text>`;
};
const coin = (m: number, x: number, y: number, r: number): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${m === 500 ? '#e8c65a' : '#dfe3e6'}" stroke="${m === 500 ? '#9b7a1d' : '#7e888e'}" stroke-width="1.5"/><text x="${x}" y="${y + r * 0.3}" text-anchor="middle" font-size="${r * 0.84}" font-weight="800" fill="#3a3320">${m}</text>`;

/** What looks out at the top: at most five notes, each a little higher than the one before it, coins beside them. */
function peek(counts: Counts): string {
  const all = piecesOf(counts);
  const notes = all.filter((m) => m >= 1000).slice(0, 5);
  const coins = all.filter((m) => m < 1000).slice(0, 4);
  const n = notes.length;
  const behind = notes
    .map((m, i) => `<g transform="rotate(${(i - (n - 1) / 2) * 3.5} 60 120)">${note(m, 20, 44 - (n - i) * 8, 80, 60, 13)}</g>`)
    .join('');
  return `${behind}${coins.map((m, i) => coin(m, 92 - i * 17, 47 - (i % 2) * 3, 13)).join('')}`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** ー and the like lie down between letters that stand under each other. */
const LYING = /[ー〜～\-‐―…]/;

/** One envelope, 120 × 190. The name stands on a white slip, one letter under the other. */
export function bagSvg(index: number, name: string, grade: string, counts: Counts): string {
  const p = paperOf(index);
  const letters = [...name];
  const step = Math.min(17, 78 / Math.max(1, letters.length));
  const size = Math.min(16, step * 0.98);
  const top = 72 + (78 - step * letters.length) / 2;
  const word = letters
    .map((c, i) => {
      const y = top + step * (i + 0.5);
      const lie = LYING.test(c) ? ` transform="rotate(90 60 ${y})"` : '';
      return `<text x="60" y="${y + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="700" fill="#1d1a18"${lie}>${esc(c)}</text>`;
    })
    .join('');
  const id = `od-tile-${index}`;
  return `<svg viewBox="0 0 120 190" aria-hidden="true"><defs><pattern id="${id}" width="${p.w}" height="${p.h}" patternUnits="userSpaceOnUse" color="${p.ink}">${p.tile}</pattern></defs>
<g class="od-peek">${peek(counts)}</g>
<path d="M8 58q52-9 104 0V183a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="${p.paper}"/><path d="M8 58q52-9 104 0V183a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="url(#${id})" opacity=".62"/>
<path d="M8 58q52-9 104 0" fill="none" stroke="#fffdf7" stroke-opacity=".8" stroke-width="2"/>
<rect x="45" y="66" width="30" height="90" rx="2" fill="#fffdf7"/>${word}
<rect x="34" y="161" width="52" height="19" rx="9.500" fill="#b3301f"/><text x="60" y="175" text-anchor="middle" font-size="12.500" font-weight="800" fill="#fff">${esc(grade)}</text></svg>`;
}

/** A pile of the same money on the tray: as many as there are, up to eight. */
export function pileSvg(m: number, n: number): string {
  const shown = Math.min(8, n);
  if (m >= 1000) {
    const list = Array.from({ length: shown }, (_, i) => note(m, 4 + (i % 2) * 2, 30 - i * 3.6, 74, 36, 15)).join('');
    return `<svg viewBox="0 0 84 70" aria-hidden="true">${list}</svg>`;
  }
  const list = Array.from({ length: shown }, (_, i) => coin(m, 42 + (i % 2) * 2, 46 - i * 3.6, 19)).join('');
  return `<svg viewBox="0 0 84 70" aria-hidden="true">${list}</svg>`;
}
