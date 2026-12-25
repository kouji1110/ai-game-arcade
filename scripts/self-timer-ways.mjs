#!/usr/bin/env node
// Usage: node scripts/self-timer-ways.mjs [stage id]
// 「セルフタイマー10秒」: looks for ways in which everybody is right at the flash, and says how four kinds of players do.
// Paste the line `way` into stages.js after changing a time, a place or SPEED.
import { TOTAL, begin, judge, passed, play, send, tick } from '../public/play/self-timer/logic.js';
import { STAGES } from '../public/play/self-timer/stages.js';
let a = 11;
const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
const targets = (st) => [...st.people.flatMap((p, i) => (['still', 'dog', 'warau'].includes(p.kind) ? [] : [i])), ...(st.tilt ? ['cam'] : [])];
/** Somebody who runs to whatever has just gone wrong (oldest first), with `slow` seconds to notice, and home at `leave`. */
export function runner(st, leave, slow = 0.35, pick = (l) => l[0]) {
  const g = begin(st);
  while (!g.over) {
    const free = !g.you.job && !g.you.queue.length;
    if (free && !g.you.there) {
      const bad = [...g.all.filter((q) => q.bad && !['dog', 'warau'].includes(q.kind) && g.t - q.badAt > slow).sort((p, q) => p.badAt - q.badAt).map((q) => q.i), ...(g.cam.bad ? ['cam'] : [])];
      if (g.t >= leave) send(g, 'me');
      else if (bad.length) send(g, pick(bad, g));
    }
    tick(g, 1 / 60);
  }
  return g;
}
if (process.argv[1]?.endsWith('self-timer-ways.mjs'))
  for (const st of STAGES.filter((s) => !process.argv[2] || s.id === process.argv[2])) {
    const ids = targets(st);
    let full = 0, pass = 0, best = null;
    const N = 16000;
    for (let n = 0; n < N; n++) {
      const order = ids.filter(() => rnd() < 0.93).sort((p, q) => String(p) < String(q) ? -1 : 1);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      // sometimes somebody is seen to twice
      if (rnd() < 0.35) order.unshift(ids[Math.floor(rnd() * ids.length)]);
      let t = rnd() * 3.5;
      const way = order.map((id) => { const w = [Math.round(t * 10) / 10, id]; t += rnd() < 0.7 ? 0.05 : rnd() * 2; return w; });
      way.push([Math.round(t * 10) / 10, 'me']);
      const g = play(st, way);
      if (passed(g.shot)) pass++;
      if (g.shot.full) { full++; const spare = g.you.since; if (!best || spare > best.spare) best = { spare, way }; }
    }
    const said = [6.5, 7, 7.5, 8, 8.5, 8.8].map((l) => { const g = runner(st, l); return `${g.shot.ok}${g.shot.full ? '*' : passed(g.shot) ? '+' : ''}`; }).join(' ');
    console.log(st.id, `of ${st.people.length + 1}`, `random full ${(full / N * 100).toFixed(2)}% pass ${(pass / N * 100).toFixed(1)}%`, `runner ${said}`, best ? `spare ${best.spare.toFixed(2)}` : 'NO WAY');
    if (best) console.log('   way:', JSON.stringify(best.way));
  }
