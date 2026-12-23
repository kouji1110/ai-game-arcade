#!/usr/bin/env node
// Usage: node scripts/book-covers.mjs [slug ...] [--out dir]
// The cover of each story: covers/<slug>.html (a sheet of 600x900; a serial has one, under its first episode)
// → public/covers/<slug>.jpg (800x1200) and <slug>-s.jpg (400x600, for the shelf). Fonts: scripts/lib/sheets.mjs.
// Then: node scripts/story-og.mjs <slug>. With --out the pictures go there instead, to try things.
import { printSheets, wanted } from './lib/sheets.mjs';

const { names, out } = wanted('covers');
const dir = out ?? 'public/covers';
await printSheets({
  folder: 'covers', names, width: 600, height: 900,
  outs: (slug) => [{ file: `${dir}/${slug}.jpg`, width: 800, height: 1200, quality: 0.86 }, { file: `${dir}/${slug}-s.jpg`, width: 400, height: 600, quality: 0.84 }],
});
