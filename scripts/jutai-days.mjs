#!/usr/bin/env node
// Usage: node scripts/jutai-days.mjs   (half a minute)
// 「渋滞を消す1台」: which road each day takes, found here and written down (public/play/jutai-wo-kesu/days.js), so that no
// phone has to try the roads while somebody only looks at the poster. Run it after changing sim.js or dailyStage, but keep
// the days that are already out: --from=YYYY-MM-DD leaves everything before that day as it is.
import { writeFileSync } from 'node:fs';
import { FIRST, TURNS } from '../public/play/jutai-wo-kesu/days.js';
import { turnFor } from '../public/play/jutai-wo-kesu/stages.js';

const from = process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? FIRST;
const dayOf = (i) => new Date(Date.parse(`${FIRST}T00:00:00Z`) + i * 86400e3).toISOString().slice(0, 10);
let turns = '';
for (let i = 0; dayOf(i) <= '2028-01-31'; i++) turns += dayOf(i) < from && TURNS[i] ? TURNS[i] : turnFor(dayOf(i)).toString(36);
writeFileSync(
  'public/play/jutai-wo-kesu/days.js',
  `/** 今日の道: one letter a day from FIRST on, which of the roads tried for that day it takes. Written by scripts/jutai-days.mjs. */\nexport const FIRST = '${FIRST}';\nexport const TURNS =\n${turns.match(/.{1,100}/g).map((s) => `  '${s}'`).join(' +\n')};\n`,
);
console.log(`${turns.length} days, ${[...turns].filter((t) => t !== '0').length} of them with another road`);
