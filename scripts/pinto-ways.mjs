/**
 * 「ピントが合うと動く」の撮りかたをさがす（1分ほど）: node scripts/pinto-ways.mjs [id…]
 * 撮りかた = [何番めの物にピントを合わせるか, 何秒] の列。物の速さや場所を変えたら回して、tests/fixtures/pinto-ways.json を書きかえる。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { follow } from '../public/play/pinto-ga-au-to/follow.js';
import { STAGES } from '../public/play/pinto-ga-au-to/stages.js';

const file = new URL('../tests/fixtures/pinto-ways.json', import.meta.url);
let ways = {};
try {
  ways = JSON.parse(readFileSync(file, 'utf8'));
} catch {
  /* はじめて */
}
let seed = 11;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cost = (st, way) => {
  const { result: j } = follow(st, way);
  return j.miss.reduce((a, m) => a + m.d + (m.phase ? 250 : 0), 0) + j.gap + j.hide.length * 500 + way.reduce((a, w) => a + w[1], 0) * 0.4;
};
const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
const only = process.argv.slice(2);
for (const st of STAGES.filter((s) => !only.length || only.includes(s.id))) {
  const movers = st.things.map((_, i) => i).filter((i) => st.things[i].go);
  let best = null;
  // カメを待つ写真では、だれもいない所を見て待つ
  const wait = st.id === 'medama';
  for (const order of st.id === 'tou' ? [[1, 0, -0.5]] : wait ? perms(movers.filter((i) => !st.things[i].shy)).map((p) => [...p, -0.5]) : perms(movers)) {
    for (let r = 0; r < (st.id === 'tou' || wait ? 24 : 3); r += 1) {
      let way = order.map((i) => [i, 0.3 + R() * (i < 0 ? 11 : 6)]);
      let c = cost(st, way);
      for (let i = 0; i < 220; i += 1) {
        const next = way.map(([a, t]) => [a, R() < 0.6 ? Math.max(0, Math.min(11, t + (R() - 0.5) * (i < 110 ? 5 : 0.7))) : t]);
        const d = cost(st, next);
        if (d < c) [way, c] = [next, d];
      }
      if (!best || c < best.c) best = { c, way };
    }
  }
  const { result, seconds } = follow(st, best.way);
  ways[st.id] = best.way.map(([a, t]) => [a, Math.round(t * 60) / 60]);
  console.log(st.id, result.ok ? `${result.percent}%` : 'だめ', `${seconds.toFixed(1)}秒`, best.way.map(([a, t]) => `${st.things[a]?.name ?? 'だれもいない所'} ${t.toFixed(1)}`).join(' → '));
}
writeFileSync(file, `${JSON.stringify(ways, null, 1)}\n`);
