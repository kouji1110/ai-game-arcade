/*
 * 「走る側」の、画面のない全部。こんどは、あなたが子どもで、鬼が「だるまさんがころんだ」を言う。
 *
 * 鬼は、くじでは言わない。言い方は 9つの間のならび（rows）で、1回ごとに1段ずつ使う。
 * 町の鬼は、それぞれくせのある言い方を持っている。「さっきの自分」と「友だち」は、本当に人が押したときの間、そのまま。
 * 間のならびのほかに、くせを持つ鬼が2人いる。keen: 足音が聞こえるあいだ、その倍の速さで言う（耳が先に立つ: g.ear）。
 * holds: 「だ」をのばしてから、ふりむくまでの秒（回ごと。手が先にあがる: raiseOf）。
 */
import { CREEP, FASTEST, KIDS, PHRASE, TOUCH, TURN, lottery } from './logic.js';

const N = PHRASE.length;
export const CHANTS = 6; // 日がくれるまでに、鬼が言う回数
export const BEFORE = 0.7; // かべをむいてから、1文字めまで
export const STARE = 1.5; // ふりむいて見ている秒
const even = (b) => Array(N - 1).fill(b);
/** 間は「○文字めを言ったあと、つぎの文字まで」。at(3, 2.2) は、4文字めの前が 2.2秒。 */
const but = (row, ...more) => {
  const out = [...row];
  for (const [i, b] of more) out[i] = b;
  return out;
};

/**
 * me: この鬼から逃げるときの、あなた。call: 上の帯に出す、短い名前。rows: 1回ごとの言い方。need: farOf。
 * はじめの2回は、その人のくせがそのまま出る。あとの回は、くせのある所が動く。
 * 友だちのリンクは走る人の番号（RUNNERS）だけを持つので、鬼は、ここの終わりに足す。
 */
