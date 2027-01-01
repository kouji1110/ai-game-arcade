/*
 * かつらむきの決まり。画面のことは何も知らない。長さはぜんぶ mm、時間は秒。
 *
 * 大根は、角度ごとの半径の列（skin）。刃のある所の半径が knife。
 *   むけた厚さ = skin[いまの角度] - knife。むいたあとの skin は、刃の通った所になる。
 * だから、1周すると、さっき自分がつけたでこぼこが、そのままもどってくる。このゲームの決まりは、これだけ。
 * 帯の長さは、本当に「むいた面積 ÷ 厚さ」になる。うすくむくほど長い。
 */
export const N = 720;
export const START = 92; // はじめの半径
export const CORE = 27; // ここまでむいたら、おしまい
export const TEAR = 0.35; // これよりうすいと切れる
export const PICKS = 2; // つまようじ
export const GUARD = 900; // はじめの90cm（1周半）は切れない。押し方をおぼえるあいだ
export const HELD = 300; // つないだあと30cmは、つまようじが支えていて切れない
/** 見た目の速さ（mm/秒）。長くなるほど、少しずつ速い */
export const speedAt = (metres) => 165 + 75 * Math.min(1, metres / 16);
const TOP = 20; // 刃の上がり下がりの速さ（mm/秒）
const DEEP = 17; // 刃は、これより深くは入らない。押しっぱなしだと1.4mでおしまい
const LAG = 0.11; // 押してから、その速さになるまで（秒）

export function rng(seed) {
  let a = (seed * 48271 + 11) % 2147483647 || 1;
  return () => ((a = (a * 48271) % 2147483647) / 2147483647);
}
/** でこぼこの大根。rough はでこぼこの大きさ（mm） */
export function daikon(seed, rough = 3.4) {
  const rnd = rng(seed);
  const waves = [2, 3, 5].map((n, i) => ({ n, a: rough * [0.55, 0.45, 0.16][i] * (0.75 + rnd() * 0.5), p: rnd() * Math.PI * 2 }));
  const skin = Array.from({ length: N }, (_, i) => START + waves.reduce((s, w) => s + w.a * Math.sin((i / N) * Math.PI * 2 * w.n + w.p), 0));
  return skin;
}

const BITE = 4; // 刃を入れなおす深さ
/** 刃を入れた所が、1周あとにがけにならないように、手前をななめにそぐ */
function slope(skin, at) {
  const W = 110;
  for (let i = 0; i <= W; i++) {
    const j = (((Math.floor(at) - i) % N) + N) % N;
    const u = 1 - i / W;
    skin[j] -= BITE * u * u * (3 - 2 * u);
  }
}
export function begin(seed, rough) {
  const skin = daikon(seed, rough);
  const top = skin[0];
  slope(skin, N - 1);
  return { skin, at: 0, knife: top - BITE, v: 0, mm: 0, area: 0, time: 0, turns: 0, picks: PICKS, torn: null, tears: [], safe: GUARD, thin: 99, done: null, mean: avg(skin) };
}
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
export const skinAt = (st, at) => {
  const x = ((at % N) + N) % N;
  const i = Math.floor(x);
  return st.skin[i] + (st.skin[(i + 1) % N] - st.skin[i]) * (x - i);
};
export const metres = (st) => st.mm / 1000;
export const thickness = (st) => (st.mm ? st.area / st.mm : 0);

