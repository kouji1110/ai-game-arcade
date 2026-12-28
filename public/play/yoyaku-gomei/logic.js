// 7人の頭の中。0番があなた、1〜6番が相手。
// 相手は、ほかの人の正体を知らない。「だれとだれがたぬきで、だれが何の役か」の420通りを全部ならべ、
// 聞いた話・票・おかみの話で、ありえない通りを消し、あやしい通りを重くして考える。
// つじつまの合わない所（knots.js）は、気づいた人にだけ、まるごと効く。だれかが口に出すと、みんなが気づく。
import { STRONG, findKnots, rankOf } from './knots.js';
export const N = 7;
export const YOU = 0;
/** 口をはさめる回数（1日） */
export const CHANCES = 3;

/** たぬき2匹、鼻のきく人1人、寝ずの番1人のありえる組み合わせ、全部 */
export const WORLDS = (() => {
  const out = [];
  for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) for (let s = 0; s < N; s++) for (let g = 0; g < N; g++) {
    if (s !== g && s !== a && s !== b && g !== a && g !== b) out.push({ a, b, s, g });
  }
  return out;
})();
const isT = (w, x) => w.a === x || w.b === x;
const partner = (w, x) => (w.a === x ? w.b : w.a);

/** その通りだったとき、このできごとは、どれくらいありそうか */
export function weight(e, w) {
  const t = e.s !== undefined && isT(w, e.s);
  const xt = e.x !== undefined && e.x !== null && isT(w, e.x);
  const pal = t && e.x !== e.s && xt;
  switch (e.k) {
    case 'clue': {
      const n = e.set.filter((x) => isT(w, x)).length;
      return (e.how === 'one' ? n === 1 : e.how === 'trio' ? n >= 1 : n <= 1) ? 1 : 0;
    }
    case 'bath': return xt === e.t ? 1 : 0;
    case 'night': return xt ? 0 : 1;
    case 'nose': {
      if (w.s === e.s) return e.res.every((r) => isT(w, r.x) === r.t) ? 1 : 0.002;
      // 人がうその名のりをすることは、まずない。結果まではずれていたら、なおさら
      if (!t) return e.res.every((r) => isT(w, r.x) === r.t) ? 0.01 : 0.003;
      return e.res.reduce((p, r) => p * (isT(w, r.x) ? (r.t ? 0.15 : 1.3) : 1), e.first ? 0.16 : 0.9);
    }
    case 'watch': return w.g === e.s ? 1 : t ? 0.25 : 0.03;
    case 'suspect': return t ? (pal ? 0.45 : 1.1) : xt ? 1.28 : 0.92;
    case 'trust': return t ? (pal ? 1.5 : 0.92) : xt ? 0.78 : 1.08;
    case 'vote': return t ? (pal ? 0.4 : 1.12) : xt ? 1.2 : 0.95;
    case 'wrong': return t ? 1.35 : 0.9;
    case 'right': return t ? 0.55 : 1.15;
    case 'spared': return t ? 1.55 : 0.85;
    case 'cover': return t ? 1.9 : 0.75;
    case 'flip': return t ? 1.5 : 0.85;
    case 'turn': return t ? 1.5 : 0.85;
    case 'quiet': return t ? 1.35 : 0.92;
    case 'hunt': return xt ? 1.35 : 0.9;
    default: return 1;
  }
}
/** だれもが必ず頭に入れるもの。ほかは、聞きのがすことがある */
const HARD = new Set(['clue', 'bath', 'night', 'nose', 'watch']);

export function rngOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * つり合いを決める数。tests/yoyaku-gomei.test.ts が、勝つ割合を見る（くわしくは node scripts/yoyaku-sim.mjs）。
 * 変えたら、今日の宴会の顔ぶれもえらび直す: node scripts/yoyaku-days.mjs
 */
export const TUNE = { rival: 0.45, bluff: 0.22, shy: 0.45, clue1: 4, pal: 0.6, apart: 0.7, stray: 0.5, nosy: 1.1, grudge: 0.35, gain: 0.9, keep: 2.2, guard: 0.6, 
  /** 話や票の効き方。人ごとの思いこみと、日によって変わる勘の大きさ */
  dull: 0.4, bias: 2.4, whim: 1.3,
  /** 言った人から票を動かすのは、見こみがこれだけ開いたとき */
  stay: 0.03,
  /** 宿の人の話を最後まで考える割合と、つじつまの合わない所に自分で気づく割合（話をよく聞く人ほど高い）、一晩ねて気づく割合、気づいて口に出す割合 */
  spot: { clue: 0.12, miss: 0.2, clash: 0.15, rival: 0.2 }, sleepOn: 0.1, blurt: 0.4,
  /** 宿の人の話を、聞いただけの人のぼやけ方。名のりを、話半分に聞く度合い */
  blur: 0.5, half: 0.4,
  /** あなたがたぬきのときの、話の効き方と勘 */
  easyDull: 0.4, easyWhim: 0.8 };

/** 6人の性格: 話をよく聞くか、票を見ているか、声の大きさ、思いこみの強さ */
export const MINDS = [
  { talk: 1, vote: 1, loud: 1, bias: 0 },
  { talk: 0.45, vote: 0.75, loud: 1, bias: 0.35 },
  { talk: 0.95, vote: 0.35, loud: 1.5, bias: 0.3 },
  { talk: 0.5, vote: 0.5, loud: 1.1, bias: 0.25 },
  { talk: 0.9, vote: 0.95, loud: 0.8, bias: 0.05 },
  { talk: 0.75, vote: 0.9, loud: 0.6, bias: 0.15 },
  { talk: 0.7, vote: 0.6, loud: 0.8, bias: 0.3 },
];

export function newGame({ seed = 1, want = 'any', place = 'ryokan', minds = MINDS, heard = {} } = {}) {
  const rnd = rngOf(seed);
  const roles = shuffle(['tanuki', 'tanuki', 'nose', 'watch', 'plain', 'plain', 'plain'], rnd);
  if (want !== 'any') {
    const ok = (r) => (want === 'tanuki' ? r === 'tanuki' : r !== 'tanuki');
    if (!ok(roles[YOU])) {
      const pool = roles.flatMap((r, i) => (i && ok(r) ? [i] : []));
      const j = pool[Math.floor(rnd() * pool.length)];
      [roles[YOU], roles[j]] = [roles[j], roles[YOU]];
    }
  }
  const g = {
    seed, rnd, roles, place, minds, easy: roles[YOU] === 'tanuki', alive: Array(N).fill(true), day: 1, ev: [], log: [], mood: [],
    /** 鼻のきく人がかいだもの、番をした相手 */
    sniffed: [], watched: [], att: Array.from({ length: N }, () => []),
    first: minds.map((m) => Array.from({ length: N }, () => (rnd() + rnd() - 1) * m.bias * TUNE.bias)), bias: [],
    fake: Array(N).fill(false), said: Array.from({ length: N }, () => new Set()), chat: Array(N).fill(false), cited: {}, over: null, how: Array(N).fill(''),
    /** 見つかっているつじつま、だれが気づいているか、口に出されたもの（いつ・だれが） */
    knots: new Map(), got: Array.from({ length: N }, () => new Set()), told: new Map(),
    /** その日、最後に名を言った相手。このあとに続く行。それぞれの人の、前の考え */
    named: Array(N).fill(null), tail: [], last: Array(N).fill(null),
    /** 言いまわしの、使った順（words.js が書く） */
    used: structuredClone(heard),
  };
  hunch(g);
  return g;
}
/** その日の勘。はじめからの思いこみに、日によって変わる「なんとなく」が足される */
function hunch(g) {
  const whim = g.easy ? TUNE.easyWhim : TUNE.whim;
  g.bias = g.first.map((row, i) => row.map((v) => (i === YOU ? 1 : Math.exp(v + (g.rnd() + g.rnd() - 1) * whim))));
}
export const shuffle = (list, rnd) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
export const living = (g) => g.alive.flatMap((a, i) => (a ? [i] : []));
export const tanukis = (g) => g.roles.flatMap((r, i) => (r === 'tanuki' ? [i] : []));
export const roleHolder = (g, role) => g.roles.indexOf(role);

