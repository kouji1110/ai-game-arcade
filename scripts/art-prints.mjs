#!/usr/bin/env node
// Usage: node scripts/art-prints.mjs <slug> <seed> [passes] [scale] [workers]
// Finishes one picture traced from light (public/art/<slug>/, trace.js) and writes prints/<seed>.jpg. Visitors get this
// picture; their own browser never traces. Several browsers trace with random numbers of their own and the passes are
// averaged. Minutes on a CPU: run it in the background, and look at the result at full size.
import { createReadStream, existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright');
const [slug, seed, passes, scale = '1', workers = '2'] = process.argv.slice(2);
if (!slug || !seed) throw new Error('Usage: node scripts/art-prints.mjs <slug> <seed> [passes] [scale] [workers]');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };
const server = createServer((req, res) => {
  const file = join(root, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!file.startsWith(root) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const count = Number(workers);
const each = Math.ceil(Number(passes ?? 400) / count);
const started = Date.now();

async function trace(k) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } });
  page.on('pageerror', (e) => console.error(e.message));
  // Each browser starts its frame numbers somewhere else, so no two follow the same rays.
  await page.addInitScript((from) => {
    const G = WebGL2RenderingContext.prototype;
    const [find, set] = [G.getUniformLocation, G.uniform1i];
    let frame;
    G.getUniformLocation = function (p, name) {
      const at = find.call(this, p, name);
      if (name === 'uFrame') frame = at;
      return at;
    };
    G.uniform1i = function (at, v) {
      // uFrame 0 also means 「start from black」: keep it, and move only the later ones.
      return set.call(this, at, at && at === frame && v ? v + from : v);
    };
  }, k * 100000);
  await page.goto(`http://127.0.0.1:${server.address().port}/art/${slug}/index.html?draw=1&seed=${seed}&scale=${scale}&n=${each}`);
  await page.waitForFunction((n) => Number(document.querySelector('canvas').dataset.n) >= n, each, { timeout: 3_600_000, polling: 1000 });
  const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
  await browser.close();
  return sharp(Buffer.from(data.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
}
const layers = await Promise.all(Array.from({ length: count }, (_, k) => trace(k)));
server.close();
const { width, height, channels } = layers[0].info;
const mean = Buffer.alloc(width * height * channels);
for (let i = 0; i < mean.length; i++) mean[i] = Math.round(layers.reduce((sum, l) => sum + l.data[i], 0) / count);
const name = `${String(seed).padStart(4, '0')}.jpg`;
mkdirSync(join(root, 'art', slug, 'prints'), { recursive: true });
await sharp(mean, { raw: { width, height, channels } }).jpeg({ quality: 88, mozjpeg: true }).toFile(join(root, 'art', slug, 'prints', name));
console.log(`${slug} ${name}: ${width}×${height}, ${each * count} passes, ${Math.round((Date.now() - started) / 1000)}s`);
