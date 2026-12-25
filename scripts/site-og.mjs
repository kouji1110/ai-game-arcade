#!/usr/bin/env node
// Usage: node scripts/site-og.mjs [file]
// Renders the site's shared link-preview card, public/og.png (1200x630): four real works from edge to edge, two to play,
// one to read, one life, and under them the name and what is made here. Whoever gets the link has never heard of the town.
// Needs Playwright with Chromium, and the fonts of scripts/lib/sheets.mjs.
import { SITE_NAME } from '../src/lib/site.ts';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Understood in a second at 80px wide, and four grounds that differ. */
const WORKS = ['play/hiza-neko/poster.jpg', 'covers/tate-wa-otto.jpg', 'play/atodashi/poster.jpg', 'lives/olafur-bjarnason.jpg'];

const font = pathToFileURL(join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules/@fontsource/m-plus-1/800.css')).href;
// PW_CHANNEL=chrome uses the Chrome already on this machine instead of Playwright's own browser.
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(join(root, 'templates/title.css')).href);
const jpg = (file) => `data:image/jpeg;base64,${readFileSync(join(root, 'public', file)).toString('base64')}`;
await page.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8"><link rel="stylesheet" href="${font}">
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fff;color:#0f1014;font-family:"M PLUS 1",sans-serif;font-weight:800;font-feature-settings:"palt"}
  .wall{display:flex} .wall img{display:block;width:300px;height:400px;object-fit:cover}
  .foot{position:absolute;inset:400px 0 0;display:flex;align-items:center;gap:30px;padding:0 48px}
  .foot b{flex:none;display:grid;place-items:center;width:124px;height:124px;border-radius:32px;background:#ffe500;font-size:55px;letter-spacing:-.02em}
  h1{flex:none;margin:0;font-size:118px;line-height:1.1;letter-spacing:-.035em}
  p{margin:0 0 0 auto;font-size:41px;line-height:1.42;letter-spacing:-.02em;white-space:nowrap}
</style>
<div class="wall">${WORKS.map((w) => `<img src="${jpg(w)}">`).join('')}</div>
<div class="foot"><b>AI</b><h1>${SITE_NAME}</h1><p>AIが毎日つくる、<br>遊びと読みものの場所</p></div>`);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
await page.screenshot({ path: process.argv[2] ?? join(root, 'public/og.png') });
await browser.close();
