import { K, copy, goal, grab, lengthOf, make, mod, pull, tipNear, TURN, usable } from './roll.js';
/*
 * 「家に1本」: 1本のテープを、あなたと家族がかわりばんこに使う1日。
 * どんな形で返ってくるかは、使う人のくせと、あなたがどう置いたか（how）だけで決まる。くじはない。
 * how = 'all'（はば全部を折る）、'half'（左の半分だけ折る）、'none'（折らない）
 */
export const HOWS = ['all', 'half', 'none'];

/** くせ。lines = [折ったとき, 片がわだけのとき, 折らないとき] */
export const FAMILY = {
  otouto: {
    who: '弟', item: 'hon', need: 4, thing: '本をなおす',
    kuse: '持ちあがっているものは、ちぎれるまで引く。見つからないと3秒であきる。',
    lines: ['びーーーーーっ！', 'びーっ！ あ、もう切れた。', 'ない。のりでいいや。'],
    ends: ['本がテープでぐるぐる巻きになった', '本がなおった', '本がのりでひらかなくなった'],
  },
  baba: {
    who: 'ばあちゃん', item: 'hako', need: 8, thing: '箱をとじる',
    kuse: '見えないと、さがさない。箱が重いので、細いテープだとひらく。使ったら、かならず折る。',
    lines: ['まあ、折ってあるよ。気がきくねえ。', 'おや、半分だけかい。これで足りるかねえ。', '見えないねえ。ひもにしようかね。'],
    ends: ['箱がきちんととじた', '箱が夜中にひらいた', '箱がひもでしばられて、だれもほどけない'],
  },
  neko: {
    who: 'ねこ', item: 'tsutsumi', need: 0, thing: 'とくに用事はない',
    kuse: 'ひらひらするものは、かむ。何もないと、つめをとぐ。',
    lines: ['（ひらひらしている。かんだ）', '（ひらひらしている。引きずって走った）', '（つめをといだ。ばりばりばり）'],
    ends: ['ねこがまんぞくした', 'ねこがまんぞくした', 'ねこのつめがとがった'],
  },
  chichi: {
    who: '父', item: 'koyomi', need: 7, thing: 'カレンダーをはる',
    kuse: '横にぐいっと引いて切る。ただし、めくれかけを見ると、まっすぐ直してから使う。',
    lines: ['こうやって切るんだ、こう。', 'だれだ、半分めくれてるぞ。直しといてやる。', 'どこだ。ここか。ここか。……ここか。'],
    ends: ['カレンダーがついた', 'カレンダーがきれいについた', 'カレンダーがついた。ななめに'],
  },
  haha: {
    who: '母', item: 'tsutsumi', need: 9, thing: 'おみやげを包む',
    kuse: 'はしは一目で見つける。でも起こすのはいつも右の半分だけ。',
    lines: ['あら、起こしてある。じゃあ、まっすぐね。', '左が起きてる。じゃあ右も起こして、と。', 'ほら、ここにあるじゃない。'],
    ends: ['おみやげがきれいに包めた', 'おみやげがきれいに包めた', 'おみやげが包めた'],
  },
  ani: {
    who: '兄', item: 'danboru', need: 9, thing: '荷物を送る',
    kuse: 'いそいでいるので、さがさない。細いテープだと、箱の底がぬける。',
    lines: ['助かる！ じゃ！', 'ほそっ。まあいいや、じゃ！', 'ない！ ガムでとめる！'],
    ends: ['荷物が出ていった', '荷物の底が駅でぬけた', '荷物がガムでとめられた'],
  },
  buchou: {
    who: '部長（カメ）', item: 'hari', need: 6, thing: 'お知らせをはる',
    kuse: 'ていねいで、かならず折って返す。見つからないと、見つかるまで待つ。',
    lines: ['では、ゆっくり。……ゆっくり。', '半分ですね。では、半分だけ。', '待ちます。見つかるまで。'],
    ends: ['お知らせがはれた', 'お知らせがはれた', 'お知らせを持ったまま、まだ待っている'],
  },
  jiji: {
    who: 'じいちゃん', item: 'rajio', need: 4, thing: 'ラジオをなおす',
    kuse: '新しい所はもったいなくて使わない。取りのこされた所から使って、そろえて返す。',
    lines: ['折ることはない。はしは見りゃ分かる。', '半分だけ折るやつがあるか。', 'どれ、のこりもんから使うか。'],
    ends: ['ラジオが鳴った', 'ラジオが鳴った', 'ラジオが鳴った'],
  },
};
/** はじめの3日は決まっている。そのあとは毎回ちがう4人 */
export const DAYS = [
  ['otouto', 'baba', 'neko', 'chichi'],
  ['haha', 'ani', 'jiji', 'otouto'],
  ['neko', 'buchou', 'chichi', 'ani'],
];
export function castOf(day, random = Math.random) {
  if (DAYS[day]) return DAYS[day];
  const all = Object.keys(FAMILY);
  const out = [];
  while (out.length < 4) out.push(all.splice(Math.floor(random() * all.length), 1)[0]);
  return out;
}

