/** node scripts/ts.mjs scripts/takoyaki-pan.mts — the pan of 「たこ焼きは何個ある？」, worked out here so that no page has to. */
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { pixel } from '../src/lib/damashie/takoyaki';

const [w, h] = [1600, 1200];
const SUB = 2;
const data = Buffer.alloc(w * h * 3);
const step = 1000 / (w * SUB);
for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 3) {
  const sum = [0, 0, 0];
  for (let b = 0; b < SUB; b++) for (let a = 0; a < SUB; a++) {
    pixel((x * SUB + a + 0.5) * step, (y * SUB + b + 0.5) * step).forEach((v, q) => (sum[q]! += v));
  }
  sum.forEach((v, q) => (data[i + q] = Math.round(v / (SUB * SUB))));
}
// The best quality that stays under 250 KB
let jpg = Buffer.alloc(0);
for (let quality = 90; quality >= 50; quality -= 2) {
  jpg = await sharp(data, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality, mozjpeg: true }).toBuffer();
  if (jpg.length <= 250_000) {
    console.log(`quality ${quality}, ${jpg.length} bytes`);
    break;
  }
}
writeFileSync('public/damashie/takoyaki-pan.jpg', jpg);
