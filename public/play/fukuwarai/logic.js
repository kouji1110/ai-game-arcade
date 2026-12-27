/*
 * 福笑いの、画面のない部分。紙のまん中が (0, 0)、顔の横はばは だいたい ±135。
 * 目かくしの人は、言われた「右」を、自分の右だと思って動く。まちがえているのではない: むかいの人の右は、こちらの左。
 */
export const PARTS = ['el', 'er', 'no', 'mo', 'bl', 'br'];
export const NAMES = { el: '左の目', er: '右の目', no: '鼻', mo: '口', bl: '左のまゆ', br: '右のまゆ' };
export const WORDS = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
export const EDGE = { x: 180, y: 218 };

/* turn: すわっている向き（時計まわりに 90度ずつ。0 はとなり、1 は左がわ、2 はむかい）。late: 聞こえるまでの秒。sway: 手のゆれ。 */
export const PEOPLE = {
  otouto: { name: '弟', turn: 0, speed: 92, late: 0, sway: 0 },
  haha: { name: 'お母さん', turn: 2, speed: 88, late: 0, sway: 0 },
  jii: { name: 'おじいちゃん', turn: 0, speed: 66, late: 0.9, sway: 0 },
  chichi: { name: 'お父さん', turn: 0, speed: 78, late: 0, sway: 30 },
  baa: { name: 'おばあちゃん', turn: 1, speed: 70, late: 0, sway: 0 },
};
export const ROUNDS = [
  { face: 'otafuku', who: ['otouto'], name: '弟', seat: 'となりに すわっている' },
  { face: 'oni', who: ['haha'], name: 'お母さん', seat: 'むかいに すわっている' },
  { face: 'daruma', who: ['jii'], name: 'おじいちゃん', seat: '耳が 遠い' },
  { face: 'neko', who: ['chichi'], name: 'お父さん', seat: 'もう 酔っている' },
  { face: 'hitsuji', who: ['baa'], name: 'おばあちゃん', seat: '左に すわっている' },
  { face: 'kame', who: ['otouto', 'haha', 'jii', 'chichi', 'baa'], name: 'みんなで', seat: '1枚ずつ かわる' },
  { face: 'hyottoko', who: ['haha', 'baa'], turns: ['haha', 'baa', 'haha', 'baa', 'haha', 'baa'], name: '2人で', seat: 'むかいと左が かわりばんこ' },
];

/* 顔ごとの、正しい場所と、顔の大きさ（だ円の半分） */
const plain = { el: [-52, -14], er: [52, -14], no: [0, 34], mo: [0, 92], bl: [-54, -66], br: [54, -66] };
export const FACES = {
  otafuku: { a: 140, b: 166, at: { ...plain, el: [-56, -4], er: [56, -4], no: [0, 40], mo: [0, 94], bl: [-50, -72], br: [50, -72] } },
  oni: { a: 138, b: 160, at: { ...plain, no: [0, 40], mo: [0, 104] } },
  daruma: { a: 132, b: 140, at: { ...plain, el: [-54, -12], er: [54, -12], no: [0, 32], mo: [0, 84], bl: [-54, -70], br: [54, -70] } },
  neko: { a: 146, b: 140, at: { ...plain, el: [-62, -2], er: [62, -2], no: [0, 40], mo: [0, 74], bl: [-56, -58], br: [56, -58] } },
  hitsuji: { a: 112, b: 158, at: { ...plain, el: [-58, -20], er: [58, -20], no: [0, 60], mo: [0, 106], bl: [-52, -74], br: [52, -74] } },
  kame: { a: 128, b: 146, at: { ...plain, el: [-66, -24], er: [66, -24], no: [0, 26], mo: [0, 78], bl: [-64, -78], br: [64, -78] } },
  // 1つだけ、左右が そろっていない。口は横、まゆは かたほうが高い
  hyottoko: { a: 124, b: 140, at: { el: [-54, -16], er: [54, -20], no: [-4, 34], mo: [36, 90], bl: [-56, -56], br: [54, -84] } },
};