/** さけやすさ。あなたの番は、すこしさけにくい（ここで考えたいのは、置きかたなので） */
export const [MINE, THEIRS] = [0.55, 0.8];
export const fresh = (long = 200) => make(() => 5, { soft: THEIRS, long: long + 5 });
/** はばいっぱいで、あと何 cm あるか */
export const leftOf = (r) => Math.max(0, r.long - Math.max(...r.e));

/** あなたの置きかた。span = さいごに切った所 */
export function put(r, span, how) {
  r.lift.fill(0);
  r.fold = null;
  if (how === 'none' || !span || span[1] - span[0] < 3) return r;
  r.fold = how === 'all' ? [...span] : [span[0], Math.ceil((span[0] + span[1]) / 2)];
  return r;
}

/** 何をどう引くか。[{ a, b, cm, steer, speed }]。cm = いくつまで、until = 'join'（はばがそろうまで） */
export function plan(id, r, span) {
  const how = !r.fold ? 'none' : r.fold[1] - r.fold[0] > (span[1] - span[0]) * 0.75 ? 'all' : 'half';
  const [a, b] = r.fold ?? span;
  const mid = Math.floor((span[0] + span[1]) / 2);
  const at = { a, b, steer: 0, speed: 10 };
  const all = { ...at, a: span[0], b: span[1] };
  const P = {
    otouto: { all: [{ ...at, cm: 80, speed: 39 }], half: [{ ...at, cm: 80, speed: 39 }] },
    baba: { all: [{ ...at, cm: 8, speed: 5 }], half: [{ ...at, cm: 8, speed: 5 }] },
    neko: { all: [{ ...at, cm: 5, steer: 1, speed: 20 }], half: [{ ...at, cm: 24, speed: 30 }], marks: { none: 11 } },
    chichi: { all: [{ ...at, cm: 9, steer: 0.95, speed: 16 }], half: [{ ...all, cm: 8 }], none: [{ ...all, b: span[0] + Math.ceil((span[1] - span[0]) * 0.7), cm: 8, steer: -0.4 }], marks: { none: 6 } },
    haha: { all: [{ ...at, cm: 10 }], half: [{ ...all, cm: 10 }], none: [{ ...all, a: mid, cm: 10 }] },
    ani: { all: [{ ...at, cm: 10, speed: 35 }], half: [{ ...at, cm: 10, speed: 35 }] },
    buchou: { all: [{ ...at, cm: 6, speed: 2 }], half: [{ ...at, cm: 6, speed: 2 }] },
    jiji: Object.fromEntries(HOWS.map((h) => [h, [{ rest: true, steer: 0, speed: 7, cm: 60, until: 5 }]])),
  }[id];
  return { how, pulls: P[how] ?? [], marks: P.marks?.[how] ?? 0, folds: how !== 'none' && (id === 'baba' || id === 'buchou') };
}
/** つめのあと。場所はいつも同じ */
export function claw(r, n) {
  for (let i = 0; i < n; i++) {
    const a = (i * 11) % 22;
    const k = a + 9;
    r.marks.push({ p: r.e[k] + mod(3 + i * (TURN / n) * 0.93), a, b: a + 14 + ((i * 5) % 5) });
  }
}
/** 1回ぶん引きはじめる。じいちゃんは、いちばん取りのこされた所から */
export function hold(r, p) {
  let { a, b } = p;
  if (p.rest) {
    const low = goal(r);
    a = r.e.findIndex((e) => Math.abs(e - low) <= 0.5);
    b = a;
    while (b < K && Math.abs(r.e[b] - low) <= 0.5) b++;
  }
  for (let k = a; k < b; k++) r.lift[k] = 1;
  return grab(tipNear(r, (a + b) / 2));
}
/** はさみで切りそろえる。のこりは TRIM だけへる */
export const TRIM = 5;
export function even(r) {
  const to = Math.max(...r.e) + TRIM;
  Object.assign(r, { e: r.e.map(() => to), fold: null, marks: [] });
  r.lift.fill(0);
}
/** この1回は、もう終わりか */
export const ended = (r, p, t) => t.gone || t.s >= r.long || lengthOf(t) >= p.cm - 1e-6 || (!!p.until && usable(t) >= p.until);
/** 引き終わったあとの置きかた。返すのは、つぎに切り口になる所 */
export function release(r, t, folds) {
  const span = [Math.round(t.a), Math.round(t.b)];
  r.lift.fill(0);
  r.fold = folds && span[1] - span[0] >= 3 ? span : null;
  return span;
}
/** 画面なしで、1人ぶんを終わりまで（検算とテストに使う） */
export function act(id, roll, span) {
  const r = copy(roll);
  const p = plan(id, r, span);
  const before = leftOf(r);
  let got = 0;
  claw(r, p.marks);
  let out = span;
  for (const one of p.pulls) {
    const t = hold(r, one);
    while (!ended(r, one, t)) pull(r, t, 0.2, one.steer, one.speed);
    got = lengthOf(t);
    out = release(r, t, p.folds);
  }
  return { roll: r, how: p.how, span: out, got, used: before - leftOf(r), ok: isOk(id, p.how) };
}
/** その人の用事が、すんだか */
export const isOk = (id, how) => id === 'neko' || id === 'jiji' || id === 'chichi' || id === 'haha' || (how !== 'none' && !((id === 'ani' || id === 'baba') && how === 'half'));
export const endOf = (id, how) => FAMILY[id].ends[HOWS.indexOf(how)];
export const lineOf = (id, how) => FAMILY[id].lines[HOWS.indexOf(how)];

