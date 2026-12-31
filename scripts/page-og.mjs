#!/usr/bin/env node
// Usage: npm run build && npm start, then: node scripts/page-og.mjs [/lives/toma-kautu/ ...]
// Link-preview cards (1200x630) for pages without a picture of their own: the people of
// 「いくつもの一生」, the mysteries, the tools, and the log. BaseLayout uses public/og/pages/<name>.png by itself
// when the file is there (pageOgFile in src/lib/paths.ts), so a page without one still works.
// Needs Playwright with Chromium. OG_SITE=http://localhost:3000 is where the site is running.
import { SITE_NAME } from '../src/lib/site.ts';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { printSheets } from './lib/sheets.mjs';
import { TANPEN, tanpenId } from '../src/lib/tanpen.ts';
import { THINGS } from '../src/lib/shitteiru/things.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'og', 'pages');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const names = (dir, ext) => readdirSync(join(root, dir)).filter((f) => f.endsWith(ext) && !f.startsWith('index')).map((f) => f.slice(0, -ext.length));

const all = [
  ...names('src/content/lives', '.md').map((s) => `/lives/${s}/`),
  ...names('src/pages/tools', '.astro').map((s) => `/tools/${s}/`),
  ...names('src/data/uso', '.ts').map((s) => `/mysteries/uso/${s}/`),
  '/mysteries/toda/',
  ...names('src/content/mysteries', '.md').map((s) => `/mysteries/${s}/`),
  '/lab/',
  '/zukan/',
  '/zukan/uchuu/',
  '/zukan/mikuro/',
  '/zukan/musubi/',
  '/damashie/',
  ...names('src/pages/lab', '.astro').map((s) => `/lab/${s}/`),
  '/machi/',
  '/machi/dekiru-made/',
  '/machi/bus/',
  '/machi/kanransha/',
  '/machi/kanransha/mawasu/',
  '/games/',
  // `/games/banzuke/`: scripts/banzuke-og.mjs
  '/kodomo/',
  '/tools/',
  '/gallery/',
  '/mysteries/',
  '/stories/',
  '/stories/hon/',
  '/lives/',
  '/lives/futari/',
  '/lives/tanpen/',
  '/lives/shitteiru/',
  '/lives/onaidoshi/',
  ...TANPEN.map((t) => `/lives/tanpen/${tanpenId(t)}/`),
  '/about/',
  '/sagasu/',
  '/nanpun/',
  '/shinbun/',
  '/shinbun/gougai/',
  '/stories/tokuni-nashi/kakushigoto/',
  '/bangumi/',
  '/kane/',
  '/nikki/',
  '/radio/',
  '/radio/tsuzuki/',
  '/radio/kasa/',
  '/radio/hako/',
  '/radio/hanbun/',
  '/radio/ongakukai/',
  '/log/',
  '/log/mistakes/',
  '/log/mae-ato/',
];
const wanted = process.argv.slice(2);
const paths = wanted.length ? wanted : all;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Lines turn only between words, as in the films (phrases in src/lib/film/engine.ts). */
const words = (s) => s.split(/(?<=[、。！？」])(?![」、。])|(?<=[ぁ-ん])(?=[一-龥々ァ-ヴ「0-9])/u).map((w) => `<i>${esc(w)}</i>`).join('');
const base = `html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fff;color:#0f1014;
  font-family:"M PLUS 1 Display","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP",sans-serif}
  *{box-sizing:border-box} p,h1{margin:0} i{font-style:normal;display:inline-block}
  .site{display:flex;align-items:center;gap:14px;font-weight:800;font-size:25px}
  .site b{display:grid;place-items:center;width:46px;height:46px;border-radius:12px;background:#ffe500;color:#0f1014;font-size:20px}`;
const mark = `<p class="site"><b>AI</b>${SITE_NAME}</p>`;

/** A person: the year they were born, as large as it goes, on their own colour. */
const personCard = (d) => `<style>${base}
  img{position:absolute;left:0;top:0;width:473px;height:630px;object-fit:cover}
  .card{position:absolute;inset:0 0 0 473px;padding:56px 56px 50px;background:oklch(0.955 0.035 ${d.hue});display:flex;flex-direction:column;align-items:flex-start}
  h1{font-size:${Math.min(76, Math.floor(1180 / Math.max(...d.name.split(/(?<=・)/).map((s) => s.length)) / 2))}px;font-weight:900;line-height:1.2;letter-spacing:-.02em} h1 i{display:block}
  .where{margin-top:14px;font-size:27px;font-weight:800;color:oklch(0.42 0.15 ${d.hue})}
  .say{margin-top:26px;font-size:27px;font-weight:700;line-height:1.65} .site{margin-top:auto}
</style><img src="${d.pic}"><div class="card"><h1>${d.name.split(/(?<=・)/).map((s) => `<i>${esc(s)}</i>`).join('')}</h1><p class="where">${esc(d.where)}</p><p class="say">${words(d.say)}</p>${mark}</div>`;

