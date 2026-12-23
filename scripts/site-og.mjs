#!/usr/bin/env node
// Usage: node scripts/site-og.mjs
// Renders the site's shared link-preview card, public/og.png (1200x630), in the site's look.
// Needs Playwright with Chromium.
import { SITE_NAME } from '../src/lib/site.ts';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const dataUrl = (file) => {
  const ext = file.split('.').pop();
  const type = ext === 'svg' ? 'image/svg+xml' : ext === 'png' ? 'image/png' : 'image/jpeg';
  return `data:${type};base64,${readFileSync(join(pub, file)).toString('base64')}`;
};
const pictures = [
  ['play/sekigae/thumbnail.jpg', 'ゲーム'],
  ['play/kairanban/thumbnail.jpg', 'ゲーム'],
  ['art/danchi-monohoshi/thumbnail.jpg', 'ギャラリー'],
  ['play/otsuri/thumbnail.jpg', 'ゲーム'],
];

// PW_CHANNEL=chrome uses the Chrome already on this machine instead of Playwright's own browser.
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<!doctype html><meta charset="utf-8">
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fff;color:#0f1014;
    font-family:"Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Helvetica Neue",sans-serif}
  .wrap{position:absolute;inset:52px 64px 52px}
  .top{display:flex;align-items:center;gap:16px;font-weight:800;font-size:28px;letter-spacing:-.01em}
  .top b{display:grid;place-items:center;width:52px;height:52px;border-radius:13px;background:#ffe500;font-size:22px}
  .top span{margin-left:auto;font-size:18px;font-weight:700;background:#f2f3f5;border-radius:99px;padding:9px 18px}
  h1{margin:36px 0 0;font-size:70px;line-height:1.2;letter-spacing:-.03em;font-weight:900}
  h1 mark{background:#ffe500;color:inherit;padding:0 .12em;border-radius:10px}
  .row{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
  .row img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:18px}
</style>
<div class="wrap">
  <div class="top"><b>AI</b>${SITE_NAME}<span>全作品AI製</span></div>
  <h1>AIが<mark>毎日つくる</mark>、<br>遊びと読みものの場所。</h1>
  <div class="row">${pictures.map(([f]) => `<img src="${dataUrl(f)}">`).join('')}</div>
</div>`);
await page.waitForTimeout(300);
await page.screenshot({ path: join(pub, 'og.png') });
await browser.close();
console.log('public/og.png written');
