/*
 * 「校庭の雪合戦」の計算。画面のことは何も知らない。
 * 校庭の雪は、1粒もなくならない。雪玉は、自分の前の壁からとる。
 * 当たった雪は、相手の体にくっつく（つもると、雪だるまになる）。壁に当たった雪は、その壁になる。
 * x は横、y は高さ、z は奥行き。自分は z=0、相手は奥にいる。
 */
export const DT = 1 / 60;
export const G = 420; // 落ちる速さ
export const VMAX = 320;
export const VMIN = 180;
export const RISE = 0.7; // 自分の投げる角度（たて÷よこ）。いつも同じ
export const YAW = 0.62; // 横へ向けられる、いちばん大きい角度
export const BALL = 105; // 雪玉1つの雪（壁を正面から見た広さ）
export const FULL = 6; // これだけくっつくと、雪だるま
export const TALL = 48; // 立った高さ
export const LOW = 18; // しゃがんだ高さ
export const GAP = 17; // 人から壁まで
export const CELL = 3; // 壁の高さを持つ、1列の幅
export const N = 34; // 壁の列の数
export const SPAN = (N * CELL) / 2; // 壁のまんなかから、はしまで
const HALF = 9; // 体の幅の半分
const STEEP = 3.5; // となりの列との差がこれより大きいと、くずれる
const REACH = 24; // 雪をとれるのは、まんなかからここまで

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---- 壁。1人に1つ。列ごとの高さで持つ ---- */
const col = (x) => clamp(Math.floor((x + SPAN) / CELL), 0, N - 1);
/** 壁のまんなかから x の所の高さ。 */
export function depth(snow, x) {
  if (Math.abs(x) >= SPAN) return 0;
  const u = (x + SPAN) / CELL - 0.5;
  const i = clamp(Math.floor(u), 0, N - 2);
  return Math.max(0, snow[i] + (snow[i + 1] - snow[i]) * clamp(u - i, 0, 1));
}
export const sum = (snow) => snow.reduce((a, b) => a + b, 0) * CELL;
/** x のまわりに、雪を a だけ積む。 */
export function heap(snow, x, a, wide = 7) {
  const w = [];
  let all = 0;
  for (let i = col(x - wide * 1.8); i <= col(x + wide * 1.8); i++) {
    const d = ((i + 0.5) * CELL - SPAN - x) / wide;
    const k = Math.exp(-d * d * 1.4) + 1e-9;
    w.push([i, k]);
    all += k;
  }
  for (const [i, k] of w) snow[i] += (a * k) / all / CELL;
}
/** x0〜x1 の、高い所から a だけとる。とれた量を返す。 */
export function scoop(snow, x0, x1, a) {
  const from = col(x0);
  const to = col(x1);
  let all = 0;
  for (let i = from; i <= to; i++) all += snow[i] * CELL;
  const want = Math.min(a, all);
  // 上から水平にけずる（高さ h より上の雪が want になる h をさがす）
  let lo = 0;
  let hi = Math.max(...snow.slice(from, to + 1));
  for (let k = 0; k < 30; k++) {
    const h = (lo + hi) / 2;
    let over = 0;
    for (let i = from; i <= to; i++) over += Math.max(0, snow[i] - h) * CELL;
    if (over > want) lo = h;
    else hi = h;
  }
  let got = 0;
  for (let i = from; i <= to; i++) {
    const cut = Math.max(0, snow[i] - hi);
    snow[i] -= cut;
    got += cut * CELL;
  }
  return got;
}
/** 急なところは、くずれる。 */
export function slump(snow, rate = 0.3) {
  let moved = 0;
  for (let i = 0; i < N - 1; i++) {
    const d = snow[i] - snow[i + 1];
    const over = Math.abs(d) - STEEP;
    if (over <= 0) continue;
    const m = Math.sign(d) * over * 0.5 * rate;
    snow[i] -= m;
    snow[i + 1] += m;
    moved += Math.abs(m);
  }
  return moved;
}
/** はしまで積もった壁は、横へこぼれる。こぼれた量を返す（壁は、いくらでも高くはならない）。 */
export function spill(snow) {
  let a = 0;
  for (const i of [0, N - 1]) {
    const over = snow[i] - STEEP;
    if (over <= 0) continue;
    snow[i] -= over;
    a += over * CELL;
  }
  return a;
}

