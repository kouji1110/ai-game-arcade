/*
 * じゃんけん1回ぶんの決まり（画面のことは何も知らない）。
 * 時刻はすべて秒で、「ぽん」が 0。相手の手は、ぽんより前にひらきはじめる（tell 秒前）。
 * こちらは、ぽんのあと 0.2 秒までなら、おくれて出してもばれない。最後に押した手と、その時刻だけが数えられる。
 */
export const LIMIT = 0.2;
/** これより早い手は「はやい」。1回めはやりなおし、2回めからは負け。 */
export const EARLY = 0.3;
/** ここまでに出さなければ、出しそこね。 */
export const GIVE_UP = 0.8;
export const NEED = 3;
export const NAMES = ['グー', 'チョキ', 'パー'];
/** h に勝つ手、h に負ける手。 */
export const over = (h) => (h + 2) % 3;
export const below = (h) => (h + 1) % 3;
/** 課長が、こちらの手を見て決める時刻。まだ出ていなければ、CATCH まで待って、見てから勝つ手を出す。 */
export const SETTLE = -0.14;
export const CATCH = 0.13;

/*
 * beat: 拍の長さ。tell: ぽんの何秒前にひらきはじめるか。open: ひらききるまで。
 * never: 同じ手を続けない。says: 出す手を先に言う（いつも本当）。fake: うその手を見せてから変える（秒）。
 * two: ふたりで出す。sees: こちらの手を見てから決める。lose: 負けたほうが得。slow: 拍の長さが毎回ちがう。
 */
export const PEOPLE = [
  { id: 'yuu', name: 'いとこのユウ', prize: 'さいごのみかん', note: 'ユウは、早く出しすぎる', beat: 0.8, tell: 1.15, open: 0.16 },
  { id: 'baa', name: 'ばあちゃん', prize: 'テレビのチャンネル', note: 'ばあちゃんのチョキは、昔のチョキ', beat: 0.82, tell: 0.78, open: 0.34 },
  { id: 'mio', name: 'ミオ', prize: '窓ぎわの席', note: 'ミオ「同じ手は、続けて出さない」', beat: 0.66, tell: 0.4, open: 0.1, never: true },
  { id: 'jii', name: 'じいちゃん', prize: 'さいごのからあげ', note: '', beat: 0.7, tell: 0.1, open: 0.08, says: true },
  { id: 'kuro', name: '配達のクロダさん', prize: 'あたたかい缶コーヒー', note: '手ぶくろは、とらない主義', beat: 0.68, tell: 0.62, open: 0.14, mitten: true },
  { id: 'futa', name: 'ふたごのアオとソラ', prize: 'ブランコ', note: 'ふたりで来た。勝つほうの手になる', beat: 0.76, tell: 0.9, open: 0.14, two: true },
  { id: 'dai', name: '大工のダイさん', prize: 'こたつの、いちばんいい所', note: 'ダイさんは、1回うそをつく', beat: 0.72, tell: 0.4, open: 0.1, fake: 1.0 },
  { id: 'kacho', name: '課長', prize: '年末の休み', note: '課長「お先にどうぞ。見てますから」', beat: 0.8, tell: 0.14, open: 0.08, sees: true },
  { id: 'tomi', name: '大家のトミさん', prize: '町内会長', note: '負けたら、やらなくていい。負けよう', beat: 0.72, tell: 0.7, open: 0.14, lose: true },
  { id: 'bucho', name: '部長', prize: '町でいちばんの称号', note: '部長の「ぽん」が、いつ来るか', beat: 2, tell: 1.1, open: 0.5, slow: true },
];
/*
 * かちぬきにだけ来る人。目の速さではなく、頭で当てる。くせは、いつも本当。
 * mirror: こちらが前に出した手（前の相手に出した手でも）を、そのまま出す。liar: 言った手だけは、出さない。only: いつもこの手。
 */
export const GUESTS = [
  { id: 'kagami', name: 'かがみの人', note: 'かがみの人は、あなたの前の手を出す', beat: 0.86, tell: 0.03, open: 0.06, mirror: true },
  { id: 'chocho', name: 'となり町の町長', note: '', beat: 0.9, tell: 0.08, open: 0.08, liar: true },
  { id: 'toko', name: '床屋のモリさん', note: '床屋のモリさんは、チョキしか出さない', beat: 0.62, tell: 0.02, open: 0.05, only: 1 },
];
const COMERS = [...PEOPLE, ...GUESTS];

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const other = (r, h) => (h + 1 + Math.floor(r() * 2)) % 3;

