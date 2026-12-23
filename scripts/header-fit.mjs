#!/usr/bin/env node
// Usage: with the site running, node scripts/header-fit.mjs   (OG_SITE, default http://localhost:3000; about 10 seconds)
// Does the header's row fit at every width people really have, with ordinary and with large letters?
// Written after it stuck out by 34 to 148px on common laptops for days: only 1440 had been looked at.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const WIDTHS = [320, 360, 390, 600, 768, 820, 1000, 1180, 1181, 1200, 1280, 1290, 1291, 1366, 1440, 1500, 1536, 1600, 1728, 1920, 2560];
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
      const right = [...document.querySelectorAll('.header-in > *, .site-nav > *')].filter((e) => e.offsetParent).reduce((m, e) => Math.max(m, e.getBoundingClientRect().right), 0);
      return Math.round(Math.max(right - row.getBoundingClientRect().right, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    });
    if (over > 1) {
      bad++;
      console.log(`${width}px${large ? ', large letters' : ''}: ${over}px too wide`);
    }
  }
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} widths do not fit` : 'fits everywhere');
process.exitCode = bad ? 1 : 0;