/** dt 秒すすめる（dt は 1/60 くらいまで）。torn のあいだは止まっていて、mend で続く */
export function step(st, dt, hold) {
  if (st.done || st.torn) return st;
  st.v += ((hold ? -TOP : TOP) - st.v) * Math.min(1, dt / LAG);
  st.knife += st.v * dt;
  const go = speedAt(metres(st)) * dt;
  const turn = (go / (2 * Math.PI * st.mean)) * N;
  const from = st.at;
  const to = from + turn;
  st.time += dt;
  if (st.mm < st.safe && skinAt(st, to) - st.knife < 1) {
    st.knife = skinAt(st, to) - 1;
    st.v = Math.min(0, st.v);
  }
  if (skinAt(st, to) - st.knife > DEEP) {
    st.knife = skinAt(st, to) - DEEP;
    st.v = Math.max(0, st.v);
  }
  const t = skinAt(st, to) - st.knife;
  if (t < TEAR) {
    const at = metres(st);
    st.tears.push(at);
    st.torn = { at };
    if (st.picks > 0) st.picks--;
    else st.done = 'torn';
    return st;
  }
  // 通った所を、刃の高さにする
  const before = st.last ?? st.knife;
  for (let i = Math.ceil(from); i < to; i++) {
    const k = before + ((st.knife - before) * (i - from)) / turn;
    const j = i % N;
    st.mean += (Math.min(st.skin[j], k) - st.skin[j]) / N;
    st.skin[j] = Math.min(st.skin[j], k);
  }
  st.last = st.knife;
  st.turns += turn / N;
  st.at = to % N;
  st.now = t;
  st.thin = Math.min(st.thin, t);
  st.mm += go;
  st.area += go * t;
  if (st.knife < CORE) st.done = 'core';
  return st;
}
/** つまようじでとめて、続きから */
export function mend(st) {
  if (!st.torn || st.done) return st;
  st.torn = null;
  st.safe = Math.max(st.safe, st.mm + HELD);
  st.knife = skinAt(st, st.at + 1) - BITE;
  slope(st.skin, st.at);
  st.last = st.knife;
  st.v = 0;
  return st;
}

/** 帯の通り道。m までとどくと、そこの人や物が気づく。say は、そこで終わったときの1行 */
export const PLACES = [
  { m: 0, name: '台所', say: '台所から出られませんでした。' },
  { m: 1, name: '炊飯器', say: 'ごはんのほうが先にたけました。' },
  { m: 2, name: '冷蔵庫', say: '開けようとした弟が、あきらめました。' },
  { m: 2.95, name: 'ねこ', say: '頭にのせたまま動きません。' },
  { m: 3.7, name: 'のれん', say: 'のれんが1枚ふえました。' },
  { m: 4.7, name: 'こたつの父', say: 'みかんを置かれました。' },
  { m: 5.7, name: 'テレビ', say: '天気予報の人の顔がかくれました。' },
  { m: 6.6, name: 'おばあちゃん', say: '首にまいて、また寝ました。' },
  { m: 7.6, name: 'げた箱', say: '長ぐつの中に入りました。' },
  { m: 8.4, name: '雪だるま', say: 'マフラーになりました。' },
  { m: 9.1, name: 'ポスト', say: '朝いちばんに集められます。' },
  { m: 9.55, name: '街灯', say: '向かいの人が、窓からこちらを見ています。' },
  { m: 10, name: '向かいの鍋', say: '3人とも、箸が止まっています。' },
];
export const GOAL = 10;
export const placeAt = (m) => PLACES.findLast((p) => m >= p.m) ?? PLACES[0];
export const nextPlace = (m) => PLACES.find((p) => m < p.m) ?? null;
/** 鍋に入ったあとは、50cmで1杯 */
export const bowls = (m) => Math.max(0, Math.floor((m - GOAL) / 0.5 + 1e-9));
export function dish(mm) {
  if (mm >= 5.6) return 'おでんにするなら、ちょうどいい厚さ。';
  if (mm >= 4.2) return 'みそ汁の具くらいの厚さ。';
  if (mm >= 3) return 'サラダくらいの厚さ。';
  if (mm >= 2.2) return '新聞の見出しが、透けて読めます。';
  return '新聞の小さい字まで、透けて読めます。';
}
export const show = (m) => (Math.floor(m * 100 + 1e-6) / 100).toFixed(2);