/** できごとを足す。聞きのがした人には、軽くしかひびかない */
export function add(g, e) {
  e.id = g.ev.length;
  e.day = g.day;
  g.ev.push(e);
  for (let i = 0; i < N; i++) {
    const care = ['vote', 'wrong', 'right', 'spared', 'flip'].includes(e.k) ? g.minds[i].vote : g.minds[i].talk;
    // 宿の人の話は、だれもが聞く。けれど、それで何が言えるかまで考える人と、聞いただけの人がいる（0.5 はぼやけて効く）
    if (e.k === 'clue') g.att[i][e.id] = i === YOU || spots(g, i, TUNE.spot.clue) ? 1 : 0.5;
    else g.att[i][e.id] = HARD.has(e.k) || i === YOU || g.rnd() < care ? 1 : 0.2;
  }
  return e;
}
/** 話をよく聞く人ほど、気づきやすい */
const spots = (g, i, rate) => g.rnd() < rate * (0.5 + 0.7 * g.minds[i].talk);
/** つじつまに気づく。もとになった宿の人の話も、最後まで考えたことになる */
function notice(g, i, k) {
  g.got[i].add(k.id);
  for (const id of k.ids) if (g.ev[id].k === 'clue') g.att[i][id] = 1;
}
/** 名のりがからまないつじつまは、もとの話を最後まで考えた人には、ひとりでに見えている */
const plain = (k) => k.kind === 'left' || k.kind === 'clear';
/** 新しく出てきたつじつまを調べて、だれが自分で気づくかを決める */
export function scan(g) {
  for (const k of findKnots(g)) {
    if (g.knots.has(k.id)) continue;
    k.day = g.day;
    g.knots.set(k.id, k);
    const near = new Set(k.ids.map((id) => g.ev[id].s)); // 名のった本人たちは、言われなくても分かっている
    for (let i = 0; i < N; i++) if (i === YOU || near.has(i) || !plain(k) && (!k.slip.length || spots(g, i, TUNE.spot[k.kind]))) notice(g, i, k);
  }
}
const knows = (g, i, k) => g.got[i].has(k.id) || plain(k) && k.ids.every((id) => g.ev[id].k !== 'clue' || g.att[i][id] === 1);
/** いま生きているつじつまのうち、i番の人が気づいているもの／いないもの */
const openKnots = (g, i, seen) => [...g.knots.values()].filter((k) => g.alive[k.x] && knows(g, i, k) === seen);
/** 言われて気づく。id は、できごとの番号か、つじつまの名前 */
export function point(g, id, to = null) {
  if (id === null || id === undefined) return;
  for (let i = 0; i < N; i++) if (to === null || to === i) {
    if (typeof id === 'string') { if (g.knots.has(id)) notice(g, i, g.knots.get(id)); }
    else if (HARD.has(g.ev[id].k)) g.att[i][id] = 1;
    else g.att[i][id] = Math.max(g.att[i][id], 1.25);
  }
}

/** e の重みを、聞きぐあい att だけ効かせたもの。slip: 頭の中で、ぬけ落ちているところ */
function felt(e, att, slip) {
  e.pw ??= {};
  return (e.pw[`${att}/${slip}`] ??= WORLDS.map((w) => {
    const v = weight(slip === undefined ? e : { ...e, res: slip === 'res' ? [] : e.res.filter((r) => r.x !== slip) }, w);
    return slip === 'all' ? 1 : e.k === 'clue' && att < 1 ? TUNE.blur + (1 - TUNE.blur) * v : v ** att;
  }));
}
/** i番の人の頭の中: 420通りの重さと、効いているできごとを1つずつ */
function weigh(g, i, as, { bare = false } = {}) {
  const role = g.roles[i];
  const crowd = as === 'crowd';
  // 食いちがいに気づいた名のりは、まるごと効く。気づいていない人の頭の中では、合わない所がぬけ落ちている
  const firm = new Set(crowd ? [] : openKnots(g, i, true).filter((k) => k.slip.length).flatMap((k) => k.ids));
  const slip = new Map(crowd || i === YOU ? [] : openKnots(g, i, false).flatMap((k) => k.slip).filter(([id]) => !firm.has(id)));
  const evs = [];
  for (const e of g.ev) {
    const hard = HARD.has(e.k);
    if (!hard && !crowd && e.s === i) continue; // 自分の言ったことは証拠にならない
    const mine = g.att[i][e.id];
    // 名のりは、話半分に聞く。宿の人の話は、最後まで考えていなければ、ぼやける
    const half = (e.k === 'nose' || e.k === 'watch') && i !== YOU && !firm.has(e.id) && e.s !== i;
    const att = crowd ? 1 : half ? TUNE.half : e.k === 'clue' ? mine : hard ? 1 : mine * (e.soft ?? 1) * (i === YOU ? 1 : g.easy ? TUNE.easyDull : TUNE.dull);
    evs.push({ id: e.id, w: felt(e, att, slip.get(e.id)) });
  }
  const base = WORLDS.map((w) => {
    if (crowd) return 1;
    const t = isT(w, i);
    if (as === 'mask' ? t : (role === 'tanuki') !== t) return 0;
    if (as === 'self' && !bare) {
      if ((role === 'nose') !== (w.s === i) || (role === 'watch') !== (w.g === i)) return 0;
      if (role === 'nose' && g.sniffed.some((r) => isT(w, r.x) !== r.t)) return 0;
      if (role === 'watch' && g.watched.some((r) => r.saved && isT(w, r.x))) return 0;
      if (role === 'tanuki' && !g.roles.every((r, x) => (r === 'tanuki') === isT(w, x))) return 0;
    }
    return g.bias[i][w.a] * g.bias[i][w.b];
  });
  return { evs, base };
}
/** 重さを、それぞれの人がたぬきである確率にする */
function sumUp(qs, i, crowd) {
  const p = Array(N).fill(0);
  let sum = 0;
  for (let k = 0; k < WORLDS.length; k++) { const q = qs[k]; if (q) { sum += q; p[WORLDS[k].a] += q; p[WORLDS[k].b] += q; } }
  return sum ? p.map((v) => v / sum) : p.map((_, x) => (x === i && !crowd ? 0 : 2 / (N - 1)));
}
/**
 * i番の人が考える、それぞれの人がたぬきである確率。
 * as: 'self' 自分の役のとおり / 'mask' たぬきが人のふりをして考える / 'crowd' だれでもない目
 */
