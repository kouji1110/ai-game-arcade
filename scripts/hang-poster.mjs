#!/usr/bin/env node
// Usage: node scripts/hang-poster.mjs <slug ...>
// Makes the game's poster (public/play/<slug>/poster.jpg, scripts/game-posters.mjs) its first screen: the picture in
// #title .poster-art becomes the poster, and the colour round it is the one most of the poster's own edge has.
// Needs templates/title.css in the game. Look at the screen afterwards, upright and wide.
// How it hangs on a wide screen (left, right, in the middle; whether its edges go on over the wall): scripts/lib/hangs.mjs.
// Where one hangs already and has been drawn anew, only the colours round it are worked out again.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { HANGS } from './lib/hangs.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage();
for (const slug of process.argv.slice(2)) {
  const dir = join(root, 'public', 'play', slug);
  const jpg = readFileSync(join(dir, 'poster.jpg')).toString('base64');
  const found = await page.evaluate(async (data) => {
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
    // What the left and the right edge look like from top to bottom, as a few flat bands: neighbours alike become one.
    const H = 240;
    const e = new OffscreenCanvas(900, H).getContext('2d');
    e.drawImage(img, 0, 0, 900, H);
    const edges = [1, 893].map((x) => {
      const d = e.getImageData(x, 0, 6, H).data;
      const bands = Array.from({ length: H }, (_, y) => ({ n: 1, c: [0, 1, 2].map((k) => [0, 1, 2, 3, 4, 5].reduce((sum, i) => sum + d[(y * 6 + i) * 4 + k] / 6, 0)) }));
      while (bands.length > 1) {
        const gaps = bands.slice(1).map((b, i) => {
          const thin = Math.min(b.n, bands[i].n);
          return Math.hypot(...b.c.map((v, k) => v - bands[i].c[k])) * (thin < 5 ? (thin / 5) * 0.6 : 1);
        });
        const least = Math.min(...gaps);
        if (least > 13) break;
        const at = gaps.indexOf(least);
        const [p, q] = [bands[at], bands[at + 1]];
        bands.splice(at, 2, { n: p.n + q.n, c: p.c.map((v, k) => (v * p.n + q.c[k] * q.n) / (p.n + q.n)) });
      }
      let y = 0;
      return bands.map(({ n, c }) => ({ hex: `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`, from: (y / H) * 100, to: ((y += n) / H) * 100 }));
    });
    // Whichever of the two inks stands out more.
    return { edges, sheet: `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`, ink: 1.05 / (light + 0.05) > (light + 0.05) / 0.055 ? '#ffffff' : '#0f1014' };
  }, jpg);
  const file = join(dir, 'index.html');
  let html = readFileSync(file, 'utf8');
  const open = html.match(/<section[^>]*id="title"[^>]*>/)?.[0];
  const at = html.indexOf('<div class="poster-art"');
  const to = html.indexOf('<div class="poster-menu"');
  if (!open || at < 0 || to < at) throw new Error(`${slug}: its first screen is not the usual poster`);
  const hang = HANGS[slug] ?? {};
  const { edges } = found;
  const [sheet, ink] = hang.sheet ?? [found.sheet, found.ink];
  const wall = (bands) => {
    const above = typeof hang.walls === 'number' ? hang.walls : 0;
    const kept = bands.filter((b) => b.to > above).map((b) => ({ ...b, from: Math.max(b.from, above) }));
    if (above) kept.unshift({ hex: sheet, from: 0, to: above });
    return `linear-gradient(${kept.map((b) => `${b.hex} ${+b.from.toFixed(1)}% ${+b.to.toFixed(1)}%`).join(', ')})`;
  };
  const styles = [
    `--sheet: ${sheet}`,
    ...(hang.btn ? [`--sheet-btn: ${hang.btn}`] : []),
    `--sheet-ink: ${ink}`,
    ...(hang.walls ? [`--wall-l: ${wall(edges[0])}`, `--wall-r: ${wall(edges[1])}`] : []),
    ...(hang.top ? [`--words-top: ${hang.top}vh`] : []),
    ...(hang.up ? [`--menu-up: ${hang.up}vh`] : []),
    ...(hang.ink ? [`--words-ink: ${hang.ink}`] : []),
    ...(hang.row ? [`--row-ink: ${hang.row}`] : []),
  ];
  const colours = ` style="${styles.join('; ')}">`;
  const ways = ['hung', hang.at === 'right' && 'on-right', hang.at === 'middle' && 'in-middle', hang.walls && 'walls', hang.letters && 'own-letters', hang.wide && 'wide'].filter(Boolean).join(' ');
  if (/poster hung/.test(open)) {
    writeFileSync(file, html.replace(open, open.replace(/ style="[^"]*">$/, colours).replace(/\bhung( (on-right|in-middle|walls|own-letters|wide))*/, ways)));
    console.log(slug, sheet, ink);
    continue;
  }
  const indent = html.slice(html.lastIndexOf('\n', to) + 1, to);
  html = `${html.slice(0, at)}<div class="poster-art" aria-hidden="true"><img src="poster.jpg" alt="" width="900" height="1200" /></div>\n${indent}${html.slice(to)}`;
  html = html.replace(open, open.replace(/class="([^"]*)\bposter\b/, `class="$1poster ${ways}`).replace(/>$/, colours));
  writeFileSync(file, html);
  copyFileSync(join(root, 'templates', 'title.css'), join(dir, 'title.css'));
  console.log(slug, sheet, ink);
}
await browser.close();
