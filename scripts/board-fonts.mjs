#!/usr/bin/env node
// Usage: node scripts/ts.mjs scripts/board-fonts.mjs     (after changing a word in src/lib/board-days.ts)
// Cuts the seven hands on the white board of 「本日、止まった回数」 down to the letters each one writes. SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { boardLetters } from '../src/lib/board.ts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const dir = 'public/stories/honjitsu-tomatta';
mkdirSync(dir, { recursive: true });
for (const [pen, name, weight] of [
  ['black', 'yusei-magic', 400],
  ['red', 'new-tegomin', 400],
  ['blue', 'klee-one', 600],
  ['green', 'yomogi', 400],
  ['purple', 'hachi-maru-pop', 400],
  ['brown', 'yuji-syuku', 400],
  ['pencil', 'zen-kurenaido', 400],
]) {
  const used = boardLetters(pen);
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), used, { targetFormat: 'woff2' });
  writeFileSync(join(dir, `${pen}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(dir, `${pen}-LICENSE.txt`));
  console.log(`${pen}: ${used.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
