#!/usr/bin/env node
// Usage: node scripts/ore-kantoku-sim.mjs [--write]   「俺ならこうする サッカー監督編」 (public/play/ore-kantoku/):
// how each match goes 500 times with the manager's own board and with the usual one (about 20 seconds).
// --write puts the manager's 500 marks into theirs.js. Run it after ANY change to logic.js or teams.js.
import { writeFileSync } from 'node:fs';
import { TIMES, many } from '../public/play/ore-kantoku/logic.js';
import { GAMES, USUAL, good, mirror, setup } from '../public/play/ore-kantoku/teams.js';

const out = {};
for (const g of GAMES) {
  const foes = g.mirror ? mirror(USUAL) : g.them;
  const r = many(setup(g, g.board, foes), 0, TIMES);
  const base = g.men ? Object.fromEntries(Object.entries(USUAL).filter(([k]) => k !== '茶')) : USUAL;
  const u = many(setup(g, base, foes), 0, TIMES);
  console.log(`${g.name}: 監督 ${good(g, r)}（勝${r.win} 分${r.draw} 負${r.lose}、とる ${(r.gf / TIMES).toFixed(2)} とられる ${(r.ga / TIMES).toFixed(2)}） / ふだんの形 ${good(g, u)}（とる ${(u.gf / TIMES).toFixed(2)} とられる ${(u.ga / TIMES).toFixed(2)}）`);
  if (!g.mirror) out[g.id] = r.marks.join('');
}
if (process.argv.includes('--write')) writeFileSync(new URL('../public/play/ore-kantoku/theirs.js', import.meta.url), `/* 監督の置きかたで500回。0 負け、1 引き分け、2 勝ち。scripts/ore-kantoku-sim.mjs --write が書く */\nexport const THEIRS = ${JSON.stringify(out, null, 2)};\n`);
