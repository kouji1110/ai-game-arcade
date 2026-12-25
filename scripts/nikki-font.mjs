#!/usr/bin/env node
// Usage: node scripts/nikki-font.mjs     (after changing a word in src/lib/nikki-pages.ts or on the notebook)
// Cuts the handwriting of あしたさん (/nikki/) down to the letters she writes. SIL OFL; where the font is: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { nikkiLetters } from './lib/nikki-letters.mjs';

const from = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource', 'klee-one');
const to = 'public/nikki';
mkdirSync(to, { recursive: true });
const letters = nikkiLetters();
const cut = await subsetFont(readFileSync(join(from, 'files', 'klee-one-japanese-600-normal.woff2')), letters, { targetFormat: 'woff2' });
writeFileSync(join(to, 'ji.woff2'), cut);
copyFileSync(join(from, 'LICENSE'), join(to, 'ji-LICENSE.txt'));
writeFileSync('scripts/lib/nikki-letters.json', `${JSON.stringify(letters)}\n`);
console.log(`${[...letters].length} letters, ${Math.round(cut.length / 1024)}KB`);
