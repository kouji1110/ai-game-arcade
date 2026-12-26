#!/usr/bin/env node
// Usage: node scripts/jikka-shiori-fonts.mjs     (after changing a word in src/lib/jikka-shiori*.ts)
// Cuts the two hands of 「実家のしおり」 down: Yusei Magic for the headings, Klee One for the rest, and a second piece of
// Klee with letters people write names with, which a browser only fetches when one of them is used.
// SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const to = 'public/tools/jikka-shiori';
mkdirSync(to, { recursive: true });
const span = (a, b) => Array.from({ length: b.codePointAt(0) - a.codePointAt(0) + 1 }, (_, i) => String.fromCodePoint(a.codePointAt(0) + i)).join('');
const source = readFileSync('src/lib/jikka-shiori.ts', 'utf8') + readFileSync('src/lib/jikka-shiori-pages.ts', 'utf8') + readFileSync('src/lib/jikka-shiori-kaimono.ts', 'utf8') + '買いものと人食ぶん全部月に何か';
const ours = [...new Set(`${span(' ', '~')}${span('ぁ', 'ゖ')}${span('ァ', 'ー')}、。・「」（）！？→○〜　々${source}`)].filter((c) => c >= ' ').sort().join('');
const latin = span(' ', '~');
const names = [...new Set(
  '佐藤鈴木高橋田中伊渡辺山本村小林加吉清水崎森池阿部石川前岡長谷後近坂遠青井福三浦西原松竹内金和野上杉増丸今河久保千葉岩桜宮新工横藤秋安酒柴菅関荒平谷沢島嶋澤齋斎斉濱浜辻堀熊菊飯塚片大塩北南東服星広瀬市樋口永尾栗馬場矢八木土屋中根川畑黒白赤須津柳沼望月武児玉成杉浦古賀小寺奥江栄町富士梅若桑倉牧甲斐笠門脇荻飛田早細太郎次夫子美恵香里奈菜莉花華咲陽葵結愛心優蓮湊翔大輝悠斗颯真樹健一二四五六七九十百万介輔助之彦雄男也哉亮翼隼瑛颯朝晴日向和洋海空陸航蒼碧翠凛凜澪詩琴音楽紗沙彩綾絢乃希望夢歩未来実桃杏柚梨苺百合蘭菫楓椿桜芽衣衛由佳加代千春夏秋冬雪冴紀律智知恵理絵里枝江貴久敏俊博弘宏裕祐佑勇雅正政誠信行幸孝義明昭光照輝宣則典勝進茂清隆康泰靖修治浩淳潤純順司仁慎直樹拓哲啓圭恒剛毅豪徹達辰寅虎龍竜馬鷹鶴亀犬猫様君殿親戚祖父母兄弟姉妹義伯叔従甥姪孫嫁婿夫妻娘息彼氏友達部屋階畳洋和仏客居寝室間奥手前左右居離蔵書斎納戸車庫店駅着発迎送荷物土産菓子肉魚鍋焼煮買出掃除洗濯風呂湯茶酒餅神社寺参墓温泉映画遊散歩将棋囲碁麻雀電話番号時分朝昼夕夜晩午後前頃半帰省休仕事学校宿題大切忘注意火戸締鍵犬散雪道凍気運転禁止必全員集合解散世話病院薬持参自由会食祝誕生結婚記念報告待楽',
)].filter((c) => !ours.includes(c)).join('');
for (const [file, name, weight, letters] of [['midashi', 'yusei-magic', 400, ours], ['ji', 'klee-one', 600, ours], ['ji-namae', 'klee-one', 600, names], ['midashi-abc', 'yusei-magic', 400, latin], ['ji-abc', 'klee-one', 600, latin]]) {
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-${file.endsWith('-abc') ? 'latin' : 'japanese'}-${weight}-normal.woff2`)), letters, { targetFormat: 'woff2' });
  writeFileSync(join(to, `${file}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(to, `${name}-LICENSE.txt`));
  console.log(`${file}: ${letters.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
const css = `/* Written by scripts/jikka-shiori-fonts.mjs */
@font-face { font-family: 'Shiori Head'; src: url('/tools/jikka-shiori/midashi.woff2') format('woff2'); font-display: swap; }
@font-face { font-family: 'Shiori'; src: url('/tools/jikka-shiori/ji.woff2') format('woff2'); font-display: swap; }
@font-face { font-family: 'Shiori Head'; src: url('/tools/jikka-shiori/midashi-abc.woff2') format('woff2'); font-display: swap; unicode-range: U+20-7e; }
@font-face { font-family: 'Shiori'; src: url('/tools/jikka-shiori/ji-abc.woff2') format('woff2'); font-display: swap; unicode-range: U+20-7e; }
@font-face { font-family: 'Shiori'; src: url('/tools/jikka-shiori/ji-namae.woff2') format('woff2'); font-display: swap; unicode-range: ${[...names].map((c) => `U+${c.codePointAt(0).toString(16)}`).join(',')}; }
`;
writeFileSync('src/styles/tools-jikka-shiori-ji.css', css);
