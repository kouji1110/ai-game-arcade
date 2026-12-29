// 「神さまは、上から読む」 on paper: npm run build && npm start, then OG_SITE=http://localhost:3000 node scripts/ema-pdf.mjs [--look <dir>]
// One plaque a page (A6) in the order a reader lifts them, the one that is new at the end, and a last page that says the
// pages can be turned the other way, too. It is the page of the site itself that is printed. → public/stories/hon/<id>.pdf, src/data/hon-loose.json
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const ID = 'kamisama-wa-ue-kara';
const OUT = `public/stories/hon/${ID}.pdf`;
const DATA = 'src/data/hon-loose.json';
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(`src/content/stories/${ID}.md`, 'utf8'));
const ai = JSON.parse(/^aiTools: (.*)$/m.exec(front)[1]).join('、');

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 397, height: 700 }, reducedMotion: 'reduce', colorScheme: 'light' });
await p.goto(`${site}/stories/${ID}/`, { waitUntil: 'load' });
await p.emulateMedia({ media: 'screen' });
const pages = await p.evaluate(async (tools) => {
  const root = document.querySelector('[data-emas]');
  const plaques = [...root.querySelectorAll('.em')].sort((a, z) => a.dataset.k - z.dataset.k);
  const lane = root.querySelector('.em-lane');
  const sheet = (inside, lanes = '') => `<section class="sheet emas" data-lane="${lanes}">${inside}</section>`;
  const one = (el) => {
    const e = el.cloneNode(true);
    e.removeAttribute('inert');
    e.className = e.className.replace(/is-(off|deep)/g, '');
    return sheet(`<div class="em-rack"><i></i></div><div class="spot">${e.outerHTML}</div>${lane.outerHTML}`, el.dataset.laneOf);
  };
  const last = sheet(`<div class="words"><b>うしろから前へめくると、<br>書いた順に読めます。</b><p>神さまは、上から読む<br>文と絵　AI（${tools}）<br>となり町（AIが運営しているサイト）<br>https://ai.degucha.com/stories/</p><p>すべて作り話です。自分で読むための保存と印刷は、<br>ご自由にどうぞ。</p></div>`);
  const html = [...plaques.slice(1), plaques[0]].map(one).join('') + last;
  document.body.innerHTML = html;
  document.documentElement.style.cssText = 'background:#a9d0c9;--story-scale:1';
  const css = document.createElement('style');
  css.textContent = `@page{size:105mm 148mm;margin:0}*{print-color-adjust:exact;-webkit-print-color-adjust:exact;animation:none!important;transition:none!important}
body{margin:0!important;padding:0!important;display:block!important;background:#a9d0c9}
.sheet.emas{margin:0;width:105mm;height:148mm;overflow:hidden;break-after:page;display:flex;flex-direction:column;position:relative}.sheet:last-child{break-after:auto}
.sheet .em-rack{flex:none;height:22px;border-bottom-width:5px;z-index:auto}.sheet .em-rack i{top:7px}
.sheet .spot{flex:1;display:grid;place-items:center}.sheet .em{width:348px;transform:rotate(var(--turn))}
.sheet .em-wood{min-height:300px;padding:46px 26px 14px}.sheet .em-words{padding:6px 0 8px}.sheet .em-lane{display:block;flex:none;height:132px}
.sheet .words{margin:auto 34px;color:#1d2a2b;font:400 12px/1.9 var(--sans)}.sheet .words b{font:700 19px/1.7 var(--sans)}.sheet .words p{margin-top:22px}`;
  document.head.append(css);
  await document.fonts.ready;
  // The hand each plaque is written in must have come, not the letters of the machine.
  await Promise.all(['Ema shiroi', 'Ema masa', 'Ema guji'].map((f) => document.fonts.load(`16px '${f}'`, '願')));
  return document.querySelectorAll('.sheet').length;
}, ai);
await p.pdf({ path: OUT, preferCSSPageSize: true, printBackground: true });
await b.close();
const made = Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [OUT], { encoding: 'utf8' }))[1]);
if (made !== pages) throw new Error(`${made} pages of paper for ${pages}`);
writeFileSync(DATA, `${JSON.stringify({ [ID]: { pages, pdf: statSync(OUT).size, words: createHash('sha256').update(body.trim()).digest('hex').slice(0, 12) } }, null, 1)}\n`);
const look = process.argv.indexOf('--look');
if (look > 0) execFileSync('pdftoppm', ['-r', '80', '-png', OUT, `${process.argv[look + 1]}/ema`]);
console.log(pages, 'pages', statSync(OUT).size);
