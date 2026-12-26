// Usage: node scripts/ts.mjs scripts/lab-thumb.mts <slug>, then node scripts/pics.mjs
// The card picture of an experiment (src/lib/lab/art.ts) as public/nanpun/lab-<slug>.jpg, 640×400. Needs no server.
import { createRequire } from 'node:module';
import { labArt } from '../src/lib/lab/art';

const { chromium } = createRequire(import.meta.url)('playwright');
const slug = process.argv.at(-1)!;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
await page.setContent(`<body style="margin:0"><svg width="640" height="400" viewBox="0 0 320 200">${labArt(slug)}</svg>`);
await page.screenshot({ path: `public/nanpun/lab-${slug}.jpg`, type: 'jpeg', quality: 86 });
await browser.close();
