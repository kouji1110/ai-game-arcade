#!/usr/bin/env node
// Usage: node scripts/hang-poster.mjs <slug ...>
// Makes the game's poster (public/play/<slug>/poster.jpg, scripts/game-posters.mjs) its first screen: the picture in
// #title .poster-art becomes the poster, and the colour round it is the one most of the poster's own edge has.
// Needs templates/title.css in the game. Look at the screen afterwards, upright and wide.
// Where one hangs already and has been drawn anew, only the colour round it is worked out again.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage();
for (const slug of process.argv.slice(2)) {
  const dir = join(root, 'public', 'play', slug);
  const jpg = readFileSync(join(dir, 'poster.jpg')).toString('base64');
  const { sheet, ink } = await page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${data}`;
    await img.decode();
    const c = new OffscreenCanvas(90, 120).getContext('2d');
    c.drawImage(img, 0, 0, 90, 120);
    // The colour of the two long edges that occurs most, in coarse steps, then averaged.
    const bins = new Map();
    for (const x of [1, 2, 87, 88]) for (let y = 0; y < 120; y++) {
      const [r, g, b] = c.getImageData(x, y, 1, 1).data;
      const key = [r, g, b].map((v) => v >> 5).join();
      const bin = bins.get(key) ?? [0, 0, 0, 0];
      bins.set(key, [bin[0] + r, bin[1] + g, bin[2] + b, bin[3] + 1]);
    }
    const [r, g, b, n] = [...bins.values()].sort((p, q) => q[3] - p[3])[0];
    const rgb = [r, g, b].map((v) => Math.round(v / n));
    const light = rgb.map((v) => (v / 255) ** 2.2).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    // Whichever of the two inks stands out more.
    return { sheet: `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`, ink: 1.05 / (light + 0.05) > (light + 0.05) / 0.055 ? '#ffffff' : '#0f1014' };
  }, jpg);
  const file = join(dir, 'index.html');
  let html = readFileSync(file, 'utf8');
  const open = html.match(/<section[^>]*id="title"[^>]*>/)?.[0];
  const at = html.indexOf('<div class="poster-art"');
  const to = html.indexOf('<div class="poster-menu"');
  if (!open || at < 0 || to < at) throw new Error(`${slug}: its first screen is not the usual poster`);
  const colours = ` style="--sheet: ${sheet}; --sheet-ink: ${ink}">`;
  if (/poster hung/.test(open)) {
    writeFileSync(file, html.replace(open, open.replace(/ style="[^"]*">$/, colours)));
    console.log(slug, sheet, ink);
    continue;
  }
  const indent = html.slice(html.lastIndexOf('\n', to) + 1, to);
  html = `${html.slice(0, at)}<div class="poster-art" aria-hidden="true"><img src="poster.jpg" alt="" width="900" height="1200" /></div>\n${indent}${html.slice(to)}`;
  html = html.replace(open, open.replace(/class="([^"]*)\bposter\b/, 'class="$1poster hung').replace(/>$/, colours));
  writeFileSync(file, html);
  copyFileSync(join(root, 'templates', 'title.css'), join(dir, 'title.css'));
  console.log(slug, sheet, ink);
}
await browser.close();
