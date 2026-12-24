// だれが、どのくらい勝つか。node scripts/karuta-sim.mjs [試合の数]
// 遊ぶ人の型: 決まった字から、絵をさがして手が出るまでの秒と、もう出た歌を覚えているか。
import { PEOPLE, newMatch, takeSeat, plan, touch, nextReading, reading, open, decides, heardAt } from '../public/play/zenbu-ka/logic.js';
const N = Number(process.argv[2] ?? 400);
export const PLAYERS = {
  "はやい・覚える": { hand: 0.9, see: 0.02, track: true },
  "ふつう・覚える": { hand: 1.15, see: 0.035, track: true },
  "ふつう・覚えない": { hand: 1.15, see: 0.035 },
  ゆっくり: { hand: 1.7, see: 0.06 },
  聞きおわってから: { hand: 1.2, see: 0.035, line: true },
  でたらめ: { wild: true },
};
export function play(who, me, rnd = Math.random) {
  const m = newMatch(who, rnd);
  do {
    takeSeat(m, rnd);
    const id = reading(m);
    const it = plan(m, rnd);
    const k = me.line ? 5 : decides(id, me.track ? open(m) : m.all);
    const mine = me.wild ? { t: 0.9, card: m.left[Math.floor(rnd() * m.left.length)] }
      : m.left.includes(id) ? { t: heardAt(id, k) + (me.hand + me.see * m.left.length) * (0.8 + rnd() * 0.5), card: id } : null;
    for (const [side, a] of [['mine', mine], ['theirs', it]].filter((x) => x[1]).sort((a, b) => a[1].t - b[1].t)) if (touch(m, side, a.card, a.t).ok) break;
  } while (nextReading(m));
  return m.mine.length - m.theirs.length;
}
if (process.argv[1].endsWith('karuta-sim.mjs')) {
  for (const [name, me] of Object.entries(PLAYERS)) {
    console.log(name.padEnd(10, '　'), Object.keys(PEOPLE).map((who) => {
      const d = Array.from({ length: N }, () => play(who, me));
      return `${PEOPLE[who].name} ${Math.round((100 * d.filter((x) => x > 0).length) / N)}%（${(d.reduce((a, b) => a + b, 0) / N).toFixed(1)}）`;
    }).join('  '));
  }
}
