#!/usr/bin/env node
// Usage: node scripts/life-portraits.mjs [slug ...] [--out dir]
// One picture for each person of いくつもの一生: portraits/<slug>.html (a sheet of 600x800)
// → public/lives/<slug>.jpg (900x1200) and <slug>-s.jpg (420x560). Fonts: scripts/lib/sheets.mjs.
// With --out the pictures go there instead, to try things.
import { printSheets, wanted } from './lib/sheets.mjs';

const { names, out } = wanted('portraits');
const dir = out ?? 'public/lives';
await printSheets({
  folder: 'portraits', names, width: 600, height: 800,
  outs: (slug) => [{ file: `${dir}/${slug}.jpg`, width: 900, height: 1200, quality: 0.86 }, { file: `${dir}/${slug}-s.jpg`, width: 420, height: 560, quality: 0.84 }],
});
