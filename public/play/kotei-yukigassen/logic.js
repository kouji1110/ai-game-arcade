/*
 * 「校庭の雪合戦」の計算。画面のことは何も知らない。
 * 校庭の雪は、1粒もなくならない。雪玉は、自分の前の壁からとる。
 * 当たった雪は、相手の体にくっつく（つもると、雪だるまになる）。はずれた雪は、落ちた所に積もる。つまり、相手の壁になる。
 */
export const DT = 1 / 60;
export const W = 220; // 校庭の幅
export const CELL = 2; // 雪の深さを持つ、1列の幅
export const N = W / CELL;
export const G = 270; // 落ちる速さ
export const VMAX = 310;
export const VMIN = 60;
export const BALL = 105; // 雪玉1つの雪（よこから見た広さ）
export const FULL = 6; // これだけくっつくと、雪だるま
export const TALL = 38; // 立った高さ
export const LOW = 19; // しゃがんだ高さ
const HALF = 7.5; // 体の幅の半分
const STEEP = 3.4; // となりの列との差が、これより大きいと、くずれる
export const BASE = 7; // はじめの雪の深さ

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

/* ---- 雪の地面 ---- */
const col = (x) => clamp(Math.floor(x / CELL), 0, N - 1);
export function depth(snow, x) {
  const u = clamp(x / CELL - 0.5, 0, N - 1.001);
  const i = Math.floor(u);
  return snow[i] + (snow[i + 1] - snow[i]) * (u - i);
}
export const sum = (snow) => snow.reduce((a, b) => a + b, 0) * CELL;
/** x のまわりに、雪を a だけ積む。 */
export function heap(snow, x, a, wide = 7) {
  const w = [];
  let all = 0;
  for (let i = col(x - wide * 1.8); i <= col(x + wide * 1.8); i++) {
    const d = ((i + 0.5) * CELL - x) / wide;
    const k = Math.exp(-d * d * 1.4);
    w.push([i, k]);
    all += k;
  }
  for (const [i, k] of w) snow[i] += (a * k) / all / CELL;
}
/** x0〜x1 の、高い所から a だけとる。とれた量を返す。 */
export function scoop(snow, x0, x1, a) {
  const from = col(Math.min(x0, x1));
  const to = col(Math.max(x0, x1));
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

/* ---- 試合 ---- */
/**
 * who: 相手。x 場所、wall 壁の雪の量、wait 次に投げるまで、up 立ってから投げるまで（この間が、ねらい目）、
 * miss ねらいのずれ、lob 山なりで投げる割合、duck 雪玉が来たら、しゃがむうまさ、big 大きい雪玉、tough 何個で雪だるまになるか
 */
export const GAMES = [
  { name: 'となりの一組', line: 'はずれた雪は、相手の壁になる', time: 60, mine: 860, see: 0.8, gap: 2.1, who: [{ name: 'けんた', x: 180, wall: 700, wait: 2.6, up: 1.7, miss: 0.3, lob: 0.2, duck: 0, tough: 5 }] },
  { name: '二組のふたり', line: 'ふたりが、かわるがわる立つ', time: 70, mine: 900, see: 0.62, gap: 2.1, who: [{ name: 'みお', x: 142, wall: 620, wait: 3.8, up: 1.4, miss: 0.26, lob: 0.2, duck: 0.1, tough: 4 }, { name: 'たく', x: 196, wall: 720, wait: 4.2, up: 1.3, miss: 0.22, lob: 0.7, duck: 0.1, tough: 5 }] },
  { name: '壁づくりの三組', line: '高い壁。上から落とすか、立つのを待つか', time: 75, mine: 820, see: 0.55, gap: 1.8, who: [{ name: 'りな', x: 184, wall: 1900, wait: 2.3, up: 1.3, miss: 0.17, lob: 0.8, duck: 0.35, tough: 7 }] },
  { name: '五年の三人', line: '3人。雪が、どんどん来る', time: 85, mine: 1000, see: 0.48, gap: 1.8, who: [{ name: 'こう', x: 118, wall: 480, wait: 4.4, up: 1.2, miss: 0.23, lob: 0.25, duck: 0.25, tough: 4 }, { name: 'あや', x: 159, wall: 520, wait: 5, up: 1.15, miss: 0.2, lob: 0.6, duck: 0.35, tough: 3 }, { name: 'しん', x: 200, wall: 640, wait: 5.4, up: 1.1, miss: 0.18, lob: 0.85, duck: 0.35, tough: 3 }] },
  { name: '六年の大将', line: '大将の雪玉は、2つぶん', time: 95, mine: 1150, see: 0.42, gap: 2.4, who: [{ name: 'しょう', x: 134, wall: 560, wait: 5.4, up: 1.2, miss: 0.24, lob: 0.4, duck: 0.3, tough: 3 }, { name: '大将', x: 190, wall: 1200, wait: 3.8, up: 1.6, miss: 0.22, lob: 0.45, duck: 0.35, tough: 8, big: 1.9, boss: true }] },
];
/** 0〜4 は1周め。そのあとは、同じ相手が、少しずつうまくなって、また来る。 */
export function gameOf(i) {
  const g = GAMES[i % GAMES.length];
  const lap = Math.floor(i / GAMES.length);
  if (!lap) return { ...g, i, lap };
  const k = 1 / (1 + lap * 0.22);
  return { ...g, i, lap, gap: g.gap * (0.6 + k * 0.4), see: Math.max(0.3, g.see * 0.7), who: g.who.map((q) => ({ ...q, wait: q.wait * (0.6 + k * 0.4), up: Math.max(0.75, q.up * (0.7 + k * 0.3)), miss: q.miss * k, duck: Math.min(0.8, q.duck + lap * 0.15) })) };
}

function kid(x, face, o = {}) {
  return { x, face, y: 0, up: 0, stand: false, hold: 0, on: 0, tough: FULL, hits: 0, out: false, hand: 1, scoop: 0, swing: 0, gave: 0, big: 1, ...o };
}
export function open(game, seed) {
  const snow = new Float64Array(N);
  const r = rng(seed);
  for (let i = 0; i < N; i++) snow[i] = BASE + Math.sin(i * 0.31 + seed) * 0.7 + Math.sin(i * 0.13) * 0.8;
  const me = kid(30, 1);
  const foes = game.who.map((q, i) => kid(q.x, -1, { ...q, big: q.big ?? 1, i, t: 1.6 + i * 1.7 + r() * 0.8, mode: 'hide' }));
  // それぞれの前に、壁
  const wall = (k, a) => {
    // 上の平らな、かまくらのような壁
    for (const q of [-7, -2, 3, 8]) heap(snow, k.x + k.face * (24 + q), a / 4, 6);
  };
  wall(me, game.mine);
  for (const [i, k] of foes.entries()) wall(k, game.who[i].wall);
  for (let n = 0; n < 200; n++) slump(snow, 0.8);
  const w = { game, seed, snow, me, foes, balls: [], t: 0, left: game.time, over: false, won: false, draw: false, events: [], arcs: [], thrown: 0, hit: 0, gift: 0, stood: 0, calm: 1.2, rand: rng(seed + 99), all: 0 };
  for (const k of [me, ...foes]) k.y = depth(snow, k.x);
  w.all = total(w);
  return w;
}
/** 校庭にある雪、ぜんぶ（地面と、飛んでいる玉と、体についた雪と、手の中）。 */
export const total = (w) => sum(w.snow) + w.balls.reduce((a, b) => a + b.a, 0) + [w.me, ...w.foes].reduce((a, k) => a + k.on + k.hold, 0);

export const heightOf = (k) => LOW + (TALL - LOW) * k.up;
/** 投げる手の場所。 */
export const handOf = (k) => ({ x: k.x - k.face * 2, y: k.y + TALL + 5 });
/** 自分の前の壁から、雪玉1つぶんとれるか。 */
export function reachOf(w, k) {
  return [k.x + k.face * 9, k.x + k.face * 44];
}
export function snowNear(w, k) {
  const [a, b] = reachOf(w, k);
  let s = 0;
  for (let i = col(Math.min(a, b)); i <= col(Math.max(a, b)); i++) s += w.snow[i] * CELL;
  return s;
}
export const canThrow = (w, k) => !k.out && k.scoop <= 0 && (k.hold > 0 || snowNear(w, k) >= BALL * k.big * 0.6);

/** 立つとき、自分の前の壁から、雪をひとつかみ。 */
export function grab(w, k) {
  if (k.hold > 0 || !canThrow(w, k)) return k.hold > 0;
  const [x0, x1] = reachOf(w, k);
  k.hold = scoop(w.snow, x0, x1, BALL * k.big);
  w.events.push({ k: 'grab', by: k });
  return true;
}
/** やめて、しゃがむ。雪は、前にもどす。 */
export function putBack(w, k) {
  if (!k.hold) return;
  heap(w.snow, k.x + k.face * 24, k.hold, 9);
  k.hold = 0;
}
/** 投げる。(dx, dy) の向きに、速さ v。 */
export function toss(w, k, dx, dy, v) {
  if (w.over || !grab(w, k)) return null;
  const a = k.hold;
  k.hold = 0;
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  const h = handOf(k);
  const b = { x: h.x, y: h.y, vx: (dx / d) * v, vy: (dy / d) * v, a, r: Math.sqrt(a / Math.PI), by: k, path: [[h.x, h.y]], n: 0, seen: new Set() };
  w.balls.push(b);
  w.arcs.push(b);
  k.scoop = 0.75;
  k.swing = 0.34;
  if (k === w.me) w.thrown++;
  w.events.push({ k: 'toss', b, by: k });
  return b;
}
/** 飛ぶ先を、落ちるまで（または sec 秒）たどる。 */
export function trace(w, x, y, vx, vy, sec = 6) {
  const out = [[x, y]];
  for (let t = 0; t < sec; t += DT) {
    vy -= G * DT;
    x += vx * DT;
    y += vy * DT;
    out.push([x, y]);
    if (x < -30 || x > W + 30 || y < depth(w.snow, x)) break;
  }
  return out;
}
const bodyHit = (k, x, y, r) => !k.out && Math.abs(x - k.x) < HALF + r * 0.7 && y > k.y - 2 && y < k.y + heightOf(k) + r * 0.6;

function stick(w, k, b) {
  k.on += b.a;
  k.hits += Math.max(1, Math.round(b.a / BALL));
  if (k !== w.me && b.by === w.me) w.hit++;
  b.done = k;
  w.events.push({ k: 'hit', to: k, by: b.by, x: b.x, y: b.y, b });
  if (k.hits >= k.tough) {
    putBack(w, k);
    k.out = true;
    k.stand = false;
    w.events.push({ k: 'out', to: k });
  } else k.dizzy = 0.7;
}
/** 雪の面にぶつかった。強く、壁のてっぺんに当たると、上の雪が向こうへくずれる。 */
function splash(w, b) {
  const dir = Math.sign(b.vx) || 1;
  const x = clamp(b.x, 2, W - 2);
  const top = depth(w.snow, x);
  let crest = 0;
  for (let q = 0; q < 14; q += CELL) crest = Math.max(crest, depth(w.snow, x + dir * q));
  const hard = Math.abs(b.vx);
  let push = 0;
  if (hard > 150 && crest - top < 7) {
    push = scoop(w.snow, x - dir * 2, x + dir * 12, 34);
    heap(w.snow, clamp(x + dir * 17, 4, W - 4), push, 5);
  }
  heap(w.snow, x, b.a, 6.5);
  b.done = 'snow';
  const near = w.foes.find((k) => Math.abs(k.x + k.face * 23 - x) < 27);
  if (b.by === w.me && near && !near.out) {
    w.gift++;
    near.gave++;
  }
  w.events.push({ k: 'puff', x, y: top, by: b.by, push, gift: b.by === w.me && !!near && !near.out, near });
}
function fly(w) {
  for (const b of w.balls) {
    b.vy -= G * DT;
    b.x += b.vx * DT;
    b.y += b.vy * DT;
    if (b.n++ % 3 === 0) b.path.push([b.x, b.y]);
    const mine = b.by === w.me;
    for (const k of mine ? w.foes : [w.me]) {
      if (!bodyHit(k, b.x, b.y, b.r)) continue;
      stick(w, k, b);
      break;
    }
    if (b.done) continue;
    // 雪だるまになった子にも、当たる（雪は、その足もとへ落ちる）
    for (const k of w.foes)
      if (k.out && Math.abs(b.x - k.x) < 11 && b.y < k.y + 32 && b.y > k.y) {
        b.x = k.x - Math.sign(b.vx) * 12;
        splash(w, b);
        break;
      }
    if (b.done) continue;
    if (b.x < 0 || b.x > W) {
      // 校庭のはしの、さくに当たって落ちる
      b.x = clamp(b.x, 1, W - 1);
      b.vx *= -0.12;
    }
    if (b.y <= depth(w.snow, b.x)) splash(w, b);
  }
  for (const b of w.balls) if (b.done) b.path.push([b.x, b.y]);
  w.balls = w.balls.filter((b) => !b.done);
}

/* ---- 相手の考え ---- */
/** (tx, ty) へ届く速さ。角度は、傾き s（たて÷よこ）。 */
export function speedTo(dx, dy, s) {
  const d = Math.abs(dx);
  const q = 2 * (d * s - dy);
  if (q <= 0) return Infinity;
  return Math.sqrt((G * d * d * (1 + s * s)) / q);
}
const SLOPES = [0.32, 0.55, 0.85, 1.25, 1.9, 2.9];
/** k から to へ。壁をこえて体に届く投げかたを、低いほうから（lob なら高いほうから）さがす。 */
export function plan(w, k, to, high = false) {
  const h = handOf(k);
  const list = high ? [...SLOPES].reverse() : SLOPES;
  let spare = null;
  for (const s of list) {
    for (const at of to.up > 0.5 ? [0.75, 0.45] : [0.7]) {
      const ty = to.y + heightOf(to) * at;
      const v = speedTo(to.x - h.x, ty - h.y, s);
      if (v > VMAX) continue;
      const u = 1 / Math.sqrt(1 + s * s);
      const dir = Math.sign(to.x - h.x);
      const q = trace(w, h.x, h.y, dir * v * u, v * s * u);
      const ok = q.some(([x, y]) => bodyHit(to, x, y, 5));
      const got = { dx: dir, dy: s, v };
      if (ok) return got;
      spare ??= got;
    }
  }
  return spare;
}
function think(w, k) {
  if (k.out) {
    k.stand = false;
    return;
  }
  k.t -= DT;
  if (k.dizzy > 0) {
    k.stand = false;
    return;
  }
  if (k.mode === 'hide') {
    k.stand = false;
    if (k.t > 0) return;
    // みんなで同時には立たない
    if (w.calm > 0 || !canThrow(w, k)) {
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
    if (b.by !== w.me || b.seen.has(k)) continue;
    const near = trace(w, b.x, b.y, b.vx, b.vy, 0.55).some(([x, y]) => bodyHit(k, x, y, b.r));
    if (!near) continue;
    b.seen.add(k);
    if (w.rand() < k.game.duck) {
      k.mode = 'hide';
      k.t = 0.9 + w.rand();
      w.events.push({ k: 'duck', by: k });
      return;
    }
  }
  if (k.t > 0) return;
  const p = plan(w, k, w.me, k.high);
  if (p) {
    const e = (w.rand() + w.rand() - 1) * k.game.miss;
    const f = 1 + (w.rand() + w.rand() - 1) * k.game.miss * 0.8;
    toss(w, k, p.dx, p.dy * (1 + e), Math.min(VMAX * 1.05, p.v * f));
  }
  k.mode = 'hide';
  k.t = k.game.wait * (0.7 + w.rand() * 0.6);
}
function live(w, k) {
  k.scoop = Math.max(0, k.scoop - DT);
  k.swing = Math.max(0, k.swing - DT);
  k.dizzy = Math.max(0, (k.dizzy ?? 0) - DT);
  const up = !k.out && !k.dizzy && (k.stand || k.swing > 0) ? 1 : 0;
  k.up += (up - k.up) * Math.min(1, DT * (up ? 12 : 9));
  // 足は、いつも雪の上
  let y = 0;
  for (const q of [-5, 0, 5]) y += depth(w.snow, k.x + q) / 3;
  k.y += (y - k.y) * Math.min(1, DT * 8);
}
export function step(w) {
  if (w.over) return;
  w.t += DT;
  w.left = Math.max(0, w.left - DT);
  w.calm = Math.max(0, w.calm - DT);
  if (w.me.stand) w.stood += DT;
  for (const k of w.foes) {
    k.game ??= w.game.who[k.i];
    think(w, k);
  }
  fly(w);
  for (let n = 0; n < 2; n++) slump(w.snow);
  for (const k of [w.me, ...w.foes]) live(w, k);
  if (w.me.out) finish(w, false);
  else if (w.foes.every((k) => k.out)) finish(w, true);
  else if (w.left <= 0 && !w.balls.length) {
    // チャイム: 雪のついた割合が、少ないほうの勝ち
    const mine = w.me.hits / w.me.tough;
    const theirs = w.foes.reduce((a, k) => a + Math.min(1, k.hits / k.tough), 0) / w.foes.length;
    w.bell = true;
    if (mine === theirs) w.draw = true;
    finish(w, theirs > mine);
  }
}
function finish(w, won) {
  w.over = true;
  w.won = won;
  w.events.push({ k: 'over', won });
}

/* ---- 終わったあとの、投げかた ---- */
export function habit(w) {
  const mine = w.arcs.filter((b) => b.by === w.me && b.path.length > 1);
  if (!mine.length) return null;
  const rise = mine.map((b) => {
    const top = Math.max(...b.path.map((q) => q[1]));
    return top - b.path[0][1];
  });
  const high = rise.reduce((a, b) => a + b, 0) / rise.length;
  const wall = snowNear(w, w.me);
  const rate = w.hit / mine.length;
  const name =
    rate >= 0.7 && mine.length >= 3
      ? 'ねらいのいい人'
      : w.gift >= 6 && w.gift > w.hit
        ? '壁をあげる人'
        : high > 75
          ? '山なりの人'
          : high < 26
            ? 'まっすぐな人'
            : wall > w.game.mine * 0.9
              ? '守りのかたい人'
              : '休まず投げる人';
  return { name, high, rate, wall, thrown: mine.length };
}
/** 負けたとき、次にやってみることを1つ。 */
export function advice(w) {
  if (snowNear(w, w.me) < BALL * 1.5) return '投げすぎて、壁がなくなった。しゃがんで待てば、相手のはずした雪が壁になる';
  if (w.thrown && w.stood / w.thrown > 1.4) return '立っている時間が長い。引いたら、早めにはなす';
  if (w.gift > w.hit) return 'はずれた雪で、相手の壁が高くなった。相手が立ったときにねらう';
  return '相手が立って、腕を引いたときが、ねらい目';
}
