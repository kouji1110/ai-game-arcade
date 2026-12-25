#!/usr/bin/env node
// Usage: node scripts/game-posters.mjs [slug ...] [--out dir]
// The poster of each game: posters/<slug>.html (a sheet of 600x800) → public/play/<slug>/poster.jpg (900x1200).
// The pages send small copies of it (scripts/pics.mjs, to be run afterwards). Fonts and how a sheet works: scripts/lib/sheets.mjs.
// A game with `wide` in scripts/lib/hangs.mjs also gets wide.avif: the same sheet with the paper going on to the left and right,
// for the first screen of a computer (templates/title.css).
// With --out the pictures go there instead, to try things.
import { HANGS, WIDE } from './lib/hangs.mjs';
import { printSheets, wanted } from './lib/sheets.mjs';

const { names, out } = wanted('posters');
const file = (slug) => (out ? `${out}/${slug}.jpg` : `public/play/${slug}/poster.jpg`);
const wide = names.filter((slug) => HANGS[slug]?.wide);
const [far, near] = WIDE;
const sides = (at) => (at === 'right' ? { left: far, right: near } : { left: near, right: far });
await Promise.all([
  printSheets({
    folder: 'posters', names, width: 600, height: 800,
    outs: (slug) => [{ file: file(slug), width: 900, height: 1200, quality: 0.86 }],
  }),
  ...['left', 'right'].map((at) => ({ at, some: wide.filter((slug) => (HANGS[slug].at ?? 'left') === at) })).filter(({ some }) => some.length).map(({ at, some }) => printSheets({
    folder: 'posters', names: some, width: 600, height: 800, ...sides(at),
    outs: (slug) => [{ file: out ? `${out}/${slug}.avif` : `public/play/${slug}/wide.avif`, width: Math.round((600 + far + near) * 1.35), height: 1080, quality: 0.95 }],
  })),
]);
