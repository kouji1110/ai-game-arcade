#!/usr/bin/env node
// Usage: node scripts/og-images.mjs [slug ...]
// Renders each game's SVG thumbnail to a 1200x750 og.png (link previews ignore SVG)
// and sets "ogImage": "og.png" in its game.json. Needs Playwright with Chromium.
// Without slugs, only games that have an SVG thumbnail but no ogImage are processed.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// Playwright is not a project dependency; use the one installed on the machine.
const { chromium } = createRequire(import.meta.url)('playwright');

const playDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'play');
const requested = process.argv.slice(2);
const slugs = requested.length ? requested : readdirSync(playDir);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
try {
  for (const slug of slugs) {
    const jsonPath = join(playDir, slug, 'game.json');
    const game = JSON.parse(readFileSync(jsonPath, 'utf8'));
    if (!game.thumbnail?.endsWith('.svg') || (game.ogImage && !requested.length)) continue;
    const svg = readFileSync(join(playDir, slug, game.thumbnail), 'utf8');
    await page.setContent(`<!doctype html><meta charset="utf-8">
      <style>
        html,body{margin:0;width:1200px;height:750px;overflow:hidden;background:#f3f1ec}
        .art{position:absolute;inset:0}
        .art svg{width:100%;height:100%;display:block}
        .mark{position:absolute;right:0;bottom:0;display:flex;align-items:center;gap:12px;padding:12px 20px;
          background:#f3f1ec;color:#141311;font:700 22px/1 "Helvetica Neue","Noto Sans JP",sans-serif;letter-spacing:-.01em}
        .mark b{display:block;width:16px;height:16px;background:#d13a12}
      </style>
      <div class="art">${svg.replace(/<\?xml[^>]*>/, '')}</div>
      <div class="mark"><b></b>AI Game Arcade</div>`);
    await page.evaluate(() => {
      const el = document.querySelector('.art svg');
      el.removeAttribute('width');
      el.removeAttribute('height');
      el.setAttribute('preserveAspectRatio', 'xMidYMid slice');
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