export function belief(g, i, as = 'self', o) {
  const { evs, base } = weigh(g, i, as, o);
  return sumUp(base.map((b, k) => { let q = b; for (const { w } of evs) { if (!q) break; q *= w[k]; } return q; }), i, as === 'crowd');
}
/** できごとを1つずつ「なかったこと」にしたときの確率。{ p: いま, without: Map(番号 → 確率) } */
function leaveOut(g, i, as) {
  const { evs, base } = weigh(g, i, as);
  const zero = new Uint8Array(WORLDS.length);
  const q = base.map((b, k) => { let v = b; for (const { w } of evs) { if (w[k]) v *= w[k]; else zero[k] += 1; } return v; });
  const crowd = as === 'crowd';
  return {
    p: sumUp(q.map((v, k) => (zero[k] ? 0 : v)), i, crowd),
    without: new Map(evs.map(({ id, w }) => [id, sumUp(q.map((v, k) => (w[k] ? (zero[k] ? 0 : v / w[k]) : zero[k] === 1 ? v : 0)), i, crowd)])),
  };
}
/** 見こみの動きを、同じものさしで比べるための数（50%で0、99%で4.6） */
const odds = (p) => { const v = Math.min(1 - 1e-7, Math.max(1e-7, p)); return Math.log(v / (1 - v)); };
/** 相手に見せる顔で考える */
const faceOf = (g, i) => (g.roles[i] === 'tanuki' ? 'mask' : 'self');
export const face = (g, i) => belief(g, i, faceOf(g, i));

/**
 * xをあやしむ（sign=1）／信じる（sign=-1）わけを、効いている順に。
 * つじつまの合わない所（気づいていれば）が先。同じことを言う、ただのできごとは出さない。
 */
export function reasons(g, i, x, sign, { as = faceOf(g, i), min = 0.05, max = 3 } = {}) {
  const { p, without } = leaveOut(g, i, as);
  const knots = openKnots(g, i, true).filter((k) => k.x === x && k.sign === sign).toSorted((a, b) => rankOf(a) - rankOf(b));
  // 自分をたぬきだと言った人は、うそをついている（自分だけが、はっきり知っている）
  if (sign > 0) for (const e of g.ev) if (e.k === 'nose' && e.s === x && e.res.some((r) => r.x === i && r.t)) { knots.unshift({ id: `me:${x}`, kind: 'me', x, ids: [e.id] }); break; }
  const covered = new Set(knots.flatMap((k) => k.ids));
  const seen = new Set();
  // お湯に入った人への票は、「人だった○○に票を入れた」のほうで言う
  const told = new Set(g.ev.filter((e) => e.k === 'wrong' || e.k === 'right').map((e) => `${e.s}:${e.x}`));
  // 化かされた人のうたがいは、「ゆうべ化かされた○○は、……」のほうで言う
  const hunted = new Set(g.ev.filter((e) => e.k === 'hunt' && e.x === x).map((e) => e.y));
  const events = g.ev
    .filter((e) => e.s !== i && !(['suspect', 'vote'].includes(e.k) && e.x === x && hunted.has(e.s)) && !covered.has(e.id) && !(e.k === 'vote' && e.s === x && told.has(`${e.s}:${e.x}`)) && speakable(e, x, sign))
    .map((e) => ({ e, d: (odds(p[x]) - odds(without.get(e.id)[x])) * sign }))
    .filter((r) => r.d > min)
    .toSorted((a, b) => b.d - a.d)
    .filter(({ e }) => { const key = `${e.k}:${e.s}:${e.x}`; if (seen.has(key)) return false; seen.add(key); return true; })
    .map((r) => r.e);
  // 「2人が名のっている」だけでは、どちらがうそか分からない。もっと効くできごとがあれば、ゆずる
  const mild = knots.filter((k) => k.kind === 'two' || k.kind === 'twoWatch');
  const firm = knots.filter((k) => !mild.includes(k));
  const oneOf = (list) => list.filter((k, n) => list.findIndex((q) => q.kind === k.kind) === n);
  return [...oneOf(firm), ...events.slice(0, 1), ...oneOf(mild), ...events.slice(1)].slice(0, max);
}
/** そのわけを、xのこととして言葉にできるか */
function speakable(e, x, sign) {
  if (sign > 0) {
    if (e.k === 'clue') return e.set.includes(x) && e.how !== 'pair';
    if (e.k === 'nose') return e.res.some((r) => r.x === x && r.t);
    if (e.k === 'suspect' || e.k === 'vote') return e.x === x || (e.s === x && !e.open);
    if (e.k === 'hunt') return e.x === x;
    return ['wrong', 'spared', 'cover', 'flip', 'turn', 'quiet'].includes(e.k) && e.s === x;
  }
  if (e.k === 'nose') return e.s === x || e.res.some((r) => r.x === x && !r.t);
  if (e.k === 'clue') return e.how === 'one' && !e.set.includes(x);
  if (e.k === 'watch') return e.s === x;
  if (e.k === 'trust') return e.x === x;
  return e.k === 'right' && e.s === x;
}
/**
 * i番の人が、xをたぬきだと思うわけのうち、いちばん見こみを動かしたもの。
 * { id: できごとの番号・つじつまの名前・'own'（自分の役で知った）・'gut'（はじめからの気もち）, p0: それがなかったときの見こみ }
 */
function because(g, i, x, as, skip = []) {
  const { p, without } = leaveOut(g, i, as);
  const list = [];
  for (const e of g.ev) {
    if (!without.has(e.id) || !(speakable(e, x, 1) || e.k === 'bath' || e.k === 'night' || e.k === 'clue' && e.how === 'one')) continue;
    const p0 = without.get(e.id)[x];
    const knot = openKnots(g, i, true).filter((k) => k.x === x && k.sign > 0 && k.ids.includes(e.id)).toSorted((a, b) => rankOf(a) - rankOf(b))[0];
    list.push({ id: knot?.id ?? e.id, p0, d: odds(p[x]) - odds(p0) });
  }
  // 自分を名ざしした、うその名のり
  const lie = g.ev.find((e) => e.k === 'nose' && e.s === x && e.res.some((r) => r.x === i && r.t));
  if (lie) list.push({ id: `me:${x}`, p0: without.get(lie.id)[x], d: odds(p[x]) - odds(without.get(lie.id)[x]) + 0.01 });
  if (as === 'self' && (g.roles[i] === 'nose' && g.sniffed.length || g.roles[i] === 'watch')) { const p0 = belief(g, i, as, { bare: true })[x]; list.push({ id: g.sniffed.some((r) => r.x === x && r.t) && g.roles[i] === 'nose' ? 'own' : 'know', p0, d: odds(p[x]) - odds(p0) }); }
  const b = g.bias[i][x];
  const g0 = p[x] / b / (p[x] / b + 1 - p[x]);
  list.push({ id: 'gut', p0: g0, d: Math.log(b) });
  let left = list.filter((r) => !skip.includes(r.id));
  const top = left.toSorted((m, n) => n.d - m.d)[0];
  if (top && top.d > 0.5 || p[x] < 0.9) return top && top.d > 0.12 ? { id: top.id, p0: top.p0 } : null;
  // もう決まりきっていて、どれか1つが欠けても変わらないとき: それ1つだけで、どれくらい動くかで選ぶ
  const { evs, base } = weigh(g, i, as);
  const alone = (id) => { const e = evs.find((q) => q.id === id); return e ? odds(sumUp(base.map((b, k) => b * e.w[k]), i, false)[x]) : 0; };
  left = left.filter((r) => r.id !== 'gut').map((r) => ({ ...r, d: r.id === 'own' ? 99 : Math.max(...(typeof r.id === 'string' ? g.knots.get(r.id)?.ids ?? [] : [r.id]).map(alone), -9) }));
  const one = left.toSorted((m, n) => n.d - m.d)[0];
  return one ? { id: one.id, p0: 1 } : null;
}

