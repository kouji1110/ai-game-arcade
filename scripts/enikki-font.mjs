#!/usr/bin/env node
// Usage: node scripts/enikki-font.mjs     (after changing a word in src/lib/enikki.ts that needs a new letter)
// Cuts the handwriting of the picture diary (/kodomo/) down to kana, figures and marks: a child writes nothing else.
// SIL OFL font; where it is: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const [name, weight] = (process.argv[2] ?? 'yomogi:400').split(':');
const to = 'public/kodomo';
mkdirSync(to, { recursive: true });
const range = (a, b) => Array.from({ length: b.codePointAt(0) - a.codePointAt(0) + 1 }, (_, i) => String.fromCodePoint(a.codePointAt(0) + i)).join('');
const letters = `${range('ぁ', 'ん')}ゔ${range('ァ', 'ヶ')}ー〜、。！「」 0123456789０１２３４５６７８９`;
const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), letters, { targetFormat: 'woff2' });
writeFileSync(join(to, 'ji.woff2'), cut);
copyFileSync(join(fonts, name, 'LICENSE'), join(to, 'ji-LICENSE.txt'));
console.log(`${name}: ${letters.length} letters, ${Math.round(cut.length / 1024)}KB`);
