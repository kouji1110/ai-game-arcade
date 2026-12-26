/*
 * 「縁側おはじき」の計算。画面のことは何も知らない。
 * どの1枚で、どの1枚に当てるかは、相手が線を引いて決める。はじくのは自分。
 * 当てたら、2枚のあいだに指を通す。通れば自分のもの。失敗したら、線を引いた人のもの。先に6枚。
 * 相手の7人にも、同じ板、同じ計算で、はじいてもらう。ちがうのは、くせだけ。
 */
export const W = 300;
export const H = 360;
export const R = 13; // おはじきの半径
export const GOAL = 6;
export const COUNT = 12;
export const DT = 1 / 120;
export const SLOW = 240; // 板のうえで、1秒に落ちる速さ
const WOOL = 5; // 座ぶとんの上はこの何倍も止まりやすい
const BOUNCE = 0.94; // ガラスどうし
const WALL = 0.5;
export const VMAX = 480;
export const VMIN = 40;
export const CUP = 21; // 湯のみの半径
export const FINGER = 9; // あなたの指が通る、いちばんせまいすき間
export const TIP = 2.2; // なぞっている指先の、太さの半分

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const dist = (a, b) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
/** なにも当たらずに d だけすべる速さ。 */
export const speedFor = (d) => Math.sqrt(2 * SLOW * Math.max(0, d));
/** 向き (x, y) を、t（半分の角の傾き）だけ回す。 */
export function turn(x, y, t) {
  const k = 1 + t * t;
  const c = (1 - t * t) / k;
  const s = (2 * t) / k;
  return [x * c - y * s, x * s + y * c];
}

/** 板にまく。items: 座ぶとん 'futon'、湯のみ 'cup' */
export function scatter(seed, items = [], count = COUNT) {
  const r = rng(seed);
  const cups = [];
  const wools = [];
  if (items.includes('futon')) {
    const w = 84;
    wools.push({ x: 40 + r() * (W - 80 - w), y: 110 + r() * 110, w, h: w });
  }
  if (items.includes('cup'))
    for (let k = 0; k < 60; k++) {
      const q = { x: 60 + r() * (W - 120), y: 90 + r() * 170, r: CUP };
      if (wools.some((f) => q.x > f.x - 28 && q.x < f.x + f.w + 28 && q.y > f.y - 28 && q.y < f.y + f.h + 28)) continue;
      cups.push(q);
      break;
    }
  const pieces = [];
  for (let gap = count > COUNT ? 12 : 26; pieces.length < count; gap -= 2)
    for (let k = 0; k < 160 && pieces.length < count; k++) {
      const p = { x: R + 12 + r() * (W - 2 * R - 24), y: R + 14 + r() * (H - 2 * R - 58) };
      if (pieces.some((q) => dist(p, q) < 2 * R + gap)) continue;
      if (cups.some((q) => dist(p, q) < q.r + R + 8)) continue;
      pieces.push({ id: pieces.length, x: p.x, y: p.y, vx: 0, vy: 0, color: pieces.length % 6, on: true });
    }
  return { pieces, cups, wools, seed };
}
export const live = (w) => w.pieces.filter((p) => p.on);

/** a から b へ、指が通るか。通らないときは、じゃまをしている1枚（湯のみなら 'cup'）を返す。 */
export function blocker(w, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  const near = (q, wide) => {
    const u = ((q.x - a.x) * dx + (q.y - a.y) * dy) / d;
    if (u < 0 || u > d) return false;
    const off = Math.abs((q.x - a.x) * dy - (q.y - a.y) * dx) / d;
    return off < wide;
  };
  for (const p of w.pieces) if (p.on && p !== a && p !== b && near(p, 2 * R + 1)) return p;
  for (const c of w.cups) if (near(c, c.r + R + 1)) return 'cup';
  return null;
}
/** 線を引ける組（はじく1枚、当てる1枚）を、ぜんぶ。 */
export function pairs(w) {
  const list = live(w);
  const out = [];
  for (const a of list) for (const b of list) if (a !== b && !blocker(w, a, b)) out.push([a, b]);
  if (!out.length) for (const a of list) for (const b of list) if (a !== b) out.push([a, b]);
  return out;
}

