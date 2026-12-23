#!/usr/bin/env node
// Usage: node scripts/ichiman-sample.mjs   (約30秒。そのあと scripts/ichiman-thumb.mjs)
// 「らくがきの、1万年後」のはじめの画面で歩く先祖たち（本当に1万年まわした家系）と、
// 「おまかせ」の絵を public/play/ichiman-nen/sample.js に書く。体や計算を変えたら、もう一度走らせる。
import { writeFileSync } from 'node:fs';

const dir = new URL('../public/play/ichiman-nen/', import.meta.url);
const out = new URL('sample.js', dir);
const load = (f) => import(new URL(f, dir).href);
const ring = (c, x, y, rx, ry = rx, n = 24) => ({ c, pts: Array.from({ length: n + 1 }, (_, i) => [Math.round(x + rx * Math.cos((i / n) * Math.PI * 2)), Math.round(y + ry * Math.sin((i / n) * Math.PI * 2))]) });
const line = (c, ...pts) => ({ c, pts });
/** 「おまかせ」で出る絵。 */
const STARTERS = [
  [ring(1, 180, 130, 56, 46), line(0, [160, 170], [148, 262]), line(0, [202, 170], [214, 262])],
  [ring(3, 170, 160, 70, 34), ring(3, 258, 116, 30, 25), line(0, [114, 172], [108, 262]), line(0, [142, 184], [146, 262]), line(0, [204, 184], [200, 262]), line(0, [228, 172], [234, 262]), line(0, [108, 148], [70, 104])],
  [line(4, [58, 256], [112, 240], [176, 258], [240, 240], [304, 256])],
  [ring(2, 180, 150, 34, 30), line(2, [152, 146], [98, 112], [56, 262]), line(2, [156, 164], [118, 162], [110, 262]), line(2, [204, 164], [244, 162], [250, 262]), line(2, [208, 146], [264, 112], [304, 262])],
  [ring(1, 180, 62, 32), line(0, [180, 92], [182, 182]), line(0, [181, 118], [126, 160]), line(0, [181, 118], [236, 156]), line(0, [182, 182], [148, 262]), line(0, [182, 182], [220, 262])],
  [line(0, [120, 46], [122, 154], [118, 262]), line(3, [121, 162], [234, 160]), line(0, [232, 160], [236, 262])],
  [ring(4, 150, 196, 74, 40), line(4, [214, 176], [252, 90]), ring(4, 262, 74, 26, 20), line(0, [110, 226], [104, 262]), line(0, [186, 226], [192, 262])],
  [ring(2, 180, 160, 74, 44), line(2, [106, 160], [58, 118]), line(2, [106, 164], [60, 206]), line(0, [196, 202], [190, 262])],
];
/**
 * 見せる家系。どれも、島を1万年まわして本当に出てきたもの。
 * keep は、いまの sample.js のその番号をそのまま残す（公開した日の計算で出た2本。同じ種では、もう出てこない）。
 */
const FAMILIES = [{ keep: 0 }, { starter: 1, seed: 25, home: 'tani' }, { keep: 1 }, { starter: 4, seed: 28, home: 'tani' }];
const [{ createIsland, found }, { CRAYONS }, now] = await Promise.all(['evolve.js', 'draw.js', 'sample.js'].map(load));
const STEPS = 13;
const sample = FAMILIES.map(({ keep, starter, seed, home }) => {
  if (keep !== undefined) return now.SAMPLE.filter((line) => line[line.length - 1].home !== 'tani')[keep].map((q) => ({ ...q, home: q.home ?? 'hara' }));
  const isle = createIsland({ ...found(STARTERS[starter], CRAYONS), name: 'x' }, seed);
  isle.begin();
  while (isle.world.gen < 100) isle.age();
  const { world } = isle;
  const best = world.folk.filter((c) => c.home === home && (home !== 'tani' || c.loft > 0.9)).sort((a, b) => b.v - a.v)[0];
  const all = [];
  for (let c = world.book.get(best.id); c; c = world.book.get(c.mom)) all.unshift(c);
  console.log('seed', seed, 'line', all.length, 'v', best.v.toFixed(1), 'kinds', world.kinds.filter((k) => k.known).length);
  const pick = [...new Set(Array.from({ length: STEPS }, (_, n) => all[Math.round((n * (all.length - 1)) / (STEPS - 1))]))].map((c) => ({ gen: c.gen, home: c.home, strokes: c.strokes, gait: c.gait, fang: c.fang }));
  pick[pick.length - 1].gen = 100;
  return pick;
});
writeFileSync(out, `/* scripts/ichiman-sample.mjs が書く。手で直さない。 */\nexport const STARTERS = ${JSON.stringify(STARTERS)};\nexport const SAMPLE = ${JSON.stringify(sample)};\n`);
