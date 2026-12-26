/* 先を読む。負けた日に「こう出せば勝てた」をさがすのと、scripts/kinou-sim.mjs の試し遊びが使う */
import { TURNS, step } from './logic.js';

/** 手札から出せる、ぜんぶの出し方（0〜2枚、順番もべつ） */
export const ways = (hand) => {
  const out = [[]];
  const seen = new Set();
  hand.forEach((a, i) => {
    if (!seen.has(a)) seen.add(a), out.push([a]);
    hand.forEach((b, j) => {
      if (i === j || seen.has(`${a},${b}`)) return;
      seen.add(`${a},${b}`);
      out.push([a, b]);
    });
  });
  return out;
};
/** 出したあとの手札 */
export const rest = (hand, cards) => {
  const h = hand.slice();
  for (const c of cards) h.splice(h.indexOf(c), 1);
  return h;
};
/** 残りの山の順番まで決めたときの、いちばんよい終わり方（幅 wide の探索）。helps は、おとといの自分が出す6枚 */
export function look(s, order, plan, size, wide, helps = []) {
  let line = [{ ...s, order, first: null, all: [] }];
  for (let t = s.turn; t < TURNS; t++) {
    const next = [];
    for (const n of line) for (const c of ways(n.hand)) {
      const r = step(n.you, n.foe, c, plan[t], t, helps[t]);
      const h = rest(n.hand, c);
      const need = Math.max(0, size - h.length);
      next.push({ you: r.you, foe: r.foe, hand: h.concat(n.order.slice(0, need)), order: n.order.slice(need), first: n.first ?? c, all: [...n.all, c], v: r.foe.pile - r.you.pile + (r.you.twice ? 4 : 0) + (r.you.guard - r.you.add) * 0.6 });
    }
    next.sort((a, b) => b.v - a.v);
    line = next.slice(0, wide);
  }
  return line;
}
