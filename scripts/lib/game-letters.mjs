import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const TAKO = ['index.html', 'game.js', 'alive.js', 'logic.js', 'letters.js'];
/**
 * Which game carries which poster font inside, and the files whose words are set in it (`more`: letters made elsewhere; `only`: for a heavy
 * brush, just the Japanese letters really used, of this sort).
 * @typedef {{ slug: string, file: string, font: string, weight: number, part?: string, from?: string[], more?: string, only?: RegExp, licence?: string }} Cut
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
  { slug: 'mannaka-no-ji', file: 'mon', font: 'shippori-mincho-b1', weight: 800, more: 'まんなかの字今日の5問第問目はじめの1問れんしゅうむずかしさ遊び方つぎの問題へ結果を見るとじる画面コピーヒントとばす四つとも熟語になる字は矢印の向きに字ずつ読むはやく答えるほど高い点回で点へるまちがい（）？・、＋月日済み0123456789:' },
  { slug: 'jubako-zume', file: 'kai', font: 'kaisei-tokumin', weight: 800, more: '今日の重箱ふだんまず3枚だけ得点表音入切とじるタイトルへもう一度結果をコピーしました失敗遊び方ためす四つぞろい彩り順同じ色三二×2ひと組＋なかのお弁当ませち料亭家宝寿一五六七八九紅金黒緑列でつぎから始め0123456789+' },
  { slug: 'daiya', file: 'dia', font: 'm-plus-1', weight: 900, from: ['index.html', 'game.js', 'sheets.js', 'lead.js', 'logic.js', 'photo.js'] },
  { slug: 'nagashi-somen', file: 'maru', font: 'zen-maru-gothic', weight: 900, from: ['index.html', 'game.js', 'logic.js'] },
  { slug: 'nagashi-somen', file: 'some', font: 'kaisei-tokumin', weight: 800, more: '0123456789:Lv.分秒今日の問ぴったり目そろいましレベル遊び方ここでやめすか？' },
  { slug: 'oshiire', file: 'rock', font: 'rocknroll-one', weight: 400, from: ['index.html', 'game.js', 'lead.js'] },
  { slug: 'yuki-no-ashiato', file: 'maru', font: 'zen-maru-gothic', weight: 900, from: ['index.html', 'game.js', 'paint.js'] },
  { slug: 'ichijiya', file: 'anti', font: 'zen-antique', weight: 400, more: 'ぁあぃいぅうぇえぉおかがきぎくぐけげこごさざしじすずせぜそぞただちぢっつづてでとどなにぬねのはばぱひびぴふぶぷへべぺほぼぽまみむめもゃやゅゆょよらりるれろわをんー、。「」（）！・／0123456789一字屋今日客売入目人手回赤品物影遠早同店短方度次光押言葉組ヒントしょう' },
  { slug: 'hitori-osouji', file: 'kaku', font: 'zen-kaku-gothic-new', weight: 900, from: ['index.html', 'game.js', 'draw.js', 'rooms.js'] },
  { slug: 'takoage', file: 'fude', font: 'yuji-syuku', weight: 400, from: TAKO, only: /[^一-龥]/, more: '0123456789' },
  { slug: 'takoage', file: 'fude-kanji', font: 'yuji-syuku', weight: 400, licence: 'fude', from: TAKO, only: /[一-龥]/ },
  ...mannaka(),
];
/** 「まんなかの字」 shows characters as large as the screen: one file a puzzle (about 3KB), only the ones it needs. */
function mannaka() {
  const box = { window: /** @type {any} */ ({}) };
  runInNewContext(readFileSync(join('public/play/mannaka-no-ji', 'puzzles.js'), 'utf8'), box);
  return box.window.PUZZLES.map((/** @type {any} */ p, /** @type {number} */ i) => ({
    slug: 'mannaka-no-ji', file: `ji/${String(i).padStart(2, '0')}`, font: 'shippori-mincho-b1', weight: 800, licence: 'mon', more: [...new Set([p.c, ...p.decoys, p.top[0], p.left[0], p.right[0], p.bottom[0]])].join(''),
  }));
}
const kana = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)).join('');
const PLAIN = `${kana(0x3041, 0x3093)}${kana(0x30a1, 0x30f4)}ー々、。・！？「」（）…：／×−+-/:.%&'0123456789０１２３４５６７８９ `;

/**
 * Every letter the game can show: kana, figures, marks and the kanji of its own words. Comments are not shown.
 * @param {Cut} cut
 */
export function lettersOf({ slug, from = [], more = '', only }) {
  if (!from.length) return more;
  const text = from.map((f) => readFileSync(join('public/play', slug, f), 'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(^|[^:'"])\/\/.*/g, '$1')).join('');
  if (only) return [...new Set(more + (text.match(/[ぁ-んァ-ヶー一-龥々、。・！？「」…]/g) ?? []).filter((ch) => only.test(ch)).join(''))].sort().join('');
  return [...new Set(PLAIN + more + (text.match(/[A-Za-z0-9一-龥々！-～×→＋]/g) ?? []).join(''))].sort().join('');
}