/* ---------- 話す ---------- */
const best = (p, ok) => p.reduce((m, v, x) => (ok(x) && (m < 0 || v > p[m]) ? x : m), -1);
const claims = (g) => g.ev.filter((e) => e.k === 'nose' && e.first);
export const claimers = (g) => claims(g).map((e) => e.s);
/** そのときの、みんな（相手だけ）のうたがい */
export function crowdOn(g) {
  const cpu = living(g).filter((i) => i !== YOU);
  const all = cpu.map((i) => [i, face(g, i)]);
  return Array.from({ length: N }, (_, x) => {
    const from = all.filter(([i]) => i !== x);
    return from.length ? from.reduce((s, [, p]) => s + p[x], 0) / from.length : 0;
  });
}

const PLAIN = new Set(['chat', 'unsure', 'askyou', 'stir', 'gasp']);
/** 1行を記録する。th は、そのとき本当に思っていたこと */
function line(g, o) {
  const tan = g.roles[o.s] === 'tanuki';
  const lie = tan && !PLAIN.has(o.act);
  if (o.s !== YOU) o.tic ??= g.rnd() < (lie ? 0.52 : 0.12) ? 2 : g.rnd() < 0.55 ? (g.rnd() < 0.5 ? 0 : 1) : -1;
  o.lie = lie;
  o.day = g.day;
  o.v = Math.floor(g.rnd() * 60);
  const p = face(g, o.s);
  const top = best(p, (x) => x !== o.s && g.alive[x]);
  const next = best(p, (x) => x !== o.s && x !== top && g.alive[x]);
  o.th = { top, p: p[top], next, q: p[next] ?? 0, why: o.why ?? '', pal: tan ? tanukis(g).find((x) => x !== o.s) : null };
  if (o.s !== YOU) {
    const was = g.last[o.s];
    // 前と同じわけなら、2つ目にきいているわけも書けるように、さがしておく
    const bc = tan ? null : because(g, o.s, top, 'self');
    const same = was && was.top === top && bc && was.id === bc.id;
    // 気づいたのに言っていないこと、まだ気づいていないこと
    const open = [...g.knots.values()].filter((k) => STRONG.has(k.kind) && k.x !== o.s && g.alive[k.x] && !g.told.has(k.id));
    Object.assign(o.th, { bc, same, more: same ? because(g, o.s, top, 'self', [bc.id, 'gut']) : null, was: was ? { top: was.top, p: was.p[top] } : null,
      hush: open.find((k) => knows(g, o.s, k))?.id ?? null, blind: open.find((k) => !knows(g, o.s, k) && p[k.x] < 0.9)?.id ?? null, secret: tan && open.some((k) => k.x === o.th.pal) });
    g.last[o.s] = { top, p, id: bc?.id };
  }
  o.mood = crowdOn(g);
  g.log.push(o);
  return o;
}
/** 名を言ったことを、おぼえておく（票とくらべる） */
const names = (g, i, x) => { g.named[i] = { day: g.day, x, at: g.ev.length, told: g.told.size, p: face(g, i) }; };
/** speak などのあとに続く行を受けとる */
export const rest = (g) => g.tail.splice(0);

/** たぬきの目あて: 人のふりで見てあやしい人。なかまは、なるべく言わない */
function mark(g, i) {
  const p = face(g, i);
  if (g.roles[i] !== 'tanuki') return { x: best(p, (x) => x !== i && g.alive[x]), p, why: '' };
  const pal = tanukis(g).find((x) => x !== i);
  const heat = belief(g, i, 'crowd');
  const sunk = g.alive[pal] && heat[pal] > 0.72;
  const score = p.map((v, x) => v + (x === pal ? (sunk ? 0.05 : -TUNE.pal) : 0.08) + g.rnd() * 0.08);
  const x = best(score, (y) => y !== i && g.alive[y]);
  return { x, p, why: x === pal ? 'bus' : 'push' };
}
const fresh = (g, i, key) => !g.said[i].has(key);
const note = (g, i, key) => g.said[i].add(key);

