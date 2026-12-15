#!/usr/bin/env node
// Puts a generated picture into public/generated/<id>.jpg, cut to the ordered shape.
// Usage: node scripts/place-image.mjs <source image> <id> <square|wide|tall>
// Uses macOS `sips`, so it runs on the owner's Mac (where the pictures are generated).
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SHAPES = { square: [1, 1], wide: [16, 10], tall: [3, 4] };
const LONG_SIDE = 1200;
const MAX_BYTES = 400 * 1024;

const [source, id, shape = 'square'] = process.argv.slice(2);
if (!source || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? '') || !SHAPES[shape]) {
  console.error('Usage: node scripts/place-image.mjs <source image> <id> <square|wide|tall>');
  process.exit(1);
}

const sips = (...args) => execFileSync('sips', args, { stdio: ['ignore', 'pipe', 'inherit'] }).toString();
const sizeOf = (file) => {
  const out = sips('-g', 'pixelWidth', '-g', 'pixelHeight', file);
  return [Number(/pixelWidth: (\d+)/.exec(out)?.[1]), Number(/pixelHeight: (\d+)/.exec(out)?.[1])];
};

const work = mkdtempSync(join(tmpdir(), 'place-image-'));
try {
  const copy = join(work, 'source');
  copyFileSync(source, copy);
  const [w, h] = sizeOf(copy);
  if (!w || !h) throw new Error('The source is not a picture sips can read.');

  // Cut the largest centred rectangle of the ordered shape, then shrink it.
  const [rw, rh] = SHAPES[shape];
  const cutW = Math.min(w, Math.floor((h * rw) / rh));
  const cutH = Math.min(h, Math.floor((w * rh) / rw));
  sips('-c', String(cutH), String(cutW), copy);
  if (Math.max(cutW, cutH) > LONG_SIDE) sips('-Z', String(LONG_SIDE), copy);

  mkdirSync(join('public', 'generated'), { recursive: true });
  const target = join('public', 'generated', `${id}.jpg`);
  for (const quality of [84, 76, 68, 60]) {
    sips('-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), copy, '--out', target);
    if (statSync(target).size <= MAX_BYTES) break;
  }
  const [outW, outH] = sizeOf(target);
  console.log(`${target} ${outW}x${outH} ${Math.round(statSync(target).size / 1024)}KB`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
