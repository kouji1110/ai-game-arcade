/** 試遊のための、画面の係。 node scripts/play-driver.mjs <port> <写真の置き場所>（/open?url=// 試遊のための、画面の係。node driver.mjs <port> <dir>freeze=1、/tap?x=// 試遊のための、画面の係。node driver.mjs <port> <dir>y=// 試遊のための、画面の係。node driver.mjs <port> <dir>ms=、/drag?x0=// 試遊のための、画面の係。node driver.mjs <port> <dir>y0=// 試遊のための、画面の係。node driver.mjs <port> <dir>x1=// 試遊のための、画面の係。node driver.mjs <port> <dir>y1=// 試遊のための、画面の係。node driver.mjs <port> <dir>hold=// 試遊のための、画面の係。node driver.mjs <port> <dir>ms=、/move、/up、/wait?ms=、/scroll?y=）。freeze のときは、求められたぶんだけ時計が進む */
import http from 'node:http';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [port, dir] = process.argv.slice(2);
const b = await chromium.launch();
let c,
  p,
  n = 0,
  frozen = false;
const shot = async () => {
  const f = `${dir}/${port}-${String(++n).padStart(3, '0')}.png`;
  await p.screenshot({ path: f });
  return f;
};
http
  .createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x');
    const g = (k) => u.searchParams.get(k);
    let out = 'ok';
    try {
      const a = u.pathname;
      if (a == '/open') {
        await c?.close();
        c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
        p = await c.newPage();
        frozen = g('freeze') == '1';
        if (frozen) await p.clock.install();
        await p.goto(g('url'));
        frozen ? await p.clock.runFor(600) : await p.waitForTimeout(900);
        out = await shot();
      } else if (a == '/tap') {
        await p.touchscreen.tap(+g('x'), +g('y'));
        const w = +(g('ms') || 400);
        frozen ? await p.clock.runFor(w) : await p.waitForTimeout(w);
        out = (await shot()) + ' ' + p.url();
      } else if (a == '/drag') {
        await p.mouse.move(+g('x0'), +g('y0'));
        await p.mouse.down();
        const hold = +(g('hold') || 200);
        const mv = async () => {
          // dur: a finger that takes so many milliseconds for the way (without it the finger is there at once).
          const n = Math.round(+(g('dur') || 0) / 25);
          for (let i = 1; i <= n; i++) {
            await p.mouse.move(+g('x0') + ((+g('x1') - +g('x0')) * i) / n, +g('y0') + ((+g('y1') - +g('y0')) * i) / n);
            frozen ? await p.clock.runFor(25) : await p.waitForTimeout(25);
          }
          if (!n) await p.mouse.move(+g('x1'), +g('y1'), { steps: 4 });
          frozen ? await p.clock.runFor(hold) : await p.waitForTimeout(hold);
        };
        await mv();
        const f = await shot();
        if (g('keep') != '1') await p.mouse.up();
        const w = +(g('ms') || 300);
        if (g('keep') != '1') {
          frozen ? await p.clock.runFor(w) : await p.waitForTimeout(w);
        }
        out = f + ' then ' + (await shot());
      } else if (a == '/move') {
        await p.mouse.move(+g('x'), +g('y'), { steps: 3 });
        const w = +(g('ms') || 300);
        frozen ? await p.clock.runFor(w) : await p.waitForTimeout(w);
        out = await shot();
      } else if (a == '/up') {
        await p.mouse.up();
        const w = +(g('ms') || 300);
        frozen ? await p.clock.runFor(w) : await p.waitForTimeout(w);
        out = await shot();
      } else if (a == '/wait') {
        const w = +(g('ms') || 400);
        frozen ? await p.clock.runFor(w) : await p.waitForTimeout(w);
        out = await shot();
      } else if (a == '/scroll') {
        const y = g('y');
        await p.evaluate((y) => (y == 'end' ? scrollTo(0, document.body.scrollHeight) : scrollBy(0, +y)), y);
        await p.waitForTimeout(900);
        out = await shot();
      }
    } catch (e) {
      out = 'ERR ' + e.message.slice(0, 200);
    }
    r.end(out + '\n');
  })
  .listen(+port);