export const ONI = [
  { id: 'tokei', need: 0.6, name: '時計屋さん', me: 'mio', note: 'いつも同じ速さで 言う', rows: [even(0.42), even(0.42), even(0.42), even(0.42), even(0.42), even(0.42), even(0.42), even(0.42)] },
  { id: 'ana', need: 0.58, name: '早口の アナウンサー', call: 'アナウンサー', me: 'gen', note: '息つぎの あとは、一気に 言う', rows: [but(even(0.2), [4, 1.5]), but(even(0.2), [4, 1.5]), but(even(0.2), [2, 1.3]), but(even(0.2), [6, 1.7]), but(even(0.2), [3, 1.1], [6, 1.1]), but(even(0.2), [7, 1.8]), but(even(0.2), [1, 1.6]), but(even(0.2), [5, 1.4])] },
  { id: 'hic', need: 0.72, name: 'しゃっくりの 人', me: 'non', note: 'ひっく、で 3文字 出る', rows: [[0.5, 0.5, 0.15, 0.15, 0.5, 0.5, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5, 0.15, 0.15, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.15, 0.15], [0.5, 0.15, 0.15, 0.5, 0.5, 0.15, 0.15, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.15, 0.15, 0.5], [0.5, 0.5, 0.15, 0.15, 0.5, 0.5, 0.5, 0.15, 0.15], [0.5, 0.5, 0.5, 0.15, 0.15, 0.5, 0.5, 0.5, 0.5], [0.15, 0.15, 0.5, 0.5, 0.5, 0.5, 0.5, 0.15, 0.15]] },
  { id: 'enka', need: 0.72, name: '演歌の 先生', me: 'tama', note: 'いい所で、好きなだけ のばす', rows: [but(even(0.34), [6, 1.6]), but(even(0.34), [6, 2.2]), but(even(0.34), [6, 1.1]), but(even(0.34), [8, 1.9]), but(even(0.34), [2, 1.4], [6, 0.9]), but(even(0.34), [8, 1.2]), but(even(0.34), [6, 2.6]), but(even(0.34), [8, 2.4])] },
  { id: 'jii', need: 0.76, name: 'ねむい じいちゃん', call: 'じいちゃん', me: 'futago', note: 'だんだん ねむって、はっと 起きる', rows: [[0.4, 0.5, 0.65, 0.85, 2, 0.15, 0.15, 0.15, 0.15], [0.45, 0.6, 0.9, 1.9, 0.15, 0.15, 0.15, 0.15, 0.15], [0.35, 0.45, 0.55, 0.7, 0.9, 1.1, 2.2, 0.15, 0.15], [0.5, 0.7, 2.4, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15], [0.4, 0.5, 0.6, 0.8, 1, 1.9, 0.15, 0.15, 0.15], [0.35, 0.4, 0.5, 0.6, 0.7, 0.85, 1, 1.9, 0.15], [0.45, 0.7, 1.1, 2, 0.15, 0.15, 0.15, 0.15, 0.15], [0.4, 0.5, 0.65, 0.85, 2, 0.15, 0.15, 0.15, 0.15]] },
  { id: 'bucho', need: 0.92, name: 'カメの 部長', me: 'haka', note: 'とても おそい。でも、首だけは 速い', rows: [but(even(0.9), [8, 0.15]), but(even(0.9), [7, 0.15], [8, 0.15]), but(even(0.9), [8, 0.15]), but(even(0.9), [6, 0.15], [7, 0.15], [8, 0.15]), but(even(0.9), [8, 1.8]), but(even(0.9), [7, 0.15], [8, 0.15]), but(even(0.9), [5, 0.15], [6, 0.15], [7, 0.15], [8, 0.15]), but(even(0.9), [8, 0.15])] },
  { id: 'mimi', need: 0.8, keen: 2.5, name: 'みみの いい ばあちゃん', call: 'ばあちゃん', me: 'gen', note: '足音がすると 早口になる', rows: [even(0.62), even(0.62), but(even(0.55), [4, 1.1]), but(even(0.7), [7, 0.3], [8, 0.3]), even(0.5), but(even(0.6), [2, 1.2], [8, 0.3]), but(even(0.75), [0, 0.3], [1, 0.3]), even(0.55)] },
  { id: 'shashin', need: 0.8, holds: [1.3, 2.2, 0.9, 2.8, 1.6, 3.2, 0.8, 2.4], name: 'しゃしん屋さん', me: 'mio', note: '「だ」をのばす。手を 見て', rows: [even(0.3), even(0.3), but(even(0.3), [4, 0.8]), even(0.24), but(even(0.34), [8, 0.7]), even(0.28), even(0.4), even(0.26)] },
];
/** 走る人のことば。止まりにくさは、走ってみるまで分からないので、先に1行で言う。 */
export const FEET = {
  mio: 'すぐ 止まれる',
  gen: '速い。止まるのが すこし おそい',
  non: 'くつ下みたいに すべる',
  tama: '止まっても、風船が すこし ゆれている',
  futago: '2人で 走る。止まるのも 2人ぶん',
  haka: 'ふつうに 走って、ふつうに 止まる',
};
const SETTLE = 0.3; // 風船が しずまるまで（logic.js の seen と同じ）

const lengthOf = (row) => row.reduce((a, b) => a + b, 0);
const holdOf = (habit, i) => habit.holds?.[i % habit.holds.length] ?? 0;
/** まちがえずに、ぎりぎりまで走ったときの、1回ぶんの長さ（m） */
export const bestOf = (row, me, hold = 0, keen = 1) => {
  const k = KIDS[me];
  const t = BEFORE + lengthOf(row) / keen + TURN + hold - (k.sway ? SETTLE : 0);
  return Math.max(0.2, k.top * (t - k.stop / 2 - 0.11));
};
/** はじめの線までの遠さ。いちばんうまく走ったときの need 倍で、ちょうどとどく。 */
export const NEED = 0.7;
export function farOf(rows, me, need = NEED, habit = {}) {
  let all = 0;
  for (let i = 0; i < CHANTS; i++) all += bestOf(rows[i % rows.length], me, holdOf(habit, i), habit.keen);
  return Math.min(30, Math.max(5, TOUCH + all * need));
}

/** 人の押した間を、鬼の言い方に。とちゅうで終わった回は、使わない。 */
export const tidy = (rows) =>
  (Array.isArray(rows) ? rows : [])
    .filter((r) => Array.isArray(r) && r.length === N - 1 && r.every((b) => Number.isFinite(b) && b > 0))
    .slice(-CHANTS)
    .map((r) => r.map((b) => read(write(b))));

