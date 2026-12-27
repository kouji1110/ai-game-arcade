/* 砂時計の計算。時間は分（整数）。画面のことは何も知らない。
   u: 1つの台。t = 入っている砂時計の分（2つなら、くっついた夫婦砂時計）、top = 上に残っている分、turn = 返した回数
   d: 料理。at = 火にかけてからの分。まだなら null、出したら 'out' */
export const fresh = (lv) => ({
  time: 0,
  u: lv.glasses.map((g) => ({ t: [g].flat(), top: [g].flat().map(() => 0), turn: 0 })),
  d: lv.dishes.map((d) => ({ at: d.hot ? 0 : null })),
});
export const copy = (s) => ({ time: s.time, u: s.u.map((g) => ({ t: g.t, top: [...g.top], turn: g.turn })), d: s.d.map((d) => ({ ...d })) });

/** ひっくり返す */
export function flip(s, i) {
  const n = copy(s);
  const g = n.u[i];
  g.top = g.top.map((a, k) => g.t[k] - a);
  g.turn += 1;
  return n;
}
/** 次に、どれかの砂が落ちきるまでの分。動いている砂がなければ 0 */
export function until(s) {
  const run = s.u.flatMap((g) => g.top.filter((a) => a > 0));
  return run.length ? Math.min(...run) : 0;
}
export function pass(s, min) {
  const n = copy(s);
  n.time += min;
  for (const g of n.u) g.top = g.top.map((a) => Math.max(0, a - min));
  for (const d of n.d) if (typeof d.at === 'number') d.at += min;
  return n;
}
/** 料理にさわる。まだなら入れて、入っていたら出す。off = 出したときの、ずれ（分。早いとマイナス） */
export function touch(s, i, lv) {
  const n = copy(s);
  const d = n.d[i];
  if (d.at === null) return (d.at = 0), { s: n };
  if (d.at === 'out') return { s };
  const off = d.at - lv.dishes[i].min;
  d.at = 'out';
  return { s: n, off };
}
/** いっしょに出す回で、出したものと、まだのものが両方あるまま時間がたつと、さめる */
export const cold = (s, lv) => !!lv.together && s.d.some((d) => d.at === 'out') && s.d.some((d) => d.at !== 'out');
export const done = (s) => s.d.every((d) => d.at === 'out');

const keyOf = (s, lv) => s.u.map((g) => g.top).join('|') + '/' + s.d.map((d) => d.at).join();

/** 1つの時刻に選べる、砂時計の置きかたのすべて */
function settings(s) {
  let all = [{ s, does: [] }];
  s.u.forEach((_, i) => {
    all = all.flatMap(({ s: a, does }) => [{ s: a, does }, { s: flip(a, i), does: [...does, ['flip', i]] }]);
  });
  return all;
}
/** 料理の置きかた: 入れるか、ちょうどのものを出す。ちょうどのものは、出さないと次の時刻には遅い */
function dishes(s, lv) {
  let all = [{ s, does: [] }];
  s.d.forEach((d, i) => {
    all = all.flatMap(({ s: a, does }) => {
      if (d.at === null) return [{ s: a, does }, { s: touch(a, i, lv).s, does: [...does, ['dish', i]] }];
      if (d.at === lv.dishes[i].min) return [{ s: touch(a, i, lv).s, does: [...does, ['dish', i]] }];
      return [{ s: a, does }];
    });
  });
  return all;
}
/** いちばん早く終わる手順。なければ null。{ time, waits, path } */
export function solve(lv, from = fresh(lv), limit = 40) {
  const best = new Map();
  const queue = [[{ s: from, path: [], waits: 0 }]];
  const put = (t, x) => (queue[t] ??= []).push(x);
  for (let t = 0; t <= limit; t++) {
    for (const x of (queue[t] ?? []).sort((a, b) => a.waits - b.waits || a.path.length - b.path.length)) {
      const key = keyOf(x.s, lv);
      if (best.has(key)) continue;
      best.set(key, 1);
      for (const a of dishes(x.s, lv)) {
        if (done(a.s)) return { time: t, waits: x.waits, path: [...x.path, ...a.does] };
        if (cold(a.s, lv)) continue;
        for (const b of settings(a.s)) {
          const m = until(b.s);
          if (!m) continue;
          const n = pass(b.s, m);
          if (n.d.some((d, i) => typeof d.at === 'number' && d.at > lv.dishes[i].min)) continue;
          put(t + m, { s: n, path: [...x.path, ...a.does, ...b.does, ['wait']], waits: x.waits + 1 });
        }
      }
    }
  }
  return null;
}
