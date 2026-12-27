/*
 * 「凧あげ」の計算。画面のことは何も知らない。
 * 凧のしっぽが、通った所にそのまま残って、字になる。
 * 指で動かせるのは、高さだけ。右へ行くか左へ行くかは、その高さの風が決める。
 * お手本も、同じ凧を同じ風で、ほんとうに飛ばして書いたもの（scripts/takoage-tehon.mjs が、letters.js に高さの道すじを残す）。
 */
import { WORKS as DATA } from './letters.js';

export const DT = 1 / 60;
export const BOX = 300; // 1字を書く空の、たてよこ
export const LEVELS = 7; // 風はこの数の高さで決まり、あいだはなめらかにつながる
export const BEAT = 0.3; // お手本の高さはこの秒ごとに1つ
const VMAX = 170; // 上がる・下がる速さはここまで
const PULL = 7; // 指の高さへ寄っていく強さ
const TX = 0.16; // 風にのるまでの秒
const TY = 0.1;
export const OUT = 46; // 空のはしからこれより外へ流されたら、その字はおしまい

/** 高さ y の風。+ は右へ、− は左へ（1秒に進む長さ）。 */
export function windAt(w, y) {
  const q = Math.max(0, Math.min(LEVELS - 1.0001, (y / BOX) * (LEVELS - 1)));
  const i = Math.floor(q);
  const f = q - i;
  const e = f * f * (3 - 2 * f);
  return w[i] * (1 - e) + w[i + 1] * e;
}
/** お手本の、t 秒めの指の高さ。 */
export function handAt(h, t, beat = BEAT) {
  const u = t / beat;
  const n = h.length;
  const i = Math.max(0, Math.min(n - 2, Math.floor(u)));
  const f = Math.max(0, Math.min(1, u - i));
  const a = h[Math.max(0, i - 1)];
  const b = h[i];
  const c = h[i + 1];
  const d = h[Math.min(n - 1, i + 2)];
  return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
}
/** 凧を1コマ進める。k: { x, y, vx, vy }、aim: 指の高さ、f: 風の強さ */
export function stepKite(k, w, aim, f = 1, dt = DT) {
  const want = Math.max(-VMAX, Math.min(VMAX, (aim - k.y) * PULL));
  k.vy += ((want - k.vy) * dt) / TY;
  k.vx += ((windAt(w, k.y) * f - k.vx) * dt) / TX;
  k.x += k.vx * dt;
  k.y += k.vy * dt;
  if (k.y < 0) {
    k.y = 0;
    k.vy = Math.max(0, k.vy);
  }
  if (k.y > BOX) {
    k.y = BOX;
    k.vy = Math.min(0, k.vy);
  }
}
/** お手本の高さのとおりに飛ばした、道すじ [[x, y, 速さ], …]。 */
export function fly(w, h, f = 1, x0 = 0) {
  const k = { x: x0, y: h[0], vx: 0, vy: 0 };
  const beat = BEAT / f;
  const n = Math.round(((h.length - 1) * beat) / DT);
  const out = [[k.x, k.y, 0]];
  for (let i = 1; i <= n; i++) {
    stepKite(k, w, handAt(h, i * DT, beat), f);
    out.push([k.x, k.y, Math.sqrt(k.vx * k.vx + k.vy * k.vy)]);
  }
  return out;
}

/* ---- 形をくらべる ---- */
export function lengthOf(p) {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += Math.sqrt((p[i][0] - p[i - 1][0]) ** 2 + (p[i][1] - p[i - 1][1]) ** 2);
  return s;
}
/** 線の上に、同じ間で n 個の点をとる。 */
export function spread(p, n = 48) {
  if (p.length < 2) return Array.from({ length: n }, () => [p[0]?.[0] ?? 0, p[0]?.[1] ?? 0]);
  const at = [0];
  for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.sqrt((p[i][0] - p[i - 1][0]) ** 2 + (p[i][1] - p[i - 1][1]) ** 2));
  const all = at[at.length - 1] || 1;
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const t = (all * k) / (n - 1);
    while (j < at.length - 2 && at[j + 1] < t) j++;
    const s = Math.min(1, (t - at[j]) / (at[j + 1] - at[j] || 1));
    out.push([p[j][0] + (p[j + 1][0] - p[j][0]) * s, p[j][1] + (p[j + 1][1] - p[j][1]) * s]);
  }
  return out;
}
/** まんなかと、広がり。 */
export function middle(p) {
  let x = 0;
  let y = 0;
  for (const q of p) {
    x += q[0];
    y += q[1];
  }
  x /= p.length;
  y /= p.length;
  let r = 0;
  for (const q of p) r += (q[0] - x) ** 2 + (q[1] - y) ** 2;
  return { x, y, r: Math.sqrt(r / p.length) || 1 };
}
/** 2つの線のちがい（0 が同じ）。大きさは a にそろえない: 小さすぎる字は、にていない。 */
export function gapOf(a, b, own = false) {
  const p = spread(a);
  const q = spread(b);
  const m = middle(p);
  const n = middle(q);
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const dx = (p[i][0] - m.x) / (own ? m.r : n.r) - (q[i][0] - n.x) / n.r;
    const dy = (p[i][1] - m.y) / (own ? m.r : n.r) - (q[i][1] - n.y) / n.r;
    s += Math.sqrt(dx * dx + dy * dy);
  }
  return s / p.length;
}
/** お手本に、どのくらいにているか。0〜100 */
export const alike = (path, tehon) => Math.round(100 * Math.exp(-((gapOf(path, tehon) / 0.62) ** 1.35)));

