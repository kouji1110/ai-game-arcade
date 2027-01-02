/**
 * 急須のお茶。画面のことは知らない。量は ml、濃さは 0（湯）〜1（にがい）。
 * 急須から出るお茶は、出はじめがうすく、さいごが濃い。湯のみの濃さは、入ったお茶の平均。くじはない。
 */
export const OFF_ML = 11; // 量は、これだけちがってもいい
export const OFF_S = 0.065; // 濃さは、これだけちがってもいい
export const FAST = 34; // いちばん速いときの、1秒に出る量
const FIRST = 7; // 出はじめの速さ。ちょんと押せば、少しだけ
const RISE = 0.55; // いちばん速くなるまでの秒
const TAIL = 0.13; // はなしてから、止まるまで

export const total = (pot) => pot.reduce((a, b) => a + b.ml, 0);
/** はじめから v ml 出たところの濃さ */
export function strengthAt(pot, v) {
  let at = 0;
  for (const b of pot) {
    if (v <= at + b.ml || b === pot.at(-1)) return b.lo + (b.hi - b.lo) * Math.max(0, Math.min(1, (v - at) / b.ml));
    at += b.ml;
  }
  return 0;
}
/** a から b までに出るお茶の、濃さ×量 */
export function soak(pot, a, b) {
  let at = 0;
  let sum = 0;
  for (const p of pot) {
    const x = Math.max(a, at);
    const y = Math.min(b, at + p.ml);
    if (y > x) sum += (y - x) * strengthAt([p], (x + y) / 2 - at);
    at += p.ml;
  }
  return sum;
}
/** つぎかた（[だれ, ml] の列）から、ほしい量と濃さを出す。だから、どの席にもかならず答えがある */
export function wants(stage) {
  const cups = stage.who.map(() => ({ ml: 0, sum: 0 }));
  let v = 0;
  for (const [i, ml] of stage.way) {
    if (i >= 0) {
      cups[i].ml += ml;
      cups[i].sum += soak(stage.pot, v, v + ml);
    }
    v += ml;
  }
  return cups.map((c) => ({ ml: c.ml, s: c.ml ? c.sum / c.ml : 0 }));
}
export function open(stage) {
  return {
    stage,
    want: wants(stage),
    cups: stage.who.map((w) => ({ ml: 0, sum: 0, cap: w.cap ?? 140, over: 0 })),
    v: 0, // 急須から出た量
    all: total(stage.pot),
    flow: 0,
    held: 0,
    at: null, // 急須の口の下にある湯のみ。-1 は、だれの湯のみでもない所
    spilt: 0,
    log: [], // だれに、どこからどこまで
    stem: null, // 茶柱が入った湯のみ
    rest: 0,
    news: [],
    over: false,
    ok: false,
  };
}
/** つぐ前の写し。1つもどすときに使う */
export const keepOf = (g) => ({ cups: g.cups.map((c) => ({ ...c })), v: g.v, spilt: g.spilt, log: g.log.map((l) => ({ ...l })), stem: g.stem });
export function undo(g, k) {
  Object.assign(g, { cups: k.cups, v: k.v, spilt: k.spilt, log: k.log, stem: k.stem, flow: 0, held: 0, rest: 0, news: [], over: false, ok: false });
}
export const strengthOf = (cup) => (cup.ml > 0.01 ? cup.sum / cup.ml : 0);
/** いま、この人の湯のみにつげるか */
export function isOpen(g, i) {
  const w = g.stage.who[i];
  return !!w && g.v >= (w.from ?? 0) - 1e-6 && g.v < (w.until ?? Infinity);
}
/** つぐ回数。同じ湯のみにつづけてついだら1回 */
export const pours = (g) => g.log.filter((l, i) => l.b - l.a > 1.5 && (!i || g.log[i - 1].i !== l.i)).length;
export const model = (stage) => stage.way.filter(([i], k) => i >= 0 && (!k || stage.way[k - 1][0] !== i)).length;

