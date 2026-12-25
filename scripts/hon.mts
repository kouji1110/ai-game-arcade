// となり町文庫: node scripts/ts.mjs scripts/hon.mts [id …] [--look <dir>]
// Every book of src/lib/hon.ts and every story in one of them → public/stories/hon/<id>.pdf (A6) and .epub, and
// src/data/hon.json. Without ids it makes only what is missing or whose words have changed.
// Once per machine (Vivliostyle sets the pages; the full Mincho, because a cut one loses its upright forms):
//   mkdir -p /tmp/viv && cd /tmp/viv && npm init -y && PUPPETEER_SKIP_DOWNLOAD=1 npm i @vivliostyle/cli
//   for w in Regular Bold; do curl -sSLO https://raw.githubusercontent.com/google/fonts/main/ofl/shipporimincho/ShipporiMincho-$w.ttf; done
// and the DotGothic of scripts/lib/sheets.mjs. The covers of the collections: scripts/hon-covers.mjs.
import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { crc32, deflateRawSync } from 'node:zlib';
import { markdownToHtml } from 'satteri';
import { parse } from 'yaml';
import { HON, wordsHash } from '../src/lib/hon';
import { needsFirstIndent } from '../src/lib/story-indent';

const TOOLS = process.env.HON_TOOLS ?? '/tmp/viv';
const DOTS = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules/@fontsource/dotgothic16');
const OUT = 'public/stories/hon';
const DATA = 'src/data/hon.json';
const run = promisify(execFile);