/** 1組の勝負。speed が小さいほど速い（かちぬき用）。mine は、こちらが前に出した手。 */
export function open(who, seed, speed = 1, mine = 0) {
  const g = { who, r: rng(seed), speed, mine, me: 0, you: 0, n: 0, early: 0, last: null, th: null, over: false };
  next(g);
  return g;
}
/** 次の1回を用意する。draw はあいこのあと（拍が短い）。 */
export function next(g, draw = false) {
  const { who, r } = g;
  const s = g.speed * (draw ? 0.9 : 1);
  let hand = Math.floor(r() * 3);
  if (who.never && g.last !== null) hand = other(r, g.last);
  if (who.mirror) hand = g.mine;
  if (who.only !== undefined) hand = who.only;
  const th = { hands: [hand], keys: [], beat: who.slow ? 1.5 + r() * 1.7 : who.beat * s, draw, pick: null, at: null, done: null, t0: 0, open: who.open };
  if (who.two) th.hands.push(Math.floor(r() * 3));
  if (who.sees) th.hands = [];
  else {
    const tell = who.tell * (who.slow ? 1 : g.speed);
    if (who.fake) th.keys.push({ t: -who.fake * g.speed, hands: [other(r, hand)] });
    th.keys.push({ t: -tell, hands: th.hands });
  }
  if (who.liar) th.says = other(r, hand);
  else if (who.says) th.says = hand;
  /** はじまりの時刻: じゃん・けん・ぽん（あいこのあとは、あいこで・しょ）。 */
  th.t0 = -th.beat * (draw ? 1 : 2) - 0.45;
  g.th = th;
  g.n++;
  return th;
}
/** いま相手の手がどう見えるか: 前の形 from から to へ、k（0〜1）だけひらいている。 */
export function seen(th, t, i = 0) {
  let from = 0;
  let to = 0;
  let k = 1;
  for (const q of th.keys) {
    if (t < q.t) break;
    from = to;
    to = q.hands[Math.min(i, q.hands.length - 1)];
    k = Math.min(1, (t - q.t) / th.open);
  }
  return { from, to, k };
}
/** 手を出す。返すのは 'early'（はやい）か 'ok' か null（もう決まっている）。 */
export function press(g, h, t) {
  const th = g.th;
  if (th.done) return null;
  if (t < -EARLY && !g.who.sees) {
    g.early++;
    th.done = { kind: 'early', lost: g.early > 1 };
    if (g.early > 1) point(g, false);
    return 'early';
  }
  if (th.pick === h) return null;
  // おくれすぎた手は、出し直しではなく「あとだし」。先に出してある手は、そのまま生きる。
  if (th.pick !== null && t > LIMIT) return null;
  th.pick = g.mine = h;
  th.at = t;
  return 'ok';
}
/** 時刻 t まで進める。決まったら th.done が入る。 */
export function step(g, t) {
  const th = g.th;
  if (th.done) return th.done;
  if (g.who.sees && !th.hands.length) {
    const show = (hand, at) => {
      th.hands = [hand];
      th.keys.push({ t: at, hands: th.hands });
    };
    if (t >= SETTLE && th.pick !== null && th.at <= t) show(over(th.pick), t);
    else if (t >= CATCH) show(Math.floor(g.r() * 3), t);
  }
  if (th.pick === null) {
    if (t < GIVE_UP) return null;
    th.done = { kind: 'none', won: false };
    point(g, false);
  } else if (th.at > LIMIT) {
    th.done = { kind: 'late', late: th.at, won: false };
    point(g, false);
  } else if (t > LIMIT + 0.02) {
    const v = versus(th.pick, th.hands);
    if (v === 0) th.done = { kind: 'draw', late: th.at };
    else {
      const won = v > 0 !== !!g.who.lose;
      th.done = { kind: 'hand', won, beat: v > 0, late: th.at };
      point(g, won);
    }
  }
  // 出しそこねても、おくれても、相手の手は見えている
  g.last = th.hands[0];
  return th.done;
}
/** 何人で出しても同じ決まり: 手が2種類なら勝ち負け、1種類か3種類ならあいこ。 */
export function versus(mine, hands) {
  const kinds = new Set([mine, ...hands]);
  if (kinds.size !== 2) return 0;
  const [a, b] = [...kinds];
  return (over(b) === a ? a : b) === mine ? 1 : -1;
}
function point(g, won) {
  if (won) g.me++;
  else g.you++;
  if (g.me >= NEED || g.you >= NEED) g.over = true;
}

/* ---- かちぬき: 1回ごとに相手が変わり、3回負けたら終わり。 ---- */
export const LIVES = 3;
/** n 人め（0から）。だんだん速くなり、さいごは7割の時間。 */
export function rush(seed, n) {
  const r = rng(seed * 7919 + Math.floor(n / COMERS.length) * 104729);
  const order = COMERS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  // かがみの人は、前の手がないと来られない
  if (COMERS[order[0]].mirror) [order[0], order[1]] = [order[1], order[0]];
  return { who: COMERS[order[n % COMERS.length]], speed: Math.max(0.7, 1 - n * 0.012), seed: seed * 31 + n * 977 };
}
