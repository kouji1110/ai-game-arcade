#!/usr/bin/env node
// Usage: node scripts/self-timer-years.mjs
// 「4年に1枚」 of 「セルフタイマー10秒」: which faces can be left out of which photograph, and what that does to the next one.
// Prints, for every state a photograph can begin in, the fewest who are lost and who; then the best whole album and the one of somebody
// who always takes the best photograph of today. Takes about half a minute.
import { begin, play, send, tick, TOTAL } from '../public/play/self-timer/logic.js';
import { YEARS, HEADS, lostOf, yearOf } from '../public/play/self-timer/years.js';
let a = 11;
const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
const N = Number(process.argv[2] ?? 2500);
const memo = new Map();
/** Every set of lost people (at most 3) a steady hand can leave, from one beginning. */
export function ends(n, last) {
  const here = new Set([...YEARS[n].people.map((p) => p.who), 'わたし']);
  const key = `${n}:${last.filter((w) => here.has(w)).sort().join()}`;
  if (memo.has(key)) return memo.get(key);
  const st = yearOf(n, last);
  const ids = st.people.flatMap((p, i) => (['still', 'dog'].includes(p.kind) || p.calm ? [] : [i]));
  const out = new Map();
  for (let k = 0; k < N; k++) {
    const order = ids.filter(() => rnd() < 0.85);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (rnd() < 0.2 && ids.length) order.unshift(ids[Math.floor(rnd() * ids.length)]);
    let t = rnd() * 6;
    const way = order.map((id) => { const w = [t, id]; t += rnd() < 0.7 ? 0.05 : rnd() * 1.6; return w; });
    way.push([t, 'me']);
    const lost = lostOf(play(st, way));
    if (lost.length > 3) continue;
    const name = lost.sort().join();
    if (out.has(name)) continue;
    // a steady hand, not a lucky one
    if (lostOf(play(st, way.map(([s, id]) => [s + 0.12, id]))).sort().join() === name) out.set(name, { lost, way: way.map(([s, id]) => [Math.round(s * 10) / 10, id]) });
  }
  memo.set(key, [...out.values()].sort((p, q) => p.lost.length - q.lost.length));
  return memo.get(key);
}
if (process.argv[1]?.endsWith('self-timer-years.mjs')) {
  let states = [{ last: [], sum: 0, road: [] }];
  for (let n = 0; n < YEARS.length; n++) {
    const next = new Map();
    for (const s of states) for (const e of ends(n, s.last)) {
      const k = e.lost.slice().sort().join();
      const sum = s.sum + e.lost.length;
      if (!next.has(k) || next.get(k).sum > sum) next.set(k, { last: e.lost, sum, road: [...s.road, e.lost] });
    }
    for (const [k, v] of memo) if (k.startsWith(`${n}:`)) console.log(k.padEnd(28), `fewest ${v[0]?.lost.length}`, v.filter((e) => e.lost.length === v[0].lost.length).map((e) => e.lost.join('＋') || '—').slice(0, 7).join(' / '));
    states = [...next.values()];
  }
  const best = states.sort((p, q) => p.sum - q.sum)[0];
  console.log(`best album: ${HEADS - best.sum}/${HEADS}`, best.road.map((r) => r.join('＋') || '—').join(' | '));
  // always today's best, whichever comes first
  const sums = [];
  for (let k = 0; k < 200; k++) {
    let last = [], sum = 0;
    for (let n = 0; n < YEARS.length; n++) {
      const all = ends(n, last); const few = all.filter((e) => e.lost.length === all[0].lost.length);
      last = few[Math.floor(rnd() * few.length)].lost; sum += last.length;
    }
    sums.push(HEADS - sum);
  }
  sums.sort((p, q) => p - q);
  console.log('today\'s best, by chance among equals: worst, middle, best', sums[0], sums[100], sums[199]);
}
