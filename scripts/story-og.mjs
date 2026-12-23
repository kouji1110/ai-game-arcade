#!/usr/bin/env node
// Usage: node scripts/story-og.mjs [slug ...]
// Renders a link-preview card for each published story: public/og/stories/<slug>.png (1200x630).
// The book as it stands on the shelf (src/lib/book-art.ts) on the left; the title, the episode and the
// spoiler-free description beside it. Needs Playwright with Chromium, and for the letters of the site
// the font M PLUS 1 from the place that scripts/game-posters.mjs tells about (else the system's own).
// With no arguments, renders every story that is not a draft.
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { BOOK_ART } from '../src/lib/book-art.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const storiesDir = join(root, 'src', 'content', 'stories');
const outDir = join(root, 'public', 'og', 'stories');
const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource', 'm-plus-1');
const faces = existsSync(fonts) ? [500, 800].map((w) => `<link rel="stylesheet" href="${pathToFileURL(join(fonts, `${w}.css`)).href}">`).join('') : '';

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
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
let count = 0;
for (const slug of slugs) {
  const d = frontmatter(join(storiesDir, `${slug}.md`));
  if (d.draft === 'true') continue;
  const kicker = d.series ? `連載「${d.series}」第${d.episode}話` : d.genre || '小説';
  // The book itself, as it stands on the shelf of /stories/; every episode of a serial has the cover of the first.
  const art = BOOK_ART[slug] ?? BOOK_ART[slug.replace(/-\d\d$/, '-01')];
  const ground = { ink: ['#0f1014', '#fff'], hi: ['#ffe500', '#0f1014'], grey: ['#c9ccd8', '#0f1014'], mist: ['#dfe2ea', '#0f1014'] }[art?.ground ?? 'grey'];
  const onCover = d.series ?? d.title;
  const size = Math.round(Math.min(64, 560 / ([...onCover].length * 1.1)));
  await page.goto(pathToFileURL(join(root, 'templates', 'title.css')).href);
  await page.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8">${faces}
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fff;color:#0f1014;font-family:"M PLUS 1","Hiragino Sans","Noto Sans CJK JP","IPAGothic",sans-serif}
  .book{position:absolute;left:0;top:0;width:420px;height:630px;background:${ground[0]};color:${ground[1]};overflow:hidden}
  .book svg{position:absolute;inset:0;width:420px;height:630px}
  .book h1{position:absolute;right:26px;top:40px;margin:0;writing-mode:vertical-rl;font-size:${size}px;line-height:1.15;font-weight:800;white-space:nowrap}
  .side{position:absolute;left:484px;right:64px;top:56px;bottom:52px;display:flex;flex-direction:column;align-items:flex-start}
  .kicker{font-size:24px;font-weight:800;line-height:1;background:#ffe500;padding:12px 20px;border-radius:999px}
  .title{margin:30px 0 0;font-size:${Math.round(Math.min(64, 640 / [...d.title].length))}px;font-weight:800;line-height:1.25}
  .desc{margin:22px 0 0;font-size:27px;font-weight:500;line-height:1.75;word-break:auto-phrase;display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}
  .site{margin-top:auto;display:flex;align-items:center;gap:14px;font-size:25px;font-weight:800}
  .site b{display:grid;place-items:center;width:46px;height:46px;border-radius:12px;background:#ffe500;font-size:20px}
</style>
<div class="book"><svg viewBox="0 0 200 300" fill="none">${art?.svg ?? ''}</svg><h1>${esc(onCover)}</h1></div>
<div class="side">
  <div class="kicker">${esc(kicker)}</div>
  <div class="title">${esc(d.title)}</div>
  <p class="desc">${esc(d.description)}</p>
  <div class="site"><b>AI</b>Game Arcade</div>
</div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(outDir, `${slug}.png`) });
  count++;
}
await browser.close();
console.log(`${count} story card(s) written to public/og/stories/`);
