/*
 * 「せっけんすべり」: 石けん3個のうち、いちばん多かった1個で、だれが何人すべらせるか。goal（目標の人数）を決めるためのもの。
 *   node scripts/sekken-goal.mjs          12軒を測って出す（書きかえるものはない）
 * まっすぐ: 狙わず真下に引く／でたらめ: 向きも強さも適当／狙う: 打ったあと2秒ほどを見こして選び、よかった打ち方を少し直す（手はぶれる）
 * goal は「まっすぐ」と「でたらめ」が3回に1回くらいまで、「狙う」が半分くらい届く数にする。
 */
import { BATHS } from '../public/play/sekken-suberi/baths.js';
import { goalOf, run } from '../public/play/sekken-suberi/sim.js';

const ROUNDS = Number(process.argv[2]) || 60;
let seed = 7;
const r = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000);
const g = () => r() + r() + r() + r() - 2;
/** turn: 何個めの石けんか（カメの部長のいる所がちがう） */
const hit = (b, [a, p, t], turn, limit) => run(b, { t: Math.max(30, Math.round(t)), dx: Math.round(-Math.sin(a) * p), dy: Math.round(Math.cos(a) * p) }, limit, turn).fallen;

function aimed(b, turn) {
  let best = null;
  for (let i = 0; i < 30; i++) {
    const c = [(r() - 0.5) * 2.2, 70 + r() * 30, 60 + r() * 500];
    const n = hit(b, c, turn, Math.round(c[2]) + 220) + r() * 0.9;
    if (!best || n > best.n) best = { n, c };
  }
  const [a, p, t] = best.c;
  return [a + g() * 0.05, Math.min(100, p + g() * 5), t + g() * 18];
}
function careful(b, soaps) {
  let best = null;
  for (let i = 0; i < soaps; i++) {
    const look = !best || (i % 3 === 1 && best.n < b.people.length * 0.7);
    const c = look ? aimed(b, i % 3) : [best.c[0] + g() * 0.07, Math.max(50, Math.min(100, best.c[1] + g() * 7)), best.c[2] + g() * 22];
    const n = hit(b, c, i % 3);
    if (!best || n > best.n) best = { n, c };
  }
  return best.n;
}
const three = (f) => Math.max(f(0), f(1), f(2));
const WAYS = {
  まっすぐ: (b) => three((k) => hit(b, [g() * 0.03, 85 + r() * 15, 60 + r() * 150], k)),
  でたらめ: (b) => three((k) => hit(b, [(r() - 0.5) * 2, 60 + r() * 40, 60 + r() * 300], k)),
  狙う: (b) => careful(b, 3),
  狙って3回遊ぶ: (b) => careful(b, 9),
};
for (const b of BATHS) {
  const goal = goalOf(b);
  const cells = Object.entries(WAYS).map(([name, f]) => {
    const all = Array.from({ length: ROUNDS }, () => f(b)).sort((x, y) => x - y);
    return `${name} ${String(all[ROUNDS >> 1]).padStart(2)}人 ${String(Math.round((all.filter((n) => n >= goal).length / ROUNDS) * 100)).padStart(3)}%`;
  });
  console.log(`${b.name.padEnd(9, '　')} ${String(b.people.length).padStart(2)}人・目標${String(goal).padStart(2)}人 | ${cells.join(' | ')}`);
}
