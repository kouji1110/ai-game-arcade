// After `astro build`: cut the Japanese heading font (M PLUS 1, weight 800) down to the characters
// the built site uses, write it to dist/_astro/ under a hashed name, and point every page at it.
// The full font (fonts/m-plus-1-800.woff2, SIL OFL) never ships; a page loads one file of ~200KB.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import subsetFont from 'subset-font';
import { FONT_PLACEHOLDER, fillPlaceholder, fontChars, shortHash, visibleText } from './lib/display-font.mjs';

const dist = process.argv[2] ?? 'dist';
// Games and artworks are self-contained and never use the site's fonts.
const SKIP = new Set(['play', 'art', 'generated']);

function files(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (dir === dist && SKIP.has(name)) continue;
      files(p, out);
    } else if (/\.(html|js|json)$/.test(name)) out.push(p);
  }
  return out;
}

const all = files(dist);
const chars = fontChars(all.map((p) => visibleText(p, readFileSync(p, 'utf8'))));
const font = await subsetFont(readFileSync('fonts/m-plus-1-800.woff2'), chars, { targetFormat: 'woff2' });
const fileName = `m-plus-1-800.${shortHash(font)}.woff2`;
writeFileSync(join(dist, '_astro', fileName), font);
const url = `/_astro/${fileName}`;
let pages = 0;
for (const p of all) {
  if (!p.endsWith('.html')) continue;
  const html = readFileSync(p, 'utf8');
  if (!html.includes(FONT_PLACEHOLDER)) continue;
  writeFileSync(p, fillPlaceholder(html, url));
  pages++;
}
console.log(`display font: ${[...chars].length} characters, ${Math.round(font.length / 1024)}KB, ${pages} pages → ${relative('.', join(dist, '_astro', fileName))}`);
