#!/usr/bin/env node
// Usage: node scripts/og-images.mjs [slug ...]   a tall artwork: art/<slug> (its thumbnail stands where a game has its poster)
// Renders each game's thumbnail to a 1200x630 og.png (1.91:1, the large link-card size; link previews ignore SVG)
// and sets "ogImage": "og.png" in its game.json. Needs Playwright with Chromium.
// The game's poster stands on the left (scripts/game-posters.mjs), its title and first sentence beside it, the same
// shape as the cards of the stories: a card pasted into a chat says what it is even when the preview shows no text.
// A game with a band.jpg (1200x482), or without a poster, has the picture on top and the words in a band below.
// The letters are M PLUS 1 when the fonts told about in scripts/game-posters.mjs are there.
// Without slugs, only games that have a thumbnail but no ogImage are processed.
import { SITE_NAME } from '../src/lib/site.ts';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { posterShot } from './lib/poster-shot.mjs';

// Playwright is not a project dependency; use the one installed on the machine.
const { chromium } = createRequire(import.meta.url)('playwright');

const playDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'play');
const requested = process.argv.slice(2);
const { arts = [], games: asked = [] } = Object.groupBy(requested, (a) => (a.startsWith('art/') ? 'arts' : 'games'));
const slugs = requested.length ? asked : readdirSync(playDir);

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource', 'm-plus-1');
const faces = existsSync(fonts) ? [500, 800].map((w) => `<link rel="stylesheet" href="${pathToFileURL(join(fonts, `${w}.css`)).href}">`).join('') : '';
/** The first sentences; the page drops the last of them until what is left stands clear of the site's name. */
const sentences = (t) => (t.match(/[^。！？]*[。！？]」?/g) ?? [t]).slice(0, 3).map((x) => `<span>${esc(x)}</span>`).join('');
const withPoster = (game, src) => `<!doctype html><html lang="ja"><meta charset="utf-8">${faces}<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fff;color:#0f1014;font-family:"M PLUS 1","Hiragino Sans","Noto Sans CJK JP","IPAGothic",sans-serif}
  img{position:absolute;left:0;top:0;width:473px;height:630px;object-fit:cover}
  .side{position:absolute;left:530px;right:56px;top:60px;bottom:52px;display:flex;flex-direction:column}
  h1{margin:0;font-size:${Math.round(Math.min(68, Math.max(44, 1120 / [...game.title].length)))}px;font-weight:800;line-height:1.25;word-break:auto-phrase}
  h1 span{display:inline-block}
  p{margin:24px 0 0;font-size:28px;font-weight:500;line-height:1.75;word-break:auto-phrase;}
  .site{margin-top:auto;display:flex;align-items:center;gap:14px;font-size:25px;font-weight:800}
  .site b{display:grid;place-items:center;width:46px;height:46px;border-radius:12px;background:#ffe500;font-size:20px}
</style><img src="${src}"><div class="side"><h1>${game.title.split(/(?<=、)/).map((t) => `<span>${esc(t)}</span>`).join('')}</h1>
<p>${sentences(game.description ?? '')}</p><div class="site"><b>AI</b>${SITE_NAME}</div></div>`;
/** The description's first sentence (up to 。！？), like the site's firstSentence. */
const teaser = (t) => (/^.*?[。！？]/.exec(t)?.[0] ?? t).trim();

function note(slug, jsonPath, game) {
  if (!game.ogImage) {
    // Insert after "thumbnail" so the rest of the hand-formatted file stays as it is.
    const text = readFileSync(jsonPath, 'utf8').replace(/("thumbnail":\s*"[^"]*",)(\n\s*)/, '$1$2"ogImage": "og.png",$2');
    writeFileSync(jsonPath, text);
  }
  console.log(`og.png written for ${slug}`);
}

// PW_CHANNEL=chrome uses the Chrome already on this machine instead of Playwright's own browser.
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
/** The picture on the left, title and first sentences beside it. */
async function tallCard(work, picture, out) {
  await page.goto(pathToFileURL(join(playDir, '..', '..', 'templates', 'title.css')).href);
  await page.setContent(withPoster(work, `data:image/jpeg;base64,${readFileSync(picture).toString('base64')}`));
  await page.evaluate(async () => {
    await Promise.all([document.fonts.ready, document.images[0].decode()]);
    const p = document.querySelector('p');
    while (p.children.length > 1 && p.getBoundingClientRect().bottom > 500) p.lastChild.remove();
  });
  await page.screenshot({ path: out, ...(out.endsWith('.jpg') ? { quality: 86 } : {}) });
}
try {
  for (const slug of arts) {
    const dir = join(playDir, '..', slug);
    const work = JSON.parse(readFileSync(join(dir, 'work.json'), 'utf8'));
    await tallCard(work, join(dir, work.thumbnail), join(dir, 'og.jpg'));
    console.log(`og.png written for ${slug}`);
  }
  for (const slug of slugs) {
    const jsonPath = join(playDir, slug, 'game.json');
    const game = JSON.parse(readFileSync(jsonPath, 'utf8'));
    if (!game.thumbnail || (game.ogImage && !requested.length)) continue;
    const file = join(playDir, slug, game.thumbnail);
    const poster = join(playDir, slug, 'poster.jpg');
    if (existsSync(poster) && !existsSync(join(playDir, slug, 'band.jpg'))) {
      await tallCard(game, poster, join(playDir, slug, 'og.png'));
      note(slug, jsonPath, game);
      continue;
    }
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
        <div class="mark">AI ${SITE_NAME}</div>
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
    note(slug, jsonPath, game);
  }
} finally {
  await browser.close();
}
