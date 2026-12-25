#!/usr/bin/env node
// Usage: node scripts/stamps.mjs [id ...]
// 部長のスタンプ (/tools/stamp/): stamps/sheet.js → public/tools/stamp/<id>.png, 740×640 without a ground.
// Then: node scripts/pics.mjs. Fonts: scripts/lib/sheets.mjs.
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const ids = process.argv.length > 2 ? process.argv.slice(2) : [...readFileSync('src/lib/stamps.ts', 'utf8').matchAll(/\{ id: '([a-z]+)'/g)].map((m) => m[1]);
const css = pathToFileURL(join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource', 'potta-one', '400.css')).href;
const sheet = readFileSync('stamps/sheet.js', 'utf8');
mkdirSync('public/tools/stamp', { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
await Promise.all(ids.map(async (id) => {
  const page = await browser.newPage({ viewport: { width: 370, height: 320 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.error(`${id}: ${e.message}`));
  await page.goto(pathToFileURL(join(process.cwd(), 'templates', 'title.css')).href);
  await page.setContent(`<!doctype html><html data-id="${id}"><link rel="stylesheet" href="${css}"><style>html,body{margin:0;background:transparent}</style><body></body></html>`);
  await page.addScriptTag({ content: sheet });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `public/tools/stamp/${id}.png`, omitBackground: true });
}));
await browser.close();