function suspectLine(g, i, { x, why }, extra = {}) {
  names(g, i, x);
  const rs = reasons(g, i, x, 1).filter((e) => fresh(g, i, `r${x}:${e.id}`));
  const r = rs[0] ?? null;
  if (r && STRONG.has(r.kind) && !g.told.has(r.id)) {
    if (!shownUp(g, x)) return exposeLine(g, i, r, why);
    g.told.set(r.id, { by: i, day: g.day });
  }
  note(g, i, `s${g.day}:${x}`);
  // 新しいわけがなくて、前にも言っていたら、くり返すだけ
  if (!r && !fresh(g, i, `any${x}`)) {
    const e = add(g, { k: 'suspect', s: i, x, soft: 0.6 });
    return line(g, { s: i, act: 'still', x, e: e.id, why, ...extra });
  }
  note(g, i, `any${x}`);
  // もう今日だれかが言ったわけなら、その人に「同じ」と言う
  const key = r && `${g.day}:${x}:${r.id}`;
  const first = key ? g.cited[key] : undefined;
  if (r) { note(g, i, `r${x}:${r.id}`); point(g, r.id); g.cited[key] ??= i; }
  const e = add(g, { k: 'suspect', s: i, x, ...(r ? {} : { soft: 0.6 }) });
  return line(g, { s: i, act: first !== undefined && first !== i && first !== x ? 'agree' : 'suspect', y: first, x, r: r?.id ?? null, e: e.id, why, ...extra });
}
function trustLine(g, i, x, why = '') {
  const r = reasons(g, i, x, -1)[0] ?? null;
  note(g, i, `t${g.day}:${x}`);
  if (r) point(g, r.id);
  const e = add(g, { k: 'trust', s: i, x });
  return line(g, { s: i, act: 'trust', x, r: r?.id ?? null, e: e.id, why });
}
/** その人は、今日もう、食いちがいを言われているか（同じ日に2度は、ざわつかない） */
const shownUp = (g, x) => [...g.told].some(([id, t]) => t.day === g.day && g.knots.get(id).x === x);
/** 気づいているのに、まだだれも口に出していない、決定的な食いちがい */
function secret(g, i) {
  const pal = g.roles[i] === 'tanuki' ? tanukis(g).find((x) => x !== i) : -1;
  return openKnots(g, i, true).filter((k) => STRONG.has(k.kind) && k.x !== i && k.x !== pal && !g.told.has(k.id) && !shownUp(g, k.x)).toSorted((a, b) => rankOf(a) - rankOf(b))[0] ?? null;
}
/** 口に出す。全員が気づき、座がざわついて、言われた人が答える */
function exposeLine(g, i, k, why = '') {
  const before = heads(g);
  point(g, k.id);
  g.told.set(k.id, { by: i, day: g.day });
  g.cited[`${g.day}:${k.x}:${k.id}`] ??= i;
  names(g, i, k.x);
  for (const key of [`s${g.day}:${k.x}`, `any${k.x}`, `r${k.x}:${k.id}`]) note(g, i, key);
  const e = add(g, { k: 'suspect', s: i, x: k.x, soft: 1.2 });
  const said = line(g, { s: i, act: 'expose', x: k.x, r: k.id, e: e.id, why });
  said.push = shifts(g, before, k.x);
  const top = said.push.toSorted((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from))[0];
  if (top) g.tail.push(line(g, { s: top.i, act: 'stir', x: k.x, y: i, r: k.id, push: said.push, tic: -1 }));
  if (k.x !== YOU) { note(g, k.x, `d${g.day}`); g.tail.push(line(g, { s: k.x, act: g.roles[k.x] === 'tanuki' ? 'caught' : 'defend', x: i, why: g.roles[k.x] === 'tanuki' ? 'cornered' : '' })); }
  return said;
}
/** 鼻がきくと名のる。まだ言っていない結果だけを言う */
export function claimNose(g, i, res) {
  const told = g.ev.filter((e) => e.k === 'nose' && e.s === i);
  const e = add(g, { k: 'nose', s: i, res, first: !told.length });
  scan(g);
  return line(g, { s: i, act: told.length ? 'nose2' : 'nose', res, e: e.id, why: g.roles[i] === 'tanuki' ? 'fake' : '' });
}
/** たぬきのうその結果: 人のふりで見てあやしい人をたぬきと言うか、だれかを人と言う */
function fakeResult(g, i) {
  const pal = tanukis(g).find((x) => x !== i);
  const told = new Set(g.ev.filter((e) => e.k === 'nose' && e.s === i).flatMap((e) => e.res.map((r) => r.x)));
  const p = belief(g, i, 'crowd');
  const others = living(g).filter((x) => x !== i && !told.has(x));
  if (!others.length) return null;
  const rival = claimers(g).find((x) => x !== i && g.alive[x] && !told.has(x));
  if (rival !== undefined && g.rnd() < 0.5) return { x: rival, t: true };
  const humans = others.filter((x) => x !== pal);
  if (humans.length && g.rnd() < 0.55) return { x: humans.toSorted((a, b) => p[b] - p[a])[0], t: true };
  if (others.includes(pal) && g.rnd() < 0.5) return { x: pal, t: false };
  return { x: pick(humans.length ? humans : others, g.rnd), t: false };
}

function watchLine(g, i) {
  note(g, i, 'watch');
  const e = add(g, { k: 'watch', s: i });
  scan(g);
  const last = g.watched.at(-1);
  return line(g, { s: i, act: 'watch', x: last?.x ?? null, saved: last?.saved ?? false, e: e.id });
}
/** 名のった人のことを、信じるか、うたがうか。どちらとも言えなければ null */
function judge(g, i, s) {
  const p = face(g, i);
  const pal = g.roles[i] === 'tanuki' && g.roles[s] === 'tanuki';
  if (p[s] < 0.3 || pal) { add(g, { k: 'trust', s: i, x: s }); return line(g, { s: i, act: 'believe', x: s, why: pal ? 'pal' : '' }); }
  // もっとあやしい人がほかにいるのに「あやしい」と言うと、票とちがってしまう
  if (p[s] <= 0.45 || best(p, (x) => x !== i && g.alive[x]) !== s) return null;
  add(g, { k: 'suspect', s: i, x: s, soft: 0.7 });
  names(g, i, s);
  return line(g, { s: i, act: 'doubt', x: s, why: g.roles[i] === 'tanuki' ? 'push' : '' });
}
/** 次に話す人が、いま言うこと。1行ぶんの記録を返す（続きの行は rest で受けとる） */
export function speak(g, i) {
  const role = g.roles[i];
  const heat = belief(g, i, 'crowd');
  const rnd = g.rnd;
  const mine = g.ev.filter((e) => e.k === 'nose' && e.s === i);
  const rivals = claimers(g).filter((x) => x !== i);
  // つじつまの合わない所に気づいていたら、言う（気づいても、だまっていることもある）
  const k = secret(g, i);
  if (k && rnd() < TUNE.blurt * Math.min(1.3, 0.6 + 0.4 * g.minds[i].loud)) return exposeLine(g, i, k, role === 'tanuki' ? 'push' : '');
  // 鼻のきく人
  if (role === 'nose') {
    const told = new Set(mine.flatMap((e) => e.res.map((r) => r.x)));
    const news = g.sniffed.filter((r) => !told.has(r.x) && g.alive[r.x]);
    const hit = news.some((r) => r.t);
    if (news.length && (mine.length || hit && rnd() < TUNE.shy || rivals.length || heat[i] > 0.45 || g.day >= 2 && rnd() < TUNE.shy)) return claimNose(g, i, news);
  }
  if (role === 'tanuki') {
    const pal = tanukis(g).find((x) => x !== i);
    const named = g.ev.some((e) => e.k === 'nose' && e.res.some((r) => r.x === i && r.t));
    if (mine.length && !mine.some((e) => e.day === g.day)) { const r = fakeResult(g, i); if (r) return claimNose(g, i, [r]); }
    if (!mine.length && !claimers(g).includes(pal) && (named && rnd() < 0.7 || rivals.length === 1 && rnd() < TUNE.rival || !rivals.length && rnd() < TUNE.bluff * (g.day > 1 ? 1 : 0.5))) {
      const r = fakeResult(g, i);
      const first = named ? { x: rivals[0], t: true } : r;
      if (first && first.x !== undefined && g.alive[first.x]) return claimNose(g, i, [first]);
    }
  }
  if (role === 'watch' && fresh(g, i, 'watch') && g.watched.length && (heat[i] > 0.5 || g.watched.some((r) => r.saved) && rnd() < 0.3)) {
    return watchLine(g, i);
  }
  // うたがわれたら、言いかえす
  const hits = g.ev.filter((e) => e.day === g.day && (e.k === 'suspect' && e.x === i || e.k === 'nose' && e.res.some((r) => r.x === i && r.t)));
  if (hits.length && fresh(g, i, `d${g.day}`) && rnd() < 0.85) {
    note(g, i, `d${g.day}`);
    return line(g, { s: i, act: 'defend', x: hits.at(-1).s, why: role === 'tanuki' ? 'cornered' : '' });
  }
  // 名のった人のことを、信じるか
  const c = claims(g).at(-1);
  if (c && c.s !== i && c.day === g.day && g.alive[c.s] && fresh(g, i, `c${c.id}`) && rnd() < 0.5) {
    note(g, i, `c${c.id}`);
    const l = judge(g, i, c.s);
    if (l) return l;
  }
  if (g.day === 1 && !g.chat[i] && rnd() < 0.42) { g.chat[i] = true; return line(g, { s: i, act: 'chat' }); }
  // なかまを、さりげなくかばう
  if (role === 'tanuki') {
    const pal = tanukis(g).find((x) => x !== i);
    if (g.alive[pal] && heat[pal] > 0.4 && heat[pal] < 0.72 && fresh(g, i, 'cover') && rnd() < 0.3) { note(g, i, 'cover'); return trustLine(g, i, pal, 'cover'); }
  }
  const m = mark(g, i);
  const flat = m.p[m.x] < 0.4 && !reasons(g, i, m.x, 1).length;
  if (fresh(g, i, `s${g.day}:${m.x}`) && !flat) return suspectLine(g, i, m);
  const low = m.p.map((v) => -v);
  const y = best(low, (x) => x !== i && g.alive[x] && fresh(g, i, `t${g.day}:${x}`) && (role !== 'tanuki' || g.roles[x] !== 'tanuki'));
  if (y >= 0 && m.p[y] < 0.24 && rnd() < 0.6) return trustLine(g, i, y);
  if (!fresh(g, i, `s${g.day}:${m.x}`)) { names(g, i, m.x); return line(g, { s: i, act: 'still', x: m.x, why: m.why }); }
  return line(g, { s: i, act: 'unsure', x: m.x });
}

