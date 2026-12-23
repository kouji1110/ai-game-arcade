#!/usr/bin/env node
// Usage: node scripts/kitta-hito-best.mjs
// 「切った人は、さいごに取る」: finds how to cut every cake so that the cutter keeps the most, and writes cakes.js.
// The stages are written by hand here; the daily and endless cakes are drawn from a seed. Uses every core; about a minute.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { CAKES, BERRY, THIN, WHOLE, distance, inside, outline, play } from '../public/play/kitta-hito/logic.js';

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ring = (n, r, from = -90, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [Math.round(cx + r * Math.cos(((from + (i * 360) / n) * Math.PI) / 180)), Math.round(cy + r * Math.sin(((from + (i * 360) / n) * Math.PI) / 180))]);

/** 題、形、いちご、板、部長の席、取る順番。 */
const STAGES = [
  ['まずは2人で', 'maru', ring(6, 92), null, undefined, ['chichi']],
  ['小さいので、ええ', 'maru', ring(6, 92), null, undefined, ['jii']],
  ['いちごは、こっち', 'shikaku', [[-80, -80], [-30, -84], [-82, -30], [70, 74]], null, undefined, ['ane']],
  ['板のねだん', 'maru', [[-84, 20], [84, 20], [-52, 84], [52, 84]], [0, -82, -4], undefined, ['otouto']],
  ['えんりょの、かたまり', 'naga', [[-110, 0], [-55, 0], [0, 0], [55, 0], [110, 0]], null, undefined, ['ren']],
  ['ふたりとも、大きいの', 'maru', ring(6, 92), null, undefined, ['chichi', 'ren']],
  ['とがってるの！', 'shikaku', ring(4, 90, 45), null, undefined, ['imouto', 'chichi']],
  ['種が、はさまる', 'naga', [[-115, -30], [-70, 28], [-20, -30], [30, 28]], null, undefined, ['baa', 'ane']],
  ['部長の、となり', 'maru', ring(6, 92), null, 90, ['bucho', 'chichi']],
  ['ハートを、割る', 'heart', [[-70, -60], [70, -60], [-34, 6], [34, 6], [0, 60]], null, undefined, ['ane', 'baa']],
  ['三日月は、1回で3つ', 'tsuki', [[-130, -30], [-130, 30], [-96, 0]], null, undefined, ['chichi', 'jii']],
  ['クリスマスの席順', 'maru', ring(8, 104), [0, 0, 8], undefined, ['otouto', 'ane', 'jii']],
  ['星の、とがり', 'hoshi', ring(5, 62, 90, 0, 12), null, undefined, ['imouto', 'chichi', 'ren']],
  ['家を、相続する', 'ie', [[-60, 0], [0, 0], [60, 0]], [0, 78, 0], undefined, ['chichi', 'otouto', 'baa']],
  ['雪だるまの、どこ？', 'yuki', [[-24, -90], [24, -90], [0, -62]], [0, 60, 6], 200, ['bucho', 'ane', 'otouto']],
  ['えんりょが、ふたり', 'sankaku', [[0, -90], [-84, 88], [84, 88], [0, 40]], null, undefined, ['ren', 'jii', 'ren']],
  ['左の長ぐつ', 'nagagutsu', [[70, -110], [70, -60], [70, -10], [-80, 96]], [20, 92, 0], 180, ['bucho', 'otouto', 'chichi', 'baa']],
  ['大みそかの、8時', 'shikaku', ring(8, 98, 22), [0, 0, -6], 0, ['chichi', 'imouto', 'bucho', 'ane']],
  ['年始の、あいさつ', 'heart', [[-90, -50], [-50, -84], [50, -84], [90, -50], [0, 80]], [0, -10, 0], undefined, ['ren', 'chichi', 'otouto', 'jii', 'ane']],
  ['ぜんいん', 'maru', ring(10, 106), [0, 0, 10], 45, ['jii', 'chichi', 'ane', 'imouto', 'bucho']],
];

function drawn(r) {
  const shapes = Object.keys(CAKES);
  const shape = shapes[Math.floor(r() * shapes.length)];
  const ol = outline(shape);
  const n = 2 + Math.floor(r() * 3);
  const pool = ['chichi', 'jii', 'ane', 'otouto', 'baa', 'ren', 'imouto', 'bucho'];
  const who = [];
  while (who.length < n) who.push(...pool.splice(Math.floor(r() * pool.length), 1));
  const free = (x, y, room) => inside(ol, x, y) && distance(ol, x, y) > room;
  let plate = null;
  for (let i = 0; i < 200 && !plate && who.includes('otouto'); i++) {
    const [x, y] = [Math.round(r() * 200 - 100), Math.round(r() * 200 - 100)];
    if (free(x, y, 48)) plate = [x, y, Math.round(r() * 40 - 20)];
  }
  if (who.includes('otouto') && !plate) return null;
  const berries = [];
  const want = 4 + Math.floor(r() * 5);
  for (let i = 0; i < 600 && berries.length < want; i++) {
    const [x, y] = [Math.round(r() * 300 - 150), Math.round(r() * 300 - 150)];
    if (free(x, y, BERRY + 5) && berries.every((b) => Math.hypot(b[0] - x, b[1] - y) > BERRY * 2 + 6) && (!plate || Math.hypot(plate[0] - x, plate[1] - y) > 64)) berries.push([x, y]);
  }
  return berries.length < 4 ? null : { shape, berries, plate, seat: who.includes('bucho') ? Math.floor(r() * 8) * 45 : undefined, who };
}

