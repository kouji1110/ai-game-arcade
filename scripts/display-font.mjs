// After `astro build`: cut the Japanese heading font (M PLUS 1, weight 800, fonts/m-plus-1-800.woff2, SIL OFL) into
// pieces so that a page loads only the letters it shows:
//   common   kana and marks, one file for all pages
//   page     the kanji in this page's headings and buttons (a few KB, its own file)
//   slices   every other kanji of the site, sixty at a time; loaded only when a script writes one of them
// The same for the Mincho of long texts (Shippori Mincho 500, SIL OFL), for devices that have none of their own: it stands
// last in `--mincho`, is never preloaded, and only pages with such a text get its rules.
// Declared in this order the other way round: for a character that is in two files, the last rule wins.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { COMMON, FONT_PLACEHOLDER, IN_MINCHO, LATIN, LATIN_FAMILY, MINCHO_FAMILY, displaySelectors, fillPlaceholder, fontChars, fontFace, headingText, shortHash, slices, visibleText } from './lib/display-font.mjs';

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
function cutter(original, from) {
  const print = shortHash(original);
  const made = new Map();
  const cut = async (text) => {
    if (!made.has(text)) {
      const kept = join(CACHE, `${createHash('sha1').update(print + text).digest('hex')}.woff2`);
      const font = existsSync(kept) ? readFileSync(kept) : await subsetFont(from, text, { targetFormat: 'woff2' });
      if (!existsSync(kept)) writeFileSync(kept, font);
      const url = `/_astro/mp/${shortHash(font)}.woff2`;
      writeFileSync(join(dist, url), font);
      made.set(text, { url, size: font.length });
    }
    return made.get(text);
  };
  return { cut, made };
}
const { cut: piece, made } = cutter(source, whole);

const common = [...chars].filter((c) => COMMON.includes(c)).join('');
const rare = new Set([...chars].filter((c) => !COMMON.includes(c)));
const pages = all.filter((f) => f.text.includes(FONT_PLACEHOLDER));
const styles = new Map(readdirSync(join(dist, '_astro')).filter((f) => f.endsWith('.css')).map((f) => [f, readFileSync(join(dist, '_astro', f), 'utf8')]));
const css0 = [...styles.values(), ...new Set(pages.flatMap((p) => [...p.text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1])))].join('\n');
const selectors = displaySelectors(css0);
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

const minchoSource = readFileSync('fonts/shippori-mincho-500.woff2');
const mincho = cutter(minchoSource, await subsetFont(minchoSource, chars, { targetFormat: 'sfnt' }));
const minchoSelectors = displaySelectors(css0, IN_MINCHO);
const sets = [...styles].filter(([, text]) => text.includes('var(--mincho)')).map(([f]) => f);
const readers = pages.filter((p) => p.text.includes('var(--mincho)') || sets.some((f) => p.text.includes(f)));
for (const p of readers) p.long = [...new Set(headingText(p.text, minchoSelectors))].filter((c) => rare.has(c)).sort().join('');
const face = (url, text) => fontFace(url, text, MINCHO_FAMILY, 400);
const minchoLatin = await subsetFont(readFileSync('fonts/shippori-mincho-latin-500.woff2'), LATIN, { targetFormat: 'woff2' });
const minchoLatinUrl = `/_astro/mp/${shortHash(minchoLatin)}.woff2`;
writeFileSync(join(dist, minchoLatinUrl), minchoLatin);
const minchoKana = await mincho.cut(common);
let long = '';
for (const slice of slices([...rare].join(''), readers.map((p) => p.long))) long += face((await mincho.cut(slice)).url, slice);
long += face(minchoKana.url, common) + face(minchoLatinUrl, LATIN);
const longSheet = `/_astro/mp/${shortHash(long)}.css`;
writeFileSync(join(dist, longSheet), long);

const sizes = [];
const longSizes = [];
for (const p of pages) {
  const own = p.own && (await piece(p.own));
  const preload = [{ url: latinUrl }, shared, own].filter(Boolean).map((f) => `<link rel="preload" href="${f.url}" as="font" type="font/woff2" crossorigin>`).join('');
  const story = p.long && (await mincho.cut(p.long));
  const faces = (own ? fontFace(own.url, p.own) : '') + (story ? face(story.url, p.long) : '');
  const more = p.long === undefined ? '' : `<link rel="stylesheet" href="${longSheet}">`;
  writeFileSync(p.path, fillPlaceholder(p.text, `${preload}<link rel="stylesheet" href="${sheet}">${more}${faces && `<style>${faces}</style>`}`));
  if (story) longSizes.push(minchoKana.size + minchoLatin.length + story.size);
  sizes.push(latin.length + shared.size + (own ? own.size : 0));
}
sizes.sort((a, b) => a - b);
const kb = (n) => `${Math.round(n / 1024)}KB`;
console.log(`display font: ${[...chars].length} characters; a page loads ${kb(sizes[sizes.length >> 1])} (at most ${kb(sizes.at(-1))}) of ${kb((await subsetFont(whole, chars, { targetFormat: 'woff2' })).length)}; ${pages.length} pages, ${made.size} files`);
longSizes.sort((a, b) => a - b);
console.log(`mincho, only where the device has none: ${longSizes.length} pages, ${kb(longSizes[longSizes.length >> 1])} (at most ${kb(longSizes.at(-1))}); its rules on ${readers.length} pages, ${kb(long.length)} unpacked`);
