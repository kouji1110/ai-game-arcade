/**
 * 「あいさつして帰る」。人の動きは logic.js のまま。ちがうのは、着くまでにすることだけ:
 *   となり（上下左右）に来た人に、ひとりでに1回だけあいさつする。
 *   ぜんいんにあいさつしたら、ドアから帰れる。
 *   一度あいさつした人のとなりにもう一度来ると、気まずい。
 * 遊ぶ画面では soft: true の形を使い、また会っても終わらない。気まずさ（awk）がふえるだけで、最後まで帰れる。
 * soft のない形は、きれいに帰れる道だけをみとめる（solve と、廊下をさがす scripts/sumimasen-bye.mjs のため）。
 * 気まずくなった人は、つぎの廊下にもいる（bring）。
 * 歩数のかぎりはない。話の長い人も、あいさつをすると話が終わる（logic.js は s.met があると、つかまえないし、もう寄ってこない）。
 */
import * as L from './logic.js';

const P = (kind, x, y, side = 1, up = false) => ({ kind, x, y, side, ...(up ? { up } : {}) });
/**
 * 会社から駅まで。best はいちばん短い道（テストが数えなおす）。tip は、はじめに1度だけ言うこと。
 * {w} には、その日のあいさつが入る。scripts/sumimasen-bye.mjs で見つけて、手で選んだ。足すときは、うしろに。
 */
export const BYE = [
  { id: 'b1', look: 'kaisha', name: '会社の7階', w: 3, h: 6, goal: 1, me: 1, best: 7, people: [P('yoke', 1, 3, 1)], tip: 'となりに来た人へ、ひとりでに1回あいさつします。ななめは、となりに入りません。', after: 'エレベーターは点検中。階段で帰ります。' },
  { id: 'b2', look: 'kaisha', name: '会社の6階', w: 3, h: 7, goal: 2, me: 0, best: 10, people: [P('yoke', 0, 5, -1), P('sumaho', 2, 6)], tip: 'スマホの人はよけません。よこに並んで会う。', after: '6階の人の名前は、1人も知りません。' },
  { id: 'b3', look: 'yakusho', name: '会社の5階', w: 3, h: 6, goal: 0, me: 0, best: 8, people: [P('douzo', 0, 3)], tip: 'ゆずる人は2歩まで近づくと止まり、よこに並ぶと、また歩きだします。', after: '「どうぞ」と「{w}」がかさなりました。' },
  { id: 'b4', look: 'kaisha', name: '会社の4階', w: 3, h: 7, goal: 1, me: 0, best: 8, people: [P('yoke', 0, 2, -1, true)], tip: '後ろ向きの人は、同じほうへ帰る人です。追いつくまで歩きます。', after: '同じほうへ帰る人でした。わざとゆっくり歩きました。' },
  { id: 'b5', look: 'kaisha', name: '会社の3階', w: 3, h: 7, goal: 1, me: 0, best: 11, people: [P('yoke', 2, 5, 1), P('yoke', 2, 3, 1, true)], tip: '向かいあった2人は、ずっと同じほうによけあいます。', after: 'まだ、よけあっている声がします。' },
  { id: 'b6', look: 'youchien', name: '会社の2階', w: 3, h: 6, goal: 1, me: 0, best: 7, people: [P('mane', 2, 2, -1)], tip: 'まねする子は、あなたが右なら右、左なら左。進めば、こちらへ1歩。とまれば、とまります。', after: 'まねする子にも「{w}」と言われました。' },
  { id: 'b7', look: 'youchien', name: '1階のロビー', w: 3, h: 7, goal: 1, me: 0, best: 11, people: [P('mane', 2, 2, 1), P('yoke', 2, 4, 1)], tip: 'まねする子は、だれかがじゃまで動けないと、その場にいます。', after: '子どもの親は、まだ話しています。' },
  { id: 'b8', look: 'yakusho', name: '受付の前', w: 3, h: 7, goal: 1, me: 1, best: 11, people: [P('douzo', 1, 5, -1), P('yoke', 2, 5, 1)], tip: 'ゆずる人は、だれかがすぐ前にいるあいだは動きません。', after: '受付の人は、もう帰っていました。' },
  { id: 'b9', look: 'hoteru', name: '正面げんかん', w: 3, h: 7, goal: 2, me: 0, best: 10, people: [P('hanashi', 2, 4), P('yoke', 1, 4, -1)], tip: '話の長い人は、あなたの列へ寄ってきます。一度あいさつすれば、もう寄ってきません。', after: '話が2秒で終わりました。つぎからこれでいきます。' },
  { id: 'b10', look: 'kouji', name: 'うら口', w: 3, h: 7, goal: 0, me: 1, best: 12, people: [P('daisha', 0, 5), P('yoke', 2, 6, -1), P('yoke', 1, 2, -1, true)], tip: '台車は2人ぶんの幅。どちらのとなりに来ても、会ったことになります。', after: '忘れ物に気づきました。もう戻れません。' },
  { id: 'b11', look: 'chika', name: '地下の通路', w: 4, h: 7, goal: 1, me: 0, best: 11, people: [P('mane', 2, 4), P('hanashi', 1, 2, -1), P('ueki', 0, 2)], tip: 'うえ木は通れません。話の長い人も、まねする子も来ます。', after: 'うえ木にも言いかけました。' },
  { id: 'b12', look: 'densha', name: '駅のホーム', w: 4, h: 7, goal: 1, me: 1, best: 16, people: [P('yoke', 1, 3, 1), P('sumaho', 1, 6, -1), P('hanashi', 3, 3, -1), P('mane', 2, 3, -1)], tip: '4人います。まずは、とまって1歩見る。', after: '電車が来ました。これで、もうだれにも会いません。' },
];
/**
 * 駅から家まで（2本めの帰り道）。決まりは会社からの道と同じ。id は h で、こちらも足すときはうしろに。
 * after は、たまごを頼まれた帰り道の1つの話。落ちは最後の1本だけ。
 */