/* ---- 送るリンク: 走る人1文字と、1回9文字。1文字が、つぎの文字までの間（0.15〜6.0秒） ---- */
const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GROW = (6 / FASTEST) ** (1 / 61);
const write = (b) => LETTERS[Math.max(0, Math.min(61, Math.round(Math.log(b / FASTEST) / Math.log(GROW))))];
const read = (q) => Math.round(FASTEST * GROW ** LETTERS.indexOf(q) * 1000) / 1000;
export const LINK = '#watashi-ga-oni=';
export const RUNNERS = ['mio', 'gen', 'non', 'tama', 'futago', 'haka'];
/** took: 送る人が、自分の言い方から何回めで逃げきったか（0 は、まだ） */
export const pack = (rows, me, took = 0) => `${LINK}${RUNNERS.indexOf(me)}${took}${tidy(rows).map((r) => r.map(write).join('')).join('')}`;
export function unpack(hash) {
  const m = /^#watashi-ga-oni=([0-5])([0-8])((?:[0-9a-zA-Z]{9}){1,8})$/.exec(String(hash ?? ''));
  if (!m) return null;
  return { me: RUNNERS[Number(m[1])], took: Number(m[2]), rows: m[3].match(/.{9}/g).map((r) => [...r].map(read)) };
}

