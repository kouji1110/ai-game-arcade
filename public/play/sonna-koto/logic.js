/*
 * そんなこと、言ってない: うわさの計算。画面はない。足し算とかけ算だけなので、どの端末でも同じになる。
 * 文 = { day（何日前）, place（停留所の番号）, who, what, n, v（したこと）, lv（0〜3）, neg（していない） }
 */
import { BIGGER, IDS, LADDERS, PLACES, ROUTE, STEPS, VERBS, VERB_IDS } from './words.js';

export const TOP = 3;
/** 1つのうわさを話せるのは、ここまで。 */
export const MOST = 20;

/* ---------- 言葉 ---------- */
const NEXT = new Map(LADDERS.flatMap((l) => l.slice(0, -1).map((w, i) => [w, l[i + 1]])));
/** 前についた「大きな」と、もとの言葉。 */
export function split(word) {
  for (let i = BIGGER.length - 1; i > 0; i--) if (word.startsWith(BIGGER[i]) && word.length > BIGGER[i].length) return [i, word.slice(BIGGER[i].length)];
  return [0, word];
}
/** ひとまわり大きく。いちばん上まで来たら、変わらない。 */
export function up(word) {
  const [big, base] = split(word);
  if (!big && NEXT.has(base)) return NEXT.get(base);
  return BIGGER[Math.min(TOP, big + 1)] + base;
}
export const dayWord = (n) => ['きょう', 'きのう', 'おととい'][n] ?? `${n}日前`;
/** 画面のふだ。助詞はふだの中に小さく付く。 */
export const words = (s) => ({ day: dayWord(s.day), place: PLACES[s.place], who: s.who, what: s.what, n: `${s.n}こ`, verb: VERBS[s.v][s.lv][s.neg ? 1 : 0] });
export const FIELDS = ['day', 'place', 'who', 'what', 'n', 'verb'];
export const JOIN = { day: '', place: 'で', who: 'が', what: 'を', n: '', verb: '' };
export function sentence(s) {
  const w = words(s);
  return `${w.day}、${w.place}で、${w.who}が、${w.what}を${w.n}、${w.verb}`;
}
/** ふだの、どこがちがうか。 */
export function changed(a, b) {
  const [p, q] = [words(a), words(b)];
  return FIELDS.filter((f) => p[f] !== q[f]);
}
export const same = (a, b) => a.day === b.day && a.n === b.n && a.lv === b.lv && a.neg === b.neg && a.place === b.place && a.who === b.who && a.what === b.what && a.v === b.v;
export const say = (who, s) => who.pre + sentence(s) + who.post;

/* ---------- 8人のくせ ---------- */
const HABITS = {
  soba: (s) => ({ ...s, what: up(s.what) }),
  kutsu: (s) => ({ ...s, who: s.what, what: s.who }),
  sakana: (s) => ({ ...s, n: s.n * 2 }),
  sankai: (s) => ({ ...s, neg: !s.neg }),
  shinbun: (s) => ({ ...s, lv: Math.min(TOP, s.lv + 1) }),
  ekichou: (s) => ({ ...s, n: s.n + 3 }),
  bucho: (s) => ({ ...s, day: s.day + 1 }),
  unten: (s) => ({ ...s, place: ROUTE[(ROUTE.indexOf(s.place) + 1) % ROUTE.length] }),
};
export const tell = (id, s) => HABITS[id](s);
export const walk = (s, path) => path.reduce((at, id) => tell(id, at), s);
/** 話した人は、つづけては話さない（自分に話す人はいないので）。 */
export const legal = (path) => path.every((id, i) => id !== path[i - 1]);

/** いまこの人に話すと、どうなるか。顔の下に出す短い言葉（変わる所だけ）。 */
export function preview(id, s) {
  const to = tell(id, s);
  if (same(s, to)) return 'そのまま';
  if (id === 'kutsu') return `${split(to.who)[1]}が`;
  if (id === 'sankai') return to.neg ? 'していない' : 'した';
  if (id === 'shinbun') return STEPS[s.v][s.lv];
  if (id === 'soba') {
    const [big, base] = split(to.what);
    return big === TOP ? '町でいちばん' : big ? BIGGER[big] : base;
  }
  const w = words(to);
  return { sakana: w.n, ekichou: w.n, bucho: w.day, unten: w.place }[id];
}

export const first = (o) => ({ day: 0, place: 6, who: 'わたし', what: 'プリン', n: 1, v: 'tabeta', lv: 0, neg: false, ...o });

/* ---------- いちばん短い道 ---------- */
const grows = new Map();
/** a を何回か大きくすると b になるか（同じなら、なる）。 */
export function canGrow(a, b) {
  const key = `${a}\n${b}`;
  if (!grows.has(key)) {
    let [at, ok] = [a, a === b];
    for (let i = 0; i < 8 && !ok; i++) ok = (at = up(at)) === b;
    grows.set(key, ok);
  }
  return grows.get(key);
}
const placeGap = (a, b) => (ROUTE.indexOf(b) - ROUTE.indexOf(a) + ROUTE.length) % ROUTE.length;
/** もう goal には行けない文。 */
export function lost(s, goal, start) {
  return (
    s.day > goal.day || s.n > goal.n || s.lv > goal.lv || placeGap(start.place, s.place) > placeGap(start.place, goal.place) ||
    !((canGrow(s.who, goal.who) && canGrow(s.what, goal.what)) || (canGrow(s.who, goal.what) && canGrow(s.what, goal.who)))
  );
}
const keyOf = (s, last) => `${s.day},${s.place},${s.who},${s.what},${s.n},${s.lv},${s.neg ? 1 : 0},${last}`;
/** { len, count: いちばん短い道の数, path: その1つ }。行けないときは null。before は、いま話したばかりの人。 */
export function shortest(start, goal, cast, limit = 12, before = '') {
  let layer = new Map([[keyOf(start, before), { s: start, last: before, count: 1, path: [] }]]);
  const seen = new Set(layer.keys());
  for (let len = 0; len <= limit; len++) {
    const done = [...layer.values()].filter((x) => same(x.s, goal));
    if (done.length) return { len, count: done.reduce((n, x) => n + x.count, 0), path: done[0].path };
    const next = new Map();
    for (const { s, last, count, path } of layer.values())
      for (const id of cast) {
        if (id === last) continue;
        const to = tell(id, s);
        if (lost(to, goal, start)) continue;
        const key = keyOf(to, id);
        if (seen.has(key)) continue;
        const old = next.get(key);
        if (old) old.count += count;
        else next.set(key, { s: to, last: id, count, path: [...path, id] });
      }
    for (const key of next.keys()) seen.add(key);
    layer = next;
    if (!layer.size) return null;
  }
  return null;
}
/** 同じ2人をかわりばんこに押すだけで着くか。そういう問題は、考えるところがない。 */
export const duet = (start, goal, cast, len) =>
  len > 2 && cast.some((a) => cast.some((b) => a !== b && same(walk(start, Array.from({ length: len }, (_, i) => (i % 2 ? b : a))), goal)));
export { IDS, VERB_IDS };
