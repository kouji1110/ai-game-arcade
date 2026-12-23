#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/look-regular.mjs [--shots dir] [all | /games/ ...]
// The site as somebody sees it who has been here for weeks: every game played, stories half read, favourites, marks.
// (On 2026-12-23 a record of four lines pushed the posters of /games/ apart, and only people who had played saw it.)
// Opens a page of every kind (all: every page) on a phone, as a browser that knows no auto-phrase (Safari), and lists what looks broken:
//   wide     the page can be pushed sideways
//   sliver   words squeezed into a column of a few letters
//   gap      one card far taller than its neighbours, so that the row under it is pushed away
//   cut      words cut off without 「…」
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const at = args.indexOf('--shots');
const shots = at < 0 ? undefined : args.splice(at, 2)[1];
if (shots) mkdirSync(shots, { recursive: true });
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const width = Number(process.env.WIDTH ?? 390);
const every = () => readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('index.html') && !/^(play|art)\//.test(f)).map((f) => `/${f.slice(0, -'index.html'.length)}`);
/** Pages made from one template look alike: four of each, others every day. */
const some = () => [...Map.groupBy(every(), (p) => (p.split('/').length > 3 ? p.split('/').slice(1, -2).join('/') : p)).entries()]
  .flatMap(([of, list]) => (/^(tools|lab|zukan)$/.test(of) ? list : Array.from({ length: Math.min(4, list.length) }, (_, i) => list[(new Date().getDate() * 5 + i * Math.ceil(list.length / 4)) % list.length])));
const pages = args[0] === 'all' ? every() : args.length ? args : [...new Set(some())];

const names = (dir) => readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
const games = readdirSync('public/play').map((slug) => ({ slug, ...JSON.parse(readFileSync(join('public/play', slug, 'game.json'), 'utf8')) }));
const day = (n) => new Date(Date.now() + 9 * 3600e3 - n * 86400e3).toISOString().slice(0, 10);
const now = Date.now();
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
};

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const found = [];
const look = () => {
  const seen = [];
  const say = (kind, el, text) => {
    const name = el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/)[0]}` : el.tagName.toLowerCase();
    if (!seen.some((s) => s.kind === kind && s.name === name)) seen.push({ kind, name, text });
  };
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden],details:not([open]) > :not(summary),svg,canvas'); };
  if (document.documentElement.scrollWidth > innerWidth + 1) {
    const out = [...document.querySelectorAll('main *')].filter((el) => shown(el) && el.getBoundingClientRect().right > innerWidth + 1);
    say('wide', out.at(-1) ?? document.body, `${document.documentElement.scrollWidth}px`);
  }
  for (const el of document.querySelectorAll('main *')) {
    if (!shown(el)) continue;
    const css = getComputedStyle(el);
    if (css.writingMode !== 'horizontal-tb') continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (own.length) {
      const range = document.createRange();
      const lines = own.flatMap((n) => { range.selectNodeContents(n); return [...range.getClientRects()]; }).filter((r) => r.width > 1);
      const size = parseFloat(css.fontSize);
      const rows = Map.groupBy(lines, (r) => Math.round(r.top / 4));
      const widest = Math.max(0, ...[...rows.values()].map((row) => Math.max(...row.map((r) => r.right)) - Math.min(...row.map((r) => r.left))));
      const letters = own.reduce((n, t) => n + t.textContent.trim().length, 0);
      if (rows.size >= 3 && widest < size * 5.2 && letters > 6) say('sliver', el, `${rows.size}行「${own.map((n) => n.textContent).join('').trim().slice(0, 24)}」`);
      if (css.overflowX !== 'visible' && css.textOverflow !== 'ellipsis' && css.webkitLineClamp === 'none' && el.scrollWidth > el.clientWidth + 2 && css.overflowX === 'hidden') say('cut', el, `「${own[0].textContent.trim().slice(0, 24)}」`);
    }
    if (css.display === 'grid' && el.children.length >= 3) {
      const kids = [...el.children].filter(shown).map((k) => {
        // How far down its own contents reach, not the stretched cell.
        const box = k.getBoundingClientRect();
        const inside = [...k.querySelectorAll('*')].filter(shown).map((c) => c.getBoundingClientRect().bottom);
        return { k, top: Math.round(box.top), w: Math.round(box.width / 12), h: inside.length ? Math.max(...inside) - box.top : 0 };
      });
      // Cards of one kind and one width, that is; not a picture beside its words.
      const rows = Map.groupBy(kids.filter((x) => x.h > 0 && /^(LI|ARTICLE|A)$/.test(x.k.tagName)), (x) => `${x.top} ${x.w}`);
      for (const row of rows.values()) {
        if (row.length < 2) continue;
        const hs = row.map((x) => x.h).toSorted((a, b) => a - b);
        const usual = hs[Math.floor((hs.length - 1) / 2)];
        if (hs.at(-1) - usual > 72 && hs.at(-1) > usual * 1.3) say('gap', el, `ふつう ${Math.round(usual)}px、いちばん高いもの ${Math.round(hs.at(-1))}px「${row.find((x) => x.h === hs.at(-1)).k.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}」`);
      }
    }
  }
  return seen;
};
const queue = [...pages];
const started = Date.now();
await Promise.all(Array.from({ length: 6 }, async () => {
  const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width < 700, isMobile: width < 700 });
  await context.addInitScript(() => {
    const knows = CSS.supports.bind(CSS);
    CSS.supports = (...a) => !a.join().includes('auto-phrase') && knows(...a);
    const forget = (rules) => { for (const r of rules) { if (r.style?.wordBreak === 'auto-phrase') r.style.wordBreak = ''; if (r.cssRules) forget(r.cssRules); } };
    document.addEventListener('DOMContentLoaded', () => { for (const s of document.styleSheets) forget(s.cssRules); });
  });
  await context.addInitScript((m) => { for (const [k, v] of Object.entries(m)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, memory);
  while (queue.length) {
    const path = queue.shift();
    const page = await context.newPage();
    page.on('pageerror', (e) => found.push({ path, kind: 'error', name: '', text: e.message.slice(0, 120) }));
    try {
      await page.goto(site + path, { waitUntil: 'load', timeout: 20000 });
      await page.waitForTimeout(400);
      const list = await page.evaluate(look);
      found.push(...list.map((x) => ({ path, ...x })));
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
