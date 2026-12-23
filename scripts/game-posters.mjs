#!/usr/bin/env node
// Usage: node scripts/game-posters.mjs [slug ...] [--out dir]
// The poster of each game: posters/<slug>.html (a sheet of 600x800) → public/play/<slug>/poster.jpg (900x1200)
// and poster-s.jpg (420x560, for the wall on /games/). Fonts and how a sheet works: scripts/lib/sheets.mjs.
// With --out the pictures go there instead, to try things.
import { printSheets, wanted } from './lib/sheets.mjs';

const { names, out } = wanted('posters');
const file = (slug, small) => (out ? `${out}/${slug}${small}.jpg` : `public/play/${slug}/poster${small}.jpg`);
await printSheets({
  folder: 'posters', names, width: 600, height: 800,
  outs: (slug) => [{ file: file(slug, ''), width: 900, height: 1200, quality: 0.86 }, { file: file(slug, '-s'), width: 420, height: 560, quality: 0.84 }],
});
