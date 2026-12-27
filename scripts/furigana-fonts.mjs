#!/usr/bin/env node
// Usage: node scripts/furigana-fonts.mjs     (after changing a word in src/content/stories/furigana-wa-boku.md)
// Cuts the two hands of 「ふりがなは、ぼくがつけました」 down to the letters each one writes. SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { handLetters, parseFurigana } from '../src/lib/furigana.ts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const to = 'public/stories/furigana-wa-boku';
mkdirSync(to, { recursive: true });
const letters = parseFurigana(readFileSync('src/content/stories/furigana-wa-boku.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
for (const [hand, name, weight] of [['kodomo', 'yusei-magic', 400], ['haha', 'klee-one', 600]]) {
  const used = handLetters(letters, hand);
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), used, { targetFormat: 'woff2' });
  writeFileSync(join(to, `${hand}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(to, `${hand}-LICENSE.txt`));
  console.log(`${hand}: ${used.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
