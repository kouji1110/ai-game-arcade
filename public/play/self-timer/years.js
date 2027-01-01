/*
 * 4年に1枚: 家の前で、しんせきがそろう日の写真を7枚。撮りなおしはない。
 * 前の写真でくずれていた人は、つぎの写真では、くずれない（calm）。だから「だれをくずれたままにするか」が、つぎの10秒を変える。
 * 画面のことは何も知らない。人は who で見分ける（番号は写真ごとに変わる）。
 */
import { begin } from './logic.js';

/** 弟の子ども。弟が6さいのときと、同じ服 */
const SON = { hair: 'spike', col: '#6b3a24', top: '#f7c948', marks: 'spots' };
/** @type {any[]} */
export const YEARS = [
  {
    me: { x: 0.95, z: 4.3 }, ages: [66, 6], next: '4年後は、ねこも来る',
    people: [
      { kind: 'sleep', who: 'じいちゃん', x: -0.95, z: 3.8, sit: true, at: 2.2, hold: 6.5 },
      { kind: 'still', who: 'お母さん', x: -0.3, z: 4.5 },
      { kind: 'face', who: '弟', x: 0.25, z: 3.7, tall: 1.05, at: 3, hold: 4.5 },
    ],
  },
  {
    me: { x: -1.35, z: 4.4 }, ages: [70, 10], next: '4年後は、ばあちゃんが来ない',
    people: [
      { kind: 'sleep', who: 'じいちゃん', x: -0.75, z: 3.7, sit: true, at: 2, hold: 3 },
      { kind: 'sleep', who: 'ばあちゃん', x: 1.15, z: 3.7, sit: true, at: 2.6, hold: 2 },
      { kind: 'face', who: '弟', x: 0.45, z: 4.4, tall: 1.28, at: 2.4, hold: 2.5 },
      { kind: 'cat', who: 'ねこ', x: 0.15, z: 3.4, at: 1.6, hold: 2.5, to: { x: 1, z: 2.3 } },
    ],
  },
  {
    me: { x: 1.5, z: 4.5 }, ages: [74, 14], next: '4年後は、ねこは来ない。おばさんが2人来る', gusts: [6],
    people: [
      { kind: 'phone', who: '弟', x: 0.75, z: 4.5, tall: 1.5, dress: { top: '#2b2d40', low: '#2b2d40', extra: 'tie', two: '#2b2d40', marks: '' }, pings: [2, 7] },
      { kind: 'phone', who: 'いとこ', x: -1.45, z: 4.5, pings: [3, 7] },
      { kind: 'sleep', who: 'じいちゃん', x: -0.75, z: 3.6, sit: true, at: 1.8, hold: 4 },
      { kind: 'cat', who: 'ねこ', x: 0.3, z: 3.4, at: 2, hold: 3.5, to: { x: 1, z: 2.3 } },
      { kind: 'hat', who: 'お父さん', x: -0.15, z: 4.5, gusts: [6], to: { x: -0.7, z: 2.6 } },
    ],
  },
  {
    me: { x: 0.35, z: 4.7 }, ages: [78, 18], next: '4年後は、いとこが来ない', 
    people: [
      { kind: 'chat', who: '赤いおばさん', x: -0.45, z: 4.7, with: 1, at: 1.2, hold: 3 },
      { kind: 'chat', who: '青いおばさん', x: 1.15, z: 4.7, with: 0, at: 1.2, hold: 3 },
      { kind: 'sleep', who: '弟', x: -1.35, z: 4.5, tall: 1.68, dress: { top: '#5c8a4a', extra: 'scarf', two: '#f0e6cf', marks: '' }, at: 1.8, hold: 2.5 },
      { kind: 'phone', who: 'いとこ', x: 1.3, z: 3.8, pings: [2, 8] },
      { kind: 'sleep', who: 'じいちゃん', x: -0.7, z: 3.6, sit: true, at: 1.6, hold: 3 },
      { kind: 'sleep', who: 'ばあちゃん', x: 0.3, z: 3.6, sit: true, at: 2.6, hold: 3 },
    ],
  },
  {
    me: { x: 1.4, z: 4.6 }, ages: [82, 22], next: '4年後は、赤ちゃんが来る。お父さんは来ない', gusts: [3, 7],
    people: [
      { kind: 'hat', who: 'お父さん', x: -1.5, z: 4.6, gusts: [3, 7], to: { x: -1, z: 2.7 } },
      { kind: 'phone', who: '弟', x: -0.7, z: 4.6, tall: 1.7, dress: { top: '#3c4663', low: '#343849', extra: 'tie', two: '#2f9fd0', marks: '' }, pings: [2, 5] },
      { kind: 'sleep', who: 'じいちゃん', x: -0.5, z: 3.6, sit: true, at: 1.4, hold: 3 },
      { kind: 'sleep', who: 'ばあちゃん', x: 0.55, z: 3.6, sit: true, at: 2.2, hold: 4 },
      { kind: 'dog', who: '犬', x: 0.6, z: 2.6, off: 0.42 },
    ],
  },
  {
    me: { x: -0.4, z: 4.7 }, ages: [86, 26], next: '4年後は、じいちゃんがシャッターを押す',
    people: [
      { kind: 'chat', who: '赤いおばさん', x: -1.2, z: 4.7, with: 1, at: 1, hold: 3.5 },
      { kind: 'chat', who: '青いおばさん', x: 0.4, z: 4.7, with: 0, at: 1, hold: 3.5 },
      { kind: 'sleep', who: '弟', x: 1.3, z: 4.6, tall: 1.7, dress: { top: '#2f9fd0', extra: 'coat', marks: 'beard' }, at: 1.6, hold: 2.5 },
      { kind: 'baby', who: '赤ちゃん', x: 0.45, z: 3.5, at: 1.6, hold: 3 },
      { kind: 'sleep', who: 'じいちゃん', x: -0.65, z: 3.6, sit: true, at: 1.2, hold: 2 },
      { kind: 'cat', who: 'ねこ', x: 1.1, z: 3.4, at: 2.4, hold: 3.5, to: { x: 1, z: 2.2 } },
    ],
  },
  {
    me: { x: -0.95, z: 3.9 }, ages: [90, 30], next: '', speed: 1.9, by: { who: 'じいちゃん' },
    people: [
      { kind: 'sleep', who: 'わたし', x: 0.25, z: 4.5, at: 2, hold: 2 },
      { kind: 'face', who: '弟の子', x: 0.35, z: 3.5, tall: 1.05, dress: SON, at: 2.4, hold: 2.5 },
      { kind: 'sleep', who: 'ばあちゃん', x: -0.3, z: 3.8, sit: true, at: 3, hold: 3 },
      { kind: 'phone', who: '弟', x: 1, z: 4.5, tall: 1.7, dress: { top: '#2f9fd0', extra: 'coat', marks: 'beard' }, pings: [2, 7] },
    ],
  },
];