/** 5回ぶんの、あなたの長さ */
export const NEEDS = [5, 6, 6, 7, 8];
export const HOURS = ['朝8時', '10時', '昼12時', '2時', '4時', '夕方6時', '夜8時', '10時', '夜11時'];
/** いちばん上手な手つきで1回使う。返すのは切り口。足りなければ null */
export function deft(r, need) {
  r.soft = MINE;
  const span = use(r, need);
  r.soft = THEIRS;
  return span;
}
function use(r, need) {
  for (let n = 0; n < 8; n++) {
    const t = hold(r, { rest: true });
    while (!t.gone && t.s < r.long && usable(t) < need) pull(r, t, 0.2, 0, 10);
    r.lift.fill(0);
    if (usable(t) >= need) return [Math.round(t.a), Math.round(t.b)];
    if (t.s >= r.long) return null;
  }
  return null;
}
/** 置きかたを全部ためす。[{ hows, ok, left }] */
export function every(cast, long = 400) {
  const out = [];
  const go = (i, r, hows, ok) => {
    const span = deft(r, NEEDS[i]);
    if (!span) return;
    if (i === 4) return void out.push({ hows, ok, left: leftOf(r) });
    for (const how of HOWS) {
      const x = act(cast[i], put(copy(r), span, how), span);
      go(i + 1, x.roll, [...hows, how], ok + (x.ok ? 1 : 0));
    }
  };
  go(0, fresh(long), [], 0);
  return out;
}
/** その日のテープの長さ。4人ともすむ置きかたのうち、いちばん使わないものに、すこし足す（spare） */
export function longFor(cast, spare = 10) {
  const most = Math.max(...every(cast).filter((v) => v.ok === 4).map((v) => v.left));
  return Math.ceil((400 - most + spare) / 5) * 5;
}
/* あなたの用事。1日に5つ。さいごの1つは暗い */
const you = (id, who, item, ask, wait, done) => ({ id, who, item, ask, wait: [[9, wait[0]], [20, wait[1]], [36, wait[2]]], done, shine: 0.6, soft: 0.8, look: 'clear' });
const YOURS = [
  you('a', '母', 'hako', 'クッキーの箱、しけっちゃう。', ['まだ？', 'もう1枚、食べていい？', '箱がからになったわ。'], '間にあった。'),
  you('b', '弟', 'fukuro', 'へそくり、かくすの手つだって。', ['はやく。', '中で小銭がなってる。', 'もう母さんに見られた。'], 'ひみつだからね。'),
  you('c', 'じいちゃん', 'hari', '戸に『ねこを出すな』とはりたい。', ['いま、ねこが通った。', '2回めだ。', 'もう帰ってきたぞ。'], 'よし。これで出られん。'),
  you('d', 'ばあちゃん', 'hon', '料理の本が、煮物のところでとれた。', ['煮えてきたよ。', 'つぎは、しょうゆかねえ。', 'もう勘で入れたよ。'], 'さとうだったねえ。'),
  you('e', '父', 'koyomi', 'カレンダーがまた落ちた。足のうえに。', ['まだ？', 'いま、何月だ。', '父さんが壁になる。'], 'よし。今月もはじまる。'),
  you('f', '兄', 'danboru', '箱の底、あやしい。', ['ミシッていった。', '足でおさえてる。', '足がぬけた。'], '助かった。'),
  you('g', '母', 'tsutsumi', 'お隣にわたす包み。角をおさえてる。', ['お隣、もう玄関にいる。', '目があったわ。', '手でわたしたわ。'], 'きれい。'),
  you('h', '父', 'rajio', 'ラジオのふたが、うたいながら落ちた。', ['いい曲なんだ。', '2番になった。', '交通情報になった。'], 'いい曲だった。'),
  you('i', '大家さん', 'shime', '玄関のかざりが落ちるよ。', ['まだかね。', 'だいだいが、ぐらぐらしておる。', 'だいだいが階段を下りていった。'], 'よし。うちより立派だ。'),
  you('j', 'ばあちゃん', 'hako', '暗くてごめんよ。薬の箱が、ひらくの。', ['ゆっくりでいいよ。', 'もう眠くなってきたよ。', '……。'], 'ありがとう。おやすみ。'),
];
export const jobsOf = (day) => NEEDS.map((need, i) => ({ ...YOURS[(day * 5 + i) % YOURS.length], need, night: i === 4 }));
/** ひとことの題 */
export const praise = (ok, out) => (out ? '芯が出ました' : ['だれも、すみませんでした', '1人だけ、すみました', '2人、すみました', '3人、すみました', '4人とも、すみました'][ok]);
