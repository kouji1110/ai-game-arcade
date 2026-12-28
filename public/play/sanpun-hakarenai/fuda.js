/* シールのはがれた砂時計を当てる問い。時間は分（整数）。画面のことは何も知らない。
   cases = 何分でありうるか（はがれた砂時計が2つなら、組で）。まだ残っている場合の全部を、いちどに進める。
   見えるのは「砂が残っているか、いないか」だけ。見え方が分かれたら、残りが多いほうが本当だったことになる。
   だから、2通り残っているうちに答えると、かならずはずれる。 */
import { flip, fresh, pass, until } from './logic.js';

export const begin = (q, cases = q.cases) => cases.map((c) => {
  let n = 0;
  return { c, s: fresh({ glasses: q.glasses.map((g) => (Array.isArray(g) ? g.map((t) => t || c[n++]) : g || c[n++])), dishes: [] }) };
});
export const turnAll = (all, i) => all.map(({ c, s }) => ({ c, s: flip(s, i) }));
/** 見えるもの: どのガラスに砂が残っているか */
export const look = (s) => s.u.map((g) => g.top.map((a) => (a ? 1 : 0)).join('')).join(' ');
/** 次にどれかが落ちるまで待つと、見え方ごとに分かれる */
export function split(all) {
  const by = new Map();
  for (const { c, s } of all) {
    const n = pass(s, until(s));
    const k = look(n);
    by.set(k, [...(by.get(k) ?? []), { c, s: n }]);
  }
  return [...by.values()];
}
/** 本当だったことになる組。いちばん多く残るもの。同じ数なら、前の回の答え（not）のないほう、それも同じなら coin で決める */
export function stay(all, not = '', coin = () => 0) {
  const by = split(all);
  const most = Math.max(...by.map((g) => g.length));
  const big = by.filter((g) => g.length === most);
  const other = big.filter((g) => !g.some((x) => x.c.join() === not));
  const from = other.length ? other : big;
  return from[Math.floor(coin() * from.length)];
}
export const moving = (all) => all.some(({ s }) => until(s) > 0);

const keyOf = (all) => all.map(({ c, s }) => `${c}:${s.u.map((g) => g.top).join('|')}`).join('/');
/** どう分かれても1つに決まる、いちばん少ない待つ回数。{ n, turns } turns = 次に返すもの。なければ null */
export function plan(q, all = begin(q), limit = 8) {
  const memo = new Map();
  const size = q.glasses.length;
  const sets = [...Array(1 << size).keys()].slice(0).map((m) => [...Array(size).keys()].filter((i) => m & (1 << i)));
  const can = (now, n) => {
    if (now.length < 2) return [];
    if (!n) return null;
    const key = keyOf(now);
    const seen = memo.get(key) ?? { no: 0 };
    if (seen.yes && seen.yes.n <= n) return seen.yes.turns;
    if (seen.no >= n) return null;
    for (const turns of sets) {
      const a = turns.reduce(turnAll, now);
      if (!moving(a)) continue;
      if (split(a).every((g) => can(g, n - 1))) {
        memo.set(key, { ...seen, yes: { n, turns } });
        return turns;
      }
    }
    memo.set(key, { ...seen, no: n });
    return null;
  };
  for (let n = all.length < 2 ? 0 : 1; n <= limit; n++) {
    const turns = can(all, n);
    if (turns) return { n, turns };
  }
  return null;
}
