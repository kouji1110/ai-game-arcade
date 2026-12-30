/*
 * ロープの週。画面なし。
 * 夜に手でさわった物には、朝、館長がロープを張る。その週は、もう手ではさわれない（音や風なら、とどく）。
 * だから「この禁止を何でやぶるか」を、先の夜の貼り紙まで見て決める。部屋のしくみは logic.js のまま、ロープだけの決まりは足さない。
 */
import { IDS, act, room } from './logic.js';

const EVERY = ['button', 'cards', 'cat', 'pic', 'vase', 'win', 'fire', 'ball'];
/**
 * 週ごとの部屋と、夜ごとの貼り紙。どの週も、さわる物の分けかたは1つか2つだけ（tests/sawaranaide-rope.test.ts）。番号で覚えるので、出したあとは並べかえない。
 * kept: 館長が片づけない週。割れたツボも起きたねこも、つぎの夜へそのまま残る。think はその夜のはじめのヒント
 */
export const WEEKS = [
  { items: ['button', 'cat', 'vase'], nights: [['wake'], ['press', 'pet', 'invase']] },
  { items: ['win', 'cards', 'button', 'cat', 'vase'], nights: [['wake', 'cards'], ['smash'], ['smash', 'open']] },
  { items: ['button', 'cat', 'pic', 'vase', 'win', 'fire'], nights: [['wake'], ['drop', 'open', 'catvase'], ['drop', 'smash', 'pressby']] },
  { items: ['button', 'cat', 'pic', 'vase', 'win'], nights: [['drop'], ['open'], ['smash']], kept: true, think: ['今夜ツボが割れると、3日めに割る物がない', '', ''] },
  { items: ['cards', 'cat', 'pic', 'vase', 'fire', 'ball'], nights: [['cards', 'leave', 'petby'], ['drop', 'melt'], ['catvase']], kept: true, think: ['ふうせんは、絵の人をぬらす夜にいる', '絵の人は、もう外にいる', ''] },
  { items: ['button', 'cat', 'pic', 'vase', 'win', 'fire'], nights: [['tilt', 'invase', 'catvase'], ['press', 'drop'], ['press'], ['leave']], kept: true, think: ['絵を落とすのは、あした', 'ボタンは、あしたにとっておく', '', '絵の人は、明かりがつくと絵に帰る'] },
  { items: EVERY, nights: [['smash', 'cards'], ['rain', 'wetcat'], ['press', 'blow'], ['press', 'wake', 'tilt'], ['open', 'pet', 'invase']] },
];
/** 8本のロープを張った、さいごの夜 */
export const FINALE = EVERY;

/** 先の夜の貼り紙を、短く */
export const SHORT = {
  press: 'ボタンを押す', wake: 'ねこを起こす', tilt: '絵をかたむける', drop: '絵を落とす', smash: 'ツボを割る', open: '窓を開ける', cards: '塔をくずす', pet: 'ねこをなでる', invase: 'ねこをツボに入れる',
  blow: 'ろうそくを消す', leave: '絵の人を出す', pressby: '絵の人がボタンを押す', petby: '絵の人がねこをなでる', balloon: 'ふうせんをはなす', rain: '雨を降らせる', wetcat: 'ねこをぬらす', melt: '絵の人をぬらす', catvase: 'ねこの入ったツボを割る',
};

