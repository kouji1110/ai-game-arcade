#!/usr/bin/env node
// Usage: node scripts/pad-fonts.mjs     (after changing a word in src/content/stories/tameshigaki.md)
// Cuts the hands of 「試し書き」 down to the letters each one writes. SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { lettersOf, parsePad } from '../src/lib/pad.ts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const to = 'public/stories/tameshigaki';
mkdirSync(to, { recursive: true });
const sheets = parsePad(readFileSync('src/content/stories/tameshigaki.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
for (const [hand, name, weight] of [['klee', 'klee-one', 600], ['maru', 'hachi-maru-pop', 400], ['hoso', 'yomogi', 400], ['futo', 'yusei-magic', 400], ['fude', 'yuji-syuku', 400]]) {
  const letters = lettersOf(sheets, hand);
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), letters, { targetFormat: 'woff2' });
  writeFileSync(join(to, `${hand}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(to, `${hand}-LICENSE.txt`));
  console.log(`${hand}: ${letters.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
