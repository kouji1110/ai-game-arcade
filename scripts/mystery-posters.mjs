#!/usr/bin/env node
// Usage: node scripts/mystery-posters.mjs [slug ...] [--out dir]
// The picture of each mystery on /mysteries/ (うそさがし and マーダーミステリー alike):
// mystery-posters/<slug>.html (a sheet of 600x800 that draws itself, title and all)
// → public/covers/mysteries/<slug>.jpg (900x1200). Fonts: scripts/lib/sheets.mjs.
// One idea a sheet, and never the answer or a hint: what the records turn on stays out of the picture.
// Then: node scripts/page-og.mjs /mysteries/ /mysteries/uso/<slug>/. With --out the pictures go there instead.
import { printSheets, wanted } from './lib/sheets.mjs';

const { names, out } = wanted('mystery-posters');
const dir = out ?? 'public/covers/mysteries';
await printSheets({
  folder: 'mystery-posters', names, width: 600, height: 800,
  outs: (slug) => [{ file: `${dir}/${slug}.jpg`, width: 900, height: 1200, quality: 0.86 }],
});
