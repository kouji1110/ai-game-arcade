#!/usr/bin/env node
// Usage: node scripts/town-signs.mjs [id ...] [--out dir]
// The signs of the town (/gallery/kanban/): signs/kit.js and signs/signs.js, printed by day, lit in the evening and with what
// is broken dark → public/kanban/<id>-<day|lit|night>.jpg. Then: node scripts/pics.mjs. Fonts: scripts/lib/sheets.mjs.
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const o = args.indexOf('--out');
const out = o >= 0 ? args.splice(o, 2)[1] : 'public/kanban';
const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
if (!existsSync(fonts)) throw new Error(`No fonts in ${fonts}: see the top of scripts/lib/sheets.mjs`);
mkdirSync(out, { recursive: true });
const kit = readFileSync('signs/kit.js', 'utf8');
const signs = readFileSync('signs/signs.js', 'utf8');
/** Name → size, as the page hangs them (src/lib/kanban.ts). */
const list = [...readFileSync('src/lib/kanban.ts', 'utf8').matchAll(/id: '([a-z]+)', w: (\d), h: (\d)/g)].map(([, id, w, h]) => ({ id, w: w * 600, h: h * 600 }));
const all = [{ id: 'title', w: 1600, h: 800 }, { id: 'title', as: 'title-phone', w: 800, h: 1000 }, ...list];
const css = readdirSync(fonts).flatMap((name) => readdirSync(join(fonts, name)).filter((f) => /^\d{3}\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="${pathToFileURL(join(fonts, name, f)).href}">`)).join('');

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const queue = all.filter((s) => !args.length || args.includes(s.as ?? s.id)).flatMap((s) => ['day', 'lit', 'night'].map((mode) => ({ ...s, mode })));
const print = async ({ id, as = id, w, h, mode }) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error(`${id}: ${e.message}`));
  await page.goto(pathToFileURL(join(process.cwd(), 'templates', 'title.css')).href);
  await page.setContent(`<!doctype html><html lang="ja" data-mode="${mode}" data-sign="${id}"><meta charset="utf-8">${css}<style>*{box-sizing:border-box;margin:0}html,body{width:${w}px;height:${h}px;overflow:hidden;background:#000}body{position:relative}.spill .is-off{visibility:hidden}</style><body></body></html>`);
  await page.addScriptTag({ content: kit + '\n' + signs });
  // Bulbs are sampled from a font: draw once so that it is asked for, and again when it is there.
  await page.evaluate(async () => { await document.fonts.load("400 100px 'Mochiy Pop One'", 'クリスマス大売り出し中たからくじ'); await document.fonts.ready; document.body.innerHTML = SIGNS[document.documentElement.dataset.sign](); await document.fonts.ready; });
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(out, `${as}-${mode}.jpg`), type: 'jpeg', quality: 88 });
  await page.close();
};
await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await print(queue.shift()); }));
await browser.close();
