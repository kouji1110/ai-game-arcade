#!/usr/bin/env node
// Usage: node scripts/play-thumbs.mjs [slug ...]     (then: node scripts/pics.mjs)
// The list picture (thumbnail.jpg, 1280x800) of the games whose board says more than a crop of their poster: the game
// is opened, played to a good moment and photographed. Always on the same past day, so that no puzzle still to come is
// given away and the picture stays the same. After changing how such a game looks, make its picture again and look at
// it 160 pixels wide: that is how it stands beside the others.
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright');
const DAY = '2026-12-20';
const PLAY = 'public/play';

/** Turns and presses that several games share. */
const presses = async (p, selector, wait = 60) => { await p.click(selector); await p.waitForTimeout(wait); };
const keys = async (p, list, wait = 40) => { for (const k of list) { await p.keyboard.press(k); await p.waitForTimeout(wait); } };

/**
 * size: the window. save: what the browser remembers already. play: up to the moment. frame: what has to be in the
 * picture (all boxes together), grown by `pad` (parts of its width) to 16:10; `cover` cuts into it instead, `zoom` of its
 * width. `at` moves the frame (parts of its own size). hide: what is not wanted in it. plus: seconds after ten o'clock,
 * where the time chooses the puzzle.
 */
const GAMES = {
  'kitta-hito': {
    size: [390, 700], save: { 'kitta-hito:save': '{"best":[],"day":{},"more":0,"rules":true,"mute":true}' }, frame: ['#cake'], cover: true,
    async play(p) {
      await p.evaluate(() => localStorage.setItem('kitta-hito:save', JSON.stringify({ best: Array(26).fill(400), day: {}, more: 0, rules: true, mute: true })));
      await p.reload();
      await presses(p, '#goList');
      await presses(p, '[data-stage="17"]', 600);
      const cuts = await p.evaluate(async () => (await import('./cakes.js')).STAGES[17].cuts);
      for (const [n, [angle, d]] of cuts.slice(0, 2).entries()) {
        const q = await p.evaluate(([a, d]) => { const r = (a * Math.PI) / 180; const h = Math.sqrt(174 ** 2 - d * d) * 0.9; const m = document.getElementById('cake').getScreenCTM(); return [-h, h].map((t) => { const z = new DOMPoint(-Math.sin(r) * d + Math.cos(r) * t, Math.cos(r) * d + Math.sin(r) * t).matrixTransform(m); return [z.x, z.y]; }); }, [angle, d]);
        await p.mouse.move(...q[0]);
        await p.mouse.down();
        await p.mouse.move(...q[1], { steps: 6 });
        await p.mouse.up();
        if (!n) await presses(p, '#cut', 500);
      }
      await p.waitForTimeout(200);
    },
  },
  sekigae: {
    size: [390, 844], save: { 'sekigae:seen': '1', 'sekigae:sound': '0' }, frame: ['.seat'], pad: 0.02, hide: '.board, .bar > *, #tray',
    async play(p) {
      await presses(p, '#goDaily', 400);
      const sol = await p.evaluate((d) => { const L = window.SekigaeLogic; const base = L.hash32(parseInt(d.replace(/-/g, ''), 10)); const n = L.TIERS[2].R * L.TIERS[2].C; return L.generate(L.hash32(base + 7919) >>> 0, 2, L.makeRoster(base).slice(0, n).map((s) => s.glasses)).solution; }, DAY);
      for (let s = 0; s < sol.length - 1; s++) { await presses(p, `#tray [data-s="${s}"]`); await presses(p, `.seat[data-seat="${sol[s]}"]`); }
    },
  },
  otsuri: {
    size: [390, 640], save: { 'otsuri:sound': 'false', 'otsuri:rules': '1' }, frame: ['#reg', '#tray'], cover: true, hide: '#traybox > .head > *',
    async play(p) {
      await presses(p, '#b-daily', 500);
      for (const n of [0, 1]) {
        const pay = await p.evaluate(([d, k]) => window.OtsuriLogic.dailyPuzzle(d, k).answer, [DAY, n]);
        for (let i = 0; i < pay.length; i++) for (let k = 0; k < pay[i]; k++) await presses(p, `.pile[data-i="${i}"]`);
        if (n) break;
        await presses(p, '#b-pay');
        await p.waitForSelector('#b-next', { state: 'visible' });
        await presses(p, '#b-next', 700);
      }
      await p.waitForTimeout(500);
    },
  },
  'hinata-neko': {
    size: [390, 844], save: { 'hinata-neko:sound': 'off', 'hinata-neko:rules': '1' }, frame: ['#board'], cover: true, at: [0, 0],
    async play(p) {
      await presses(p, '#goDaily', 500);
      const z = await p.evaluate(async (d) => { const { n, solution } = (await import('./logic.js')).dailyPuzzle(d, 0); return { n, solution }; }, DAY);
      for (const i of z.solution.slice(0, -1)) {
        const q = await p.evaluate(([n, k]) => { const t = new DOMPoint((k % n) * 40 + 20, Math.floor(k / n) * 40 + 20).matrixTransform(document.getElementById('board').getScreenCTM()); return [t.x, t.y]; }, [z.n, i]);
        for (let k = 0; k < 2; k++) { await p.mouse.click(...q); await p.waitForTimeout(40); }
      }
      await p.waitForTimeout(400);
    },
  },
  'kousui-kakuritsu': {
    size: [390, 844], save: { 'kousui-kakuritsu:sound': 'off', 'kousui-kakuritsu:hist': '{"50":[4,2]}' }, frame: ['#umbrella'], pad: 0, hide: '.evening, #scene, #signs, .bar, #lead',
    async play(p) { await presses(p, '#goDaily', 400); await keys(p, ['3'], 600); },
  },
  kairanban: {
    size: [390, 844], save: { 'kairanban:sound': 'false', 'kairanban:rules': '1', 'kairanban:best': '14', 'kairanban:seen': '["wall","chatty","slope","absent","early"]' }, frame: ['#board'], cover: true, zoom: 0.97, at: [0, 0.03],
    async play(p) {
      await presses(p, '#btnDaily', 600);
      const { s, c } = await p.evaluate((d) => { const G = globalThis.KairanLogic; const spec = G.dailySpecs(d)[0]; return { s: G.generate(spec, G.hashSeed(`kairanban-daily-${d}-0`)).solution, c: spec.cols }; }, DAY);
      const way = s.slice(1).map((v, i) => ({ 1: 'ArrowRight', '-1': 'ArrowLeft', [c]: 'ArrowDown', [-c]: 'ArrowUp' })[v - s[i]]);
      await keys(p, way.slice(0, Math.floor(way.length * 0.72)));
      await p.waitForTimeout(400);
    },
  },
  'mannaka-no-ji': {
    size: [1000, 700], save: { 'mannaka-no-ji:sound': '0', 'mannaka-no-ji:rules': '1' }, frame: ['#cross'], cover: true, zoom: 1.42, hide: '#tiles, #info',
    async play(p) { await presses(p, '#bDaily', 1500); },
  },
  'jubako-zume': {
    size: [390, 844], save: { 'jubako-zume:sound': '0', 'jubako-zume:rules': '1' }, clip: () => ({ box: [GX - 7, GY - 7, PITCH * 4 + 9, PITCH * 4 + 9].map((v, i) => (v * scale + [offsetX, offsetY, 0, 0][i]) / devicePixelRatio) }), cover: true, zoom: 0.77, at: [-0.145, -0.02],
    async play(p) {
      await presses(p, '#goFree', 900);
      await p.evaluate(() => { const put = [[8, 1], [5, 0], [2, 3], [9, 2], [3, 2], [7, 3], [4, 1], [6, 0], [1, 3], [9, 1], [8, 0], [5, 2], [2, 0], [4, 2], [7, 1], [6, 3]]; put.forEach(([n, s], i) => { board[i] = { n, s }; }); });
      await p.waitForTimeout(400);
    },
  },
  daiya: {
    size: [390, 844], save: { 'daiya:sound': '0', 'daiya:rules': '1', 'daiya:best': '8' }, plus: 21, frame: ['#svg'], cover: true, zoom: 0.92, at: [-0.05, 0.04], hide: '.sheet',
    async play(p) {
      await presses(p, '#goEndless', 700);
      await p.evaluate(() => { const c = __daiya.cur; const s = c.puzzle.solution; const z = s.length - 1; for (let k = 1; k < z; k++) c.starts[k] = s[k]; c.sel = z; c.starts[z] = s[z] ? s[z] - 1 : 1; });
      await keys(p, [await p.evaluate(() => { const c = __daiya.cur; const z = c.starts.length - 1; return c.puzzle.solution[z] ? 'ArrowRight' : 'ArrowLeft'; })], 3200);
    },
  },
  'nagashi-somen': {
    size: [390, 844], save: { 'nagashi-somen:sound': '0' }, frame: ['#board'], cover: true, at: [0, 0.22], hide: '.sheet, #guide',
    async play(p) {
      await presses(p, '#goDaily', 700);
      for (let k = 0; k < 2; k++) await presses(p, '#board .jn', 120);
      await p.waitForTimeout(700);
    },
  },
  oshiire: {
    size: [390, 844], save: { 'oshiire:sound': 'false', 'oshiire:rules': '1', 'oshiire:best': '8', 'oshiire:level': '6' }, clip: () => ({ box: [L.left - 16, L.top - 16, L.iw + 32, L.ih + 32].map((v, i) => (v * scale + [offsetX, offsetY, 0, 0][i]) / devicePixelRatio) }), cover: true,
    async play(p) {
      await p.evaluate(() => startCode(6, 3021));
      await p.waitForTimeout(500);
      const n = await p.evaluate(() => tray.length);
      for (let i = 0; i < n - 1; i++) { await p.evaluate(() => { const m = G.solve(board, tray.map((id) => ({ id, shape: shapes[id] })))[0]; sel = m.id; shapes[m.id] = m.shape; cursorX = m.x; drop(); }); await p.waitForTimeout(180); }
      await p.waitForTimeout(400);
    },
  },
  ichijiya: {
    size: [1180, 760], save: { 'ichijiya:save': '{"first":true,"sold":[2,1,221],"best":[1,1,0],"daily":{},"mute":true}' }, frame: ['#shelf .pic', '#shelf .kana'], pad: 0.04,
    async play(p) { await presses(p, '#levels button:nth-child(3)', 800); await presses(p, '[data-at="20"]', 700); },
  },
  'hitori-osouji': {
    size: [390, 844], save: { 'hitori-osouji:save': '{"best":{"0":2},"sound":false}' }, frame: ['#board'], cover: true, zoom: 0.86, at: [-0.08, -0.06],
    async play(p) {
      await presses(p, '#goRooms');
      const { i, a } = await p.evaluate(async () => { const { ROOMS } = await import('./rooms.js'); const n = ROOMS.findIndex((r) => r.need === 3); return { i: n, a: ROOMS[n].answer }; });
      await p.locator('#roomGrid button').nth(i).click();
      const K = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight', W: 'Space' };
      for (const take of a.slice(0, -1)) { await keys(p, [...take].map((x) => K[x]), 210); await presses(p, '#next', 1700); await p.locator('#choice button').first().click(); await p.waitForTimeout(400); }
      await keys(p, [...a.at(-1)].map((x) => K[x]), 210);
      await p.waitForTimeout(300);
    },
  },
  'muzai-no-houga': {
    size: [390, 844], save: { 'muzai-no-houga:sound': 'false' }, frame: ['.shoji'], cover: true, at: [0, -0.04],
    async play(p) {
      await presses(p, '#sample', 300);
      for (let k = 0; k < 3; k++) await presses(p, '#view [data-act="next"]', 300);
      await p.waitForTimeout(1400);
    },
  },
  'yofuke-oden': {
    size: [390, 844], save: { 'yofuke-oden:muted': 'true', 'yofuke-oden:rules': '1', 'yofuke-oden:todo': '[]' }, clip: () => ({ box: [0, COUNTER_Y - 152, 600, 375].map((v) => (v * scale) / devicePixelRatio) }), cover: true,
    async play(p) {
      await presses(p, '#goPlay', 300);
      await p.evaluate(() => {
        for (const [seat, id, k] of [[0, 'mieko', 'atsuage'], [1, 'yama', 'tamago'], [2, 'toki', 'daikon']]) S.seats[seat] = { ...makeRegular(S, { id, wish: [] }), plated: [{ k, peak: true }] };
        S.pot = [['konnyaku', 4], ['daikon', 5], ['chikuwa', 2]].map(([k, sim], i) => ({ k, sim, id: 500 + i })).concat(Array(6).fill(null));
      });
      await p.waitForTimeout(3600);
    },
  },
  'ganjitsu-ichimai': {
    size: [390, 844], save: { 'ganjitsu-ichimai:sound': 'false', 'ganjitsu-ichimai:rules': 'true' }, frame: ['#frame'], cover: true, at: [0, 0.06],
    async play(p) {
      await p.evaluate(() => { let s = 11; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
      await presses(p, '#start', 300);
      for (let k = 0; k < 8; k++) { await p.waitForTimeout(400); await p.locator('#shutter').dispatchEvent('pointerdown'); await p.waitForFunction(() => !document.getElementById('next').disabled); await p.click('#next'); }
      await p.waitForTimeout(300);
      await p.click('#call'); await p.waitForTimeout(500); await p.click('#call'); await p.waitForTimeout(1150);
    },
  },
  'yoyaku-gomei': {
    size: [390, 844], save: { 'yoyaku-gomei:sound': 'false', 'yoyaku-gomei:want': '"human"' }, frame: ['.faces', '.stage'], cover: true, hide: '.fact, .yubi, .bar',
    async play(p) {
      await p.evaluate(() => { let s = 23; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
      await presses(p, '#start', 300);
      for (let k = 0; k < 12; k++) {
        if (await p.evaluate(() => document.querySelector('.faces .now span')?.textContent === 'マチ')) break;
        if (await p.locator('#sheet:not([hidden]) [data-b]').count()) await p.locator('#card [data-b]').first().click();
        else await p.locator('#view .foot .go:not(:disabled)').last().click();
        await p.waitForTimeout(160);
      }
      await p.addStyleTag({ content: '.faces { padding-top: 10px !important } .stage { flex: 0 0 132px !important } #view .stage > svg { height: 172px !important }' });
      await p.waitForTimeout(400);
    },
  },
  'kidoku-tsukezu': {
    size: [800, 500], save: { 'kidoku-tsukezu:mute': '1', 'kidoku-tsukezu:rules': '1', 'kidoku-tsukezu:best': '3' }, frame: ['#stage'], cover: true, zoom: 0.65, at: [0, 0.14], hide: '#dock, #status, #mute, .more',
    async play(p) {
      await presses(p, '#goPlay', 200);
      await presses(p, '#premise .go', 150);
      for (let k = 0; k < 3; k++) { await p.mouse.click(400, 20); await p.waitForTimeout(150); }
      await p.waitForTimeout(300);
    },
  },
};

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  try {
    const body = readFileSync(join('public', path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const site = `http://127.0.0.1:${server.address().port}/play`;
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const queue = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(GAMES);

async function shoot(slug) {
  const g = GAMES[slug];
  if (!g) throw new Error(`${slug}: no recipe in this script (scripts/poster-thumbs.mjs crops the poster instead)`);
  const context = await browser.newContext({ viewport: { width: g.size[0], height: g.size[1] }, deviceScaleFactor: 4, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error(slug, e.message));
  await page.clock.setFixedTime(new Date(Date.parse(`${DAY}T10:00:00+09:00`) + (g.plus ?? 0) * 1000));
  await page.addInitScript((save) => { for (const [k, v] of Object.entries(save)) localStorage.getItem(k) ?? localStorage.setItem(k, v); }, g.save);
  await page.goto(`${site}/${slug}/`);
  await page.evaluate(() => document.fonts.ready);
  await g.play(page);
  if (g.hide) await page.addStyleTag({ content: `${g.hide} { display: none !important }` });
  const boxes = g.clip ? [(await page.evaluate(g.clip)).box] : await page.evaluate((list) => list.flatMap((s) => [...document.querySelectorAll(s)]).map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.x, r.y, r.width, r.height]), g.frame);
  const [x0, y0] = [0, 1].map((k) => Math.min(...boxes.map((b) => b[k])));
  const [x1, y1] = [0, 1].map((k) => Math.max(...boxes.map((b) => b[k] + b[k + 2])));
  const pad = (g.pad ?? 0) * (x1 - x0);
  const [w0, h0] = [x1 - x0 + pad * 2, y1 - y0 + pad * 2];
  const w = (g.zoom ?? 1) * Math.min(g.size[0], g.cover ? Math.min(w0, h0 * 1.6) : Math.max(w0, h0 * 1.6));
  const h = w / 1.6;
  const place = (mid, len, room, move) => Math.max(0, Math.min(room - len, mid - len / 2 + move * len));
  const clip = { x: place((x0 + x1) / 2, w, g.size[0], g.at?.[0] ?? 0), y: place((y0 + y1) / 2, h, g.size[1], g.at?.[1] ?? 0), width: w, height: h };
  const shot = await page.screenshot({ clip });
  const file = join(PLAY, slug, 'thumbnail.jpg');
  writeFileSync(file, await sharp(shot).resize(1280, 800, { fit: 'cover' }).jpeg({ quality: 86, mozjpeg: true }).toBuffer());
  await context.close();
  console.log(`${slug}: thumbnail.jpg`);
}
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) {
    const slug = queue.shift();
    await shoot(slug).catch((e) => { console.error(`${slug}: ${e.message.split('\n')[0]}`); process.exitCode = 1; });
  }
}));
await browser.close();
server.close();
