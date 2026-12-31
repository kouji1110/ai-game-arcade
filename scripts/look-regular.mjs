#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/look-regular.mjs [--view 390] [--new] [--shots dir] [all | /games/ ...]
//   --view   how it is looked at: a width, then d for dark and l for large letters: 390 (the default), 390d, 390l, 820, 1440d …
//   --new    a first visit: nothing played, nothing kept
//   --at     another moment in Japan: --at 2027-01-08T09:00 (the clock of the browser only; what the build and the server write stays today's)
// The site as somebody sees it who has been here for weeks: every game played, stories half read, favourites, marks.
// (On 2026-12-23 a record of four lines pushed the posters of /games/ apart, and only people who had played saw it.)
// Opens a page of every kind (all: every page), as a browser that knows no auto-phrase (Safari), and lists what looks broken (scripts/lib/look-page.mjs):
//   wide     the page can be pushed sideways
//   sliver   words squeezed into a column of a few letters
//   gap      one card far taller than its neighbours, so that the row under it is pushed away
//   cut      words cut off without 「…」, at the edge of a box or of the screen
//   alone    a last line of one letter
//   faint    letters too close in colour to their ground (4.5:1, large ones 3:1; letters on pictures are not measured)
//   over     words on top of other words
//   small    less than 44px high under a finger (up to 1100 wide; links inside a sentence are left out)
//   empty    a long stretch of the page with nothing in it
//   twice    the row of rooms and a way back, one above the other
//   (In the cloud the letters of lines that run down lie on top of each other where no font of our own is used: its stand-in font has broken
//   vertical metrics. Not a mistake of the page; measured on 2026-12-29 with another font.)
//   close    a title that lies against the button above it
//   missing  something a regular has to see is not there (MUST below): 「おかえりなさい」 was gone for a day and nobody saw it
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { look } from './lib/look-page.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--shots');
const shots = at < 0 ? undefined : args.splice(at, 2)[1];
if (shots) mkdirSync(shots, { recursive: true });
const viewAt = args.indexOf('--view');
const view = viewAt < 0 ? '390' : args.splice(viewAt, 2)[1];
const fresh = args.includes('--new') && args.splice(args.indexOf('--new'), 1).length > 0;
const whenAt = args.indexOf('--at');
const ahead = whenAt < 0 ? 0 : Date.parse(`${args.splice(whenAt, 2)[1]}+09:00`) - Date.now();
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const width = parseInt(view, 10);
/** The page for a wrong address too. */
const every = () => [...readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('index.html') && !/^(play|art)\//.test(f)).map((f) => `/${f.slice(0, -'index.html'.length)}`), '/kono-peeji-wa-nai/'];
/** Pages made from one template look alike: four of each, others every day. */
const some = () => [...Map.groupBy(every(), (p) => (p.split('/').length > 3 ? p.split('/').slice(1, -2).join('/') : p)).entries()]
  .flatMap(([of, list]) => (/^(tools|lab|zukan)$/.test(of) ? list : Array.from({ length: Math.min(4, list.length) }, (_, i) => list[(new Date().getDate() * 5 + i * Math.ceil(list.length / 4)) % list.length])));
const pages = args[0] === 'all' ? every() : args.length ? args : [...new Set(some())];

const names = (dir) => readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
const games = readdirSync('public/play').map((slug) => ({ slug, ...JSON.parse(readFileSync(join('public/play', slug, 'game.json'), 'utf8')) }));
const day = (n) => new Date(Date.now() + ahead + 9 * 3600e3 - n * 86400e3).toISOString().slice(0, 10);
const now = Date.now() + ahead;
const LONG = '伝わった 5 / 5・結末 12 / 14・いちばん長く続いた日 120日です';
/** What a regular's browser holds. The forms are those of src/lib (records, daily, favorites, shiori, …). */
const memory = {
  ...Object.fromEntries(games.map((g, i) => [`arcade:record:${g.slug}`, JSON.stringify({ label: i % 2 ? LONG.slice(0, 40) : 'さいこう 1200点', updatedAt: now - i * 9e6 })])),
  ...Object.fromEntries(games.map((g, i) => [`arcade:daily:${g.slug}`, JSON.stringify(Array.from({ length: i % 2 ? 12 : 1 }, (_, k) => day(k + (i % 3 ? 0 : 1))))])),
  'aga-favs': JSON.stringify(games.slice(0, 12).map((g) => g.slug)),
  'aga-shiori': JSON.stringify(Object.fromEntries(names('src/content/stories').map((s, i) => [s, { p: i % 3 ? 0.42 : 1, done: i % 3 === 0, at: now - i * 1e6 }]))),
  'aga-lives': JSON.stringify(Object.fromEntries(names('src/content/lives').map((s, i) => [s, { read: 12, seen: i % 2 ? 14 : 200, at: now - i * 1e6 }]))),
  'aga-hours': JSON.stringify({ 'nijuuyojikan-eigyou': ['morning', 'night'] }),
  'aga-uso': JSON.stringify(Object.fromEntries(readdirSync('src/data/uso').map((f, i) => [f.replace(/\.ts$/, ''), { tries: 3, hints: 2, done: i % 2 ? 'found' : '' }]))),
  'aga-born': '1984',
  'aga-machi': JSON.stringify(games.map((g) => `/games/${g.slug}/`)),
  'aga-seen': JSON.stringify(['g:daiya']),
  // Something picked up in the street, and one question of 実験室 answered: both once broke a screen nobody looked at.
  'aga-otoshimono': JSON.stringify({ have: 'kutsushita', tried: [], done: {} }),
  'aga-days': JSON.stringify([1, 2, 3].flatMap((n) => [{ date: day(n), game: 'hinata-neko', value: 1284, unit: '秒', hints: 12 }, { date: day(n), game: 'kousui-kakuritsu', value: -1240, unit: '点', hints: 0 }, { date: day(n), game: 'mannaka-no-ji', value: 14, unit: '点', hints: 0 }])),
  'aga-recent': JSON.stringify(games.slice(0, 3).map((g) => ({ href: `/games/${g.slug}/`, title: g.title, pic: `/play/${g.slug}/poster.jpg` }))),
  'aga-lab': JSON.stringify({ 'monty-hall': { pick: 0, seen: true } }),
};

/** What has to be on a page for somebody with all this in the browser. */
const MUST = { '/': ['[data-you]', '[data-you-last]', '[data-you-run]'] };

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const found = [];
const queue = [...pages];
const started = Date.now();
await Promise.all(Array.from({ length: 6 }, async () => {
  const context = await browser.newContext({ viewport: { width, height: width < 380 ? 640 : width < 700 ? 844 : 900 }, hasTouch: width < 1100, isMobile: width < 1100, colorScheme: view.includes('d') ? 'dark' : 'light' });
  await context.addInitScript(() => {
    const knows = CSS.supports.bind(CSS);
    CSS.supports = (...a) => !a.join().includes('auto-phrase') && knows(...a);
    const forget = (rules) => { for (const r of rules) { if (r.style?.wordBreak === 'auto-phrase') r.style.wordBreak = ''; if (r.cssRules) forget(r.cssRules); } };
    document.addEventListener('DOMContentLoaded', () => { for (const s of document.styleSheets) forget(s.cssRules); });
  });
  if (ahead) await context.addInitScript((ms) => {
    const Real = Date;
    globalThis.Date = class extends Real {
      constructor(...a) { if (a.length) super(...a); else super(Real.now() + ms); }
      static now() { return Real.now() + ms; }
    };
  }, ahead);
  if (view.includes('l')) await context.addInitScript(() => localStorage.setItem('aga-textsize', 'large'));
  if (!fresh) await context.addInitScript((m) => { for (const [k, v] of Object.entries(m)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, memory);
  while (queue.length) {
    const path = queue.shift();
    const page = await context.newPage();
    page.on('pageerror', (e) => found.push({ path, kind: 'error', name: '', text: e.message.slice(0, 120) }));
    try {
      await page.goto(site + path, { waitUntil: 'load', timeout: 20000 });
      await page.waitForTimeout(400);
      const list = await page.evaluate(look);
      found.push(...list.map((x) => ({ path, ...x })));
      if (!fresh) for (const s of MUST[path] ?? []) if (!(await page.locator(s).first().isVisible())) found.push({ path, kind: 'missing', name: s, text: '' });
      if (shots && (list.length || args[0]?.startsWith('/'))) await page.screenshot({ timeout: 8000, path: join(shots, `${path.replace(/^\/|\/$/g, '').replaceAll('/', '-') || 'home'}.png`), fullPage: true }).catch(() => {});
    } catch (e) {
      found.push({ path, kind: 'error', name: '', text: String(e.message).split('\n')[0] });
    }
    await page.close();
  }
}));
await browser.close();
// The same thing on many pages is one thing.
const groups = Map.groupBy(found, (f) => `${f.kind} ${f.name}`);
for (const [what, list] of [...groups].toSorted((a, b) => b[1].length - a[1].length)) console.log(`${what}  ${list.length}ページ  ${list.slice(0, 3).map((f) => f.path).join(' ')}\n    ${list[0].text}`);
console.log(`${pages.length} pages, ${groups.size} things, ${Math.round((Date.now() - started) / 1000)}s`);
