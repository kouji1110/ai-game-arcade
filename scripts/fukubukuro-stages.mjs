#!/usr/bin/env node
// Usage: node scripts/fukubukuro-stages.mjs      (a minute at most; writes public/play/uri-nokori/stages.js)
// The rounds of 「売れ残りで、福袋」. The first three are written by hand (the first teaches; from the second on the
// obvious packings lose); the others are searched: a new customer
// at a time, and only rounds where a small share of the ways to deal out the goods makes everybody smile.
// Anybody's record counts rounds by number, so new ones go at the end: put the plan for one into `later`
// and run with --add; the rounds that are out stay as they are (the search goes by the clock, it would find others).
import { writeFileSync } from 'node:fs';
import { byId } from '../public/play/uri-nokori/goods.js';
import { STAGES } from '../public/play/uri-nokori/stages.js';
import { make, solve } from '../public/play/uri-nokori/logic.js';

const hand = [
  { goods: ['radio', 'manju', 'zabuton'], size: 3, who: [{ id: 'hito', want: 2 }] },
  { goods: ['cake', 'ishi', 'tawashi', 'mochi'], size: 2, who: [{ id: 'hito', want: 1 }, { id: 'hito', want: 1 }] },
  { goods: ['tamago', 'cake', 'robot', 'dumbbell', 'koma', 'denchi'], size: 3, who: [{ id: 'hito', want: 2 }, { id: 'ko', want: 3 }] },
];
const plan = [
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
/** After the twelve: somebody who wants things broken. */
const later = [
  { must: ['yaku'], pool: ['yaku', 'hito', 'baa'], n: 2, size: 3, low: 0.03, high: 0.15 },
  { must: ['yaku'], pool: ['yaku', 'cat', 'kane', 'ko', 'engi'], n: 3, size: 3, low: 0.002, high: 0.015, pair: true },
];
const PAIRS = [['mikan', 'mochi'], ['denchi', 'radio'], ['denchi', 'robot'], ['nagaL', 'nagaR'], ['koma', 'himo'], ['tane', 'hachi'], ['yunomi', 'kyusu'], ['kagi', 'kinko']];
const adding = process.argv.includes('--add');
const kept = STAGES.slice(0, hand.length + plan.length);
const seen = new Map();
const out = adding ? [...kept] : [...hand];
[...plan, ...later].forEach((p, i) => {
  if (adding && i < plan.length) return kept[i + hand.length].goods.forEach((g) => seen.set(g, (seen.get(g) ?? 0) + 1));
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
  if (!best) throw new Error(`round ${i + hand.length + 1}: nothing found`);
  best.goods.forEach((g) => seen.set(g, (seen.get(g) ?? 0) + 1));
  out.push({ goods: best.goods, size: best.size, who: best.who });
});
out.forEach((s, i) => {
  const { ways, all, one } = solve(s);
  console.log(i + 1, s.who.map((w) => `${w.id}${w.want}`).join(' '), `${ways}/${all}`, one.map((b) => b.map((g) => byId[g].name).join('→')).join(' | '));
});
writeFileSync(new URL('../public/play/uri-nokori/stages.js', import.meta.url), `/** scripts/fukubukuro-stages.mjs が書く。goods 売れ残り、size 袋に入る数、want その人がほしい♥の数。 */\nexport const STAGES = [\n${out.map((s) => `  ${JSON.stringify(s)},`).join('\n')}\n];\n`);
