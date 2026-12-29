// Does 「遊び方」 fit on one phone screen (360×640) when it opens? `npm run build && npm start`, then
//   OG_SITE=http://localhost:3000 node scripts/look-help.mjs [slug …] [--shots <dir>]
// Lists the games whose sheet has to be scrolled, by how many px, and those where no such button stands on the first screen. 30 seconds for all.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const args = process.argv.slice(2);
const cut = args.indexOf('--shots');
const shots = cut >= 0 ? args.splice(cut, 2)[1] : '';
if (shots) mkdirSync(shots, { recursive: true });
const root = new URL('../public/play/', import.meta.url);
const live = (slug) => {
  try {
    return !JSON.parse(readFileSync(new URL(`${slug}/game.json`, root), 'utf8')).draft;
  } catch {
    return false;
  }
};
const left = args.length ? args : readdirSync(root).filter(live);
const all = left.length;
const long = [];
const none = [];
const browser = await chromium.launch();
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let slug = left.shift(); slug; slug = left.shift()) {
      const context = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });
      const page = await context.newPage();
      try {
        await page.goto(`${site}/play/${slug}/`, { timeout: 15000 });
        await page.waitForTimeout(500);
        const button = page.locator('button:visible, a:visible').filter({ hasText: /遊び方|あそび方|あそびかた|つき方/ }).first();
        if (!(await button.count())) {
          none.push(slug);
          continue;
        }
        await button.click({ timeout: 4000 });
        await page.waitForTimeout(500);
        const over = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('*')].filter((e) => e.clientHeight > 150 && e.checkVisibility() && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => e.scrollHeight - e.clientHeight)));
        if (over > 2) long.push([slug, over]);
        if (shots) await page.screenshot({ path: `${shots}/${slug}.png` });
      } catch (error) {
        none.push(`${slug} (${String(error.message).split('\n')[0]})`);
      } finally {
        await context.close();
      }
    }
  }),
);
await browser.close();
console.log(`${all}本のうち、開いて下へ送る「遊び方」: ${long.length}本`);
for (const [slug, over] of long.sort((a, b) => b[1] - a[1])) console.log(`  ${slug} +${over}px`);
if (none.length) console.log(`はじめの画面にボタンが見つからない: ${none.join('、')}`);
