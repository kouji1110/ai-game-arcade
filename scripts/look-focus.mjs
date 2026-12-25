#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/look-focus.mjs [--shots dir] [--dark] [slug ... | /page/ ...]
// Can somebody who plays by keyboard see where they are? Opens every game (or the ones named), presses Tab through the first screen,
// starts the game with Enter and presses Tab again. With the clock of the page standing still, each focused thing is photographed
// with and without its focus: what changes must be seen (3:1 between before and after, over about as many points as a line round it).
//   none   nothing changes      faint  something changes, too weak or too little to be seen      away  focus is outside the screen
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const at = args.indexOf('--shots');
const shots = at < 0 ? undefined : args.splice(at, 2)[1];
if (shots) mkdirSync(shots, { recursive: true });
const dark = args.includes('--dark') && args.splice(args.indexOf('--dark'), 1).length > 0;
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const TABS = args.some((a) => a.startsWith('/')) ? 40 : 14;

const slugs = args.length ? args : readdirSync('public/play').filter((s) => {
  try { return !JSON.parse(readFileSync(`public/play/${s}/game.json`, 'utf8')).draft; } catch { return false; }
});

const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const light = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
const raw = (png) => sharp(png).removeAlpha().raw().toBuffer();

const browser = await chromium.launch();

async function press(page, slug, part, seen, found) {
  for (let i = 0; i < TABS; i++) {
    await page.keyboard.press('Tab');
    await page.clock.runFor(400);
    const it = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const r = e.getBoundingClientRect();
      const name = (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);
      return { key: `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${[...e.classList].slice(0, 2).map((c) => `.${c}`).join('')}`, name, x: r.x, y: r.y, w: r.width, h: r.height };
    });
    if (!it) break;
    if (seen.has(it.key + it.name)) continue;
    seen.add(it.key + it.name);
    const { width, height } = page.viewportSize();
    const x = Math.max(0, Math.floor(it.x - 10));
    const y = Math.max(0, Math.floor(it.y - 10));
    const clip = { x, y, width: Math.min(width, Math.ceil(it.x + it.w + 10)) - x, height: Math.min(height, Math.ceil(it.y + it.h + 10)) - y };
    const say = (kind, more = '') => found.push(`${kind.padEnd(6)}${slug} (${part}) ${it.key} 「${it.name}」 ${more}`);
    if (clip.width < 4 || clip.height < 4 || it.w < 2) { say('away'); continue; }
    const on = await page.screenshot({ clip, animations: 'disabled' });
    // The look of focus is taken away without a blur, which some games answer.
    const back = await page.evaluateHandle(() => {
      const e = document.activeElement;
      const stop = (ev) => ev.stopImmediatePropagation();
      for (const t of ['blur', 'focusout', 'focus', 'focusin']) window.addEventListener(t, stop, true);
      e.blur();
      return { e, stop };
    });
    const off = await page.screenshot({ clip, animations: 'disabled' });
    await back.evaluate(({ e, stop }) => {
      e.focus({ focusVisible: true, preventScroll: true });
      for (const t of ['blur', 'focusout', 'focus', 'focusin']) window.removeEventListener(t, stop, true);
    });
    const [a, b] = await Promise.all([raw(on), raw(off)]);
    let any = 0;
    let strong = 0;
    for (let p = 0; p < a.length; p += 3) {
      if (a[p] === b[p] && a[p + 1] === b[p + 1] && a[p + 2] === b[p + 2]) continue;
      any++;
      const [m, n] = [light(a, p), light(b, p)];
      if ((Math.max(m, n) + 0.05) / (Math.min(m, n) + 0.05) >= 3) strong++;
    }
    const need = Math.min(it.w, width) + Math.min(it.h, height);
    if (strong >= need) continue;
    say(any < 20 ? 'none' : 'faint', `${strong}/${Math.round(need)}`);
    if (shots) await sharp(on).toFile(`${shots}/${slug.replaceAll('/', '')}-${found.length}.png`);
  }
}

async function game(slug) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const found = [];
  try {
    await page.clock.install({ time: new Date('2026-12-26T12:00:00+09:00') });
    await page.goto(slug.startsWith('/') ? site + slug : `${site}/play/${slug}/`, { waitUntil: 'load', timeout: 20000 });
    await page.clock.runFor(1500);
    const seen = new Set();
    await press(page, slug, 'はじめ', seen, found);
    if (slug.startsWith('/')) return found;
    // Start it as the keyboard would: the first button of the page.
    await page.reload({ waitUntil: 'load' });
    await page.clock.runFor(1500);
    await page.evaluate(() => [...document.querySelectorAll('button, a[href]')].find((e) => e.checkVisibility({ visibilityProperty: true }) && /はじめ|始め|スタート|遊ぶ|あそぶ/.test(e.textContent))?.focus());
    await page.keyboard.press('Enter');
    await page.clock.runFor(3000);
    await press(page, slug, '中', seen, found);
  } catch (e) {
    found.push(`error ${slug} ${String(e.message).split('\n')[0]}`);
  } finally {
    await ctx.close();
  }
  return found;
}

const rest = [...slugs];
const all = [];
await Promise.all(Array.from({ length: 4 }, async () => { for (let s; (s = rest.shift()); ) all.push(...(await game(s))); }));
await browser.close();
console.log(all.sort((a, b) => a.slice(6).localeCompare(b.slice(6))).join('\n') || 'どのゲームでも、いまどこにいるかが見える');
console.log(`${slugs.length}本、${all.length}か所`);