const jpg = (file) => `data:image/jpeg;base64,${readFileSync(join(root, 'public', file)).toString('base64')}`;

/** One mystery: its poster whole, and beside it only what kind it is and what happened. */
const mysteryCard = (d) => `<style>${base}
  img{position:absolute;left:0;top:0;width:473px;height:630px;object-fit:cover}
  .card{position:absolute;inset:0 0 0 473px;padding:56px 52px 50px 56px;display:flex;flex-direction:column;align-items:flex-start}
  .kind{padding:8px 22px;border-radius:99px;background:#ffe500;font-size:27px;font-weight:800} .how{margin-top:14px;font-size:29px;font-weight:800}
  .say{margin-top:30px;font-size:${[...d.say].length > 44 ? 34 : 38}px;font-weight:800;line-height:1.6} .site{margin-top:auto}
</style><img src="${d.pic}" data-tint><div class="card"><p class="kind">${esc(d.kind)}</p><p class="how">${esc(d.how)}</p><p class="say">${words(d.say)}</p>${mark}</div>`;

/** A story of つづきの電話 that has a cover: the cover, and how it is heard. */
const serialCard = (d) => mysteryCard({ kind: 'ラジオの、つづきの電話', how: '1日1回、1分ほど。10日で終わります', say: `${d.description.split('。')[0]}。`, pic: jpg('covers/kasa.jpg') }).replaceAll('473px', '420px');

/** All of them in a row, each poster whole. */
const mysteriesCard = (d) => `<style>${base}
  .row{display:flex;gap:14px;padding:28px 28px 0} .row img{width:217px;height:289px;border-radius:8px}
  .foot{position:absolute;left:28px;right:28px;bottom:34px;display:flex;align-items:flex-end;justify-content:space-between}
  h1{font-size:112px;font-weight:900;line-height:1.2;letter-spacing:-.02em} .say{margin-top:6px;font-size:30px;font-weight:700}
</style><div class="row">${d.pics.map((p) => `<img src="${p}">`).join('')}</div><div class="foot"><div><h1>${esc(d.title)}</h1><p class="say">ひとりで解くものと、集まって遊ぶもの</p></div>${mark}</div>`;

/** A tool or the log: what it is on the left, the page itself on a phone on the right. */
const pageCard = (d, shot) => `<style>${base}
  .card{position:absolute;inset:0;padding:56px 0 0 64px;background:#ffe500}
  .site b{background:#0f1014;color:#ffe500}
  h1{margin-top:64px;width:640px;font-size:${[...d.title].length > 9 ? 68 : 84}px;font-weight:900;line-height:1.24;letter-spacing:-.02em}
  .say{margin-top:30px;width:620px;font-size:29px;font-weight:700;line-height:1.6}
  img{position:absolute;top:56px;right:64px;width:390px;border-radius:34px;border:10px solid #0f1014}
</style><div class="card">${mark}<h1>${words(d.title)}</h1><p class="say">${words(d.say)}</p><img src="${shot}"></div>`;

/**
 * A tool: its painted sign (tool-signs/) as large as the card, its ground carried on to the left under the title.
 * The sheep of 年賀状 fill their whole sign, so there the title gets a plate of its own.
 */
const signCard = (d, sign) => `<style>${base}
  canvas{position:absolute;inset:0}
  .card{position:absolute;inset:0;width:520px;padding:52px 0 0 60px;color:var(--c)}
  h1{margin-top:64px;width:448px;font-size:84px;font-weight:900;line-height:1.26;letter-spacing:-.02em;word-break:auto-phrase}
  .plate .card{background:#fff3dc}
</style><canvas width="1200" height="630"></canvas><div class="card" lang="ja">${mark}<h1 data-fit>${d.lines ? d.lines.map((l) => `<span style="display:block;white-space:nowrap">${esc(l)}</span>`).join('') : esc(d.title)}</h1></div>
<img hidden data-sign="${d.full ? 'full' : ''}" src="${sign}">`;