export function dice(seed) {
  let s = (seed * 48271) % 2147483647 || 1;
  return () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;
}
/** その人にとっての向きを、紙の上の向きに。 */
export function toPaper([x, y], turn) {
  for (let i = 0; i < turn; i++) [x, y] = [-y, x];
  return [x + 0, y + 0];
}

/** こども向け: いつも、となりの弟と、ゆっくり。手は顔から出ず、動かすまえに「ここ！」と言っても置かない。顔だけが かわる。 */
export const kidsRound = (n) => ({ face: ROUNDS[n % ROUNDS.length].face, who: ['otouto'], slow: 0.55, edge: { x: 118, y: 150 } });

export function begin(round, seed = 1) {
  const r = typeof round === 'number' ? ROUNDS[round] : round;
  const luck = dice(seed);
  const g = { round, slow: r.slow ?? 1, edge: r.edge ?? EDGE, face: r.face, t: 0, i: -1, who: PEOPLE.otouto, turns: [], put: {}, heard: [], dir: [0, 0], base: [0, 0], x: 0, y: 0, lean: 0, moved: false, over: false, starts: [], events: [] };
  // みんなで: だれが どの紙を持つかは 毎回かわる。同じ人は なるべく つづかない
  const pool = r.turns ? null : r.who.length > 1 ? [...r.who, r.who[Math.floor(luck() * r.who.length)]] : null;
  if (pool) {
    for (let i = 0; i < pool.length; i++) {
      const rest = pool.filter((p) => count(pool, p) > count(g.turns, p) && p !== g.turns.at(-1));
      // のこりが つづいてしまう組にならないよう、多くのこっている人を先に
      const most = Math.max(...rest.map((p) => count(pool, p) - count(g.turns, p)));
      const pick = rest.filter((p) => count(pool, p) - count(g.turns, p) === most || luck() < 0.4);
      g.turns.push(pick[Math.floor(luck() * pick.length)]);
    }
  } else for (const [i] of PARTS.entries()) g.turns.push(r.turns ? r.turns[i] : r.who[0]);
  for (const _ of PARTS) g.starts.push((luck() < 0.5 ? -1 : 1) * (40 + luck() * 70));
  next(g);
  return g;
}
const count = (list, p) => list.filter((q) => q === p).length;

function next(g) {
  g.i++;
  g.heard = [];
  g.dir = [0, 0];
  g.lean = 0;
  g.moved = false;
  if (g.i >= PARTS.length) {
    g.over = true;
    return;
  }
  g.who = PEOPLE[g.turns[g.i]];
  g.whoId = g.turns[g.i];
  // 手は、その人のがわの はしから出てくる
  const [x, y] = toPaper([g.starts[g.i], 1], g.who.turn);
  const far = g.who.turn % 2 ? 150 : 196;
  g.base = g.who.turn % 2 ? [x * far, y] : [x, y * Math.min(far, g.edge === EDGE ? far : g.edge.y)];
  [g.x, g.y] = g.base;
}

/** 声をかける。word は right left up down soko。 */
export function say(g, word) {
  if (g.over) return;
  g.heard.push({ word, at: g.t + g.who.late });
  if (g.who.late) g.events.push({ type: 'huh' });
}
function hear(g, word) {
  if (word === 'soko') {
    if (g.edge !== EDGE && !g.moved) return void g.events.push({ type: 'wait' });
    const id = PARTS[g.i];
    g.put[id] = { x: g.x, y: g.y, r: g.lean * 0.6 };
    g.events.push({ type: 'put', id, x: g.x, y: g.y });
    next(g);
    return;
  }
  g.dir = toPaper(WORDS[word], g.who.turn);
  g.moved = true;
  g.events.push({ type: 'go', word });
}
const clamp = (v, m) => Math.max(-m, Math.min(m, v));
export function tick(g, dt) {
  if (g.over) return;
  g.t += dt;
  while (!g.over && g.heard.length && g.heard[0].at <= g.t) hear(g, g.heard.shift().word);
  if (g.over) return;
  const { sway } = g.who;
  const speed = g.who.speed * g.slow;
  g.base = [clamp(g.base[0] + g.dir[0] * speed * dt, g.edge.x), clamp(g.base[1] + g.dir[1] * speed * dt, g.edge.y)];
  // 酔った手は、進む向きと 直角に ゆれる
  const w = sway && g.moved ? Math.sin(g.t * 2.7) * sway : 0;
  g.x = clamp(g.base[0] + (g.dir[0] ? 0 : w), EDGE.x);
  g.y = clamp(g.base[1] + (g.dir[0] ? w : 0), EDGE.y);
  g.lean += (g.dir[0] * 0.2 - g.lean) * Math.min(1, dt * 5);
}

