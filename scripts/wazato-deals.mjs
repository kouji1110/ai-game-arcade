#!/usr/bin/env node
// Usage: node scripts/wazato-deals.mjs [from seed] [only this evening]
// Looks for the deals of わざと負けたでしょ: each evening's rule and how often somebody who plays without thinking gets
// through (`odds`). None of the four simple ways of playing (NAIVE) may do it, except on the first evening.
// Prints the hands for public/play/wazato-maketa/stages.js; nothing is written.
import { best, deal, follow, legal, HABITS, NAIVE, open, solve, verdict } from '../public/play/wazato-maketa/logic.js';

const K = [{ habit: 'big' }];
const R = [{ habit: 'thrifty' }];
const M = [{ habit: 'many' }];
const TWO = [{ habit: 'many' }, { habit: 'big' }];
const B = [{ habit: 'lose' }];
const PLAN = [
  ['こはる', { want: 'win', each: 5, who: K }, 0.4, 0.75],
  ['こはる', { want: 'win', each: 6, who: K }, 0.2, 0.33],
  ['こはる', { want: 'win', each: 7, who: K }, 0.08, 0.16],
  ['リク', { want: 'sulk', each: 6, who: R }, 0.18, 0.28],
  ['リク', { want: 'sulk', each: 7, who: R }, 0.06, 0.12],
  ['おじ', { want: 'by1', each: 5, who: M }, 0.15, 0.25],
  ['おじ', { want: 'by1', each: 7, who: M }, 0.05, 0.09],
  ['部長', { want: 'last', each: 6, who: M }, 0.14, 0.22],
  ['部長', { want: 'last', each: 7, who: M }, 0.05, 0.09],
  ['こはる2', { want: 'win', each: 7, who: R }, 0.03, 0.06],
  ['部長と新人', { want: 'win', each: 5, who: TWO }, 0.1, 0.2],
  ['部長と新人', { want: 'win', each: 6, who: TWO }, 0.03, 0.07],
  ['リク', { want: 'sulk', each: 7, who: R }, 0.02, 0.045],
  ['おじ', { want: 'by1', each: 7, who: M }, 0.015, 0.035],
  ['部長と新人', { want: 'last', each: 7, who: TWO }, 0.01, 0.03],
  ['ばあ', { want: 'win', each: 6, who: B }, 0.1, 0.18],
  ['ばあ', { want: 'by1', each: 7, who: B }, 0.02, 0.05],
  ['ばあ', { want: 'win', each: 7, who: B }, 0.005, 0.02],
];
const from = Number(process.argv[2] ?? 1);
const only = Number(process.argv[3] ?? 0);
/** Of 40 games played at random, in how many a card gets an eye: without eyes there is nothing to hide. */
const eyes = (s) => {
  let n = 0;
  for (let k = 0; k < 40; k += 1) {
    let a = 0;
    const g = follow(s, (h, can) => {
      if (h.eyed.length) a = 1;
      return can[(k * 7 + h.log.length * (3 + (k % 5))) % can.length];
    });
    n += a || g.eyed.length ? 1 : 0;
  }
  return n / 40;
};
/** The first evening shows it at once: the first card can be beaten, and losing on purpose is a good beginning. */
const teaches = (s, way) => {
  const g = open(s);
  const first = HABITS[s.who[0].habit](g.hands[1], []);
  const can = legal(g.hands[0], [[1, first]]);
  return can.some((q) => best([[1, first], [0, q]])[0] === 0) && best([[1, first], [0, way[0]]])[0] === 1;
};
const fine = (v) => v === 'ok' || v === 'perfect';
PLAN.forEach(([name, base, lo, hi], i) => {
  if (only && only !== i + 1) return;
  for (let k = 0; k < 60000; k += 1) {
    const s = deal(base, from + i * 100003 + k);
    if (eyes(s) < 0.5) continue;
    if (i && Object.values(NAIVE).some((f) => fine(verdict(follow(s, f))))) continue;
    const r = solve(open(s), 6000);
    if (!r.way || r.odds < lo || r.odds > hi) continue;
    if (i < 2 && !teaches(s, r.way)) continue;
    console.log(`${i + 1} ${name} ${base.want} odds ${r.odds.toFixed(3)} perfect ${r.perfect}/${r.all}: '${s.hands.map((h) => h.map((q) => q.join('')).join(' ')).join(' | ')}'  way ${r.way.map((q) => q.join('')).join(' ')}`);
    return;
  }
  console.log(`${i + 1} ${name}: nothing found`);
});