/* ---- はじく ---- */
/** はじめる。a を (dx, dy) の向きに、速さ v で。b だけに当てたい。 */
export function flick(w, a, b, dx, dy, v) {
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  a.vx = (dx / d) * v;
  a.vy = (dy / d) * v;
  return { a, b, v, from: { x: a.x, y: a.y }, aim: { x: b.x, y: b.y }, dir: { x: dx / d, y: dy / d }, hit: false, third: null, fell: [], t: 0, done: false, near: 1e9, events: [] };
}
/** 1コマ進める。 */
export function step(w, s) {
  if (s.done) return;
  const list = w.pieces;
  s.t += DT;
  let moving = false;
  for (const p of list) {
    if (!p.on || (p.vx === 0 && p.vy === 0)) continue;
    const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    let slow = SLOW;
    for (const f of w.wools) if (p.x > f.x && p.x < f.x + f.w && p.y > f.y && p.y < f.y + f.h) slow *= WOOL;
    const k = v - slow * DT;
    if (k <= 0) {
      p.vx = p.vy = 0;
      continue;
    }
    moving = true;
    p.vx *= k / v;
    p.vy *= k / v;
    p.x += p.vx * DT;
    p.y += p.vy * DT;
    if (p.x < R && p.vx < 0) wall(s, p, 'vx', R, 'x');
    if (p.x > W - R && p.vx > 0) wall(s, p, 'vx', W - R, 'x');
    if (p.y < R && p.vy < 0) wall(s, p, 'vy', R, 'y');
    if (w.fence && p.y > H - R && p.vy > 0) wall(s, p, 'vy', H - R, 'y'); // こども向け: 庭には落ちない
    for (const c of w.cups) {
      const d = dist(p, c);
      if (d >= c.r + R || d === 0) continue;
      const nx = (p.x - c.x) / d;
      const ny = (p.y - c.y) / d;
      p.x = c.x + nx * (c.r + R);
      p.y = c.y + ny * (c.r + R);
      const vn = p.vx * nx + p.vy * ny;
      if (vn < 0) {
        p.vx -= 1.6 * vn * nx;
        p.vy -= 1.6 * vn * ny;
        s.events.push({ k: 'cup', x: p.x, y: p.y, v: -vn });
      }
    }
    if (p.y > H) {
      // 縁側から落ちた
      p.on = false;
      p.vx = p.vy = 0;
      s.fell.push(p);
      s.events.push({ k: 'fall', p });
    }
  }
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!p.on) continue;
    for (let j = i + 1; j < list.length; j++) {
      const q = list[j];
      if (!q.on || (p.vx === 0 && p.vy === 0 && q.vx === 0 && q.vy === 0)) continue;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= 4 * R * R) continue;
      const d = Math.sqrt(d2) || 0.01;
      const nx = dx / d;
      const ny = dy / d;
      const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
      const over = (2 * R - d) / 2;
      p.x -= nx * over;
      p.y -= ny * over;
      q.x += nx * over;
      q.y += ny * over;
      if (vn >= 0) continue;
      const m = ((1 + BOUNCE) / 2) * vn;
      p.vx += m * nx;
      p.vy += m * ny;
      q.vx -= m * nx;
      q.vy -= m * ny;
      const x = p.x + nx * R;
      const y = p.y + ny * R;
      const first = !s.hit;
      if ((p === s.a && q === s.b) || (p === s.b && q === s.a)) s.hit = true;
      else if (!s.third) s.third = { p: p === s.a || p === s.b ? q : p, by: p === s.a || q === s.a ? s.a : s.b, x, y, before: first };
      s.events.push({ k: 'hit', p, q, x, y, v: -vn, first });
    }
  }
  if (!s.hit) s.near = Math.min(s.near, dist(s.a, s.b) - 2 * R);
  if (!moving) s.done = true;
}
function wall(s, p, k, at, ax) {
  p[ax] = at;
  if (Math.abs(p[k]) > 30) s.events.push({ k: 'wall', x: p.x, y: p.y, v: Math.abs(p[k]) });
  p[k] = -p[k] * WALL;
}
/**
 * どうなったか。
 * ok 当たって、指も通る / fall 庭に落ちた / other ほかに当たった / tight 当たったのに、指が通らない / short とどかない / wide それた
 * finger: はじいた人の指の太さ
 */