/** 前の写真でくずれていた人（last: who の列。「わたし」もある）をふまえた、n 枚めの場面 */
export function yearOf(n, last = []) {
  const y = YEARS[n];
  const over = (who) => last.includes(who);
  const people = y.people.map((p) => {
    if (!over(p.who) && !(p.kind === 'chat' && over(y.people[p.with].who))) return p;
    if (p.kind === 'hat') return { ...p, kind: 'still', calm: 'hat' };
    if (p.kind === 'dog' || p.kind === 'still') return p;
    const { at, hold, ...rest } = p;
    return { ...rest, pings: [], calm: p.kind };
  });
  return { id: `y${n}`, name: `${n + 1}枚め`, bg: 'genkan', age: n, ...y, people, speed: y.speed ?? (over('わたし') ? 3.1 : undefined) };
}
/** くずれて写った人の名前。シャッターを押した人が間に合わなければ、その人も */
export const lostOf = (g) => [...g.shot.people.filter((p) => !p.ok).map((p) => g.all[p.i].p.who), ...(g.shot.me ? [] : [g.st.by?.who ?? 'わたし'])];
export const beginYear = (n, last) => begin(yearOf(n, last));
/** 1枚に写るはずの人の数 */
export const headsOf = (n) => YEARS[n].people.length + 1;
export const HEADS = YEARS.reduce((s, _, n) => s + headsOf(n), 0);

