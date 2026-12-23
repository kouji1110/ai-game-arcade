#!/usr/bin/env node
// Usage: node scripts/calendar-fonts.mjs     (after changing a word in src/lib/calendar/story.ts)
// Cuts the four handwritings of the calendar (/tools/calendar/) down to the letters each hand writes. SIL OFL fonts;
// where they are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { lettersOf } from '../src/lib/calendar/story.ts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const to = 'public/tools/calendar';
mkdirSync(to, { recursive: true });
for (const [hand, name, weight] of [['n', 'yomogi', 400], ['h', 'klee-one', 600], ['c', 'yusei-magic', 400], ['s', 'yuji-syuku', 400]]) {
  const file = (part) => readFileSync(join(fonts, name, 'files', `${name}-${part}-${weight}-normal.woff2`));
  const letters = lettersOf(hand);
  const cut = await subsetFont(file('japanese'), letters, { targetFormat: 'woff2' });
  writeFileSync(join(to, `${name}.woff2`), cut);
  copyFileSync(join(fonts, name, 'LICENSE'), join(to, `${name}-LICENSE.txt`));
  console.log(`${hand} ${name}: ${letters.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
