// The cover of 図鑑「時間」 (public/zukan/jikan.jpg) and its share card: one garden in strips, each of another speed.
// Usage: with the site running: OG_SITE=http://localhost:3000 node scripts/jikan-thumbs.mjs, then node scripts/pics.mjs
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const site = process.env.OG_SITE ?? 'http://localhost:3000';
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});

const ORDER = ['hikari', 'inazuma', 'oto', 'shizuku', 'kaki', 'ima', 'katatsumuri', 'hinata', 'takenoko', 'kisetsu', 'isshou', 'mori', 'hokkyokusei', 'yama', 'umi'];
/** The garden alone at one level, w x h, after `wait` ms. */
async function garden(id, w, h, wait) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${site}/zukan/jikan/#${id}`);
  await page.addStyleTag({ content: `.jk.is-on .jk-stage{position:fixed!important;inset:0!important;height:100vh!important;z-index:99999}.jk.is-on .jk-words{height:34px!important}.jk-words>*,.jk-head,astro-dev-toolbar{display:none!important}` });
  // The stage has another size now, so the level stands at another place of the page.
  await page.evaluate((n) => {
    window.dispatchEvent(new Event('resize'));
    const root = document.querySelector('[data-jikan]');
    scrollTo({ top: root.getBoundingClientRect().top + scrollY + n * Math.round(innerHeight * 0.72), behavior: 'instant' });
  }, ORDER.indexOf(id));
  await page.waitForTimeout(wait);
  const shot = `data:image/png;base64,${(await page.screenshot()).toString('base64')}`;
  await page.close();
  return shot;
}
async function strips(w, h, list, path, title = '') {
  const shots = await Promise.all(list.map(([id, , wait]) => garden(id, w, h, wait)));
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  let from = 0;
  const cut = list.map(([, to], i) => { const s = `<i style="left:${from}px;width:${to - from}px;background:url(${shots[i]}) -${from}px 0"></i>`; from = to; return s; });
  await page.setContent(`<style>body{margin:0;overflow:hidden;font-family:'Noto Sans JP','Noto Sans CJK JP',sans-serif}i{position:absolute;top:0;height:100%;box-shadow:inset 3px 0 #fff}i:first-of-type{box-shadow:none}b{position:absolute;left:0;right:0;bottom:0;padding:16px 40px 20px;background:#2b1f1c;color:#fff;font-size:46px;font-weight:900;line-height:1.3}small{display:block;font-size:27px;font-weight:700}</style>${cut.join('')}${title}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path, ...(path.endsWith('.jpg') ? { type: 'jpeg', quality: 88 } : {}) });
  await page.close();
}
await Promise.all([
  strips(960, 960, [['kisetsu', 162, 10200], ['ima', 372, 2000], ['umi', 520, 9000], ['isshou', 800, 6500], ['hikari', 960, 5200]], 'public/zukan/jikan.jpg'),
  strips(1200, 630, [['kisetsu', 388, 10200], ['ima', 530, 2000], ['umi', 650, 9000], ['isshou', 900, 6500], ['hikari', 1200, 5200]], 'public/og/pages/zukan-jikan.png', '<b>同じ庭を、ちがう1秒で見る。<small>1億分の1秒から1億年まで、15とおりの速さ</small></b>'),
]);
await browser.close();
