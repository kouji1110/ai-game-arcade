#!/usr/bin/env node
// Usage: node scripts/first-press.mjs [--view 390x844] [--shots <dir>] [slug ...]
// Needs nothing running: it serves public/ by itself, on a free port, and takes about two minutes for all games.
// (PW_CHANNEL=chrome uses the Chrome of this machine when Playwright has no browser of its own.)
// Does a person who has never played go straight into the game? Opens every published game with empty storage on a phone,
// presses each big button of its first screen, touches nothing else, and reads what stands there before the first move:
//   letters    the longest text in one piece (more than MOST letters is too long to be read by somebody who wants to play)
//   sentences  the most sentences in one card, list or bubble (three or more are a list of rules)
// Letters drawn on a canvas are caught too (fillText). A button that only says はじめる / わかった after that is a card in
// the way: it counts as a card and is pressed, and the next screen is read as well.
// The last line says how many games are left, and the exit code is 1 when there is one. The numbers cannot see everything:
// with --shots <dir>, look at the pictures too (`<slug>.png`, the screen a few seconds after the press).
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const MOST = 60;
/** Somebody has to read these out to the others round the device, so a card may stand first: [button, how many people]. */
const READ_OUT = { 'muzai-no-houga': [/./, 'read out to 3–8 people, and its sample'], 'kotatsu-kara': [/^[2-5]人で/, 'read out to 2–5 people'] };
/** A button that only takes a card away. */
const ONWARD = '^(はじめる|始める|わかった|わかりました|やってみる|走ってみる|とじる|つぎへ|次へ|OK|スタート)$';
/** Buttons that open a collection, not a game. */
const NOT_A_GAME = /帳$|図鑑$|字典$/;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const take = (name) => {
  const at = args.indexOf(name);
  return at < 0 ? null : args.splice(at, 2)[1];
};
const [width, height] = (take('--view') ?? '390x844').split('x').map(Number);
const shots = take('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const play = join(root, 'public/play');
const slugs = (args.length ? args : readdirSync(play)).filter((s) => existsSync(join(play, s, 'game.json')) && !JSON.parse(readFileSync(join(play, s, 'game.json'), 'utf8')).draft);

const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(req.url.split('?')[0]));
  const file = join(root, 'public', path.endsWith('/') ? `${path}index.html` : path);
  if (!file.startsWith(join(root, 'public')) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}`;

/** In the page: everything a canvas writes, with the time, so that the last picture's words can be read. */
const listen = () => {
  const said = (globalThis.__said = []);
  for (const P of [CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D].filter(Boolean)) {
    const real = P.prototype.fillText;
    P.prototype.fillText = function (text, ...rest) {
      said.push([performance.now(), String(text)]);
      if (said.length > 4000) said.splice(0, 2000);
      return real.call(this, text, ...rest);
    };
  }
};
/** In the page: the pieces of text a person sees now. */
const read = (go) => {
  const loose = document.createElement('style');
  loose.textContent = '*{pointer-events:auto!important}';
  document.head.append(loose);
  const clean = (t) => t.replace(/\s+/g, '');
  const hidden = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.bottom < 4 || r.right < 4 || r.top > innerHeight - 4 || r.left > innerWidth - 4) return true;
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.15 || /inset\(50%/.test(s.clipPath)) return true;
    }
    // Something may lie over it. Layers that let one see through (a hand that shows the move) do not count.
    const x = Math.max(1, Math.min(innerWidth - 2, r.left + r.width / 2));
    const y = Math.max(1, Math.min(innerHeight - 2, r.top + Math.min(r.height, innerHeight - r.top) / 2));
    for (const top of document.elementsFromPoint(x, y)) {
      if (el.contains(top) || top.contains(el)) return false;
      const s = getComputedStyle(top);
      const alpha = s.backgroundColor === 'transparent' ? 0 : Number(s.backgroundColor.match(/rgba\(.*,\s*([\d.]+)\)/)?.[1] ?? 1);
      if ((alpha > 0.4 && Number(s.opacity) > 0.4) || /^(img|video|iframe)$/i.test(top.localName)) return true;
    }
    return false;
  };
  const flows = (el) => !/^inline/.test(getComputedStyle(el).display);
  const pieces = new Map();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = clean(walk.currentNode.nodeValue);
    let el = walk.currentNode.parentElement;
    if (!text || !el || el.closest('script,style,noscript,select,textarea,[data-first-press]')) continue;
    while (el.parentElement && !flows(el)) el = el.parentElement;
    pieces.set(el, (pieces.get(el) ?? '') + text);
  }
  const seen = [...pieces].filter(([el, t]) => t.length > 1 && !el.closest('button, a, label') && !hidden(el));
  // One card: the pieces with the same parent, or in the same list or dialog.
  const cards = new Map();
  for (const [el, t] of seen) {
    const home = el.closest('ol, ul, dl, [role="dialog"], .card, .sheet') ?? el.parentElement;
    cards.set(home, [...(cards.get(home) ?? []), t]);
  }
  // A label or a counter (「あと10人」) is no sentence.
  const count = (list) => list.flatMap((t) => t.split(/[。！？]/)).filter((t) => t.replace(/[\d０-９:/]/g, '').length > 9).length;
  const longest = seen.map(([, t]) => t).sort((a, b) => b.length - a.length)[0] ?? '';
  const most = [...cards.values()].sort((a, b) => count(b) - count(a))[0] ?? [];
  const now = performance.now();
  const drawn = [...new Set((globalThis.__said ?? []).filter(([t]) => now - t < 120).map(([, t]) => clean(t)))].filter((t) => t.length > 7);
  const onward = [...document.querySelectorAll('button')].filter((b) => new RegExp(go).test(clean(b.textContent)) && !hidden(b));
  loose.remove();
  return { longest, sentences: count(most), card: most.join(' / '), drawn, onward: onward.map((b) => [...document.querySelectorAll('button')].indexOf(b)) };
};
/** The big buttons of the first screen, by place in the document. */
const doors = () => {
  const seen = (b) => b.getClientRects().length && !b.disabled && getComputedStyle(b).visibility !== 'hidden' && b.getBoundingClientRect().width > 120;
  const first = [...document.querySelectorAll('button')].filter(seen);
  const big = first.filter((b) => b.matches('.poster-btn, .big'));
  return (big.length ? big : first.filter((b) => b.matches('.main, .primary'))).concat(big.length || first.some((b) => b.matches('.main, .primary')) ? [] : first.slice(0, 1)).map((b) => [[...document.querySelectorAll('button')].indexOf(b), (b.querySelector('b') ?? b).textContent.replace(/\s+/g, '')]);
};

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const rows = [];
const one = async (slug) => {
  const enter = async () => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.addInitScript(listen);
    await page.goto(`${site}/play/${slug}/index.html`);
    await page.waitForTimeout(700);
    return page;
  };
  let page = await enter();
  const list = (await page.evaluate(doors)).filter(([, name]) => !NOT_A_GAME.test(name));
  for (const [n, [index, name]] of list.entries()) {
    if (n) page = await enter();
    await page.locator('button').nth(index).tap({ force: true });
    const row = { slug, name, letters: 0, longest: '', sentences: 0, card: '', drawn: 0, cards: 0 };
    for (let screen = 0; screen < 4; screen++) {
      let onward = [];
      for (const wait of screen ? [500, 1500] : [500, 1300, 1700, 2500]) {
        await page.waitForTimeout(wait);
        const q = await page.evaluate(read, ONWARD);
        if (q.longest.length > row.letters) [row.letters, row.longest] = [q.longest.length, q.longest];
        if (q.sentences > row.sentences) [row.sentences, row.card] = [q.sentences, q.card];
        row.drawn = Math.max(row.drawn, q.drawn.join('').length);
        onward = q.onward;
        if (onward.length) break;
      }
      if (shots && !screen) await page.screenshot({ path: join(shots, `${slug}${n ? `-${n + 1}` : ''}.png`) });
      if (!onward.length) break;
      row.cards++;
      await page.locator('button').nth(onward[0]).tap({ force: true });
    }
    const found = [row.letters > MOST && `${row.letters} letters: ${row.longest.slice(0, 44)}…`, row.sentences > 2 && `${row.sentences} sentences: ${row.card.slice(0, 44)}…`, row.drawn > MOST * 2 && `${row.drawn} letters on the canvas`, row.cards > 0 && `${row.cards} card(s) to close`].filter(Boolean);
    const [who, why] = READ_OUT[slug] ?? [];
    rows.push({ ...row, found, why: found.length && who?.test(name) ? why : '' });
    await page.context().close();
  }
  if (!list.length) rows.push({ slug, name: '(no button found)', letters: 0, sentences: 0, drawn: 0, cards: 0, found: ['no start button'], why: '' });
};
// A few games at a time: most of the time is waiting.
const queue = [...slugs];
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length) await one(queue.shift());
}));
rows.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
await browser.close();
server.close();

const wide = (t) => [...t].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 2 : 1), 0);
const pad = (t, n) => `${t}${' '.repeat(Math.max(1, n - wide(t)))}`;
console.log(`${pad('game', 22)}${pad('pressed', 24)}${pad('letters', 9)}${pad('sentences', 11)}${pad('canvas', 8)}${pad('cards', 7)}stands before the first move`);
for (const r of rows) console.log(`${pad(r.slug, 22)}${pad(r.name.slice(0, 11), 24)}${pad(String(r.letters), 9)}${pad(String(r.sentences), 11)}${pad(String(r.drawn), 8)}${pad(String(r.cards), 7)}${r.found.length ? `${r.why ? `(allowed: ${r.why}) ` : 'X '}${r.found.join(' | ')}` : ''}`);
const left = [...new Set(rows.filter((r) => r.found.length && !r.why).map((r) => r.slug))];
console.log(`\n${slugs.length} games, ${rows.length} buttons. ${left.length ? `Too much to read first: ${left.join(', ')}` : 'Every one of them goes straight into the game.'}`);
process.exitCode = left.length ? 1 : 0;
