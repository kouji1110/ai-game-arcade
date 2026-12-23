/**
 * 「校庭の雪合戦」のサムネイル（1280×800）。 node scripts/yukigassen-thumb.mjs [種]
 * 3試合めを本当に進めて、投げた瞬間をうつす。サイトを動かしておく（OG_SITE、なければ http://localhost:4321）。
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:4321';
const seed = Number(process.argv[2] ?? 4);
const out = process.argv[3] ?? new URL('../public/play/kotei-yukigassen/thumbnail.jpg', import.meta.url);
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1700, height: 1062 } });
await page.goto(`${site}/play/kotei-yukigassen/index.html`);
// 指の案内を出さない
await page.evaluate(() => localStorage.setItem('kotei-yukigassen:yard', JSON.stringify({ threw: true, gave: true, games: [] })));
await page.reload();
const url = await page.evaluate(async (from) => {
  const { canThrow, grab, plan, toss } = await import('./logic.js');
  const y = globalThis.yuki;
  y.start(2, from);
  const go = (n) => {
    for (let i = 0; i < n; i++) y.tick(1 / 60, true);
  };
  go(100);
  const { w } = y.state();
  const foe = w.foes[0];
  let n = 0;
  for (let i = 0; i < 4000 && !w.over; i++) {
    go(1);
    if (!canThrow(w, w.me) || w.balls.length) continue;
    // 3つ当てて、2つはずす
    const p = plan(w, w.me, foe, n % 2 === 0);
    if (!p) continue;
    if (foe.hits >= 3 && foe.stand) {
      grab(w, w.me);
      w.me.stand = true;
      go(26);
      toss(w, w.me, p.dx, p.dy, p.v);
      go(13);
      break;
    }
    if (foe.hits < 3) toss(w, w.me, p.dx, p.dy, p.v * (n++ % 3 === 1 ? 0.88 : 1));
  }
  y.tick(0.001);
  const { V } = y.state();
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  cv.getContext('2d').drawImage(document.getElementById('yard'), V.w / 2 - 640, V.land - 742, 1280, 800, 0, 0, 1280, 800);
  return cv.toDataURL('image/jpeg', 0.88);
}, seed);
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
