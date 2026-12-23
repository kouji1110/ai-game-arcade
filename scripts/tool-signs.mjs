#!/usr/bin/env node
// Usage: node scripts/tool-signs.mjs [slug ...] [--out dir]
// The sign of each tool: tool-signs/<slug>.html (a sheet of 640x400) → public/tools/thumbs/<slug>.jpg, shown on /tools/,
// on the home page and in 「次はこれ」. The sign of 歩いてとどく年賀状 is drawn by scripts/nenga-pictures.mjs.
// They are one family, the painted signs of one old tool shop: flat cut paper, one object that is a second meaning of what
// the tool does, understood in a second at 125px wide; no interface, at most two letters, and yellow is the one accent.
// Grounds, one palette for the whole page, no two alike side by side or one above the other:
//   navy #20325c, red #cf3f2b, green #2f7a5f, blue #8fbcd6, sand #ecd7ab, clay #d98f78; ink #1d1c2a, cream #fff3dc, yellow #ffd21f.
// Then: node scripts/pics.mjs. Fonts: scripts/lib/sheets.mjs. With --out the pictures go there instead, to try things.
import { printSheets, wanted } from './lib/sheets.mjs';

const { names, out } = wanted('tool-signs');
const dir = out ?? 'public/tools/thumbs';
await printSheets({
  folder: 'tool-signs', names, width: 640, height: 400,
  outs: (slug) => [{ file: `${dir}/${slug}.jpg`, width: 640, height: 400, quality: 0.88 }],
});
