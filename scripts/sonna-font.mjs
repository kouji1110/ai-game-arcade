#!/usr/bin/env node
// Usage: node scripts/sonna-font.mjs     (after changing a word anywhere in public/play/sonna-koto/)
// Cuts Dela Gothic One (SIL OFL; where the fonts are: scripts/lib/sheets.mjs) for the cards of 「そんなこと、言ってない」.
// fuda.woff2 holds the letters of the game itself. fuda2 and fuda3 hold other kanji, the common ones first, and are
// loaded only when a visitor writes one of them on a card (unicode-range). Any other letter is the device's own, bold.
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const from = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource', 'dela-gothic-one');
const to = 'public/play/sonna-koto';
const kana = Array.from({ length: 0x30ff - 0x3041 }, (_, i) => String.fromCodePoint(0x3041 + i)).join('');
const kanji = (text) => [...new Set(text.match(/[一-龥々]/g))].join('');
const own = kanji(['words', 'stages', 'daily', 'game', 'own', 'photo', 'end', 'teller'].map((f) => readFileSync(join(to, `${f}.js`), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')).join('') + readFileSync(join(to, 'index.html'), 'utf8'));
const base = `${kana}ー、。・！？「」『』…〜（）×＋→0123456789０１２３４５６７８９/%&ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz ${own}`;
// 名前と、身のまわりのもの
const names = '田中村山川木林佐藤鈴高橋伊渡辺本小加吉山佐口松井野清斎坂岡島前内石長原後近青西福太三浦葉池安森阿部岩谷杉上丸増宮武市服桜千久保菅河今平柴酒工横崎宇柳星島翔結愛陽菜咲葵蓮悠真美香奈優斗輝翼健郎介助恵由紀裕智和彦弘明浩之隆誠彼氏姉兄弟妹母父祖孫犬猫鳥魚虫花草米酒茶牛豚鶏卵豆腐餅飯丼鍋釜皿箸椅机棚箱袋靴鞄傘帽服眼鏡鍵財布券紙筆鉛消携帯充電話機械車船';
// 小説と一生に、よく出てくる字から順に
const seen = new Map();
for (const file of readdirSync('src/content', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')))
  for (const ch of readFileSync(join('src/content', file), 'utf8').match(/[一-龥]/g) ?? []) seen.set(ch, (seen.get(ch) ?? 0) + 1);
const often = [...seen].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([ch]) => ch);
const rest = [...new Set([...kanji(names), ...often])].filter((ch) => !base.includes(ch));
const cut = async (chars, file) => {
  // The kanji and the kana live in different files of the package.
  const font = await subsetFont(readFileSync(join(from, 'files', 'dela-gothic-one-japanese-400-normal.woff2')), chars, { targetFormat: 'woff2' });
  writeFileSync(join(to, file), font);
  console.log(`${file}: ${new Set(chars).size} characters, ${Math.round(font.length / 1024)}KB`);
};
await cut(base, 'fuda.woff2');
const face = (file, more = '') => `@font-face{font-family:Fuda;font-weight:100 900;src:url(${file}) format('woff2');font-display:${more ? 'swap' : 'block'}${more}}`;
const css = [face('fuda.woff2')];
for (const [i, part] of [rest.slice(0, 640), rest.slice(640)].entries()) {
  const chars = part.sort();
  await cut(chars.join(''), `fuda${i + 2}.woff2`);
  css.push(face(`fuda${i + 2}.woff2`, `;unicode-range:${chars.map((ch) => `U+${ch.codePointAt(0).toString(16)}`).join(',')}`));
}
writeFileSync(join(to, 'font.css'), `/* scripts/sonna-font.mjs が書く。2つめからは、来た人がふだに漢字を書いたときだけ読みこむ */\n${css.join('\n')}\n`);
copyFileSync(join(from, 'LICENSE'), join(to, 'fuda-LICENSE.txt'));
