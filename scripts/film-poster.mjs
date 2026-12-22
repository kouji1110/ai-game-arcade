// The still picture of a life's film, public/films/<slug>.jpg (link card and share image).
// Usage: npm run build && npm start (another terminal), then
//   node scripts/film-poster.mjs <slug> <seconds> [http://localhost:3000]
// The slug hayaokuri is 「みんなの一生、早送り」 (/lives/hayaokuri/).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const [slug, at = '12.5', site = 'http://localhost:3000'] = process.argv.slice(2);
if (!slug) throw new Error('usage: node scripts/film-poster.mjs <slug> <seconds>');
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 675 } });
await page.goto(`${site}/lives/${slug}/${slug === 'hayaokuri' ? '' : 'movie/'}?t=${at}`);
await page.addStyleTag({ content: '.film{position:fixed!important;inset:0;z-index:9999;max-height:none!important;border-radius:0!important}.film-start,.film-text{display:none!important}' });
await page.waitForTimeout(400);
mkdirSync('public/films', { recursive: true });
await page.screenshot({ path: `public/films/${slug}.jpg`, type: 'jpeg', quality: 86 });
await browser.close();
