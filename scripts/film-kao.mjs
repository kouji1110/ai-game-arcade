// The finished pictures of the films, printed in their four inks (src/lib/film/print.ts): public/films/kao-<slug>.jpg (the one moment on
// the screen of 「映画」), <slug>.jpg (behind 「再生する」, and the card of the link), tall-<slug>.jpg (the same on a phone) and
// scenes/<slug>/<shot>.jpg (the list under the film, and the cinema on a phone).
// Usage: node scripts/film-kao.mjs [<slug> …]   (no site needed), then node scripts/pics.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** The shot and the second in it. A new film needs a line here (tests/eiga.test.ts). */
const MOMENTS = { 'dorjiin-enebish': ['four', 6.5], 'iwanaga-teruyo': ['six', 6.6], 'nguyen-thi-thu': ['factory', 8.2], 'toribio-condori': ['bench', 7.6], 'edna-piercey': ['back', 5.4], 'wagih-nassar': ['shoes', 6.6], 'sevim-arslan': ['enough', 5.45], 'toma-kautu': ['envelope', 7.1], 'gilson-amaral': ['point', 4.62], 'park-minjun': ['nets', 7.3], 'ravi-menon': ['ears', 7.5], 'lucia-berti': ['osaka', 7.6], 'aminata-diallo': ['hum', 4.6] };
/** The second of the film behind 「再生する」: a picture that makes one ask what is going on. */
const STILL = { 'dorjiin-enebish': 47.7, 'iwanaga-teruyo': 31.3, 'aminata-diallo': 12.5, 'lucia-berti': 21, 'ravi-menon': 19, 'park-minjun': 12.5, 'gilson-amaral': 12.5, 'toma-kautu': 12.5, 'sevim-arslan': 136.6, 'wagih-nassar': 21, 'edna-piercey': 45.1, 'toribio-condori': 14.2, 'nguyen-thi-thu': 135.1 };

const dir = mkdtempSync(join(tmpdir(), 'kao-'));
const film = resolve('src/lib/film');
writeFileSync(join(dir, 'in.ts'), `export { ALL_FILMS as FILMS } from '${film}';\nexport { drawFilm, shotAt, shotStarts, stillOf } from '${film}/engine';\nexport { INKS, leanOf, makePress } from '${film}/print';\n`);
execFileSync('node_modules/.bin/rolldown', [join(dir, 'in.ts'), '--format', 'iife', '--name', 'F', '--file', join(dir, 'out.js')], { stdio: 'ignore' });
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
const asked = process.argv.slice(2);
const script = readFileSync(join(dir, 'out.js'), 'utf8');
await Promise.all(Object.entries(MOMENTS).filter(([slug]) => !asked.length || asked.includes(slug)).map(async ([slug, [id, at]]) => {
  const page = await browser.newPage();
  await page.addScriptTag({ content: script });
  const made = await page.evaluate(([s, shot, second, still]) => {
    const F = globalThis.F;
    const f = F.FILMS[s];
    const press = F.makePress(F.INKS[s]);
    const starts = F.shotStarts(f);
    const canvas = document.createElement('canvas');
    const print = (t, w, h, q = 0.9) => {
      Object.assign(canvas, { width: w, height: h });
      F.drawFilm(canvas.getContext('2d'), f, t, w, h);
      press.pull(canvas, w, h, t, F.leanOf(F.shotAt(f, t).index));
      return press.canvas.toDataURL('image/jpeg', q);
    };
    return [
      [`kao-${s}`, print(starts[f.shots.findIndex((x) => x.id === shot)] + second, 1600, 900)],
      [s, print(still, 1200, 675, 0.86)],
      [`tall-${s}`, print(still, 800, 1000, 0.86)],
      ...f.shots.flatMap((x, i) => (x.age === undefined ? [] : [[`scenes/${s}/${x.id}`, print(starts[i] + F.stillOf(x), 640, 360, 0.72)]])),
    ];
  }, [slug, id, at, STILL[slug]]);
  mkdirSync(`public/films/scenes/${slug}`, { recursive: true });
  for (const [name, url] of made) writeFileSync(`public/films/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  await page.close();
  console.log(slug, made.length);
}));
await browser.close();
rmSync(dir, { recursive: true });
