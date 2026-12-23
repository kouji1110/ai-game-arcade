#!/usr/bin/env node
// Usage: node scripts/picture-story.mjs <slug> [--only 3,7] [--out dir]
// A story told in pictures only: pictures/<slug>/people.js (how things are drawn) and scenes.js (SCENES, one SVG
// string each, 1000x1000) → public/stories/<slug>/01.jpg … (1200x1200) and 01-s.jpg (720x720).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const take = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const only = take('--only')?.split(',').map(Number);
const out = take('--out');
const slug = args[0];
const from = join('pictures', slug);
if (!slug || !existsSync(from)) throw new Error('Which story? One of: ' + readdirSync('pictures').join(' '));
const dir = out ?? join('public', 'stories', slug);
mkdirSync(dir, { recursive: true });
const code = ['people.js', 'scenes.js'].map((f) => readFileSync(join(from, f), 'utf8')).join('\n');
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const probe = await browser.newPage();
const count = await probe.evaluate(`(()=>{${code}\nreturn SCENES.length})()`);
await probe.close();
const queue = Array.from({ length: count }, (_, i) => i + 1).filter((n) => !only || only.includes(n));
await Promise.all([0, 1, 2, 3].map(async () => {
  while (queue.length) {
    const n = queue.shift();
    const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 1.2 });
    page.on('pageerror', (e) => console.error(`${n}: ${e.message}`));
    await page.setContent('<!doctype html><style>body{margin:0}svg{display:block}</style><body>');
    await page.evaluate(`(()=>{${code}\ndocument.body.innerHTML=picture(SCENES[${n - 1}]())})()`);
    const png = (await page.screenshot()).toString('base64');
    for (const [small, size, q] of [['', 1200, 0.84], ['-s', 720, 0.82]]) {
      const jpg = await page.evaluate(async ([data, w, quality]) => {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        const c = Object.assign(document.createElement('canvas'), { width: w, height: w });
        const p = c.getContext('2d');
        p.imageSmoothingQuality = 'high';
        p.drawImage(img, 0, 0, w, w);
        return c.toDataURL('image/jpeg', quality).split(',')[1];
      }, [png, size, q]);
      writeFileSync(join(dir, `${String(n).padStart(2, '0')}${small}.jpg`), Buffer.from(jpg, 'base64'));
    }
    await page.close();
  }
}));
await browser.close();
console.log(`${count} pictures in ${dir}`);
