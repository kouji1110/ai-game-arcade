#!/usr/bin/env node
// Usage: node scripts/fukubukuro-stages.mjs      (a minute at most; writes public/play/uri-nokori/stages.js)
// The rounds of 「売れ残りで、福袋」. The first two teach and are written by hand; the others are searched: a new customer
// at a time, and only rounds where a small share of the ways to deal out the goods makes everybody smile.
// Anybody's record counts rounds by number, so keep twelve of them.
import { writeFileSync } from 'node:fs';
import { byId } from '../public/play/uri-nokori/goods.js';
import { make, solve } from '../public/play/uri-nokori/logic.js';

const hand = [
  { goods: ['radio', 'manju', 'zabuton'], size: 3, who: [{ id: 'hito', want: 2 }] },
  { goods: ['cake', 'ishi', 'tawashi', 'mochi'], size: 2, who: [{ id: 'hito', want: 1 }, { id: 'hito', want: 1 }] },
];
const plan = [
  { must: ['ko'], pool: ['hito', 'ko'], n: 2, size: 3, low: 0.15, high: 0.3, pair: true },
  { must: ['baa'], pool: ['ko', 'baa', 'hito'], n: 2, size: 3, low: 0.1, high: 0.2 },
  { must: ['kane'], pool: ['hito', 'baa', 'kane'], n: 2, size: 3, low: 0.05, high: 0.15 },
  { must: ['cat'], pool: ['ko', 'hito', 'baa', 'cat'], n: 3, size: 3, low: 0.02, high: 0.06, soft: true },
  { must: ['samui'], pool: ['samui', 'ko', 'kane'], n: 3, size: 3, low: 0.01, high: 0.03, pair: true },
  { must: ['engi'], pool: ['engi', 'baa', 'cat', 'hito'], n: 3, size: 3, low: 0.005, high: 0.02 },
  { must: ['kane'], pool: ['kane', 'ko', 'engi', 'samui'], n: 3, size: 3, low: 0.002, high: 0.012, pair: true },
  { must: ['cat'], pool: ['cat', 'baa', 'kane', 'samui'], n: 2, size: 4, low: 0.03, high: 0.12, soft: true },
  { must: ['ko'], pool: ['ko', 'hito', 'kane', 'engi'], n: 3, size: 4, low: 0.002, high: 0.01, pair: true },
  { must: ['kane'], pool: ['kane', 'baa', 'cat', 'samui', 'engi', 'ko'], n: 3, size: 4, low: 0.0003, high: 0.012, pair: true },
];
const PAIRS = [['mikan', 'mochi'], ['denchi', 'radio'], ['denchi', 'robot'], ['nagaL', 'nagaR'], ['koma', 'himo'], ['tane', 'hachi'], ['yunomi', 'kyusu'], ['kagi', 'kinko']];
const seen = new Map();
const out = [...hand];
plan.forEach((p, i) => {
  const until = performance.now() + 6000;
  let best = null;
  for (let seed = 1000 * (i + 1), tried = 0; tried < 12 && performance.now() < until + (best ? 0 : 20000); seed++) {
    const s = make(seed, { people: { pool: p.pool, n: p.n, must: p.must }, size: p.size, low: p.low, high: p.high });
    if (!s) continue;
    const has = (f) => s.goods.filter((g) => f(byId[g])).length;
    if (!has((g) => g.heavy) || !has((g) => g.frail) || (p.soft && !has((g) => g.soft))) continue;
    if (p.pair && !PAIRS.some((q) => q.every((g) => s.goods.includes(g)))) continue;
    tried++;
    // Things not seen lately come first.
    const fresh = s.goods.reduce((n, g) => n - (seen.get(g) ?? 0), 0);
    if (!best || fresh > best.fresh) best = { ...s, fresh, seed };
  }
  if (!best) throw new Error(`round ${i + 3}: nothing found`);
  best.goods.forEach((g) => seen.set(g, (seen.get(g) ?? 0) + 1));
  out.push({ goods: best.goods, size: best.size, who: best.who });
});
out.forEach((s, i) => {
  const { ways, all, one } = solve(s);
  console.log(i + 1, s.who.map((w) => `${w.id}${w.want}`).join(' '), `${ways}/${all}`, one.map((b) => b.map((g) => byId[g].name).join('→')).join(' | '));
});
writeFileSync(new URL('../public/play/uri-nokori/stages.js', import.meta.url), `/** scripts/fukubukuro-stages.mjs が書く。goods 売れ残り、size 袋に入る数、want その人がほしい♥の数。 */\nexport const STAGES = [\n${out.map((s) => `  ${JSON.stringify(s)},`).join('\n')}\n];\n`);
