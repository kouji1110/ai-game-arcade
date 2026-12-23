#!/usr/bin/env node
// Usage: node scripts/og-images.mjs [slug ...]
// Renders each game's thumbnail to a 1200x630 og.png (1.91:1, the large link-card size; link previews ignore SVG)
// and sets "ogImage": "og.png" in its game.json. Needs Playwright with Chromium.
// The picture sits on top; a band below carries the game's title and its first sentence, so a card pasted into
// a chat says what it is even when the preview shows no text.
// Without slugs, only games that have a thumbnail but no ogImage are processed.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { posterShot } from './lib/poster-shot.mjs';

// Playwright is not a project dependency; use the one installed on the machine.
const { chromium } = createRequire(import.meta.url)('playwright');

const playDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'play');
const requested = process.argv.slice(2);
const slugs = requested.length ? requested : readdirSync(playDir);

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** The description's first sentence (up to 。！？), like the site's firstSentence. */
const teaser = (t) => (/^.*?[。！？]/.exec(t)?.[0] ?? t).trim();

// PW_CHANNEL=chrome uses the Chrome already on this machine instead of Playwright's own browser.
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
try {
  for (const slug of slugs) {
    const jsonPath = join(playDir, slug, 'game.json');
    const game = JSON.parse(readFileSync(jsonPath, 'utf8'));
    if (!game.thumbnail || (game.ogImage && !requested.length)) continue;
    const file = join(playDir, slug, game.thumbnail);
    // A raster picture is wrapped in an SVG so that both kinds go through the same page.
    const wrap = (w, h, type, bytes) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" href="data:image/${type};base64,${bytes.toString('base64')}"/></svg>`;
    // A game that opens on a poster is photographed again in the band's own shape, so its colour fills the whole width.
    const svg = game.thumbnail.endsWith('.svg')
      ? readFileSync(file, 'utf8')
      // band.jpg (1200x482): a game whose first screen alone does not tell what happens in it.
      : existsSync(join(playDir, slug, 'band.jpg'))
        ? wrap(1200, 482, 'jpeg', readFileSync(join(playDir, slug, 'band.jpg')))
      : existsSync(join(playDir, slug, 'title.css'))
        ? wrap(1200, 482, 'jpeg', await posterShot(browser, join(playDir, slug), 1200, 482))
        : wrap(1280, 800, game.thumbnail.endsWith('.png') ? 'png' : 'jpeg', readFileSync(file));
    await page.setContent(`<!doctype html><meta charset="utf-8">
      <style>
        html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#ffffff;
          font-family:"Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",sans-serif;color:#0f1014}
        .pic{position:absolute;left:0;top:0;width:1200px;height:482px;overflow:hidden;background:#e8e9ee}
        .art,.back{position:absolute;inset:0}
        .art svg,.back svg{width:100%;height:100%;display:block}
        .back{filter:blur(28px) brightness(.92);transform:scale(1.15)}
        .band{position:absolute;left:0;right:0;bottom:0;height:148px;box-sizing:border-box;padding:22px 48px 0}
        h1{margin:0;font-size:60px;line-height:1.1;font-weight:800;letter-spacing:-.01em;white-space:nowrap}
        p{margin:14px 0 0;font-size:27px;line-height:1.3;color:#5b5e6a;white-space:nowrap;overflow:hidden;
          text-overflow:ellipsis;max-width:850px}
        .mark{position:absolute;right:48px;top:30px;padding:12px 20px;border-radius:999px;background:#ffe500;color:#0f1014;
          font:800 22px/1 "Helvetica Neue",sans-serif;letter-spacing:-.01em}
      </style>
      <div class="pic">
        <div class="back">${svg.replace(/<\?xml[^>]*>/, '')}</div>
        <div class="art">${svg.replace(/<\?xml[^>]*>/, '')}</div>
      </div>
      <div class="band">
        <h1>${esc(game.title)}</h1>
        <p>${esc(teaser(game.description ?? ''))}</p>
        <div class="mark">AI Game Arcade</div>
      </div>`);
    // Shrink a long title until it fits beside the site mark.
    await page.evaluate(() => {
      const h = document.querySelector('h1');
      let size = 60;
      while (h.scrollWidth > 820 && size > 36) h.style.fontSize = `${(size -= 2)}px`;
    });
    await page.evaluate(() => {
      // The whole picture fits the height (nothing is cut off); a blurred copy fills the sides.
      for (const [sel, fit] of [['.back svg', 'slice'], ['.art svg', 'meet']]) {
        const el = document.querySelector(sel);
        el.removeAttribute('width');
        el.removeAttribute('height');
        el.setAttribute('preserveAspectRatio', 'xMidYMid ' + fit);
      }
    });
    await page.screenshot({ path: join(playDir, slug, 'og.png') });
    if (!game.ogImage) {
      // Insert after "thumbnail" so the rest of the hand-formatted file stays as it is.
      const text = readFileSync(jsonPath, 'utf8').replace(/("thumbnail":\s*"[^"]*",)(\n\s*)/, '$1$2"ogImage": "og.png",$2');
      writeFileSync(jsonPath, text);
    }
    console.log(`og.png written for ${slug}`);
  }
} finally {
  await browser.close();
}
