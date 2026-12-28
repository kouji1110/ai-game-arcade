#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/nanpun-thumbs.mjs [name ...]
// Pictures (640x400) in public/nanpun/ for the pages 「いま、何分ありますか」 offers that have no
// thumbnail of their own: the bus, the town, the bell, the newspaper, the live broadcast.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const out = new URL('../public/nanpun/', import.meta.url);
mkdirSync(out, { recursive: true });

/** address, the element with the picture, and where the 16:10 cut sits in it (0 left/top … 1 right/bottom). */
const SHOTS = {
  'machi-bus': ['/machi/bus/?at=2026-12-24T12:03', '.bus-stage', 0.5, 1],
  'machi-kanransha': ['/machi/kanransha/?at=2026-12-24T16:30&t=68', '.kan-window canvas', 0.5, 0.2],
  'machi-saigo-no-1pun': ['/machi/saigo-no-1pun/?at=2026-12-29T12:00:15', '.sg-wall', 0.5, 0.5],
  'machi-dekiru-made': ['/machi/?at=2026-12-24T12:00', '.machi-map', 0.12, 0.1, 0.32],
  'radio-hako': ['/radio/?at=2026-12-24T12:27', '[data-radio-town]', 0.5, 0.35],
  'radio-hanbun': ['/radio/hanbun/', '[data-half-canvas]', 0.5, 0.4],
  'lives-futari': ['/lives/futari/', '#michi .fu-stage', 0.5, 1],
  'lives-tanpen': ['/lives/tanpen/', '.tb', 0, 0, 0.605],
  'lab-monty-hall': ['/lab/#q-monty-hall', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-hako': ['/lab/#q-hako', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-ari': ['/lab/#q-ari', '.is-here .lq-pic svg', 0.5, 0.5],
  damashie: ['/damashie/', '.dm-grid img', 0.5, 0.5],
  // zukan-jikan.jpg is cut out of its share card (scripts/jikan-thumbs.mjs).
  'zukan-musubi': ['/zukan/musubi/awaji/', '.mu-sheet', 0.5, 0.06],
  'zukan-mikuro': ['/zukan/mikuro/kumamushi/', '.zk-case img', 0.5, 0.42],
  'zukan-umi': ['/zukan/umi/kushikurage/', '.zk-case img', 0.5, 0.5],
  zukan: ['/zukan/hexagon/', '.zk-case img', 0.5, 0.5],
  'lab-erebeta': ['/lab/#q-erebeta', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-kensa': ['/lab/#q-kensa', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-gacha': ['/lab/#q-gacha', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-koukan': ['/lab/#q-koukan', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-seki': ['/lab/#q-seki', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-mikan': ['/lab/#q-mikan', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-kasa': ['/lab/#q-kasa', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-osaki': ['/lab/#q-osaki', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-kiru': ['/lab/#q-kiru', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-soba': ['/lab/#q-soba', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-saikoro': ['/lab/#q-saikoro', '.is-here .lq-pic svg', 0.5, 0.5],
  'lab-life': ['/lab/life/', '[data-canvas]', 0.5, 0.5],
  kane: ['/kane/', '.kn-pic', 0.95, 0.5],
  nikki: ['/nikki/?at=2026-12-24T12:00', '.nk-scene', 0.1, 1, 0.76],
  shinbun: ['/shinbun/?at=2026-12-23T09:00', '[data-np-pic]', 0.5, 0.5],
  'live-bucho': ['/radio/?at=2026-12-24T12:18', '[data-radio-town]', 0.5, 0.5],
};
const wanted = process.argv.slice(2);
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
await Promise.all(
  Object.entries(SHOTS)
    .filter(([name]) => !wanted.length || wanted.includes(name))
    .map(async ([name, [address, selector, x, y, part = 1]]) => {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
      await page.goto(site + address);
      await page.addStyleTag({ content: 'astro-dev-toolbar,.nk-board{display:none}' });
      const el = page.locator(selector).first();
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1500);
      const box = await el.boundingBox();
      const width = Math.min(box.width, box.height * 1.6) * part;
      const height = width / 1.6;
      const clip = { x: box.x + (box.width - width) * x, y: box.y + (box.height - height) * y, width, height };
      const png = await page.screenshot({ clip });
      // Brought down (or up) to one size in the page itself, so no image library is needed.
      const jpg = await page.evaluate(async (data) => {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        const c = Object.assign(document.createElement('canvas'), { width: 640, height: 400 });
        c.getContext('2d').drawImage(img, 0, 0, 640, 400);
        return c.toDataURL('image/jpeg', 0.86).split(',')[1];
      }, png.toString('base64'));
      writeFileSync(new URL(`${name}.jpg`, out), Buffer.from(jpg, 'base64'));
      console.log(name);
      await page.close();
    }),
);
await browser.close();
