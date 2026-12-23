/**
 * 「凧あげ」のサムネイル（1280×800）。 node scripts/takoage-thumb.mjs [種]
 * 絵に描いた顔ではなく、少しおくれて動く手で「へのへのもへじ」を本当に飛ばした、その結果をうつす。
 * サイトを動かしておく（OG_SITE、なければ http://localhost:4321）。
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:4321';
const seed = Number(process.argv[2] ?? 1);
const out = process.argv[3] ?? new URL('../public/play/takoage/thumbnail.jpg', import.meta.url);
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
await page.goto(`${site}/play/takoage/index.html`);
const url = await page.evaluate(async (from) => {
  const { DT, WORKS, letter, rng, stepLetter } = await import('./logic.js');
  const { strokeOf } = await import('./brush.js');
  const work = WORKS[0];
  const strokes = work.parts.map((part, i) => {
    const s = letter(part);
    const r = rng(from * 31 + i);
    const seen = [];
    let at = 0;
    let drift = 0;
    while (!s.done) {
      let best = Infinity;
      for (let j = Math.max(0, at - 6); j < Math.min(s.tehon.length, at + 26); j++) {
        const d = Math.hypot(s.tehon[j][0] - s.k.x, s.tehon[j][1] - s.k.y);
        if (d < best) [best, at] = [d, j];
      }
      drift = (drift + (r() - 0.5) * 7) * 0.985;
      seen.push(s.tehon[Math.min(s.tehon.length - 1, at + 21)][1] + drift);
      const want = seen[Math.max(0, seen.length - 1 - Math.round(0.18 / DT))];
      s.aim += Math.max(-7, Math.min(7, want - s.aim));
      stepLetter(s);
    }
    return strokeOf(s.path, s.len * 1.32);
  });
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  globalThis.takoage.picture(cv.getContext('2d'), 1280, 800, work, strokes, { crowd: true, foot: 0.13 });
  return cv.toDataURL('image/jpeg', 0.88);
}, seed);
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