/* ---- 題と、日 ---- */
/**
 * 文字絵。書いた字が、そのものの絵になる。
 * parts: { c 字、w 風、h お手本の高さ、at 絵の中のまんなか、k 絵の中での大きさ }、birds: てんてん（からす2羽）が止まる所
 */
export const WORKS = DATA.map((o) => ({
  ...o,
  parts: o.parts.map((p) => {
    const t = fly(p.w, p.h);
    const xs = t.map((q) => q[0]);
    const x0 = BOX / 2 - (Math.min(...xs) + Math.max(...xs)) / 2; // 空のまんなかに来るように
    const path = fly(p.w, p.h, 1, x0);
    const m = middle(spread(path));
    return { ...p, x0, path, mid: [m.x, m.y] };
  }),
}));
/** 空で書いた点が、絵の中のどこに来るか。 */
export const place = (part, x, y) => [part.at[0] + (x - part.mid[0]) * part.k, part.at[1] + (y - part.mid[1]) * part.k];

/** できた絵を、枠（よこ 300、たて 330）に収める。はみ出したときだけ、全体を小さくして寄せる。 */
export function frame(work, strokes) {
  let x0 = 0;
  let x1 = 300;
  let y0 = 0;
  let y1 = 330;
  work.parts.forEach((p, i) => {
    for (const q of strokes[i] ?? []) {
      const [x, y] = place(p, q[0], q[1]);
      if (x < x0 + 8) x0 = x - 8;
      if (x > x1 - 8) x1 = x + 8;
      if (y < y0 + 8) y0 = y - 8;
      if (y > y1 - 4) y1 = y + 4;
    }
  });
  const k = Math.min(1, 300 / (x1 - x0), 330 / (y1 - y0));
  return { k, dx: 150 - ((x0 + x1) / 2) * k, dy: -y0 * k };
}

const SPEEDS = [1, 1.12, 1.1, 1.5];
/** 「お手本は、とちゅうまで」の日に、書いてある所（長さの割合）。 */
export const HALF = 0.5;
const KANJI = ['元日', '二日', '三日', '四日', '五日', '六日', '七日', '八日', '九日', '十日', '十一日', '十二日', '十三日', '十四日', '十五日', '十六日', '十七日', '十八日', '十九日', '二十日'];
export const DAYS = KANJI.length;
/** 0番は元日。5つの題がひとまわりするたびに、お手本が半分だけになり、飛びだすと消え、さいごは風も強くなる。 */
export function dayOf(i) {
  const lap = Math.min(3, Math.floor(i / WORKS.length));
  return { i, name: KANJI[i], work: WORKS[i % WORKS.length], wind: SPEEDS[lap], half: lap === 1, fade: lap >= 2, lap };
}
/** その日、その回の風の強さ（毎回、少しちがう）。 */
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- 1字を書く ---- */
/** kids: ゆっくり。wind: 強さ */
export function letter(part, wind = 1) {
  const tehon = fly(part.w, part.h, wind, part.x0);
  const [x, y] = tehon[0];
  const end = tehon[tehon.length - 1];
  const late = tehon[Math.max(0, tehon.length - 14)];
  return {
    part,
    wind,
    tehon,
    len: lengthOf(tehon),
    end,
    way: [end[0] - late[0], end[1] - late[1]], // 書き終わりの向き
    k: { x, y, vx: 0, vy: 0 },
    aim: y,
    path: [[x, y, 0]],
    went: 0, // 書いた長さ
    near: Infinity, // 終わりの点にいちばん近づいた長さ
    t: 0,
    done: '',
  };
}
/** しっぽの墨は、お手本の長さの、この倍まで。 */
export const INK = 1.32;
export function stepLetter(s) {
  if (s.done) return;
  const { x, y } = s.k;
  stepKite(s.k, s.part.w, s.aim, s.wind);
  s.t += DT;
  const d = Math.sqrt((s.k.x - x) ** 2 + (s.k.y - y) ** 2);
  s.went += d;
  s.path.push([s.k.x, s.k.y, d / DT]);
  const far = Math.sqrt((s.k.x - s.end[0]) ** 2 + (s.k.y - s.end[1]) ** 2);
  // 書き終わりの所を通りすぎたら、筆をあげる
  if (s.went > s.len * 0.82 && s.k.vx * s.way[0] + s.k.vy * s.way[1] > 0) {
    if (far < s.near) s.near = far;
    if (far < 3 || (s.near < 30 && far > s.near + 2.5)) s.done = 'tome';
  }
  if (s.went >= s.len * INK) s.done = 'kasure';
  if (s.k.x < -OUT || s.k.x > BOX + OUT) s.done = 'nagare';
  if (s.t > 16) s.done = 'kasure';
}

