#!/usr/bin/env node
// Usage: npm start (the built site), then node scripts/radio-shows.mjs [id ...] and node scripts/pics.mjs
// Takes the pictures of the programmes on /radio/ (public/radio/shows/<id>.jpg) out of the programmes themselves.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
/** Where each is on: an address, and how many seconds into it the picture is good. */
const SHOWS = {
  ongakukai: ['/radio/ongakukai/?at=2026-12-25T20:02:40', 3],
  kissa: ['/radio/?kissa&at=2026-12-26T19:06', 2],
  kaden: ['/radio/?kaden&at=2026-12-26T19:00', 10],
  hanbun: ['/radio/hanbun/', 2],
  bucho: ['/radio/?at=2026-12-26T15:18', 6],
  hako: ['/radio/?at=2026-12-26T21:20', 9],
  ue: ['/radio/?at=2026-12-24T21:48', 9],
  kasa: ['/radio/?at=2027-01-04T21:48', 9],
};
const asked = process.argv.slice(2);
mkdirSync('public/radio/shows', { recursive: true });
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
await Promise.all(Object.entries(SHOWS).filter(([id]) => !asked.length || asked.includes(id)).map(async ([id, [path, wait]]) => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.goto(site + path);
  await page.addStyleTag({ content: '.radio-view{position:fixed!important;inset:0;width:960px;height:720px;z-index:99}' });
  await page.evaluate(() => dispatchEvent(new Event('resize')));
  await page.waitForTimeout(wait * 1000);
  const jpg = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(document.querySelector('[data-radio-town], [data-hall-canvas], [data-half-canvas]').toDataURL('image/jpeg', 0.86)))));
  writeFileSync(`public/radio/shows/${id}.jpg`, Buffer.from(jpg.split(',')[1], 'base64'));
  await page.close();
}));
await browser.close();
