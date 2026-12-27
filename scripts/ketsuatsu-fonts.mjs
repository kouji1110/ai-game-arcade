#!/usr/bin/env node
// Usage: node scripts/ketsuatsu-fonts.mjs     (after changing a word in src/content/stories/tokuni-nashi.md)
// Cuts the two hands of 「とくになし」 down to the letters each one writes. SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { handLetters, parseKetsuatsu } from '../src/lib/ketsuatsu.ts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const to = 'public/stories/tokuni-nashi';
mkdirSync(to, { recursive: true });
const months = parseKetsuatsu(readFileSync('src/content/stories/tokuni-nashi.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
for (const [hand, name, weight] of [['he', 'klee-one', 600], ['she', 'zen-kurenaido', 400]]) {
  const used = handLetters(months, hand);
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), used, { targetFormat: 'woff2' });
  writeFileSync(join(to, `${hand}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(to, `${hand}-LICENSE.txt`));
  console.log(`${hand}: ${used.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
