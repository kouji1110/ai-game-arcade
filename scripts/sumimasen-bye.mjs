/** 「あっ、すみません」の「あいさつして帰る」の廊下をさがす: node scripts/sumimasen-bye.mjs <種類,種類…（^ は後ろ向き）> [w] [h] [seed] [秒]。手で選んで aisatsu.js の BYE に書く */
import { begin, can, solve, step } from '../public/play/sumimasen/aisatsu.js';
const [kinds = 'yoke,sumaho', w = '3', h = '7', seed = '1', sec = '5'] = process.argv.slice(2);
let a = Number(seed) * 7919;
const rnd = () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648);
const int = (n) => Math.floor(rnd() * n);
/** 考えずに歩く人（進む、だめならドアのほうへ、だめならとまる）は、どうなるか */
function plain(st) {
  let s = begin(st);
  for (let i = 0; i < 60 && !s.end; i += 1) {
    const to = Math.sign(s.goal - s.me.x);
    const want = s.me.y === s.h - 1 && to ? (to < 0 ? 'l' : 'r') : 'u';
    s = step(s, [want, to <= 0 ? 'l' : 'r', to <= 0 ? 'r' : 'l', 's'].find((k) => can(s, k)));
  }
  return s.end;
}
/** best 歩のうちに帰れる道の数と、でたらめに歩いて帰れる割合 */
function count(st, best) {
  let map = new Map([['', { s: begin(st), n: 1, q: 1 }]]);
  let ok = 0;
  let luck = 0;
  for (let i = 0; i < best + 3 && map.size; i += 1) {
    const next = new Map();
    for (const { s, n, q } of map.values()) {
      const ms = [...'ulrs'].filter((m) => can(s, m));
      for (const m of ms) {
        const t = step(s, m);
        if (t.end === 'ok') (i < best ? (ok += n) : 0), (luck += q / ms.length);
        if (t.end) continue;
        const k = JSON.stringify([t.me, t.met, t.people.map((p) => [p.x, p.y, p.gone, p.side])]);
        const o = next.get(k);
        if (o) (o.n += n), (o.q += q / ms.length);
        else next.set(k, { s: t, n, q: q / ms.length });
      }
    }
    map = next;
  }
  return { ok, luck };
}
const found = [];
const until = Date.now() + Number(sec) * 1000;
const list = kinds.split(',');
while (Date.now() < until) {
  const W = Number(w), H = Number(h);
  const st = { w: W, h: H, goal: int(W), me: int(W), people: [] };
  for (const k of list) {
    const kind = k.replace('^', '');
    const p = { kind, x: int(kind === 'daisha' ? W - 1 : W), y: 2 + int(H - 2), side: rnd() < 0.5 ? 1 : -1 };
    if (k.includes('^')) (p.up = true), (p.y = 1 + int(H - 3));
    if (st.people.some((q) => q.y === p.y && Math.abs(q.x - p.x) < 2 && (q.x === p.x || kind === 'daisha' || q.kind === 'daisha'))) break;
    st.people.push(p);
  }
  if (st.people.length < list.length || st.people.some((p) => Math.abs(p.x - st.me) + p.y < 2)) continue;
  const best = solve(begin(st), 24);
  if (!best || plain(st) === 'ok') continue;
  const { ok, luck } = count(st, best.length);
  // 押しかたが、いろいろあるもの
  const turns = [...best].filter((m, i) => i && m !== best[i - 1]).length;
  found.push({ v: -Math.log2(luck) + turns * 0.5 + (best.match(/s/g) ?? []).length * 0.3, ok, luck, best, st });
}
found.sort((p, q) => q.v - p.v);
const seen = new Set();
for (const f of found) {
  if (seen.has(f.best)) continue;
  seen.add(f.best);
  if (seen.size > 7) break;
  console.log(f.v.toFixed(1), '道', f.ok, `でたらめ ${(f.luck * 100).toFixed(2)}%`, f.best, '\n  ', JSON.stringify(f.st).replace(/"(\w+)":/g, '$1:'));
}
console.log(found.length);