/** その日、話す順番 */
export function order(g) {
  const cpu = living(g).filter((i) => i !== YOU);
  const key = () => new Map(cpu.map((i) => [i, g.rnd() ** (1 / g.minds[i].loud)]));
  const round = () => { const k = key(); return cpu.toSorted((a, b) => k.get(b) - k.get(a)); };
  const one = round();
  const two = round();
  // 1日目は手がかりが少なく、2周めはほとんど勘だけになる。1周で票へ（第584回）
  if (g.day === 1) return one;
  if (two[0] === one.at(-1) && two.length > 1) two.push(two.shift());
  return [...one, ...two.slice(0, Math.max(2, two.length - 2))];
}

/* ---------- あなたが話す ---------- */
const heads = (g) => new Map(living(g).filter((i) => i !== YOU).map((i) => [i, face(g, i)]));
/** 一言で、だれの見こみがどう動いたか。[{ i, from, to }] */
const shifts = (g, before, x) => [...before].filter(([i]) => i !== x && g.alive[i]).map(([i, p]) => {
  const [from, to] = [p[x], face(g, i)[x]];
  // hit: はっとした／knew: もうそう思っていた／calm: まだ決めかねている
  return { i, from, to, state: to - from > 0.12 || from < 0.9 && to >= 0.93 && to - from > 0.04 ? 'hit' : to >= 0.75 ? 'knew' : 'calm' };
});
/** いちばん心が動いた人が、一言返す。動かなければ、そう言う */
function reaction(g, push, x, sign, skip = []) {
  const moved = push.filter((m) => !skip.includes(m.i)).map((m) => ({ ...m, d: (m.to - m.from) * sign })).toSorted((a, b) => b.d - a.d);
  const top = moved[0];
  if (!top) return null;
  if (top.d > 0.05) return line(g, { s: top.i, act: 'moved', x });
  const same = moved.find((m) => (sign > 0 ? m.to > 0.5 : m.to < 0.2));
  return line(g, { s: same ? same.i : top.i, act: same ? 'same' : 'unmoved', x });
}
/** r: できごとの番号、つじつまの名前、わけなし(null) */
export function youSuspect(g, x, r) {
  const k = g.knots.get(r);
  if (k && STRONG.has(k.kind) && !g.told.has(k.id) && !shownUp(g, x)) { const l = exposeLine(g, YOU, k); note(g, YOU, `s${g.day}`); return [l, ...rest(g)]; }
  const before = heads(g);
  if (r !== null) { point(g, r); g.cited[`${g.day}:${x}:${r}`] ??= YOU; }
  if (k) g.told.set(k.id, g.told.get(k.id) ?? { by: YOU, day: g.day });
  names(g, YOU, x);
  const e = add(g, { k: 'suspect', s: YOU, x, ...(r === null ? { soft: 0.6 } : { soft: 1.2 }) });
  const said = line(g, { s: YOU, act: 'suspect', x, r, e: e.id });
  said.push = shifts(g, before, x);
  note(g, YOU, `s${g.day}`);
  const re = reaction(g, said.push, x, 1);
  return re ? [said, re] : [said];
}
export function youTrust(g, x, r) {
  const before = heads(g);
  if (r !== null) point(g, r);
  const e = add(g, { k: 'trust', s: YOU, x, ...(r === null ? { soft: 0.6 } : { soft: 1.2 }) });
  const said = line(g, { s: YOU, act: 'trust', x, r, e: e.id });
  said.push = shifts(g, before, x);
  note(g, YOU, `s${g.day}`);
  const re = reaction(g, said.push, x, -1);
  return re ? [said, re] : [said];
}
export function youAsk(g, x) {
  const out = [line(g, { s: YOU, act: 'ask', x })];
  note(g, YOU, `s${g.day}`);
  const k = secret(g, x);
  if (k) return [...out, exposeLine(g, x, k, g.roles[x] === 'tanuki' ? 'push' : ''), ...rest(g)];
  const m = mark(g, x);
  if (m.p[m.x] < 0.36 && !reasons(g, x, m.x, 1).length) return [...out, line(g, { s: x, act: 'unsure', x: m.x })];
  return [...out, suspectLine(g, x, m)];
}
/** 名のったあと、だまっている人はいない: 言われた人、ほんとうに鼻のきく人、信じる人、うたがう人 */
export function youClaim(g, res) {
  note(g, YOU, `s${g.day}`);
  const hit = res.find((r) => r.t && g.alive[r.x])?.x ?? res.find((r) => g.alive[r.x])?.x;
  const before = heads(g);
  const said = claimNose(g, YOU, res);
  if (hit !== undefined) said.push = shifts(g, before, hit);
  const out = [said];
  const spoke = new Set([YOU]);
  const says = (l) => { if (l) { spoke.add(l.s); out.push(l, ...rest(g)); } };
  const cpu = living(g).filter((i) => i !== YOU);
  const isTanuki = (i) => g.roles[i] === 'tanuki';
  const claimed = (i) => claimers(g).includes(i);
  // ほんとうに鼻のきく人、または、鼻がきくと言っているたぬき
  const real = roleHolder(g, 'nose');
  if (real !== YOU && g.alive[real] && !claimed(real) && g.rnd() < 0.85) {
    const news = g.sniffed.filter((r) => g.alive[r.x]);
    says(claimNose(g, real, (news.length ? news : g.sniffed).map(({ x, t }) => ({ x, t }))));
  }
  for (const i of cpu) if (claimed(i) && !spoke.has(i) && out.length < 3) { add(g, { k: 'suspect', s: i, x: YOU, soft: 0.7 }); names(g, i, YOU); says(line(g, { s: i, act: 'doubt', x: YOU, why: isTanuki(i) ? 'push' : '' })); }
  for (const r of res) {
    if (!r.t || !g.alive[r.x] || spoke.has(r.x)) continue;
    // 追いつめられたたぬきは、自分も鼻がきくと言いだすことがある
    if (isTanuki(r.x) && !claimed(r.x) && !tanukis(g).some(claimed) && g.rnd() < 0.35) says(claimNose(g, r.x, [{ x: YOU, t: true }]));
    else { note(g, r.x, `d${g.day}`); says(line(g, { s: r.x, act: 'defend', x: YOU, why: isTanuki(r.x) ? 'cornered' : '' })); }
  }
  // 残りの人から、いちばん信じている人と、いちばんうたがっている人
  const left = cpu.filter((i) => !spoke.has(i)).map((i) => ({ i, p: face(g, i)[YOU] })).toSorted((a, b) => a.p - b.p);
  const say2 = [left[0], left.length > 1 ? left.at(-1) : null].filter(Boolean);
  let judged = 0;
  for (const { i } of say2) { if (out.length > 4) break; const l = judge(g, i, YOU); if (l) { judged += 1; says(l); } }
  if (!judged && hit !== undefined) says(reaction(g, said.push, hit, res.find((r) => r.x === hit).t ? 1 : -1, [...spoke]));
  return out;
}
export function youWatch(g) {
  note(g, YOU, `s${g.day}`);
  const out = [watchLine(g, YOU)];
  const real = roleHolder(g, 'watch');
  const cpu = living(g).filter((i) => i !== YOU);
  // ほんとうの番の人は、だまっていられない
  if (real !== YOU && g.alive[real] && g.watched.length && fresh(g, real, 'watch') && g.rnd() < 0.8) out.push(watchLine(g, real));
  const left = cpu.filter((i) => i !== out[1]?.s).map((i) => ({ i, p: face(g, i)[YOU] })).toSorted((a, b) => a.p - b.p);
  if (left.length) {
    out.push(line(g, { s: left[0].i, act: left[0].p < 0.36 ? 'guardOk' : 'guardNo', x: YOU }));
    if (left.length > 1 && left.at(-1).p > 0.45 && left[0].p < 0.36) out.push(line(g, { s: left.at(-1).i, act: 'guardNo', x: YOU }));
  }
  return out;
}

