/* 種の名前。体の、いちばん目立つところから付ける。同じ名前は、1つの島に2つない。 */
import { isRing } from './genome.js';

/**
 * 言葉をつないだときに、別の言葉に読めてしまうもの。前・まん中・うしろの、どのつなぎ目にも出ないようにする
 * （第261回: 「アナ」と「タチンボ」と「ヒモ」がつながって、ひどい名前になった）。
 */
const NEVER = /チン[コポボ]|マン[コポ]|ウン[コチ]|オシッコ|シッコ|クソ|ケツ|チチ|オッパイ|エロ|ゲロ|バカ|アホ|ブス|デブ|ハゲ|シネ|シニ|コロス|ヤリ|アナル|タマタマ|キンタマ|タチンボ|ヒモパン|アイヌ|チョン|シナ|ドジン|カタワ|ビッコ|メクラ|ツンボ|キチガイ|オカマ|フタナリ|ゴウカン|レイプ/;
export const isFit = (name) => !NEVER.test(name);
const OLD = [[/タチンボ/g, 'ノビノビ']];
/** 前に作られた島に残っている名前を、読みなおす。 */
export const mended = (name) => (typeof name === 'string' ? OLD.reduce((t, [from, to]) => t.replace(from, to), name) : name);

export const PLACE = { umi: 'ウミ', hara: 'クサ', mori: 'モリ', ana: 'アナ', iwa: 'イワ', tani: 'ソラ' };
export const HUES = [[14, 'アカ'], [38, 'ダイダイ'], [66, 'キイロ'], [95, 'ワカバ'], [165, 'ミドリ'], [195, 'ミズイロ'], [250, 'アオ'], [290, 'ムラサキ'], [345, 'モモイロ'], [361, 'アカ']];
export function colorWord({ h, s, l }) {
  if (l < 0.24) return 'クロ';
  if (s < 0.2) return l > 0.65 ? 'シロ' : 'ハイイロ';
  return HUES.find(([to]) => h < to)[1];
}
/** 特徴ごとの言いかたを、4つずつ。 */
export const SAYS = {
  fang: ['キバ', 'ガブリ', 'カミツキ', 'ギザギザ'],
  tall: ['ノッポ', 'ヒョロ', 'セイタカ', 'ノビノビ'],
  long: ['ドウナガ', 'ナガナガ', 'ペタリ', 'ヒクゾウ'],
  small: ['チビ', 'マメ', 'コツブ', 'チョビ'],
  heavy: ['ドッシリ', 'ズングリ', 'オモタ', 'デップリ'],
  legs: ['アシダラケ', 'テアマリ', 'ゴチャゴチャ', 'ワサワサ'],
  few: ['イッポン', 'スカスカ', 'アッサリ', 'カンタン'],
  fast: ['ハヤアシ', 'スタスタ', 'イソギ', 'セッカチ'],
  slow: ['イネムリ', 'ノソノソ', 'ジット', 'キョウハヤスミ'],
  joined: ['ツナガリ', 'クッツキ', 'モコモコ', 'カサナリ'],
  round: ['マンマル', 'コロコロ', 'ポツン', 'ケンケン'],
  light: ['フワフワ', 'ヒラヒラ', 'ハネ', 'プカリ'],
  plain: ['ナントナク', 'フツウノ', 'ソコソコ', 'タブン'],
};
/** 目立つところ、強い順。 */
function marks(c, mean) {
  const rings = c.strokes.filter(isRing).length;
  const lines = c.strokes.length - rings;
  return [
    [c.fang > 0.35 ? 4.2 : 0, SAYS.fang],
    [c.h / c.w > 1.6 ? 1.4 + c.h / c.w : 0, SAYS.tall],
    [c.w / c.h > 1.6 ? 1.4 + c.w / c.h : 0, SAYS.long],
    [Math.max(c.h, c.w) < 150 ? 4 : 0, SAYS.small],
    [c.mass > mean.mass * 1.35 ? (c.mass / mean.mass) * 2 : 0, SAYS.heavy],
    [lines >= 7 ? lines / 2.6 : 0, SAYS.legs],
    [c.strokes.length <= 2 ? 3.2 : 0, SAYS.few],
    [c.v > mean.v * 1.6 && c.v > 0.8 ? 3.4 : 0, SAYS.fast],
    [c.v < 0.1 ? 3 : 0, SAYS.slow],
    [rings >= 3 ? 3 : 0, SAYS.joined],
    [rings === 1 && lines <= 2 ? 2.4 : 0, SAYS.round],
    [c.loft > 0.75 ? 3.8 : 0, SAYS.light],
    [1, SAYS.plain],
  ].filter(([k]) => k > 0).sort((a, b) => b[0] - a[0]).map(([, words]) => words);
}
export const TAILS = {
  none: ['ムシ', 'ボウ', 'ヒモ', 'エダ', 'オバケ', 'モジ'],
  one: ['マル', 'モドキ', 'タロウ', 'ッコ', 'サン', 'ドリ', 'ダマ', 'ボウズ'],
  two: ['ヒョウタン', 'モドキ', 'ノスケ', 'ウマ', 'ウシ', 'アヒル', 'ダルマ', 'ブタ'],
  many: ['ダンゴ', 'デンシャ', 'ギョウレツ', 'イモ', 'ワニ', 'ザウルス', 'ナガヤ', 'モドキ'],
};

export function nameFor(c, mean, used, rnd) {
  const rings = c.strokes.filter(isRing).length;
  const tails = TAILS[rings === 0 ? 'none' : rings === 1 ? 'one' : rings === 2 ? 'two' : 'many'];
  const list = marks(c, mean);
  const color = colorWord(c.tone);
  const said = [...used].join(' ');
  let best = null;
  for (let i = 0; i < 60; i++) {
    const words = list[Math.min(list.length - 1, Math.floor(rnd() * rnd() * 3.2))];
    const mark = words[Math.floor(rnd() * words.length)];
    const tail = tails[Math.floor(rnd() * tails.length)];
    const front = [color, PLACE[c.home], '', ''][Math.floor(rnd() * 4)];
    const name = `${front}${mark}${tail}`;
    if (name.length > 11 || name.length < 5 || used.has(name) || !isFit(name)) continue;
    // まだ使っていない言葉を先に
    const dull = (said.includes(mark) ? 2 : 0) + (said.includes(tail) ? 1 : 0) + (front && said.includes(front) ? 0.5 : 0) + (name.length > 9 ? 0.6 : 0);
    if (!best || dull < best.dull) best = { name, dull };
    if (!dull) break;
  }
  return best ? best.name : `${PLACE[c.home]}${color}${used.size}ゴウ`;
}
