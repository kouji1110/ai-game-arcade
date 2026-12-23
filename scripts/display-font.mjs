// After `astro build`: cut the Japanese heading font (M PLUS 1, weight 800, fonts/m-plus-1-800.woff2, SIL OFL) into
// pieces so that a page loads only the letters it shows:
//   common   kana and marks, one file for all pages
//   page     the kanji in this page's headings and buttons (a few KB, its own file)
//   slices   every other kanji of the site, sixty at a time; loaded only when a script writes one of them
// Declared in this order the other way round: for a character that is in two files, the last rule wins.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { COMMON, FONT_PLACEHOLDER, LATIN, LATIN_FAMILY, displaySelectors, fillPlaceholder, fontChars, fontFace, headingText, shortHash, slices, visibleText } from './lib/display-font.mjs';

const dist = process.argv[2] ?? 'dist';
// Games and artworks are self-contained and never use the site's fonts.
const SKIP = new Set(['play', 'art', 'generated', '_img']);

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

const all = files(dist).map((path) => ({ path, text: readFileSync(path, 'utf8') }));
const chars = fontChars(all.map((f) => visibleText(f.path, f.text)));
// Cut once to what the site needs at all; the pieces are then cut from that, which is quick.
const source = readFileSync('fonts/m-plus-1-800.woff2');
const whole = await subsetFont(source, chars, { targetFormat: 'sfnt' });
mkdirSync(join(dist, '_astro', 'mp'), { recursive: true });
// Most pages keep their letters from one build to the next.
const CACHE = 'node_modules/.cache/display-font';
mkdirSync(CACHE, { recursive: true });
const print = shortHash(source);
const made = new Map();
async function piece(text) {
  if (!made.has(text)) {
    const kept = join(CACHE, `${createHash('sha1').update(print + text).digest('hex')}.woff2`);
    const font = existsSync(kept) ? readFileSync(kept) : await subsetFont(whole, text, { targetFormat: 'woff2' });
    if (!existsSync(kept)) writeFileSync(kept, font);
    const url = `/_astro/mp/${shortHash(font)}.woff2`;
    writeFileSync(join(dist, url), font);
    made.set(text, { url, size: font.length });
  }
  return made.get(text);
}

const common = [...chars].filter((c) => COMMON.includes(c)).join('');
const rare = new Set([...chars].filter((c) => !COMMON.includes(c)));
const pages = all.filter((f) => f.text.includes(FONT_PLACEHOLDER));
const styles = readdirSync(join(dist, '_astro')).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dist, '_astro', f), 'utf8'));
const selectors = displaySelectors([...styles, ...new Set(pages.flatMap((p) => [...p.text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1])))].join('\n'));
for (const p of pages) p.own = [...new Set(headingText(p.text, selectors))].filter((c) => rare.has(c)).sort().join('');

const shared = await piece(common);
const latin = await subsetFont(readFileSync('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2'), LATIN, { targetFormat: 'woff2', variationAxes: { wght: 800 } });
const latinUrl = `/_astro/mp/${shortHash(latin)}.woff2`;
writeFileSync(join(dist, latinUrl), latin);
let css = '';
for (const slice of slices([...rare].join(''), pages.map((p) => p.own))) css += fontFace((await piece(slice)).url, slice);
css += fontFace(shared.url, common) + fontFace(latinUrl, LATIN, LATIN_FAMILY);
const sheet = `/_astro/mp/${shortHash(css)}.css`;
writeFileSync(join(dist, sheet), css);

const sizes = [];
for (const p of pages) {
  const own = p.own && (await piece(p.own));
  const preload = [{ url: latinUrl }, shared, own].filter(Boolean).map((f) => `<link rel="preload" href="${f.url}" as="font" type="font/woff2" crossorigin>`).join('');
  writeFileSync(p.path, fillPlaceholder(p.text, `${preload}<link rel="stylesheet" href="${sheet}">${own ? `<style>${fontFace(own.url, p.own)}</style>` : ''}`));
  sizes.push(latin.length + shared.size + (own ? own.size : 0));
}
sizes.sort((a, b) => a - b);
const kb = (n) => `${Math.round(n / 1024)}KB`;
console.log(`display font: ${[...chars].length} characters; a page loads ${kb(sizes[sizes.length >> 1])} (at most ${kb(sizes.at(-1))}) of ${kb((await subsetFont(whole, chars, { targetFormat: 'woff2' })).length)}; ${pages.length} pages, ${made.size} files`);
