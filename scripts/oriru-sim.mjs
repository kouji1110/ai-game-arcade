#!/usr/bin/env node
// Usage: node scripts/oriru-sim.mjs [weeks]
// 「降りる駅だけ知っている」: how many stations somebody sits in a week, by how they play. Run after changing logic.js.
import { play } from '../public/play/oriru-eki/players.js';
import { makeNaps, playNap } from '../public/play/oriru-eki/nap.js';
import { WEEK, earliest, makeWeek } from '../public/play/oriru-eki/logic.js';

const N = Number(process.argv[2] ?? 300);
for (const who of ['still', 'random', 'signs', 'memory', 'things', 'both', 'peek']) {
  const story = Array.from({ length: 60 }, (_, i) => play({ days: WEEK }, who, i + 1).total).reduce((a, b) => a + b) / 60;
  const weeks = Array.from({ length: N }, (_, i) => play(makeWeek(i + 1), who, i + 1));
  const by = [0, 1, 2, 3, 4].map((d) => (weeks.reduce((a, w) => a + w.days[d], 0) / N).toFixed(1));
  console.log(who.padEnd(8), 'story', story.toFixed(1), ' week', (weeks.reduce((a, w) => a + w.total, 0) / N).toFixed(1), ' days', by.join(' '));
}
const best = (days) => days.reduce((a, d) => a + 7 - earliest(d), 0);
console.log('best     story', best(WEEK), ' week', (Array.from({ length: N }, (_, i) => best(makeWeek(i + 1).days)).reduce((a, b) => a + b) / N).toFixed(1));

// 「みんなを起こす」: 5日の点（起こせた人 − 人ちがい）。all はかたはしから起こす人、talk は寝言だけ、things は物も、memory は顔も
for (const who of ['all', 'talk', 'things', 'memory']) {
  const weeks = Array.from({ length: N }, (_, i) => playNap(makeNaps(i + 1), who));
  const by = [0, 1, 2, 3, 4].map((d) => (weeks.reduce((a, w) => a + w[d].points, 0) / N).toFixed(1));
  console.log('nap', who.padEnd(8), 'story', playNap(makeNaps(0), who).reduce((a, x) => a + x.points, 0), ' days', by.join(' '));
}
