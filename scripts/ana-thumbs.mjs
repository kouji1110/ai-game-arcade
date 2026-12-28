// The cover of 図鑑「穴」 (public/zukan/ana.jpg), its share card and its picture on /nanpun/: one hole, a slice of ground from each of several pictures.
// Usage: node scripts/ts.mjs scripts/ana-thumbs.mjs, then node scripts/pics.mjs
import { createRequire } from 'node:module';
import { drawHole } from '../src/lib/zukan/ana-art.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const IDS = ['goen', 'umi', 'hitomi', 'renkon', 'm87', 'cd', 'cap', 'darvaza'];
/** `side`: how wide a whole picture is; `x`, `y`: where the hole stands. */
async function wheel(w, h, x, y, side, path, more = '') {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const far = side;
  const corner = (k) => { const a = ((k / IDS.length) * 360 - 112) * (Math.PI / 180); return `${side / 2 + Math.cos(a) * far}px ${side / 2 + Math.sin(a) * far}px`; };
  const cuts = IDS.map((id, i) => `<i style="clip-path:polygon(50% 50%,${corner(i - 0.01)},${corner(i + 1.01)})">${drawHole(id)}</i>`).join('');
  await page.setContent(`<style>body{margin:0;overflow:hidden;background:#000;font-family:'Noto Sans JP','Noto Sans CJK JP',sans-serif}i{position:absolute;left:${x - side / 2}px;top:${y - side / 2}px;width:${side}px;height:${side}px}svg{width:100%;height:100%}u{position:absolute;left:${x - side / 16}px;top:${y - side / 16}px;width:${side / 8}px;height:${side / 8}px;border-radius:50%;background:#000}b{position:absolute;left:0;right:0;bottom:0;padding:16px 40px 20px;background:#000;color:#fff;font-size:46px;font-weight:900;line-height:1.3}small{display:block;font-size:27px;font-weight:700}</style>${cuts}<u></u>${more}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path, ...(path.endsWith('.jpg') ? { type: 'jpeg', quality: 88 } : {}) });
  await page.close();
}
await Promise.all([
  wheel(960, 960, 480, 480, 1400, 'public/zukan/ana.jpg'),
  wheel(1200, 630, 600, 250, 1500, 'public/og/pages/zukan-ana.png', '<b>この穴だけは、動きません。<small>五円玉から、世界一深い穴まで。図鑑「穴」</small></b>'),
]);
await browser.close();
