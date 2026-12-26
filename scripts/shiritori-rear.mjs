#!/usr/bin/env node
// Usage: node scripts/shiritori-rear.mjs [seed] [plain | never:<word> | make:<word> | yawn | kid | kid:<paper of the kid, who begins>] [goal] [tails] [words] [least luck] [most luck] [first word]
// Looks for ways home of 「うしろの席で」 (public/play/shiritori/rear.js), to be chosen by hand: read the combinations aloud.
import { TAILS, WORDS, headOf, tailOf } from '../public/play/shiritori/words.js';
import { beginBack, canStick, fewest, luckBack, solveBack, stick } from '../public/play/shiritori/logic.js';

const [seed = '1', rule = 'plain', goal = '4', nTails = '5', nWords = '8', least = '0.02', most = '0.2', first] = process.argv.slice(2);
let a = Number(seed);
const rnd = () => ((a = (a * 48271) % 2147483647) / 2147483647);
const take = (list, n) => { const l = [...list]; return Array.from({ length: Math.min(n, l.length) }, () => l.splice(Math.floor(rnd() * l.length), 1)[0]); };
const [kind, word] = rule.split(':');
const until = Date.now() + 25000;
let found = 0;
while (Date.now() < until && found < 14) {
  const cards = take(TAILS, Number(nTails) + (kind === 'kid' ? Math.floor(Number(goal) / 2) + 1 : 0)).map((c) => c.s);
  const ends = new Set(cards.map(tailOf));
  if (kind === 'kid' && word) ends.add(tailOf(word));
  else if (word && !ends.has(headOf(word))) continue;
  const pool = WORDS.map((w) => w.s).filter((s) => ends.has(headOf(s)) && s !== word && s !== first);
  const own = kind === 'kid' ? null : word;
  const words = take(pool, Number(nWords) - (own ? 1 : 0));
  // the word to be made (or never made) stands behind another one with the same first letter now and then
  if (own) words.splice(Math.floor(rnd() * (words.length + 1)), 0, word);
  const stage = { open: first ?? take(WORDS, 1)[0].s, words, tails: cards.slice(0, Number(nTails)), goal: Number(goal) };
  if (own) stage[kind] = word;
  if (kind === 'yawn') stage.yawn = true;
  if (kind === 'kid') stage.kid = cards.slice(Number(nTails));
  if (kind === 'kid' && word) Object.assign(stage, { kid: [word, ...stage.kid.filter((k) => k !== word)], kidFirst: true });
  const l = luckBack(stage);
  if (l < Number(least) || l > Number(most)) continue;
  if (kind !== 'kid' && canStick(beginBack(stage)).length < 2) continue;
  const path = solveBack(stage);
  // the rule has to matter: most of the roads that end badly end by it
  const ends2 = {};
  const walk = (st) => canStick(st).forEach((p) => { const to = stick(stage, st, p); if (to.done) ends2[to.done] = (ends2[to.done] ?? 0) + 1; else walk(to); });
  walk(beginBack(stage));
  if (kind === 'yawn' && (ends2.yawn ?? 0) < (ends2.lose ?? 0) + (ends2.mute ?? 0)) continue;
  if (kind === 'never' && !ends2.never) continue;
  if (kind === 'make' && fewest(stage) < 3) continue;
  found++;
  let st = beginBack(stage);
  const told = path.map((p) => { const w = st.word; st = stick(stage, st, p); return w + p; }).join(' → ') + (st.word && stage.make ? ` → ${st.word}` : '');
  console.log(`${l.toFixed(3)} ${JSON.stringify(ends2)} ${JSON.stringify(stage)}\n      ${told}`);
}
