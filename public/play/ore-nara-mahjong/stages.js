/* 8つの局面。川の「*」はリーチを宣言した牌。席は 0=自分（プロ）、1=右、2=向かい、3=左。 */
import { accepts, count, doraOf, nameOf, read, shanten } from './tiles.js';
import { onlyTop, seen } from './table.js';

const KIND = Object.fromEntries(Array.from({ length: 34 }, (_, t) => [nameOf(t), t]));
export const river = (text) => [...text.matchAll(/(\*?)([一二三四五六七八九][萬筒索]|[東南西北白發中])/g)].map((m) => ({ t: KIND[m[2]], riichi: m[1] === '*' }));
export const kind = (name) => KIND[name];

/**
 * pro: プロの一打。said: 実況と解説。ended: 終わったときのテレビ。why: 千回のあとの、種あかし。hint: まけたときの、ヒント。
 * grumble: 家で見ている人のひとこと
 */
export const STAGES = [
  {
    id: 'oshi', name: '押して当たる', dealer: 0, dora: '五筒', wall: 29, drawn: '三索', hand: '456m11677p345s666z', pro: { t: '七筒', riichi: true },
    rivers: ['北一索九索三萬一索三筒三萬八索六筒九筒', '東西南一筒九索七萬八筒九萬北北', '北白中一萬九筒五萬九萬四索*六索八索', '西九筒七萬東西七萬三筒發八萬九索'],
    said: ['向かいの人がリーチ。あと1枚で上がり、という宣言です。', 'プロもあと1枚の形。でも切りたい七筒は、向かいの人に当たるかもしれません。'],
    ended: 'リーチの人に当たる牌を切ってしまいました。', grumble: 'リーチされてるのに、なんで切るかなあ。',
    hint: 'にげれば当たりませんが、にげても点は少しずつ減ります。のこりの手はとても大きい手です。',
    why: '七筒が当たるのは、100回に8回くらい。のこりの92回はドラの五筒か八筒を待つ、大きな手になります。テレビに映ったのは、8回のほうでした。',
  },
  {
    id: 'yume', name: '夢を見る', dealer: 2, dora: '五筒', wall: 51, drawn: '五萬', hand: '4568m455679p56s11z', pro: { t: '東', riichi: false },
    rivers: ['一索二筒三萬八萬', '西中東九筒', '北白發九萬發', '西中二筒南二索'],
    said: ['まだ始まったばかり。プロの手には、萬子にも筒子にも索子にも「四五六」が見えます。', '3つそろえば「三色」。プロは、2枚ある東を切って、夢のほうへ行きました。'],
    ended: '夢はとちゅうで終わりました。', grumble: 'きれいな手ばっかりねらうから。',
    hint: 'きれいな形より、上がりまでの枚数が少ないほうへ。',
    why: '東の2枚は、上がりにかならず要る「頭」でした。切ると、上がりまでが1歩とおくなります。三色はできれば高い。でも、できる前にだれかが上がります。プロもテレビの前では夢を見ます。',
  },
  {
    id: 'ori', name: 'おりてくやしがる', dealer: 1, dora: '西', wall: 14, drawn: '六萬', hand: '456m1144488p5567s', pro: { t: '六萬', riichi: false },
    rivers: ['南發東北九萬二萬三筒中南一萬一萬白北', '發九萬東七筒二萬三筒一索三筒發*九索六萬八萬二筒', '南中北發白一筒北九索九筒二萬六萬九索一索', '中九索二筒東三萬東二索西二筒西三萬中九筒八萬'],
    said: ['右の親がリーチ。親に当たると、点が1.5倍です。', 'プロはあと1枚の形をこわして、親がもう切っている六萬を切りました。上がるのをあきらめたのです。'],
    ended: 'あきらめなければ、上がっていました。', grumble: 'ほら、来たじゃん。にげるからだよ。',
    hint: '上がれても安い手で、相手は親。勝負も、完全なあきらめも、いちばんではありません。',
    why: '待っていた牌は山にあってもあと少し。上がっても安い手です。そのために、親に当たるかもしれない牌を切るのは、わりに合いません。1000回でいちばん得だったのは一筒。当たる見こみは五索の半分ほどで、上がる道も少しのこります。',
  },
  {
    id: 'gukei', name: '悪い待ちでリーチ', dealer: 2, dora: '三筒', wall: 47, drawn: '九萬', hand: '34578889m35p4s555z', pro: { t: '四索', riichi: true },
    rivers: ['北發九筒發九索', '東中一萬九萬一索', '東北西九索中二筒', '東南南白中中'],
    said: ['プロがあと1枚の形になりました。待つのは四筒だけ。のこりは多くて4枚です。', 'もう少し待てば、もっと広い形になりそうですが、すぐにリーチしました。'],
    ended: 'リーチすると、もう手は変えられません。', grumble: 'そんな待ちでリーチする？',
    hint: 'あと1枚の形をわざわざこわすと損。先にリーチした人は強い。',
    why: '待ちは悪くても、いちばん先にリーチした人は強い。ほかの3人がこわがって手を曲げるからです。広い形を待つあいだに、だれかが先に「リーチ」と言います。',
  },
  {
    id: 'nige', name: 'おりてほめられる', dealer: 2, dora: '四索', wall: 23, drawn: '八索', hand: '456m45566p244678s', pro: { t: '四萬', riichi: false },
    rivers: ['北東發二萬八筒三筒九索西西一萬二萬', '南東白中九萬九萬白一筒二萬中二筒', '白一索三萬三萬北東三筒一萬一萬北南發', '南西中一萬九索一筒*二筒東八萬九筒七索四萬'],
    said: ['左の人がリーチ。プロの手は二索を切れば、あと1枚で上がりの形です。', 'でも二索は当たるかもしれない牌。プロは四萬を切って、安全なほうへにげました。'],
    ended: 'プロは当たらずにすみました。', grumble: 'うん、まあ、いいんじゃない？',
    hint: 'この手は上がれば高い。待つ牌も2種類になります。',
    why: 'この日にげて助かったのは本当です。でもこの手は待ちが2種類で点も高い。勝負するほうがずっと得でした。うまくいった日のまちがいは、だれも文句を言わないので、直りません。',
  },
  {
    id: 'sutenai', name: '捨てられない', dealer: 3, dora: '發', wall: 44, drawn: '五索', hand: '23467m345p33567s6z', pro: { t: '三索', riichi: false },
    rivers: ['西北九筒一索九索一萬', '東九萬北一筒西八筒', '中一萬九索南九筒八索', '北白九筒一萬二筒東南'],
    said: ['1枚だけの發はドラ。あると点がふえる牌です。いつかもう1枚来たら使おうと、プロははじめからずっととってあります。', '發を切れば、あと1枚で上がりの形です。……プロは發をのこして、2枚そろっていた三索をくずしました。'],
    ended: 'とっておいた發が当たりでした。', grumble: 'うちの紙袋と同じじゃない。',
    hint: 'いつか使うかもしれない1枚と、もう使える13枚。',
    why: 'いつかは来ます。1000回のうち338回、プロに2枚めの發が来ました。それでも上がれたのは341回。發を切ってすぐリーチした人は702回です。もう使えるものをくずして、いつか使うものをとっておいたからでした。',
  },
  {
    id: 'konai', name: 'もう来ない牌を待つ', dealer: 2, dora: '白', wall: 7, drawn: '五萬', hand: '22445566688m9p55s', pro: { t: '六萬', riichi: false },
    rivers: ['北一萬三筒三索東八索九索九索九萬西六索白一索一筒九筒', '東發一筒北九筒八萬七筒五筒三筒八筒白八筒中八索九索', '北九萬九索七萬四萬三筒三索二索南中六索二索六筒發五筒白', '北南發南一索發一索白三筒五筒九筒*八索三索中八筒四萬'],
    said: ['2枚の組が6つできて、九筒だけが1枚。もう1枚の九筒を待つ形です。でも九筒は4枚とも見えています。もう来ません。', 'しかも九筒は、リーチの人にぜったい当たらない牌。……プロは九筒をのこして、当たるかもしれない六萬を切りました。'],
    ended: 'つぎの一打で、リーチの人に当たりました。', grumble: '九筒、いらないでしょ！　もう来ないんだから。',
    hint: '山はあと7枚。だれも上がらずに終わると、何が起きるでしょう。',
    why: '九筒は、本当に1枚も来ません。でも、だれも上がらずに終わると、「あと1枚」の形だった人が、そうでない人から点をもらえます。その牌がまだあるかどうかは、だれも聞きません。1000回のうち776回、プロは来ない牌を待ったまま、点をもらいました。',
  },
  {
    id: 'agaranai', name: '上がらない人', dealer: 3, dora: '發', wall: 44, drawn: '五萬', hand: '345m22p234p234678s', points: [24100, 33500, 22400, 20000], pro: { t: '五萬', riichi: true },
    rivers: ['東九索一筒八筒北西', '白南中北九筒南', '東中北九萬八萬一索', '西一萬中九索一萬白九筒'],
    said: ['さいごの1局。優勝した人だけが賞金をもらえます。プロは2着で、1着とは9400点差。', 'ここで上がりの牌が来ました。……上がりません！　切って、リーチです！'],
    ended: '優勝はできませんでした。', grumble: 'えっ、なんで？　上がってたよね？',
    hint: '2着では意味がありません。1着になれる上がりをのこす切り方で。',
    why: 'あの上がりは、2700点。上がると、その場で2着が決まります。優勝にとどくのは二萬が来るか、五萬でも運よくドラがふえたとき。1000回やって600回以上は、こうしてテレビの前の人に「なんで？」と言われます。',
  },
];
/** 1着だけに意味がある局か */
export const forTop = (stage) => Boolean(stage.points);

