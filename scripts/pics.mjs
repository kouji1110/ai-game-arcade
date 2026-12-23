#!/usr/bin/env node
// Usage: node scripts/pics.mjs            (after adding or changing any picture under public/)
// Makes the small AVIF copies the pages send (public/_img/<width>/<path>.avif, about a tenth of the JPEG) and the list
// of them, src/data/pics.json, which src/lib/pic.ts reads. The JPEGs stay: they are the originals, what is shown to a
// browser that knows no AVIF (server/app.ts), and what is saved and shared. Only what changed is made again.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { PIC_KINDS, picFile, widthsOf } from './lib/pic-kinds.mjs';

const LIST = 'src/data/pics.json';
const old = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : {};
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(join('public', dir))) {
    const path = dir ? `${dir}/${name}` : name;
    if (name.startsWith('_') || name === 'og') continue;
    if (statSync(join('public', path)).isDirectory()) walk(path);
    else if (widthsOf(path)) files.push(path);
  }
};
walk('');
sharp.concurrency(1);
const list = {};
const jobs = [];
for (const path of files.sort()) {
  const data = readFileSync(join('public', path));
  const v = createHash('sha1').update(data).digest('hex').slice(0, 8);
  const { width } = await sharp(data).metadata();
  const w = widthsOf(path).filter((x, i, all) => x <= width || i === all.findIndex((y) => y >= width)).map((x) => Math.min(x, width));
  list[path] = { v, w: [...new Set(w)] };
  for (const x of list[path].w) if (old[path]?.v !== v || !existsSync(join('public', picFile(path, x)))) jobs.push([path, x]);
}
let done = 0;
await Promise.all([0, 1, 2].map(async () => {
  while (jobs.length) {
    const [path, x] = jobs.shift();
    const out = join('public', picFile(path, x));
    mkdirSync(dirname(out), { recursive: true });
    await sharp(join('public', path)).resize(x).avif({ quality: 46, effort: 2, chromaSubsampling: '4:2:0' }).toFile(out);
    done++;
    if (done % 50 === 0) console.log(`${done}, ${jobs.length} to go`);
  }
}));
// Copies whose picture is gone, or that are of a width no longer used.
const wanted = new Set(Object.entries(list).flatMap(([path, { w }]) => w.map((x) => picFile(path, x))));
let gone = 0;
const sweep = (dir) => {
  if (!existsSync(join('public', dir))) return;
  for (const name of readdirSync(join('public', dir))) {
    const path = `${dir}/${name}`;
    if (statSync(join('public', path)).isDirectory()) sweep(path);
    else if (!wanted.has(path)) rmSync(join('public', path)), gone++;
  }
};
sweep('_img');
writeFileSync(LIST, `{\n${Object.entries(list).map(([path, q]) => `  ${JSON.stringify(path)}: ${JSON.stringify(q)}`).join(',\n')}\n}\n`);
console.log(`${files.length} pictures of ${PIC_KINDS.length} kinds; made ${done}, removed ${gone}`);
