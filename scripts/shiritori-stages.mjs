#!/usr/bin/env node
// Usage: node scripts/shiritori-stages.mjs [seed] [awake | friend | smart | within | back] — looks for good rounds of しりとりが、おわらない and prints some of each size,
// to be chosen by hand into public/play/shiritori/stages.js (they are read aloud: what sounds funny cannot be measured).
import { TAILS, WORDS, headOf, tailOf } from '../public/play/shiritori/words.js';
import { begin, canSay, luck, luckBack, say, solve, solveBack } from '../public/play/shiritori/logic.js';

let a = Number(process.argv[2] ?? 1);
const rnd = () => ((a = (a * 48271) % 2147483647) / 2147483647);
const take = (list, n) => { const l = [...list]; return Array.from({ length: Math.min(n, l.length) }, () => l.splice(Math.floor(rnd() * l.length), 1)[0]); };
const OPEN = ['さくら', 'くるま', 'しりとり', 'とけい', 'きつね', 'すいか', 'うちわ', 'ゆき', 'こたつ', 'たいこ', 'えのぐばこ', 'はなび', 'くつした', 'おもち', 'かさ', 'いす'].filter((s) => !/[がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ]$/.test(s));
const SIZES = [
  { tails: 2, words: 5, luck: [0.4, 0.7] }, { tails: 3, words: 7, luck: [0.25, 0.45] }, { tails: 4, words: 9, luck: [0.1, 0.25] },
  { tails: 5, words: 11, luck: [0.04, 0.12] }, { tails: 6, words: 12, luck: [0.015, 0.06] }, { tails: 5, late: 1, words: 12, luck: [0.02, 0.08] }, { tails: 5, late: 2, words: 12, luck: [0.01, 0.05] },
];
// the ways home with a rule of their own
const RULES = {
  awake: [{ tails: 6, words: 11, awake: 5, luck: [0.08, 0.18] }],
  friend: [{ tails: 4, friend: 3, words: 12, luck: [0.008, 0.05] }],
  smart: [{ tails: 5, smart: true, words: 13, luck: [0.004, 0.12] }],
  within: [{ tails: 6, within: 4, words: 13, luck: [0.01, 0.05] }],
};
const rule = RULES[process.argv[3]];
for (const size of rule ?? SIZES) {
  console.log(`\n== ${JSON.stringify(size)}`);
  const found = [];
  for (let tries = 0; tries < (size.smart ? 250000 : 60000) && found.length < 400; tries++) {
    const cards = take(TAILS, size.tails + (size.late ?? 0) + (size.friend ?? 0));
    if (new Set(cards.map((c) => tailOf(c.s))).size < cards.length) continue;
    const open = take(OPEN, 1)[0];
    const letters = [tailOf(open), ...cards.map((c) => tailOf(c.s))];
    const pool = WORDS.filter((w) => letters.includes(headOf(w.s)));
    const words = take(pool, size.words).map((w) => w.s);
    const stage = { open, words, tails: cards.slice(0, size.tails).map((c) => c.s) };
    if (size.late) stage.late = cards.slice(size.tails).map((c, i) => ({ s: c.s, after: 2 + i * 2 }));
    if (size.friend) stage.friend = cards.slice(size.tails).map((c) => c.s);
    for (const k of ['awake', 'smart', 'within']) if (size[k]) stage[k] = size[k];
    const l = luck(stage);
    if (l < size.luck[0] || l > size.luck[1]) continue;
    const path = solve(stage);
    if (!path || (!rule && path.length < size.tails)) continue;
    if (size.friend && path.length < 6) continue;
    // the rule has to matter: without it the same words would play otherwise
    if (size.within && (path.length !== size.within || luck({ ...stage, within: 0 }) < 0.12)) continue;
    if (size.smart) {
      // keeping to one kind of word must not be enough (a tester never once felt cornered)
      if (['t', 'a', 'm'].some((k) => solve({ ...stage, words: stage.words.filter((x) => WORDS.find((y) => y.s === x).k === k) }))) continue;
    }
    if (size.smart) { let st = begin(stage); if (path.length < 4 || path.every((w) => { st = say({ ...stage, smart: false }, st, w); return !st.done || st.done === 'win'; })) continue; }
    // every word can be said on some road, and the first choices are real ones
    const seen = new Set();
    let first = 0;
    const walk = (st) => canSay(stage, st).forEach((s) => { seen.add(s); const to = say(stage, st, s); if (!to.done) walk(to); });
    walk(begin(stage));
    first = canSay(stage, begin(stage)).length;
    if (seen.size < words.length - 1 || first < 2) continue;
    found.push({ l, stage, path });
  }
  for (const f of take(found, rule ? 14 : 7)) {
    let st = begin(f.stage);
    const told = f.path.map((s) => { st = say(f.stage, st, s); return s + (st.tail ?? '。'); }).join(' → ');
    console.log(`${f.l.toFixed(3)} ${JSON.stringify(f.stage)}\n      ${told}`);
  }
}
if (process.argv[3] === 'back') {
  console.log('\n== back');
  let n = 0;
  for (let i = 0; i < 400000 && n < 12; i++) {
    const tails = take(TAILS, 10).map((c) => c.s);
    const words = take(WORDS, 14).map((w) => w.s);
    const stage = { open: 'ごはん', words, tails, goal: 8 };
    stage.open = words.pop();
    const l = luckBack(stage);
    if (l < 0.004 || l > 0.05) continue;
    n++;
    console.log(l.toFixed(3), JSON.stringify(stage), solveBack(stage).join(' '));
  }
}
