#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/look-results.mjs [--size 360x560] [--for 25] [--shots dir] [slug ...]
//   --fresh  the games as they stand in public/, without a new build
//   --after  milliseconds between the result and the look (default 2500)
//   --for    seconds a game may take to come to an end (default 25)
// The screen after a game is over, on a phone: a clumsy hand presses whatever can be pressed, with the clock of the game
// running eight times as fast, until the game reports a result. Then the same look as scripts/look-games.mjs: out, under,
// and what look-page.mjs finds. Games no clumsy hand can finish are ended from inside: scripts/lib/result-ways.mjs has the code.
// A game that did not come to its end is named in the last lines. Look at the pictures as well.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { look } from './lib/look-page.mjs';
import { reach } from './lib/reach.mjs';

const { WAYS } = await import(process.env.WAYS ?? './lib/result-ways.mjs');

const args = process.argv.slice(2);
const take = (name) => { const at = args.indexOf(name); return at < 0 ? undefined : args.splice(at, 2)[1]; };
const [width, height] = (take('--size') ?? '360x560').split('x').map(Number);
const patience = Number(take('--for') ?? 25) * 1000;
const shots = take('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const after = Number(take('--after') ?? 2500);
const fresh = args.includes('--fresh') && args.splice(args.indexOf('--fresh'), 1).length > 0;
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const out = (slug) => !JSON.parse(readFileSync(join('public/play', slug, 'game.json'), 'utf8')).draft;
const queue = args.length ? [...args] : readdirSync('public/play').filter(out);
const count = queue.length;

/** The clock of the game runs eight times as fast until `__calm` is set. */
const hurry = () => {
  const real = { now: performance.now.bind(performance), date: Date.now, raf: window.requestAnimationFrame.bind(window), st: window.setTimeout.bind(window), si: window.setInterval.bind(window) };
  const speed = () => (window.top.__calm ? 1 : 8);
  let [seen, gone] = [real.now(), 0];
  const now = () => { const t = real.now(); gone += (t - seen) * speed(); seen = t; return gone; };
  const born = real.date();
  performance.now = now;
  Date.now = () => Math.floor(born + now());
  window.requestAnimationFrame = (f) => real.raf(() => f(now()));
  window.setTimeout = (f, ms = 0, ...rest) => real.st(f, ms / speed(), ...rest);
  window.setInterval = (f, ms = 0, ...rest) => real.si(f, Math.max(4, ms / speed()), ...rest);
};
/** Runs in the game: where to press next. */
const next = () => {
  const leave = /遊び方|あそびかた|とじる|閉じる|一覧|やめる|もどす|もどる|戻|さいしょ|はじめから|音|ヒント|くわしく|送る|友だち|コピー|×|設定|記録/;
  const words = (el) => `${el.textContent} ${el.getAttribute('aria-label') ?? ''}`;
  const free = [...document.querySelectorAll('button, [role="button"], input[type="range"], svg [tabindex], [data-i]')].filter((el) => {
    if (el.disabled || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 6 || r.height < 6) return false;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return top && (el.contains(top) || top.contains(el));
  });
  const good = free.filter((el) => !leave.test(words(el)));
  const list = good.length ? good : free;
  const canvas = Math.random() < (list.length ? 0.25 : 1);
  if (canvas) return { x: innerWidth * (0.1 + 0.8 * Math.random()), y: innerHeight * (0.15 + 0.75 * Math.random()), drag: Math.random() < 0.5 };
  const r = list[Math.floor(Math.random() * list.length)].getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, drag: false };
};