export function judge(s, finger = FINGER) {
  if (s.fell.length) return 'fall';
  if (s.third) return 'other';
  if (s.hit) return gapOf(s) < finger ? 'tight' : 'ok';
  const d = dist(s.from, s.a);
  return d < dist(s.from, s.aim) - 2 * R ? 'short' : 'wide';
}

/** 止まったあとの、2枚のあいだ。 */
export const gapOf = (s) => dist(s.a, s.b) - 2 * R;

/* ---- 2枚のあいだに、指を通す ---- */
const OUT = 12; // 線をはさんで、これだけ向こうへ出たら、通りぬけた
/** a と b のあいだを通す1回。 */
export const thread = (a, b) => ({ a, b, side: 0, inside: false, last: null, touch: null, done: false });
/** 指先が p まで来た。さわったら touch、通りぬけたら done。はじめから上に置いた指は、はなれるまで待つ。 */
export function threadTo(q, p) {
  if (q.touch || q.done) return;
  const n = q.last ? Math.max(1, Math.ceil(dist(q.last, p))) : 1;
  const from = q.last ?? p;
  const d = dist(q.a, q.b) || 1;
  const ux = (q.b.x - q.a.x) / d;
  const uy = (q.b.y - q.a.y) / d;
  for (let i = 1; i <= n; i++) {
    const x = from.x + ((p.x - from.x) * i) / n;
    const y = from.y + ((p.y - from.y) * i) / n;
    const on = [q.a, q.b].find((s) => dist(s, { x, y }) < R + TIP);
    if (on) {
      if (q.side) {
        q.touch = on;
        q.last = { x, y };
        return;
      }
      q.off = null;
      continue;
    }
    const along = (x - q.a.x) * ux + (y - q.a.y) * uy;
    const off = (x - q.a.x) * uy - (y - q.a.y) * ux;
    // 2枚をむすぶ線を、いま、またいだ
    if (q.off && q.off * off <= 0) q.inside = along > 0 && along < d;
    q.off = off || q.off;
    if (off > OUT || off < -OUT) {
      const side = off > 0 ? 1 : -1;
      if (q.side === -side && q.inside) {
        q.done = true;
        q.last = { x, y };
        return;
      }
      q.side = side;
      q.inside = false;
    }
  }
  q.last = { x: p.x, y: p.y };
}

/* ---- 頭の中で、ためしにはじく ---- */
const copy = (w) => ({ ...w, pieces: w.pieces.map((p) => ({ ...p })) });
/** 失敗が決まったら、そこでやめる。 */
export function test(w, a, b, dx, dy, v, finger = FINGER) {
  const q = copy(w);
  const s = flick(q, q.pieces[a.id], q.pieces[b.id], dx, dy, v);
  while (!s.done && !s.third && !s.fell.length) step(q, s);
  return judge(s, finger);
}

/**
 * 相手の7人。call: 短い呼び名、pow: 強さのくせ（1 がちょうど）、jit: 強さのばらつき、bend: 向きのくせ（＋は右）、shake: 向きのばらつき、
 * finger: 指の太さ（これよりせまいすき間は通せない）、see: あなたがこの人とやるときの、ねらいの点の数、count: まく枚数、far: 遠いほど向きがぶれる量、full: いつもこの速さ、cap: これより速くは、はじけない、think: 考えかた（まっすぐ狙うだけ straight、通り道まで読む smart、触れるだけ touch、あなたのまね mane＝watch を見る）、
 * pick: あなたにわたす2枚の選びかた（0 やさしい 〜 1 いじわる）、face: 顔に出るか
 */
