// The card a sent link of /games/banzuke/ shows: the ranking sheet of a family, beside the name of the page.
// npm run build && npm start, then: OG_SITE=http://localhost:3000 node scripts/banzuke-og.mjs
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const at = `${process.env.OG_SITE ?? 'http://localhost:3000'}/games/banzuke/`;
await page.goto(at);
const poi = [9, 14, 3, 6];
await page.evaluate((got) => localStorage.setItem('tool:banzuke:now', JSON.stringify({ day: '2027-01-01', seed: 3, players: ['お父さん', 'おばあちゃん', '弟', 'いとこ'].map((name) => ({ name })), bouts: [{ slug: 'poi-ichimai', got }, { slug: 'fukuwarai', got: [80, 90, 10, 20] }, { slug: 'takoage', got: [10, 60, 70, 40] }] })), poi);
await page.reload();
await page.waitForTimeout(1500);
const sheet = Buffer.from((await page.evaluate(() => document.querySelector('[data-bz-sheet]').toDataURL())).split(',')[1], 'base64');
await page.evaluate(() => {
  document.body.innerHTML = '<div style="position:fixed;inset:0;background:#a5d2e6;color:#14120f"><b style="position:absolute;left:60px;top:150px;font:400 112px/1.15 Banzuke">うちの<br>番付</b><span style="position:absolute;left:64px;top:440px;font:700 32px/1.5 sans-serif">スマホ1台をまわして、<br>家族で3番勝負。</span></div>';
});
await page.waitForTimeout(300);
const ground = await page.screenshot();
await browser.close();
await sharp(ground).composite([{ input: await sharp(sheet).resize({ height: 590 }).toBuffer(), left: 700, top: 20 }]).png({ palette: true, quality: 90 }).toFile('public/og/pages/games-banzuke.png');