/* ---- できた顔を見る ---- */
/** お手本に どれだけ近いか。100 が そっくり。5 までのずれは 見て分からない。 */
export function score(face, put) {
  const at = FACES[face].at;
  const each = PARTS.map((p) => Math.max(0, Math.min(1, 1 - (Math.hypot(put[p].x - at[p][0], put[p].y - at[p][1]) - 5) / 75)));
  return Math.round((each.reduce((a, b) => a + b, 0) / PARTS.length) * 100);
}
/*
 * 顔のひとこと。できた顔の形から出る（くじは引かない）。hint は、まだ聞いていないときに見える字。
 * o: { el, er, no, mo, bl, br, a, b, at, pts, out }
 */
export const SAYINGS = [
  { id: 'odeko', hint: '口が 目より上', line: 'おでこで、いただきます。', when: (o) => o.mo.y < Math.min(o.el.y, o.er.y) - 14 },
  { id: 'nioi', hint: '口が 鼻より上', line: '食べたあとで、においがする。', when: (o) => o.mo.y < o.no.y - 14 && o.mo.y >= Math.min(o.el.y, o.er.y) - 14 },
  { id: 'gyaku', hint: '目と目が 入れかわる', line: '右と左がぎゃくに見える。', when: (o) => o.el.x > o.er.x + 14 },
  { id: 'yorime', hint: '目と目が 近すぎる', line: '鼻の先しか見えません。', when: (o) => Math.hypot(o.el.x - o.er.x, o.el.y - o.er.y) < 58 },
  { id: 'mayoko', hint: '目と目が 遠すぎる', line: '前だけ見えません。', when: (o) => o.er.x - o.el.x > (o.at.er[0] - o.at.el[0]) * 1.5 },
  { id: 'saka', hint: '目の高さが ちがう', line: 'この家、かたむいてない？', when: (o) => Math.abs(o.el.y - o.er.y) > 34 && Math.abs(o.el.x - o.er.x) > 50 },
  { id: 'gohan', hint: '目が 口より下', line: 'ごはんが近くてよく見える。', when: (o) => Math.max(o.el.y, o.er.y) > o.mo.y + 14 },
  { id: 'kuma', hint: 'まゆが 目の下', line: 'まゆげじゃなくて、クマです。', when: (o) => near(o.bl, o.el) || near(o.br, o.er) || near(o.bl, o.er) || near(o.br, o.el) },
  { id: 'hige', hint: 'まゆが 鼻より下', line: 'ひげ、のばしてみました。', when: (o) => Math.max(o.bl.y, o.br.y) > o.no.y + 12 },
  { id: 'tsunagaru', hint: 'まゆと まゆが つながる', line: 'まゆげは、1本です。', when: (o) => Math.abs(o.bl.x - o.br.x) < 62 && Math.abs(o.bl.y - o.br.y) < 16 },
  { id: 'ame', hint: '鼻が 目より上', line: '雨の日は鼻にはいる。', when: (o) => o.no.y < Math.min(o.el.y, o.er.y) - 16 },
  { id: 'tonari', hint: '鼻が 横のほう', line: 'となりの家はカレーだね。', when: (o) => Math.abs(o.no.x) > 52 },
  { id: 'naisho', hint: '口が 横のほう', line: 'ないしょ話なら、まかせて。', when: (o) => Math.abs(o.mo.x) > 58 },
  { id: 'iki', hint: '鼻と口が かさなる', line: '息ができない。', when: (o) => Math.hypot(o.no.x - o.mo.x, o.no.y - o.mo.y) < 28 },
  { id: 'bikkuri', hint: 'まゆが うんと上', line: 'えっ、もうお正月？', when: (o) => Math.min(o.el.y, o.er.y) - Math.max(o.bl.y, o.br.y) > 84 },
  { id: 'ago', hint: 'ぜんぶ 上のほう', line: 'あごが広くて、さむい。', when: (o) => Math.max(...o.pts.map((p) => p.y)) < 46 && Math.min(...o.pts.map((p) => p.y)) < -60 },
  { id: 'hiroi', hint: 'ぜんぶ 下のほう', line: 'おでこに年賀状が書ける。', when: (o) => Math.min(...o.pts.map((p) => p.y)) > -28 && Math.max(...o.pts.map((p) => p.y)) > 80 },
  { id: 'chikai', hint: 'ぜんぶ ぎゅっと集まる', line: 'みんな、近い近い。', when: (o) => spread(o.pts) < 70 },
  { id: 'soto', hint: '紙から はみ出す', line: 'だれか、拾ってください。', when: (o) => o.out > 0 },
  { id: 'futsuu', hint: 'お手本と そっくり', line: 'ふつうの顔ですみません。', when: (o) => o.score >= 88 },
];
/** まゆが、目のすぐ下にある。 */
const near = (b, e) => b.y > e.y + 10 && b.y < e.y + 70 && Math.abs(b.x - e.x) < 40;
function spread(pts) {
  const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  return Math.max(...pts.map((p) => Math.hypot(p.x - mx, p.y - my)));
}
export function look(face, put) {
  const { a, b, at } = FACES[face];
  const pts = PARTS.map((p) => put[p]);
  const o = { ...put, a, b, at, pts, out: pts.filter((p) => (p.x / a) ** 2 + (p.y / b) ** 2 > 1.12).length, score: score(face, put) };
  return { score: o.score, says: SAYINGS.filter((s) => s.when(o)).map((s) => s.id) };
}
/* ---- どこが ずれたか ---- */
/** 指1本ぶんの はば（紙の上で）。 */
export const FINGER = 16;
/** いちばん はなれて置いた部品。指1本ぶんより近ければ null。text は、置いた紙が どちらへ ずれたか。 */
export function worst(face, put) {
  const at = FACES[face].at;
  const all = PARTS.map((id) => ({ id, dx: put[id].x - at[id][0], dy: put[id].y - at[id][1] })).map((q) => ({ ...q, far: Math.hypot(q.dx, q.dy) }));
  const w = all.reduce((a, b) => (b.far > a.far ? b : a));
  if (w.far <= FINGER) return null;
  // かたほうが もう一方の 半分もあれば、ななめ
  const big = Math.max(Math.abs(w.dx), Math.abs(w.dy));
  const side = Math.abs(w.dx) >= big / 2 ? (w.dx > 0 ? '右' : '左') : '';
  const high = Math.abs(w.dy) >= big / 2 ? (w.dy > 0 ? '下' : '上') : '';
  return { id: w.id, far: w.far, text: `${NAMES[w.id]}が${side}${high}へ 指${Math.round(w.far / FINGER)}本ぶん` };
}
/** ひとことが 出ない顔の 言葉。点の はばで かわる。紙が すっかり かくれていたら、それを言う。 */
export function plainLine(put, pts) {
  // あとに置いた紙が、上に のる
  for (let i = 0; i < PARTS.length; i++) {
    const under = put[PARTS[i]];
    const over = PARTS.slice(i + 1).find((id) => Math.hypot(put[id].x - under.x, put[id].y - under.y) < 18);
    if (over) return `${NAMES[PARTS[i]]}は${NAMES[over]}の下で かくれんぼ。`;
  }
  if (pts >= 80) return 'おしい顔、と言われます。';
  if (pts >= 60) return 'ちょっと ねむそう、と言われます。';
  if (pts >= 40) return '見れば見るほどふしぎな顔。';
  return 'はじめまして、の顔です。';
}
/** はじめて聞くひとことを先に。同じなら、めずらしい順（遊んだ回数ではなく、聞いた数で）。 */
export function order(ids, heard) {
  return [...ids].sort((p, q) => (heard[p] ?? 0) - (heard[q] ?? 0));
}
