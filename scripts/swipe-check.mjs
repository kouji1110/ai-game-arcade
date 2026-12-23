#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/swipe-check.mjs [all | /games/ ...]
// Draws a finger upwards over every part of the pages, as on a phone, and lists the places where the page does not
// follow: whatever lies there has taken the swipe for itself. The owner has asked for this twice (2026-12-16 and
// 2026-12-24): on a phone the page moves wherever a finger starts.
// Also lists boxes that could keep a swipe on an iPhone although this browser lets it through: anything that scrolls
// sideways and is even one pixel too tall for itself, and frames that answer to a finger.
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const site = process.env.OG_SITE ?? 'http://localhost:3000';
const args = process.argv.slice(2);
const every = () => readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('index.html') && !/^(play|art)\//.test(f)).map((f) => `/${f.slice(0, -'index.html'.length)}`);
/** Pages made from one template: two of each. */
const some = () => [...Map.groupBy(every(), (p) => (p.split('/').length > 3 ? p.split('/').slice(1, -2).join('/') : p)).entries()].flatMap(([of, list]) => (/^(tools|lab|zukan|damashie|gallery|radio|machi)$/.test(of) ? list : [list[0], list[Math.floor(list.length / 2)]]));
const pages = [...new Set(args[0] === 'all' ? every() : args.length ? args : some())];

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const [W, H] = [390, 664];
const stuck = new Map();
const note = (kind, name, path, text) => {
  const key = `${kind} ${name}`;
  const one = stuck.get(key) ?? stuck.set(key, { pages: new Set(), n: 0, text }).get(key);
  one.pages.add(path);
  one.n++;
};
const queue = [...pages];
let done = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  const context = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true });
  while (queue.length) {
    const path = queue.shift();
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    try {
      await page.goto(site + path, { waitUntil: 'load', timeout: 20000 });
      await page.waitForTimeout(700);
      // Let everything that comes with scrolling arrive.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 60));
        }
      });
      const boxes = await page.evaluate(() => {
        const say = (e) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : '') + [...e.classList].slice(0, 2).map((c) => `.${c}`).join('');
        const out = [];
        for (const e of document.querySelectorAll('body *')) {
          const s = getComputedStyle(e);
          const r = e.getBoundingClientRect();
          if (!r.width || !r.height || s.visibility === 'hidden') continue;
          if (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight) out.push([say(e), `${e.scrollHeight - e.clientHeight}px taller than itself, overflow ${s.overflowX}/${s.overflowY}`]);
          else if (/auto|scroll/.test(s.overflowX) && s.overflowY === 'auto') out.push([say(e), `scrolls sideways, overflow-y is auto`]);
          if (e.tagName === 'IFRAME' && s.pointerEvents !== 'none') out.push([say(e), 'a frame that answers to a finger']);
          if (s.touchAction !== 'auto' && s.touchAction !== 'manipulation') out.push([say(e), `touch-action: ${s.touchAction}`]);
        }
        return out;
      });
      for (const [name, text] of boxes) note('box', name, path, text);
      const tall = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let top = 0, row = 0; top + H + 150 < tall; top += 330, row++) {
        for (const x of row % 2 ? [30, W - 30] : [W / 3, (W * 2) / 3]) {
          for (const y of [240, 460]) {
            await page.evaluate((t) => scrollTo({ top: t, behavior: 'instant' }), top);
            const [before, left] = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight - scrollY]);
            // At its end the page has nowhere to go.
            if (left < 130) continue;
            const at = (type, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] });
            const name = await page.evaluate(([px, py]) => {
              const e = document.elementFromPoint(px, py);
              if (!e) return '?';
              const say = (n) => n.tagName.toLowerCase() + (n.id ? `#${n.id}` : '') + [...n.classList].slice(0, 2).map((c) => `.${c}`).join('');
              return `${e.parentElement ? `${say(e.parentElement)} > ` : ''}${say(e)}`;
            }, [x, y]);
            await at('touchStart', y);
            for (let k = 1; k <= 6; k++) await at('touchMove', y - k * 20);
            await at('touchMove', y - 120);
            const moved = (await page.evaluate(() => scrollY)) - before;
            await at('touchEnd');
            if (moved < 40) note('stuck', name, path, `moved ${Math.round(moved)}px of 120`);
          }
        }
      }
    } catch (e) {
      note('error', e.message.split('\n')[0].slice(0, 90), path, '');
    }
    await page.close();
    if (++done % 20 === 0) console.error(`${done} / ${pages.length}`);
  }
  await context.close();
}));
await browser.close();
for (const [key, { pages: on, n, text }] of [...stuck].sort((a, b) => b[1].n - a[1].n)) console.log(`${key}  ×${n}  ${[...on].slice(0, 4).join(' ')}${on.size > 4 ? ` … ${on.size} pages` : ''}\n    ${text}`);
console.log(`${pages.length} pages`);
