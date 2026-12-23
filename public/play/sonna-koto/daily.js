/*
 * 今日のうわさ: 日づけから1問を作る。だれの端末でも同じ問題になる（整数の計算だけ）。
 * 月曜がいちばんやさしく、日曜がいちばんむずかしい。曜日ごとの長さとむずかしさを変えると、これからの問題が全部変わる。
 */
import { canGrow, changed, duet, legal, lost, same, shortest, tell, walk } from './logic.js';
import { IDS } from './words.js';

/** はじまりの場所は、はじめの16か所から（ふやすと、これからの問題が全部変わる）。 */
const STARTS = 16;

/** その日のはじめの一言。「本当にありそうなこと」だけにする（変わったあとが、おかしくなるように）。 */
const WHO = ['わたし', '課長', 'おとうさん', 'おかあさん', '弟', '妹', 'おばあちゃん', 'おじいさん', '校長先生', '先生', '社長', '旅の人', '大工さん', '幹事', 'となりの人', '大家さん', '元・部長', 'ゆうびんやさん'];
const WHAT = {
  tabeta: ['プリン', 'みかん', 'おにぎり', 'せんべい', 'いちご', 'ケーキ', 'まめ', 'スイカ'],
  otoshita: ['ハンカチ', 'えんぴつ', 'ボタン', 'さいふ', 'スマホ', '切手', '傘', '腕時計', 'さいころ'],
  hirotta: ['ボタン', 'えんぴつ', 'ハンカチ', 'さいふ', '切手', 'さいころ', 'まめ'],
  hometa: ['ねこ', '犬', 'うさぎ', '子ども', 'あかちゃん', 'ケーキ', '自転車', '課長'],
  aratta: ['スマホ', '湯のみ', 'どんぶり', '自転車', 'ハンカチ', 'カメ', '犬', 'テント'],
  kakushita: ['プリン', 'ケーキ', 'おにぎり', 'さいふ', 'せんべい', 'おちょこ', 'みかん'],
  mita: ['アリ', 'カメ', 'ねこ', 'テレビ', 'ハムスター', '電車', '腕時計'],
  kabutta: ['どんぶり', 'ざぶとん', '三角コーン', 'ハンカチ', 'ふとん'],
  mochiageta: ['あかちゃん', '子ども', 'ねこ', '自転車', 'スーツケース', '犬小屋', 'ふとん', 'スイカ'],
  yonda: ['犬', 'ねこ', '子ども', '駅長さん', 'タクシー', '大家さん'],
  sasotta: ['子ども', '犬', 'カメ', '駅長さん', 'となりの人', '課長'],
  sodateta: ['みかん', 'まめ', 'いちご', 'スイカ', 'カメ', 'ハムスター', 'うさぎ'],
};
/**
 * 曜日ごと（日・月・…・土）。len いちばん短い人数、cast 町にいる人の数、ways いちばん短い道が多くていくつまでか、
 * from〜to 「近づく人だけを押す人」が解ける割合（ease）。parts は、変わる言葉の数がいくつからか。
 */
export const WEEK = [
  { len: 8, cast: 5, ways: 60, from: 0, to: 0.03, parts: 3 },
  { len: 3, cast: 4, ways: 6, from: 0.3, to: 1, parts: 2 },
  { len: 4, cast: 4, ways: 12, from: 0.12, to: 0.6, parts: 3 },
  { len: 5, cast: 5, ways: 24, from: 0.08, to: 0.4, parts: 3 },
  { len: 5, cast: 4, ways: 12, from: 0, to: 0.1, parts: 2 },
  { len: 6, cast: 5, ways: 24, from: 0, to: 0.1, parts: 3 },
  { len: 7, cast: 4, ways: 20, from: 0, to: 0.03, parts: 2 },
];

/** 先を考えずに、いまの文が町のうわさに近づく人だけを押していく人が、いちばん短い人数で着く割合。 */
export function ease(start, goal, cast, len) {
  const seen = new Map();
  const near = (id, s, to) => {
    if (same(s, to) || lost(to, goal, start)) return false;
    if (id === 'sankai') return s.neg !== goal.neg;
    if (id === 'kutsu') return s.who !== goal.who;
    return true;
  };
  const from = (s, last, left) => {
    if (same(s, goal)) return 1;
    if (!left) return 0;
    const key = `${s.day},${s.place},${s.who},${s.what},${s.n},${s.lv},${s.neg},${last},${left}`;
    if (!seen.has(key)) {
      const ways = cast.filter((id) => id !== last).map((id) => [id, tell(id, s)]).filter(([id, to]) => near(id, s, to));
      seen.set(key, ways.length ? ways.reduce((sum, [id, to]) => sum + from(to, id, left - 1), 0) / ways.length : 0);
    }
    return seen.get(key);
  };
  return from(start, '', len);
}

/** 整数だけの乱数（mulberry32）。 */
export function dice(seed) {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}
/** 1970年からの日数。 */
export const dayNumber = (ymd) => Math.round(Date.parse(`${ymd}T00:00:00Z`) / 864e5);
export const weekdayOf = (ymd) => (dayNumber(ymd) + 4) % 7;

/** 1回ためすごとに手を止める（日曜は時間がかかるので、画面が止まらないように）。さいごに問題を返す。 */
export function* seek(ymd) {
  const roll = dice(dayNumber(ymd) * 7919 + 11);
  const one = (list) => list[roll(list.length)];
  const want = WEEK[weekdayOf(ymd)];
  const ids = [...IDS];
  // したことと、言う人は、日ごとに順番で（きのうと同じにならないように）
  const n = dayNumber(ymd);
  const v = Object.keys(WHAT)[(n * 5) % 12];
  const who = WHO[(n * 7) % WHO.length];
  let spare;
  for (let i = 0; i < 6000; i++) {
    yield;
    const what = one(WHAT[v]);
    for (let k = ids.length - 1; k > 0; k--) {
      const j = roll(k + 1);
      [ids[k], ids[j]] = [ids[j], ids[k]];
    }
    const cast = IDS.filter((id) => ids.slice(0, want.cast).includes(id));
    const path = Array.from({ length: want.len }, () => one(cast));
    if (who === what || !legal(path)) continue;
    const from = { day: 0, place: roll(STARTS), who, what, n: 1, v, lv: 0, neg: false };
    const goal = walk(from, path);
    // 大きすぎる数、遠すぎる日や場所は、数えるだけになる
    if (goal.n > 40 || goal.day > 2 || path.filter((id) => id === 'unten').length > 2 || changed(from, goal).length < want.parts) continue;
    const best = shortest(from, goal, cast, want.len);
    if (best?.len !== want.len || best.count > want.ways) continue;
    // 公開した日の問題は、そのまま
    if (ymd > '2026-12-24' && duet(from, goal, cast, want.len)) continue;
    const at = ease(from, goal, cast, want.len);
    const puzzle = { from, cast, path: best.path, best: want.len };
    if (at >= want.from && at <= want.to) return puzzle;
    // 見つからない日のために、いちばん近いものを取っておく
    const off = at < want.from ? want.from - at : at - want.to;
    if (!spare || off < spare.off) spare = { off, puzzle };
  }
  return spare.puzzle;
}
export function dailyOf(ymd) {
  const search = seek(ymd);
  let step = search.next();
  while (!step.done) step = search.next();
  return step.value;
}
