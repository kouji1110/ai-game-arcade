#!/usr/bin/env node
// Usage: node scripts/musubi-thumbs.mjs [slug ...] [--size=960]     then: node scripts/pics.mjs
// The finished pictures of マニアック図鑑 第4巻, drawn by the same code that draws in the browser (src/lib/zukan/himo/), here in Node.
//   public/zukan/musubi/<slug>.webp     the whole sheet, see-through, rope and shadow
//   public/zukan/musubi/<slug>.jpg      square, on its own ground, for shared links and small cards
//   public/zukan/musubi/fune-run.webp   船のノット without the line that runs; nagare.webp: the line, one knot, to be repeated
//   public/zukan/musubi/hajime.webp     the beginning of the rope; himo.webp: one turn of it, for beside the words
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { LAY, SHADE, draw, sheetOf } from '../src/lib/zukan/himo/draw.ts';
import { open } from '../src/lib/zukan/himo/sheet.ts';
import { HEAD, LOG, STAGES, START, head, logline, piece } from '../src/lib/zukan/himo/stage.ts';
import { SCENES, nail } from '../src/lib/zukan/musubi-scenes.ts';

const out = 'public/zukan/musubi';
mkdirSync(out, { recursive: true });
const args = process.argv.slice(2);
const wanted = args.filter((a) => !a.startsWith('--'));
const N = Number(args.find((a) => a.startsWith('--size='))?.slice(7) ?? 960);
const json = (name) => JSON.parse(readFileSync(`src/data/musubi/${name}.json`, 'utf8'));
export const dataOf = ({ main, other, cords, cut }) => ({ main: main && open(json(main)), other: other && open(json(other)), cords: cords && json('cords'), cut: cut && json('gordian-cut') });

/** Rope and shadow on nothing. Twice as large as needed, then brought down. `more`: drawn wider than it is kept, for what is repeated. */
async function picture(lines, high, view = {}, wide = 16, y = 0, more = 0, right = 0) {
  const scale = (N / 16) * 2;
  const sheet = sheetOf(Math.round((wide + more * 2) * scale), Math.round(high * scale));
  draw(sheet, lines(scale), { scale, x: (more + right) * scale, y: y * scale, ...view });
  const { w, h, sw, sh } = sheet;
  const shadow = await sharp(Buffer.from(sheet.shade.buffer), { raw: { width: sw, height: sh, channels: 4 } }).resize(sw * SHADE, sh * SHADE, { kernel: 'cubic' }).extract({ left: 0, top: 0, width: w, height: h }).png().toBuffer();
  const both = await sharp(shadow).composite([{ input: Buffer.from(sheet.rgba.buffer), raw: { width: w, height: h, channels: 4 } }]).png().toBuffer();
  const small = await sharp(both).resize(Math.round(w / 2), Math.round(h / 2)).png().toBuffer();
  return more ? sharp(small).extract({ left: Math.round((more * scale) / 2), top: 0, width: Math.round((wide * scale) / 2), height: Math.round(h / 2) }).png().toBuffer() : small;
}
const keep = async (png, name) => {
  await sharp(png).webp({ quality: 88, alphaQuality: 92 }).toFile(`${out}/${name}.webp`);
  console.log(name);
};
for (const [slug, stage] of Object.entries(STAGES)) {
  if (wanted.length && !wanted.includes(slug)) continue;
  const data = dataOf(stage.needs);
  const at = (now) => picture((scale) => stage.lines({ ...START, ...now }, data, scale), stage.high, { turn: 0, cy: stage.yc });
  const png = await at({});
  await keep(png, slug);
  // The same without the line that runs out
  if (slug === 'fune') await keep(await at({ on: 1 }), 'fune-run');
  // The square one: the ground, what stands behind, the rope
  const scene = SCENES[slug];
  const u = N / 16;
  const h = Math.round(stage.high * u);
  // A square window on the sheet, so that the rope runs out of it on all sides
  const S = Math.min(N, h);
  const [ox, oy] = slug === 'hashi' ? [(N - S) / u, 0] : [(N - S) / 2 / u, 0];
  const layer = async (what) => ({ input: await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="${ox} ${oy} ${S / u} ${S / u}">${what}</svg>`)).png().toBuffer() });
  const nails = stage.nails.map(([x, y]) => nail(x, y)).join('');
  await sharp({ create: { width: S, height: S, channels: 3, background: scene.ground } })
    .composite([await layer(scene.svg + nails), { input: await sharp(png).extract({ left: Math.round(ox * u), top: 0, width: S, height: S }).png().toBuffer() }, await layer(scene.front ?? '')])
    .png().toBuffer().then((b) => sharp(b).resize(800, 800).jpeg({ quality: 88 }).toFile(`${out}/${slug}.jpg`));
}
if (!wanted.length || wanted.includes('hajime')) await keep(await picture(head, HEAD.high), 'hajime');
if (!wanted.length || wanted.includes('himo')) await keep(await picture((s) => piece(s, LAY), LAY, {}, 2.4), 'himo');
if (!wanted.length || wanted.includes('fune')) await keep(await picture((s) => logline(json('cords'), s), 5.2, {}, LOG.apart + LOG.spare * 2, 2.6, 2, LOG.spare), 'nagare');
// How much rope is on every sheet, and in every knot, in thicknesses
const long = Object.fromEntries(Object.entries(STAGES).map(([slug, stage]) => {
  const data = dataOf(stage.needs);
  const rope = stage.lines(START, data, 12).filter((l) => !l.one).reduce((sum, l) => sum + l.s[l.n - 1] - l.s[0], 0);
  return [slug, [+rope.toFixed(1), data.main ? +(data.main.frames[0].length - 11.2).toFixed(1) : 0]];
}));
const top = head(12)[0];
long.hajime = [+(top.s[top.n - 1] - top.s[0]).toFixed(1), 0];
writeFileSync('src/data/musubi/long.json', `${JSON.stringify(long)}\n`);
console.log(long);
