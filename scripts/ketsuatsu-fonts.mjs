#!/usr/bin/env node
// Usage: node scripts/ts.mjs scripts/ketsuatsu-fonts.mjs     (after changing a word in src/content/stories/tokuni-nashi.md or src/lib/techo-days.ts)
// Cuts the two hands of 「とくになし」 down to the letters each one writes. SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { techoLetters } from '../src/lib/techo.ts';
import { handLetters, parseKetsuatsu } from '../src/lib/ketsuatsu.ts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const months = parseKetsuatsu(readFileSync('src/content/stories/tokuni-nashi.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
for (const [to, hand, name, weight, used] of [
  ['tokuni-nashi', 'he', 'klee-one', 600, handLetters(months, 'he')],
  ['tokuni-nashi', 'she', 'zen-kurenaido', 400, handLetters(months, 'she')],
  ['tokuni-nashi-2', 'he', 'klee-one', 600, techoLetters('he')],
  ['tokuni-nashi-2', 'she', 'zen-kurenaido', 400, techoLetters('she')],
  ['tokuni-nashi-2', 'michiko', 'yomogi', 400, techoLetters('michiko')],
  ['tokuni-nashi-2', 'riku', 'yusei-magic', 400, techoLetters('riku')],
]) {
  const dir = join('public/stories', to);
  mkdirSync(dir, { recursive: true });
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), used, { targetFormat: 'woff2' });
  writeFileSync(join(dir, `${hand}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(dir, `${hand}-LICENSE.txt`));
  console.log(`${to} ${hand}: ${used.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
