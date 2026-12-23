/*
 * 「夜回り」の、夜ごとのむずかしさを測る。書きかえるものはない。
 *   node scripts/yomawari-sim.mjs [1つの夜を何回まわるか] [夜の番号,…]     （7晩を100回ずつで、1分くらい）
 * 見る人: 赤ちゃんを入れず、火だけに届く大きさで打つ。すこしぶれる: 輪の大きさを少しまちがえる。
 * 風を見こさない: 輪の中心が流されるのに気づかない。NIGHTS や音の長さを変えたら、ひと晩ごとに少しずつ下がるかを見る。
 */
import { DT, NEAR, clap, dateOf, hears, nightOf, open, ringOf, rng, step } from '../public/play/yomawari/logic.js';

function play(night, seed, { miss = 0, wind = true } = {}) {
  const w = open(night, seed);
  const r = rng(seed + 5);
  let goal = 0;
  let cool = 0;
  while (!w.over) {
    step(w);
    w.events.length = 0;
    if (w.hold) {
      if (w.reach > goal) continue;
      w.hold = false;
      clap(w);
      continue;
    }
    cool -= DT;
    if (cool > 0) continue;
    cool = 0.25;
    const keep = w.reach;
    let best = { n: 0 };
    for (let size = NEAR; size <= keep; size += 6) {
      w.reach = size;
      const c = wind ? ringOf(w) : { x: w.pos.x, y: w.pos.y, r: size };
      const inside = w.houses.filter((h) => hears(c, h));
      if (!w.lull && inside.some((h) => h.kind === 'aka' && !h.awake)) continue;
      const hot = inside.filter((h) => h.fire);
      const n = hot.length + w.thief.filter((q) => !q.run && hears(c, q)).length;
      if (n > best.n) best = { n, size, left: Math.min(...hot.map((h) => h.fire.left), 90) };
    }
    w.reach = keep;
    const all = w.houses.filter((h) => h.fire).length + w.thief.filter((q) => !q.run).length;
    if (best.n && (best.n > 1 || best.n === all || best.left < 9)) {
      goal = best.size + 4 + (r() + r() - 1) * miss;
      w.hold = true;
    }
  }
  return w;
}

const times = Number(process.argv[2]) || 100;
const nights = process.argv[3] ? process.argv[3].split(',').map(Number) : [0, 1, 2, 3, 4, 5, 6];
for (const i of nights) {
  const row = (name, o) => {
    const all = Array.from({ length: times }, (_, k) => play(nightOf(i), k + 1, o));
    const mean = (k) => (all.reduce((a, w) => a + w[k], 0) / times).toFixed(1);
    return `${name} ${String(Math.round((all.filter((w) => w.won).length / times) * 100)).padStart(3)}%（赤ちゃん${mean('woke')} 火${mean('burnt')} どろぼう${mean('stolen')}）`;
  };
  console.log(`${dateOf(i)} ${[row('見る人', {}), row('すこしぶれる', { miss: 14 }), ...(nightOf(i).kaze ? [row('風を見こさない', { wind: false })] : [])].join(' | ')}`);
}