/** 1コマ。hold: 押しているか、at: 口の下の湯のみ（-1 は、あいだ）、moving: 急須がうごいている */
export function tick(g, dt, hold, at, moving = false) {
  if (g.over) return;
  const left = g.all - g.v;
  g.at = at;
  if (hold && !moving && left > 0) {
    g.held += dt;
    g.flow = Math.min(FAST, FIRST + ((FAST - FIRST) * g.held) / RISE);
  } else {
    g.held = 0;
    g.flow = Math.max(0, g.flow - (FAST / TAIL) * dt);
  }
  const ml = Math.min(left, g.flow * dt);
  if (ml > 0) {
    const a = g.v;
    g.v += ml;
    const w = g.stage.who[at];
    const i = w && (w.from ?? 0) <= a + 1e-6 && a < (w.until ?? Infinity) ? at : -1;
    if (i >= 0) {
      const c = g.cups[i];
      const fits = Math.min(ml, c.cap - c.ml);
      if (fits > 0) {
        c.ml += fits;
        c.sum += soak(g.stage.pot, a, a + fits);
      }
      if (ml > fits + 1e-9) {
        if (!c.over) g.news.push({ kind: 'over', i });
        c.over += ml - fits;
      }
    } else g.spilt += ml;
    const last = g.log.at(-1);
    if (last && last.i === i && a - last.b < 1e-6) last.b = g.v;
    else g.log.push({ i, a, b: g.v });
    const st = g.stage.stem;
    if (st && g.stem === null && g.v >= st.at) {
      g.stem = i;
      g.news.push({ kind: 'stem', i });
    }
    g.stage.who.forEach((p, k) => {
      if (p.from && a < p.from && g.v >= p.from) g.news.push({ kind: 'come', i: k });
      if (p.until && a < p.until && g.v >= p.until) g.news.push({ kind: 'close', i: k });
    });
    if (g.v >= g.all - 1e-6) {
      g.v = g.all;
      g.news.push({ kind: 'empty' });
    }
  }
  // みんなの分ができたか、急須が空になったら、少しまって終わり
  const still = g.flow === 0 && (g.v >= g.all || (!hold && done(g) && !g.stage.dry));
  g.rest = still ? g.rest + dt : 0;
  if (g.rest > 0.7) {
    g.over = true;
    g.ok = done(g);
  }
}
/** その人の湯のみは、どうなっているか: '' まだ・'ok'・'thin'・'dark'・'less'・'more'・'unlike' */
export function stateOf(g, i) {
  const w = g.stage.who[i];
  const c = g.cups[i];
  const n = g.want[i];
  if (w.mine) return c.ml > 25 ? 'ok' : '';
  if (c.over > 4 || c.ml > n.ml + OFF_ML) return 'more';
  if (c.ml < n.ml - OFF_ML) return c.ml < 3 ? '' : 'less';
  if (w.like !== undefined) {
    // 濃さは何でもいい。となりと同じなら
    const d = g.cups[w.like];
    if (d.ml < g.want[w.like].ml - OFF_ML) return 'less';
    return Math.abs(strengthOf(c) - strengthOf(d)) <= OFF_S ? 'ok' : 'unlike';
  }
  const d = strengthOf(c) - n.s;
  return Math.abs(d) <= OFF_S ? 'ok' : d < 0 ? 'thin' : 'dark';
}
export function done(g) {
  const st = g.stage.stem;
  if (st && g.stem !== st.to) return false;
  return g.stage.who.every((w, i) => w.mine || stateOf(g, i) === 'ok');
}
/** ここまでなら、全員ぴったり。1 が、ぎりぎり通る所 */
export const PITTA = 0.6;
/** うまくいった席で、ほしいお茶からいちばん離れていた人: { i, why: 'thin' 'dark' 'unlike' 'less' 'more', by: 0〜1 } */
export function farthest(g) {
  let most = { i: -1, why: 'thin', by: 0 };
  g.stage.who.forEach((w, i) => {
    if (w.mine) return;
    const [c, n] = [g.cups[i], g.want[i]];
    const s = strengthOf(c) - (w.like === undefined ? n.s : strengthOf(g.cups[w.like]));
    const ml = c.ml - n.ml;
    const by = Math.max(Math.abs(s) / OFF_S, Math.abs(ml) / OFF_ML);
    if (by <= most.by) return;
    const why = Math.abs(s) / OFF_S < by ? (ml < 0 ? 'less' : 'more') : w.like !== undefined ? 'unlike' : s < 0 ? 'thin' : 'dark';
    most = { i, why, by };
  });
  return most;
}
/** だめだったわけを、1つ */
export function blame(g) {
  const st = g.stage.stem;
  const list = g.stage.who.map((w, i) => ({ i, why: w.mine ? 'ok' : stateOf(g, i) || 'less' })).filter((q) => q.why !== 'ok');
  const order = ['more', 'thin', 'dark', 'unlike', 'less'];
  list.sort((a, b) => order.indexOf(a.why) - order.indexOf(b.why));
  if (g.spilt > 18) return { why: 'spilt', i: -1 };
  if (st && g.stem !== st.to && (!list.length || list.every((q) => q.why === 'less'))) return { why: 'stem', i: st.to };
  return list[0] ?? null;
}
/** つぎかたのとおりに、機械でついでみる（テストと、お手本の線） */
export function follow(stage, way = stage.way, dt = 1 / 60) {
  const g = open(stage);
  let goal = 0;
  for (const [n, [i, ml]] of way.entries()) {
    goal += ml;
    const drain = stage.dry && n === way.length - 1; // さいごの1滴まで
    for (let k = 0; k < 3000 && !g.over && g.v < g.all && (drain || g.v < goal - g.flow * TAIL * 0.5); k += 1) tick(g, dt, true, i);
    for (let k = 0; k < 14 && !g.over; k += 1) tick(g, dt, false, i);
  }
  for (let k = 0; k < 120 && !g.over; k += 1) tick(g, dt, false, way.at(-1)[0]);
  return g;
}

