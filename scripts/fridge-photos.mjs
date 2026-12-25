#!/usr/bin/env node
// Usage: node scripts/fridge-photos.mjs [no ...] [--quick] [--out dir]
// 「冷蔵庫の国境線」: what is written in the fridge (pictures/reizouko-no-kokkyou/faces.js) is printed, then scenes.py
// builds the fridge in Blender → public/stories/reizouko-no-kokkyou/NN.jpg. --quick: small and grainy, a few seconds each.
// What to install once per machine: the top of scripts/sign-photos.mjs. Afterwards: node scripts/pics.mjs.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { FACES } from '../pictures/reizouko-no-kokkyou/faces.js';

const args = process.argv.slice(2);
const o = args.indexOf('--out');
const out = o >= 0 ? args.splice(o, 2)[1] : 'public/stories/reizouko-no-kokkyou';
const modules = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules');
const fonts = join(modules, '@fontsource');
const work = '/tmp/fridge-photos';
mkdirSync(work, { recursive: true });
mkdirSync(out, { recursive: true });
const css = readdirSync(fonts).flatMap((name) => readdirSync(join(fonts, name)).filter((f) => /^\d{3}\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="${pathToFileURL(join(fonts, name, f)).href}">`)).join('');
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.goto(pathToFileURL(join(process.cwd(), 'templates', 'title.css')).href);
for (const [id, { px: [w, h], html }] of Object.entries(FACES)) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8">${css}<style>*{box-sizing:border-box;margin:0}html,body{width:${w}px;height:${h}px;overflow:hidden}body{position:relative}</style>${html}</html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(work, `${id}.png`) });
}
await browser.close();
const python = process.env.BLENDER_PYTHON ?? '/tmp/blender/bin/python';
const done = spawnSync(python, ['-W', 'ignore', 'pictures/reizouko-no-kokkyou/scenes.py', work, resolve(out), modules, ...args], { stdio: 'inherit' });
process.exit(done.status ?? 1);
