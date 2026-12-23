#!/usr/bin/env node
// Usage: node scripts/game-posters.mjs [slug ...] [--out dir]
// The poster of each game: posters/<slug>.html (a 600x800 sheet: <style>, SVG, canvas, anything that
// draws by itself) → public/play/<slug>/poster.jpg (900x1200) and poster-s.jpg (420x560, for the wall on /games/).
// The letters come from open fonts that are not part of this repository. Once per machine:
//   mkdir -p /tmp/fonts && cd /tmp/fonts && npm init -y && npm i @fontsource/{dela-gothic-one,reggae-one,rampart-one,yusei-magic,zen-antique,shippori-mincho-b1,potta-one,dotgothic16,hachi-maru-pop,stick,rocknroll-one,kaisei-tokumin,zen-maru-gothic,mochiy-pop-one,yuji-syuku,train-one,rubik-mono-one,anton,zen-kaku-gothic-new,noto-serif-jp,m-plus-1,kiwi-maru,new-tegomin}
// (POSTER_FONTS=/other/place when they live elsewhere). With --out the pictures go there instead, to try things.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
if (!existsSync(fonts)) throw new Error(`No fonts in ${fonts}: see the top of this file`);
const args = process.argv.slice(2);
const at = args.indexOf('--out');
const out = at >= 0 ? args.splice(at, 2)[1] : undefined;
if (out) mkdirSync(out, { recursive: true });
const queue = args.length ? args : readdirSync(join(root, 'posters')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));

/** Every weight a family has. */
const css = readdirSync(fonts).flatMap((name) =>
  readdirSync(join(fonts, name)).filter((f) => /^\d{3}\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="${pathToFileURL(join(fonts, name, f)).href}">`),
).join('');
const sheet = (body) => `<!doctype html><html lang="ja"><meta charset="utf-8">${css}<style>
  *{box-sizing:border-box;margin:0}html,body{width:600px;height:800px;overflow:hidden}
  body{position:relative;font-feature-settings:"palt";-webkit-font-smoothing:antialiased}svg,canvas{display:block}
</style>${body}</html>`;

const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
async function shoot(slug) {
  const page = await browser.newPage({ viewport: { width: 600, height: 800 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => console.error(`${slug}: ${e.message}`));
  // A file: page may load the fonts; a blank one may not.
  await page.goto(pathToFileURL(join(root, 'templates', 'title.css')).href);
  await page.setContent(sheet(readFileSync(join(root, 'posters', `${slug}.html`), 'utf8')));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const dir = out ?? join(root, 'public', 'play', slug);
  const png = (await page.screenshot({ type: 'png' })).toString('base64');
  const jpg = (w, h, q) => page.evaluate(async ([data, width, height, quality]) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width, height });
    const p = c.getContext('2d');
    p.imageSmoothingQuality = 'high';
    p.drawImage(img, 0, 0, width, height);
    return c.toDataURL('image/jpeg', quality).split(',')[1];
  }, [png, w, h, q]);
  const name = (small) => join(dir, out ? `${slug}${small}.jpg` : `poster${small}.jpg`);
  writeFileSync(name(''), Buffer.from(await jpg(900, 1200, 0.86), 'base64'));
  writeFileSync(name('-s'), Buffer.from(await jpg(420, 560, 0.84), 'base64'));
  await page.close();
}
await Promise.all([0, 1, 2, 3].map(async () => {
  while (queue.length) await shoot(queue.shift());
}));
await browser.close();
