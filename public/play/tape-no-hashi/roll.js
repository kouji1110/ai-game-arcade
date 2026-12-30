/*
 * テープ1本の決まり。画面のことは知らない。長さは cm、横は K 本の細い列に分けて考える。
 * e[k] = その列が、どこまで使われたか。小さい列ほど、取りのこされて長くのびている（＝そこが「はし」のいちばん先）。
 * 取りのこされた細いところを引いていくと、となりの列の e まで来たときに、となりも一緒についてくる。
 */
export const K = 40;
/** 1周の長さ */
export const TURN = 24;
/** 「はばいっぱい」と言ってよい列の数 */
export const WIDE = K * 0.8;
const STEP = 0.1;
/** つめが、はしにかかる広さ */
export const NAIL = 0.62;

export const mod = (v, n = TURN) => ((v % n) + n) % n;
/** 1周のうえでの、b から a までの近いほうの差 */
export const gap = (a, b) => mod(a - b + TURN / 2) - TURN / 2;

/** 新しいテープ。shape(k) = その列が使われた長さ */
export function make(shape = () => 0, more = {}) {
  return { e: Array.from({ length: K }, (_, k) => shape(k)), lift: Array(K).fill(0), fold: null, marks: [], soft: 1, ...more };
}
export const copy = (r) => ({ ...r, e: [...r.e], lift: [...r.lift], fold: r.fold && [...r.fold], marks: r.marks.map((m) => ({ ...m })) });

/** つめで横にこする。p = 1周の中の場所、c0〜c1 = 列。返すのは、かかった列の数 */
export function rub(r, p, c0, c1, by = 0.5) {
  const [a, b] = [Math.max(0, Math.floor(Math.min(c0, c1))), Math.min(K - 1, Math.floor(Math.max(c0, c1)))];
  let hit = 0;
  for (let k = a; k <= b; k++) {
    if (Math.abs(gap(p, r.e[k])) > NAIL) continue;
    hit++;
    r.lift[k] = Math.min(1, r.lift[k] + by);
  }
  return hit;
}
/** 何もない所をこすると、はしにそっくりなきずがつく */
export function scratch(r, p, c0, c1) {
  const [a, b] = [Math.max(0, Math.min(c0, c1)), Math.min(K, Math.max(c0, c1))];
  if (b - a < 3) return;
  const k = Math.min(K - 1, Math.floor((a + b) / 2));
  r.marks.push({ p: r.e[k] + mod(p - r.e[k]), a, b });
  if (r.marks.length > 24) r.marks.shift();
}
/** きずは、その上のテープが使われるとなくなる */
const wipe = (r) => {
  r.marks = r.marks.filter((m) => r.e[Math.min(K - 1, Math.floor((m.a + m.b) / 2))] <= m.p);
};

/** 折ってあるはしは、こすらなくても起きる */
export function unfold(r) {
  if (!r.fold) return false;
  for (let k = r.fold[0]; k < r.fold[1]; k++) r.lift[k] = 1;
  return true;
}
/**
 * 光らせる所: いちばん取りのこされたはし。ただし細い糸（6列まで）で、両どなりが2周より深いみぞのものは、
 * どこまで引いても何にもつながらないので、数えない。
 */
export function goal(r) {
  let best = Infinity;
  for (let k = 0; k < K; k++) {
    let end = k;
    while (end + 1 < K && Math.abs(r.e[end + 1] - r.e[k]) <= 0.5) end++;
    const walled = (n) => n < 0 || n >= K || r.e[n] - r.e[k] > TURN * 2;
    const thread = end - k < 6 && walled(k - 1) && walled(end + 1);
    if (!thread) best = Math.min(best, r.e[k]);
    k = end;
  }
  return Number.isFinite(best) ? best : Math.min(...r.e);
}
/** 起きている列のうち、c にいちばん近いひとつながり。なければ null */
export function tipNear(r, c) {
  let best = null;
  for (let k = 0; k < K; k++) {
    if (r.lift[k] < 1) continue;
    let end = k;
    while (end + 1 < K && r.lift[end + 1] >= 1 && Math.abs(r.e[end + 1] - r.e[end]) < 1.5) end++;
    const far = c < k ? k - c : c > end ? c - end : 0;
    if (!best || far < best.far) best = { from: k, to: end, far };
    k = end;
  }
  if (!best) return null;
  let tip = best.from;
  for (let k = best.from; k <= best.to; k++) if (r.e[k] < r.e[tip]) tip = k;
  let [a, b] = [tip, tip];
  const near = (k) => k >= 0 && k < K && r.lift[k] >= 1 && Math.abs(r.e[k] - r.e[tip]) <= 0.5;
  while (near(a - 1)) a--;
  while (near(b + 1)) b++;
  return { a, b: b + 1, s: r.e[tip] };
}
/** 引きはじめる */
export const grab = (tip) => ({ a: tip.a, b: tip.b, from: tip.s, s: tip.s, worn: 0, cut: [[tip.a, tip.b]], gone: false });

/**
 * cm だけ引く。steer = -1（左）〜1（右）、speed = 1秒に何 cm。
 * 返すのは起きたこと: 'join'（となりがつながった）、'tear'（新しくさけた）、'snap'（切れた）
 */
