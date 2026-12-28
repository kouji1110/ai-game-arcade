/**
 * How hard the rooms of まくら投げは、見られている (one move at a time) are: node scripts/makura-te.mjs [runs]
 * For each kind of player: the fewest moves that win, how often a clumsy one wins, and whether any chain of rooms leads to one nobody can win.
 */
import { ROOMS, play, start, KEYS } from '../public/play/makura-nage/te.js';
import { good, moves, solve } from '../public/play/makura-nage/yomi.js';
const dice = (x) => () => (x = (x * 16807) % 2147483647) / 2147483647;
/** Somebody who looks `deep` moves ahead and slips now and then */
export function person(foes, { deep = 1, slip = 0.15, use = KEYS, rnd }) {
  let s = start(foes);
  const value = (s, d) => {
    if (s.done) return s.done === 'win' ? 50 - s.t : -50;
    if (!d) return good(s) - Math.min(...s.foes.filter((f) => f.hp).map((f) => Math.abs(f.lane - s.me.lane))) * 0.1;
    return Math.max(...moves(s, use).map((k) => value(play(s, k).s, d - 1)));
  };
  while (!s.done) {
    const l = moves(s, use);
    const k = rnd() < slip ? l[Math.floor(rnd() * l.length)] : l.map((k) => [value(play(s, k).s, deep - 1) + rnd() * 0.3, k]).sort((a, b) => b[0] - a[0])[0][1];
    s = play(s, k).s;
  }
  return s;
}
const mean = (l) => (l.length ? (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1) : '-');
if (process.argv[1].endsWith('makura-te.mjs')) {
  const runs = Number(process.argv[2] ?? 25);
  for (const [name, use, deep, slip] of [['pillows only', 'LRPZ', 1, 0.2], ['likes futons', 'LRFZ', 2, 0.2], ['all, 1 ahead', 'LRPFZD', 1, 0.2], ['all, 2 ahead', 'LRPFZD', 2, 0.1], ['all, 3 ahead', 'LRPFZD', 3, 0]]) {
    const win = ROOMS.map(() => 0), tries = ROOMS.map(() => 0), len = ROOMS.map(() => []), best = ROOMS.map(() => []);
    let stuck = 0;
    for (let g = 0; g < runs; g++) {
      const rnd = dice(g * 7919 + 13), p = [], night = null;
      for (let i = 0; i < ROOMS.length; i++) {
        let s, n = 0;
        const foes = ROOMS[i].foes(p, night);
        const b = solve(foes, KEYS, 500, 1);
        if (!b.length) { stuck++; break; }
        best[i].push(b[0].t);
        do { s = person(foes, { deep, slip, use: [...use], rnd }); tries[i]++; } while (s.done !== 'win' && ++n < 12);
        if (s.done === 'win') { win[i]++; len[i].push(s.t); }
        p[i] = s.done === 'win' ? s.mine : b[0].mine;
      }
    }
    console.log(name.padEnd(13), 'win a try', win.map((w, i) => (w / tries[i]).toFixed(2)).join(' '), '| moves', len.map(mean).join(' '), '| fewest', best.map(mean).join(' '), '| nobody can', stuck);
  }
}