/** 写真の下の1行。くずれて写った人（または、間に合わなかった人）の話。all は全員そろったとき */
const LINES = [
  { じいちゃん: 'じいちゃんは「起きていた」と言いはって、写真を自分の部屋にかざった。', 弟: '弟は、この顔のまま小学校に上がった。', わたし: 'わたしがいない。お母さんが、写真のうらに わたしの絵をかいた。', お母さん: 'お母さんは、わたしのうしろにいる。', all: '全員、ちゃんと写った。お母さんは「よその家みたい」と言った。' },
  { じいちゃん: 'じいちゃんは「目をつぶって考えていた」と言った。晩ごはんのことだった。', ばあちゃん: 'ばあちゃんは「じいちゃんの寝顔がうつった」と言う。', 弟: '弟の変な顔は、6さいのときと左右が逆になった。', ねこ: 'ねこの分だけ、写真を1枚多く焼いた。ねこはその上で寝ている。', わたし: 'わたしは間に合わなかった。つぎの写真まで4年間、言われた。', all: 'ねこまで前を見ている。お母さんは、写真屋さんに「本物ですか」と聞かれた。' },
  { 弟: '弟に電話をかけたのは、いとこだった。', いとこ: 'いとこに電話をかけたのは、弟だった。', じいちゃん: 'じいちゃんは「電話がないと、ひまで寝てしまう」と言った。', ねこ: 'ねこの場所は、あいたまま。お父さんが、あとからペンでかいた。犬に見える。', お父さん: 'お父さんのぼうしは、3軒先のかかしがかぶっていた。似合うので、あげた。', わたし: 'わたしの場所が、ちょうど1人分あいている。お客さんに、いつも聞かれる。', all: '風も電話も、写っていない。言わないと、だれも信じない。' },
  { 赤いおばさん: 'おばさんたちの話は、つぎの写真までに終わらなかった。', 青いおばさん: 'おばさんたちの話は、つぎの写真までに終わらなかった。', 弟: '弟は受験生。立ったまま寝られるようになっていた。', いとこ: 'いとこは電話に「いま写真とってる」と打っていた。', じいちゃん: 'じいちゃんの頭が、ばあちゃんの肩にあと3センチ。', ばあちゃん: 'ばあちゃんは、じいちゃんを起こしに来て寝た。', わたし: 'この年のわたしの写真は、これ1枚。写っていない。', all: 'おばさん2人が、だまって写っている。近所の人が見に来た。' },
  { お父さん: 'お父さんは、ぼうしを追いかけて友だちが1人できた。', 弟: '弟は「仕事の電話」と言った。画面には、犬がいた。', じいちゃん: 'じいちゃんは寝たまま、いちばんいい顔で写った。', ばあちゃん: 'ばあちゃんの寝顔を、じいちゃんが財布に入れた。', 犬: '犬は、わたしを迎えに行くところだった。', わたし: 'わたしの場所には、犬のしっぽだけが向いている。', all: '犬が来た年だけ、みんな行儀がいい。' },
  { 赤いおばさん: 'おばさんたちの話に、赤ちゃんがうなずいている。', 青いおばさん: 'おばさんたちの話に、赤ちゃんがうなずいている。', 弟: '弟は父親になって、2時間しか寝ていなかった。', 赤ちゃん: '赤ちゃんは、家族よりカメラが好きだった。', じいちゃん: 'じいちゃんと赤ちゃんは、1日に寝る時間が同じになった。', ねこ: '2ひきめのねこも、1ぴきめと同じほうへ歩いていった。', わたし: 'わたしは、また間に合わなかった。じいちゃんが「つぎは、わしが押す」と言った。', all: '全員そろった。じいちゃんが「つぎは、わしが押す」と言った。' },
  { わたし: 'わたしは寝ていた。24年、走っていたので。', 弟の子: '弟の子の変な顔は、弟が6さいのときと同じ。', 弟: '弟は電話で、子どもの変な顔を撮っていた。', ばあちゃん: 'ばあちゃんは、じいちゃんが走るのを見て、安心して寝た。', じいちゃん: 'じいちゃんは間に合わなかった。「もう1枚」と言った。', all: '全員、写った。じいちゃんは「こんなに忙しかったのか」と言って、すわって寝た。' },
];
export const lineOf = (n, lost) => LINES[n][lost[0] ?? 'all'];
/** くずれた人が、つぎの写真でどうなるか。来ない人と、もともとくずれない人のことも言う */
export function effect(n, lost) {
  const y = YEARS[n + 1];
  if (!y) return '';
  const sorry = [];
  const away = [];
  for (const who of lost) {
    // つぎの写真で走る じいちゃんと、大きくなって別の名前で写る赤ちゃんは、言わない
    if ((who === 'わたし' && !y.by) || who === y.by?.who || who === '赤ちゃん') continue;
    const p = y.people.find((q) => q.who === who);
    if (!p) away.push(who);
    else if (!['still', 'dog'].includes(p.kind)) sorry.push(who);
  }
  return [
    sorry.length ? `${sorry.join('・')}は、こりたので つぎはくずれない` : '',
    away.length ? `${away.join('・')}は、つぎの写真に来ない` : '',
    lost.includes('わたし') && !y.by ? 'わたしは、つぎは速く走る' : '',
  ].filter(Boolean).join('\n');
}
/** 7枚ぜんぶの下の1行。all: 写真ごとの、くずれた人の列 */
export function summary(all) {
  const count = new Map();
  for (const who of all.flat()) count.set(who, (count.get(who) ?? 0) + 1);
  const [who, times] = [...count].sort((p, q) => q[1] - p[1])[0] ?? [];
  if (!who) return 'だれも、1回もくずれなかった。ほかの家の写真かもしれない。';
  if (times < 2) return 'くずれたのは、みんな1回ずつ。';
  if (who === 'わたし') return `わたしは、${times}枚でちゃんと写っていない。撮ったのは、ほとんどわたし。`;
  return `いちばんくずれたのは${who}。${times}枚。`;
}