export const HOME = [
  { id: 'h1', look: 'chika', name: '駅の改札', w: 4, h: 6, goal: 1, me: 2, best: 9, people: [P('yoke', 2, 5, 1), P('yoke', 2, 3, -1, true)], tip: 'ここから家までも決まりは同じ。向かいあった2人は、同じほうによけあいます。', after: '家の人から連絡。「帰りにたまごを買ってきて」' },
  { id: 'h2', look: 'chika', name: '駅の階段', w: 4, h: 6, goal: 1, me: 1, best: 10, people: [P('mane', 0, 2, 1), P('sumaho', 1, 3)], tip: 'まねする子は、あなたと同じことをします。スマホの人はよけません。', after: '返事に「{w}」と打ちかけました。' },
  { id: 'h3', look: 'mise', name: '駅前の広場', w: 4, h: 7, goal: 2, me: 0, best: 14, people: [P('daisha', 1, 5, -1), P('douzo', 0, 2)], tip: '台車は2人ぶんの幅。ゆずる人は、よこに並ぶと歩きだします。', after: 'ティッシュを3個もらいました。全部同じ人からです。' },
  { id: 'h4', look: 'mise', name: '商店街の入口', w: 3, h: 8, goal: 2, me: 0, best: 16, people: [P('yoke', 2, 3, -1), P('yoke', 2, 1, 1, true), P('yoke', 2, 6, -1)], tip: '3人ともよける人。1人は同じほうへ帰る人です。', after: '八百屋さんに「{w}」と言ったら、大根を持たされました。' },
  { id: 'h5', look: 'mise', name: 'たまご売り場', w: 4, h: 7, goal: 3, me: 2, best: 15, people: [P('hanashi', 0, 5, -1), P('yoke', 3, 1, -1, true), P('ueki', 3, 2)], tip: '話の長い人は、あなたと同じ列へ寄ってきます。あいさつすれば、話は終わります。', after: 'たまごを買いました。最後の1パックです。うしろの人の目を背中に感じます。' },
  { id: 'h6', look: 'mise', name: '商店街の出口', w: 4, h: 7, goal: 3, me: 3, best: 15, people: [P('daisha', 1, 5, 1), P('hanashi', 0, 4, 1), P('mane', 1, 4, -1)], tip: '話の長い人も台車も、まねする子もいます。', after: '大根は背中にさしました。たまごを守るためです。' },
  { id: 'h7', look: 'ie', name: '住宅街の角', w: 4, h: 7, goal: 1, me: 3, best: 18, people: [P('mane', 1, 5, -1), P('douzo', 2, 3, -1), P('yoke', 0, 2, -1, true)], tip: 'まねする子は、だれかがじゃまで動けないと、その場にいます。', after: 'たまごを持つと、歩きかたが上品になります。' },
  { id: 'h8', look: 'ie', name: 'うちの前の道', w: 4, h: 8, goal: 2, me: 3, best: 19, people: [P('daisha', 0, 3, 1), P('yoke', 2, 6, -1), P('yoke', 1, 1, 1, true), P('ueki', 1, 4)], tip: '台車は、どちらのとなりに来ても会ったことになります。', after: '近所の人に「あら、まだいらしたの」と言われました。' },
  { id: 'h9', look: 'genkan', name: 'うちの玄関', w: 4, h: 8, goal: 0, me: 1, best: 21, people: [P('mane', 3, 3, 1), P('douzo', 3, 4, -1), P('yoke', 2, 4, 1), P('sumaho', 1, 7), P('yoke', 3, 2, -1, true)], tip: '最後の1本。5人います。', after: 'かぎが回りません。思い出しました。先週引っ越したんでした。新しい家は会社の向かいです。' },
];
/** 駅から家までの道が開くのに要る、会社からの道の本数 */
export const HOME_AFTER = 3;
/** 最後の電車。見るだけ */
export const TRAIN = { id: 'densha', look: 'densha', name: '電車の中', w: 4, h: 6, goal: -9, me: 1, people: [P('hanashi', 2, 2), P('mane', 0, 2), P('yoke', 1, 4), P('douzo', 3, 4), P('sumaho', 0, 4), P('daisha', 2, 5), P('yoke', 3, 1), P('yoke', 1, 0), P('sumaho', 2, 0)] };

