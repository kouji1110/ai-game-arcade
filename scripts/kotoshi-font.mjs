#!/usr/bin/env node
// Usage: node scripts/kotoshi-font.mjs   (after changing LETTERS in src/lib/kotoshi-no-kanji.ts)
// Cuts Yuji Boku (SIL OFL) down to the letters of 今年の漢字. Where the fonts are: scripts/lib/sheets.mjs (@fontsource/yuji-boku).
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const letters = /LETTERS = '([^']+)'/.exec(readFileSync('src/lib/kotoshi-no-kanji.ts', 'utf8'))[1];
const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource', 'yuji-boku');
const cut = await subsetFont(readFileSync(join(fonts, 'files', 'yuji-boku-japanese-400-normal.woff2')), letters, { targetFormat: 'woff2' });
mkdirSync('public/heya', { recursive: true });
writeFileSync('public/heya/fude.woff2', cut);
copyFileSync(join(fonts, 'LICENSE'), 'public/heya/fude-LICENSE.txt');
console.log(`${letters.length} letters, ${Math.round(cut.length / 1024)}KB`);
