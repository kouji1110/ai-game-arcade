#!/usr/bin/env node
// Usage: node scripts/kakizome-font.mjs   (after changing GUIDES or a word of the teacher in src/lib/kakizome/marks.ts)
// Cuts Yuji Syuku (SIL OFL) down to the letters of 「迷うとにじむ書き初め」. Where the fonts are: scripts/lib/sheets.mjs.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { runnerImport } from 'vite';

const { module } = await runnerImport(join(process.cwd(), 'src/lib/kakizome/marks.ts'), { configFile: false, logLevel: 'error' });
const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource', 'yuji-syuku');
const letters = [...new Set(module.GUIDES.map((g) => g.text).join('') + module.RED)].join('');
const cut = await subsetFont(readFileSync(join(fonts, 'files', 'yuji-syuku-japanese-400-normal.woff2')), letters, { targetFormat: 'woff2' });
mkdirSync('public/tools/kakizome', { recursive: true });
writeFileSync('public/tools/kakizome/fude.woff2', cut);
copyFileSync(join(fonts, 'LICENSE'), 'public/tools/kakizome/fude-LICENSE.txt');
console.log(`${letters.length} letters, ${Math.round(cut.length / 1024)}KB`);
