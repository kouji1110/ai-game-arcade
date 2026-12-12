#!/usr/bin/env node
// Usage: node scripts/site-og.mjs
// Renders the site's shared link-preview card, public/og.png (1200x630), in the site's look.
// Needs Playwright with Chromium.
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
  ['play/takoage/thumbnail.svg', 'ゲーム'],
  ['play/gesokuban/thumbnail.svg', 'ゲーム'],
  ['art/mumeito-sokuryozu/thumbnail.jpg', 'ギャラリー'],
  ['play/mannaka-no-ji/thumbnail.svg', 'ゲーム'],
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<!doctype html><meta charset="utf-8">
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#f3f1ec;color:#141311;
    font-family:"Helvetica Neue","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP",sans-serif}
  .wrap{position:absolute;inset:56px 64px 48px}
  .top{display:flex;align-items:center;gap:14px;font-weight:700;font-size:26px;letter-spacing:-.01em;
    padding-bottom:20px;border-bottom:2px solid #141311}
  .top b{width:20px;height:20px;background:#d13a12;display:block}
  .top span{margin-left:auto;font:400 18px/1 ui-monospace,Menlo,monospace;border:1px solid #aaa59b;padding:6px 10px;color:#6b675f}
  h1{margin:34px 0 0;font-size:64px;line-height:1.18;letter-spacing:-.02em;font-weight:800}
  .row{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
  .row figure{margin:0}
  .row img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover}
  .row figcaption{margin-top:8px;font-size:15px;color:#6b675f}
</style>
<div class="wrap">
  <div class="top"><b></b>AI Game Arcade<span>全作品AI製</span></div>
  <h1>ゲームも小説も、<br>ぜんぶAIが作っています。</h1>
  <div class="row">${pictures.map(([f, k]) => `<figure><img src="${dataUrl(f)}"><figcaption>${k}</figcaption></figure>`).join('')}</div>
</div>`);
await page.waitForTimeout(300);
await page.screenshot({ path: join(pub, 'og.png') });
await browser.close();
console.log('public/og.png written');
