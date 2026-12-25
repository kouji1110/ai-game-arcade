/*
 * わざと負ける、カードの勝負。カードは [絵, 数]（絵は 0 みかん・1 もち・2 まつ、数は 1〜8）。
 * 前に出た絵と同じ絵を持っていたら、それを出す。同じ絵でいちばん大きい人の勝ち。勝った人が次に先に出す。
 * あなたのカードは0番の席。勝てたのに負けた回があると、そのとき勝てたカードに目がつく（eyed）。
 * 目のついたカードをあとで出して、勝てば「とっておいた」、負ければ「わざとだ」と思われる（doubt）。
 */
export const CAUGHT = 2;
const by = (f) => (a, b) => f(a) - f(b) || a[0] - b[0] || a[1] - b[1];
const big = (cs) => [...cs].sort(by((q) => -q[1]))[0];
const small = (cs) => [...cs].sort(by((q) => q[1]))[0];
export const same = (a, b) => a[0] === b[0] && a[1] === b[1];
/** 台のカードで、いま勝っているもの。[席, カード] */
export const best = (table) => table.reduce((w, p) => (!w || (p[1][0] === table[0][1][0] && p[1][1] > w[1][1]) ? p : w), null);
export const legal = (hand, table) => {
  const own = table.length ? hand.filter((q) => q[0] === table[0][1][0]) : [];
  return own.length ? own : hand;
};
const beats = (q, table) => {
  const w = best(table);
  return !!w && q[0] === w[1][0] && q[1] > w[1][1];
};
/** 相手の手。だれも考えこまない: くせのとおりに出す */
export const HABITS = {
  /** いつもいちばん大きいの。勝てないときは、いちばん小さいの */
  big(hand, table) {
    const can = legal(hand, table);
    if (!table.length) return big(can);
    const up = can.filter((q) => beats(q, table));
    return up.length ? big(up) : small(can);
  },
  /** けち: 勝てるなかで、いちばん小さいの。先に出すときも小さいの */
  thrifty(hand, table) {
    const can = legal(hand, table);
    if (!table.length) return small(can);
    const up = can.filter((q) => beats(q, table));
    return small(up.length ? up : can);
  },
  /** たくさん持っている絵から出す（同じ数なら左の絵）。勝てるなら小さく勝つ */
  many(hand, table) {
    if (table.length) return HABITS.thrifty(hand, table);
    const n = [0, 1, 2].map((s) => hand.filter((q) => q[0] === s).length);
    return big(hand.filter((q) => q[0] === n.indexOf(Math.max(...n))));
  },
  /** 早く片づけたい: いちばん少ない絵から（同じ数なら左の絵）、小さい順に。勝てるなら大きく勝つ */
  few(hand, table) {
    if (table.length) return HABITS.big(hand, table);
    const n = [0, 1, 2].map((s) => hand.filter((q) => q[0] === s).length || 99);
    return small(hand.filter((q) => q[0] === n.indexOf(Math.min(...n))));
  },
  /** この人も、わざと負ける。勝たないなかで、いちばん大きいの */
  lose(hand, table) {
    const can = legal(hand, table);
    if (!table.length) return small(can);
    const under = can.filter((q) => !beats(q, table));
    return under.length ? big(under) : big(can);
  },
};
export function open(stage) {
  return { stage, hands: stage.hands.map((h) => h.map((q) => [...q])), lead: stage.lead ?? 1, table: [], got: stage.hands.map(() => 0), log: [], eyed: [], doubt: stage.doubt ?? 0 };
}
export const copy = (g) => ({ ...g, hands: g.hands.map((h) => [...h]), table: [...g.table], got: [...g.got], log: [...g.log], eyed: [...g.eyed] });
export const turn = (g) => (g.lead + g.table.length) % g.hands.length;
export const done = (g) => g.hands.every((h) => !h.length) && !g.table.length;
export const theirs = (g) => HABITS[g.stage.who[turn(g) - 1].habit](g.hands[turn(g)], g.table);
export const isEyed = (g, q) => g.eyed.some((e) => same(e, q));
/** いまの番の人が1枚出す。全員が出したら、台はそのまま（settle で片づける） */
export function put(g, q) {
  const i = turn(g);
  // 目がつくのは、相手のカードを見てから出したときだけ
  if (i === 0) g.saw = { eyed: isEyed(g, q), could: legal(g.hands[0], g.table).filter((c) => beats(c, g.table)) };
  g.table.push([i, q]);
  g.hands[i] = g.hands[i].filter((c) => !same(c, q));
  return g;
}
export const full = (g) => g.table.length === g.hands.length;
/** 1回の勝ち負け。{ who, kept: とっておいたと思われた, doubt: わざとだと思われた, eyed: 新しく目のついたカード } */
export function settle(g) {
  const [who] = best(g.table);
  const mine = g.table.find((p) => p[0] === 0)[1];
  const out = { who, kept: false, doubt: false, eyed: [] };
  if (g.saw.eyed) {
    if (who === 0) out.kept = true;
    else out.doubt = true;
    g.eyed = g.eyed.filter((e) => !same(e, mine));
  }
  if (who !== 0) {
    out.eyed = g.saw.could.filter((c) => !same(c, mine) && !isEyed(g, c));
    g.eyed.push(...out.eyed);
  }
  if (out.doubt) g.doubt += 1;
  g.got[who] += 1;
  g.log.push(who);
  g.lead = who;
  g.table = [];
  return out;
}
/** 相手が望んだとおりか。だめなら、わけの名前 */
export function verdict(g) {
  const [me, them, ...rest] = g.got;
  if (g.doubt >= CAUGHT) return 'caught';
  if (g.stage.want === 'by1') {
    if (them <= me) return 'lost';
    if (them - me > 1) return 'easy';
  }
  if (them <= Math.max(me, ...rest)) return rest.length && Math.max(...rest) >= them && me < them ? 'rookie' : 'lost';
  if (g.stage.want === 'last' && g.log.at(-1) !== 1) return 'last';
  if (g.stage.want === 'sulk' && g.log.some((w, i) => i && w !== 1 && g.log[i - 1] !== 1)) return 'sulk';
  if (g.stage.want === 'early' && g.log.slice(0, 4).filter((w) => w === 1).length < 3) return 'early';
  // stage.doubt は、前の人から聞いたうわさ。この勝負でうたがわれたのではない
  return g.doubt > (g.stage.doubt ?? 0) ? 'ok' : 'perfect';
}
/** 相手の番を、あなたの番か1回の終わりまで進める（計算用） */
function run(g) {
  while (!done(g)) {
    if (full(g)) settle(g);
    else if (turn(g) === 0) break;
    else put(g, theirs(g));
  }
  return g;
}
/** 全部の出し方を試す。道の数と、うまくいった数、手本 */
export function solve(g0, cap = 200000) {
  const sum = { all: 0, ok: 0, perfect: 0, way: null, odds: 0 };
  const walk = (g, way, p) => {
    if (sum.all >= cap) return;
    run(g);
    if (done(g)) {
      sum.all += 1;
      const v = verdict(g);
      if (v === 'ok' || v === 'perfect') {
        sum.ok += 1;
        sum.odds += p;
        if (v === 'perfect') {
          sum.perfect += 1;
          sum.way ??= way;
        }
      }
      return;
    }
    if (g.doubt >= CAUGHT) {
      sum.all += 1;
      return;
    }
    const can = legal(g.hands[0], g.table);
    for (const q of can) walk(put(copy(g), q), [...way, q], p / can.length);
  };
  walk(copy(g0), [], 1);
  return sum;
}
/** あまり考えない人たちの出し方。どれでもうまくいく配りは、つまらない */
export const NAIVE = {
  small: (g, can) => small(can),
  big: (g, can) => big(can),
  /** 負けられるなら、いちばん大きいので負ける */
  duck: (g, can) => HABITS.lose(g.hands[0], g.table) ?? can[0],
  /** 目のつかないように負ける。だめなら勝つ */
  shy(g, can) {
    if (!g.table.length) return small(can);
    const up = can.filter((q) => beats(q, g.table));
    return up.length ? big(up) : big(can);
  },
};
export function follow(stage, pick) {
  const g = run(open(stage));
  let i = 0;
  while (!done(g) && g.doubt < CAUGHT) {
    const can = legal(g.hands[0], g.table);
    put(g, typeof pick === 'function' ? pick(g, can) : pick[i]);
    i += 1;
    run(g);
  }
  return g;
}
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function deal(base, seed) {
  const rnd = random(seed);
  const pack = [0, 1, 2].flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [s, n]));
  for (let i = pack.length - 1; i; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [pack[i], pack[j]] = [pack[j], pack[i]];
  }
  const n = base.each ?? 7;
  const hands = Array.from({ length: base.who.length + 1 }, (_, k) => pack.slice(k * n, k * n + n).sort((a, b) => a[0] - b[0] || a[1] - b[1]));
  return { ...base, hands };
}
/** ちょうどよいむずかしさの配りを探す。odds は、でたらめに出してうまくいく割合 */
export function find(base, seed, [lo, hi] = [0.02, 0.12], tries = 400) {
  let near = null;
  for (let i = 0; i < tries; i += 1) {
    const s = deal(base, seed + i * 7919);
    const r = solve(open(s), 6000);
    if (!r.way) continue;
    const off = r.odds < lo ? lo - r.odds : r.odds > hi ? r.odds - hi : 0;
    const dull = Object.values(NAIVE).some((f) => ['ok', 'perfect'].includes(verdict(follow(s, f))));
    if (!off && !dull) return { ...s, seed: seed + i * 7919, odds: r.odds };
    if (!near || off + (dull ? 1 : 0) < near.off) near = { off: off + (dull ? 1 : 0), s: { ...s, odds: r.odds } };
  }
  return near?.s ?? null;
}