/** 局面を、卓にする（見えない所は空のまま） */
export function table(stage) {
  const rivers = stage.rivers.map(river), dora = KIND[stage.dora];
  const s = {
    hands: [count(read(stage.hand)), ...[1, 2, 3].map(() => new Array(34).fill(0))], rivers, riichi: rivers.map((r) => r.findIndex((d) => d.riichi)), fresh: [false, false, false, false],
    ind: Array.from({ length: 34 }, (_, t) => t).find((t) => doraOf(t) === dora), ura: 0, wall: new Array(stage.wall).fill(0), round: 0, dealer: stage.dealer, turn: 0, drawn: KIND[stage.drawn], safe: [[], [], [], []], missed: [],
  };
  if (stage.points) { s.points = stage.points; s.pass = onlyTop; }
  // リーチのあとに通った牌
  const order = [];
  for (let i = 0; i < 20; i++) for (let k = 0; k < 4; k++) { const w = (stage.dealer + k) % 4; if (rivers[w][i]) order.push([w, i, rivers[w][i].t]); }
  for (let o = 0; o < 4; o++) if (s.riichi[o] >= 0) {
    const from = order.findIndex(([w, i]) => w === o && i === s.riichi[o]);
    s.safe[o] = order.slice(from + 1).filter(([w]) => w !== o).map(([, , t]) => t);
    s.fresh[o] = rivers[o].length - 1 === s.riichi[o];
  }
  return s;
}
/** 中継の日の卓（見えなかった手と山も入っている） */
export function broadcast(stage, day) {
  const s = table(stage), [a, b, c, wall, ura] = day;
  s.hands = [s.hands[0], ...[a, b, c].map((x) => count(read(x)))];
  s.wall = river(wall).map((d) => d.t);
  s.ura = KIND[ura];
  return s;
}
/** 自分がえらべる一打ぜんぶ */
export function options(s) {
  const h = s.hands[0], out = [], vis = seen(s, 0);
  for (let t = 0; t < 34; t++) {
    if (!h[t]) continue;
    h[t]--;
    const n = shanten(h), waits = accepts(h, n), live = waits.reduce((k, x) => k + Math.max(0, 4 - vis[x]), 0);
    h[t]++;
    out.push({ t, riichi: false, n, waits, live });
    if (n === 0 && live && s.riichi[0] < 0 && s.wall.length >= 4) out.push({ t, riichi: true, n, waits, live });
  }
  return out;
}
export const keyOf = (o) => (o.win ? 'win' : `${o.t}${o.riichi ? 'r' : ''}`);