/* ---- 試合 ---- */
/**
 * who: 相手。x・z 場所、wall 壁の高さ、wait 次に投げるまで、up 立ってから投げるまで（この間が、ねらい目）、
 * bold 投げたあと、雪をとりに走ってくる割合、
 * roam 立つ所が、左右にどれだけ変わるか、miss ねらいのずれ、lob 山なりで投げる割合、duck 雪玉が来たら、しゃがむうまさ、big 大きい雪玉、tough 何個で雪だるまになるか
 */
export const GAMES = [
  { name: 'となりの一組', line: '雪だるまにしよう', time: 60, mine: 38, see: 1, gap: 2.1, who: [{ name: 'けんた', x: 0, z: 165, wall: 30, wait: 2.4, up: 2, miss: 0.3, lob: 0.15, duck: 0, tough: 5 }] },
  { name: '二組のふたり', line: 'ふたりが、かわるがわる立つ', time: 70, mine: 45, see: 0.75, gap: 2, who: [{ name: 'みお', x: -40, z: 158, wall: 38, wait: 3.6, up: 1.6, miss: 0.34, lob: 0.2, duck: 0.1, tough: 4, roam: 9, bold: 0.3 }, { name: 'たく', x: 42, z: 186, wall: 40, wait: 4, up: 1.6, miss: 0.3, lob: 0.5, duck: 0.1, tough: 4, roam: 9 }] },
  { name: 'かべづくりの三組', line: 'かべが高い。立つのを待とう', time: 75, mine: 44, see: 0.62, gap: 1.8, who: [{ name: 'りな', x: 12, z: 182, wall: 49, wait: 2, up: 1.45, miss: 0.27, lob: 0.6, duck: 0.35, tough: 7, roam: 24, bold: 0.15 }] },
  { name: '五年の三人', line: '3人。だれが立つか、よく見て', time: 85, mine: 47, see: 0.55, gap: 1.6, who: [{ name: 'こう', x: -58, z: 160, wall: 38, wait: 4.2, up: 1.45, miss: 0.34, lob: 0.25, duck: 0.15, tough: 3, roam: 12, bold: 0.35 }, { name: 'あや', x: 2, z: 208, wall: 40, wait: 4.8, up: 1.4, miss: 0.32, lob: 0.5, duck: 0.2, tough: 3, roam: 16 }, { name: 'しん', x: 60, z: 176, wall: 40, wait: 5.2, up: 1.35, miss: 0.3, lob: 0.7, duck: 0.2, tough: 3, roam: 16 }] },
  { name: '六年の大将', line: '大将の雪玉は、2つぶん', time: 95, mine: 48, see: 0.5, gap: 2.1, who: [{ name: 'しょう', x: -46, z: 164, wall: 38, wait: 4.8, up: 1.4, miss: 0.34, lob: 0.4, duck: 0.2, tough: 3, roam: 14, bold: 0.45 }, { name: '大将', x: 34, z: 196, wall: 46, wait: 3.4, up: 1.75, miss: 0.32, lob: 0.45, duck: 0.25, tough: 7, roam: 22, big: 1.9, boss: true }] },
];
/** 0〜4 は1周め。そのあとは、同じ相手が、少しずつうまくなって、また来る。 */
export function gameOf(i) {
  const g = GAMES[i % GAMES.length];
  const lap = Math.floor(i / GAMES.length);
  if (!lap) return { ...g, i, lap };
  const k = 1 / (1 + lap * 0.22);
  return { ...g, i, lap, gap: g.gap * (0.6 + k * 0.4), see: Math.max(0.35, g.see * 0.7), who: g.who.map((q) => ({ ...q, wait: q.wait * (0.6 + k * 0.4), up: Math.max(0.8, q.up * (0.7 + k * 0.3)), miss: q.miss * k, duck: Math.min(0.8, q.duck + lap * 0.15) })) };
}