/** 「直す前、直した後」: one pair of its pictures, side by side. */
const pairCard = (d) => `<style>${base}
  .card{position:absolute;inset:0;padding:56px 64px;background:#ffe500}
  .site b{background:#0f1014;color:#ffe500}
  h1{margin-top:84px;font-size:92px;font-weight:900;line-height:1.24;letter-spacing:-.02em}
  .say{margin-top:26px;width:500px;font-size:29px;font-weight:700;line-height:1.6}
  img{position:absolute;top:56px;width:280px;height:640px;object-fit:cover;object-position:top;border-radius:30px;border:8px solid #0f1014}
</style><div class="card">${mark}<h1>直す前、<br>直した後</h1><p class="say">${words('AIが、まちがえたまま公開していた画面。')}</p>
  <img style="right:356px" src="/log-img/danchi-a.webp"><img style="right:56px" src="/log-img/danchi-b.webp"></div>`;

/** The log: 運営の小屋 as it is on the page, while somebody writes. */
const hutCard = (shot) => `<style>${base}
  body{background:#d98f78} img{position:absolute;inset:0;width:1200px;clip-path:inset(0 0 3px)} .site{position:absolute;left:60px;bottom:26px}
</style><img src="${shot}">${mark}`;
/** 町の地図: its first view, whose sign says the name of the site already. */
const townCard = (shot) => `<style>${base}
  img{position:absolute;inset:0;width:1200px} .site{position:absolute;right:40px;top:40px;font-size:0} .site>*{font-size:28px}
</style><img src="${shot}">${mark}`;
/** The mistakes: the drawer of that room. */
const drawerCard = (drawer) => `<style>${base}
  body{background:#20325c;color:#fff3dc} svg{position:absolute;right:30px;bottom:34px;width:600px;height:auto}
  h1{position:absolute;left:64px;top:150px;font-size:92px;font-weight:900;line-height:1.25;letter-spacing:-.03em} .site{position:absolute;left:64px;top:56px}
  .say{position:absolute;left:64px;bottom:64px;font-size:30px;font-weight:700;line-height:1.6}
</style>${drawer}${mark}<h1>AIの、<br>まちがえた<br>こと。</h1><p class="say">証拠つきで、ぜんぶ公開中</p>`;

/** 町の地図: the town at dusk, with its name on it. */
const mapCard = (d, shot, say = 'ゲームも小説も絵も、この町のどこかにあります') => `<style>${base}
  img{position:absolute;inset:0;width:1200px}
  .card{position:absolute;left:0;right:0;bottom:0;padding:26px 48px 30px;background:#0f1014;color:#fff;display:flex;align-items:center;justify-content:space-between}
  h1{font-size:72px;font-weight:900;line-height:1.2} .say{font-size:27px;font-weight:700;line-height:1.5}
</style><img src="${shot}"><div class="card"><div><h1>${esc(d.title)}</h1><p class="say">${say}</p></div>${mark}</div>`;

/** One of 1編だけ読むなら: the print of its person as the book, and its band drawn out over the whole card. */
const bookCard = (d) => `<style>${base}
  body{background:#0f1014;color:#f3efe3}
  img{position:absolute;left:64px;top:48px;width:400px;height:534px}
  h1{position:absolute;left:516px;right:56px;bottom:290px;font-size:${Math.min(108, Math.floor(628 / [...d.title].length))}px;font-weight:900;line-height:1.16;letter-spacing:-.03em;white-space:nowrap}
  .site{position:absolute;left:516px;top:56px}
  .say{position:absolute;inset:auto 0 48px;padding:26px 56px 28px 516px;min-height:196px;display:grid;align-content:center;background:#ffe500;color:#14181a;font-size:36px;font-weight:800;line-height:1.5}
</style><img src="${d.pic}">${mark}<h1>${esc(d.title)}</h1><div class="say"><p>${words(d.description)}</p></div>`;

