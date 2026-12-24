#!/usr/bin/env node
// Usage: node scripts/futon-guide.mjs      (a few seconds; after changing a night in words.js or the breath in logic.js)
// 「ふとんまで寝たふり」: finds, for every night, a breath that meets every band, and writes when it turns (guide.js).
// The game draws it as the dotted road of the first nights.
import { writeFileSync } from 'node:fs';
import { open, plan, press, step, timetable } from '../public/play/futon-made/logic.js';
import { NIGHTS } from '../public/play/futon-made/words.js';

const all = NIGHTS.map(({ age, lines }) => {
  const w = open(timetable(lines));
  const turns = [];
  let think = 0;
  let turn = null;
  while (!w.over) {
    if (turn === null && w.t >= think) {
      const wait = plan(w, 5.5, 0.25);
      think = w.t + 0.3;
      if (wait < 0.35) turn = w.t + wait;
    }
    if (turn !== null && w.t >= turn) {
      turn = null;
      think = w.t + 0.3;
      press(w, !w.hold);
      turns.push(Math.round(w.t * 100) / 100);
    }
    step(w);
  }
  if (w.over !== 'home' || w.passed < w.marks.length) throw new Error(`${age}: no breath found (${w.passed}/${w.marks.length})`);
  console.log(`${age}: ${w.marks.length} bands, ${turns.length} turns`);
  return turns;
});
writeFileSync('public/play/futon-made/guide.js', `/* 手本の息。切りかえる時刻（秒）。scripts/futon-guide.mjs が計算して書く */\nexport const GUIDE = ${JSON.stringify(all).replaceAll('],[', '],\n  [').replace('[[', '[\n  [').replace(']]', '],\n]')};\n`);