export function wallOf(high, r) {
  const snow = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const x = Math.abs((i + 0.5) * CELL - SPAN);
    snow[i] = Math.max(0, high * clamp((SPAN + 4 - x) / 34, 0, 1) + (r() - 0.5) * 2.4);
  }
  for (let n = 0; n < 200; n++) (slump(snow, 0.8), spill(snow));
  return snow;
}
function kid(x, z, face, o = {}) {
  return { x, home: x, z, hz: z, face, run: null, carry: 0, up: 0, stand: false, hold: 0, on: 0, tough: FULL, hits: 0, out: false, scoop: 0, swing: 0, gave: 0, big: 1, ...o };
}
export function open(game, seed) {
  const r = rng(seed);
  const me = kid(0, 0, 1, { snow: wallOf(game.mine, r) });
  const foes = game.who.map((q, i) => kid(q.x, q.z, -1, { name: q.name, tough: q.tough, big: q.big ?? 1, game: q, i, t: 1.6 + i * 1.7 + r() * 0.8, mode: 'hide', snow: wallOf(q.wall, r) }));
  const w = { game, seed, me, foes, field: [], loose: 0, balls: [], t: 0, left: game.time, over: false, won: false, draw: false, events: [], arcs: [], thrown: 0, hit: 0, gift: 0, stood: 0, calm: 1.2, quiet: 0, rand: rng(seed + 99), all: 0 };
  w.all = total(w);
  return w;
}
/** 校庭にある雪、ぜんぶ（壁と、地面に落ちた玉と、飛んでいる玉と、体についた雪と、手の中）。 */
export const total = (w) => [w.me, ...w.foes].reduce((a, k) => a + sum(k.snow) + k.on + k.hold + k.carry, 0) + w.balls.reduce((a, b) => a + b.a, 0) + w.field.reduce((a, b) => a + b.a, 0) + w.loose;

/** 体についた雪の割合（1で、雪だるま）。相手が何人もいるときは、みんなの平均。 */
export const covered = (list) => list.reduce((a, k) => a + Math.min(1, k.hits / k.tough), 0) / list.length;
/** いまチャイムが鳴ったら。1 勝ち、0 引き分け、-1 負け。 */
export const leading = (w) => Math.sign(Math.round((covered(w.foes) - covered([w.me])) * 1e6));

export const SAFE = 31; // 壁がこれより低いと、しゃがんでいても当たる
/** 立ったときの高さ。壁が高ければ、雪にのって、頭を出す。 */
export const reachOf = (k) => Math.max(TALL, cover(k) + 14);
export const heightOf = (k) => LOW + (reachOf(k) - LOW) * k.up;
export const wallZ = (k) => k.hz + k.face * GAP;
/** 壁の、体の前の所の高さ。相手は、壁のうしろを左右に動く（home が壁のまんなか）。 */
export const cover = (k) => k.run ? 0 : [-6, 0, 6].reduce((a, q) => a + depth(k.snow, k.x - k.home + q) / 3, 0);
/** 投げる手の場所。 */
export const handOf = (k) => ({ x: k.x + k.face * 9, y: reachOf(k) + 7, z: k.z + k.face * 3 });
export function snowNear(k) {
  let s = 0;
  for (let i = col(-REACH); i <= col(REACH); i++) s += k.snow[i] * CELL;
  return s;
}
/** 手の届く所に、雪玉1つぶんの雪があるか。 */
export const hasSnow = (k) => k.hold > 0 || snowNear(k) >= BALL * k.big * 1.6;
export const canThrow = (w, k) => !k.out && k.scoop <= 0 && !(k.dizzy > 0) && hasSnow(k);

