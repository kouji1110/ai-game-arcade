#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/look-games.mjs [--size 390x664] [--large] [--shots dir] [slug ...]
//   --size   what a phone really leaves: 390x664 (iPhone with Safari's bars, the default), 375x553 (iPhone SE), 360x640
//   --large  with 「文字を大きく」
// Every game as a finger opens it on the site: its page, 「遊ぶ」, three seconds. Lists what looks broken inside the game (scripts/lib/look-page.mjs)
// and what cannot be reached:
//   out      a button beyond the edge of a screen that does not scroll
//   under    a button that lies under something else
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { look } from './lib/look-page.mjs';

const args = process.argv.slice(2);
const take = (name) => { const at = args.indexOf(name); return at < 0 ? undefined : args.splice(at, 2)[1]; };
const [width, height] = (take('--size') ?? '390x664').split('x').map(Number);
const shots = take('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const large = args.includes('--large') && args.splice(args.indexOf('--large'), 1).length > 0;
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const out = (slug) => !JSON.parse(readFileSync(join('public/play', slug, 'game.json'), 'utf8')).draft;
const queue = args.length ? [...args] : readdirSync('public/play').filter(out);
const count = queue.length;

/** Runs in the game: buttons nobody can press. */
const reach = () => {
  const list = [];
  const words = (el) => (el.textContent.trim().replace(/\s+/g, ' ') || el.getAttribute('aria-label') || el.id).slice(0, 24);
  const scrolls = (el) => { for (let e = el.parentElement; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY + getComputedStyle(e).overflowX)) return true; return document.documentElement.scrollHeight > innerHeight + 2 && getComputedStyle(document.body).overflowY !== 'hidden'; };
  for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.disabled || el.closest('[inert]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || scrolls(el)) continue;
    if (r.left < -3 || r.top < -3 || r.right > innerWidth + 3 || r.bottom > innerHeight + 3) { list.push({ kind: 'out', text: `「${words(el)}」 ${Math.round(r.left)},${Math.round(r.top)}–${Math.round(r.right)},${Math.round(r.bottom)} / ${innerWidth}×${innerHeight}` }); continue; }
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (top && !el.contains(top) && !top.contains(el) && getComputedStyle(el).pointerEvents !== 'none' && !el.closest('label')?.contains(top)) list.push({ kind: 'under', text: `「${words(el)}」の上に ${top.id || top.className?.baseVal || top.className || top.tagName}` });
  }
  return list;
};

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const found = [];
const started = Date.now();
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const slug = queue.shift();
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
    if (large) await context.addInitScript(() => localStorage.setItem('aga-textsize', 'large'));
    const page = await context.newPage();
    page.on('pageerror', (e) => found.push({ slug, kind: 'error', text: e.message.slice(0, 120) }));
    try {
      await page.goto(`${site}/games/${slug}/`, { waitUntil: 'load', timeout: 20000 });
      await page.locator('.play-cover').first().tap({ timeout: 5000 });
      await page.waitForTimeout(3200);
      const frame = page.frames().find((f) => f.url().includes(`/play/${slug}/`));
      if (!frame) throw new Error('did not open');
      for (const x of [...(await frame.evaluate(reach)), ...(await frame.evaluate(look))]) if (!/faint|small|empty|gap/.test(x.kind)) found.push({ slug, ...x });
      if (shots) await page.screenshot({ path: join(shots, `${slug}.png`) });
    } catch (e) {
      found.push({ slug, kind: 'error', text: String(e.message).split('\n')[0] });
    }
    await context.close();
  }
}));
await browser.close();
for (const f of found.toSorted((a, b) => a.slug.localeCompare(b.slug))) console.log(`${f.slug}  ${f.kind} ${f.name ?? ''}  ${f.text}`);
console.log(`${count} games at ${width}×${height}, ${found.length} things, ${Math.round((Date.now() - started) / 1000)}s`);
