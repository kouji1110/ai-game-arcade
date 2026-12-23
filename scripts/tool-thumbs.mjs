// Usage: node scripts/tool-thumbs.mjs [slug ...]
// The 16:10 picture of each tool (public/tools/thumbs/<slug>.jpg), used by 「次はこれ」. It is the
// sample result drawn on the /tools/ card, photographed. Run with the site running:
//   OG_SITE=http://localhost:3000 node scripts/tool-thumbs.mjs
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';


const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:4321';
const out = new URL('../public/tools/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.6, colorScheme: 'light' });
await page.goto(`${site}/tools/`, { waitUntil: 'networkidle' });
await page.addStyleTag({
  content: `astro-dev-toolbar, .site-header { display: none !important }
    ul:has(> li > .tool-card), ol:has(> li > .tool-card) { display: block !important }
    li:has(> .tool-card) { width: 420px !important }
    .tool-card, .tool-card:hover { transform: none }
    .tool-demo { width: 400px !important; height: 250px !important; min-height: 0 !important; border-radius: 0 !important; background: #eef0f4 !important }
    .tool-demo:not(:has(.demo-nenga)) { padding: 14px !important }
    .demo-wari { background: #fff !important }
    .demo-bubble { background: #fff !important }
    .demo-nenga { height: 250px !important }`,
});
const only = process.argv.slice(2);
for (const card of await page.locator('a.tool-card').all()) {
  const slug = (await card.getAttribute('href')).split('/').filter(Boolean).pop();
  if (only.length && !only.includes(slug)) continue;
  const demo = card.locator('.tool-demo');
  await demo.scrollIntoViewIfNeeded();
  await demo.locator('img').evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())));
  await demo.screenshot({ path: new URL(`${slug}.jpg`, out).pathname, type: 'jpeg', quality: 86 });
  console.log(slug);
}
await browser.close();