/** 立つとき、自分の前の壁から、雪をひとつかみ。 */
export function grab(w, k) {
  if (k.hold > 0 || !canThrow(w, k)) return k.hold > 0;
  k.hold = scoop(k.snow, -REACH, REACH, BALL * k.big);
  w.events.push({ k: 'grab', by: k });
  return true;
}
/** やめて、しゃがむ。雪は、壁にもどす。 */
export function putBack(w, k) {
  if (!k.hold) return;
  heap(k.snow, 0, k.hold, 14);
  k.hold = 0;
}
/** 投げる。yaw は横の向き（右が +）、rise は角度（たて÷よこ）、v は速さ。 */
export function toss(w, k, yaw, rise, v) {
  if (w.over || !grab(w, k)) return null;
  const a = k.hold;
  k.hold = 0;
  const h = handOf(k);
  const flat = v / Math.sqrt(1 + rise * rise);
  const b = { ...h, vx: Math.sin(yaw) * flat, vy: rise * flat, vz: Math.cos(yaw) * flat * k.face, a, r: Math.sqrt(a / Math.PI), by: k, path: [[h.x, h.y, h.z]], n: 0, seen: new Set() };
  w.balls.push(b);
  w.arcs.push(b);
  k.scoop = 0.75;
  k.swing = 0.34;
  if (k === w.me) {
    w.thrown++;
    w.quiet = 0;
  }
  w.events.push({ k: 'toss', b, by: k });
  return b;
}
const within = (x, k, r) => Math.abs(x - k.x) < HALF + r * 0.7;
/**
 * 雪玉が a から b へ動いたあいだに、何かに当たったか。
 * { hit: 人 }、{ wall: その壁の人, x, y, top }、{ ground: true } か、null。
 */
