/**
 * 「神さまは風しか吹かせられない」の10の朝を、機械に全部ためさせる: node scripts/kami-no-kaze-ways.mjs [id]（1分ほど）
 * 1回・2回の風は、0.5秒ごと・26pxごとに全部。3回・4回は、いい所まで行ったものから先へ。
 * `share` は、何かに当たる風をでたらめに吹いた人が、かなえる割合。stages.js には、見つかった `way` を ways.js に書く。
 */
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { STAGES } from '../public/play/kami-no-kaze/stages.js';
import { W, begin, blow, reach, replay, states, tick, won } from '../public/play/kami-no-kaze/logic.js';

const SPOTS = [];
for (let tier = 0; tier < 3; tier++) for (let x = 14; x < W; x += 26) for (const dir of [-1, 1]) SPOTS.push([tier, x, dir]);

/** Every different gust that hits something, from this morning on. */
export function options(stage, winds, from, step = 0.5) {
  const g = replay(stage, winds, from);
  const seen = new Set();
  const out = [];
  let next = g.t;
  while (!g.over) {
    if (g.t >= next) {
      next += step;
      for (const [tier, x, dir] of SPOTS) {
        const h = reach(g, tier, x, dir);
        if (!h.items.length && !h.things.length) continue;
        const key = `${g.t.toFixed(2)}${dir}${h.items.map((i) => i.id)}|${h.things.map((o) => o.kind)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push([Math.round(g.t * 1000) / 1000, tier, x, dir]);
      }
    }
    tick(g);
  }
  return out;
}
const score = (g) => states(g).filter((s) => s === true).length + (g.stage.near?.(g) ?? 0);

export function search(stage, most = stage.winds, beam = 60) {
  if (won(replay(stage, []))) return { fewest: 0, ways: [[]] };
  let front = [[]];
  for (let n = 1; n <= most; n++) {
    const ways = [];
    const next = [];
    for (const w of front)
      for (const o of options(stage, w, w.length ? w.at(-1)[0] + 0.1 : 0.3, n > 2 ? 1 : 0.5)) {
        const g = replay(stage, [...w, o]);
        if (won(g)) ways.push([...w, o]);
        else next.push([[...w, o], score(g)]);
      }
    if (ways.length) return { fewest: n, ways, tried: ways.length + next.length };
    next.sort((a, b) => b[1] - a[1]);
    // 1回めは全部、その先は、まんべんなく間引く
    const keep = n === 1 ? next : stage.near ? next.slice(0, beam) : next.filter((_, i) => i % Math.ceil(next.length / (beam * 6)) === 0);
    front = keep.map((k) => k[0]);
  }
  return { fewest: null, ways: [] };
}
/** Somebody who only blows at whatever flutters, at any moment. */
export function careless(stage, rounds = 300) {
  let a = 7;
  const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  let ok = 0;
  for (let r = 0; r < rounds; r++) {
    const g = begin(stage);
    const at = Array.from({ length: stage.winds }, () => 1 + rnd() * (stage.long - 5)).sort((p, q) => p - q);
    while (!g.over) {
      if (at.length && g.t >= at[0]) {
        const hits = SPOTS.filter(([t, x, d]) => { const h = reach(g, t, x, d); return h.items.length || h.things.length; });
        at.shift();
        if (hits.length) blow(g, ...hits[Math.floor(rnd() * hits.length)]);
      }
      tick(g);
    }
    if (won(g)) ok++;
  }
  return ok / rounds;
}

function look(st) {
  const r = search(st);
  // 前後にずれても通り、あわてずに見られる（はじめの風が2秒よりあとで、間があく）吹きかた
  const slack = (w) => [-0.3, -0.15, 0.15, 0.3].filter((d) => won(replay(st, w.map(([t, ...z]) => [t + d, ...z])))).length;
  const calm = (w) => Math.min(1, w[0][0] / 2) + w.slice(1).reduce((a, o, i) => a + Math.min(1, (o[0] - w[i][0]) / 1.5), 0);
  const best = r.ways.map((w) => [w, slack(w), calm(w)]).sort((a, b) => b[1] - a[1] || b[2] - a[2])[0];
  console.log(st.id, 'fewest', r.fewest, 'ways', r.ways.length, 'of', r.tried, 'slack', best?.[1], 'careless', careless(st).toFixed(2), JSON.stringify(best?.[0]));
  return best?.[0];
}
if (!isMainThread) parentPort.postMessage(look(STAGES[workerData]));
else if (process.argv[1]?.endsWith('kami-no-kaze-ways.mjs')) {
  const only = process.argv[2];
  const file = new URL('../public/play/kami-no-kaze/ways.js', import.meta.url);
  const WAYS = { ...(await import(file).then((m) => m.WAYS).catch(() => ({}))) };
  const queue = STAGES.map((_, i) => i).filter((i) => !only || STAGES[i].id === only);
  const one = (i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: i }).once('message', ok).once('error', no));
  const line = async () => {
    for (let i; (i = queue.shift()) !== undefined; ) {
      const w = await one(i);
      if (w) WAYS[STAGES[i].id] = w;
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, line));
  const rows = STAGES.filter((s) => WAYS[s.id]).map((s) => `  '${s.id}': [${WAYS[s.id].map((w) => `[${w.join(', ')}]`).join(', ')}],`);
  writeFileSync(file, `/** scripts/kami-no-kaze-ways.mjs が見つけた、本当にかなう吹きかた [秒, 段, 場所, 向き]。手で書かない */\nexport const WAYS = {\n${rows.join('\n')}\n};\n`);
}
