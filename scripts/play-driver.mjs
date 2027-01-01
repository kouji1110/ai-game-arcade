/**
 * 試遊のための、画面の係: node scripts/play-driver.mjs <port> <写真の置き場所>
 * /open?url=…[&freeze=1][&keep=1][&w=1440&h=900]（900より広いと、マウスのパソコン）  /tap?x=&y=[&ms=]  /drag?x0=&y0=&x1=&y1=[&hold=][&ms=][&keep=1]（hold は、はなすまでのミリ秒。keep=1 で、つけたまま）  /move  /up  /wait?ms=  /scroll?y=
 * /path?s=x,y,ms;x,y,ms;…[&keep=1]（指をつけたまま、つぎつぎに動かす。ms はその点まで行く時間）
 * /type?text=[&clear=1]（さいごに押した欄に入れる）  /copied（コピーされた文を返す）
 * /beat?x=&y=&s=押す,はなす;押す,はなす;…（ミリ秒。押しつづける長さで遊ぶゲームに。/tap の ms は、押したあとに待つ時間で、押す長さではない）
 * freeze のときは、求められたぶんだけ時計が進む（CSS で動く絵も、いっしょに止まる）。keep なら、同じブラウザのまま（記録を残して）別のページをひらく。
 * /key?k=Space[&ms=]（キーを1つ押す。1・Enter・Tab など）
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
/** On a phone a real touch (until 2026-12-25 it was a mouse there too, and games that tell the two apart behaved wrongly). */
let cdp;
let at = null;
let held = false;
const finger = {
  touch: () => p.viewportSize().width <= 900,
  send: (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: at.x, y: at.y }] }),
  async move(x, y, o) {
    if (!finger.touch()) return p.mouse.move(x, y, o);
    const [from, n] = [at ?? { x, y }, held ? (o?.steps ?? 1) : 1];
    for (let i = 1; i <= n; i++) {
      at = { x: from.x + ((x - from.x) * i) / n, y: from.y + ((y - from.y) * i) / n };
      if (held) await finger.send('touchMove');
    }
  },
  async down() {
    if (!finger.touch()) return p.mouse.down();
    held = true;
    await finger.send('touchStart');
  },
  async up() {
    if (!finger.touch()) return p.mouse.up();
    if (held) await finger.send('touchEnd');
    held = false;
  },
};
/** A frozen clock stops scripts only: what CSS moves would run on between two requests, so it is held and carried along here. */
const carry = (ms) =>
  p.evaluate((ms) => {
    for (const a of document.getAnimations()) {
      const known = a.held;
      a.held = true;
      if (!known) a.pause();
      const end = a.effect?.getComputedTiming().endTime ?? 0;
      const at = Number(a.currentTime ?? 0) + (known ? ms : 0);
      if (at >= end) a.finish();
      else a.currentTime = at;
    }
  }, ms);
const pass = async (ms) => {
  await carry(0);
  for (let left = ms; left > 0; left -= 100) {
    const step = Math.min(100, left);
    await p.clock.runFor(step);
    await carry(step);
  }
};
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
        cdp = await c.newCDPSession(p);
        held = false;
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
        frozen ? await pass(w) : await p.waitForTimeout(w);
        out = (await shot()) + ' ' + p.url();
      } else if (a == '/beat') {
        // One button held and let go in turn: s=on,off;on,off;… in ms. /tap only touches: its ms is the wait after it.
        for (const [on, off] of (g('s') ?? '').split(';').filter(Boolean).map((t) => t.split(',').map(Number))) {
          await finger.move(+g('x'), +g('y'));
          await finger.down();
          frozen ? await pass(on) : await p.waitForTimeout(on);
          await finger.up();
          if (off) frozen ? await pass(off) : await p.waitForTimeout(off);
        }
        out = await shot();
      } else if (a == '/drag') {
        await finger.move(+g('x0'), +g('y0'));
        await finger.down();
        const hold = +(g('hold') || 200);
        const mv = async () => {
          // dur: a finger that takes so many milliseconds for the way (without it the finger is there at once).
          const n = Math.round(+(g('dur') || 0) / 25);
          for (let i = 1; i <= n; i++) {
            await finger.move(+g('x0') + ((+g('x1') - +g('x0')) * i) / n, +g('y0') + ((+g('y1') - +g('y0')) * i) / n);
            frozen ? await pass(25) : await p.waitForTimeout(25);
          }
          if (!n) await finger.move(+g('x1'), +g('y1'), { steps: 4 });
          frozen ? await pass(hold) : await p.waitForTimeout(hold);
        };
        await mv();
        const f = await shot();
        if (g('keep') != '1') await finger.up();
        const w = +(g('ms') || 300);
        if (g('keep') != '1') {
          frozen ? await pass(w) : await p.waitForTimeout(w);
        }
        out = f + ' then ' + (await shot());
      } else if (a == '/move') {
        await finger.move(+g('x'), +g('y'), { steps: 3 });
        const w = +(g('ms') || 300);
        frozen ? await pass(w) : await p.waitForTimeout(w);
        out = await shot();
      } else if (a == '/path') {
        // One finger (or the mouse) through many points: s=x,y,ms;x,y,ms;… (ms = how long the way to that point takes; the first is where it goes down)
        const pts = (g('s') ?? '').split(';').filter(Boolean).map((t) => t.split(',').map(Number));
        let [x, y] = pts[0];
        await finger.move(x, y);
        await finger.down();
        for (const [nx, ny, ms = 100] of pts.slice(1)) {
          const n = Math.max(1, Math.round(ms / 25));
          for (let i = 1; i <= n; i++) {
            await finger.move(x + ((nx - x) * i) / n, y + ((ny - y) * i) / n);
            frozen ? await pass(ms / n) : await p.waitForTimeout(ms / n);
          }
          [x, y] = [nx, ny];
        }
        out = await shot();
        if (g('keep') != '1') await finger.up();
      } else if (a == '/up') {
        await finger.up();
        const w = +(g('ms') || 300);
        frozen ? await pass(w) : await p.waitForTimeout(w);
        out = await shot();
      } else if (a == '/wait') {
        const w = +(g('ms') || 400);
        frozen ? await pass(w) : await p.waitForTimeout(w);
        out = await shot();
      } else if (a == '/type') {
        // Into whatever was pressed last; clear=1 empties it first.
        if (g('clear') === '1') await p.keyboard.press('ControlOrMeta+a');
        await p.keyboard.insertText(g('text') ?? '');
        await p.waitForTimeout(600);
        out = await shot();
      } else if (a == '/key') {
        await p.keyboard.press(g('k') ?? 'Space');
        const w = +(g('ms') || 400);
        frozen ? await pass(w) : await p.waitForTimeout(w);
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
