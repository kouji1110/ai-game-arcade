/**
 * 「あいさつして帰る」の、はじめの3歩で行きづまらない廊下をさがす: node scripts/sumimasen-yasashii.mjs <種類,…（^ は後ろ向き）> <w> <h> <seed> [秒]
 * sumimasen-bye.mjs は、でたらめでは解けない廊下をさがすので、はじめの1歩から正解が1つしかないものが上に来る。
 * 何も知らない役の3人が、そういう廊下（前の9〜12本め）で「総当たり」「考える前に失敗」と書いた。
 * 出る数: はじめの3歩のうち、きれいに帰れなくなる歩の割合／ぜんぶの歩での割合／いちばん短い道
 */
import * as A from '../public/play/sumimasen/aisatsu.js';
const [kinds, W, H, seed, sec] = [process.argv[2].split(','), +process.argv[3], +process.argv[4], +process.argv[5], +(process.argv[6] ?? 25)];
let sd = seed * 7919 + 1;
const R = (n) => ((sd = (sd * 48271) % 2147483647), Math.floor((sd / 2147483647) * n));
const cells = (q) => [q.x, ...(q.kind === 'daisha' ? [q.x + 1] : [])];
export function measure(st) {
  let edge = [A.begin(st)];
  const seen = new Set();
  const n = { early: 0, earlyBad: 0, all: 0, bad: 0, dead: 0 };
  for (let i = 0; i < 14 && edge.length && n.all < 700; i += 1) {
    const next = [];
    for (const s of edge)
      for (const m of 'ulrs') {
        if (!A.can(s, m)) continue;
        const t = A.step(s, m);
        const bad = Boolean(t.end && t.end !== 'ok') || (!t.end && A.solve(t, 24) === null);
        n.all += 1;
        n.bad += bad;
        if (i < 3) (n.early += 1), (n.earlyBad += bad);
        if (bad && !t.end && !A.alive(t)) n.dead += 1;
        const k = JSON.stringify([t.me, t.met, t.people.map((p) => [p.x, p.y, p.gone, p.side])]);
        if (bad || t.end || seen.has(k)) continue;
        seen.add(k);
        next.push(t);
      }
    edge = next;
  }
  return { early: n.earlyBad / n.early, bad: n.bad / n.all, dead: n.dead };
}
const out = [];
const end = Date.now() + sec * 1000;
while (Date.now() < end) {
  const st = { w: W, h: H, goal: R(W), me: R(W), people: [] };
  for (const k of kinds) {
    const kind = k.replace('^', '');
    const p = { kind, x: R(kind === 'daisha' ? W - 1 : W), y: 2 + R(H - 2), side: R(2) ? 1 : -1 };
    if (k.includes('^')) Object.assign(p, { up: true, y: 1 + R(H - 3) });
    if (st.people.some((q) => q.y === p.y && cells(q).some((x) => cells(p).includes(x)))) break;
    st.people.push(p);
  }
  if (st.people.length < kinds.length || st.people.some((p) => Math.abs(p.x - st.me) + p.y < 2)) continue;
  const best = A.solve(A.begin(st), 18);
  if (!best || best.length < 8) continue;
  let s = A.begin(st);
  for (let i = 0; i < 60 && !s.end; i += 1) s = A.step(s, ['u', 'l', 'r', 's'].find((m) => A.can(s, m)));
  if (s.end === 'ok') continue;
  const q = measure(st);
  const turns = [...best].filter((m, i) => i && m !== best[i - 1]).length;
  if (q.early > 0.42 || q.dead > 2) continue;
  out.push({ v: Math.min(q.bad, 0.45) * 10 - q.early * 6 + turns * 0.4, q, best, st });
}
out.sort((a, b) => b.v - a.v);
for (const o of out.slice(0, 4)) console.log(o.v.toFixed(1), o.q.early.toFixed(2), o.q.bad.toFixed(2), o.best, JSON.stringify(o.st).replace(/"(\w+)":/g, '$1:'));
console.log(out.length);
