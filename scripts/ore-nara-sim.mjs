#!/usr/bin/env node
// Usage: node scripts/ore-nara-sim.mjs [seeds]   What each choice of plans brings in 「俺ならこうする」 (public/play/ore-nara/):
// left alone / with somebody who sends helpers where the queue is longest. The first line of each place is what the organisers got.
import { STAGES } from '../public/play/ore-nara/stages.js';
import { careful, reasons, run } from '../public/play/ore-nara/logic.js';

const mean = (stage, picks, hand, n) => { let s = 0; for (let i = 0; i < n; i++) s += run({ ...stage, seed: stage.seed + i * 97 }, picks, hand && careful(hand)).happy; return Math.round(s / n); };
const seeds = Number(process.argv[2] ?? 1);
for (const s of STAGES) {
  const pairs = s.plans.flatMap((p, i) => (s.picks === 1 ? [[p.id]] : s.plans.slice(i + 1).map((q) => [p.id, q.id])));
  const base = mean(s, [], null, seeds);
  console.log(`\n${s.name}  ${s.guests}人  運営 ${base}（動かせば ${mean(s, [], 3, seeds)}） ${reasons(run(s).day).slice(0, 3).map((r) => r.join(' ')).join(', ')}`);
  for (const p of pairs.map((q) => ({ q, a: mean(s, q, null, seeds), b: mean(s, q, 3, seeds), w: reasons(run(s, q, careful(3)).day)[0] })).sort((x, y) => y.b - x.b)) console.log(`  ${p.a > base ? '○' : '×'}${String(p.a).padStart(4)}  ${p.b > base ? '○' : '×'}${String(p.b).padStart(4)}  ${p.q.join(' + ')}   ${p.w}`);
}
// What each answer to a trouble is worth, by itself (no plan, nobody sent), and the best way of standing the helpers.
for (const s of STAGES) {
  const at = (a) => run(s, [], null, { answers: a }).happy;
  console.log(`\n${s.name}  運営 ${run(s).happy}  事件1: ${[0, 1, 2].map((i) => at([i])).join(' / ')}（ふだん ${s.troubles[0].usual}）  事件2: ${[0, 1, 2].map((i) => at([s.troubles[0].usual, i])).join(' / ')}（ふだん ${s.troubles[1].usual}）`);
  const ids = s.spots.map((v) => v.id).filter((id) => !s.spots.find((v) => v.id === id).alone), total = s.spots.reduce((n, v) => n + (v.staff ?? 0), 0), found = [];
  for (let i = 0; i <= total; i++) for (let j = 0; j <= total - i; j++) { if (ids.length < 3 && j !== total - i) continue; const n = [i, j, total - i - j]; const place = Object.fromEntries(s.spots.map((v) => [v.id, ids.includes(v.id) ? n[ids.indexOf(v.id)] : 0])); found.push([run(s, [], null, { place }).happy, n.slice(0, ids.length).join('-')]); }
  console.log(`  置き方: ${found.sort((p, q) => q[0] - p[0]).slice(0, 4).map((v) => `${v[1]}→${v[0]}`).join('  ')}  ぜんぶの案: ${run(s, s.plans.map((p) => p.id)).happy}`);
}
