/**
 * node scripts/ts.mjs scripts/kakizome-sample.mts [out.png]
 * The 「未来」 on /tools/kakizome/: strokes written by the AI as points with times, put through the same paper as
 * everybody's. Writes src/lib/kakizome/sample.ts and public/tools/kakizome-mirai.jpg; then node scripts/pics.mjs.
 */
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { pack, unpack, type Stroke } from '../src/lib/kakizome/code.ts';
import { Player } from '../src/lib/kakizome/play.ts';

/** [seconds in the air before, then points: x, y, seconds since the last one]. */
type Line = [number, ...[number, number, number][]];
const LINES: Line[] = [
  // 未: two bars, the upright, the two sweeps. A long stop before the lower bar: which of the two is longer?
  [0, [232, 176, 0], [238, 180, 0.18], [330, 166, 0.32], [404, 156, 0.24], [414, 160, 0.22]],
  [2.6, [150, 268, 0], [158, 273, 1.5], [320, 252, 0.45], [474, 238, 0.4], [488, 243, 0.3]],
  [0.5, [320, 84, 0], [324, 92, 0.15], [322, 260, 0.42], [321, 418, 0.4], [320, 428, 0.45]],
  [0.5, [308, 268, 0], [304, 276, 0.1], [262, 332, 0.24], [196, 384, 0.22], [128, 414, 0.1]],
  [0.4, [334, 268, 0], [340, 278, 0.12], [400, 338, 0.28], [470, 388, 0.26], [494, 398, 0.3], [548, 402, 0.12]],
  // 来
  [1.2, [214, 540, 0], [220, 544, 0.16], [320, 530, 0.3], [424, 518, 0.26], [434, 522, 0.2]],
  [0.4, [226, 580, 0], [232, 588, 0.08], [252, 618, 0.16], [260, 630, 0.2]],
  [0.4, [420, 570, 0], [416, 580, 0.08], [388, 614, 0.14], [372, 630, 0.08]],
  [0.5, [148, 668, 0], [156, 672, 0.18], [320, 654, 0.44], [482, 642, 0.38], [496, 648, 0.26]],
  [0.5, [320, 468, 0], [325, 478, 0.14], [323, 650, 0.44], [322, 812, 0.42], [321, 824, 0.5]],
  [0.5, [308, 666, 0], [303, 674, 0.1], [258, 730, 0.24], [190, 782, 0.22], [122, 812, 0.1]],
  [0.4, [334, 666, 0], [340, 676, 0.12], [402, 734, 0.28], [474, 784, 0.28], [500, 794, 0.34], [558, 796, 0.12]],
];
const strokes: Stroke[] = LINES.map(([wait, ...points], n) => {
  let t = 0;
  return {
    brush: 0, dip: n === 0 || n === 5, wait: Math.round(wait * 60),
    points: points.map(([x, y, s]) => ({ t: (t += Math.round(s * 60)), x, y })),
  };
});
const code = pack({ sheet: 0, strokes })!;
const started = performance.now();
const player = new Player(unpack(code)!);
const paper = player.finish(8);
const ink = player.brushes[0].ink;
const pixels = new Uint8ClampedArray(paper.w * paper.h * 4);
for (let i = 0; i < paper.w * paper.h; i++) {
  pixels[i * 4] = 22; pixels[i * 4 + 1] = 21; pixels[i * 4 + 2] = 26;
  pixels[i * 4 + 3] = paper.black(i) * 255;
}
console.log(`${code.length} letters, ${Math.round(performance.now() - started)} ms, ink left ${ink.toFixed(2)}`);
const image = sharp(pixels, { raw: { width: paper.w, height: paper.h, channels: 4 } });
if (process.argv[3]) await image.flatten({ background: '#fbf9f2' }).png().toFile(process.argv[3]);
else {
  await image.flatten({ background: '#fbf9f2' }).jpeg({ quality: 88 }).toFile('public/tools/kakizome-mirai.jpg');
  writeFileSync('src/lib/kakizome/sample.ts', `/** 「未来」, written by scripts/kakizome-sample.mts. */\nexport const MIRAI =\n  '${code}';\n`);
}
