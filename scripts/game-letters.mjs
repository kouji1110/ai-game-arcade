#!/usr/bin/env node
// Usage: node scripts/game-letters.mjs [slug ...]     (after changing a word in one of these games)
// The lettering of a game's poster, carried inside: cuts the poster's font (SIL OFL; where the fonts are:
// scripts/lib/sheets.mjs) down to the letters that game uses, as <file>.woff2 with its licence beside it.
// What was cut is noted in scripts/lib/game-letters.json; tests/game-letters.test.ts fails when a word needs more.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import subsetFont from 'subset-font';
import { GAME_LETTERS, lettersOf } from './lib/game-letters.mjs';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const only = process.argv.slice(2);
const note = 'scripts/lib/game-letters.json';
const cuts = JSON.parse(readFileSync(note, 'utf8'));
for (const cut of GAME_LETTERS.filter((c) => !only.length || only.includes(c.slug))) {
  const to = join('public/play', cut.slug);
  const chars = lettersOf(cut);
  const font = await subsetFont(readFileSync(join(fonts, cut.font, 'files', `${cut.font}-${cut.part ?? 'japanese'}-${cut.weight}-normal.woff2`)), chars, { targetFormat: 'woff2' });
  mkdirSync(dirname(join(to, cut.file)), { recursive: true });
  writeFileSync(join(to, `${cut.file}.woff2`), font);
  copyFileSync(join(fonts, cut.font, 'LICENSE'), join(to, `${cut.licence ?? cut.file}-LICENSE.txt`));
  cuts[`${cut.slug}/${cut.file}`] = chars;
  console.log(`${cut.slug}/${cut.file}.woff2: ${new Set(chars).size} characters, ${Math.round(font.length / 1024)}KB`);
}
writeFileSync(note, `${JSON.stringify(cuts, null, 2)}\n`);
