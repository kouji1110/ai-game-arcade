#!/usr/bin/env node
// Usage: node scripts/story-og.mjs [slug ...]
// Renders a link-preview card for each published story: public/og/stories/<slug>.png (1200x630).
// The title is set vertically on the right like a book spine; the series, episode and the
// spoiler-free description sit on the left. Needs Playwright with Chromium.
// With no arguments, renders every story that is not a draft.
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const storiesDir = join(root, 'src', 'content', 'stories');
const outDir = join(root, 'public', 'og', 'stories');

/** Reads the few frontmatter fields the card needs (single-line `key: value` only). */
function frontmatter(file) {
  const text = readFileSync(file, 'utf8');
  const head = text.split(/^---$/m)[1] ?? '';
  const data = {};
  for (const line of head.split('\n')) {
    const m = line.match(/^(title|description|genre|series|episode|draft|hourly):\s*(.*)$/);
    if (m) data[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return data;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const wanted = process.argv.slice(2);
const slugs = readdirSync(storiesDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.replace(/\.md$/, ''))
  .filter((s) => wanted.length === 0 || wanted.includes(s));

mkdirSync(outDir, { recursive: true });
// PW_CHANNEL=chrome uses the Chrome already on this machine instead of Playwright's own browser.
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
let count = 0;
for (const slug of slugs) {
  const d = frontmatter(join(storiesDir, `${slug}.md`));
  if (d.draft === 'true') continue;
  const kicker = d.series ? `連載「${d.series}」第${d.episode}話` : d.genre || '小説';
  // One column when it fits; very long titles wrap into a second column.
  const size = Math.round(Math.min(78, Math.max(52, 500 / ([...d.title].length * 1.14))));
  await page.setContent(`<!doctype html><meta charset="utf-8">
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#ffffff;color:#0f1014;
    font-family:"Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP","IPAGothic","Noto Sans CJK JP",serif}
  .wrap{position:absolute;inset:48px 56px 48px 64px;display:grid;grid-template-columns:1fr auto;gap:48px}
  .left{display:flex;flex-direction:column;align-items:flex-start;min-width:0;padding-top:8px}
  .kicker{font:800 24px/1 "Hiragino Sans","Noto Sans CJK JP","IPAGothic",sans-serif;background:#ffe500;color:#0f1014;
    padding:12px 20px;border-radius:999px}
  .desc{margin:34px 0 0;font-size:31px;line-height:1.75;letter-spacing:.02em;
    display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
  .foot{margin-top:auto;display:flex;align-items:center;gap:14px;font:800 22px/1 "Helvetica Neue","IPAGothic",sans-serif}
  .foot span{font:700 17px/1 "Hiragino Sans","Noto Sans CJK JP","IPAGothic",sans-serif;background:#f3f4f6;color:#5b5e6a;
    padding:9px 14px;border-radius:999px}
  .spine{background:#f3f4f6;border-radius:28px;padding:28px 34px;display:flex;justify-content:center}
  .spine h1{margin:0;writing-mode:vertical-rl;font-size:${size}px;line-height:1.25;letter-spacing:.14em;font-weight:800;
    font-family:"Hiragino Sans","Noto Sans CJK JP","IPAGothic",sans-serif;
    max-height:478px}
</style>
<div class="wrap">
  <div class="left">
    <div class="kicker">${esc(kicker)}</div>
    <p class="desc">${esc(d.description)}</p>
    <div class="foot">AI Game Arcade<span>小説・全作品AI製</span></div>
  </div>
  <div class="spine"><h1>${esc(d.title)}</h1></div>
</div>`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(outDir, `${slug}.png`) });
  count++;
}
await browser.close();
console.log(`${count} story card(s) written to public/og/stories/`);
