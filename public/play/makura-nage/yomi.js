/*
 * 先を読む係。その部屋に、うまくやれば何手で勝てるか。全部は読まず、よさそうな局面だけを残していくので、
 * 本当のいちばんより多いことはあっても、少ないことはない。
 */
import { HEARTS, KEYS, can, play, start } from './te.js';
export const moves = (s, use) => (s.me.lift ? ['T'] : [...use].filter((k) => can(s, k)));
const key = (s) => [s.me.lane, s.me.hp, +s.me.lift, +s.me.lamp, +s.me.dark, s.me.futons, ...s.foes.map((f) => [f.lane, f.hp, f.at % f.list.length, +f.lift, +f.down, +f.dark].join())].join('|');
/** いちばん早い勝ちかた（多くて many こ）。1手ごとに cap こまで残す。more: そこから何手おそい勝ちかたまで集めるか */
export function solve(foes, use = KEYS, cap = 6000, many = 30, more = 0) {
  let line = [start(foes)];
  const all = [];
  let left = more;
  while (line.length) {
    const next = new Map();
    const won = [];
    for (const s of line)
      for (const k of moves(s, use)) {
        const { s: n } = play(s, k);
        if (n.done === 'win') won.push(n);
        else if (!n.done) next.set(key(n), n);
      }
    all.push(...won.slice(0, many));
    if (all.length && !left--) return all;
    line = [...next.values()];
    if (line.length > cap) line = line.sort((a, b) => good(b) - good(a)).slice(0, cap);
  }
  return all;
}
export const good = (s) => s.me.hp * 1.2 - s.foes.reduce((n, f) => n + f.hp, 0) * 2;

/**
 * 少しおそく勝つと、次の相手がもっと楽になる勝ちかた。next(手) は、その手をまねする次の部屋の相手。
 * { t: ここを何手で, next: 次を早くて何手で } か null（now は、いまの勝ちかたでの次の部屋の手数）
 */
export function softer(foes, next, now) {
  const wins = solve(foes, KEYS, 150, 6, 3);
  let best = null;
  for (const w of wins) {
    const t = solve(next(w.mine), KEYS, 80, 1)[0]?.t;
    if (t && t < now && (!best || t < best.next)) best = { t: w.t, next: t };
  }
  return best;
}