/* ---------- 票とお風呂 ---------- */
/** その日、名を言った相手（もういない人なら null） */
const namedBy = (g, i) => (g.named[i]?.day === g.day && g.alive[g.named[i].x] ? g.named[i] : null);
export function voteOf(g, i, among = null) {
  const ok = (x) => x !== i && g.alive[x] && (!among || among.includes(x));
  const p = face(g, i);
  const said = namedBy(g, i);
  if (g.roles[i] !== 'tanuki') {
    const top = best(p, ok);
    if (!said || !ok(said.x) || said.x === top) return top;
    // 言った人から動かすのは、そのあとに聞いたことで、見こみがはっきり開いたときだけ
    return p[top] > p[said.x] + TUNE.stay && whyTurn(g, i, said, top) ? top : said.x;
  }
  // たぬきは、票の集まりそうな人に、2匹でそろえる（そろうこと自体が、手がかりになる）
  const pal = tanukis(g).find((x) => x !== i);
  const heat = belief(g, i, 'crowd');
  const talk = heat.map((v) => v * 1.5);
  for (const e of g.ev) if (e.day === g.day && e.k === 'suspect' && e.s !== i && e.s !== pal) talk[e.x] += 1;
  const lost = living(g).length > 5 && heat[pal] > 0.8 && (!among || among.includes(pal));
  const able = (x) => !said || x === said.x || !ok(said.x) || whyTurn(g, i, said, x) !== null;
  if (lost && ok(pal) && able(pal)) return pal;
  // 言ったことと票がちがうと目立つので、大きな得がなければ、言ったとおりに入れる
  if (said) talk[said.x] += TUNE.keep;
  for (const e of g.ev) if (e.day === g.day && e.k === 'trust' && e.s === i) talk[e.x] -= TUNE.keep; // 信じると言った人には入れにくい
  const x = best(talk.map((v, y) => v - (y === pal ? 99 : 0) - (living(g).length > 5 ? g.rnd() * TUNE.apart : 0)), ok);
  return able(x) ? x : said.x;
}
/** 名を言ったあとに聞いたことのうち、said.x から to へ、いちばん動かしたもの。{ r, of: だれのことか } */
function whyTurn(g, i, said, to) {
  if (g.roles[i] === 'tanuki') { const r = reasons(g, i, to, 1)[0] ?? reasons(g, i, to, 1, { as: 'crowd' })[0]; return r ? { r: r.id, of: to } : null; }
  const told = [...g.told].slice(said.told).map(([id]) => g.knots.get(id));
  const k = told.find((q) => q.x === to && q.sign > 0);
  if (k) return { r: k.id, of: to };
  const { p, without } = leaveOut(g, i, 'self');
  const gap = (q) => odds(q[to]) - odds(q[said.x]);
  const best1 = g.ev.filter((e) => e.id >= said.at && e.s !== i && (speakable(e, to, 1) || speakable(e, said.x, -1)))
    .map((e) => ({ e, d: gap(p) - gap(without.get(e.id)) })).filter((r) => r.d > 0.05).toSorted((a, b) => b.d - a.d)[0];
  return best1 ? { r: best1.e.id, of: speakable(best1.e, to, 1) ? to : said.x } : null;
}
/** votes: {だれ: だれに}。いちばん多い人（同じ数なら何人か）を返す */
export function count(votes) {
  const n = {};
  for (const x of Object.values(votes)) n[x] = (n[x] ?? 0) + 1;
  const max = Math.max(...Object.values(n));
  return { n, top: Object.keys(n).filter((x) => n[x] === max).map(Number) };
}
/** 票を開ける。yours は、あなたの票（いなければ null）。言ったことと票がちがう人は、turns にわけを言う行がつく */
export function vote(g, yours, among = null) {
  const votes = {};
  for (const i of living(g)) votes[i] = i === YOU ? yours : voteOf(g, i, among);
  // 票を見る前の考えのうちに、変えたわけを書きとめる
  const turned = living(g).map((i) => ({ i, said: namedBy(g, i) })).filter(({ i, said }) => said && said.x !== votes[i]);
  const turns = turned.filter(({ i }) => i !== YOU).map(({ i, said }) => {
    const why = whyTurn(g, i, said, votes[i]);
    const now = face(g, i);
    return line(g, { s: i, act: 'turn', tic: -1, x: votes[i], y: said.x, r: why?.r ?? null, of: why?.of, why: g.roles[i] === 'tanuki' ? 'ride' : '', then: [said.p[said.x], said.p[votes[i]]], now: [now[said.x], now[votes[i]]] });
  });
  for (const [s, x] of Object.entries(votes)) {
    const i = Number(s);
    add(g, { k: 'vote', s: i, x, ...(among ? { soft: 0.5 } : {}) });
    if (g.ev.some((e) => e.day === g.day && e.k === 'trust' && e.s === i && e.x === x)) add(g, { k: 'flip', s: i, x });
  }
  for (const { i, said } of turned) add(g, { k: 'turn', s: i, x: votes[i], y: said.x });
  return { votes, turns, ...count(votes) };
}
/** お湯に入れる。たぬきなら、しっぽがうく */
export function bathe(g, x, votes) {
  const t = g.roles[x] === 'tanuki';
  g.alive[x] = false;
  g.how[x] = 'bath';
  add(g, { k: 'bath', x, t });
  for (const [s, y] of Object.entries(votes)) {
    const i = Number(s);
    if (i === x) continue;
    if (y === x) add(g, { k: t ? 'right' : 'wrong', s: i, x });
    else if (t) add(g, { k: 'spared', s: i, x });
  }
  if (t) for (const e of g.ev.filter((v) => v.k === 'trust' && v.x === x && g.alive[v.s])) if (!g.ev.some((v) => v.k === 'cover' && v.s === e.s && v.x === x)) add(g, { k: 'cover', s: e.s, x });
  scan(g);
  check(g);
  return t;
}
export function check(g) {
  const t = tanukis(g).filter((x) => g.alive[x]).length;
  const h = living(g).length - t;
  g.over = t === 0 ? 'people' : t >= h ? 'tanuki' : null;
  return g.over;
}