function meet(a, b, r, targets, sec = 0) {
  let first = null;
  const at = (z) => {
    if ((a.z - z) * (b.z - z) > 0 || a.z === b.z) return null;
    const u = (z - a.z) / (b.z - a.z);
    return { u, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  };
  for (const k of targets) {
    const p = at(wallZ(k));
    if (p && (!first || p.u < first.u)) {
      const top = depth(k.snow, p.x - k.home);
      if (top > 2 && p.y < top + r * 0.35) first = { u: p.u, wall: k, x: p.x, y: Math.max(0, p.y), top };
    }
    const m = sec ? ahead(k, sec) : k;
    const q = at(m.z);
    if (q && !k.out && (!first || q.u < first.u) && within(q.x, m, r) && q.y > -2 && q.y < heightOf(k) + r * 0.6) first = { u: q.u, hit: k, x: q.x, y: q.y };
  }
  if (first) return first;
  return b.y <= 0 ? { ground: true, x: b.x, y: 0 } : null;
}
/* ---- 雪をとりに、走ってくる ---- */
const HAUL = BALL * 4; // 1度に、かかえていく雪
const NERVE = 5; // これだけ雪玉が飛んでこないと、こわくなくなる
function route(k, t) {
  const q = k.run;
  const u = t < q.go ? t / q.go : t < q.go + q.stay ? 1 : 1 - (t - q.go - q.stay) / q.back;
  const e = clamp(u, 0, 1);
  return { x: q.ax + (q.bx - q.ax) * e, z: q.az + (q.bz - q.az) * e };
}
/** sec 秒あとに、いる所。走っていなければ、いまの所。 */
export function ahead(k, sec) {
  return k.run && !k.out ? route(k, k.run.t + Math.max(0, sec - (k.dizzy ?? 0))) : k;
}
function dash(w, k) {
  const [bx, bz] = [clamp(k.home * 0.35, -16, 16), GAP + 16];
  const d = Math.hypot(k.x - bx, k.z - bz);
  k.run = { ax: k.x, az: k.z, bx, bz, go: d / 50, stay: 0.8, back: d / 38, t: 0, got: false };
  k.mode = 'run';
  k.bold = false;
  w.events.push({ k: 'run', by: k });
}
function running(w, k) {
  const q = k.run;
  k.stand = true;
  q.t += DT;
  Object.assign(k, route(k, q.t));
  if (!q.got && q.t > q.go + q.stay * 0.6) {
    q.got = true;
    k.carry = scoop(w.me.snow, -REACH, REACH, HAUL);
    w.lost = (w.lost ?? 0) + 1;
    w.events.push({ k: 'steal', by: k });
  }
  if (q.t < q.go + q.stay + q.back) return;
  if (k.carry) {
    heap(k.snow, 0, k.carry, 14);
    w.events.push({ k: 'home', by: k });
  }
  Object.assign(k, { carry: 0, run: null, mode: 'hide', stand: false, t: k.game.wait * 0.6 });
  w.quiet = Math.min(w.quiet, NERVE - 2.5);
}
/** 走っているときに当たった: かかえた雪を落として、手ぶらで帰る。 */
function tumble(w, k) {
  if (k.carry) w.field.push({ x: k.x + 7, z: k.z - 3, a: k.carry });
  k.carry = 0;
  const q = k.run;
  k.run = { ax: q.ax, az: q.az, bx: k.x, bz: k.z, go: 0, stay: 0, back: Math.max(0.2, Math.hypot(k.x - q.ax, k.z - q.az) / 62), t: 0, got: true };
}
/** 飛ぶ先を、何かに当たるまでたどる。{ path, end } */
export function trace(w, k, yaw, rise, v, targets = k === w.me ? w.foes : [w.me]) {
  const h = handOf(k);
  const flat = v / Math.sqrt(1 + rise * rise);
  const [vx, vz] = [Math.sin(yaw) * flat, Math.cos(yaw) * flat * k.face];
  let vy = rise * flat;
  let p = h;
  const path = [[h.x, h.y, h.z]];
  for (let n = 0; n < 400; n++) {
    vy -= G * DT;
    const q = { x: p.x + vx * DT, y: p.y + vy * DT, z: p.z + vz * DT };
    const end = meet(p, q, Math.sqrt((BALL * k.big) / Math.PI), targets, (n + 1) * DT);
    path.push([q.x, Math.max(0, q.y), q.z]);
    if (end) return { path, end };
    p = q;
  }
  return { path, end: { ground: true } };
}
/** 地面のこの場所に落ちた雪を、自分の壁にできる人。 */
const giftTo = (x, z, targets) => targets.find((k) => !k.out && Math.abs(x - k.home) < SPAN * 0.8 && Math.abs(z - (k.hz + (k.face * GAP) / 2)) < 26) ?? null;
/**
 * 頭の上を通りすぎる所。{ k, x, y, z, i（道すじの何番め）, wait: 立っていれば当たる } か、null。
 * 落ちる所だけを見せると、絵の上では体に重なって、当たるように見える。
 */
export function passes(w, path, moving = true) {
  for (let i = 1; i < path.length; i++) {
    for (const k of w.foes) {
      if (k.out) continue;
      const m = moving ? ahead(k, i * DT) : k;
      const [a, b] = [path[i - 1], path[i]];
      if ((a[2] - m.z) * (b[2] - m.z) > 0 || a[2] === b[2]) continue;
      const u = (m.z - a[2]) / (b[2] - a[2]);
      const [x, y] = [0, 1].map((n) => a[n] + (b[n] - a[n]) * u);
      if (Math.abs(x - m.x) < HALF + 8) return { k, x, y, z: m.z, i, wait: k.up < 0.6 && y < reachOf(k) + 3 };
    }
  }
  return null;
}
/** この道すじだと、どうなるか。{ hit: 当たる相手 } か、{ wall: 雪をもらう相手 } か、null。いまのしせいのままなら、の話。 */
export function foresee(w, { path, end }) {
  if (end.hit) return { hit: end.hit };
  if (end.wall) return { wall: end.wall };
  const [x, , z] = path.at(-1);
  const near = giftTo(x, z, w.foes);
  return near ? { wall: near } : null;
}

function stick(w, k, b) {
  k.on += b.a;
  const caught = Boolean(k.run);
  const twice = k.carry > 0; // 雪をかかえていると、よけられない
  k.hits += Math.max(1, Math.round(b.a / BALL)) * (twice ? 2 : 1);
  if (k !== w.me && b.by === w.me) w.hit++;
  b.done = k;
  w.events.push({ k: 'hit', to: k, by: b.by, x: b.x, y: b.y, z: b.z, b, twice });
  if (caught) tumble(w, k);
  if (k.hits >= k.tough) {
    putBack(w, k);
    k.out = true;
    k.stand = false;
    w.events.push({ k: 'out', to: k });
  } else {
    putBack(w, k);
    k.dizzy = 0.7;
    if (k.mode && !caught) Object.assign(k, { mode: 'hide', t: 1.1 + w.rand() });
  }
}
/** 壁にぶつかった。てっぺんの近くなら、上の雪が向こうへくずれる。 */
function splash(w, b, k, top) {
  const x = b.x - k.home;
  let push = 0;
  if (top - b.y < 6) {
    push = scoop(k.snow, x - 9, x + 9, BALL * 0.45);
    w.field.push({ x: b.x, z: k.z + k.face * (GAP - 9), a: push });
  }
  heap(k.snow, x, b.a, 8);
  gave(w, b, k, push);
}
function gave(w, b, k, push = 0) {
  b.done = 'snow';
  if (b.by === w.me) {
    w.gift++;
    k.gave++;
  }
  w.events.push({ k: 'puff', x: b.x, y: b.y, z: b.z, by: b.by, push, gift: b.by === w.me, near: k, b });
}
function fly(w) {
  for (const b of w.balls) {
    b.vy -= G * DT;
    const q = { x: b.x + b.vx * DT, y: b.y + b.vy * DT, z: b.z + b.vz * DT };
    const targets = b.by === w.me ? w.foes : [w.me];
    const end = meet(b, q, b.r, targets);
    Object.assign(b, q);
    if (b.n++ % 3 === 0) b.path.push([b.x, b.y, b.z]);
    if (!end) continue;
    b.x = end.x;
    b.y = end.y;
    if (end.hit) stick(w, end.hit, b);
    else if (end.wall) splash(w, b, end.wall, end.top);
    else {
      const near = giftTo(b.x, b.z, targets);
      if (near) {
        // 足もとに落ちた雪は、かき集めて、壁に積む
        heap(near.snow, b.x - near.home, b.a, 9);
        gave(w, b, near);
      } else {
        w.field.push({ x: b.x, z: b.z, a: b.a });
        b.done = 'snow';
        w.events.push({ k: 'puff', x: b.x, y: 0, z: b.z, by: b.by, push: 0, gift: false, near: null, b });
      }
    }
  }
  for (const b of w.balls) if (b.done) b.path.push([b.x, b.y, b.z]);
  w.balls = w.balls.filter((b) => !b.done);
}

/* ---- 相手の考え ---- */
/** よこ d、たて dy の先へ届く速さ。角度は、傾き s（たて÷よこ）。 */
export function speedTo(d, dy, s) {
  const q = 2 * (d * s - dy);
  if (q <= 0) return Infinity;
  return Math.sqrt((G * d * d * (1 + s * s)) / q);
}
/** k から to へ。壁をこえて体に届く投げかたを、低いほうから（high なら高いほうから）さがす。 */
export function plan(w, k, to, high = false, slopes = high ? [1.3, 1.9] : [0.45, 0.65]) {
  const h = handOf(k);
  let spare = null;
  for (const s of slopes) {
    for (const at of [0.62, 0.9]) {
      let [dx, dz, d, v] = [0, 0, 0, 0];
      // 走っている子には、着くころにいる所をねらう
      for (let n = 0, m = to; n < (to.run ? 4 : 1); n++) {
        if (n) m = ahead(to, (d * Math.sqrt(1 + s * s)) / v);
        [dx, dz] = [m.x - h.x, (m.z - h.z) * k.face];
        d = Math.sqrt(dx * dx + dz * dz);
        v = speedTo(d, heightOf(to) * at - h.y, s);
      }
      if (v > VMAX * 1.2) continue;
      const got = { yaw: Math.atan2(dx, dz), rise: s, v };
      if (trace(w, k, got.yaw, s, v, [to]).end.hit) return got;
      spare ??= got;
    }
  }
  return spare;
}
function think(w, k) {
  if (k.out || k.dizzy > 0) {
    k.stand = false;
    return;
  }
  if (k.mode === 'run') return running(w, k);
  k.t -= DT;
  if (k.mode === 'hide') {
    k.stand = false;
    // かくれているあいだに、つぎに立つ所へ、はっていく
    if (k.up < 0.1) k.x += clamp((k.to ?? k.home) - k.x, -DT * 26, DT * 26);
    // 雪玉がしばらく飛んでこないと、そっちの雪をとりに走ってくる（1人ずつ）
    if (k.up < 0.1 && (w.quiet > NERVE || (k.bold && k.t < 0.6)) && w.foes.every((q) => !q.run || q.out)) return dash(w, k);
    if (k.t > 0) return;
    // みんなで同時には立たない
    if (w.calm > 0 || !canThrow(w, k)) {
      // 1つの校庭（yard.js）では、雪のなくなった子は、こっちの雪をとりに来る
      if (w.yard && k.up < 0.1 && w.quiet > 2 && !hasSnow(k) && hasSnow(w.me) && w.foes.every((q) => !q.run || q.out)) return dash(w, k);
      k.t = 0.3;
      return;
    }
    w.calm = w.game.gap;
    k.mode = 'aim';
    k.t = k.game.up;
    k.high = w.rand() < k.game.lob;
    grab(w, k);
    w.events.push({ k: 'rise', by: k });
    return;
  }
  // 立って、ねらっている。飛んでくる雪玉が見えたら、しゃがむ子もいる
  k.stand = true;
  for (const b of w.balls) {
    if (b.by !== w.me || b.seen.has(k) || k.z - b.z > 0.55 * b.vz) continue;
    b.seen.add(k);
    const u = (k.z - b.z) / b.vz;
    if (u > 0 && Math.abs(b.x + b.vx * u - k.x) < 16 && w.rand() < k.game.duck) {
      k.mode = 'hide';
      k.t = 0.9 + w.rand();
      putBack(w, k);
      w.events.push({ k: 'duck', by: k });
      return;
    }
  }
  if (k.t > 0) return;
  const p = plan(w, k, w.me, k.high);
  if (p) {
    const e = (w.rand() + w.rand() - 1) * k.game.miss;
    const f = 1 + (w.rand() + w.rand() - 1) * k.game.miss * 0.45;
    toss(w, k, p.yaw + e * 0.3, p.rise, p.v * f);
  }
  k.to = k.home + (w.rand() * 2 - 1) * (k.game.roam ?? 0);
  k.bold = w.rand() < (k.game.bold ?? 0);
  k.mode = 'hide';
  k.t = k.game.wait * (0.7 + w.rand() * 0.6);
}
function live(w, k) {
  k.scoop = Math.max(0, k.scoop - DT);
  k.swing = Math.max(0, k.swing - DT);
  k.dizzy = Math.max(0, (k.dizzy ?? 0) - DT);
  const up = !k.out && !k.dizzy && (k.stand || k.swing > 0) ? 1 : 0;
  k.up += (up - k.up) * Math.min(1, DT * (up ? 12 : 9));
}
export function step(w) {
  if (w.over) return;
  w.t += DT;
  w.left = Math.max(0, w.left - DT);
  w.calm = Math.max(0, w.calm - DT);
  w.quiet += DT;
  if (w.me.stand) w.stood += DT;
  for (const k of w.foes) think(w, k);
  fly(w);
  for (const k of [w.me, ...w.foes]) {
    for (let n = 0; n < 2; n++) slump(k.snow);
    w.loose += spill(k.snow);
    live(w, k);
  }
  if (w.me.out) finish(w, false);
  else if (w.foes.every((k) => k.out)) finish(w, true);
  else if (w.left <= 0 && !w.balls.length) {
    // チャイム: 雪のついた割合が、少ないほうの勝ち
    w.bell = true;
    w.draw = !leading(w);
    finish(w, leading(w) > 0);
  } else if (w.yard && stuck(w)) {
    // だれも投げられないまま、時間だけ過ぎるのはやめて、チャイム
    w.stall = (w.stall ?? 0) + DT;
    if (w.stall > 1.5) {
      w.bell = true;
      w.draw = !leading(w);
      finish(w, leading(w) > 0);
    }
  } else w.stall = 0;
}
const stuck = (w) => !w.balls.length && !hasSnow(w.me) && w.foes.every((k) => k.out || (!k.run && !hasSnow(k)));
function finish(w, won) {
  w.over = true;
  w.won = won;
  w.events.push({ k: 'over', won });
}

/** 負けたとき、次にやってみることを1つ。 */
export function advice(w) {
  if (w.lost > 1) return 'なげないと 雪を とられるよ';
  if (cover(w.me) < SAFE) return 'かべが ひくいと、当たるよ';
  if (w.thrown && w.stood / w.thrown > 1.6) return 'すばやく ねらってかくれよう';
  return 'あいてが 立ったら、なげよう';
}