const used = new Map();
/** この部屋で、さわる物の組 → やぶれる禁止の組。物は items の番号、禁止は IDS の番号のビット */
function reach(items) {
  const name = items.join();
  if (used.has(name)) return used.get(name);
  const out = new Map();
  const seen = new Set();
  let now = [{ s: room(items), u: 0, t: 0 }];
  while (now.length) {
    const next = [];
    for (const q of now)
      for (const k of [...items, 'man']) {
        if (k === 'man' && q.s.man !== 'out') continue;
        const r = act(q.s, k);
        const u = k === 'man' ? q.u : q.u | (1 << items.indexOf(k));
        const t = r.log.reduce((a, e) => a | (1 << IDS.indexOf(e.id)), q.t);
        const key = `${Object.values(r.s).join()}|${u}|${t}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (!out.has(u)) out.set(u, new Set());
        out.get(u).add(t);
        next.push({ s: r.s, u, t });
      }
    now = next;
  }
  used.set(name, out);
  return out;
}
/** 貼り紙 signs を全部やぶれる、むだのない物の組 */
export function ways(items, signs) {
  const m = signs.reduce((a, id) => a | (1 << IDS.indexOf(id)), 0);
  const can = [...reach(items)].filter(([, ts]) => [...ts].some((t) => (t & m) === m)).map(([u]) => u);
  return can.filter((u) => !can.some((o) => o !== u && (o & u) === o)).map((u) => items.filter((_, i) => u & (1 << i)));
}
/** 部屋 s から、left を全部やぶって終わる夜の、ぜんぶの終わりかた（終わりの部屋と、さわった物のちがうものだけ。way はいちばん短いさわりかた） */
function endings(items, s0, left, roped) {
  const ends = new Map();
  const seen = new Set();
  let now = [{ s: s0, left, used: [], way: [] }];
  while (now.length) {
    const next = [];
    for (const q of now)
      for (const k of [...items, 'man']) {
        if (k === 'man' ? q.s.man !== 'out' : roped.includes(k)) continue;
        const r = act(q.s, k);
        const rest = q.left.filter((id) => !r.log.some((e) => e.id === id));
        const touched = k === 'man' || q.used.includes(k) ? q.used : items.filter((i) => i === k || q.used.includes(i));
        const key = `${Object.values(r.s).join()}|${touched.join()}|${rest.join()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const at = { s: r.s, left: rest, used: touched, way: [...q.way, k] };
        if (rest.length) next.push(at);
        else ends.set(key, at);
      }
    now = next;
  }
  return [...ends.values()];
}
/** 片づけない週: いまの部屋から終わりまで行ける道。used は夜ごとのさわった物、way は今夜のさわりかた */
export function routes(week, day, roped, s, left = week.nights[day]) {
  let now = endings(week.items, s, left, roped).map((e) => ({ s: e.s, used: [e.used], way: e.way }));
  for (let d = day + 1; d < week.nights.length; d += 1) {
    const seen = new Map();
    for (const q of now)
      for (const e of endings(week.items, q.s, week.nights[d], [...roped, ...q.used.flat()])) {
        const used = [...q.used, e.used];
        const key = `${Object.values(e.s).join()}|${used.join('/')}`;
        if (!seen.has(key)) seen.set(key, { s: e.s, used, way: q.way });
      }
    now = [...seen.values()];
  }
  return now;
}
/** 夜ごとにさわった順（ways）から、いまの夜のはじめの部屋を作る */
export const morning = ({ items, kept }, done) => (kept ? done.flat() : []).reduce((s, k) => act(s, k).s, room(items));
/** day の夜から先を、ロープ roped のまま終わりまで行ける分けかた、ぜんぶ */
export function plans(week, day = 0, roped = [], s = room(week.items)) {
  if (week.kept) return [...new Map(routes(week, day, roped, s).map((r) => [r.used.join('/'), r.used])).values()];
  const { items, nights } = week;
  if (day === nights.length) return [[]];
  return ways(items, nights[day])
    .filter((w) => !w.some((k) => roped.includes(k)))
    .flatMap((w) => plans(week, day + 1, [...roped, ...w]).map((rest) => [w, ...rest]));
}
/** ヒント: 今夜も使えるのに、先の夜にとっておかないといけない物 */
export function spare(week, day, roped) {
  const all = plans(week, day, roped);
  if (!all.length) return null;
  const tonight = new Set(ways(week.items, week.nights[day]).flat().filter((k) => !roped.includes(k)));
  for (let i = 1; i < all[0].length; i += 1) for (const k of all[0][i]) if (tonight.has(k) && all.every((p) => p[i].includes(k))) return { k, day: day + i };
  return null;
}

/** ロープを張った朝の、館長の日誌。週ごとに、つぎの文へ */
export const ROPED = {
  button: ['ボタンにロープを張った。押せなければ、鳴らない。', 'ボタンにロープを張った。ためしに、1回だけ押してみた。', 'ボタンにロープを張った。ベルは、ロープを見ていない。'],
  cat: ['ねこにロープを張った。ねこは、下をくぐって出入りしている。', 'ねこにロープを張った。ロープのほうに、じゃれている。', 'ねこにロープを張った。朝ごはんは、ロープごしに出す。'],
  vase: ['ツボにロープを張った。のりでなおすのは、もうたくさんだ。', 'ツボにロープを張った。割れ目のほうを、かべに向けた。', 'ツボにロープを張った。もう、のりのほうが多い。'],
  pic: ['絵にロープを張った。絵の人が、じゃまそうな顔をしている。', '絵にロープを張った。絵の人が、ロープを見ている。', '絵にロープを張った。まがっていたので、なおしてから張った。'],
  win: ['窓にロープを張った。朝の空気は、あきらめる。', '窓にロープを張った。外から見ると、おりのようだ。', '窓にロープを張った。その前に、少しだけ開けた。'],
  fire: ['ろうそくにロープを張った。火をつけるときは、わたしがまたぐ。', 'ろうそくにロープを張った。ロープが少し、こげた。', 'ろうそくにロープを張った。火は、わたしが消して、わたしがつけた。'],
  cards: ['塔にロープを張った。ひじが当たって、また3日かかった。', '塔にロープを張った。そっと張った。', '塔にロープを張った。1枚あまっていたので、のせてみた。'],
  ball: ['ふうせんにロープを張った。目をはなすと、ロープごと浮いている。', 'ふうせんにロープを張った。ふくらませなおすのに、朝までかかった。', 'ふうせんにロープを張った。引っぱって、何度もたしかめた。'],
};
/** 片づけない週の朝 */
export const KEPT = {
  button: 'ボタンにロープを張った。腰が痛いので、ひざをついて張った。',
  cat: 'ねこの寝床にロープを張った。ねこは、いなかった。',
  vase: 'かけらにロープを張った。ふまないように。',
  pic: '絵にロープを張った。なおすのは、腰がなおってから。',
  win: '窓にロープを張った。寒い。',
  fire: 'ろうそくにロープを張った。暗いので、手さぐりで張った。',
  cards: 'トランプにロープを張った。1枚ふんだ。',
  ball: 'ふうせんにロープを張った。ふうせんは、もうない。',
};
export const SUNDAY = [
  ['日曜はそうじをするので、ロープをぜんぶはずす。', '来週は、もう1晩ふやしてみよう。'],
  ['窓だけは、さいごまで残しておいたらしい。', 'わたしなら、まっさきに開ける。'],
  ['そうじのたびに、ロープを何本もはずしていたら、腰が痛い。', '来週は、片づけを休む。落ちた物も割れた物も、そのままにしておく。'],
  ['ツボが、3日めまで割れずにいた。', 'だれかが、わざと守っていたようだ。'],
  ['絵の人が、水たまりになっていた。', '腰が痛いので、またいで帰った。'],
  ['腰がなおった。', '来週は、毎朝きちんと片づける。ロープも、ありったけ出す。'],
  ['ぜんぶの物に、ロープを張った。来週は、日曜もはずさない。', 'ロープには、だれもさわらないでほしい。'],
];
export const LAST_DIARY = ['ロープが、ぜんぶ落ちていた。', '張って、はずして、また張って。', 'かぞえてみたら、この美術館でいちばんさわっていたのは、わたしだった。'];