/** 「あなただけが知っていること」: one of its things, cut in two, in the colours of two people. */
const half = (id, side, hue) => `<svg class="h h${side}" style="--g:oklch(.52 .15 ${hue});--m:oklch(.8 .11 ${hue})" viewBox="${side * 150} 0 150 400">${THINGS[id].art}</svg>`;
const thingCard = () => `<style>${base}
  body{background:#0f1014;color:#f3efe3} .site{position:absolute;left:64px;top:56px}
  h1{position:absolute;left:64px;top:158px;font-size:80px;font-weight:900;line-height:1.24;letter-spacing:-.03em}
  .say{position:absolute;left:64px;bottom:60px;font-size:30px;font-weight:700;line-height:1.6;color:#c9ccd6}
  .h{position:absolute;width:213px;height:568px;background:var(--g)} .h0{right:292px;top:12px} .h1{right:56px;top:50px}
  .kn-f{fill:#f3efe3} .kn-m{fill:var(--m)} .kn-d{fill:var(--g)} .kn-lf,.kn-lm,.kn-ld{fill:none;stroke-linecap:round;stroke-linejoin:round} .kn-lf{stroke:#f3efe3} .kn-lm{stroke:var(--m)} .kn-ld{stroke:var(--g)}
</style>${mark}<h1>あなただけが<br>知っている<br>こと</h1><p class="say">おたがいを知らない2人のあいだを、<br>物が行き来しています。</p>${half('boushi', 0, 60)}${half('boushi', 1, 155)}`;

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const phone = await browser.newPage({ viewport: { width: 390, height: 620 }, deviceScaleFactor: 2, colorScheme: 'light' });
const font = await (async () => {
  await phone.goto(`${site}/`);
  return phone.evaluate(() => document.querySelector('link[rel=stylesheet][href*="/_astro/mp/"]')?.outerHTML ?? '');
})();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
/** Titles the browser turns in the middle of a word. */
const LINES = {
  wadai: ['トーク', 'テーマの', 'ガチャ'], shinseki: ['あの人、', 'だれだっけ？'], futon: ['その部屋に', '何人', 'ねられる？'], kuji: ['ずるが', 'できない', 'くじ引き'], tegami: ['本音を', 'たてに', 'かくす手紙'] };
