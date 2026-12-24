#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/nigaoe-pics.mjs
// 町の人がかいた、あなたの似顔絵: three visitors of different kinds side by side, as the share picture (public/og/pages/)
// and as the picture of 「いま、何分ありますか」 (public/nanpun/). The page itself draws them.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const poster = (s) => ({ href: `/games/${s}/`, title: s, pic: `/play/${s}/poster.jpg`, up: true });
const cover = (s) => ({ href: `/stories/${s}/`, title: s, pic: `/covers/${s}.jpg`, up: true });
const VISITORS = [
  { been: ['/stories/negiri-jizo/', '/stories/juunikai-kara/', '/stories/matsutake-no-basho/', '/games/yofuke-oden/'], recent: ['negiri-jizo', 'matsutake-no-basho'].map(cover), at: '2026-12-25T13:00' },
  { been: ['/games/kagefumi/', '/games/poi-ichimai/', '/games/takoage/', '/games/sekken-suberi/', '/games/hinata-neko/', '/radio/'], recent: ['kagefumi', 'takoage', 'hinata-neko', 'poi-ichimai'].map(poster), at: '2026-12-25T13:00' },
  { been: ['/gallery/rousoku/', '/gallery/toji-no-kage/', '/gallery/kumori-garasu/', '/gallery/oki-no-asa/', '/games/cake-wa-buji/'], recent: ['yomawari', 'zenbu-ka', 'monkiri-gata'].map(poster), at: '2026-12-25T01:30' },
];
const browser = await chromium.launch();
const sheets = await Promise.all(
  VISITORS.map(async (v) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await context.addInitScript(({ been, recent }) => { localStorage.setItem('aga-machi', JSON.stringify(been)); localStorage.setItem('aga-recent', JSON.stringify(recent)); }, v);
    const page = await context.newPage();
    await page.goto(`${site}/machi/nigaoe/?at=${v.at}`);
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(400); await page.click('[data-ng-next]'); }
    await page.waitForTimeout(600);
    return page.evaluate(() => document.querySelector('[data-ng-canvas]').toDataURL('image/jpeg', 0.92));
  }),
);
for (const [w, h, out, type, words] of [[1200, 630, 'public/og/pages/machi-nigaoe.png', 'png', true], [640, 400, 'public/nanpun/machi-nigaoe.jpg', 'jpeg', false]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${site}/about/`);
  await page.evaluate(({ sheets, words }) => {
    const face = getComputedStyle(document.documentElement).getPropertyValue('--display').replaceAll('"', "'");
    document.body.innerHTML = `<div style="position:fixed;inset:0;z-index:99;background:#2c5f9e;overflow:hidden"><div style="display:flex;gap:2.6%;padding:${words ? '0 3%' : '0 2.6%'}">${sheets.map((s) => `<img src="${s}" style="width:31.6%;display:block">`).join('')}</div>${words ? `<p style="position:absolute;inset:auto 0 0;margin:0;padding:18px 36px 24px;background:#2c5f9e;color:#fff;font:800 58px/1.2 ${face}">町の人がかいた、あなたの似顔絵</p>` : ''}</div>`;
  }, { sheets, words });
  await page.evaluate(() => Promise.all([document.fonts.load("800 58px 'M PLUS 1 Display'", '町の人がかいた、あなたの似顔絵'), ...[...document.images].map((i) => i.decode())]));
  await page.screenshot({ path: out, type, ...(type === 'jpeg' && { quality: 88 }) });
  console.log(out);
}
await browser.close();
