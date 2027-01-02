/** The sheet for a door or a shop (/tools/ehou/): which way to turn for whoever stands before it. Pure: text and SVG only. */
import { ehouOf, setsubunOf } from './ehou';

export const EHOU_SHEET = { width: 840, height: 1170 } as const;
/** An eighth of a turn each, clockwise, from straight ahead of whoever reads the sheet. */
export const TURNS = ['まっすぐ前', '右ななめ前', '右', '右ななめうしろ', 'うしろ', '左ななめうしろ', '左', '左ななめ前'] as const;
const INK = '#1f1a17';
const RED = '#c5301f';

/** The eighth that comes closest to a turn in degrees (positive to the right). */
export const eighth = (turn: number): number => ((Math.round(turn / 45) % 8) + 8) % 8;

export function ehouPaper(year: number, turn: number): string {
  const day = new Date(`${setsubunOf(year)}T00:00:00Z`);
  const week = '日月火水木金土'[day.getUTCDay()];
  const text = (y: number, size: number, words: string, more = '') => `<text x="420" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" ${more}>${words}</text>`;
  // The roll lies on the sheet and its cut end looks the way; it turns about its middle.
  const roll = `<g transform="rotate(${turn * 45} 420 620)"><path d="M420 322l112 128h-64v24h-96v-24h-64Z" fill="${RED}"/>` +
    `<path d="M340 522v332q0 42 80 42t80-42V522Z" fill="${INK}"/><path d="M362 590v250M478 570v250" stroke="#4a5a4c" stroke-width="5" stroke-linecap="round" stroke-dasharray="46 30"/>` +
    `<ellipse cx="420" cy="522" rx="80" ry="40" fill="${INK}"/><ellipse cx="420" cy="522" rx="70" ry="33" fill="#fff"/>` +
    `<rect x="384" y="506" width="32" height="24" rx="5" fill="#f0c02f"/><rect x="420" y="502" width="24" height="18" rx="5" fill="#e98a6a"/><circle cx="436" cy="533" r="10" fill="#5d9a4e"/><circle cx="410" cy="539" r="8" fill="#8a5a34"/></g>`;
  const say = `${TURNS[turn]}を向いて食べる`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 1170" width="840" height="1170" font-family="'Hiragino Sans','Yu Gothic','Noto Sans JP','Noto Sans CJK JP',sans-serif" fill="${INK}"><rect width="100%" height="100%" fill="#fff"/>` +
    text(92, 44, `${year}年の恵方は`) + text(258, 168, ehouOf(year).name) + roll +
    `<rect y="944" width="840" height="140" fill="${INK}"/>` + text(1036, Math.min(64, 760 / say.length), say, 'fill="#fff"') +
    `<text x="44" y="1136" font-size="28" font-weight="700">節分は2月${day.getUTCDate()}日（${week}）</text><text x="796" y="1136" font-size="20" text-anchor="end">この先の町は　ai.degucha.com/tools/ehou/</text></svg>`;
}
