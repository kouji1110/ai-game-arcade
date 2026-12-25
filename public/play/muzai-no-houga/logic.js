// 裁判のきまり（画面を持たない計算だけ）
export const MIN = 3;
export const MAX = 8;

/** 0以上1未満の乱数 rnd で並べかえた写し */
export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** まだ見ていない事件を先に。全部見たら、また全部から（reset: 記録を消して始める） */
export function pickCase(ids, used, rnd = Math.random) {
  const left = ids.filter((id) => !used.includes(id));
  const pool = left.length ? left : ids;
  return { id: pool[Math.floor(rnd() * pool.length)], reset: left.length === 0 };
}

/**
 * だれの番が「やっていない」か。1周（全員が1回ずつ被告人になる）に、かならず1件は、やっていない番と、やった番がある。
 * 前は1件ずつ半々で決めていて、題になっている「無罪」が、5件つづけて出ないことがあった（2026-12-25）。
 * 3人で、はじめの2件が同じだったときは、3件目が決まってしまう。だから、この決まりは画面のどこにも書かない。
 */
export function dealLap(n, rnd = Math.random) {
  for (;;) {
    const lap = Array.from({ length: n }, () => rnd() < 0.5);
    if (lap.includes(true) && lap.includes(false)) return lap;
  }
}

/** 番号の順に被告人になる。質問は、被告人のとなりの人から順に。 */
export const defendantOf = (round, n) => round % n;
export const askerOf = (round, step, n) => (defendantOf(round, n) + 1 + (step % (n - 1))) % n;

/** votes: 被告人いがいの { 番号: 'yuzai' | 'muzai' }。同じ数なら無罪。 */
export function verdict(votes) {
  const all = Object.values(votes);
  const yuzai = all.filter((v) => v === 'yuzai').length;
  return { yuzai, muzai: all.length - yuzai, result: yuzai * 2 > all.length ? 'yuzai' : 'muzai' };
}

/** 無罪の1票ごとに被告人へ1点。やったかどうかを当てた人へ1点。 */
export function points(votes, defendant, did, n) {
  const got = Array.from({ length: n }, () => 0);
  for (const [who, v] of Object.entries(votes)) {
    if (v === 'muzai') got[defendant] += 1;
    if ((v === 'yuzai') === did) got[Number(who)] += 1;
  }
  return got;
}

const ENDING = {
  'yuzai-true': ['やっぱり、やっていた。', '刑: '],
  'yuzai-false': ['やっていなかった。', '有罪にした人は、「疑ってごめんなさい」と言うこと。'],
  'muzai-true': ['やっていた。にげきった。', '無罪は、無罪。刑はありません。'],
  'muzai-false': ['ほんとうに、やっていなかった。', '無罪です。そして、全員に知られました。'],
};
export function ending(result, did, sentence) {
  const [head, tail] = ENDING[`${result}-${did}`];
  return { head, tail: result === 'yuzai' && did ? tail + sentence : tail };
}

/** 点の多い順。同じ点は同じ順位。 */
export function ranking(names, score) {
  const rows = names.map((name, i) => ({ name, score: score[i], i })).sort((a, b) => b.score - a.score || a.i - b.i);
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((o) => o.score > r.score).length }));
}
