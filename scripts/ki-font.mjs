#!/usr/bin/env node
// Usage: node scripts/ki-font.mjs     (after adding a character to public/play/ki-no-tonari/kanji.js)
// Cuts Kaisei Tokumin 800 (SIL OFL; where the fonts are: scripts/lib/sheets.mjs) down to the characters of
// 「木のとなりに、人をおくと」.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { NAMES } from '../public/play/ki-no-tonari/kanji.js';

const from = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource', 'kaisei-tokumin');
const to = 'public/play/ki-no-tonari';
const chars = `${Object.keys(NAMES).join('')}一ぐうなるほどピワンラーひそぽろどなた？もえじゅっ雨がふる木のとりに、人をおくと字の庭写真典遊び方0123456789/`;
const font = await subsetFont(readFileSync(join(from, 'files', 'kaisei-tokumin-japanese-800-normal.woff2')), chars, { targetFormat: 'woff2' });
writeFileSync(join(to, 'kaisei.woff2'), font);
copyFileSync(join(from, 'LICENSE'), join(to, 'kaisei-LICENSE.txt'));
console.log(`${new Set(chars).size} characters, ${Math.round(font.length / 1024)}KB`);