/**
 * お手本から、大きくはなれた、はじめの所。{ x, y 書いた所、tx, ty いちばん近いお手本の所、d はなれた長さ、say ひとこと }
 * 横のずれは、そのあともずっと残る。だから、いちばん遠い所ではなく、はなれはじめた山を言う。
 * 指で変えられるのは高さだけなので、高さのちがいを先に言う。右と左は、線がたてに立っている所だけ。
 */
export function slip(path, tehon) {
  const n = 48;
  const p = spread(path, n);
  const q = spread(tehon, n);
  // 書いた順に見くらべる。目には「すぐ横の朱の線」とのちがいに見えるので、前後の少しの中で、いちばん近い所と
  const off = p.map(([x, y], i) => {
    let best = null;
    for (let j = Math.max(0, i - 8); j <= Math.min(n - 1, i + 8); j++) {
      const d = Math.sqrt((x - q[j][0]) ** 2 + (y - q[j][1]) ** 2);
      if (!best || d < best.d) best = { j, d };
    }
    return best;
  });
  const most = Math.max(...off.map((o) => o.d));
  let i = 0;
  while (i < n - 1 && off[i].d < Math.min(most * 0.6, BOX * 0.12)) i++;
  while (i < n - 1 && off[i + 1].d > off[i].d && off[i].d < BOX * 0.2) i++;
  const { j, d } = off[i];
  const [dx, dy] = [p[i][0] - q[j][0], p[i][1] - q[j][1]];
  return { x: p[i][0], y: p[i][1], tx: q[j][0], ty: q[j][1], d, say: Math.abs(dy) > Math.abs(dx) * 0.45 ? (dy > 0 ? '高すぎ' : '低すぎ') : dx > 0 ? '右すぎ' : '左すぎ' };
}
/** いま、お手本の線の上にいるか（1 は線の上、0 は大きくはなれている）。 */
export function onLine(s) {
  const { x, y } = s.k;
  const at = Math.min(s.tehon.length - 1, Math.round((s.went / s.len) * s.tehon.length));
  let d = Infinity;
  for (let i = Math.max(0, at - 40); i < Math.min(s.tehon.length, at + 40); i++) d = Math.min(d, (s.tehon[i][0] - x) ** 2 + (s.tehon[i][1] - y) ** 2);
  return Math.max(0, Math.min(1, 1.25 - Math.sqrt(d) / 30));
}

/* ---- 下で見ている人が、字を読む ---- */
const known = [];
for (const o of WORKS) for (const p of o.parts) known.push({ c: p.c, path: p.path });
/** いちばんにている字と、そのちがい。だれにも読めないときは null。 */
export function readOut(path) {
  let best = null;
  for (const q of known) {
    const g = gapOf(path, q.path, true);
    if (!best || g < best.g) best = { c: q.c, g };
  }
  return best && best.g < 0.58 ? best : null;
}

/* ---- できた絵を、読む ---- */
/** お手本とくらべた、その字の形。w・h は幅と高さの比、t は「終わりの高さ−始まりの高さ」のちがい、x・y はずれ。 */
export function shape(part, path) {
  const box = (p) => {
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 };
  };
  const a = box(path);
  const b = box(part.path);
  const tilt = (p) => p[p.length - 1][1] - p[0][1];
  return { w: a.w / b.w, h: a.h / b.h, t: ((tilt(path) - tilt(part.path)) / BOX) * 3, x: ((a.x - b.x) / BOX) * 3, y: ((a.y - b.y) / BOX) * 3 };
}
/**
 * 絵のどこが、お手本といちばんちがうか。多い順に [{ i, k, v }]。
 * v は、ちがいの大きさ（1 くらいで、だれが見ても分かる）。
 */
export function oddities(work, strokes) {
  const out = [];
  work.parts.forEach((part, i) => {
    if (!strokes[i]) return;
    const s = shape(part, strokes[i]);
    out.push({ i, k: s.w > 1 ? 'wide' : 'thin', v: Math.abs(Math.log2(Math.max(0.05, s.w))) * 1.6 });
    out.push({ i, k: s.h > 1 ? 'tall' : 'flat', v: Math.abs(Math.log2(Math.max(0.05, s.h))) * 1.6 });
    out.push({ i, k: s.t > 0 ? 'up' : 'down', v: Math.abs(s.t) * 1.15 });
    out.push({ i, k: s.x > 0 ? 'right' : 'left', v: Math.abs(s.x) });
  });
  return out.sort((a, b) => b.v - a.v);
}