export const PEOPLE = [
  { id: 'tonari', name: 'となりの子', pow: 1, jit: 0.12, full: 390, bend: 0, shake: 0.03, far: 0, think: 'straight', pick: 0.05, finger: 7, see: 9, count: 12, face: 'honest', items: [], kuse: 'いつも力いっぱい' },
  { id: 'itoko', name: 'いとこ', pow: 1.1, jit: 0.1, bend: 0.085, shake: 0.03, far: 0, think: 'straight', pick: 0.6, finger: 9, see: 7, count: 15, face: 'honest', items: [], kuse: 'いつも右へそれる' },
  { id: 'jii', name: 'じいちゃん', pow: 1.04, jit: 0.14, cap: 290, bend: 0, shake: 0.03, far: 0, think: 'smart', pick: 0.85, finger: 14, see: 6, count: 16, face: 'honest', items: ['cup'], kuse: '遠くまでとどかない。指が太い' },
  { id: 'okusan', name: '回覧板の奥さん', call: '奥さん', pow: 1.08, jit: 0.15, bend: 0, shake: 0.03, far: 0.0002, think: 'smart', pick: 0.55, finger: 9, see: 5, count: 16, face: 'opposite', items: ['futon'], kuse: 'こまったときほど笑う' },
  { id: 'baa', name: 'ばあちゃん', pow: 1.02, jit: 0.07, bend: 0, shake: 0.006, far: 0.0009, think: 'smart', pick: 0.97, finger: 8, see: 4, count: 17, face: 'smile', items: ['cup'], kuse: '近くは名人。遠くは見えていない' },
  { id: 'bucho', name: 'カメの部長', call: '部長', pow: 1.02, jit: 0.1, bend: 0, shake: 0.016, far: 0.0004, think: 'touch', pick: 0.85, finger: 0, see: 3, count: 16, face: 'none', items: ['cup', 'futon'], kuse: '触れるだけ。いつ動いたのか、だれも見ていない' },
  { id: 'otouto', name: 'いとこの弟', call: '弟', pow: 1, jit: 0.03, bend: 0, shake: 0.012, far: 0, think: 'mane', pick: 0.5, finger: 5, see: 5, count: 16, face: 'honest', items: ['cup'], kuse: 'なんでもまねする。強さは、あなたが前にはじいた強さ。わたす2枚は、あなたがわたしたのと同じくらい はなれた2枚' },
];
/** まねをする人には、あなたがいまはじいた強さ（last）と、わたした2枚の遠さ（gave）を見せておく。ほかの人は、そのまま。 */
export function watch(m, shots) {
  if (m.think !== 'mane') return m;
  const mine = shots.findLast((q) => q.who === 0);
  const his = shots.findLast((q) => q.who === 1);
  return { ...m, last: mine?.v, gave: his && dist(his.from, his.aim) };
}
/** はじめて遊ぶ人の腕前（相手が、あなたを見つもるときの始まり）。 */
export const YOU = { pow: 1.05, jit: 0.13, bend: 0, shake: 0.016, far: 0, finger: FINGER, think: 'smart' };

