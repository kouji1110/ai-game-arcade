#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/gl-quiet.mjs [/zukan/mikuro/phage/ ...]     (about a minute and a half)
// Proves that no page works a picture out in the visitor's browser before it is asked to. (On 2026-12-23 one that did froze the
// owner's iPhone.) Opens every page with a specimen as a phone, counts WebGL contexts and calls of requestAnimationFrame, and checks:
//   open     opened, scrolled to the end and back: no context, and no frame loop left running
//   press    one press makes exactly one context
//   leave    scrolled away, tab hidden or page changed: the context is lost, the canvas gone, the frames have stopped
//   mouse    with a mouse at most one begins by itself
// The draws themselves are left out here (a computer without a GPU would take minutes); what a slow frame does is in tests/gl-guard.test.ts.
import { createRequire } from 'node:module';
import { TRICKS } from '../src/lib/damashie/list.ts';
import { ITEMS } from '../src/lib/zukan/items.ts';
import { SEA } from '../src/lib/zukan/umi.ts';
import { MICRO } from '../src/lib/zukan/mikuro.ts';

const site = process.env.OG_SITE ?? 'http://localhost:3000';
const { chromium } = createRequire(import.meta.url)('playwright');
const LISTS = ['/zukan/', '/zukan/uchuu/', '/zukan/umi/', '/zukan/mikuro/', '/zukan/musubi/', '/zukan/musubi/chou/', '/damashie/', '/gallery/', '/', '/lives/sevim-arslan/movie/'];
const things = [...ITEMS.map((i) => `/zukan/${i.slug}/`), ...SEA.map((i) => `/zukan/umi/${i.slug}/`), ...MICRO.map((i) => `/zukan/mikuro/${i.slug}/`), ...TRICKS.filter((t) => t.solid).map((t) => `/damashie/${t.slug}/`)];
const args = process.argv.slice(2);
const pages = args.length ? args : [...LISTS, ...things];

const count = () => {
  const made = [];
  window.__gl = { made, frames: 0, live: () => made.filter((g) => !g.isContextLost()).length };
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const c = get.call(this, kind, ...rest);
    if (/webgl|webgpu/.test(kind) && c && !made.includes(c)) made.push(c);
    return c;
  };
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = (f) => (window.__gl.frames++, raf.call(window, f));
  WebGL2RenderingContext.prototype.drawArrays = () => {};
};
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const bad = [];
const tally = { open: 0, press: 0, leave: 0, mouse: 0 };
const now = (p) => p.evaluate(() => ({ made: __gl.made.length, live: __gl.live(), canvases: document.querySelectorAll('.zk-case canvas, .dm-pic.is-live canvas').length, frames: __gl.frames }));
/** Frames asked for in one second of doing nothing. */
const idle = async (p) => {
  const a = await now(p);
  await p.waitForTimeout(1000);
  return (await now(p)).frames - a.frames;
};
const until = (p, f) => p.waitForFunction(f, null, { timeout: 8000 }).then(() => true, () => false);
const check = (path, kind, ok, what) => {
  if (ok) tally[kind]++;
  else bad.push(`${path} ${kind}: ${what}`);
};
const open = async (path, mouse) => {
  const context = await browser.newContext(mouse ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await context.addInitScript(count);
  const p = await context.newPage();
  p.on('pageerror', (e) => bad.push(`${path} error: ${e.message}`));
  await p.goto(site + path, { waitUntil: 'load' });
  return p;
};
const scroll = async (p, to) => {
  await p.evaluate((y) => scrollTo({ top: y < 0 ? 1e6 : y, behavior: 'instant' }), to);
  await p.waitForTimeout(250);
};
const PRESS = '[data-go]:not([hidden]), [data-tell]';

async function one(path) {
  const p = await open(path, false);
  await p.waitForTimeout(900);
  // Scrolled through like a finger would, then left alone
  const end = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < end; y += Math.max(700, end / 12)) await scroll(p, y);
  await scroll(p, 0);
  await p.waitForTimeout(1200);
  const quiet = await idle(p);
  const a = await now(p);
  // The home page and the flat tricks move cheap 2D pictures of their own; only the count of contexts is asked of them.
  const free = path === '/' || path === '/damashie/';
  check(path, 'open', a.made === 0 && (free || quiet <= 1), `${a.made} contexts, ${quiet} frames a second at rest`);
  if (things.includes(path)) {
    await p.locator(PRESS).first().click();
    const ran = await until(p, () => __gl.live() === 1 && document.querySelector('.zk-case.is-live, .dm-pic.is-live'));
    const b = await now(p);
    check(path, 'press', ran && b.made === 1, `${b.made} contexts, live: ${b.live}, running: ${ran}`);
    // Three ways out, in turn over the pages
    const way = things.indexOf(path) % 3;
    if (way === 0) await scroll(p, -1);
    else if (way === 1) await p.evaluate(() => (Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }), document.dispatchEvent(new Event('visibilitychange'))));
    else await p.evaluate(() => document.querySelector('.zk-turn a, .dm-next a').click());
    const gone = await until(p, () => __gl.live() === 0 && !document.querySelector('.zk-case canvas, .dm-pic.is-live canvas'));
    await p.waitForTimeout(500);
    const rest = await idle(p);
    const c = await now(p);
    check(path, 'leave', gone && c.made === 1 && rest <= 1, `${['scrolled away', 'tab hidden', 'page changed'][way]}: live ${c.live}, canvases ${c.canvases}, ${rest} frames a second, ${c.made} contexts in all`);
  }
  await p.context().close();
  if (things.includes(path)) {
    const m = await open(path, true);
    await m.waitForTimeout(2600);
    const d = await now(m);
    check(path, 'mouse', d.made <= 1 && d.live <= 1, `${d.made} contexts began by themselves`);
    await m.context().close();
  }
}
const left = [...pages];
await Promise.all([0, 1, 2].map(async () => {
  while (left.length) {
    const path = left.shift();
    await one(path).catch((e) => bad.push(`${path} ${e.message.split('\n')[0]}`));
  }
}));
await browser.close();
console.log(`${pages.length} pages: opened quietly ${tally.open}, one press one context ${tally.press}, let go ${tally.leave}, with a mouse at most one ${tally.mouse}`);
for (const b of bad) console.log(`  ${b}`);
process.exit(bad.length ? 1 : 0);
