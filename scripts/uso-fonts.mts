// Usage: node scripts/ts.mjs scripts/uso-fonts.mts     (after changing a word of a うそさがし)
// Cuts the handwritings in which some of its records are set (USO_HANDS in src/lib/uso.ts) down to the letters each case
// needs: public/uso/<slug>-<hand>.woff2. SIL OFL fonts; where they are: scripts/lib/sheets.mjs. What was cut is noted in
// src/data/uso/letters.json; tests/uso.test.ts fails when a word needs more.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
// @ts-expect-error: it comes without types
import subsetFont from 'subset-font';
import { USO_CASES } from '../src/data/uso/index.ts';
import { HAND_FONTS, handLetters } from './lib/uso-letters.mts';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const to = 'public/uso';
mkdirSync(to, { recursive: true });
const note: Record<string, string> = {};
for (const item of USO_CASES) {
  for (const [hand, letters] of Object.entries(handLetters(item))) {
    const [name, weight] = HAND_FONTS[hand as keyof typeof HAND_FONTS];
    const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), letters, { targetFormat: 'woff2' });
    writeFileSync(join(to, `${item.slug}-${hand}.woff2`), cut);
    copyFileSync(join(fonts, name, 'LICENSE'), join(to, `${hand}-LICENSE.txt`));
    note[`${item.slug}-${hand}`] = letters;
    console.log(`${item.slug} ${hand} (${name}): ${letters.length} letters, ${(cut.length / 1024).toFixed(1)}KB`);
  }
}
writeFileSync('src/data/uso/letters.json', `${JSON.stringify(note, null, 2)}\n`);
