#!/usr/bin/env node
// Usage: with the site running, node scripts/header-fit.mjs   (OG_SITE, default http://localhost:3000; about 10 seconds)
// Does the header's row fit at every width people really have, with ordinary and with large letters?
// Written after it stuck out by 34 to 148px on common laptops for days: only 1440 had been looked at.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const WIDTHS = [320, 344, 360, 375, 385, 390, 393, 402, 412, 430, 480, 600, 768, 820, 1000, 1180, 1181, 1200, 1280, 1290, 1291, 1366, 1440, 1500, 1536, 1600, 1728, 1920, 2560];
const browser = await chromium.launch();
let bad = 0;
for (const large of [false, true]) {
  const page = await browser.newPage();
  await page.goto(`${site}/lab/`);
  await page.waitForTimeout(500);
  if (large) await page.click('[data-text-size]');
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(60);
    const over = await page.evaluate(() => {
      const row = document.querySelector('.header-in');
      // On phones the doors have a row of their own; anything else that falls out of the first row makes the header taller.
      const rows = new Set([...row.children].filter((e) => e.offsetParent && !e.matches('.doors')).map((e) => { const r = e.getBoundingClientRect(); return Math.round((r.top + r.height / 2) / 12); }));
      if (rows.size > 1) return 'a second row';
      const right = [...document.querySelectorAll('.header-in > *, .doors > *')].filter((e) => e.offsetParent).reduce((m, e) => Math.max(m, e.getBoundingClientRect().right), 0);
      // The last door under the magnifier is as wide as the row allows, and still wrong.
      const [last, find] = [document.querySelector('.doors a:last-child'), document.querySelector('.find-link')].map((e) => e.getBoundingClientRect());
      if (Math.abs(last.top - find.top) < 30 && last.right > find.left + 1) return Math.round(last.right - find.left);
      return Math.round(Math.max(right - row.getBoundingClientRect().right, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    });
    if (over === 'a second row' || over > 1) {
      bad++;
      console.log(`${width}px${large ? ', large letters' : ''}: ${over === 'a second row' ? over : `${over}px too wide`}`);
    }
  }
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} widths do not fit` : 'fits everywhere');
process.exitCode = bad ? 1 : 0;
