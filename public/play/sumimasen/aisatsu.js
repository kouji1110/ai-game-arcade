/**
 * 「あいさつして帰る」。人の動きは logic.js のまま。ちがうのは、着くまでにすることだけ:
 *   となり（上下左右）に来た人に、ひとりでに1回だけあいさつする。
 *   ぜんいんにあいさつしたら、ドアから帰れる。
 *   一度あいさつした人のとなりに、もう一度来てしまうと、気まずくて終わり。
 * 歩数のかぎりはない。話の長い人も、あいさつをすると話が終わる（logic.js は s.met があると、つかまえない）。
 */
import * as L from './logic.js';

const P = (kind, x, y, side = 1, up = false) => ({ kind, x, y, side, ...(up ? { up } : {}) });
/**
 * 会社から駅まで。best はいちばん短い道（テストが数えなおす）。tip は、はじめに1度だけ言うこと。
 * {w} には、その日のあいさつが入る。scripts/sumimasen-bye.mjs で見つけて、手で選んだ。足すときは、うしろに。
 */
export const BYE = [
  { id: 'b1', look: 'kaisha', name: '会社の7階', w: 3, h: 6, goal: 1, me: 1, best: 7, people: [P('yoke', 1, 3, 1)], tip: 'となりに来た人へ、ひとりでに1回あいさつします。ななめは、となりに入りません。', after: 'エレベーターは点検中。階段で帰ります。' },
  { id: 'b2', look: 'kaisha', name: '会社の6階', w: 3, h: 7, goal: 1, me: 0, best: 10, people: [P('yoke', 1, 6, -1), P('sumaho', 0, 2)], tip: 'スマホの人はよけません。よこに並んで会う。', after: '6階の人の名前は、1人も知りません。' },
  { id: 'b3', look: 'yakusho', name: '会社の5階', w: 3, h: 6, goal: 0, me: 0, best: 8, people: [P('douzo', 0, 3)], tip: 'ゆずる人は2歩まで近づくと止まり、よこに並ぶと、また歩きだします。', after: '「どうぞ」と「{w}」がかさなりました。' },
  { id: 'b4', look: 'kaisha', name: '会社の4階', w: 3, h: 7, goal: 1, me: 0, best: 8, people: [P('yoke', 0, 2, -1, true)], tip: '後ろ向きの人は、同じほうへ帰る人です。追いつくまで歩きます。', after: '同じほうへ帰る人でした。わざとゆっくり歩きました。' },
  { id: 'b5', look: 'kaisha', name: '会社の3階', w: 3, h: 7, goal: 1, me: 0, best: 11, people: [P('yoke', 2, 5, 1), P('yoke', 2, 3, 1, true)], tip: '向かいあった2人は、ずっと同じほうによけあいます。', after: 'まだ、よけあっている声がします。' },
  { id: 'b6', look: 'youchien', name: '会社の2階', w: 3, h: 6, goal: 1, me: 0, best: 7, people: [P('mane', 2, 2, -1)], tip: 'まねする子は、あなたが右なら右、左なら左。進めば、こちらへ1歩。とまれば、とまります。', after: 'まねする子にも「{w}」と言われました。' },
  { id: 'b7', look: 'youchien', name: '1階のロビー', w: 3, h: 7, goal: 1, me: 0, best: 11, people: [P('mane', 2, 2, 1), P('yoke', 2, 4, 1)], tip: 'まねする子は、だれかがじゃまで動けないと、その場にいます。', after: '子どもの親は、まだ話しています。' },
  { id: 'b8', look: 'yakusho', name: '受付の前', w: 3, h: 7, goal: 1, me: 1, best: 11, people: [P('douzo', 1, 5, -1), P('yoke', 2, 5, 1)], tip: 'ゆずる人は、だれかがすぐ前にいるあいだは動きません。', after: '受付の人は、もう帰っていました。' },
  { id: 'b9', look: 'hoteru', name: '正面げんかん', w: 3, h: 6, goal: 2, me: 2, best: 12, people: [P('hanashi', 1, 2, 1), P('yoke', 2, 5, -1)], tip: '話の長い人の話も、あいさつをすると終わります。ただし1回だけ。', after: '話が2秒で終わりました。つぎからこれでいきます。' },
  { id: 'b10', look: 'kouji', name: 'うら口', w: 3, h: 7, goal: 1, me: 1, best: 13, people: [P('daisha', 0, 2), P('yoke', 2, 5, -1), P('yoke', 2, 3, -1, true)], tip: '台車は2人ぶんの幅。どちらのとなりに来ても、会ったことになります。', after: '忘れ物に気づきました。もう戻れません。' },
  { id: 'b11', look: 'chika', name: '地下の通路', w: 4, h: 7, goal: 1, me: 0, best: 12, people: [P('mane', 2, 3, -1), P('hanashi', 3, 3), P('ueki', 1, 4)], tip: '話の長い人は、あなたと同じ列へ寄ってきます。', after: 'うえ木にも言いかけました。' },
  { id: 'b12', look: 'densha', name: '駅のホーム', w: 4, h: 7, goal: 1, me: 1, best: 16, people: [P('yoke', 1, 3, 1), P('sumaho', 1, 6, -1), P('hanashi', 3, 3, -1), P('mane', 2, 3, -1)], tip: '4人います。はじめは、とまってみる。', after: '電車が来ました。これで、もうだれにも会いません。' },
];
/** 最後の電車。見るだけ */
export const TRAIN = { id: 'densha', look: 'densha', name: '電車の中', w: 4, h: 6, goal: -9, me: 1, people: [P('hanashi', 2, 2), P('mane', 0, 2), P('yoke', 1, 4), P('douzo', 3, 4), P('sumaho', 0, 4), P('daisha', 2, 5), P('yoke', 3, 1), P('yoke', 1, 0), P('sumaho', 2, 0)] };

