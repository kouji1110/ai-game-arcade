/**
 * 「校庭の雪合戦」のサムネイル（1280×800）。 node scripts/yukigassen-thumb.mjs [種]
 * 「五年の三人」を本当に進めて、雪玉が飛んでいる瞬間をうつす。サイトを動かしておく（OG_SITE、なければ http://localhost:4321）。
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:4321';
const seed = Number(process.argv[2] ?? 4);
const out = process.argv[3] ?? fileURLToPath(new URL('../public/play/kotei-yukigassen/thumbnail.jpg', import.meta.url));
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 800, height: 720 }, deviceScaleFactor: 1.6 });
await page.goto(`${site}/play/kotei-yukigassen/index.html`);
await page.evaluate(() => localStorage.setItem('kotei-yukigassen:yard', JSON.stringify({ threw: true, games: [] })));
await page.reload();
await page.addStyleTag({ content: '#play { display: none !important; }' });
await page.evaluate(async (from) => {
  const { canThrow, plan, toss, RISE } = await import('./logic.js');
  const y = globalThis.yuki;
  y.start(3, from);
  const go = (n) => {
    for (let i = 0; i < n; i++) y.tick(1 / 60, true);
  };
  go(100);
  const { w } = y.state();
  for (let i = 0; i < 6000 && !w.over; i++) {
    go(1);
    const foe = w.foes.find((k) => !k.out && k.mode === 'aim' && k.up > 0.95 && k.t > 0.9);
    if (!foe || !canThrow(w, w.me) || w.balls.length) continue;
    const p = plan(w, w.me, foe, false, [RISE]);
    if (!p) continue;
    const last = w.foes.reduce((a, k) => a + k.hits, 0) >= 3;
    toss(w, w.me, p.yaw, RISE, p.v);
    if (last) {
      go(15);
      break;
    }
  }
  globalThis.requestAnimationFrame = () => 0;
  y.tick(0.001);
}, seed);
await page.screenshot({ path: out, clip: { x: 0, y: 110, width: 800, height: 500 }, type: 'jpeg', quality: 88 });
await browser.close();
