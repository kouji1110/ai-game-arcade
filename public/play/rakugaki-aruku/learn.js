/*
 * 歩きかたを覚える。毎回18とおりの動かしかたを試し、遠くまで行けたものを残して、少しだけ変えて、また試す。
 */
import { random } from './random.js';
import { PRAISES, geneLength, measure, run, shovesOf } from './sim.js';

export const KIDS = 18;
export { random };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const PUSH = 0.6; // 足のうらで感じたときに、曲げる大きさの限り
const LEAN = 1.6; // かたむき1ラジアンあたり、曲げる大きさの限り
/** n は、感じない子の長さ。そこから先は、足のうらの分。 */
export function tidy(g, n = g.length, most = PUSH) {
  g[0] = clamp(g[0], 0.5, 2.3);
  for (let i = 1; i < n; i += 3) {
    g[i] = clamp(g[i], 0, 0.7);
    g[i + 1] -= Math.floor(g[i + 1]);
    g[i + 2] = clamp(g[i + 2], -0.35, 0.35);
  }
  for (let i = n; i < g.length; i++) g[i] = clamp(g[i], -most, most);
  // 保存しても同じに歩くように、けたをそろえる
  return g.map((v) => Math.round(v * 1000) / 1000);
}
export function fresh(n, rnd) {
  const g = [0.7 + rnd() * 1.2];
  while (g.length < n) g.push(rnd() * 0.6, rnd(), (rnd() - 0.5) * 0.3);
  return tidy(g);
}

/**
 * from は、前に覚えた動かしかた。あれば、そこから練習をつづける。
 * floor は、前の練習までの点。grew は、それよりはっきり（2%以上）良くなった、最後の回。
 * sense は、何を感じる子か（'touch' 足のうら、'tilt' 体のかたむき）。前に覚えた感じない動きには、0（なにもしない）を足して始める。
 * @param {any} praise
 * @returns {any}
 */
export function createSchool(rig, course, seed, from = null, praise = PRAISES[0], floor = -Infinity, sense = '') {
  const rnd = random(seed);
  const n = geneLength(rig);
  const all = geneLength(rig, sense);
  const most = sense === 'tilt' ? LEAN : PUSH;
  const bell = () => (rnd() + rnd() + rnd() - 1.5) * 1.3;
  const pad = (g) => [...g, ...Array(all - g.length).fill(0)];
  /** はじめての子。感じる子なら、半分くらいの関節が、でたらめに感じる。 */
  const newborn = () => {
    const g = fresh(n, rnd);
    while (g.length < all) g.push(rnd() < 0.5 ? (rnd() - 0.5) * (sense === 'tilt' ? 2 : 0.8) : 0);
    return sense ? tidy(g, n, most) : g;
  };
  /** 動かずに立つ子。足の開きかたと、かたむきへの返しかただけがちがう。 */
  const still = (k) => {
    const g = Array(all).fill(0);
    g[0] = 1;
    if (k) for (let i = 3; i < n; i += 3) g[i] = (rnd() - 0.5) * 0.7;
    if (k > 1) for (let i = n; i < all; i++) g[i] = (rnd() - 0.5) * (sense === 'tilt' ? 2 : 0.8);
    return tidy(g, n, most);
  };
  let kids = [];
  // from が何とおりもあるときは、ほかで覚えた動きを順にためす（ステージ）
  const known = (from && Array.isArray(from[0]) ? from : [from]).filter((g) => g && (g.length === n || (sense && g.length === all))).slice(0, 8);
  for (const g of known) kids.push(pad(g));
  // ころばない練習は、じっと立つ子からも始める。背の高い体は、歩きながらでは、まずこらえられない
  if (praise.shoves) for (let k = 0; k < 6 && kids.length < KIDS; k++) kids.push(still(k));
  while (kids.length < KIDS) kids.push(known.length && kids.length < KIDS - 5 ? vary(pad(known[kids.length % known.length]), 0.25) : newborn());
  const jointOf = (i) => (i < n ? Math.floor((i - 1) / 3) : Math.floor((i - n) / (sense === 'tilt' ? 2 : 1)));
  let mark0 = floor;
  const school = { round: 0, grew: 0, best: null, last: null, tryOne, done: [] };
  function vary(g, size) {
    const out = g.slice();
    const rate = 0.15 + rnd() * 0.35;
    if (rnd() < 0.4) out[0] += bell() * size * 0.7;
    for (let i = 1; i < n; i++) if (rnd() < rate) out[i] += bell() * size * (i % 3 === 2 ? 0.6 : 0.8);
    for (let i = n; i < all; i++) if (rnd() < rate) out[i] += bell() * size * (sense === 'tilt' ? 1.6 : 0.8);
    return tidy(out, n, most);
  }
  function mark(genes) {
    const r = run(rig, genes, praise.shoves ? { ...course, shoves: shovesOf(seed + school.round) } : course);
    if (praise.shoves && !r.bad) {
      const q = run(rig, genes, { ...course, shoves: shovesOf(seed + school.round + 5000) });
      return { ...r, genes, score: q.bad ? -999 : (praise.of(r) + praise.of(q)) / 2 };
    }
    return { ...r, genes, score: r.bad ? -999 : praise.of(r) };
  }
  /** 1とおりだけ試す。18とおりそろったら、次の回へ。その回が終わったら true。 */
  function tryOne() {
    const genes = kids[school.done.length];
    school.done.push(mark(genes));
    if (school.done.length < KIDS) return false;
    const ranked = school.done.slice().sort((a, b) => b.score - a.score);
    if (praise.shoves) {
      const r = measure(rig, ranked[0].genes, course, praise);
      ranked[0] = { ...ranked[0], ...r, score: r.bad ? -999 : praise.of(r) };
    }
    school.last = ranked;
    if (!school.best || ranked[0].score > school.best.score) school.best = ranked[0];
    school.round++;
    if (school.best.score > mark0 + Math.max(0.1, Math.abs(mark0) * 0.02) || mark0 === -Infinity) {
      mark0 = school.best.score;
      school.grew = school.round;
    }
    const pick = () => ranked[Math.floor(rnd() * rnd() * 9)].genes;
    kids = [ranked[0].genes, ranked[1].genes];
    const size = Math.max(0.12, 0.5 - school.round * 0.01);
    while (kids.length < KIDS - 1) {
      let g = pick();
      if (rnd() < 0.5) {
        const h = pick();
        g = g.map((v, i) => ((i === 0 ? rnd() : i) && jointOf(i) % 2 === (rnd() < 0.5 ? 0 : 1) ? h[i] : v));
      }
      kids.push(vary(g, size));
    }
    kids.push(newborn());
    school.done = [];
    return true;
  }
  return school;
}
