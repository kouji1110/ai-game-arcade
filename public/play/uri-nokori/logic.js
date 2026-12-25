/** 福袋の決まり。画面のことは何も知らない。袋は、上（先に出る）から順の id の配列。 */
import { GOODS, PAIRS, PEOPLE, byId } from './goods.js';

/** 重いものの下にあって、あいだにやわらかいものがないと、われる。袋の中でわれるものの番号。 */
export function broken(bag) {
  const out = [];
  let press = false;
  bag.forEach((id, i) => {
    const g = byId[id];
    if (g.soft) press = false;
    else if (g.frail && press) out.push(i);
    if (g.heavy) press = true;
  });
  return out;
}
export const pairOf = (a, b) => PAIRS.find((p) => (p.of[0] === a && p.of[1] === b) || (p.of[0] === b && p.of[1] === a));

/**
 * 上から1つずつ出す。why: first はじめ / up さっきよりいい +1 / down さっきのほうがよかった −1 / same 同じ / pair そろった +2 / broken われていた −1（厄年の人だけは smash +2）
 * われていたもののあとは、何が出ても、さっきよりいい。
 */
export function open(bag, who) {
  const p = PEOPLE[who];
  const smashed = new Set(broken(bag));
  let last = null;
  return bag.map((id, i) => {
    const mate = !smashed.has(i) && !p.solo && bag.slice(0, i).find((o, k) => !smashed.has(k) && pairOf(o, id));
    const now = smashed.has(i) ? -Infinity : p.rank(byId[id]);
    const why = smashed.has(i) ? (p.smash ? 'smash' : 'broken') : mate ? 'pair' : last === null ? 'first' : now > last ? 'up' : now < last ? 'down' : 'same';
    last = now;
    return { id, why, gain: { broken: -1, smash: 2, pair: 2, first: 0, up: 1, down: -1, same: 0 }[why], pair: mate ? pairOf(mate, id) : undefined };
  });
}
/** open の合計だけ。何万回も聞かれるので、物を作らずに数える。 */
export function joy(bag, who) {
  const { rank, solo, smash } = PEOPLE[who];
  let press = false;
  let last = NaN;
  let n = 0;
  let whole = 0; // われずに出たもの（番号のビット）
  for (const id of bag) {
    const g = byId[id];
    if (g.soft) press = false;
    if (g.frail && press) { n += smash ? 2 : -1; last = -Infinity; continue; }
    if (g.heavy) press = true;
    const now = rank(g);
    n += !solo && MATES[g.n] & whole ? 2 : now > last ? 1 : now < last ? -1 : 0;
    whole |= 1 << g.n;
    last = now;
  }
  return n;
}
const MATES = GOODS.map((g) => PAIRS.reduce((m, { of: [a, b] }) => m | (g.id === a ? 1 << byId[b].n : g.id === b ? 1 << byId[a].n : 0), 0));

const orders = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r])));
const pick = (list, k) => (k === 0 ? [[]] : list.flatMap((x, i) => pick(list.slice(i + 1), k - 1).map((r) => [x, ...r])));
/** その人に、この中身でできるいちばんいい順番。何度も聞かれるので、覚えておく。 */
const known = new Map();
function best(who, set) {
  const key = `${who}:${[...set].sort().join()}`;
  let b = known.get(key);
  if (!b) {
    for (const o of orders(set)) { const j = joy(o, who); if (!b || j > b.j) b = { j, o }; }
    if (known.size > 60000) known.clear();
    known.set(key, b);
  }
  return b;
}
const choose = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return Math.round(c); };
/** 品物の分け方を全部ためす。{ all 分け方の数, ways 全員が笑える分け方, one 答えの1つ } */
export function solve({ goods, who, size }) {
  const sets = pick(goods.map((_, i) => i), size).map((set) => ({ mask: set.reduce((m, i) => m | (1 << i), 0), ids: set.map((i) => goods[i]) }));
  const good = who.map((w) => sets.filter((s) => best(w.id, s.ids).j >= w.want));
  let ways = 0;
  let one = null;
  const go = (w, used, chosen) => {
    if (w === who.length) { ways++; one ??= chosen.map((s, i) => best(who[i].id, s.ids).o); return; }
    for (const s of good[w]) if (!(s.mask & used)) go(w + 1, used | s.mask, [...chosen, s]);
  };
  go(0, 0, []);
  return { all: who.reduce((n, _, i) => n * choose(goods.length - i * size, size), 1), ways, one };
}