export const near = (p, me) => !p.gone && p.kind !== 'ueki' && Array.from({ length: L.wide(p) }, (_, i) => Math.abs(p.x + i - me.x) + Math.abs(p.y - me.y)).some((d) => d === 1);
export const rest = (s) => s.people.filter((p) => p.kind !== 'ueki' && !s.met.includes(p.id) && !s.lost?.includes(p.id)).length;
/** old は、前の廊下で気まずくなって、ここにもいる人。もうあいさつはすんでいる */
export const begin = (stage) => ({ ...L.begin({ ...stage, steps: 999 }), met: stage.people.flatMap((p, i) => (p.old ? [i] : [])), now: [] });
export const can = L.can;

/** 遊ぶときの形。awk は人ごとの気まずさ、lost は言いそびれた人、eased はうまくごまかせた回数、back はこの1歩でまた会った人 */
export const soft = (stage) => ({ ...begin(stage), soft: true, awk: {}, hits: {}, lost: [], eased: 0, back: [], slip: [] });
export const awkward = (s) => Object.values(s.awk).reduce((a, b) => a + b, 0);
/** 同じ人と気まずくなるのは、ここまで。そのあとは、もう気まずくない */
export const MOST = 4;
/** ふりがうまくいった: その1回ぶんの気まずさを消す */
export const ease = (s, id) => ({ ...s, awk: { ...s.awk, [id]: s.awk[id] - 1 }, eased: s.eased + 1 });

/** 1歩。now は、この1歩であいさつした人 */
export function step(s, m) {
  if (!L.can(s, m)) return s;
  const t = L.step(s, m);
  t.now = [];
  if (s.soft) Object.assign(t, { back: [], slip: [] });
  if (t.end === 'bump') return t;
  const add = (id) => (t.awk = { ...t.awk, [id]: (t.awk[id] ?? 0) + 1 });
  /** 言いそびれた。遊ぶときは、気まずさ1つで先へ進む */
  const missed = (ids) => {
    if (s.soft) {
      t.slip = ids;
      t.lost = [...s.lost, ...ids];
      ids.forEach(add);
    } else Object.assign(t, { end: 'miss', by: ids[0] });
    return t;
  };
  const left = () => t.people.filter((p) => p.kind !== 'ueki' && !t.met.includes(p.id) && !s.lost?.includes(p.id) && s.free !== p.id);
  if (t.end === 'ok') return left().length ? missed(left().map((p) => p.id)) : t;
  for (const p of t.people) {
    if (!near(p, t.me) || s.lost?.includes(p.id) || (s.free === p.id && s.met.includes(p.id))) continue;
    if (!s.met.includes(p.id)) t.now.push(p.id);
    else if (!s.soft) return Object.assign(t, { end: 'mata', by: p.id });
    else if ((s.hits[p.id] ?? 0) < MOST && (s.now.includes(p.id) || !near(s.people[p.id], s.me))) {
      // 並んだままのあいだは、1回と数える
      t.back.push(p.id);
      t.hits = { ...t.hits, [p.id]: (t.hits[p.id] ?? 0) + 1 };
      add(p.id);
    }
  }
  t.met = [...s.met, ...t.now];
  // うしろへ行ってしまった人には、もう言えない
  const gone = left().filter((p) => p.gone || (!p.up && p.y < t.me.y));
  return gone.length ? missed(gone.map((p) => p.id)) : t;
}
/** ついて来るのは、いちばん気まずくなった1人だけ（2人だと、だれが来たのか1文で言えない） */
export const TAIL = 1;
/**
 * 前の廊下で気まずくなった人（old）と言いそびれた人を、この廊下にも置く。くじは引かない: 同じ人なら、いつも同じ場所。
 * きれいに帰れる道がのこる場所のうち、いちばん遠回りになる所。どこにも置けなければ、その人は来ない。
 */