/* ---------- 夜 ---------- */
export function sniffTarget(g, i) {
  const p = belief(g, i);
  const done = new Set(g.sniffed.map((r) => r.x));
  return best(p.map((v) => v + g.rnd() * 0.1), (x) => x !== i && g.alive[x] && !done.has(x));
}
export function sniff(g, x) {
  const r = { x, t: g.roles[x] === 'tanuki', day: g.day };
  g.sniffed.push(r);
  return r;
}
export function watchTarget(g, i) {
  const p = belief(g, i);
  const c = claimers(g).filter((x) => x !== i && g.alive[x] && p[x] < 0.5);
  if (c.length && g.rnd() < TUNE.guard) return c[0];
  return best(p.map((v) => -v + g.rnd() * 0.3), (x) => x !== i && g.alive[x]);
}
/** たぬきがねらう人 */
export function huntTarget(g) {
  const ts = tanukis(g).filter((x) => g.alive[x]);
  const p = belief(g, ts[0], 'crowd');
  const score = p.map((v, x) => {
    if (!g.alive[x] || ts.includes(x) || (x === YOU && g.day === 1)) return -1;
    let s = (1 - v) + g.rnd() * TUNE.stray;
    if (claimers(g).includes(x)) s += TUNE.nosy * (1 - v);
    if (g.ev.some((e) => e.k === 'watch' && e.s === x)) s += 0.5;
    s += TUNE.grudge * g.ev.filter((e) => ['suspect', 'vote'].includes(e.k) && e.s === x && ts.includes(e.x)).length;
    return s;
  });
  return best(score, (x) => score[x] >= 0);
}
/** 夜を1つ進める。you: あなたが選んだ相手（役がなければ null） */
export function night(g, you = null) {
  const holds = (role) => { const i = roleHolder(g, role); return g.alive[i] ? i : -1; };
  const meTan = g.roles[YOU] === 'tanuki' && g.alive[YOU];
  const target = meTan && you !== null ? you : huntTarget(g);
  const watcher = holds('watch');
  const nose = holds('nose');
  let guard = null;
  if (watcher >= 0) { guard = watcher === YOU ? you : watchTarget(g, watcher); }
  let found = null;
  if (nose >= 0) { const x = nose === YOU ? you : sniffTarget(g, nose); if (x !== null && x >= 0) found = sniff(g, x); }
  const saved = guard !== null && guard === target;
  if (guard !== null) g.watched.push({ x: guard, saved, day: g.day });
  g.day += 1;
  hunch(g);
  if (!saved) {
    g.alive[target] = false;
    g.how[target] = 'night';
    add(g, { k: 'night', x: target });
    const hated = new Set(g.ev.filter((e) => ['suspect', 'vote'].includes(e.k) && e.s === target && g.alive[e.x]).map((e) => e.x));
    for (const x of hated) add(g, { k: 'hunt', y: target, x });
  }
  scan(g);
  // 一晩ねると、気づくこともある
  for (const i of living(g)) for (const k of openKnots(g, i, false)) if (g.rnd() < TUNE.sleepOn && (!plain(k) || STRONG.has(k.kind))) notice(g, i, k);
  for (const i of living(g)) if (i === YOU && g.day > 1 && !g.said[YOU].has(`s${g.day - 1}`)) add(g, { k: 'quiet', s: i });
  check(g);
  return { taken: saved ? null : target, saved, guard, found, target };
}
/** 最初の夜（きのう）、鼻のきく人は1人だけかいでいる */
export function firstNight(g, you = null) {
  const i = roleHolder(g, 'nose');
  if (i === YOU) return you === null ? null : sniff(g, you);
  return sniff(g, pick(living(g).filter((x) => x !== i), g.rnd));
}

/* ---------- おかみの話（いつも本当） ---------- */
export function clue(g) {
  const live = living(g);
  const n = (set) => set.filter((x) => g.roles[x] === 'tanuki').length;
  const before = belief(g, 0, 'crowd');
  let bestOf = null;
  for (let k = 0; k < 40; k++) {
    const how = g.day === 1 ? 'one' : pick(live.length > 4 ? ['trio', 'pair'] : ['pair'], g.rnd);
    const set = shuffle(live, g.rnd).slice(0, how === 'one' ? TUNE.clue1 : how === 'trio' ? 3 : 2).toSorted((a, b) => a - b);
    const t = n(set);
    if (how === 'one' ? t !== 1 : how === 'trio' ? t < 1 : t > 1) continue;
    if (g.ev.some((e) => e.k === 'clue' && e.how === how && String(e.set) === String(set))) continue;
    const e = { k: 'clue', how, set };
    g.ev.push({ ...e, id: -5 });
    const after = belief(g, 0, 'crowd');
    g.ev.pop();
    const gain = after.reduce((s, v, x) => s + Math.abs(v - before[x]), 0);
    const sure = live.some((x) => after[x] > 0.86 && before[x] <= 0.86);
    const score = (sure ? -2 : 0) + Math.min(gain, TUNE.gain) + g.rnd() * 0.25;
    if (gain > 0.04 && (!bestOf || score > bestOf.score)) bestOf = { e, score };
  }
  if (!bestOf) return null;
  const e = add(g, bestOf.e);
  scan(g);
  return e;
}

/** 全部を自動で進める（つよさを確かめるため）。you は、あなたのかわりに動くか */
export function autoplay(opts) {
  const g = newGame(opts);
  firstNight(g, g.roles[YOU] === 'nose' ? 1 : null);
  while (!g.over && g.day < 8) {
    clue(g);
    for (const i of order(g)) { speak(g, i); rest(g); }
    if (g.alive[YOU]) { const p = face(g, YOU); const x = best(p, (y) => y !== YOU && g.alive[y] && (g.roles[YOU] !== 'tanuki' || g.roles[y] !== 'tanuki')); youSuspect(g, x, reasons(g, YOU, x, 1)[0]?.id ?? null); }
    const pickYou = (among) => (g.alive[YOU] ? voteOf(g, YOU, among) : null);
    const r = vote(g, pickYou(null));
    if (r.top.length === 1) bathe(g, r.top[0], r.votes);
    if (g.over) break;
    const role = g.roles[YOU];
    night(g, g.alive[YOU] ? (role === 'nose' ? sniffTarget(g, YOU) : role === 'watch' ? watchTarget(g, YOU) : role === 'tanuki' ? huntTarget(g) : null) : null);
  }
  return g;
}