export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffled = (list, r) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
/** 種から1組作る。どの客がどれだけ笑えばいいかは、中身のどこかに答えがあるところから決める。 */
export function make(seed, { people, size, low, high }) {
  const r = rng(seed);
  for (let t = 0; t < 90; t++) {
    const who = shuffled(people.pool, r).slice(0, people.n);
    for (const m of people.must ?? []) if (!who.includes(m)) who[0] = m;
    const n = who.length * size;
    const mates = shuffled(PAIRS, r).slice(0, Math.floor(r() * 3)).flatMap((p) => p.of);
    const goods = shuffled([...new Set([...mates, ...shuffled(GOODS.map((g) => g.id), r)])].slice(0, n), r);
    // 好きなものがあると言う人が来たら、それが1つは店にある
    if (who.some((id) => PEOPLE[id].like && !goods.some((g) => byId[g].kind === PEOPLE[id].like))) continue;
    // だれにも size を求めるところから、1人ずつゆるめる
    for (let easy = 0; easy <= who.length; easy++) {
      const stage = { goods, size, who: who.map((id, i) => ({ id, want: id === 'cat' ? 1 : i < easy ? size - 1 : size })) };
      const s = solve(stage);
      const share = s.ways / s.all;
      if (s.ways && share >= low && share <= high) return { ...stage, share };
    }
  }
  return null;
}

/* ---- 1人に送る福袋: 品物4つの番号と、送った日 ---- */
const B = 36;
const sum = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 46656; return h.toString(B).padStart(3, '0'); };
export const GIFT = 4;
export const pack = (bag, day) => {
  const body = `1${bag.map((id) => byId[id].n.toString(B).padStart(2, '0')).join('')}${day.toString(B).padStart(3, '0')}`;
  return `fukubukuro=${body}${sum(body)}`;
};
export function unpack(hash) {
  const code = /fukubukuro=(1[0-9a-z]{14})(?![0-9a-z])/.exec(hash || '')?.[1];
  if (!code || sum(code.slice(0, 12)) !== code.slice(12)) return null;
  const bag = [0, 1, 2, 3].map((i) => GOODS[parseInt(code.slice(1 + i * 2, 3 + i * 2), B)]?.id);
  return bag.every(Boolean) && new Set(bag).size === GIFT ? { bag, day: parseInt(code.slice(9, 12), B) } : null;
}
/** 袋の題。そろったものがあればその名、なければ、さいごに出るもの。 */
export function nameOf(bag) {
  const got = open(bag, 'hito').find((s) => s.pair);
  if (got) return got.pair.name;
  if (broken(bag).length) return 'ちゃんと、つつめばよかった福袋';
  const kinds = new Set(bag.map((id) => byId[id].kind));
  if (kinds.size === 1) return { food: 'ぜんぶ、食べられる福袋', toy: '宿題が、おわらない福袋', wear: '着て帰れる福袋', tool: '物置が、にぎわう福袋', luck: 'いいことしか、起きない福袋' }[[...kinds][0]];
  if (bag.every((id) => byId[id].heavy)) return '持って帰るのが、たいへんな福袋';
  if (bag.every((id) => byId[id].yen <= 200)) return 'ぜんぶで、おつりが来る福袋';
  const ups = open(bag, 'hito').filter((s) => s.why === 'up').length;
  if (ups === GIFT - 1) return 'だんだん、よくなる福袋';
  if (open(bag, 'hito').filter((s) => s.why === 'down').length === GIFT - 1) return 'はじめが、いちばんの福袋';
  return `けっきょく、${byId[bag.at(-1)].name}の福袋`;
}
