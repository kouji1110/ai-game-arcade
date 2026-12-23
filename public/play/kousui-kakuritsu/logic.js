// 降水確率: 空のしるしと、あしたの天気の決まり。画面は game.js。
//
// この町の天気は、目に見えない「天気のくずれ（前線）」が来ているかどうかで決まる。
// くずれが来ていれば 85% で降り、来ていなければ 8% で降る。
// 夕方に見えるしるしは、くずれが来ているときと来ていないときで、出やすさがちがう。
// 何の関係もない「しるし」（ねこ・茶柱）もまじっている。
// 「空をよく知る人」の予報は、見えたしるしから、降る確率をそのまま計算したもの。

export const PRIOR = 0.4; // くずれが来ている日のわりあい
export const RAIN_IF_FRONT = 0.85;
export const RAIN_IF_CLEAR = 0.08;
export const SIGNS_PER_DAY = 5;

/**
 * しるし。states の f はくずれが来ているときの出やすさ、n は来ていないとき（どちらも合計1）。
 * 町の言い伝えをもとにした、このゲームの中の決まり。
 */
export const SIGNS = [
  {
    id: 'baro',
    name: '玄関の気圧計',
    states: [
      { text: '針が下がっている', f: 0.7, n: 0.1 },
      { text: '針は動いていない', f: 0.25, n: 0.5 },
      { text: '針が上がっている', f: 0.05, n: 0.4 },
    ],
  },
  {
    id: 'sunset',
    name: '西の空',
    states: [
      { text: '夕焼けで赤い', f: 0.15, n: 0.55 },
      { text: '赤くならなかった', f: 0.85, n: 0.45 },
    ],
  },
  {
    id: 'kasagumo',
    name: '山のてっぺん',
    states: [
      { text: '笠のような雲がかかっている', f: 0.35, n: 0.04 },
      { text: '雲はかかっていない', f: 0.65, n: 0.96 },
    ],
  },
  {
    id: 'moon',
    name: '月',
    states: [
      { text: 'まわりに光の輪（かさ）', f: 0.4, n: 0.08 },
      { text: 'くっきり見える', f: 0.2, n: 0.6 },
      { text: '雲で見えない', f: 0.4, n: 0.32 },
    ],
  },
  {
    id: 'contrail',
    name: '飛行機雲',
    states: [
      { text: 'いつまでも消えない', f: 0.6, n: 0.25 },
      { text: 'すぐに消えた', f: 0.4, n: 0.75 },
    ],
  },
  {
    id: 'wind',
    name: '風',
    states: [
      { text: '南から、なまあたたかい', f: 0.55, n: 0.25 },
      { text: '北から、乾いている', f: 0.45, n: 0.75 },
    ],
  },
  {
    id: 'far',
    name: '遠くの山',
    states: [
      { text: '近くに見えるほどくっきり', f: 0.55, n: 0.3 },
      { text: 'かすんでいる', f: 0.45, n: 0.7 },
    ],
  },
  {
    id: 'radio',
    name: 'となりの市のラジオ',
    states: [
      { text: '「降水確率10%」', f: 0.05, n: 0.35 },
      { text: '「降水確率30%」', f: 0.1, n: 0.3 },
      { text: '「降水確率50%」', f: 0.2, n: 0.2 },
      { text: '「降水確率70%」', f: 0.3, n: 0.1 },
      { text: '「降水確率90%」', f: 0.35, n: 0.05 },
    ],
  },
  {
    id: 'knee',
    name: '松じいのひざ',
    states: [
      { text: '「ひざが痛む」と言っている', f: 0.45, n: 0.35 },
      { text: '何も言っていない', f: 0.55, n: 0.65 },
    ],
  },
  {
    id: 'cat',
    name: 'となりのねこ',
    states: [
      { text: '顔をしきりに洗っている', f: 0.5, n: 0.5 },
      { text: '丸くなって寝ている', f: 0.5, n: 0.5 },
    ],
  },
  {
    id: 'tea',
    name: '夕飯のお茶',
    states: [
      { text: '茶柱が立った', f: 0.15, n: 0.15 },
      { text: '茶柱は立たなかった', f: 0.85, n: 0.85 },
    ],
  },
];