/** いちばん多く残る切り方。でたらめに切ってから、よかったものを少しずつ動かす。 */
function best(cake, r, tries) {
  const line = () => ({ a: r() * 180, d: r() * 300 - 150 });
  const n = cake.who.length;
  let top = [];
  for (let i = 0; i < tries; i++) {
    const cuts = Array.from({ length: 1 + Math.floor(r() * n) }, line);
    const g = play(cake, cuts, THIN + 0.6);
    if (g > 0) top.push([g, cuts]);
    if (top.length > 60) top = top.sort((a, b) => b[0] - a[0]).slice(0, 14);
  }
  top = top.sort((a, b) => b[0] - a[0]).slice(0, 14).map(([g0, cuts0]) => {
    let [g, cuts] = [g0, cuts0];
    for (let i = 0; i < tries / 9; i++) {
      const size = 40 * 0.05 ** (i / (tries / 9));
      const next = cuts.map((c) => (r() < 0.6 ? { a: c.a + (r() - 0.5) * size, d: c.d + (r() - 0.5) * size } : c));
      const h = play(cake, next, THIN + 0.6);
      if (h > g) [g, cuts] = [h, next];
    }
    return [g, cuts];
  });
  // 書き出すときに丸めた線で、もう一度切って確かめる（丸めると、うすすぎて切れない線があった）
  const round = (n) => Math.round(n * 100) / 100;
  top = top.map(([, cuts]) => cuts.map((c) => ({ a: round(c.a), d: round(c.d) }))).map((cuts) => [play(cake, cuts), cuts]);
  top.sort((a, b) => b[0] - a[0]);
  return top[0];
}
const pack = (cake, [g, cuts]) => ({ ...cake, best: Math.floor(g), cuts: cuts.map((c) => [c.a, c.d]) });

const POOL = 160;
/** i 番の仕事。はじめの分は手で決めたケーキ、あとは種から作るケーキ。 */
function job(i) {
  const r = rng(i + 1223);
  if (i < STAGES.length) {
    const [title, shape, berries, plate, seat, who] = STAGES[i];
    const cake = { title, shape, berries, plate, seat, who };
    return pack(cake, best(cake, r, 14000));
  }
  // かんたんすぎるもの、工夫のしようがないものは使わない
  for (;;) {
    const cake = drawn(r);
    const top = cake && best(cake, r, 4000);
    if (top && top[0] >= (WHOLE / (cake.who.length + 1)) * 1.25) return pack(cake, top);
  }
}
if (!isMainThread) {
  parentPort.on('message', (i) => parentPort.postMessage([i, job(i)]));
} else {
  const total = STAGES.length + POOL;
  const done = [];
  let next = 0;
  await new Promise((end) => {
    for (let k = 0; k < availableParallelism(); k++) {
      const w = new Worker(fileURLToPath(import.meta.url));
      const give = () => (next < total ? w.postMessage(next++) : w.terminate());
      w.on('message', ([i, cake]) => {
        done[i] = cake;
        give();
        if (Object.keys(done).length === total) end();
      });
      w.on('error', (e) => { throw e; });
      give();
    }
  });
  const stages = done.slice(0, STAGES.length);
  for (const s of stages) console.log(s.title, s.best, `ひとしく ${WHOLE / (s.who.length + 1)}`, `${s.cuts.length}回`);
  // 同じ形や同じ顔ぶれが続かないように並べる
  const rest = done.slice(STAGES.length);
  const pool = [];
  while (rest.length) {
    const last = pool.slice(-3);
    const at = rest.findIndex((c) => last.every((p) => p.shape !== c.shape && p.who.join() !== c.who.join()));
    pool.push(...rest.splice(Math.max(0, at), 1));
  }
  const rows = (list) => list.map((s) => `  ${JSON.stringify(s)},`).join('\n');
  writeFileSync(join(dirname(fileURLToPath(import.meta.url)), '../public/play/kitta-hito/cakes.js'), `// scripts/kitta-hito-best.mjs が書く。best は、AIがいちばん多く残した重さ（g）。cuts はその切り方 [角度, 中心からの距離]。
export const STAGES = [
${rows(stages)}
];
/** 今日のケーキ（日がわり）。1周したら、はじめにもどる。 */
export const DAILY = [
${rows(pool.slice(0, POOL / 2))}
];
/** 「つぎつぎ切る」のケーキ。 */
export const MORE = [
${rows(pool.slice(POOL / 2))}
];
`);
}