export function pull(r, t, cm, steer = 0, speed = 0) {
  const seen = new Set();
  for (let left = cm; left > 1e-9 && !t.gone; left -= STEP) {
    const h = Math.min(STEP, left);
    t.s += h;
    const near = [Math.ceil(t.a - 0.5) - 1, Math.floor(t.b + 0.5)];
    // となりの列: まだ貼りついている（stuck）か、もう使われてなくなっている（free）か
    const stuck = near.map((k) => k >= 0 && k < K && r.e[k] <= t.s - h);
    if (stuck[0]) t.a += h * (0.36 * r.soft + steer * 1.5);
    if (stuck[1]) t.b += h * (-0.36 * r.soft + steer * 1.5);
    t.a = Math.max(0, t.a);
    t.b = Math.min(K, t.b);
    // さけていない側も、横へ強く引いたり、いそぎすぎたりすると、さける
    const fast = Math.max(0, speed - 30 / r.soft) * 0.07;
    const side = Math.max(0, Math.abs(steer) - 0.6) * 2.2;
    t.worn = Math.max(0, t.worn + h * (fast + side * r.soft - 0.25));
    if (fast || side) t.why = fast > side * r.soft ? 'fast' : 'side';
    if (t.worn > 1) {
      t.worn = 0;
      if (steer > 0 || (steer === 0 && t.from % 1 > 0.5)) t.a += 2.2;
      else t.b -= 2.2;
      seen.add('tear');
    }
    // 取りのこしに追いつくと、となりも一緒についてくる
    for (let k = Math.ceil(t.a - 0.5) - 1; k >= 0 && r.e[k] > t.s - h && r.e[k] <= t.s && r.e[k] > t.from + 1e-6; k--) (t.a = k), seen.add('join');
    for (let k = Math.floor(t.b + 0.5); k < K && r.e[k] > t.s - h && r.e[k] <= t.s && r.e[k] > t.from + 1e-6; k++) (t.b = k + 1), seen.add('join');
    for (let k = 0; k < K; k++) if (k + 0.5 > t.a && k + 0.5 < t.b && r.e[k] < t.s) r.e[k] = t.s;
    t.cut.push([t.a, t.b]);
    if (t.b - t.a < 1.4) {
      t.gone = true;
      seen.add('snap');
    }
  }
  // さけて残ったところは、また貼りつく
  for (let k = 0; k < K; k++) if (k + 0.5 < t.a || k + 0.5 > t.b) r.lift[k] = 0;
  r.fold = null;
  wipe(r);
  return seen;
}
export const lengthOf = (t) => t.s - t.from;
/** はばいっぱいで使える長さ（いま出ている側から数える） */
export function usable(t) {
  let n = t.cut.length - 1;
  while (n >= 0 && t.cut[n][1] - t.cut[n][0] >= WIDE) n--;
  return Math.max(0, (t.cut.length - 1 - Math.max(n, 0)) * STEP);
}
/** はさみで切る。はしはまた、ぴったり貼りつく */
export function cutOff(r, t) {
  const span = [Math.round(t.a), Math.round(t.b)];
  r.lift.fill(0);
  return span;
}
export function foldEnd(r, span) {
  r.fold = span[1] > span[0] ? span : null;
}

/* ---- 次の人へわたす ---- */
export const KEY = '#tsukatta-tape=';
const G = 10; // 4列ずつ、10の組にして送る
const UNIT = 0.75;
const c36 = (n) => Math.max(0, Math.min(35, Math.round(n))).toString(36);
const sumOf = (s) => ([...s].reduce((n, ch, i) => n + (i + 3) * (parseInt(ch, 36) + 7), 0) % 36).toString(36);
/** 24文字。使ったあとの形と、折ったか、つめのあと5つ、何人めか。言葉は入れない */
export function toCode(r, hands) {
  const w = K / G;
  const mean = Array.from({ length: G }, (_, g) => r.e.slice(g * w, g * w + w).reduce((a, b) => a + b, 0) / w);
  const low = Math.min(...mean);
  const e = mean.map((v) => c36((v - low) / UNIT)).join('');
  const f = r.fold ? 1 + Math.floor(r.fold[0] / w) * 11 + Math.ceil(r.fold[1] / w) : 0;
  const marks = r.marks.slice(-5).map((m) => c36((mod(m.p - low) / TURN) * 35) + c36(m.a / 6)).join('').padEnd(10, 'z');
  const body = e + f.toString(36).padStart(2, '0') + marks + c36(hands);
  return body + sumOf(body);
}
/** とどいたテープ。こわれたリンクは null */
export function fromHash(hash) {
  const m = /^#tsukatta-tape=([0-9a-z]{24})$/.exec(String(hash ?? ''));
  if (!m || sumOf(m[1].slice(0, 23)) !== m[1][23]) return null;
  const n = [...m[1]].map((ch) => parseInt(ch, 36));
  const w = K / G;
  const at = n.slice(0, G).map((v) => v * UNIT);
  const f = parseInt(m[1].slice(10, 12), 36);
  if (n[22] < 1 || f > 121 || Math.min(...at) !== 0) return null;
  const r = make((k) => {
    // ななめに切れた所はななめに、段になった所は段のままに
    const g = (k + 0.5) / w - 0.5;
    const i = Math.max(0, Math.min(G - 2, Math.floor(g)));
    const d = at[i + 1] - at[i];
    const t = Math.max(0, Math.min(1, g - i));
    return Math.abs(d) < 2.5 ? at[i] + d * t : at[t < 0.5 ? i : i + 1];
  });
  const [a, b] = [Math.floor((f - 1) / 11), (f - 1) % 11];
  if (f) {
    if (b <= a) return null;
    r.fold = [a * w, b * w];
  }
  for (let i = 12; i < 22; i += 2) if (m[1][i] !== 'z') r.marks.push({ p: r.e[Math.min(K - 1, n[i + 1] * 6 + 7)] + mod((n[i] / 35) * TURN - r.e[Math.min(K - 1, n[i + 1] * 6 + 7)]), a: Math.min(26, n[i + 1] * 6), b: Math.min(26, n[i + 1] * 6) + 14 });
  return { roll: r, hands: n[22] };
}
