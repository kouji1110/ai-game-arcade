/*
 * 館長になる: 貼り紙を貼った物にだけ、夜の客が、貼った順に1回ずつさわる。朝、部屋がほしい形になっていればよい。画面なし。
 * しくみは logic.js の act のまま。ここに新しい決まりは足さない。
 */
import { act, room } from './logic.js';

/** 朝の部屋を、貼り紙1枚ぶんの言葉で */
export const SAYS = {
  cat: { sleep: 'ねこが寝ている', up: 'ねこが床で起きている', vase: 'ねこがツボの中にいる', stand: 'ねこがツボの台の上にいる' },
  catwet: { '': 'ねこがかわいている', wet: 'ねこがぬれている' },
  vase: { ok: 'ツボが割れていない', broken: 'ツボが割れている' },
  pic: { ok: '絵がまっすぐ', tilt: '絵がかたむいている', down: '絵が床に下りている' },
  man: { in: '絵の人が、絵の中にいる', out: '絵の人が、部屋に出ている', melt: '絵の人が、とけている' },
  win: { shut: '窓が閉まっている', open: '窓が開いている' },
  fire: { on: 'ろうそくが、ついている', off: 'ろうそくが、消えている' },
  cards: { ok: '塔が立っている', down: '塔がくずれている' },
  ball: { tied: 'ふうせんがある', gone: '雨が降ったあと' },
};
/** 起きたことを、つながりで見せるときの言葉 */
export const DID = {
  press: 'ベルが鳴る', wake: 'ねこが起きる', tilt: '絵がかたむく', drop: '絵が落ちる', smash: 'ツボが割れる', open: '風が入る', cards: '塔がくずれる', pet: 'ねこをなでる', invase: 'ねこがツボに入る',
  blow: '暗くなる', leave: '絵の人が出る', pressby: '絵の人がボタンを押す', petby: '絵の人がねこをなでる', balloon: 'ふうせんが飛ぶ', rain: '雨が降る', wetcat: 'ねこがぬれる', melt: '絵の人がとける', catvase: 'ねこが出てくる',
};
const ALL = ['button', 'cards', 'cat', 'pic', 'vase', 'win', 'fire', 'ball'];
/** 館長の仕事。n 貼ってよい枚数（これより少なくては、できない）／ want 朝の部屋／ ask 頼みごと／ think 1回めのヒント（場所でなく、考えること）／ after 朝の日誌。記録は番号で残るので、足すのは後ろに */
export const JOBS = [
  { items: ['button', 'cat'], n: 1, want: { cat: 'up' }, ask: 'ねこを起こしたい。でも館長は、展示品にさわれない。', after: ['貼り紙を1枚貼っておいた。', '朝、ねこが起きていた。', 'あの人は、禁止されると、かならずさわる。使える。'] },
  { items: ['win', 'fire'], n: 2, want: { win: 'open', fire: 'on' }, ask: '空気を入れかえたい。ろうそくは、つけたままで。', think: '風で消えたろうそくに、もう1回さわると？', after: ['窓が開いている。ろうそくもついている。', '消した人が、つけなおしていったらしい。', 'まじめな人かもしれない。'] },
  { items: ['button', 'cat', 'vase'], n: 2, want: { cat: 'up', vase: 'ok' }, ask: 'ねこを起こしたい。ツボは割りたくない。', think: 'なでて起こされたねこは、どこへ行く？ そこから出すには？', after: ['ツボに入ったねこを、出してくれたらしい。', 'ツボは無事。', 'お礼を言いたいが、だれだか分からない。'] },
  { items: ['cat', 'vase', 'pic', 'fire'], n: 2, want: { man: 'out', cat: 'up' }, ask: '絵の人に、200年ぶりの散歩をさせたい。ねこもいっしょに。', think: '暗くなると、絵の人は何をする？ 明るいうちに、ねこは起こせる？', after: ['朝、2人で日なたにいた。', 'ねこの背中が、少し青い。'] },
  { items: ['win', 'pic', 'cat', 'vase'], n: 2, want: { pic: 'down', vase: 'ok' }, ask: '絵を下ろして、ほこりをはらいたい。ツボは割りたくない。', think: '絵が落ちる音は、どこにいるねこには聞こえない？', after: ['絵が落ちても、ねこは出てこなかった。', 'ツボの中は、静からしい。', '来年は、わたしも入ってみたい。'] },
  { items: ['win', 'cards', 'pic', 'cat', 'vase'], n: 3, want: { win: 'open', pic: 'down', cat: 'up', vase: 'ok' }, ask: '絵を下ろして、窓も開けて、ねこも起こしたい。ツボは割りたくない。', think: 'ねこに音を聞かせない場所がある。では、いつ出てきてもらう？', after: ['ぜんぶ、できている。', 'トランプの塔だけ、くずれていた。', '頼んでいなかった。わたしがわるい。'] },
  { items: ['button', 'cat', 'pic', 'vase', 'win', 'fire'], n: 3, want: { pic: 'down', vase: 'broken', man: 'out', cat: 'up', win: 'shut' }, ask: '探偵の友だちが来る。密室事件にしておきたい。', think: '窓は、2回さわられるとどうなる？ そのとき、絵は？', after: ['「窓は閉まっている。だれも入れない」と、友だち。', '「犯人は、この中にいる」', 'ねこと絵の人が、目をそらした。'] },
  { items: ALL, n: 3, want: { man: 'melt', cat: 'vase', catwet: '', win: 'open' }, ask: '絵の人を、丸洗いしたい。ねこはぬらさず、窓を開けてかわかす。', think: '雨は、どこにいるねこをぬらさない？ 雨のあとで、することは？', after: ['よく落ちている。人も。', '窓の風で、昼にはかわいた。', 'えりが、前より白い。'] },
  { items: ALL, n: 5, want: { pic: 'down', man: 'melt', cat: 'up', catwet: 'wet', vase: 'ok' }, ask: '年末の大そうじ。絵を下ろし、絵の人もねこも洗う。ツボは割らない。', think: 'ねこは、いつツボの中にいて、いつ外にいればいい？ 雨は、何枚め？', after: ['大そうじが終わった。わたしは、1つもさわっていない。', '残った紙を1枚、自分のいすに貼った。', '「館長を休ませないでください」'] },
  { items: ALL, n: 4, want: { ball: 'gone', cat: 'up', catwet: '', vase: 'broken', pic: 'ok', win: 'shut' }, ask: '探偵の友だちが、また来る。雨の夜の事件にしたい。ねこだけは、ぬらさない。', think: 'ツボは、ねこの雨やどりになる。では、雨とツボ、どちらを先に？', after: ['「部屋じゅう雨なのに、ねこだけかわいている」と、友だち。', '「犯人は、かさを持っていた」', 'ツボのかけらは、足もとにあった。言わなかった。'] },
];
/** 自分で朝を作るとき。いちばん多くて5枚 */
export const FREE = { items: ALL, n: 5 };