/* ---- 1回ぶん ---- */
/** friends: いっしょに走る子。鬼の言い方を知らないので、見つもりで止まる。 */
export function start(rows, me, seed = 1, need = NEED, habit = {}) {
  const r = lottery(seed);
  const far = farOf(rows, me, need, habit);
  const pool = RUNNERS.filter((id) => id !== me && id !== 'futago');
  const first = Math.floor(r() * pool.length);
  const friends = [pool[first], pool[(first + 2) % pool.length]];
  const kid = (id, lane, d) => ({ ...KIDS[id], id, lane, d, v: 0, step: r() * 6, freshAt: -9, out: false, moved: '', guessAt: 0 });
  return { rows, habit, ear: 0, heard: [], far, t: 0, pt: 0, chant: 1, said: 0, phase: 'wall', over: '', next: BEFORE, me: { ...kid(me, 0, far), step: 0 }, friends: friends.map((id, i) => kid(id, i ? 0.62 : -0.62, far - 0.4 + r() * 0.8)), log: [], runs: [] };
}
export const rowOf = (g) => g.rows[(g.chant - 1) % g.rows.length];
/** 走りつづけたら、ふりむかれるまで あと何秒か。 */
export function until(g) {
  if (g.phase !== 'wall') return g.lookAt - g.pt;
  const keen = g.habit.keen ?? 1;
  const after = TURN + holdOf(g.habit, g.chant - 1);
  const rest = lengthOf(rowOf(g).slice(g.said));
  return g.said ? (g.next - g.pt + rest) / keen + after : g.next - g.pt + rest / keen + after;
}
/** のばしている「だ」の終わりに、手があがっていく（0〜1） */
export const RAISE = 0.8;
export const raiseOf = (g) => (g.habit.holds && g.phase !== 'wall' ? Math.max(0, Math.min(1, 1 - (g.lookAt - g.pt) / RAISE)) : 0);
const brake = (k, dt) => Math.max(0, k.v - (k.top / k.stop) * dt);
function move(g, k, go, dt) {
  const was = k.v;
  k.v = go ? Math.min(k.top, k.v + k.top * 4.5 * dt) : brake(k, dt);
  if (was && !k.v) k.freshAt = g.t;
  k.d = Math.max(0, k.d - k.v * dt);
  k.step += (k.v / (k.tall * 0.42)) * dt * Math.PI;
}
/** いっしょに走る子は、この回の はじめの速さが、さいごまで続くと思っている。 */
function dares(g, k) {
  if (!g.said) return false;
  const row = rowOf(g);
  const heard = row.slice(0, g.said - 1).slice(-3);
  const tempo = heard.length ? lengthOf(heard) / heard.length : 0.4;
  return ((N - g.said) * tempo) / (g.habit.keen ?? 1) - (g.pt - g.saidAt) > k.stop + k.margin + 0.35 && k.d > 2.2;
}
/** go: 押しているか。言った文字があれば 'say'、ふりむいたら 'look'、むきなおったら 'wall' を返す。 */
export function tick(g, dt, go) {
  if (g.over) return '';
  g.t += dt;
  g.pt += dt;
  let news = '';
  const { me } = g;
  move(g, me, go, dt);
  // 足音が聞こえると、耳が立って、そのぶん早く言う
  if (g.habit.keen) {
    const hears = g.phase === 'wall' && me.v > CREEP;
    g.ear = Math.max(0, Math.min(1, g.ear + (hears ? dt / 0.25 : -dt / 0.3)));
    if (g.phase === 'wall' && g.said) g.next -= dt * (g.habit.keen - 1) * g.ear;
  }
  if (g.phase !== 'look') {
    for (const k of g.friends) if (!k.out) move(g, k, g.phase === 'wall' && dares(g, k), dt);
    if (me.v > CREEP) {
      const last = g.runs.at(-1);
      if (last && last.chant === g.chant && g.pt - last.to < 0.05) last.to = g.pt;
      else g.runs.push({ chant: g.chant, from: g.pt, to: g.pt });
    }
    if (me.d <= TOUCH) {
      g.over = 'touch';
      return 'over';
    }
  }
  if (g.phase === 'wall' && g.pt >= g.next) {
    g.said++;
    g.saidAt = g.pt;
    (g.heard[g.chant - 1] ??= []).push(g.pt);
    news = 'say';
    if (g.said === N) {
      g.phase = 'turn';
      g.lookAt = g.pt + TURN + holdOf(g.habit, g.chant - 1);
      g.hurried = g.ear > 0.5; // 「だ」を言ったとき、足音を聞いていたか
    } else g.next = g.pt + rowOf(g)[g.said - 1];
  } else if (g.phase === 'turn' && g.pt >= g.lookAt) {
    g.phase = 'look';
    news = 'look';
    for (const k of g.friends) {
      if (k.out) continue;
      if (k.v > CREEP) {
        k.moved = 'body';
        k.out = true;
      }
      k.v = 0;
    }
    if (me.v > CREEP) me.moved = 'body';
    else if (me.sway && g.t - me.freshAt < SETTLE) me.moved = 'balloon';
  } else if (g.phase === 'look') {
    if (me.v > CREEP) me.moved ||= 'press';
    if (!me.moved && g.pt >= g.lookAt + STARE) {
      if (g.chant >= CHANTS) {
        g.over = 'dusk';
        return 'over';
      }
      g.chant++;
      Object.assign(g, { said: 0, pt: 0, phase: 'wall', next: BEFORE });
      return 'wall';
    }
  }
  if (me.moved) {
    g.over = 'caught';
    return news || 'over';
  }
  return news;
}
export const won = (g) => g.over === 'touch';
/** 負けたときに言う1行。本当に起きたことだけ。 */
export function why(g) {
  const { me } = g;
  if (g.over === 'dusk') return `あと${(me.d - TOUCH).toFixed(1)}m。\nもうすこし ぎりぎりまで 走らないと、日が くれる。`;
  if (me.moved === 'balloon') return `体は 止まっていた。でも、風船が まだ ゆれていた。\n手まで、あと${(me.d - TOUCH).toFixed(1)}m。`;
  if (me.moved === 'press') return `見られているのに 走った。\n手まで、あと${(me.d - TOUCH).toFixed(1)}m。`;
  const left = `手まで、あと${Math.max(0.1, me.d - TOUCH).toFixed(1)}m。`;
  if (g.habit.holds) return `「だ」は、のばしているだけ。\n手が あがりきる前に はなせば まにあった。\n${left}`;
  if (g.hurried) return `足音を 聞かれて、早口に なっていた。\n${left}`;
  const row = rowOf(g);
  const late = me.v / (me.top / me.stop);
  const sudden = row.at(-1) < (lengthOf(row) / row.length) * 0.6;
  return `${sudden ? 'さいごの「だ」が 急に 来た。' : me.v > me.top * 0.97 ? 'ふりむかれるまで、走っていた。' : `あと${Math.max(0.1, late).toFixed(1)}秒 早く はなせば、まにあった。`}\n手まで、あと${Math.max(0.1, me.d - TOUCH).toFixed(1)}m。`;
}
