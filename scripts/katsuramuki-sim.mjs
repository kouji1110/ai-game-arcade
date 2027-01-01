#!/usr/bin/env node
// Usage: node scripts/katsuramuki-sim.mjs — how far hands of different skill get in 「大根、向かいの鍋まで」 (public/play/katsuramuki/logic.js).
// A hand wants `want` mm, decides every `beat` seconds, thinks `lead` seconds ahead and errs by `slip` mm.
// It is a model: nobody knows how a real thumb does.
import { begin, mend, reach, metres, skinAt, speedAt, step, thickness, N } from '../public/play/katsuramuki/logic.js';

const HANDS = {
  first: { want: 6.5, beat: 0.2, slip: 2.4, lead: 0.05 },
  third: { want: 5, beat: 0.16, slip: 1.7, lead: 0.08 },
  tenth: { want: 3.8, beat: 0.13, slip: 1.1, lead: 0.1 },
  good: { want: 2.8, beat: 0.1, slip: 0.7, lead: 0.12 },
  master: { want: 2, beat: 0.075, slip: 0.4, lead: 0.13 },
};
export function play(seed, h, rough, blindFrom = Infinity) {
  let st = begin(seed, rough);
  let hold = false, next = 0;
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
  const dt = 1 / 60;
  while (!st.done && st.time < 400) {
    if (st.time >= next) {
      next = st.time + h.beat;
      const look = (h.lead + h.beat / 2) * speedAt(metres(st)) / (2 * Math.PI * st.mean) * N;
      // the hand that is coming to pull is seen; the better the eye, the later it braces
      const brace = st.tug > 0 || reach(st) > 1 - h.beat * 3 ? 2 : 0;
      hold = st.knife + st.v * h.lead > skinAt(st, st.at + look) - h.want - brace + gauss() * h.slip;
    }
    const tap = st.turns > blindFrom;
    step(st, dt, tap ? st.time % 0.14 < 0.071 : hold);
    if (st.torn && !st.done) mend(st);
  }
  return st;
}
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)];
for (const [name, h] of Object.entries(HANDS)) {
  const runs = Array.from({ length: 200 }, (_, i) => play(i + 1, h, 2.9));
  const m = runs.map(metres);
  console.log(name.padEnd(7), `10%: ${q(m, 0.1).toFixed(1)} m  half: ${q(m, 0.5).toFixed(1)} m  90%: ${q(m, 0.9).toFixed(1)} m  best ${q(m, 0.999).toFixed(1)} | ${q(runs.map((r) => r.time), 0.5).toFixed(0)} s, ${q(runs.map(thickness), 0.5).toFixed(1)} mm, to the core ${runs.filter((r) => r.done === 'core').length / 2}%`);
}
for (const beat of [0.1, 0.2, 0.3]) {
  // somebody who only taps in time, without looking
  const m = Array.from({ length: 200 }, (_, i) => { const st = begin(i + 1, 2.9); while (!st.done) { step(st, 1 / 60, st.time % (beat * 2) < beat * 1.06); if (st.torn && !st.done) mend(st); } return metres(st); });
  console.log('blind', beat, q(m, 0.5).toFixed(1), q(m, 0.95).toFixed(1));
}
// the tester of 第668回: makes it flat first, then taps 70/70 ms without looking (must not pass 7 m)
const flat = Array.from({ length: 200 }, (_, i) => metres(play(i + 1, HANDS.good, 2.9, 2)));
console.log('flat, then blind', q(flat, 0.5).toFixed(1), q(flat, 0.95).toFixed(1));
