/*
 * じゃまする側: 相手が声に出して10まで数える。こちらは、数を答えたくなることを言う。
 * 決まりは1つ:「さいごに口にした数の、つづきを数える」。1つの数を言うのに1秒。
 * deaf のある人は、その数から先は何も聞いていない。sharp のある人は、いまの数からそれより離れた数には、だまされない。
 */
export const END = 10;
/** カード。to(n) = 答える数。turn = 向きがかわる */
export const OPS = {
  ima: (n) => n,
  ato: (n) => END - n,
  hanbun: (n) => Math.floor(n / 2),
  saka: (n) => n,
};
/** 1人ぶんの、はじめ。n = これまでに言った数、dir = 数える向き、goal = そこで押す数 */
export const born = (p) => ({ n: p.from ?? 0, dir: p.down ? -1 : 1, down: !!p.down, slow: p.slow ?? 1, rest: (p.slow ?? 1) - 1, done: null, sneeze: p.sneeze ?? null, wet: false, say: null, caught: null });
const over = (s, n) => (s.down ? n <= 0 : n >= END);
/** 1秒すすめる。card があれば、その答えを言う */
export function tick(s, t, answer) {
  if (s.done !== null) return s;
  if (answer) {
    const n = answer.to;
    const dir = answer.turn ? -s.dir : s.dir;
    return { ...s, n, dir, rest: s.slow - 1, wet: false, say: 'answer', caught: answer.caught ?? null, done: over(s, n) ? t : null };
  }
  if (s.rest > 0) return { ...s, rest: s.rest - 1, say: null, caught: null };
  // くしゃみ: その数を言ったつぎの1秒は、数えられない
  if (s.n === s.sneeze && !s.wet) return { ...s, wet: true, say: 'sneeze', caught: null };
  const n = s.n + s.dir;
  // はしまで来たら、向きをもどす（逆に数えて0、または、へる人が10）
  const back = s.down ? s.dir > 0 && n >= END : s.dir < 0 && n <= 0;
  return { ...s, n, dir: back ? -s.dir : s.dir, rest: s.slow - 1, wet: false, say: 'count', caught: null, done: over(s, n) && !back ? t : null };
}
export const reply = (stage, who, card, s) => {
  const fixed = stage.who[who].says?.[card];
  const to = fixed ?? OPS[card](s.n);
  // 気づく人は、離れた数につられない。いまの数を言いなおす（1秒はかかる）
  const { sharp, deaf } = stage.who[who];
  if (deaf && s.n >= deaf) return null; // もう聞いていない。言ったぶんは、むだになる
  if (sharp && Math.abs(to - s.n) > sharp) return { to: s.n, caught: to };
  return { to, turn: card === 'saka' };
};
export const start = (stage) => ({ t: 0, all: stage.who.map(born), used: [], quiet: 0 });
/** 1秒。card は、いま言うカード（なければ null） */
export function step(stage, g, card = null) {
  const t = g.t + 1;
  const ok = card && canSay(stage, g, card);
  return {
    t,
    all: g.all.map((s, i) => tick(s, t, ok ? reply(stage, i, card, s) : null)),
    used: ok ? [...g.used, [card, t]] : g.used,
    quiet: ok ? stage.wait : Math.max(0, g.quiet - 1),
  };
}
export const canSay = (stage, g, card) => stage.cards.includes(card) && !g.used.some(([c]) => c === card) && g.quiet === 0 && g.t > 0;
export const allDone = (g) => g.all.every((s) => s.done !== null);
/** 全員が押したあと、うまくいったか */
export function won(stage, g) {
  if (!allDone(g)) return false;
  const ends = g.all.map((s) => s.done);
  if (stage.goal === 'same') return ends.every((e) => e === ends[0]);
  return stage.goal === 'max' ? ends[0] <= stage.sec : ends[0] >= stage.sec;
}
/** ぜんぶの言い方をためす。{ すぎた秒: 何とおり } と、勝てる言い方 */
export function solve(stage, limit = 60) {
  const ends = {};
  const wins = [];
  const go = (g) => {
    if (allDone(g)) {
      const e = g.all.map((s) => s.done).join('/');
      ends[e] = (ends[e] ?? 0) + 1;
      if (won(stage, g)) wins.push(g.used);
      return;
    }
    if (g.t >= limit) return;
    go(step(stage, g));
    for (const c of stage.cards) if (canSay(stage, g, c)) go(step(stage, g, c));
  };
  go(start(stage));
  return { ends, wins };
}