export const near = (p, me) => !p.gone && p.kind !== 'ueki' && Array.from({ length: L.wide(p) }, (_, i) => Math.abs(p.x + i - me.x) + Math.abs(p.y - me.y)).some((d) => d === 1);
export const rest = (s) => s.people.filter((p) => p.kind !== 'ueki' && !s.met.includes(p.id)).length;
export const begin = (stage) => ({ ...L.begin({ ...stage, steps: 999 }), met: [], now: [] });
export const can = L.can;

/** 1歩。now は、この1歩であいさつした人 */
export function step(s, m) {
  if (!L.can(s, m)) return s;
  const t = L.step(s, m);
  t.now = [];
  if (t.end === 'bump') return t;
  const missed = (id) => {
    t.end = 'miss';
    t.by = id;
    return t;
  };
  const left = () => t.people.find((p) => p.kind !== 'ueki' && !t.met.includes(p.id));
  if (t.end === 'ok') return left() ? missed(left().id) : t;
  for (const p of t.people) {
    if (!near(p, t.me)) continue;
    if (s.met.includes(p.id)) {
      t.end = 'mata';
      t.by = p.id;
      return t;
    }
    t.now.push(p.id);
  }
  t.met = [...s.met, ...t.now];
  // うしろへ行ってしまった人には、もう言えない
  const gone = t.people.find((p) => p.kind !== 'ueki' && !t.met.includes(p.id) && (p.gone || (!p.up && p.y < t.me.y)));
  return gone ? missed(gone.id) : t;
}
export const run = (stage, moves) => [...moves].reduce(step, begin(stage));
const key = (s) => `${s.me.x},${s.me.y}|${s.people.map((p) => (p.gone ? '-' : `${p.x},${p.y},${p.side}`)).join('|')}|${s.met.join()}`;

/** いちばん短い道。もう帰れなければ null */
export function solve(from, most = 40) {
  let edge = [{ s: from, way: '' }];
  const seen = new Set([key(from)]);
  for (let n = 0; n < most && edge.length; n += 1) {
    const next = [];
    for (const e of edge)
      for (const m of 'ulrs') {
        if (!can(e.s, m)) continue;
        const t = step(e.s, m);
        if (t.end === 'ok') return e.way + m;
        if (t.end) continue;
        const k = key(t);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ s: t, way: e.way + m });
      }
    edge = next;
  }
  return null;
}
export const good = (s) => [...'ulrs'].filter((m) => can(s, m)).filter((m) => ((t) => t.end === 'ok' || (!t.end && solve(t) !== null))(step(s, m)));

/** 言う言葉は、その日の暦で。year はその年 */
export function wordOn(d = new Date()) {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  if (m === 12 && day >= 20) return 'よいお年を';
  if (m === 1 && day <= 7) return 'おめでとう';
  return 'お先に';
}
