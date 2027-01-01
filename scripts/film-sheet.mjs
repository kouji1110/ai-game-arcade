// Every scene of a film as a row of small pictures in time, to see who stands still in it. One picture a film (or one a scene, larger).
// Usage: node scripts/film-sheet.mjs <folder> <slug> [<shot> …] [--n 6] [--tall]   (no site needed; --tall is a phone held upright)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2).filter((a) => a !== '--tall');
const tall = process.argv.includes('--tall');
const at = args.indexOf('--n');
const n = at < 0 ? 0 : Number(args.splice(at, 2)[1]);
const [out, slug, ...shots] = args;
const dir = mkdtempSync(join(tmpdir(), 'sheet-'));
const film = resolve('src/lib/film');
writeFileSync(join(dir, 'in.ts'), `export { ALL_FILMS as FILMS } from '${film}';\nexport { drawFilm, shotStarts } from '${film}/engine';\nexport { INKS, leanOf, makePress } from '${film}/print';\n`);
execFileSync('node_modules/.bin/rolldown', [join(dir, 'in.ts'), '--format', 'iife', '--name', 'F', '--file', join(dir, 'out.js')], { stdio: 'ignore' });
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.addScriptTag({ content: readFileSync(join(dir, 'out.js'), 'utf8') });
const url = await page.evaluate(([s, only, count, phone]) => {
  const F = globalThis.F;
  const f = F.FILMS[s];
  const press = F.makePress(F.INKS[s]);
  const starts = F.shotStarts(f);
  const rows = f.shots.map((x, i) => [x, i]).filter(([x]) => !only.length || only.includes(x.id));
  const cols = count || (only.length ? 6 : 5);
  const [w, h] = phone ? [234, 300] : only.length ? [480, 270] : [320, 180];
  const sheet = document.createElement('canvas');
  Object.assign(sheet, { width: w * cols, height: (h + 16) * rows.length });
  const c = sheet.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, sheet.width, sheet.height);
  const canvas = document.createElement('canvas');
  rows.forEach(([shot, i], row) => {
    const long = (starts[i + 1] ?? starts[i] + shot.dur) - starts[i];
    for (let k = 0; k < cols; k++) {
      const t = 0.8 + ((long - 1.2) * k) / (cols - 1);
      Object.assign(canvas, { width: w * 2, height: h * 2 });
      F.drawFilm(canvas.getContext('2d'), f, starts[i] + t, w * 2, h * 2);
      press.pull(canvas, w * 2, h * 2, starts[i] + t, F.leanOf(i));
      c.drawImage(press.canvas, k * w, row * (h + 16) + 16, w, h);
      c.fillStyle = '#000';
      c.font = '13px sans-serif';
      c.fillText(k ? t.toFixed(1) : `${shot.id}  ${shot.age ?? ''}  ${t.toFixed(1)}`, k * w + 4, row * (h + 16) + 13);
    }
  });
  return sheet.toDataURL('image/jpeg', 0.8);
}, [slug, shots, n, tall]);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, `${[slug, ...shots].join('-')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
rmSync(dir, { recursive: true });
