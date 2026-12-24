#!/usr/bin/env node
// 「ぜんぶ「か」のかるた」の印刷用: public/play/zenbu-ka/karuta.pdf（A4 4枚。絵のカード2枚、読むカード2枚）。
// node scripts/karuta-pdf.mjs [ようすを見る png の置き場所]。書体は scripts/lib/sheets.mjs の頭のとおり /tmp/fonts に。
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CARDS, beats } from '../public/play/zenbu-ka/words.js';
import { cardSvg } from '../public/play/zenbu-ka/art.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const font = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules/@fontsource/kaisei-tokumin/800.css');
if (!existsSync(font)) throw new Error(`no font: ${font}`);
// 縦書きは writing-mode を使わず、1字ずつ置く。たての棒の「ー」だけ回す。
const column = (s) => `<div class="col">${beats(s).join('').split('').map((c) => `<i${c === 'ー' ? ' class="bar"' : /[ゃゅょっぁぃぅぇぉ]/.test(c) ? ' class="small"' : ''}>${c}</i>`).join('')}</div>`;
const pictures = CARDS.map((c) => `<div class="k">${cardSvg(c.id)}</div>`);
const words = CARDS.map((c) => `<div class="k w"><div class="in">${c.say.map(column).join('')}</div><b>${cardSvg(c.id)}</b><small>${c.text.join(' ')}</small></div>`);
const page = (cells, note) => `<section><div class="grid">${cells.join('')}</div><p>${note}</p></section>`;
const RULE = ['厚めの紙に、片面で印刷して、線で切ります。', 'お手つきは、取ったカードを1枚、場にもどします。もう読んだ歌は、二度と読みません。'];
const half = (list, note, rule) => [0, 16].map((a, i) => page(list.slice(a, a + 16), `ぜんぶ「か」のかるた　${note} ${i + 1}/2　${rule}　となり町 ai.degucha.com（歌・絵：AI）`)).join('');
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(font).href}"><style>
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0}body{font-family:'Kaisei Tokumin';color:#1c1a22}
section{width:210mm;height:296.5mm;padding:7mm 9mm 0;page-break-after:always;overflow:hidden}
.grid{display:grid;grid-template-columns:repeat(4,48mm);grid-auto-rows:67.2mm;border-left:.2mm dashed #999;border-top:.2mm dashed #999}
.k{border-right:.2mm dashed #999;border-bottom:.2mm dashed #999;padding:1.4mm;overflow:hidden}.k svg{display:block;width:100%;height:100%;border-radius:2mm}
.w{padding:1.4mm;position:relative}.w b{position:absolute;left:3.6mm;bottom:10mm;width:9mm}.w b svg{border-radius:1mm}.in{height:57mm;border:1mm solid #d63a26;border-radius:2mm;display:flex;flex-direction:row-reverse;justify-content:center;gap:2.6mm;padding-top:3mm}
.col{display:flex;flex-direction:column;font-size:6.1mm;line-height:6mm}.col:nth-child(2){margin-top:2.5mm}.col:nth-child(3){margin-top:7mm}.col i{font-style:normal;width:6.4mm;height:6mm;text-align:center}.col .small{transform:translate(.7mm,-.7mm) }.col .bar{transform:rotate(90deg)}
small{display:block;font-weight:700;margin-top:1.6mm;text-align:center;font:600 2.35mm/1.3 'Noto Sans JP','Hiragino Sans',sans-serif;white-space:nowrap}
p{margin-top:2.5mm;white-space:nowrap;font:500 2.5mm 'Noto Sans JP','Hiragino Sans',sans-serif;color:#555}</style>${half(pictures, '絵のカード', RULE[0])}${half(words, '読むカード', RULE[1])}`;
const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 794, height: 1123 } });
await p.goto(pathToFileURL(join(process.cwd(), 'templates/title.css')).href);
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: 'public/play/zenbu-ka/karuta.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
if (process.argv[2]) await p.screenshot({ path: join(process.argv[2], 'karuta.png'), fullPage: true });
await b.close();
console.log(`${Math.round(readFileSync('public/play/zenbu-ka/karuta.pdf').length / 1024)}KB, ${readFileSync('public/play/zenbu-ka/karuta.pdf', 'latin1').match(/\/Type\s*\/Page\b/g)?.length} pages`);
