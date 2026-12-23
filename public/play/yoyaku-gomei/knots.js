// 話のつじつま。みんなが聞いたこと（宿の人の話、お湯の結果、夜、名のり）だけをつき合わせて、
// 「これとこれは、両方ほんとうにはならない」「残りはこの人しかいない」を、21通りの2人組から数え出す。
// 見つけるのはここ。だれが気づいているか、言ったらどう変わるかは logic.js。
const N = 7;
const PAIRS = Array.from({ length: N }, (_, a) => Array.from({ length: N - 1 - a }, (__, k) => [a, a + 1 + k])).flat();
/** うそが決まる、または、その人しか残らないもの。口に出すと、座がざわつく */
export const STRONG = new Set(['left', 'miss', 'clash', 'rival', 'double']);
/** 効く順 */
const RANK = ['left', 'miss', 'clash', 'rival', 'double', 'heir', 'two', 'twoWatch', 'clear', 'stand', 'hit'];
export const rankOf = (k) => RANK.indexOf(k.kind);

const both = (p, set) => set.filter((x) => p.includes(x)).length;
/** 2人組pのとき、宿の人の話・お湯・夜のことが、そのとおりになるか */
function fits(p, e) {
  if (e.k === 'bath') return p.includes(e.x) === e.t;
  if (e.k === 'night') return !p.includes(e.x);
  const n = both(p, e.set);
  return e.how === 'one' ? n === 1 : e.how === 'trio' ? n >= 1 : n <= 1;
}
/** 要らないものをはずす（新しいほうから）。test が成り立つ、いちばん少ない組にする */
function shrink(list, test) {
  let keep = list;
  for (const e of [...list].reverse()) { const less = keep.filter((q) => q !== e); if (test(less)) keep = less; }
  return keep;
}

/**
 * いま言える、つじつまの全部。
 * { id, kind, x: だれのこと, y: 相手, sign: 1 あやしい／-1 信じられる, ids: もとになったできごと,
 *   slip: 気づいていない人の頭の中で、ぬけ落ちているもの。[[できごと, 'all' 話まるごと／'res' 名のりの中身／番号 その人についての話], …] }
 */
export function findKnots(g) {
  const out = [];
  const put = (kind, x, sign, o = {}) => out.push({ id: `${kind}:${x}${o.y === undefined ? '' : `:${o.y}`}`, kind, x, sign, ids: [], slip: [], ...o });
  const hard = g.ev.filter((e) => ['clue', 'bath', 'night'].includes(e.k));
  const shown = new Map(hard.filter((e) => e.k !== 'clue').map((e) => [e.x, e]));
  const isT = (x) => shown.get(x)?.k === 'bath' && shown.get(x).t;
  const isH = (x) => shown.has(x) && !isT(x);
  const ok = (facts, more = () => true) => PAIRS.filter((p) => facts.every((f) => fits(p, f)) && more(p));
  const nose = g.ev.filter((e) => e.k === 'nose');
  const watch = g.ev.filter((e) => e.k === 'watch');
  const noses = [...new Set(nose.map((e) => e.s))];
  const watchers = [...new Set(watch.map((e) => e.s))];
  const ids = (list) => list.map((e) => e.id);
  const all = ok(hard);
  for (let x = 0; x < N; x++) {
    if (!g.alive[x]) continue;
    // 宿の人の話と結果だけで、この人しか残らない／この人ではありえない
    if (all.length && all.every((p) => p.includes(x))) { const by = shrink(hard, (f) => ok(f).every((p) => p.includes(x))); put('left', x, 1, { ids: ids(by) }); }
    if (all.length && !all.some((p) => p.includes(x))) { const by = shrink(hard, (f) => !ok(f).some((p) => p.includes(x))); put('clear', x, -1, { ids: ids(by) }); }
    const mine = nose.filter((e) => e.s === x);
    if (mine.length) {
      const wrong = mine.find((e) => e.res.some((r) => shown.has(r.x) && isT(r.x) !== r.t));
      const honest = (p) => !p.includes(x) && mine.every((e) => e.res.every((r) => p.includes(r.x) === r.t));
      if (wrong) { const r = wrong.res.find((q) => shown.has(q.x) && isT(q.x) !== q.t); put('miss', x, 1, { of: r.x, t: r.t, ids: [wrong.id, shown.get(r.x).id], slip: [[wrong.id, r.x]] }); }
      else if (!ok(hard, honest).length) { const by = shrink(hard, (f) => !ok(f, honest).length); put('clash', x, 1, { ids: [...ids(mine), ...ids(by)], slip: ids(mine).map((id) => [id, 'res']) }); }
      const others = noses.filter((y) => y !== x);
      for (const y of others) {
        const his = nose.filter((e) => e.s === y);
        if (isH(y)) put('rival', x, 1, { y, ids: [...ids(mine), ...ids(his), shown.get(y).id], slip: ids(his).map((id) => [id, 'all']) });
        else if (!shown.has(y)) put('two', x, 1, { y, ids: [...ids(mine), ...ids(his)] });
      }
      if (!wrong && others.length && others.every(isT)) put('stand', x, -1, { y: others[0], ids: ids(mine) });
      const hit = mine.flatMap((e) => e.res.map((r) => ({ ...r, id: e.id }))).find((r) => r.t && isT(r.x));
      if (hit && !wrong) put('hit', x, -1, { of: hit.x, ids: [hit.id, shown.get(hit.x).id] });
      if (watchers.includes(x)) put('double', x, 1, { ids: ids([...mine, ...watch.filter((e) => e.s === x)]) });
    }
    if (watchers.includes(x)) for (const y of watchers) if (y !== x) put('twoWatch', x, 1, { y, ids: ids(watch.filter((e) => e.s === x || e.s === y)) });
    // 名のっていて、人だと分かった人が、この人のことを言いのこしている
    for (const y of noses) {
      if (y === x || !isH(y) || nose.some((q) => q.s === y && q.res.some((r) => shown.has(r.x) && isT(r.x) !== r.t))) continue;
      const e = nose.find((q) => q.s === y && q.res.some((r) => r.x === x));
      if (e) { const { t } = e.res.find((r) => r.x === x); put('heir', x, t ? 1 : -1, { y, t, ids: [e.id, shown.get(y).id] }); }
    }
  }
  return out;
}