/** Runs in the game: does a sheet lie over the whole game? */
const lid = () => { for (let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e && e !== document.body; e = e.parentElement) { const r = e.getBoundingClientRect(); if (/fixed|absolute/.test(getComputedStyle(e).position) && r.width * r.height > innerWidth * innerHeight * 0.85) return true; } return false; };

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const found = [];
const unfinished = [];
const started = Date.now();
await Promise.all(Array.from({ length: Number(process.env.HANDS ?? 6) }, async () => {
  while (queue.length) {
    const slug = queue.shift();
    const context = await browser.newContext({ viewport: { width, height }, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
    const way = WAYS[slug];
    if (!way) await context.addInitScript(hurry);
    if (way?.store) await context.addInitScript((store) => { for (const [k, v] of Object.entries(store)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, way.store);
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    page.on('pageerror', (e) => found.push({ slug, kind: 'error', text: e.message.slice(0, 120) }));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    // The game in a frame of its own, as on the site, without the page around it
    await page.route('**/__frame', (route) => route.fulfill({ contentType: 'text/html', body: `<!doctype html><style>body{margin:0}iframe{border:0;display:block;width:100vw;height:100vh}</style><script>addEventListener('message',(e)=>{if(e.data?.type==='arcade:result'&&!window.__result){window.__result=e.data.text;window.__calm=true}})</script><iframe src="/play/${slug}/"></iframe>` }));
    if (fresh) await page.route(/\/play\/.*\.(js|css)(\?.*)?$/, (route) => route.fulfill({ path: join('public', new URL(route.request().url()).pathname) }));
    if (fresh) await page.route(new RegExp(`/play/${slug}/$`), (route) => route.fulfill({ path: join('public/play', slug, 'index.html') }));
    // The way to the end is written into the game itself, where it can reach everything the game can
    if (way) await page.route(new RegExp(`/play/${slug}/${way.file === 'index.html' ? '(index\\.html)?' : way.file.replaceAll('.', '\\.')}(\\?.*)?$`), async (route) => {
      const answer = await route.fetch();
      const body = fresh ? readFileSync(join('public/play', slug, way.file), 'utf8') : await answer.text();
      const code = `\n;window.__end = async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)); ${way.code}\n};\n`;
      const at = way.before ? body.indexOf(way.before) : body.length;
      if (at < 0) throw new Error(`${slug}: 「${way.before}」 is not in ${way.file}`);
      await route.fulfill({ status: 200, contentType: answer.headers()['content-type'], body: body.slice(0, at) + code + body.slice(at) });
    });
    try {
      await page.goto(`${site}/__frame`, { waitUntil: 'load', timeout: 20000 });
      const frame = page.frames()[1];
      const until = Date.now() + patience;
      let text;
      if (way) {
        await page.waitForTimeout(900);
        await frame.evaluate(() => window.__end());
        await page.waitForFunction(() => window.__result, null, { timeout: 9000 }).catch(() => {});
      }
      while (!(text = await page.evaluate(() => window.__result)) && !way && Date.now() < until) {
        const p = await frame.evaluate(next);
        await page.mouse.move(p.x, p.y);
        await page.mouse.down();
        if (p.drag) await page.mouse.move(p.x + (Math.random() - 0.5) * 240, p.y + (Math.random() - 0.5) * 240, { steps: 4 });
        await page.waitForTimeout(20);
        await page.mouse.up();
        await page.waitForTimeout(40);
      }
      if (!text) unfinished.push(slug);
      else {
        await page.waitForTimeout(after);
        // What the result itself covers is meant to be covered
        const covered = await frame.evaluate(lid);
        for (const x of [...(await frame.evaluate(reach)).filter((x) => x.kind !== 'under' || !covered), ...(await frame.evaluate(look)).filter((x) => x.kind !== 'over' || !covered)]) if (!/faint|small|empty|gap/.test(x.kind)) found.push({ slug, ...x });
      }
      if (shots) await page.screenshot({ path: join(shots, `${text ? '' : '_'}${slug}.png`) });
    } catch (e) {
      found.push({ slug, kind: 'error', text: String(e.message).split('\n')[0] });
    }
    await context.close();
  }
}));
await browser.close();
for (const f of found.toSorted((a, b) => a.slug.localeCompare(b.slug))) console.log(`${f.slug}  ${f.kind} ${f.name ?? ''}  ${f.text}`);
console.log(`not finished: ${unfinished.toSorted().join(' ') || 'none'}`);
console.log(`${count} games at ${width}×${height}, ${found.length} things, ${Math.round((Date.now() - started) / 1000)}s`);
