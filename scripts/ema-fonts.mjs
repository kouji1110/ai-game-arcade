#!/usr/bin/env node
// Usage: node scripts/ts.mjs scripts/ema-fonts.mjs     (after changing a word in src/content/stories/kamisama-wa-ue-kara.md)
// Cuts the three hands of 「神さまは、上から読む」 down to the letters each one writes. SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { emaLetters, parseEma } from '../src/lib/ema.ts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const to = 'public/stories/kamisama-wa-ue-kara';
mkdirSync(to, { recursive: true });
const all = parseEma(readFileSync('src/content/stories/kamisama-wa-ue-kara.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
for (const [hand, name, weight] of [['shiroi', 'klee-one', 600], ['masa', 'yusei-magic', 400], ['guji', 'yuji-syuku', 400]]) {
  const letters = emaLetters(all, hand);
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), letters, { targetFormat: 'woff2' });
  writeFileSync(join(to, `${hand}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(to, `${hand}-LICENSE.txt`));
  console.log(`${hand}: ${letters.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