const gauss = (r) => r() + r() + r() - 1.5; // だいたい -1.5〜1.5
/** その人の手ぐせをのせた、向きと速さ。 */
export function hand(m, aim, d, r) {
  const t = (m.bend + gauss(r) * 1.4 * (m.shake + m.far * d)) / 2;
  const [x, y] = turn(aim.x, aim.y, t);
  return { x, y, v: Math.min(m.cap ?? VMAX, (m.full ?? aim.v) * (m.pow + gauss(r) * 1.4 * m.jit)) };
}
/** どう狙うか。 */
export function aimFor(m, w, a, b, r) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const gap = Math.max(4, d - 2 * R);
  const straight = { x: dx / d, y: dy / d, v: speedFor(gap + 34) };
  if (m.think === 'straight') return straight;
  if (m.think === 'mane') return { ...straight, v: m.last ?? straight.v };
  let best = null;
  if (m.think === 'touch') {
    // 触れるだけの強さを、ちょうどさがす
    for (let e = 0; e < 260; e += 12) {
      const v = speedFor(gap + e);
      if (test(w, a, b, dx, dy, v, m.finger) !== 'short') return { x: dx / d, y: dy / d, v: speedFor(gap + e + 13) };
    }
    return straight;
  }
  const list = [1.08, 1.2, 1.38, 1.65, 2.1];
  for (const q of [0, -0.45, 0.45, -0.8, 0.8])
    for (const k of list) {
      const x = dx - (dy / d) * q * R * 1.7;
      const y = dy + (dx / d) * q * R * 1.7;
      const l = Math.sqrt(x * x + y * y);
      const aim = { x: x / l, y: y / l, v: speedFor(gap) * k };
      if (aim.v > VMAX) continue;
      let n = 0;
      // くせの分は、自分では気づいていない（ばらつきだけ考えに入れる）
      for (let i = 0; i < 4; i++) {
        const h = hand({ ...m, pow: 1, bend: 0 }, aim, d, r);
        if (test(w, a, b, h.x, h.y, h.v, m.finger) === 'ok') n++;
      }
      const s = n - Math.abs(q) * 0.3 - (k - 1) * 0.2;
      if (!best || s > best.s) best = { ...aim, s };
      if (n === 4 && q === 0) return best;
    }
  return best ?? straight;
}
/** この2枚で、その人が当てられる見こみ（0〜1）。 */
export function chance(m, w, a, b, seed = 1, n = 16) {
  const r = rng(seed + a.id * 31 + b.id * 7);
  const aim = aimFor(m, w, a, b, r);
  const d = dist(a, b);
  let ok = 0;
  for (let i = 0; i < n; i++) {
    const h = hand(m, aim, d, r);
    if (test(w, a, b, h.x, h.y, h.v, m.finger) === 'ok') ok++;
  }
  return ok / n;
}
/** 相手が、あなたにわたす2枚を選ぶ。you: 相手から見た、あなたの腕前とくせ。 */
export function choose(m, w, you, seed) {
  const g = chooser(m, w, you, seed);
  let q = g.next();
  while (!q.done) q = g.next();
  return q.value;
}
/** 同じことを、1組ずつ考える（画面を止めないように、少しずつ進める）。 */
export function* chooser(m, w, you, seed) {
  const r = rng(seed);
  const all = pairs(w);
  if (m.gave) {
    // あなたがわたしたのと、同じくらいはなれた2枚。どうやっても当たらないものは、わたさない
    const off = ([a, b]) => Math.abs(dist(a, b) - m.gave);
    for (const [a, b] of [...all].sort((x, y) => off(x) - off(y))) {
      if (chance({ ...you, think: 'smart' }, w, a, b, seed, 8) >= 0.4) return [a, b];
      yield;
    }
  }
  // ぜんぶは読めない。pick の高い人ほど、たくさん考える
  const look = all
    .map((q) => ({ q, k: r() }))
    .sort((x, y) => x.k - y.k)
    .slice(0, Math.max(3, Math.round(6 + m.pick * 26)))
    .map(({ q }) => ({ a: q[0], b: q[1], p: 0 }));
  // まっすぐ、いつもの強さではじいたら、どうなるか。うしろに1枚ある組ほど、低くなる
  const plain = { ...you, think: 'straight' };
  for (const q of look) {
    q.p = chance(plain, w, q.a, q.b, seed, 8);
    yield;
  }
  look.sort((x, y) => y.p - x.p);
  let i = Math.max(0, Math.min(look.length - 1, Math.round((look.length - 1) * m.pick + (r() - 0.5) * 2)));
  // 工夫しても当たらない2枚は、わたさない
  for (; i > 0; i--) {
    if (chance({ ...you, think: 'smart' }, w, look[i].a, look[i].b, seed, 8) >= 0.4) break;
    yield;
  }
  const got = look[i];
  return [got.a, got.b];
}

/* ---- 顔 ---- */
/** 見こみ → 顔。0 よゆう、1 ふつう、2 こまった、3 冷や汗 */
export const level = (p) => (p > 0.7 ? 0 : p > 0.42 ? 1 : p > 0.18 ? 2 : 3);
export function faceFor(m, p) {
  if (m.face === 'smile') return 0;
  if (m.face === 'none') return 1;
  const l = level(p);
  return m.face === 'opposite' ? 3 - l : l;
}

