#!/usr/bin/env node
// Usage: node scripts/sign-photos.mjs [id ...] [--quick] [--out dir]
// The photographed signs at the top of /gallery/kanban/: faces (signs/photo/faces.js) are printed, then signs/photo/scenes.py
// puts them up as real things in Blender and follows the light → public/kanban/photo/<id>[-near].jpg. About a minute a picture on four cores;
// --quick is small and grainy, a few seconds each. Then: node scripts/pics.mjs.
// Once per machine: python3.13 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy pillow, and the fonts: scripts/lib/sheets.mjs
// with noto-sans-jp and barlow as well, plus @expo-google-fonts/noto-sans-jp (whole files, for letters cut out of steel).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { FACES } from '../signs/photo/faces.js';

const args = process.argv.slice(2);
const o = args.indexOf('--out');
const out = o >= 0 ? args.splice(o, 2)[1] : 'public/kanban/photo';
const modules = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules');
const fonts = join(modules, '@fontsource');
if (!existsSync(fonts)) throw new Error(`No fonts in ${fonts}: see the top of scripts/lib/sheets.mjs`);
const work = '/tmp/sign-photos';
mkdirSync(work, { recursive: true });
mkdirSync(out, { recursive: true });
const css = readdirSync(fonts).flatMap((name) => readdirSync(join(fonts, name)).filter((f) => /^\d{3}\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="${pathToFileURL(join(fonts, name, f)).href}">`)).join('');

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const queue = Object.entries(FACES);
await Promise.all([0, 1, 2, 3].map(async () => {
  while (queue.length) {
    const [id, { px: [w, h], html }] = queue.shift();
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(pathToFileURL(join(process.cwd(), 'templates', 'title.css')).href);
    await page.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8">${css}<style>*{box-sizing:border-box;margin:0}html,body{width:${w}px;height:${h}px;overflow:hidden}body{position:relative}</style>${html}</html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(work, `${id}.png`) });
    await page.close();
  }
}));
await browser.close();
const python = process.env.BLENDER_PYTHON ?? '/tmp/blender/bin/python';
const done = spawnSync(python, ['-W', 'ignore', 'signs/photo/scenes.py', work, resolve(out), modules, ...args], { stdio: 'inherit' });
process.exit(done.status ?? 1);
