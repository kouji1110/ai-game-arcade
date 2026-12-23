#!/usr/bin/env node
// Usage: with the site running, node scripts/damashie-thumbs.mjs [slug ...]   (OG_SITE, default http://localhost:3000)
// The still pictures of だまし絵, public/damashie/<slug>.jpg (960x720), taken from the pages themselves.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { TRICKS } from '../src/lib/damashie/list.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const out = new URL('../public/damashie/', import.meta.url);
mkdirSync(out, { recursive: true });
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const knob = Number(process.argv.find((a) => a.startsWith('--knob='))?.slice(7) ?? 0);
const dir = process.env.OUT ? new URL(`file://${process.env.OUT}/`) : out;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(TRICKS.filter((t) => !wanted.length || wanted.includes(t.slug)).map(async ({ slug }) => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => console.log(slug, e.message));
  await page.goto(`${site}/damashie/${slug}/`);
  await page.waitForTimeout(1500);
  if (knob) await page.evaluate((k) => { const s = document.querySelector('[data-tane]'); s.value = k; s.dispatchEvent(new Event('input')); }, knob);
  await page.waitForTimeout(400);
  const url = await page.evaluate(() => {
    const from = document.querySelector('[data-canvas]');
    if (!document.querySelector('.is-live')) return null;
    const c = Object.assign(document.createElement('canvas'), { width: 960, height: 720 });
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(from, 0, 0, 960, 720);
    return c.toDataURL('image/jpeg', 0.88);
  });
  if (url) writeFileSync(new URL(`${slug}.jpg`, dir), Buffer.from(url.split(',')[1], 'base64'));
  else console.log(slug, 'no picture');
  await page.close();
}));
await browser.close();