/* ---- 1回の勝負 ---- */
/** who: 0 あなた、1 相手（ふたりのときは2人め） */
export function newGame(seed, items = [], count = COUNT) {
  return { w: scatter(seed, items, count), got: [[], []], turn: 0, shots: [], over: false, winner: -1 };
}
/** はじいた結果を、取り分にする。shooter: はじいた人。kind: 指を通したあとの結果（touch は、通すときにさわった） */
export function settle(g, s, shooter, kind = judge(s)) {
  const other = 1 - shooter;
  const to = kind === 'ok' ? shooter : other;
  s.b.on = false;
  g.got[to].push(s.b.color);
  // 庭に落ちたものは、ぜんぶ線を引いた人へ
  for (const p of s.fell) if (p !== s.b) g.got[other].push(p.color);
  g.shots.push({ who: shooter, kind, v: s.v, need: speedFor(Math.max(4, dist(s.from, s.aim) - 2 * R)), third: s.third, dir: s.dir, from: s.from, aim: s.aim, hit: s.hit });
  g.turn = other;
  if (g.got[to].length >= GOAL) finish(g, to);
  else if (g.got[other].length >= GOAL) finish(g, other);
  else if (live(g.w).length < 2) finish(g, g.got[0].length > g.got[1].length ? 0 : 1);
  return { kind, to };
}
function finish(g, who) {
  g.over = true;
  g.winner = who;
}

/** はじいた記録から、その人のくせ。相手も、これを見て2枚を選ぶ。 */
export function habit(shots) {
  const n = shots.length;
  if (!n) return { pow: YOU.pow, bend: 0, strong: 0, weak: 0, n };
  let pow = 0;
  let bend = 0;
  let strong = 0;
  let weak = 0;
  for (const s of shots) {
    pow += Math.min(2, s.v / s.need);
    const l = dist(s.from, s.aim) || 1;
    // 線からどれだけ右へずれたか
    bend += ((s.aim.x - s.from.x) * s.dir.y - (s.aim.y - s.from.y) * s.dir.x) / l;
    if (s.kind === 'short' || s.kind === 'tight') weak++;
    else if ((s.kind === 'other' || s.kind === 'fall') && s.hit) strong++;
  }
  return { pow: pow / n, bend: bend / n, strong, weak, n };
}
/** 見てきたぶんだけ、あなたの見つもりを直す。 */
export function readYou(shots) {
  const h = habit(shots);
  const k = Math.min(1, h.n / 4);
  return { ...YOU, pow: 1 + (Math.max(0.85, Math.min(1.35, h.pow / 1.25)) - 1) * k + 0.05 * (1 - k) };
}

/* ---- 線を引く2枚の選びかた ---- */
/**
 * pick: { a, b, held }。a から b へ線。held は、2枚そろったあとに、さわっているおはじき。
 * 2枚そろったら、ほかの2枚にできたときだけ入れかわる。引っぱっても（はじくつもりでも）、選んだ2枚は消えない。
 */
export const NONE = { a: null, b: null, held: null };
export function pressPick(pick, p) {
  if (pick.a && pick.b) return { ...pick, held: p };
  if (pick.a && p !== pick.a) return { a: pick.a, b: p, held: null };
  return { a: p, b: null, held: null };
}
/** 指が、べつのおはじき q の上に来た。 */
export function reachPick(pick, q) {
  const from = pick.held ?? pick.a;
  if (!from || q === from || (!pick.held && q === pick.b)) return pick;
  return { a: from, b: q, held: null };
}
/** 指をはなした。pulled: おはじきにさわって、どこにもとどかないまま引いた。返すのは [pick, はじくつもりだったか]。 */
export function liftPick(pick, pulled) {
  const { a, b, held } = pick;
  if (!held) return [pick, false];
  // 3枚めをトンと押したら、選びなおし
  if (!pulled && held !== a && held !== b) return [{ a: held, b: null, held: null }, false];
  return [{ a, b, held: null }, pulled];
}
