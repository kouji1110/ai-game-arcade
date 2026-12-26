#!/usr/bin/env node
// Usage: node scripts/art-near.mjs [slug …]        (then node scripts/pics.mjs)
// Steps up to a picture of the gallery: writes public/art/<slug>/near.jpg, a square cut out of it, which hangs beside the
// words under the work (src/pages/gallery/[slug].astro). The places are in src/data/art-near.json. Choose the part one would lean towards, without buttons or signs.
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import sharp from 'sharp';

/** The number of the picture, the middle of the square (parts of the width and the height), its side (part of the width). */
const SPOTS = JSON.parse(readFileSync('src/data/art-near.json', 'utf8'));
const SIDE = 1080;
const { chromium } = createRequire(import.meta.url)('playwright');
const root = 'public';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  let file = join(root, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (file.endsWith('/')) file += 'index.html';
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch();
const jobs = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SPOTS);

// `at` holds a moment of a picture that moves or follows the clock; `open` takes one thing out to look at (a stamp).
async function pictureOf(slug, { seed, still, meet, at, open }) {
  const work = JSON.parse(readFileSync(join(root, 'art', slug, 'work.json'), 'utf8'));
  if (work.prints) return sharp(join(root, 'art', slug, 'prints', `${String(seed).padStart(4, '0')}.jpg`)).toBuffer();
  const [w, h] = work.aspectRatio.split(':').map(Number);
  const width = w >= h ? 1000 : 750;
  const page = await browser.newPage({ viewport: { width, height: Math.round((width * h) / w) }, deviceScaleFactor: 3 });
  await page.goto(`http://127.0.0.1:${server.address().port}/art/${slug}/?seed=${seed}${still ? '&still' : ''}${meet ? '&meet' : ''}${at === undefined ? '' : `&at=${at}`}${open ? `&open=${open}` : ''}`);
  await page.waitForTimeout(3000);
  const shot = await page.screenshot();
  await page.close();
  return shot;
}
await Promise.all([0, 1, 2].map(async () => {
  while (jobs.length) {
    const slug = jobs.shift();
    if (!SPOTS[slug]) throw new Error(`no spot for ${slug}`);
    // `more`: other numbers, or other corners, hung in a row under it as near-2.jpg, near-3.jpg …
    for (const [i, spot] of [SPOTS[slug], ...(SPOTS[slug].more ?? [])].entries()) {
      const { x, y, side: part, flip } = spot, size = i ? 840 : SIDE;
      const picture = await pictureOf(slug, spot);
      const { width, height } = await sharp(picture).metadata();
      const side = Math.round(width * part);
      const at = (middle, whole) => Math.round(Math.min(whole - side, Math.max(0, middle * whole - side / 2)));
      await sharp(picture).extract({ left: at(x, width), top: at(y, height), width: side, height: side }).resize(size, size, { kernel: 'lanczos3' }).flip(Boolean(flip))
        .jpeg({ quality: 86, mozjpeg: true }).toFile(join(root, 'art', slug, i ? `near-${i + 1}.jpg` : 'near.jpg'));
    }
  }
}));
await browser.close();
server.close();
