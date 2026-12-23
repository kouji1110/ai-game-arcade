#!/usr/bin/env node
// Usage: node scripts/ts.mjs scripts/machi-kage.mts --fine /tmp/kage-fine.json && node scripts/site-og.mjs [file]
// Renders the site's shared link-preview card, public/og.png (1200x630): the town of the end of every page
// traced with rounder curves), in the evening, with its lights on.
// Needs Playwright with Chromium, and the fonts of scripts/lib/sheets.mjs.
import { SITE_NAME } from '../src/lib/site.ts';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOWN = new Map(JSON.parse(readFileSync('/tmp/kage-fine.json', 'utf8')).map((s) => [s.id.split(' ')[0], s]));

/** From left to right; the unlit one is waiting for the reader. */
const NEAR = ['p-page-mysteries', 'p-art-ekimae-machiawase', 'p-game-yofuke-oden', 'p-game-oyasumi-danchi', 'p-game-kitta-hito', 'p-art-oki-no-asa', 'p-story-juunikai-kara', 'p-page-zukan', 'p-story-mikan-ga-hitotsu'];
const DARK = new Set(['p-game-kitta-hito']);
const FAR = ['p-art-kirikabu', 'p-game-ichijiya', 'p-page-shinbun', 'p-story-teiin-9mei', 'p-art-asa-no-mizu', 'p-page-lab', 'p-game-sekigae', 'p-page-lives', 'p-story-tonari-no-wifi', 'p-game-kousui-kakuritsu', 'p-page-kane', 'p-game-hitori-osouji'];
const FOOT = 540;

function row(ids, k, gap, from, light) {
  let x = from;
  return ids.map((id) => {
    const s = TOWN.get(id);
    if (!s) throw new Error(`no shadow of ${id}: node scripts/ts.mjs scripts/machi-kage.mts`);
    const at = x - s.l * k;
    x += (s.r - s.l) * k + gap;
    return `<g transform="translate(${at.toFixed(1)} ${FOOT + 1}) scale(${k})"><path d="${s.d}" fill-rule="evenodd"/>${light && !DARK.has(id) ? `<path d="${s.w}" fill="#ffe500"/>` : ''}</g>`;
  }).join('');
}

const font = pathToFileURL(join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules/@fontsource/m-plus-1/800.css')).href;
// PW_CHANNEL=chrome uses the Chrome already on this machine instead of Playwright's own browser.
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(join(root, 'templates/title.css')).href);
await page.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8"><link rel="stylesheet" href="${font}">
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fff;color:#0f1014;font-family:"M PLUS 1",sans-serif;font-weight:800;font-feature-settings:"palt"}
  .head{position:absolute;left:60px;top:44px;display:flex;align-items:center;gap:30px}
  .head b{display:grid;place-items:center;width:118px;height:118px;border-radius:30px;background:#ffe500;font-size:52px;letter-spacing:-.02em}
  h1{margin:0;font-size:150px;line-height:1.1;letter-spacing:-.035em}
  p{position:absolute;margin:0;font-size:33px;letter-spacing:-.01em}
  svg{position:absolute;inset:0}
</style>
<div class="head"><b>AI</b><h1>${SITE_NAME}</h1></div>
<p style="left:66px;top:226px">ゲームも、小説も、絵も、町ぜんぶAIが作っています。</p>
<svg width="1200" height="630"><g fill="#d3d5dc">${row(FAR, 0.72, 4, -70, false)}</g><g fill="#0f1014">${row(NEAR, 1.02, 12, -46, true)}<rect y="${FOOT}" width="1200" height="90"/></g></svg>
<p style="left:66px;top:562px;color:#fff;font-size:28px">開いた作品の家に、明かりがつきます</p><p style="right:60px;top:564px;color:#a2a5b1;font-size:25px">ai.degucha.com</p>`);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
await page.screenshot({ path: process.argv[2] ?? join(root, 'public/og.png') });
await browser.close();
