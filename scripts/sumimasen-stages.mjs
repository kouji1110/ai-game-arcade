/** 「あっ、すみません」の廊下をさがす: node scripts/sumimasen-stages.mjs <種類,種類…> [w] [h] [seed]。手で選んで stages.js に書く */
import { begin, can, hurry, solve, step } from '../public/play/sumimasen/logic.js';
const [kinds = 'yoke,yoke', w = '3', h = '7', seed = '1'] = process.argv.slice(2);
let a = Number(seed) * 7919;
const rnd = () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648);
const int = (n) => Math.floor(rnd() * n);
/** でたらめな道のうち、まにあうものの割合を、道の数で数える */
export function ways(stage) {
  let map = new Map([['', { s: begin(stage), n: 1 }]]);
  let ok = 0;
  let all = 0;
  while (map.size) {
    const next = new Map();
    for (const { s, n } of map.values())
      for (const m of 'ulrs') {
        if (!can(s, m)) continue;
        const t = step(s, m);
        if (t.end) { all += n; if (t.end === 'ok') ok += n; continue; }
        const k = JSON.stringify([t.me, t.people.map((p) => [p.x, p.y, p.gone, p.side])]);
        const o = next.get(k);
        if (o) o.n += n; else next.set(k, { s: t, n });
      }
    map = next;
  }
  return { ok, all };
}
const found = [];
const until = Date.now() + 3500;
while (Date.now() < until) {
  const W = Number(w), H = Number(h);
  const st = { w: W, h: H, goal: int(W), me: int(W), steps: 24, people: [] };
  for (const k of kinds.split(',')) {
    const kind = k.replace('^', '');
    const p = { kind, x: int(kind === 'daisha' ? W - 1 : W), y: 2 + int(H - 2), side: rnd() < 0.5 ? 1 : -1 };
    if (k.includes('^')) p.up = true, p.y = 1 + int(H - 3);
    if (st.people.some((q) => q.y === p.y && Math.abs(q.x - p.x) < 2 && (q.x === p.x || kind === 'daisha' || q.kind === 'daisha'))) break;
    st.people.push(p);
  }
  if (st.people.length < kinds.split(',').length) continue;
  const best = solve(begin(st));
  if (!best || best.length < H + 2) continue;
  st.steps = best.length;
  if (hurry(st).end === 'ok') continue;
  const { ok } = ways(st);
  const turns = (best.match(/[lrs]/g) ?? []).length;
  // 人がいなければ何歩か、とくらべて、人のためによけいに歩いた数
  const extra = best.length - (H + Math.abs(st.goal - st.me));
  let does = new Set(); let g = begin(st);
  for (const m of best) { g = step(g, m); g.people.forEach((p) => !p.gone && does.add(p.does)); }
  found.push({ v: extra * 2 + (best.match(/s/g) ?? []).length * 0.6 + does.size - Math.log2(ok), ok, extra, best, st, does: [...does].join() });
}
found.sort((p, q) => q.v - p.v);
const seen = new Set();
for (const f of found) { if (seen.has(f.best)) continue; seen.add(f.best); if (seen.size > 6) break;
  console.log(f.v.toFixed(1), 'ways', f.ok, 'extra', f.extra, f.best, f.does, '\n  ', JSON.stringify(f.st).replace(/"(\w+)":/g, '$1:')); }
console.log(found.length);
