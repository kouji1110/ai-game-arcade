#!/usr/bin/env node
// Usage: node scripts/plans-fonts.mjs     (after changing a word in src/content/stories/rokujou-wo-hanbun.md or src/lib/plans.ts)
// Cuts the two hands of the builder's book down to the letters each one writes. SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { parsePlans, planLetters } from '../src/lib/plans.ts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const to = 'public/stories/rokujou-wo-hanbun';
mkdirSync(to, { recursive: true });
const jobs = parsePlans(readFileSync('src/content/stories/rokujou-wo-hanbun.md', 'utf8').replace(/^---\n[\s\S]*?\n---\n/, ''));
for (const [hand, name, weight] of [['first', 'klee-one', 600], ['second', 'yomogi', 400]]) {
  const letters = planLetters(jobs, hand);
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), letters, { targetFormat: 'woff2' });
  writeFileSync(join(to, `${hand}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(to, `${hand}-LICENSE.txt`));
  console.log(`${hand}: ${letters.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
