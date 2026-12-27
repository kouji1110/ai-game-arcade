// The letters of うちの番付 (/games/banzuke/): Dela Gothic One (SIL OFL), cut to what the sheet and the page say.
// Names people type in fall back to the device's own heavy gothic. After changing a word in src/lib/banzuke.ts:
//   node scripts/ts.mjs scripts/banzuke-font.mjs      (fonts: see the top of scripts/lib/sheets.mjs)
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';
import { EVENTS, SHEET_LETTERS } from '../src/lib/banzuke.ts';

const from = `${process.env.POSTER_FONTS ?? '/tmp/fonts'}/node_modules/@fontsource/dela-gothic-one`;
const kana = Array.from({ length: 0x30ff - 0x3041 }, (_, i) => String.fromCharCode(0x3041 + i)).join('');
// The names of the games stand large on the page that hands the phone over.
const titles = EVENTS.map((e) => JSON.parse(readFileSync(`public/play/${e.slug}/game.json`, 'utf8')).title).join('');
const text = SHEET_LETTERS + titles + kana + '父母兄姉弟妹祖';
const font = await subsetFont(readFileSync(`${from}/files/dela-gothic-one-japanese-400-normal.woff2`), text, { targetFormat: 'woff2' });
writeFileSync('public/banzuke/futo.woff2', font);
copyFileSync(`${from}/LICENSE`, 'public/banzuke/futo-LICENSE.txt');
console.log(`${[...text].length} letters, ${(font.length / 1024).toFixed(0)}KB`);
