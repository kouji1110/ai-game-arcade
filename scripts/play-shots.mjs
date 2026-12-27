#!/usr/bin/env node
// Usage: node scripts/play-shots.mjs [--out <dir>] [slug ...]
// The picture of a game being played, on its page under the poster: public/play/<slug>/play.jpg.
// Plays the moves of scripts/lib/play-moments.mjs on a phone (390×720) with empty storage and photographs where they end.
// Without moves of its own a game is only started. With --out the pictures go there instead (to try moves out).
// Needs nothing running. All games: about a minute, eight at a time (they mostly wait). Afterwards: node scripts/pics.mjs
// A game that is told a day (`day`) must not show the puzzle of a day to come; no picture may give an ending or an answer away.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOMENTS } from './lib/play-moments.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const at = args.indexOf('--out');
const out = at < 0 ? null : args.splice(at, 2)[1];
if (out) mkdirSync(out, { recursive: true });
const play = join(root, 'public/play');
const isOut = (s) => existsSync(join(play, s, 'game.json')) && !JSON.parse(readFileSync(join(play, s, 'game.json'), 'utf8')).draft;
const slugs = (args.length ? args : readdirSync(play).filter((s) => MOMENTS[s] !== null)).filter(isOut);

const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(req.url.split('?')[0]));
  const file = join(root, 'public', path.endsWith('/') ? `${path}index.html` : path);
  if (!file.startsWith(join(root, 'public')) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}`;

/** The first big button that can be pressed. */
const door = () => {
  const seen = (b) => b.getClientRects().length && !b.disabled && getComputedStyle(b).visibility !== 'hidden' && b.getBoundingClientRect().width > 100;
  const all = [...document.querySelectorAll('button')].filter(seen);
  const it = all.find((b) => b.matches('.poster-btn, .big')) ?? all.find((b) => b.matches('.main, .primary')) ?? all[0];
  return it ? [...document.querySelectorAll('button')].indexOf(it) : -1;
};

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});

const shoot = async (slug) => {
  const { day, hash = '', store = {}, moves = [['start'], ['wait', 3500]] } = MOMENTS[slug] ?? {};
  const context = await browser.newContext({ viewport: { width: 390, height: 720 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  if (day) await page.clock.install({ time: new Date(`${day}+09:00`) });
  await page.addInitScript((s) => {
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, store);
  await page.goto(`${site}/play/${slug}/index.html${hash}`);
  await page.waitForTimeout(800);
  let last = [195, 360];
  const DO = {
    start: async () => page.locator('button').nth(await page.evaluate(door)).tap({ force: true, timeout: 3000 }),
    /** A button by (a part of) its words; the n-th one of them. */
    press: async (words, n = 0) => page.locator('button, a, [role="button"], label, summary').filter({ hasText: words, visible: true }).nth(n).tap({ force: true, timeout: 3000 }),
    css: async (selector, n = 0) => page.locator(selector).nth(n).tap({ force: true, timeout: 3000 }),
    tap: async (x, y) => page.touchscreen.tap(x, y),
    /** One finger through many points, `ms` from each to the next. `keep` leaves it on the glass. */
    drag: async (points, ms = 200, keep = false) => {
      await touch('touchStart', ...points[0]);
      for (let i = 1; i < points.length; i++) {
        const steps = Math.max(2, Math.round(ms / 20));
        for (let k = 1; k <= steps; k++) {
          await touch('touchMove', points[i - 1][0] + ((points[i][0] - points[i - 1][0]) * k) / steps, points[i - 1][1] + ((points[i][1] - points[i - 1][1]) * k) / steps);
          await page.waitForTimeout(ms / steps);
        }
      }
      last = points.at(-1);
      if (!keep) await touch('touchEnd', ...last);
    },
    /** A finger that stays; with `keep` it is still there when the picture is taken. */
    hold: async (x, y, ms = 500, keep = false) => {
      await touch('touchStart', x, y);
      await page.waitForTimeout(ms);
      if (!keep) await touch('touchEnd', x, y);
    },
    key: async (name, ms = 60) => page.keyboard.press(name, { delay: ms }),
    type: async (text) => page.keyboard.type(text),
    wait: async (ms) => page.waitForTimeout(ms),
    /** Wait until these words can be seen. */
    until: async (words) => page.getByText(words).first().waitFor({ state: 'visible', timeout: 20000 }),
  };
  try {
    for (const [what, ...rest] of moves) {
      await DO[what](...rest);
      if (what !== 'wait' && what !== 'until') await page.waitForTimeout(250);
    }
    await page.screenshot({ path: out ? join(out, `${slug}.jpg`) : join(play, slug, 'play.jpg'), type: 'jpeg', quality: 78 });
    console.log(`${slug}`);
  } catch (e) {
    process.exitCode = 1;
    console.log(`${slug}: ${String(e.message).split('\n')[0]}`);
    if (out) await page.screenshot({ path: join(out, `${slug}.jpg`), type: 'jpeg', quality: 78 }).catch(() => undefined);
  }
  await context.close();
};
const queue = [...slugs];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) await shoot(queue.shift());
}));
await browser.close();
server.close();
