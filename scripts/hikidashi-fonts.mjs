#!/usr/bin/env node
// Usage: node scripts/hikidashi-fonts.mjs     (after changing a word in public/art/dareka-no-hikidashi/homes.js or draws.js)
// Cuts the five handwritings and the print of 「だれかの引き出し」 down to their letters. SIL OFL fonts; where they are:
// scripts/lib/sheets.mjs.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const at = 'public/art/dareka-no-hikidashi';
const source = readFileSync(`${at}/homes.js`, 'utf8') + readFileSync(`${at}/draws.js`, 'utf8');
// Every hand gets the letters of all strings: which hand writes a line is decided while drawing, and the whole is small.
const quoted = [...source.matchAll(/'([^'\n]*)'/g)].map((m) => m[1]).filter((s) => !s.startsWith('#'));
const letters = [...new Set([...quoted.join(''), ...'0123456789年月日「」。、→←①②÷ '])].join('');
for (const [name, to, weight] of [['yuji-syuku', 'syuku', 400], ['yuji-mai', 'mai', 400], ['klee-one', 'klee', 600], ['yomogi', 'yomogi', 400], ['zen-kurenaido', 'kurenaido', 400], ['noto-sans-jp', 'sans', 500]]) {
  const used = to === 'sans' ? letters : [...new Set([...source.matchAll(new RegExp(`(?:\\['?${{ syuku: '(?:o|stamp)', mai: 'm', klee: 'k', yomogi: 'y', kurenaido: 'z' }[to]}'?,|(?:words\\(b\\.g, |slip\\('[^']*', )'${{ syuku: 'o', mai: 'm', klee: 'k', yomogi: 'y', kurenaido: 'z' }[to]}').*`, 'g'))].map((m) => m[0]).join(''))].join('');
  const file = readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`));
  const cut = await subsetFont(file, used, { targetFormat: 'woff2' });
  writeFileSync(`${at}/${to}.woff2`, cut);
  copyFileSync(join(fonts, name, 'LICENSE'), `${at}/${to}-LICENSE.txt`);
  console.log(`${to}: ${used.length} letters, ${Math.round(cut.length / 1024)}KB`);
}