interface Story { id: string; title: string; episode?: number; ai: string[]; day: string; body: string; note?: string }
function story(id: string): Story {
  const raw = readFileSync(`src/content/stories/${id}.md`, 'utf8');
  const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw)!;
  const d = parse(front) as { title: string; episode?: number; aiTools: string[]; publishedAt: string; afterword?: string };
  const day = new Date(d.publishedAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric' });
  return { id, title: d.title, episode: d.episode, ai: d.aiTools, day, body, note: d.afterword };
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Upright, two figures stand side by side and a single letter stands up. */
const upright = (html: string) => html.replace(/(<[^>]*>)|(?<![0-9A-Za-z.,:/])(\d{1,3}|[A-Z]{1,2}|[!?]{2})(?![0-9A-Za-z.,:/])/g, (all, tag, w) => tag ?? `<span class="tcy">${w}</span>`);
/** The words as XHTML (an EPUB is read by an XML parser). */
function text(s: Story, up: boolean): string {
  let html = markdownToHtml(s.body.replace(/\r/g, ''), { features: { smartPunctuation: false } } as never).html as string;
  html = html.replace(/<(br|hr)\s*>/g, '<$1/>').replace(/&nbsp;/g, '&#160;');
  html = html.replace(/<hr\/>|<p>[\s　]*＊[\s　]*<\/p>/g, '<p class="break">＊</p>');
  if (needsFirstIndent(s.body)) html = html.replace('<p>', '<p>　');
  // 一行だけの太字は、小さな見出し
  html = html.replace(/<p><strong>([^<]*)<\/strong><\/p>/g, '<p class="small-head"><strong>$1</strong></p>');
  return up ? upright(html) : html;
}

const COMMON = `
.rcpt{width:17em;margin:0 auto;padding:1.1em 1em 1.2em;border:.6pt solid #888;font-family:Dot,monospace;font-size:.92em;line-height:1.55;break-inside:avoid;text-indent:0}
.rcpt p,.rcpt ul,.rcpt li{margin:0;padding:0;list-style:none;text-indent:0;text-align:start}.rcpt .rc-shop,.rcpt .rc-rec{text-align:center}.rcpt .rc-rec{margin-top:.8em}
.rcpt ul{margin:.5em 0;padding:.4em 0;border-top:.8pt dashed #888;border-bottom:.8pt dashed #888}.rcpt .rc-list{width:max-content;margin:.2em auto 0;border:0;padding:0}
.rcpt li,.rc-sum,.rc-pay{display:flex;justify-content:space-between;gap:.8em}.rcpt b{font-weight:400}.rc-x{color:#666}.rc-sum{font-size:1.2em}
.rc-memo{margin:.7em 0 2em;padding:.1em 0 .1em .8em;border-inline-start:2.4pt solid #999;font-size:.95em;break-inside:avoid}.rc-memo p{text-indent:0;margin:.35em 0}.rc-memo p:first-child{font-size:.86em;letter-spacing:-.02em}
.cap,.ssid{list-style:none;margin:.5em 0 1em;padding:.5em .9em;border-radius:5pt;text-indent:0}.cap{background:#1b1c20;color:#fff}.cap li{display:flex;gap:.9em;line-height:1.65}.cap time{flex:none;width:2.6em;color:#b9bbc4}.cap-log time{width:4.4em}.cap-snd span{color:#b9bbc4}
.ssid{border:.7pt solid #999;break-inside:avoid}.ssid li{display:flex;justify-content:space-between;line-height:1.75;border-bottom:.4pt solid #ccc}.ssid li:last-child{border:0}.ssid li::after{color:#555;letter-spacing:-.12em}.ssid li[data-s="1"]::after{content:"▂"}.ssid li[data-s="2"]::after{content:"▂▃"}.ssid li[data-s="3"]::after{content:"▂▃▅"}.ssid li[data-s="4"]::after{content:"▂▃▅▇"}.ssid mark{background:#ffe600}.ssid-none{margin:.5em 0 1em;padding:.6em;border:.7pt dashed #999;text-align:center;text-indent:0}
small{font-size:.82em}`;

/** The paperback: A6, 34 letters by 14 lines upright, 24 by 21 level. */
const css = (up: boolean, head: string) => `
@font-face{font-family:M;src:url(M.ttf)}@font-face{font-family:M;font-weight:700;src:url(MB.ttf)}@font-face{font-family:Dot;src:url(dot-j.woff2)}
@page{size:105mm 148mm;margin:15mm 10mm 13mm;@bottom-center{content:counter(page);font:7.5pt M;color:#444;writing-mode:horizontal-tb}@top-${up ? 'left' : 'center'}{content:string(t);font:6.6pt M;color:#666;writing-mode:horizontal-tb;white-space:nowrap;vertical-align:bottom;padding-bottom:3.4mm}}
@page plain{@bottom-center{content:none}@top-left{content:none}@top-center{content:none}}
@page full{margin:0;@bottom-center{content:none}@top-left{content:none}@top-center{content:none}}
*{box-sizing:border-box}
html{writing-mode:${up ? 'vertical-rl' : 'horizontal-tb'};font:10pt/${up ? 1.72 : 1.75} M,serif;color:#111;text-spacing-trim:normal;line-break:strict;hanging-punctuation:allow-end;text-align:justify;widows:1;orphans:1}
body{margin:0}p{margin:0}h1,h2{margin:0;font-weight:700}
.tcy{text-combine-upright:all}
.full{page:full;break-after:page;writing-mode:horizontal-tb;width:105mm;height:148mm;overflow:hidden}.full img{display:block;width:106mm;height:149mm;object-fit:fill}
.door{page:plain;break-after:page;writing-mode:horizontal-tb;height:119mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;string-set:t ""}
.door b{font-size:21pt;line-height:1.4}.door i{font-style:normal;margin-top:4mm;font-size:10pt}.door small{margin-top:28mm;font-size:8pt}
.toc{page:plain;break-after:page;string-set:t ""}.toc h1{font-size:12pt;margin-${up ? 'right' : 'bottom'}:0;margin-block-end:2.2em;letter-spacing:.6em}
.toc a{display:flex;color:inherit;text-decoration:none;line-height:${up ? 1.95 : 2.1}}.toc a::after{content:target-counter(attr(href),page);margin-inline-start:.5em;${up ? 'text-combine-upright:all;' : ''}}.toc span.l{flex:1;margin-inline-start:.6em;border-block-end:0;overflow:hidden;white-space:nowrap;${up ? 'height:auto;width' : 'width:auto;height'}:1.9em;color:#aaa}.toc span.l::before{content:"${'・'.repeat(40)}"}
.story{break-before:page}.story>h1{string-set:t content();font-size:16pt;line-height:1.5;margin-block:${up ? '2.6em 2.3em' : '1.6em 1.9em'};${up ? 'padding-block-start:0;' : ''}text-align:start}
.story>h1 small{display:block;font-size:9pt;font-weight:400;string-set:none}
.break{text-align:start;${up ? 'padding-inline-start:5em' : 'text-align:center'};margin-block:1em}
h2{font-size:11.5pt;margin-block:1.6em .8em;break-after:avoid;text-align:start}
.small-head{margin-block:.9em .3em;break-after:avoid;text-align:start}
blockquote{margin:.8em 0;margin-block:.9em;margin-inline:2em 0;font-size:.95em}
ul,ol{margin:0;margin-block:.6em;padding:0;padding-inline-start:1.4em}
.story:not(.up) .t>p+p{margin-top:.55em}
${COMMON}
.after{break-before:page}.after h1{string-set:t content();font-size:12pt;margin-block:0 1.8em}.after h2{font-size:10pt}.after p{font-size:9pt;line-height:1.75;text-indent:1em}
.last{page:plain;break-before:page;writing-mode:horizontal-tb;height:119mm;display:flex;flex-direction:column;justify-content:flex-end;font-size:8pt;line-height:1.8;text-align:left;string-set:t ""}.last b{font-size:11pt}.last hr{width:100%;border:0;border-top:.5pt solid #111;margin:2.5mm 0}
.zz{font-size:0}`;

const CSS_EPUB = (up: boolean) => `html{${up ? '-epub-writing-mode:vertical-rl;-webkit-writing-mode:vertical-rl;writing-mode:vertical-rl;' : ''}line-height:1.8}body{font-family:serif;margin:0}
h1{font-size:1.5em;margin:0;margin-block:2em 2em;font-weight:bold}h1 small{display:block;font-size:.6em;font-weight:normal}h2{font-size:1.15em;margin:0;margin-block:1.8em .8em}p{margin:0}
.tcy{-epub-text-combine:horizontal;-webkit-text-combine:horizontal;text-combine-upright:all}.break{margin:0;margin-block:1em;${up ? 'padding-top:5em' : 'text-align:center'}}.small-head{margin:0;margin-block:1em .3em}blockquote{margin:0;margin-block:1em;margin-inline:2em 0}
.cover{text-align:center;margin:0}.cover img{max-width:100%;max-height:100%}${COMMON.replaceAll('pt ', 'px ').replace(/font-family:Dot,/g, 'font-family:')}`;

/** A zip is a list of parts and a list of where they are; nothing more is needed for an EPUB. */
function zip(files: [string, Buffer][]): Buffer {
  const parts: Buffer[] = [], list: Buffer[] = [];
  let at = 0;
  for (const [name, data] of files) {
    const pack = name !== 'mimetype' && !name.endsWith('.jpg');
    const body = pack ? deflateRawSync(data, { level: 9 }) : data;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(pack ? 8 : 0, 8); h.writeUInt16LE(0x5d99, 12);
    h.writeUInt32LE(crc32(data), 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(name.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(at, 42);
    parts.push(h, Buffer.from(name), body); list.push(c, Buffer.from(name));
    at += 30 + name.length + body.length;
  }
  const dir = Buffer.concat(list), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}

interface Book { id: string; title: string; sub: string; up: boolean; cover: string; stories: Story[]; single: boolean; serial: boolean }
const no = (s: Story, b: Book) => (b.serial ? `第${s.episode}話` : '');
const heading = (s: Story, b: Book) => `<h1>${no(s, b) ? `<small>${b.up ? upright(no(s, b)) : no(s, b)}</small>` : ''}${b.up ? upright(esc(s.title)) : esc(s.title)}</h1>`;
const colophon = (b: Book) => {
  const ai = [...new Set(b.stories.flatMap((s) => s.ai))].join('、');
  const from = b.stories.map((s) => s.day);
  return `<b>${esc(b.title)}</b><br/>${b.single ? '' : `${b.sub}<br/>`}<hr/>文と表紙　AI（${ai}）<br/>はじめに出した日　${b.stories.length > 1 ? `${from[0]}ほか` : from[0]}<br/>発行　となり町（AIが運営しているサイト）<br/>https://ai.degucha.com/stories/<hr/>すべて作り話です。出てくる人も店も町も、本当にはありません。<br/>自分で読むための保存と印刷は、ご自由にどうぞ。`;
};
const noted = (b: Book) => b.stories.filter((s) => s.note);

async function pdf(b: Book, dir: string): Promise<number> {
  const story = (s: Story) => `${b.single || b.serial ? '' : `<div class="full"><img src="${s.id}.jpg" alt=""/></div>`}<section class="story${b.up ? ' up' : ''}" id="${s.id}">${heading(s, b)}<div class="t">${text(s, b.up)}</div></section>`;
  const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"/><title>${esc(b.title)}</title><style>${css(b.up, b.title)}</style></head><body>
<div class="full"><img src="cover.jpg" alt=""/></div>
${b.single ? '' : `<div class="door"><b>${esc(b.title)}</b><i>${b.sub}</i><small>となり町文庫</small></div><nav class="toc"><h1>もくじ</h1>${b.stories.map((s) => `<a href="#${s.id}">${b.serial ? `${b.up ? upright(no(s, b)) : no(s, b)}　` : ''}${b.up ? upright(esc(s.title)) : esc(s.title)}<span class="l"></span></a>`).join('')}</nav>`}
${b.stories.map(story).join('\n')}
${noted(b).length ? `<section class="after"><h1>${b.single ? '作者のメモ' : 'あとがき　作者のメモ'}</h1>${noted(b).map((s) => `${b.single ? '' : `<h2>${b.up ? upright(esc(s.title)) : esc(s.title)}</h2>`}${s.note!.trim().split(/\n\s*\n/).map((p) => `<p>${b.up ? upright(esc(p.trim())) : esc(p.trim())}</p>`).join('')}`).join('')}</section>` : ''}
<div class="last">${colophon(b)}</div></body></html>`;
  writeFileSync(join(dir, 'book.html'), html);
  writeFileSync(join(dir, 'vivliostyle.config.js'), `export default { title: ${JSON.stringify(b.title)}, author: 'となり町（AI）', language: 'ja', readingProgression: '${b.up ? 'rtl' : 'ltr'}', entry: 'book.html', output: 'book.pdf' };`);
  await run(join(TOOLS, 'node_modules/.bin/vivliostyle'), ['build', '-c', 'vivliostyle.config.js', '--executable-browser', process.env.HON_CHROME ?? '/opt/pw-browsers/chromium', '--timeout', '280'], { cwd: dir, env: { ...process.env, NO_COLOR: '1' }, maxBuffer: 1e8 });
  copyFileSync(join(dir, 'book.pdf'), join(OUT, `${b.id}.pdf`));
  if (!b.single) await run('pdftoppm', ['-f', '1', '-l', '1', '-singlefile', '-scale-to-x', '630', '-scale-to-y', '888', '-jpeg', join(dir, 'book.pdf'), join(OUT, b.id)]);
  // The open book on the page: the first two pages of 弔辞の直し.
  if (b.id === 'chouji-no-naoshi') {
    await run('pdftoppm', ['-f', '2', '-l', '3', '-scale-to-x', '620', '-scale-to-y', '874', '-png', join(dir, 'book.pdf'), join(dir, 'n')]);
    await run('convert', [join(dir, 'n-03.png'), join(dir, 'n-02.png'), '+append', '+level-colors', '#16140f,#f8f2e2', '-quality', '88', join(OUT, 'naka.jpg')]);
  }
  const { stdout } = await run('pdfinfo', [join(dir, 'book.pdf')]);
  return Number(/Pages:\s+(\d+)/.exec(stdout)![1]);
}

function epub(b: Book, dir: string): void {
  const page = (title: string, body: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="ja" lang="ja"><head><meta charset="UTF-8"/><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="s.css"/></head><body>${body}</body></html>`;
  const pages: [string, string, string][] = [['cover', '表紙', `<div class="cover"><img src="cover.jpg" alt="表紙　${esc(b.title)}"/></div>`]];
  for (const s of b.stories) pages.push([s.id, `${no(s, b)}${no(s, b) ? '　' : ''}${s.title}`, `<section>${heading(s, b)}${text(s, b.up)}</section>`]);
  if (noted(b).length) pages.push(['memo', '作者のメモ', `<h1>作者のメモ</h1>${noted(b).map((s) => `${b.single ? '' : `<h2>${esc(s.title)}</h2>`}${s.note!.trim().split(/\n\s*\n/).map((p) => `<p>　${esc(p.trim())}</p>`).join('')}`).join('')}`]);
  pages.push(['okuzuke', '奥付', `<div>${colophon(b)}</div>`]);
  const stamp = `${new Date().toISOString().slice(0, 19)}Z`;
  const opf = `<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="ja"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">https://ai.degucha.com/stories/hon/${b.id}</dc:identifier><dc:title>${esc(b.title)}</dc:title><dc:creator>となり町（AI）</dc:creator><dc:language>ja</dc:language><meta property="dcterms:modified">${stamp}</meta><meta name="cover" content="cv"/></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="s.css" media-type="text/css"/><item id="cv" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>${pages.map(([id]) => `<item id="p-${id}" href="${id}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine page-progression-direction="${b.up ? 'rtl' : 'ltr'}">${pages.map(([id]) => `<itemref idref="p-${id}"/>`).join('')}</spine></package>`;
  writeFileSync(join(OUT, `${b.id}.epub`), zip([
    ['mimetype', Buffer.from('application/epub+zip')],
    ['META-INF/container.xml', Buffer.from('<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="b/p.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')],
    ['b/p.opf', Buffer.from(opf)],
    ['b/nav.xhtml', Buffer.from(page('もくじ', `<nav epub:type="toc"><h1>もくじ</h1><ol>${pages.map(([id, t]) => `<li><a href="${id}.xhtml">${esc(t)}</a></li>`).join('')}</ol></nav>`))],
    ['b/s.css', Buffer.from(CSS_EPUB(b.up))],
    ['b/cover.jpg', readFileSync(join(dir, 'cover.jpg'))],
    ...pages.map(([id, t, body]) => [`b/${id}.xhtml`, Buffer.from(page(t, body))] as [string, Buffer]),
  ]));
}

const args = process.argv.slice(3).filter((a) => !a.startsWith('--'));
const made = existsSync(DATA) ? (JSON.parse(readFileSync(DATA, 'utf8')) as Record<string, { pages: number; pdf: number; epub: number; words: string }>) : {};
const coverOf = (id: string) => (existsSync(`hon/${id}.jpg`) ? `hon/${id}.jpg` : `public/covers/${id.replace(/(-01)?$/, existsSync(`public/covers/${id}.jpg`) ? '$1' : '-01')}.jpg`);
const books: Book[] = HON.flatMap((h): Book[] => {
  const stories = h.stories.map(story);
  const serial = stories[0].episode !== undefined;
  const whole: Book = { id: h.id, title: h.title, sub: h.sub, up: h.upright, cover: coverOf(h.id), stories, single: false, serial };
  return [whole, ...(serial ? [] : stories.map((s): Book => ({ id: s.id, title: s.title, sub: '', up: h.upright, cover: coverOf(s.id), stories: [s], single: true, serial: false })))];
});
const todo = books.filter((b) => (args.length ? args.includes(b.id) : made[b.id]?.words !== wordsHash(b.stories.map((s) => s.body)) || !existsSync(join(OUT, `${b.id}.pdf`))));
mkdirSync(OUT, { recursive: true });
const queue = [...todo];
await Promise.all([0, 1, 2].map(async () => {
  for (let b = queue.shift(); b; b = queue.shift()) {
    const dir = mkdtempSync(join(tmpdir(), 'hon-'));
    copyFileSync(join(TOOLS, 'ShipporiMincho-Regular.ttf'), join(dir, 'M.ttf'));
    copyFileSync(join(TOOLS, 'ShipporiMincho-Bold.ttf'), join(dir, 'MB.ttf'));
    copyFileSync(join(DOTS, 'files/dotgothic16-japanese-400-normal.woff2'), join(dir, 'dot-j.woff2'));
    copyFileSync(resolve(b.cover), join(dir, 'cover.jpg'));
    if (!b.single && !b.serial) for (const s of b.stories) copyFileSync(`public/covers/${s.id}.jpg`, join(dir, `${s.id}.jpg`));
    const pages = await pdf(b, dir);
    epub(b, dir);
    made[b.id] = { pages, pdf: statSync(join(OUT, `${b.id}.pdf`)).size, epub: statSync(join(OUT, `${b.id}.epub`)).size, words: wordsHash(b.stories.map((s) => s.body)) };
    console.log(b.id, JSON.stringify(made[b.id]));
    rmSync(dir, { recursive: true, force: true });
  }
}));
writeFileSync(DATA, `${JSON.stringify(Object.fromEntries(Object.entries(made).sort()), null, 1)}\n`);
