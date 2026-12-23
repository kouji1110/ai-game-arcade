import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Which game carries which poster font inside, and the files whose words are set in it (`more`: letters made elsewhere).
 * @typedef {{ slug: string, file: string, font: string, weight: number, part?: string, from?: string[], more?: string }} Cut
 * @type {Cut[]}
 */
export const GAME_LETTERS = [
  { slug: 'kitta-hito', file: 'cream', font: 'mochiy-pop-one', weight: 400, from: ['index.html', 'game.js', 'logic.js', 'cakes.js'] },
  { slug: 'sekigae', file: 'chalk', font: 'yusei-magic', weight: 400, from: ['index.html', 'game.js', 'sheets.js', 'logic.js', 'kit.js', 'slate.js'] },
  { slug: 'otsuri', file: 'coin', font: 'dela-gothic-one', weight: 400, from: ['index.html', 'main.js', 'play.js', 'first.js', 'photo.js'] },
  { slug: 'hinata-neko', file: 'maru', font: 'zen-maru-gothic', weight: 900, from: ['index.html', 'game.js', 'photo.js'] },
  { slug: 'kousui-kakuritsu', file: 'kaku', font: 'zen-kaku-gothic-new', weight: 900, from: ['index.html', 'game.js', 'photo.js'] },
  { slug: 'kousui-kakuritsu', file: 'suuji', font: 'anton', part: 'latin', weight: 400, more: '0123456789%+-−/' },
  { slug: 'kairanban', file: 'sen', font: 'stick', weight: 400, from: ['index.html', 'game.js', 'first.js', 'photo.js'] },
  { slug: 'kairanban', file: 'han', font: 'zen-maru-gothic', weight: 900, more: '済' },
];
const kana = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)).join('');
const PLAIN = `${kana(0x3041, 0x3093)}${kana(0x30a1, 0x30f4)}ー々、。・！？「」（）…：／×−+-/:.%&'0123456789０１２３４５６７８９ `;

/**
 * Every letter the game can show: kana, figures, marks and the kanji of its own words. Comments are not shown.
 * @param {Cut} cut
 */
export function lettersOf({ slug, from = [], more = '' }) {
  if (!from.length) return more;
  const text = from.map((f) => readFileSync(join('public/play', slug, f), 'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(^|[^:'"])\/\/.*/g, '$1')).join('');
  return [...new Set(PLAIN + more + (text.match(/[A-Za-z0-9一-龥々！-～×→＋]/g) ?? []).join(''))].sort().join('');
}
