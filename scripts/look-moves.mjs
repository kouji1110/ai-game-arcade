#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/look-moves.mjs [--view 390d] [/ /zukan/umi/ /games/ ...]
// Does a page look the same when it is reached through links as when it is opened by itself?
// Moving inside the site swaps the body and keeps the document (ClientRouter), so a style can go missing or stay behind:
// walks a way through all kinds of pages, back button included, and compares every class on each with a fresh visit.
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const viewAt = args.indexOf('--view');
const view = viewAt < 0 ? '390' : args.splice(viewAt, 2)[1];
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const width = parseInt(view, 10);
/** 「<」 is the browser's back button. The pages with a ground of their own stand between the white ones. */
const way = args.length ? args : ['/', '/games/', '/games/daiya/', '<', '/zukan/', '/zukan/uchuu/', '/zukan/iapetus/', '/stories/', '/stories/hoshi-hitotsu/', '/zukan/umi/', '/zukan/umi/kushikurage/', '/tools/', '/tools/kiriban/', '/tools/warikan/', '/zukan/mikuro/', '/zukan/mikuro/shio/', '<', '/mysteries/', '/mysteries/uso/funa/', '/zukan/musubi/', '/zukan/musubi/chou/', '/lives/', '/lives/lucia-berti/', '/lives/lucia-berti/movie/', '/gallery/', '/gallery/yama-no-asa/', '/damashie/', '/damashie/neko/', '/lab/', '/lab/monty-hall/', '/kane/', '/radio/', '/radio/tsuzuki/', '/shinbun/', '/bangumi/', '/kodomo/', '/nikki/', '/machi/', '/machi/bus/', '/nanpun/', '/sagasu/', '/log/', '/log/mistakes/', '/about/', '/'];

/** The first element of every class (and of every tag without one): how it is drawn. */
const look = () => {
  // Not the margins: Chromium says 0 or the true number for `margin: auto`, as it likes.
  const LIST = ['display', 'position', 'color', 'background-color', 'font-size', 'font-weight', 'font-family', 'line-height', 'padding', 'border-radius', 'grid-template-columns', 'text-align', 'opacity'];
  const seen = {};
  const put = (name, el) => { if (!(name in seen)) { const c = getComputedStyle(el); seen[name] = LIST.map((p) => c.getPropertyValue(p)); } };
  put('html', document.documentElement);
  put('body', document.body);
  for (const el of document.querySelectorAll('header *, main, main *, footer, footer *')) {
    if (el.closest('svg')) continue;
    for (const c of el.classList) put(`.${c}`, el);
    if (!el.classList.length && el.parentElement?.classList.length) put(`.${el.parentElement.classList[0]} > ${el.localName}`, el);
  }
  return { LIST, seen, attrs: [document.documentElement, document.body].map((e) => [...e.attributes].filter((a) => !/^data-astro/.test(a.name)).map((a) => `${a.name}=${a.value}`).toSorted().join(' ')), sheets: document.styleSheets.length };
};
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const options = { viewport: { width, height: 844 }, hasTouch: width < 1100, isMobile: width < 1100, colorScheme: view.includes('d') ? 'dark' : 'light', reducedMotion: 'reduce' };
const context = async (storageState) => {
  const c = await browser.newContext({ ...options, storageState });
  if (view.includes('l')) await c.addInitScript(() => localStorage.setItem('aga-textsize', 'large'));
  return c;
};
const walking = await (await context()).newPage();
const errors = [];
walking.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
let bad = 0;
const been = [];
for (const step of way) {
  const back = step === '<';
  if (back) been.pop();
  const path = back ? been.at(-1) : step;
  if (!back) been.push(path);
  if (walking.url() === 'about:blank') await walking.goto(site + path);
  else {
    await walking.evaluate(() => { window.__arrived = false; document.addEventListener('astro:page-load', () => { window.__arrived = true; }, { once: true }); });
    if (back) await walking.evaluate(() => history.back());
    else await walking.evaluate((href) => { const a = Object.assign(document.createElement('a'), { href }); document.querySelector('main').append(a); a.click(); }, path);
    await walking.waitForFunction(() => window.__arrived, null, { timeout: 15000 }).catch(() => console.log(`${path}: a whole new page instead of a swap`));
  }
  await walking.waitForTimeout(500);
  // The same memory too: marks on the works already opened are no difference.
  const fresh = await (await context(await walking.context().storageState())).newPage();
  await fresh.goto(site + path);
  await fresh.waitForTimeout(500);
  const [a, b] = [await walking.evaluate(look), await fresh.evaluate(look)];
  await fresh.context().close();
  const out = [];
  a.attrs.forEach((x, i) => { if (x !== b.attrs[i]) out.push(`${i ? 'body' : 'html'} 「${x}」 ← 「${b.attrs[i]}」`); });
  for (const [name, now] of Object.entries(a.seen)) {
    const own = b.seen[name];
    if (own) now.forEach((v, i) => { if (v !== own[i]) out.push(`${name} ${a.LIST[i]}: ${v.slice(0, 60)} ← ${own[i].slice(0, 60)}`); });
  }
  // What is not there at all any more: another page's script has written over it.
  const lost = Object.keys(b.seen).filter((name) => !(name in a.seen) && !name.includes('noscript'));
  if (lost.length) out.unshift(`missing: ${lost.slice(0, 12).join(' ')}`);
  if (out.length) {
    bad++;
    console.log(`${been.at(-2) ?? ''} → ${path}${back ? '（もどる）' : ''}  ${out.length}か所\n    ${out.slice(0, 6).join('\n    ')}`);
  }
}
await browser.close();
for (const e of new Set(errors)) console.log(`error  ${e}`);
console.log(bad ? `${bad} of ${way.length} pages look different after a move` : `${way.length} pages look the same however they are reached`);
process.exitCode = bad || errors.length ? 1 : 0;