export const run = (items, plan) => plan.reduce((s, k) => act(s, k).s, room(items));
export const met = (s, want) => Object.entries(want).every(([k, v]) => s[k] === v);
/** ならべた plan のあとに何を足せば、合わせて n 枚までで朝がそうなるか。いちばん短いもの。できなければ null */
export function finish(items, want, n, plan = []) {
  const s0 = run(items, plan);
  if (met(s0, want)) return [];
  const seen = new Set([Object.values(s0).join()]);
  let now = [{ s: s0, way: [] }];
  for (let i = plan.length; i < n; i += 1) {
    const next = [];
    for (const q of now)
      for (const k of items) {
        const { s } = act(q.s, k);
        const way = [...q.way, k];
        if (met(s, want)) return way;
        const name = Object.values(s).join();
        if (seen.has(name)) continue;
        seen.add(name);
        next.push({ s, way });
      }
    now = next;
  }
  return null;
}
/** 作った朝を、友だちへの頼みに: はじめと変わった所だけを貼り紙にし、want は部屋の全部 */
export function asked(plan) {
  const before = room(FREE.items);
  const s = run(FREE.items, plan);
  const shows = Object.keys(SAYS).filter((k) => s[k] !== before[k] && !(k === 'cat' && s.catwet && s.cat === 'up'));
  return { items: FREE.items, n: plan.length, want: Object.fromEntries(Object.keys(SAYS).map((k) => [k, s[k]])), shows };
}

/* ---- リンク。貼った順が見えないように、1字ずつずらす ---- */
export const HASH = '#sawaranai-asa=';
const ABC = 'bcdfghjkmnpqrstvwxyz23456789';
const SLOTS = FREE.n;
export function toHash(plan) {
  const seq = Array.from({ length: SLOTS }, (_, i) => (plan[i] ? ALL.indexOf(plan[i]) + 1 : 0));
  const sum = seq.reduce((a, v, i) => a + v * (i * 2 + 3), 5) % ABC.length;
  let last = sum;
  return HASH + ABC[sum] + seq.map((v, i) => ABC[(last = (last * 3 + v + i * 5) % ABC.length)]).join('');
}
export function fromHash(hash) {
  const h = String(hash ?? '');
  if (!h.startsWith(HASH)) return null;
  const code = [...h.slice(HASH.length)].map((c) => ABC.indexOf(c));
  if (code.length !== SLOTS + 1 || code.includes(-1)) return null;
  const seq = code.slice(1).map((v, i) => (((v - code[i] * 3 - i * 5) % ABC.length) + ABC.length * 1) % ABC.length);
  const n = seq.indexOf(0) < 0 ? SLOTS : seq.indexOf(0);
  if (!n || seq.some((v, i) => v > ALL.length || (i >= n && v))) return null;
  const plan = seq.slice(0, n).map((v) => ALL[v - 1]);
  return toHash(plan) === h ? plan : null;
}
