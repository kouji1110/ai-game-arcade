#!/usr/bin/env node
// Usage: node scripts/kuni-fonts.mjs     (after changing a word in public/art/nakunatta-kuni/)
// Cuts the three fonts of 「なくなった国の切手帳」 down to their letters. SIL OFL fonts; where they are: scripts/lib/sheets.mjs.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
const at = 'public/art/nakunatta-kuni';
await import(`../${at}/history.js`);
const page = readFileSync(`${at}/index.html`, 'utf8') + readFileSync(`${at}/stamp.js`, 'utf8') + readFileSync(`${at}/scenes.js`, 'utf8');
const sets = { min: new Set('0123456789.K塩郵便年　'), fat: new Set('0123456789共和国'), pen: new Set('0123456789 /年') };
for (const m of page.matchAll(/'([^'\n]*[ぁ-龠][^'\n]*)'|`([^`\n]*[ぁ-龠][^`\n]*)`/g)) for (const c of m[1] ?? m[2]) sets.pen.add(c);
for (let n = 1; n <= 9999; n++) {
  const k = globalThis.KUNI.make(n);
  for (const c of k.name) sets.min.add(c);
  for (const s of k.stamps) {
    for (const c of s.name + s.unit + s.title + (s.mark?.town ?? '') + (s.pic.text ?? '') + (s.pic.small ?? '')) sets.min.add(c);
    for (const c of s.name + s.unit + s.title + s.note) sets.pen.add(c);
    for (const o of s.over) for (const c of `${o.text ?? ''}`) sets.fat.add(c);
    if (s.hand) for (const c of s.name) sets.fat.add(c);
  }
}
for (const [to, name, weight] of [['min', 'shippori-mincho-b1', 800], ['fat', 'dela-gothic-one', 400], ['pen', 'klee-one', 600]]) {
  const cut = await subsetFont(readFileSync(join(fonts, name, 'files', `${name}-japanese-${weight}-normal.woff2`)), [...sets[to]].join(''), { targetFormat: 'woff2' });
  writeFileSync(`${at}/${to}.woff2`, cut);
  copyFileSync(join(fonts, name, 'LICENSE'), `${at}/${to}-LICENSE.txt`);
  console.log(`${to}: ${sets[to].size} letters, ${Math.round(cut.length / 1024)}KB`);
}
