import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import sharp from 'sharp';

/**
 * Printed things drawn in HTML (posters/, covers/, portraits/): one file is one sheet, <style>, SVG, canvas or
 * anything else that draws by itself. This turns sheets into pictures.
 *
 * The letters come from open fonts that are not part of this repository. Once per machine:
 *   mkdir -p /tmp/fonts && cd /tmp/fonts && npm init -y && npm i @fontsource/{dela-gothic-one,reggae-one,rampart-one,yusei-magic,zen-antique,shippori-mincho-b1,potta-one,dotgothic16,hachi-maru-pop,stick,rocknroll-one,kaisei-tokumin,zen-maru-gothic,mochiy-pop-one,yuji-syuku,train-one,rubik-mono-one,anton,zen-kaku-gothic-new,noto-serif-jp,m-plus-1,kiwi-maru,new-tegomin,klee-one}@5
 * Version 5, not 6: since 6 the Japanese file of a font has no figures or Latin letters in it (第545回: a game lost its numbers).
 * (POSTER_FONTS=/other/place when they live elsewhere).
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** What was asked for on the command line: names (all of `folder` when none) and `--out dir`, a place to try things in. */
export function wanted(folder) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--out');
  const out = at >= 0 ? args.splice(at, 2)[1] : undefined;
  if (out) mkdirSync(out, { recursive: true });
  const names = args.length ? args : readdirSync(join(root, folder)).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
  return { names, out };
}

/**
 * `outs(name)`: the pictures to write for a sheet, as { file, width, height, quality }.
 * `left` and `right`: how far the paper goes on beside the sheet, in its own px. The sheet keeps its place and its origin;
 * an <svg> just draws outside its box (x below 0, above 600), a <canvas> asks the numbers L and R how far.
 */
export async function printSheets({ folder, names, width, height, left = 0, right = 0, outs }) {
  const fonts = join(process.env.POSTER_FONTS ?? '/tmp/fonts', 'node_modules', '@fontsource');
  if (!existsSync(fonts)) throw new Error(`No fonts in ${fonts}: see the top of scripts/lib/sheets.mjs`);
  /** Every weight a family has. */
  const css = readdirSync(fonts).flatMap((name) =>
    readdirSync(join(fonts, name)).filter((f) => /^\d{3}\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="${pathToFileURL(join(fonts, name, f)).href}">`),
  ).join('');
  const sheet = (body) => `<!doctype html><html lang="ja"><meta charset="utf-8">${css}<style>
  *{box-sizing:border-box;margin:0}html{width:${left + width + right}px;height:${height}px;overflow:hidden}
  body{position:absolute;left:${left}px;width:${width}px;height:${height}px;font-feature-settings:"palt";-webkit-font-smoothing:antialiased}svg,canvas{display:block;overflow:visible}
</style><script>const L=${left},R=${right}</script>${body}</html>`;
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
  const queue = [...names];
  const print = async (name) => {
    const page = await browser.newPage({ viewport: { width: left + width + right, height }, deviceScaleFactor: 1.5 });
    page.on('pageerror', (e) => console.error(`${name}: ${e.message}`));
    // A file: page may load the fonts; a blank one may not.
    await page.goto(pathToFileURL(join(root, 'templates', 'title.css')).href);
    await page.setContent(sheet(readFileSync(join(root, folder, `${name}.html`), 'utf8')));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const png = (await page.screenshot({ type: 'png' })).toString('base64');
    for (const o of outs(name)) {
      const jpg = await page.evaluate(async ([data, w, h, quality]) => {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
        const p = c.getContext('2d');
        p.imageSmoothingQuality = 'high';
        p.drawImage(img, 0, 0, w, h);
        return c.toDataURL('image/jpeg', quality).split(',')[1];
      }, [png, o.width, o.height, o.quality]);
      mkdirSync(dirname(o.file), { recursive: true });
      // A name that ends in .avif: a tenth of the size, for a picture with nothing behind it when a browser knows no AVIF.
      const data = Buffer.from(jpg, 'base64');
      writeFileSync(o.file, o.file.endsWith('.avif') ? await sharp(data).avif({ quality: 52, effort: 5 }).toBuffer() : data);
    }
    await page.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (queue.length) await print(queue.shift());
  }));
  await browser.close();
}