const SIGN_BY_ID = new Map(SIGNS.map((s) => [s.id, s]));

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(rng, weights) {
  let r = rng();
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

/** 見えたしるし [{ id, s }] から、あした降る確率（0〜1）。 */
export function trueChance(obs) {
  let odds = PRIOR / (1 - PRIOR);
  for (const o of obs) {
    const st = SIGN_BY_ID.get(o.id).states[o.s];
    odds *= st.f / st.n;
  }
  const front = odds / (1 + odds);
  return front * RAIN_IF_FRONT + (1 - front) * RAIN_IF_CLEAR;
}

/** 1日分: 見えたしるし、降ったか、よく知る人の確率。 */
export function makeDay(rng) {
  const front = rng() < PRIOR;
  const ids = SIGNS.map((s) => s.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const obs = ids
    .slice(0, SIGNS_PER_DAY)
    .sort((a, b) => SIGNS.findIndex((s) => s.id === a) - SIGNS.findIndex((s) => s.id === b))
    .map((id) => {
      const sign = SIGN_BY_ID.get(id);
      return { id, s: pick(rng, sign.states.map((st) => (front ? st.f : st.n))) };
    });
  const rained = rng() < (front ? RAIN_IF_FRONT : RAIN_IF_CLEAR);
  return { obs, rained, chance: trueChance(obs) };
}

/** n 日分。降った日と降らなかった日が2日以上ずつある並びになるまで、決まった順に作りなおす。 */
export function makeRound(seed, n) {
  for (let k = 0; k < 50; k++) {
    const rng = mulberry32((seed + k * 7919) >>> 0);
    const days = Array.from({ length: n }, () => makeDay(rng));
    const wet = days.filter((d) => d.rained).length;
    if (wet >= 2 && n - wet >= 2) return days;
  }
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => makeDay(rng));
}

export const DAILY_DAYS = 7;
export const FREE_DAYS = 14;

/** 今日の7日（日本時間の日付 'YYYY-MM-DD' で決まる。だれでも同じ）。 */
export function dailyRound(ymd) {
  return makeRound(hashStr('kousui:' + ymd), DAILY_DAYS);
}

/** 1日の点。p は 0〜100 の%。降った日に100%なら100点、0%なら0点。50%ならいつも75点。 */
export function dayScore(p, rained) {
  const d = p / 100 - (rained ? 1 : 0);
  return Math.round(100 * (1 - d * d));
}

/** 0〜100 を 10 きざみにそろえる。 */
export function snap(p) {
  const v = Math.round(Number(p) / 10) * 10;
  return Math.min(100, Math.max(0, Number.isFinite(v) ? v : 50));
}

/** しるしの効きめを、ふつうの言葉で（終わりの画面に出す）。 */
export function effectWord(id, s) {
  const st = SIGN_BY_ID.get(id).states[s];
  const r = Math.log(st.f / st.n);
  if (Math.abs(r) < 0.05) return { word: '関係なし', dir: 0 };
  if (r >= 1.2) return { word: '強く「降る」へ', dir: 2 };
  if (r > 0) return { word: '少し「降る」へ', dir: 1 };
  if (r <= -1.2) return { word: '強く「降らない」へ', dir: -2 };
  return { word: '少し「降らない」へ', dir: -1 };
}

/** しるしのカードに付ける札。effectWord を、6文字までで。 */
export function effectTag(id, s) {
  const { dir } = effectWord(id, s);
  return { dir, word: dir ? `${Math.abs(dir) > 1 ? '強く' : '少し'}${dir > 0 ? '雨' : '晴れ'}へ` : '関係なし' };
}

export function signText(id, s) {
  const sign = SIGN_BY_ID.get(id);
  return { name: sign.name, text: sign.states[s].text };
}

/**
 * これまでの予報の記録（%ごとに 言った日数 と 降った日数）。
 * hist は { '70': [日数, 降った日数], ... }。こわれた値は捨てる。
 */
export function cleanHist(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (let p = 0; p <= 100; p += 10) {
    const v = raw[String(p)];
    if (Array.isArray(v) && v.length === 2) {
      const n = Math.max(0, Math.min(100000, v[0] | 0));
      const w = Math.max(0, Math.min(n, v[1] | 0));
      if (n > 0) out[String(p)] = [n, w];
    }
  }
  return out;
}

export function addHist(hist, p, rained) {
  const h = cleanHist(hist);
  const k = String(snap(p));
  const v = h[k] || [0, 0];
  h[k] = [v[0] + 1, v[1] + (rained ? 1 : 0)];
  return h;
}

/** 正直さの表の行: [{ p, n, wet, rate }]。 */
export function histRows(hist) {
  const h = cleanHist(hist);
  return Object.keys(h)
    .map(Number)
    .sort((a, b) => a - b)
    .map((p) => ({ p, n: h[p][0], wet: h[p][1], rate: Math.round((100 * h[p][1]) / h[p][0]) }));
}

/**
 * 運を抜いた点（見込みの点）。その日に本当に降る確率 c（0〜1）のもとで、p% と言ったときに平均して取れる点。
 * 降ったか降らなかったかに左右されない。p が c に近いほど高い。
 */
export function expectedScore(p, c) {
  const q = p / 100;
  return 100 * (1 - (c * (q - 1) * (q - 1) + (1 - c) * q * q));
}

/**
 * 1回分の読み: ps（言った%）と days（その日の chance）から、
 * 見込みの点（あなた・いつも50%・計算どおり）と、計算した%からの平均のずれ（%）。
 */
export function readSummary(ps, days) {
  let mine = 0;
  let half = 0;
  let best = 0;
  let gap = 0;
  const n = Math.min(ps.length, days.length);
  for (let i = 0; i < n; i++) {
    const c = days[i].chance;
    const calc = Math.round(c * 100);
    mine += expectedScore(ps[i], c);
    half += expectedScore(50, c);
    best += expectedScore(calc, c);
    gap += Math.abs(ps[i] - calc);
  }
  return {
    mine: Math.round(mine),
    half: Math.round(half),
    best: Math.round(best),
    gap: n ? Math.round(gap / n) : 0,
  };
}

/**
 * 読みのうまさを、ふつうの言葉で。「いつも50%」を0、計算どおりを1としたときの、どこまで来たかで決める。
 * 読まずに50%を続けた人を、わずかな差でほめない。
 */
export function readWord(ps, rd) {
  const same = ps.filter((p) => p === 50).length;
  if (ps.length && same * 2 > ps.length) return `${ps.length}日のうち${same}日が50%でした。空のしるしを1つ選んで、10%でも動かすと、当たり外れが見えてきます。`;
  const got = rd.best > rd.half ? (rd.mine - rd.half) / (rd.best - rd.half) : 0;
  if (got < 0) return '毎日50%と言うより低い点です。強く言い切って外れた日が、点を大きくけずりました。';
  if (got < 0.25) return '毎日50%と言うのと、ほとんど同じ点です。下の「しるしの強さ」で、大きく動かしてよいしるしが分かります。';
  if (got < 0.6) return '毎日50%と言うよりは、はっきり上です。まだ半分くらいは読みのがしています。';
  if (got < 0.9) return 'よく読めています。あとは、言い切ってよい日とそうでない日の差です。';
  return '計算した%とほとんど同じです。この町の空が読めています。';
}
