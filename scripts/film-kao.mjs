// The one moment of each film that stands on the screen of 「映画」 (/eiga/), public/films/kao-<slug>.jpg.
// Usage: node scripts/film-kao.mjs   (no site needed), then node scripts/pics.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** The shot and the second in it. A new film needs a line here (tests/eiga.test.ts). */
const MOMENTS = { 'wagih-nassar': ['shoes', 6.6], 'sevim-arslan': ['enough', 5.45], 'toma-kautu': ['envelope', 7.1], 'gilson-amaral': ['point', 4.62], 'park-minjun': ['nets', 7.3], 'ravi-menon': ['ears', 7.5], 'lucia-berti': ['osaka', 7.6], 'aminata-diallo': ['hum', 4.6] };

const dir = mkdtempSync(join(tmpdir(), 'kao-'));
const film = resolve('src/lib/film');
writeFileSync(join(dir, 'in.ts'), `export { FILMS } from '${film}';\nexport { drawFilm, shotStarts } from '${film}/engine';\n`);
execFileSync('node_modules/.bin/rolldown', [join(dir, 'in.ts'), '--format', 'iife', '--name', 'F', '--file', join(dir, 'out.js')], { stdio: 'ignore' });
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage();
await page.addScriptTag({ content: readFileSync(join(dir, 'out.js'), 'utf8') });
for (const [slug, [id, at]] of Object.entries(MOMENTS)) {
  const url = await page.evaluate(([s, shot, t]) => {
    const f = globalThis.F.FILMS[s];
    const canvas = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 });
    globalThis.F.drawFilm(canvas.getContext('2d'), f, globalThis.F.shotStarts(f)[f.shots.findIndex((x) => x.id === shot)] + t, 1600, 900);
    return canvas.toDataURL('image/jpeg', 0.9);
  }, [slug, id, at]);
  writeFileSync(`public/films/kao-${slug}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(slug);
}
await browser.close();
rmSync(dir, { recursive: true });
