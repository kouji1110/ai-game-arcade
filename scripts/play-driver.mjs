/**
 * 試遊のための、画面の係: node scripts/play-driver.mjs <port> <写真の置き場所>
 * /open?url=…[&freeze=1][&keep=1][&w=1440&h=900]（900より広いと、マウスのパソコン）  /tap?x=&y=[&ms=]  /drag?x0=&y0=&x1=&y1=[&hold=][&ms=]  /move  /up  /wait?ms=  /scroll?y=
 * /type?text=[&clear=1]（さいごに押した欄に入れる）  /copied（コピーされた文を返す）
 * freeze のときは、求められたぶんだけ時計が進む。keep なら、同じブラウザのまま（記録を残して）別のページをひらく。
 */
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
        if (g('keep') === '1' && p) {
          await p.goto('about:blank');
          await p.goto(g('url'));
          await p.waitForTimeout(900);
          r.end(await shot());
          return;
        }
        await c?.close();
        c = await b.newContext({ viewport: { width: +(g('w') ?? 390), height: +(g('h') ?? 844) }, hasTouch: !(g('w') > 900), isMobile: !(g('w') > 900), permissions: ['clipboard-read', 'clipboard-write'] });
        p = await c.newPage();
        frozen = g('freeze') == '1';
        if (frozen) await p.clock.install();
        await p.goto(g('url'));
        // install() alone lets the clock run on; pauseAt() really stops it.
        if (frozen) await p.clock.pauseAt(new Date(Date.now() + 1500));
        await p.waitForTimeout(frozen ? 100 : 900);
        out = await shot();
      } else if (a == '/tap') {
        await (p.viewportSize().width > 900 ? p.mouse.click(+g('x'), +g('y')) : p.touchscreen.tap(+g('x'), +g('y')));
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
      } else if (a == '/type') {
        // Into whatever was pressed last; clear=1 empties it first.
        if (g('clear') === '1') await p.keyboard.press('ControlOrMeta+a');
        await p.keyboard.insertText(g('text') ?? '');
        await p.waitForTimeout(600);
        out = await shot();
      } else if (a == '/copied') {
        out = await p.evaluate(() => navigator.clipboard.readText());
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