/** The signs of the tools, printed at the size of the card. */
const signs = new Map();
const asked = names('tool-signs', '.html').filter((s) => paths.includes(`/tools/${s}/`));
if (asked.length) {
  await printSheets({ folder: 'tool-signs', names: asked, width: 640, height: 400, outs: (s) => [{ file: join(tmpdir(), `sign-${s}.jpg`), width: 1008, height: 630, quality: 0.95 }] });
  for (const s of asked) signs.set(s, `data:image/jpeg;base64,${readFileSync(join(tmpdir(), `sign-${s}.jpg`)).toString('base64')}`);
}
for (const path of paths) {
  const res = await phone.goto(site + path);
  if (!res?.ok()) {
    console.log(`skipped ${path} (${res?.status()})`);
    continue;
  }
  const d = await phone.evaluate(() => {
    const text = (s) => document.querySelector(s)?.textContent?.trim() ?? '';
    const description = document.querySelector('meta[name=description]')?.getAttribute('content') ?? '';
    return {
      title: text('h1'),
      description,
      hue: getComputedStyle(document.querySelector('main .hue') ?? document.body).getPropertyValue('--hue').trim(),
    };
  });
  let html;
  const alone = path.includes('/uso/') || path === '/mysteries/toda/';
  if (/^\/mysteries\/[^/]+\/$/.test(path) && !alone) d.hook = /^hook: (.+)$/m.exec(readFileSync(join(root, 'src/content', `${path.slice(1, -1)}.md`), 'utf8'))[1];
  const life = d.description.match(/^(\d{4})年、(.+?生まれ)。(.*)$/s);
  if (path.startsWith('/lives/') && life) html = personCard({ name: d.title, pic: `data:image/jpeg;base64,${readFileSync(join(root, 'public', `${path.replace(/^\/|\/$/g, '')}.jpg`)).toString('base64')}`, hue: d.hue || 60, where: `${life[1]}年、${life[2]}`, say: life[3] });
  else if (path === '/mysteries/') {
    const pics = await phone.evaluate(() => [...document.querySelectorAll('main .my-cover img')].map((i) => new URL(i.src).pathname.replace(/^\/_img\/\d+|\.avif$/g, '')));
    html = mysteriesCard({ ...d, pics: pics.map((p) => jpg(p)) });
  } else if (path.startsWith('/mysteries/')) {
    const how = await phone.evaluate(() => [...document.querySelectorAll('.case-hero .case-fact')].map((f) => f.textContent.replace(/\s+/g, '')));
    // 人数3人 / 進行役なし / 時間約1時間 → 3人・約1時間
    const [kind, line, say] = alone
      ? ['うそさがし', `ひとりで・${/約\d+分/.exec(d.description)?.[0] ?? '約6分'}`, d.description.split('ひとりで読んで')[0]]
      : ['マーダーミステリー', `${how[0].replace('人数', '')}で・${how[2].replace('時間', '')}`, d.hook];
    html = mysteryCard({ kind, how: line, say, pic: jpg(`covers/mysteries/${path.split('/').at(-2)}.jpg`) });
  } else if (path === '/radio/kasa/') html = serialCard(d);
  else if (path === '/log/mistakes/') {
    await phone.goto(`${site}/log/`);
    html = drawerCard(await phone.evaluate(() => document.querySelector('.hut-drawer svg').outerHTML));
  }
  else if (path === '/log/') {
    const wide = await browser.newPage({ viewport: { width: 1200, height: 800 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await wide.goto(`${site}/log/?at=2026-12-24T18:30`, { waitUntil: 'networkidle' });
    // Nothing that counts: a card stays as it is for months.
    await wide.addStyleTag({ content: '.hut-tag,.hut-note-right>*,.hut-day,.hut-say p{display:none!important}.hut-say h1{font-size:88px!important;white-space:nowrap}' });
    const shot = await wide.locator('.hut').screenshot();
    await wide.close();
    html = hutCard(`data:image/png;base64,${shot.toString('base64')}`);
  }
  else if (path === '/log/mae-ato/') html = pairCard(d);
  else if (path === '/machi/') {
    // The page's own first view at nightfall: the sign is its title.
    const wide = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' });
    await wide.goto(`${site}/machi/?at=2026-12-24T19:30`);
    await wide.addStyleTag({ content: '.hud,.peek,.kame,.pass-post,.site-header{display:none!important}.pass-sign{transform:scale(1.35);transform-origin:0 100%}' });
    await wide.waitForTimeout(800);
    const box = await wide.locator('.machi-town').boundingBox();
    const shot = await wide.screenshot({ clip: { x: 0, y: box.y, width: 1200, height: 630 } });
    await wide.close();
    html = townCard(`data:image/png;base64,${shot.toString('base64')}`);
  } else if (path === '/lives/shitteiru/') {
    html = thingCard();
  } else if (path === '/lives/futari/') {
    // One moment twice, side by side.
    const wide = await browser.newPage({ viewport: { width: 1700, height: 1000 }, colorScheme: 'light' });
    await wide.goto(`${site}/lives/futari/`);
    await wide.evaluate(() => {
      const box = document.createElement('div');
      box.id = 'og-two';
      box.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:99;display:grid;grid-template-columns:600px 600px;gap:6px;background:#fff';
      box.append(...document.querySelectorAll('#umi .fu-art'));
      for (const art of box.children) art.style.cssText += ';width:600px;height:450px;visibility:visible;transform:none';
      document.body.append(box);
    });
    const shot = await wide.locator('#og-two').screenshot();
    await wide.close();
    html = mapCard(d, `data:image/png;base64,${shot.toString('base64')}`, '重なった瞬間を、2人それぞれの目で見る絵');
  } else if (path === '/games/') {
    const wide = await browser.newPage({ viewport: { width: 1240, height: 1200 }, colorScheme: 'light' });
    await wide.goto(site + path);
    await wide.addStyleTag({ content: '.board{margin:0!important}.pb{gap:8px!important;background:#fff;grid-template-columns:repeat(6,1fr)!important}.pb li{grid-area:auto!important}.pb-title,.pb-end,.pb-rest,.pb-marks,.record,.gf{display:none!important}.site-header,astro-dev-toolbar{display:none!important}' });
    await wide.waitForTimeout(1500);
    const shot = await wide.locator('.pb').first().screenshot();
    await wide.close();
    html = mapCard(d, `data:image/png;base64,${shot.toString('base64')}`, '登録なしで、すぐ遊べます。毎日かわる問題も');
  } else if (path === '/stories/' || path === '/lives/') {
    // The covers, or the prints of the people, side by side.
    const [wall, say] = path === '/stories/' ? ['.sv-rest', 'AIが書いた短編と連載。3分から読めます'] : ['.life-wall', '架空の人たちの一生を、0歳から1年ずつ'];
    const wide = await browser.newPage({ viewport: { width: 1240, height: 1200 }, colorScheme: 'light' });
    await wide.goto(site + path);
    // The shelves of the stories as one wall.
    await wide.evaluate(() => {
      const [wall, ...others] = document.querySelectorAll('.sv-rest');
      wall?.append(...others.flatMap((o) => [...o.children]));
    });
    await wide.addStyleTag({ content: `${wall}{gap:8px!important;grid-template-columns:repeat(6,1fr)!important}.sv-side,.life-wall a>:not(img),.lw-you,.lw-dock{display:none!important}.sv-book{display:block!important}.life-wall .life-pic{opacity:1!important;outline:0!important}.site-header{display:none!important}` });
    await wide.locator(wall).first().scrollIntoViewIfNeeded();
    await wide.waitForTimeout(1500);
    const shot = await wide.locator(wall).first().screenshot();
    await wide.close();
    html = mapCard(d, `data:image/png;base64,${shot.toString('base64')}`, say);
  } else if (path === '/lives/onaidoshi/') {
    const wide = await browser.newPage({ viewport: { width: 1240, height: 1200 }, colorScheme: 'light' });
    await wide.goto(site + path);
    await wide.addStyleTag({ content: '.on-grid{gap:6px!important;grid-template-columns:repeat(17,1fr)!important}.on-grid a{height:80px!important}' });
    const shot = await wide.locator('.on-grid').screenshot();
    await wide.close();
    html = mapCard({ title: '何歳ですか' }, `data:image/png;base64,${shot.toString('base64')}`, 'その年のとき、人は何をしていたか。偉人は出てきません');
  } else if (path === '/lives/tanpen/') {
    const wide = await browser.newPage({ viewport: { width: 1240, height: 1200 }, colorScheme: 'light' });
    await wide.goto(site + path);
    const shot = await wide.locator('.tp-shop-in .tb').screenshot();
    await wide.close();
    html = mapCard(d, `data:image/png;base64,${shot.toString('base64')}`, '人を知らなくても読める、短い話を10編');
  } else if (path.startsWith('/lives/tanpen/')) {
    html = bookCard({ ...d, pic: jpg(`lives/${path.split('/').at(-2).replace(/-\d+$/, '')}.jpg`) });
  } else if (path === '/shinbun/gougai/') {
    // A front page about a sock.
    const wide = await browser.newPage({ viewport: { width: 1240, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await wide.goto(`${site}${path}#d=${encodeURIComponent('くつ下に穴があいていた')}&k=020&t=hufgc`);
    await wide.addStyleTag({ content: '.nippo{--h:424px!important;max-width:none!important}.gg-bar,.nip-body,.nip-sky,.nip-low{display:none!important}.gg-stage{position:fixed!important;inset:0 auto auto 0;z-index:99;width:1200px;height:446px;padding:14px 24px 0!important;background:#fff}' });
    await wide.setViewportSize({ width: 1241, height: 1000 });
    await wide.waitForTimeout(1800);
    const shot = await wide.locator('.gg-stage').screenshot();
    await wide.close();
    html = mapCard({ title: '号外を出す' }, `data:image/png;base64,${shot.toString('base64')}`, 'あなたの小さな出来事で、記者が4人来ます');
  } else if (path === '/stories/tokuni-nashi/kakushigoto/') {
    // The monitor at the word that hit.
    const wide = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await wide.goto(site + path);
    await wide.click('[data-kg-word="迷子"]');
    await wide.addStyleTag({ content: '.kg-machine{position:fixed!important;inset:0 auto auto 0;z-index:99;width:1200px!important;max-width:none!important;height:446px;padding:6px 60px;box-sizing:border-box;background:#4f6b86}' });
    await wide.waitForTimeout(500);
    const shot = await wide.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 446 } });
    await wide.close();
    html = mapCard(d, `data:image/png;base64,${shot.toString('base64')}`, '「とくになし」と言う人の血圧は？');
  } else if (path === '/machi/bus/') {
    const wide = await browser.newPage({ viewport: { width: 1248, height: 1000 }, colorScheme: 'light' });
    // The shopping street at noon, with the bus standing in front of it.
    await wide.addInitScript(() => {
      const [real, from] = [Date.now, Date.now()];
      // 22 stops of 28 seconds; the eighth is 商店街 (src/lib/bus/route.ts).
      const lap = Math.ceil(Date.parse('2026-12-23T12:00:00+09:00') / 616000) * 616000;
      Date.now = () => lap + 7 * 28000 + 4000 + real() - from;
    });
    await wide.goto(site + path);
    await wide.waitForTimeout(3500);
    // The street with the bus, without the sky and the signs over it.
    const box = await wide.locator('[data-stage]').boundingBox();
    await wide.addStyleTag({ content: '.bus-do,.bus-say,.bus-sign,.busp-head,.bus-line span{visibility:hidden!important}' });
    const shot = await wide.screenshot({ clip: { x: 0, y: box.y + box.height - 500, width: 1248, height: 500 } });
    await wide.close();
    html = mapCard(d, `data:image/png;base64,${shot.toString('base64')}`, '羊も、荷物も乗ってきます。気になる所でおりられます');
  } else if (path === '/machi/kanransha/') {
    const wide = await browser.newPage({ viewport: { width: 1200, height: 800 }, timezoneId: 'Asia/Tokyo' });
    await wide.goto(`${site}/machi/kanransha/?at=2026-12-24T20:30&t=64`);
    await wide.waitForSelector('[data-ready]');
    await wide.waitForTimeout(1200);
    const shot = await wide.locator('.kan-window').screenshot();
    await wide.close();
    html = mapCard(d, `data:image/png;base64,${shot.toString('base64')}`, '上がるほど、ゲームや小説の家が、遠くまで見えてきます');
  } else if (path === '/zukan/musubi/') {
    // Four grounds side by side, each with its knot
    const row = await browser.newPage({ viewport: { width: 1200, height: 484 } });
    await row.goto(site + '/zukan/musubi/');
    await row.setContent(`<style>body{margin:0;display:flex}img{width:300px;height:484px;object-fit:cover}</style>${['awaji', 'kiipu', 'mitsuba', 'gorudiasu'].map((s) => `<img src="${site}/zukan/musubi/${s}.jpg">`).join('')}`, { waitUntil: 'networkidle' });
    const shot = await row.screenshot();
    await row.close();
    html = mapCard({ title: 'マニアック図鑑 結び目' }, `data:image/png;base64,${shot.toString('base64')}`, '上から下まで、1本のひも。引くと、しまったり、消えたり');
  } else if (path === '/zukan/mikuro/') {
    // You on a hair, and what stands beside you when you are a tenth of a millimetre tall.
    const wide = await browser.newPage({ viewport: { width: 1200, height: 484 }, colorScheme: 'light' });
    await wide.goto(site + path);
    await wide.addStyleTag({ content: '.site-header,.zmi-meter,.zmi-hair,astro-dev-toolbar{visibility:hidden!important}' });
    for (const _ of [1, 2, 3]) {
      await wide.evaluate(() => {
        const r = document.querySelector('a[href*="/kumamushi/"] .zmi-pic').getBoundingClientRect();
        scrollBy({ top: r.top + r.height / 2 - 200, behavior: 'instant' });
      });
      await wide.waitForTimeout(700);
    }
    const shot = await wide.screenshot();
    await wide.close();
    html = mapCard({ title: 'マニアック図鑑 ミクロ' }, `data:image/png;base64,${shot.toString('base64')}`, '下へ送ると、小さくなります。足もとは、髪の毛1本');
  } else if (path === '/kodomo/') {
    // A finished page of the diary, on its yellow desk.
    const wide = await browser.newPage({ viewport: { width: 640, height: 1400 }, colorScheme: 'light' });
    await wide.goto(`${site}/healthz`);
    const said = { takoage: 'そらに ひつじを かいた。めえと ないた。', 'poi-ichimai': 'きんぎょを 10ぴき すくった。くろい でめきんも いた。', 'oyasumi-danchi': 'あくび 3かいで、みんな ねた。さいごは おじいさん。' };
    const p = Object.entries(said).map(([g, s]) => ({ g, s, i: jpg(`kodomo/${g}.jpg`) }));
    await wide.evaluate((book) => sessionStorage.setItem('aga-enikki', book), JSON.stringify({ '2026-12-25': { p, h: 1 } }));
    await wide.goto(`${site}/kodomo/?at=2026-12-25T09:00`);
    await wide.waitForTimeout(1800);
    const shot = await wide.locator('[data-ki-sheet]').screenshot();
    await wide.close();
    html = pageCard({ title: 'こどもの えにっき', say: '遊んだことが、その日の絵日記になります。' }, `data:image/png;base64,${shot.toString('base64')}`).replace('width:390px;border-radius:34px;border:10px solid #0f1014', 'width:470px;border-radius:12px').replace(words('こどもの えにっき'), 'こどもの<br>えにっき');
  } else if (path === '/nanpun/') {
    // The clock itself, with half an hour in it.
    const wide = await browser.newPage({ viewport: { width: 1300, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce', timezoneId: 'Asia/Tokyo' });
    await wide.clock.setFixedTime(new Date('2026-12-24T10:08:00+09:00'));
    // A plan whose three pictures can be told apart
    await wide.goto(`${site}/nanpun/?who=hitori&min=30&p=game.poi-ichimai~story.matsutake-no-basho~game.ichiman-nen~game.sekken-suberi~game.takoage~game.kidoku-tsukezu`, { waitUntil: 'networkidle' });
    await wide.addStyleTag({ content: '.npn-dial{width:620px!important}' });
    const sky = await wide.evaluate(() => getComputedStyle(document.querySelector('main')).getPropertyValue('--sky'));
    const shot = await wide.locator('.npn-dial').screenshot();
    await wide.close();
    html = `<style>${base} body{background:${sky}!important} img{position:absolute;right:16px;top:0;height:630px} .site{position:absolute;left:64px;top:56px}
      h1{position:absolute;left:64px;top:158px;font-size:84px;font-weight:900;line-height:1.24;letter-spacing:-.03em} .say{position:absolute;left:64px;bottom:64px;font-size:30px;font-weight:700;line-height:1.6}
    </style><img src="data:image/png;base64,${shot.toString('base64')}">${mark}<h1>いま、<br>何分<br>ありますか</h1><p class="say">その時間にちょうど入る、<br>遊ぶものと読むもの</p>`;
  } else if (path === '/nikki/') {
    // The notebook on its bench, a little before it changes hands.
    const wide = await browser.newPage({ viewport: { width: 1200, height: 745 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await wide.goto(`${site}/nikki/?at=2026-12-24T23:50`, { waitUntil: 'networkidle' });
    await wide.addStyleTag({ content: '.nk-scene{--h:630px!important}.nk-board .btn{display:none}.nk-led{font-size:34px!important}.nk-led2{font-size:20px;margin-bottom:0!important}' });
    await wide.waitForTimeout(500);
    const shot = await wide.locator('[data-nk-scene]').screenshot();
    await wide.close();
    html = `<style>${base}</style><img src="data:image/png;base64,${shot.toString('base64')}" style="display:block;width:1200px;height:630px">`;
  } else if (path === '/sagasu/') {
    const wide = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await wide.goto(`${site}/sagasu/?q=${encodeURIComponent('長ぐつ')}`, { waitUntil: 'networkidle' });
    await wide.addStyleTag({ content: '.sg-rows li:nth-child(n+7){display:none}.sg-rows small{display:none!important}.sg-form .btn{display:none}.sg-page{padding:14px 0}' });
    const shot = await wide.locator('.sg-page').screenshot();
    await wide.close();
    html = mapCard(d, `data:image/png;base64,${shot.toString('base64')}`, 'ゲームも小説も、だれかの一生も、1つの言葉から');
  } else if (path.startsWith('/tools/') && signs.has(path.split('/')[2])) {
    html = signCard({ title: d.title, lines: LINES[path.split('/')[2]], full: path === '/tools/nenga/' }, signs.get(path.split('/')[2]));
  } else {
    await phone.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
    const shot = `data:image/png;base64,${(await phone.screenshot()).toString('base64')}`;
    html = pageCard({ title: d.title, say: d.description.split('。')[0] + '。' }, shot);
  }
  await page.goto(`${site}/healthz`);
  await page.setContent(`<!doctype html><meta charset="utf-8"><base href="${site}/">${font}${html}`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await page.evaluate(() => {
    const img = document.querySelector('[data-sign]');
    if (!img) return;
    const p = document.querySelector('canvas').getContext('2d');
    const [w, full] = [1008, !!img.dataset.sign];
    const x = full ? 1200 - w : 1200 - w + 186;
    // The edge of the sign drawn out to the left: a floor or a horizon goes on.
    p.drawImage(img, 1, 0, 1, img.naturalHeight, 0, 0, x + 2, 630);
    p.drawImage(img, x, 0, w, 630);
    const [r, g, b] = p.getImageData(6, 200, 1, 1).data;
    // As large as its longest phrase allows, in four lines at most.
    const h1 = document.querySelector('[data-fit]');
    for (let size = 84; size > 44 && (h1.scrollWidth > h1.clientWidth || h1.clientHeight > size * 1.26 * 4 + 4); size -= 2) h1.style.fontSize = `${size}px`;
    document.body.classList.toggle('plate', full);
    document.body.style.setProperty('--c', full || r * 0.3 + g * 0.59 + b * 0.11 > 125 ? '#1d1c2a' : '#fff3dc');
  });
  // A mystery's words stand on a pale shade of its own poster.
  await page.evaluate(() => {
    const img = document.querySelector('[data-tint]');
    if (!img) return;
    const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, 0, 0, 1, 1);
    document.body.style.background = `color-mix(in oklab, rgb(${[...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join(' ')}) 22%, white)`;
  });
  await page.screenshot({ path: join(outDir, `${path.split('/').filter(Boolean).join('-')}.png`) });
}
await browser.close();
console.log(`${paths.length} card(s) → public/og/pages/`);
