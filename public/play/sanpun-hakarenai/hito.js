/* 「人ではかる」の計算。砂時計のかわりに、家の人のすることで時間をはかる。時間は分（整数）。画面のことは何も知らない。
   p: kind = だれ、T = 終わりまでの分、left = あと何分（0 なら、していない）、gone = いま何分したか、back = 呼ばれて帰るところ、used = この注文では、もう終わった
   じいちゃんの話: いつも話している。終わっても、止めても、また最初から
   妹の歌: 1つの注文に1回だけ。とちゅうで止められない
   父の神社まいり: 1つの注文に1回だけ。行くとちゅうで呼ぶと、行ったのと同じ分だけかけて帰る */
export const begin = (lv) => ({
  time: 0,
  p: lv.folk.map(([kind, T]) => ({ kind, T, left: kind === 'jii' ? T : 0, gone: 0, back: false, used: false })),
  at: lv.dishes.map(() => null), // 火にかけてからの分。まだなら null
});
/** その人に、いまできること。null なら、できない */
export function can(x) {
  if (x.kind === 'jii') return x.gone ? 'stop' : null; // 話しはじめは、止めても同じ
  if (!x.left) return x.used ? null : 'go';
  return x.kind === 'chichi' && !x.back && x.gone * 2 < x.T ? 'call' : null;
}
export function act(s, i) {
  const how = can(s.p[i]);
  if (!how) return s;
  const x = { ...s.p[i] };
  if (how === 'call') Object.assign(x, { left: x.gone, back: true });
  else Object.assign(x, { left: x.T, gone: 0, used: true });
  return { ...s, p: s.p.map((y, k) => (k === i ? x : y)) };
}
/** 次に、だれかのすることが終わるまでの分 */
export const until = (s) => Math.min(...s.p.filter((x) => x.left).map((x) => x.left));
/** ends: ちょうどいま終わった人の番号 */
export function pass(s, min) {
  const ends = [];
  const p = s.p.map((x, i) => {
    if (!x.left) return x;
    if (x.left > min) return { ...x, left: x.left - min, gone: x.gone + min };
    ends.push(i);
    return { ...x, left: x.kind === 'jii' ? x.T : 0, gone: 0, back: false };
  });
  return { time: s.time + min, at: s.at.map((a) => (a === null ? null : a + min)), p, ends };
}
/** いま選べる、さわりかたのすべて（同じ人には1回まで） */
const ways = (s, no) => s.p.reduce((all, x, i) => (can(x) && can(x) !== no ? all.flatMap((a) => [a, { s: act(a.s, i), does: [...a.does, i] }]) : all), [{ s, does: [] }]);
/** いま火にかける物の、選びかたのすべて */
const puts = (s) => s.at.reduce((all, a, i) => (a === null ? all.flatMap((x) => [x, { s: { ...x.s, at: x.s.at.map((b, k) => (k === i ? 0 : b)) }, does: [...x.does, `dish${i}`] }]) : all), [{ s, does: [] }]);
const key = (s) => `${s.at}|${s.p.map((x) => `${x.left},${x.gone},${+x.back}${+x.used}`).join('|')}`;
/** いちばん早くできる手順。なければ null。path: 数字 = その人にさわる、'dish0' = その品を火にかける、'out' = 出す、'wait'。no = 使わない手（面を作るとき、それがないと解けないかを見る） */
export function solve(lv, from = begin(lv), no = '', limit = 40) {
  const seen = new Set();
  const queue = [[{ s: from, path: [], waits: 0 }]];
  for (let t = 0; t <= limit; t++) {
    for (const x of (queue[t] ?? []).sort((a, b) => a.waits - b.waits || a.path.length - b.path.length)) {
      const k = key(x.s);
      if (seen.has(k)) continue;
      seen.add(k);
      if (x.s.at.every((a, i) => a === lv.dishes[i].min)) return { time: t, waits: x.waits, path: [...x.path, 'out'] };
      for (const put of puts(x.s)) {
        for (const w of ways(put.s, no)) {
          const m = until(w.s);
          const n = pass(w.s, m);
          if (n.at.some((a, i) => a > lv.dishes[i].min)) continue;
          (queue[t + m] ??= []).push({ s: n, waits: x.waits + 1, path: [...x.path, ...put.does, ...w.does, 'wait'] });
        }
      }
    }
  }
  return null;
}