export function bring(stage, tail) {
  let now = stage;
  for (const { kind, old } of tail.slice(0, TAIL)) {
    const who = kind === 'back' ? { kind: 'yoke', up: true } : { kind };
    const size = L.wide(who);
    const spots = [];
    for (let y = who.up ? 2 : stage.h - 1; y >= 2; y -= 1)
      for (let x = 0; x + size <= stage.w; x += 1) if (!now.people.some((p) => p.y === y && p.x < x + size && x < p.x + L.wide(p))) spots.push({ ...who, x, y, side: 1, old });
    let best = null;
    for (const p of spots.slice(0, 6)) {
      const made = { ...now, people: [...now.people, p] };
      const n = solve(begin(made))?.length ?? 0;
      if (n > (best?.best ?? 0)) best = { ...made, best: n };
    }
    now = best ?? now;
  }
  return now;
}
export const run = (stage, moves) => [...moves].reduce(step, begin(stage));
const key = (s) => `${s.me.x},${s.me.y}|${s.people.map((p) => (p.gone ? '-' : `${p.x},${p.y},${p.side}`)).join('|')}|${s.met.join()}`;

/** いちばん短い道。もう帰れなければ null */
export function solve(state, most = 40) {
  const from = { ...state, soft: false };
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
/** きれいに帰れない形のとき、だれのせいか。その人さえいいことにすれば帰れる、という人。いなければ -1 */
export const whose = (s) => s.people.find((p) => p.kind !== 'ueki' && !p.gone && solve({ ...s, free: p.id }) !== null)?.id ?? -1;
export const good = (state, s = { ...state, soft: false }) => [...'ulrs'].filter((m) => can(s, m)).filter((m) => ((t) => t.end === 'ok' || (!t.end && solve(t) !== null))(step(s, m)));

/** 気まずくてもいいから、ドアまで行けるか。ぶつかったあと、どこまでもどるかを決めるため */
export function alive(state) {
  let edge = [{ ...state, end: '' }];
  const seen = new Set();
  for (let n = 0; n < 40 && edge.length; n += 1) {
    const next = [];
    for (const s of edge)
      for (const m of 'ulrs') {
        if (!can(s, m)) continue;
        const t = L.step(s, m);
        if (t.end === 'ok') return true;
        const k = `${t.me.x},${t.me.y}|${t.people.map((p) => (p.gone ? '-' : `${p.x},${p.y},${p.side}`)).join('|')}`;
        if (t.end || seen.has(k)) continue;
        seen.add(k);
        next.push(t);
      }
    edge = next;
  }
  return false;
}

/** 言う言葉は、その日の暦で。year はその年 */
export function wordOn(d = new Date()) {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  if (m === 12 && day >= 20) return 'よいお年を';
  if (m === 1 && day <= 7) return 'おめでとう';
  return 'お先に';
}

/**
 * つぎの1歩で、だれがどこへ動くか。自分の踏めるどの1歩でも同じほうなら sure、1歩しだいで変わるなら、ありうるほうを全部。
 * 動かない人は出ない。床の矢印に使う。本当に1歩ためして出すので、人のくせをここに書かない。
 */
export function goes(s) {
  const after = [...'ulrs'].filter((m) => L.can(s, m)).map((m) => L.step(s, m));
  return s.people.flatMap((p) => {
    if (p.gone || p.kind === 'ueki') return [];
    const ways = new Map(after.map((t) => t.people[p.id]).map((q) => [`${Math.sign(q.x - p.x)},${Math.sign(q.y - p.y)}`, { id: p.id, dx: Math.sign(q.x - p.x), dy: Math.sign(q.y - p.y) }]));
    return [...ways.values()].filter((w) => w.dx || w.dy).map((w) => ({ ...w, sure: ways.size === 1 }));
  });
}