const CELL = 5; // ならべかえを考えるときの、1こまの ml
/** 急須を CELL ml ずつに切って、だれに入ったか */
function cellsOf(g) {
  return Array.from({ length: Math.round(g.all / CELL) }, (_, k) => {
    const v = (k + 0.5) * CELL;
    return g.log.find((l) => v >= l.a && v < l.b)?.i ?? -1;
  });
}
/** だれに入ったかの列から、つぎかた（way の形）へ */
const wayOf = (own) => own.reduce((w, i) => (w.at(-1)?.[0] === i ? w.at(-1)[1] += CELL : w.push([i, CELL]), w), []);
/** ほしいお茶から、みんなでどれだけ離れているか。0 なら、全員ちょうどいい */
function offBy(stage, want, teas, own) {
  const cups = want.map(() => ({ ml: 0, sum: 0 }));
  own.forEach((i, k) => {
    if (i < 0) return;
    cups[i].ml += CELL;
    cups[i].sum += teas[k] * CELL;
  });
  let off = 0;
  stage.who.forEach((w, i) => {
    if (w.mine) return;
    off += Math.max(0, Math.abs(cups[i].ml - want[i].ml) - OFF_ML / 2) / 60;
    const s = w.like === undefined ? want[i].s : strengthOf(cups[w.like]);
    off += Math.max(0, Math.abs(strengthOf(cups[i]) - s) - OFF_S / 2) * 3;
  });
  if (stage.stem && own[Math.floor(stage.stem.at / CELL)] !== stage.stem.to) off += 1;
  return off;
}
/**
 * だめだったつぎかたを、1か所だけ直すならどこか。2人の分をとりかえるか、1人の分をもう1人へまわす。
 * 直したあとの全員を計算して、いちばん近づくものを返す（あまり良くならないときは null）。
 * { a: { i, from, to }, b: { i, from, to } | null（まわすだけ）, to: まわす先, way, ok: これで全員ちょうどいいか }
 */
export function mend(g) {
  const { stage, want } = g;
  const own = cellsOf(g);
  const n = own.length;
  const teas = own.map((_, k) => strengthAt(stage.pot, (k + 0.5) * CELL));
  const may = (i, k) => (stage.who[i].from ?? 0) <= k * CELL + 1e-6 && (k + 1) * CELL <= (stage.who[i].until ?? Infinity) + 1e-6;
  const fits = (i, at, len) => may(i, at) && may(i, at + len - 1);
  const run = own.map((i, k) => {
    let e = k;
    while (e < n && own[e] === i) e += 1;
    return e - k; // ここから、同じ人がいくつ続くか
  });
  const start = offBy(stage, want, teas, own);
  let best = null;
  const weigh = (next, make) => {
    const off = offBy(stage, want, teas, next);
    const score = off + wayOf(next).length * 0.05; // つぐ回数の少ないほう。こま切れの直しかたは、考えかたが伝わらない
    if (!best || score < best.score - 1e-9) best = { off, score, next, ...make() };
  };
  for (let len = 3; len <= 20; len += 1) {
    for (let p = 0; p + len <= n; p += 1) {
      if (run[p] < len || own[p] < 0) continue;
      const a = { i: own[p], from: p * CELL, to: (p + len) * CELL };
      stage.who.forEach((_, i) => {
        if (i === own[p] || !fits(i, p, len)) return;
        weigh(own.map((o, k) => (k >= p && k < p + len ? i : o)), () => ({ a, b: null, to: i }));
      });
      for (let q = p + len; q + len <= n; q += 1) {
        if (run[q] < len || own[q] < 0 || own[q] === own[p] || !fits(own[q], p, len) || !fits(own[p], q, len)) continue;
        weigh(own.map((o, k) => (k >= p && k < p + len ? own[q] : k >= q && k < q + len ? own[p] : o)), () => ({ a, b: { i: own[q], from: q * CELL, to: (q + len) * CELL }, to: own[q] }));
      }
    }
  }
  if (!best || best.off > start * 0.6) return null;
  const way = wayOf(best.next);
  return { a: best.a, b: best.b, to: best.to, way, ok: follow(stage, way).ok };
}
