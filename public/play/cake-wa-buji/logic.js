/* 帰り道と、箱の中。画面のことは何も知らない。長さは cm、時間は秒。
   箱の中の物は箱の動きかただけで動く。くじも、おまけもない。 */
export const G = 981;
export const HALF = 11.5; // 箱の半分
export const WIDE = 300; // 道のはば
export const TOP = 150; // いちばん速い歩き
const STEP = 1 / 120;
/** ぶつかった力が、腕と箱に伝わりきるまでの時間。人も自分も、ぶつかれば すこし たわむ */
const GIVE = 0.18;
/** 前に出した箱が じかに ぶつかったとき。腕が たわむ ひまはない */
const HARD = 0.02;
/** 箱が人や犬に当たったとき。相手も すこし よろける */
const BODY = 0.16;
/** 足が、行きたい速さへ 寄っていく時間 */
export const FOOT = 0.24;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function lottery(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- ケーキ ---- 1つめが台。on は、のっている相手（-1 は箱の底）。
   grip は箱の中の すべりにくさ（1より大きいと、すべりにくい） */
const ring = (n, d, make, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return make(Math.sin(a) * d, Math.cos(a) * d); });
const berry = (on) => (x, y) => ({ k: 'berry', x, y, on, r: 1.25, h: 2.1, mu: 0.5 });
const santa = (x, y, on, k = 'santa') => ({ k, x, y, on, r: 1.3, h: 4.4, mu: 0.6, tip: 0.42 });
const plate = (x, y, on) => ({ k: 'plate', x, y, on, r: 2, h: 0.4, mu: 0.5 });
export const CAKES = {
  short: { name: 'いちごのショートケーキ', grip: 0.94, parts: () => [{ k: 'cream', r: 7.4, h: 6, mu: 0.3 }, ...ring(7, 5.3, berry(0), Math.PI / 7), santa(0, -2.2, 0), plate(0, 1.1, 0)] },
  log: { name: '丸太のケーキ', grip: 1.28, parts: () => [{ k: 'log', r: 4.1, h: 8.2, long: 9, mu: 0.32, muRoll: 0.231 }, { ...santa(-4.6, 0, 0), ph: 0 }, { k: 'mush', x: 1, y: 0, on: 0, r: 1.3, h: 2.2, mu: 0.4, ph: 0.12 }, { k: 'mush', x: 3.4, y: 0, on: 0, r: 1.1, h: 1.8, mu: 0.4, ph: -0.3 }, { ...berry(0)(6.4, 0), ph: 0.1 }] },
  chou: { name: 'シュークリームの塔', grip: 0.97, parts: () => [{ k: 'puffs', n: 8, r: 6.9, h: 3.1, mu: 0.36 }, { k: 'puffs', n: 6, r: 5.2, h: 2.9, mu: 0.33, on: 0 }, { k: 'puffs', n: 4, r: 3.6, h: 2.8, mu: 0.33, on: 1 }, { k: 'puffs', n: 1, r: 1.9, h: 2.8, mu: 0.33, on: 2 }, { ...santa(0, 0, 3, 'star'), h: 3 }] },
  ice: { name: 'アイスケーキ', grip: 0.895, parts: () => [{ k: 'ice', r: 7, h: 5.4, mu: 0.27 }, ...ring(5, 4.7, (x, y) => ({ k: 'scoop', x, y, on: 0, r: 1.5, h: 2.4, mu: 0.4 }), Math.PI / 5), santa(0, 0, 0, 'penguin')] },
  tall: { name: '3段のケーキ', grip: 0.8, parts: () => [{ k: 'cream', r: 7.6, h: 4.4, mu: 0.33 }, { k: 'cream', r: 5.5, h: 4, mu: 0.31, on: 0 }, { k: 'cream', r: 3.5, h: 3.6, mu: 0.31, on: 1 }, ...ring(6, 6.5, berry(0), Math.PI / 6), santa(0, 0, 2)] },
};
const bake = (id) => CAKES[id].parts().map((p) => ({ x: 0, y: 0, on: -1, ...p, vx: 0, vy: 0, ax: 0, ay: 0, fx: 0, fy: 0, x0: p.x ?? 0, y0: p.y ?? 0, home: p.on ?? -1, fell: false, flat: false, tipped: null, roll: 0, trail: [], dents: null }));

/** 箱の中の どれかが すべりだす、急な力（cm/s²） */
export const slips = (id) => Math.min(...bake(id).map((p) => p.muRoll ?? p.mu)) * CAKES[id].grip * G;

/* ---- 帰り道 ---- 5晩。y は、店を出てからの道のり */
export const NIGHTS = [
  { id: 'shoten', cake: 'short', where: '駅前の商店街', to: 'home', len: 2100, pack: 60, plan: { walk: 6, sign: 5, mid: [1270] } },
  { id: 'kosaten', cake: 'log', where: '信号が2つの交差点', to: 'oba', len: 2500, pack: 65, plan: { walk: 5, sign: 3, cross: [800, 1720], mid: [1380] } },
  { id: 'yokocho', cake: 'chou', where: '忘年会のよこ丁', to: 'office', len: 2400, pack: 65, plan: { walk: 3, sway: 6, sign: 5, kid: 2, mid: [830, 1930] } },
  { id: 'dote', cake: 'ice', where: '犬のさんぽ道', to: 'cat', len: 2400, pack: 34, plan: { walk: 2, dog: 5, sign: 3, kid: 1, mid: [1050] } },
  { id: 'saka', cake: 'tall', where: 'こおった坂', to: 'kame', len: 2600, pack: 65, plan: { walk: 5, sign: 3, kid: 3, dog: 1, ice: 6, cross: [1500], mid: [1270] } },
];
/** 6つめから先: 番号で決まる道。 */
export function anyNight(no) {
  const r = lottery(no * 7919 + 13);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const plan = { walk: 3 + Math.floor(r() * 4), sign: 3 + Math.floor(r() * 3) };
  const more = [['sway', 3 + Math.floor(r() * 3)], ['kid', 2], ['dog', 3], ['ice', 5], ['cross', [900 + Math.floor(r() * 700)]]];
  for (let n = 0; n < 2; n++) { const [k, v] = more.splice(Math.floor(r() * more.length), 1)[0]; plan[k] = v; }
  const cake = pick(Object.keys(CAKES));
  return { id: `no${no}`, no, cake, where: `${no}本めの帰り道`, to: pick(['home', 'oba', 'office', 'cat', 'kame']), len: 2300, pack: cake === 'ice' ? 36 : 60, plan };
}
const COATS = 7;
function street(ev) {
  const r = lottery((ev.no ?? 0) * 101 + ev.id.length * 977 + ev.len + ev.cake.charCodeAt(0) * 31);
  const { plan } = ev;
  const bands = (plan.cross ?? []).map((y, i) => ({ y, h: 300, red: i % 2 ? 0 : 1 }));
  const free = (y) => bands.every((b) => y < b.y - 130 || y > b.y + b.h + 60);
  const spread = (n, from, to, put) => { for (let i = 0; i < n; i++) { let y = from + ((i + 0.2 + r() * 0.6) / n) * (to - from); while (!free(y)) y += 90; if (y < ev.len - 170) put(y, i); } };
  const people = [];
  const things = [];
  const side = () => (r() < 0.5 ? -1 : 1);
  spread(plan.sign ?? 0, 330, ev.len - 200, (y) => { const s = side(); things.push({ k: ['kanban', 'bike', 'yuki', 'hachi'][Math.floor(r() * 4)], x: s * (68 + r() * 62), y, r: 24 }); });
  // 向こうから来る人は、こちらが着くころに、そこを通る
  const meet = (y, v) => y + (y / 95) * v;
  spread(plan.walk ?? 0, 420, ev.len - 120, (y, i) => { const v = i % 3 === 2 ? -(26 + r() * 14) : 48 + r() * 34; people.push({ k: 'walk', x: (r() * 2 - 1) * 96, y: meet(y, v), vx: 0, vy: -v, r: 21, coat: Math.floor(r() * COATS), ph: r() * 6 }); });
  spread(plan.sway ?? 0, 380, ev.len - 120, (y) => { const v = 26 + r() * 16; people.push({ k: 'sway', x: 0, mid: (r() * 2 - 1) * 45, wide: 50 + r() * 24, w: 0.9 + r() * 0.4, y: meet(y, v), vx: 0, vy: -v, r: 21, coat: Math.floor(r() * COATS), ph: r() * 6 }); });
  spread(plan.kid ?? 0, 700, ev.len - 200, (y) => people.push({ k: 'kid', x: side() * 190, y, vx: 0, vy: 0, r: 15, coat: Math.floor(r() * COATS), ph: r() * 6, go: false }));
  spread(plan.dog ?? 0, 480, ev.len - 200, (y) => { const v = 34 + r() * 16; const s = side(); people.push({ k: 'owner', x: s * 98, y: meet(y, v), vx: 0, vy: -v, r: 20, coat: Math.floor(r() * COATS), ph: r() * 6 }); const o = people.at(-1); people.push({ k: 'dog', of: o, x: o.x - s * 40, y: o.y - 20, vx: 0, vy: 0, r: 13, coat: Math.floor(r() * 3), ph: r() * 6 }); });
  // 道の まん中にも、かならず物がある（指を置いたまま まっすぐ歩いて、着けないように）
  (plan.mid ?? [900, 1500]).forEach((at, i) => { let y = at; while (!free(y) || things.some((o) => Math.abs(o.y - y) < 110)) y += 30; things.push({ k: ['yuki', 'hachi', 'kanban'][(i + ev.len + (ev.no ?? 0)) % 3], x: i % 2 ? -9 : 9, y, r: 24 }); });
  const ice = [];
  spread(plan.ice ?? 0, 380, ev.len - 220, (y) => ice.push({ x: (r() * 2 - 1) * 60, y, rx: 60 + r() * 35, ry: 60 + r() * 40 }));
  return { bands, people, things, ice };
}
/** 赤い線の手前、足がゆるみはじめる所まで（cm） */
const EASE = 10;
export const RED = 6.5;
export const GREEN = 7.5;
/** 信号: { red, left } */
export function lightOf(b, t) {
  const all = RED + GREEN;
  const p = (t + (b.red ? 0 : RED)) % all;
  return p < RED ? { red: true, left: RED - p } : { red: false, left: all - p };
}

export function open(ev) {
  const g = { ev, t: 0, x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, acc: 0, ...street(ev), parts: bake(ev.cake), smears: [], log: [], marks: [], bell: 0, over: false, bumps: 0, onIce: false, warm: 0, jx: 0, jy: 0, bvx: 0, bvy: 0, harm: 0, spans: [], kick: null, give: GIVE };
  g.dents = new Float32Array(32);
  return g;
}

/* ---- 1歩ぶん ---- want: 行きたい速さ {x, y} */
export function walk(g, want, dt) {
  g.acc += Math.min(dt, 0.1);
  while (g.acc >= STEP && !g.over) {
    g.acc -= STEP;
    one(g, want, STEP);
  }
}
/** いま 箱の中で起きることの、もとになった 体の動き */
function causeOf(g) {
  if (g.why && g.t - g.why.t < 0.9) return g.why.k;
  if (g.onIce) return 'ice';
  if (!g.last || g.t - g.last.t > 1) return 'walk';
  const b = g.last.k === 'stop' && g.bands.find((q) => q.y - g.y > 0 && q.y - g.y < 170);
  return b ? 'signal' : g.last.k;
}
function note(g, k, size, what) {
  const last = g.log.at(-1);
  if (last && last.k === k && last.what === what && g.t - last.t < 0.7) { last.size = Math.max(last.size, size); last.to = g.t; return; }
  g.log.push({ k, size, what, t: g.t, to: g.t, y: g.y, x: g.x, why: causeOf(g) });
}
function one(g, want, dt) {
  g.t += dt;
  g.warm = clamp((g.t - g.ev.pack) / 14);
  const ovx = g.vx;
  const ovy = g.vy;
  g.onIce = g.ice.some((i) => ((g.x - i.x) / i.rx) ** 2 + ((g.y - i.y) / i.ry) ** 2 < 1);
  let wx = want?.x ?? 0;
  let wy = want?.y ?? 0;
  const s = Math.hypot(wx, wy);
  if (s > TOP) { wx *= TOP / s; wy *= TOP / s; }
  // 赤い線の すぐ手前では、足が ひとりでに ゆるむ（そっと来た人は、そっと 止まれる。急いで来た人は、急に 止まる）
  for (const b of g.bands) {
    const left = b.y - 46 - g.y;
    if (left >= 0 && left < EASE && lightOf(b, g.t).red) wy = Math.min(wy, left * 2.2);
  }
  // 足は、行きたい速さへ 0.24秒で寄っていく。こおった所では、なかなか変わらない
  const k = dt / (g.onIce ? 1.5 : FOOT);
  g.vx += (wx - g.vx) * k;
  g.vy += (wy - g.vy) * k;
  const dv = Math.hypot(wx - g.vx, wy - g.vy);
  if (!g.onIce && dv > 60) {
    const v = Math.hypot(g.vx, g.vy);
    const w = Math.hypot(wx, wy);
    const along = (wx * g.vx + wy * g.vy) / (w * v || 1);
    g.last = { k: w < v ? 'stop' : v < 45 ? 'start' : along > 0.9 ? 'rush' : 'turn', t: g.t };
  }
  g.x += g.vx * dt;
  g.y += g.vy * dt;
  if (g.y < 0) { g.y = 0; g.vy = Math.max(0, g.vy); }
  if (Math.abs(g.x) > WIDE / 2 - 26) { g.x = Math.sign(g.x) * (WIDE / 2 - 26); if (Math.abs(g.vx) > 30) g.why = { k: 'wall', t: g.t }; g.vx = 0; }
  // 赤い信号の線から先へは、足が出ない
  for (const b of g.bands) {
    const line = b.y - 46;
    if (g.y >= line && g.y < line + 14 && lightOf(b, g.t).red) { if (g.vy > 20) { g.why = { k: 'red', t: g.t }; note(g, 'red', g.vy, 'red'); } g.y = line; g.vy = Math.min(0, g.vy); }
  }
  others(g, dt);
  for (const o of [...g.things, ...g.people]) {
    if (Math.abs(o.y - g.y) > 90) continue;
    // 体と、前に出した箱
    for (const [dy, r] of [[0, 20], [30, 17]]) {
      const dx = g.x - o.x;
      const ey = g.y + dy - o.y;
      const d = Math.hypot(dx, ey) || 0.01;
      const lap = r + o.r - d;
      if (lap <= 0) continue;
      const nx = dx / d;
      const ny = ey / d;
      g.x += nx * lap;
      g.y = Math.max(0, g.y + ny * lap);
      const into = (g.vx - (o.vx ?? 0)) * nx + (g.vy - (o.vy ?? 0)) * ny;
      if (into < 0) {
        g.vx -= into * 1.15 * nx;
        g.vy -= into * 1.15 * ny;
        // 足は すぐ止まるが、箱に力が届くのは、すこしずつ
        g.jx += into * 1.15 * nx;
        g.jy += into * 1.15 * ny;
        if (into < -18) g.give = !dy ? GIVE : o.vx === undefined ? HARD : BODY;
        if (into < -18 && g.t - (o.hit ?? -9) > 0.8) {
          o.hit = g.t;
          o.hn = [-nx, -ny];
          g.bumps++;
          g.why = { k: o.k === 'walk' ? 'person' : o.k, t: g.t };
          note(g, 'bump', -into, o.k);
          // ぶつかった所（絵のため）
          g.hitAt = { x: o.x + nx * o.r, y: o.y + ny * o.r, size: -into, t: g.t };
        }
      }
    }
  }
  // 箱の速さ: 歩きは そのまま、ぶつかった ぶんだけ おくれて届く
  const bx = g.vx + g.jx;
  const by = g.vy + g.jy;
  const q = dt / g.give;
  g.jx -= g.jx * q;
  g.jy -= g.jy * q;
  g.ax = (bx - g.bvx) / dt;
  g.ay = (by - g.bvy) / dt;
  g.bvx = bx;
  g.bvy = by;
  // 急な力が かかった瞬間（絵と音のため。大きさは ほんとうの加速）
  const m = Math.hypot(g.ax, g.ay);
  if (m > 230 && (!g.kick || g.t - g.kick.t > 0.6)) g.kick = { m, t: g.t, slower: g.ax * g.vx + g.ay * g.vy < 0 };
  inside(g, dt);
  reckon(g);
  if (g.y >= g.ev.len) g.over = true;
}
function others(g, dt) {
  for (const p of g.people) {
    if (p.y - g.y > 900 && p.k !== 'owner' && p.vy >= 0) continue;
    const near = p.y - g.y;
    if (p.k === 'walk') {
      // すこしは、よけてくれる
      const push = near > 30 && near < 230 && Math.abs(p.x - g.x) < 52 ? (Math.sign(p.x - g.x) || 1) * (Math.abs(p.x) > 118 ? 0 : 30) : 0;
      p.vx += (push - p.vx) * dt * 3;
    } else if (p.k === 'sway') p.vx = (p.mid + Math.sin(g.t * p.w + p.ph) * p.wide - p.x) * 4;
    else if (p.k === 'kid') {
      if (!p.go && near < 330 && near > 120) { p.go = true; p.vx = -Math.sign(p.x) * 118; }
      if (p.go && Math.abs(p.x) > 230) p.vx = 0;
    } else if (p.k === 'dog') {
      // ひもの長さまで、ケーキのにおいのほうへ
      const o = p.of;
      const smell = Math.hypot(g.x - p.x, g.y + 30 - p.y) < 240;
      let tx = smell ? g.x : o.x - Math.sign(o.x) * 34 + Math.sin(g.t * 1.3 + p.ph) * 16;
      let ty = smell ? g.y + 40 : o.y - 26;
      const l = Math.hypot(tx - o.x, ty - o.y);
      if (l > 92) { tx = o.x + ((tx - o.x) / l) * 92; ty = o.y + ((ty - o.y) / l) * 92; }
      const d = Math.hypot(tx - p.x, ty - p.y);
      const v = Math.min(smell ? 85 : 60, d * 3);
      p.vx = d > 1 ? ((tx - p.x) / d) * v : 0;
      p.vy = d > 1 ? ((ty - p.y) / d) * v : 0;
    }
    if (p.vy) for (const b of g.bands) if (p.vy < 0 && p.k !== 'dog' && Math.abs(p.y - (b.y + b.h + 30)) < 6 && lightOf(b, g.t).red) p.wait = g.t;
    const still = p.wait !== undefined && g.t - p.wait < 0.1;
    p.x += p.vx * dt;
    if (!still) p.y += p.vy * dt;
  }
}

/* ---- 箱の中 ---- 箱から見ると、箱の加速と逆の力がかかる */
function inside(g, dt) {
  const { parts, ax, ay } = g;
  const soft = (1 - g.warm * 0.38) * CAKES[g.ev.cake].grip; // 保冷剤が切れると、すべりやすい
  const near = Math.hypot(ax, ay) / (parts[0].mu * soft * G);
  g.bell = Math.max(g.bell * (1 - dt * 5), clamp((near - 0.55) / 0.45));
  for (const p of parts) {
    if (p.long) { logRoll(g, p, dt, soft); continue; }
    if (p.on >= 0 && parts[p.on].long) { ride(g, p, parts[p.on]); continue; }
    const up = p.on >= 0 ? parts[p.on] : null;
    const pvx = up?.vx ?? 0;
    const pvy = up?.vy ?? 0;
    const pax = up?.ax ?? 0;
    const pay = up?.ay ?? 0;
    const mu = (p.fell ? (p.k === 'berry' || p.k === 'scoop' ? 0.18 : 0.4) : p.mu) * soft * G;
    const rx = p.vx - pvx;
    const ry = p.vy - pvy;
    const rv = Math.hypot(rx, ry);
    const nx = -ax - pax;
    const ny = -ay - pay;
    const need = Math.hypot(nx, ny);
    const bx = p.vx;
    const by = p.vy;
    if (rv < 0.6 && need <= mu) { p.vx = pvx; p.vy = pvy; }
    else {
      const [dx, dy] = rv > 0.6 ? [rx / rv, ry / rv] : [nx / need, ny / need];
      p.vx += (-ax - mu * dx) * dt;
      p.vy += (-ay - mu * dy) * dt;
      if ((p.vx - pvx) * dx + (p.vy - pvy) * dy < 0 && need <= mu) { p.vx = pvx; p.vy = pvy; }
      const slip = Math.hypot(p.vx - pvx, p.vy - pvy);
      if (slip > 3) note(g, 'slip', slip, p.on < 0 && !p.fell ? 'base' : p.k);
      if (up && slip > 2) { const q = p.trail.at(-1); const lx = p.x - up.x; const ly = p.y - up.y; if (!q || Math.hypot(q[0] - lx, q[1] - ly) > 0.35) p.trail.push([lx, ly]); }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.on < 0) walls(g, p);
    p.ax = (p.vx - bx) / dt;
    p.ay = (p.vy - by) / dt;
    if (up) {
      const off = Math.hypot(p.x - up.x, p.y - up.y);
      const tier = p.k === 'cream' || p.k === 'puffs';
      if (off > (tier ? up.r * 0.62 : up.r + 0.2)) drop(g, p, up);
    }
    // 立っている人形は、ゆっくりした力には負けないが、がつんと来るとたおれる
    if (p.tip && !p.tipped) {
      p.fx += (ax + p.ax - p.fx) * (dt / 0.05);
      p.fy += (ay + p.ay - p.fy) * (dt / 0.05);
      if (Math.hypot(p.fx, p.fy) > p.tip * G) fall(g, p, -p.fx, -p.fy);
    }
  }
  squeeze(g);
}
function fall(g, p, x, y) { p.tipped = { a: Math.atan2(y, x) }; note(g, 'tip', 1, p.k); }
function drop(g, p, up) {
  const a = Math.atan2(p.y - up.y, p.x - up.x);
  p.on = -1;
  p.fell = true;
  const d = Math.min(HALF - 1, up.r + p.r * 0.7);
  if (!p.long) { p.x = up.x + Math.cos(a) * d; p.y = up.y + Math.sin(a) * d; }
  p.vx *= 0.5;
  p.vy *= 0.5;
  if (p.tip && !p.tipped) p.tipped = { a };
  if (p.k === 'cream' || p.k === 'puffs') p.tipped = { a };
  note(g, 'drop', 1, p.k);
  // 上にのっていた物も、いっしょに落ちる
  const i = g.parts.indexOf(p);
  for (const q of g.parts) if (q.on === i) drop(g, q, p);
}
function walls(g, p) {
  const m = HALF - p.r;
  for (const [c, v, o] of [['x', 'vx', 'y'], ['y', 'vy', 'x']]) {
    if (Math.abs(p[c]) <= m) continue;
    const s = Math.sign(p[c]);
    const hit = Math.abs(p[v]);
    p[c] = s * m;
    if (p[v] * s <= 0) continue;
    p[v] *= p.fell ? -0.3 : 0;
    if (!p.fell && hit > 4) {
      const last = g.smears.at(-1);
      if (last && last.c === c && last.s === s && Math.abs(last.at - p[o]) < 1.2) last.size = Math.min(70, last.size + hit * 0.5);
      else g.smears.push({ c, s, at: p[o], size: Math.min(70, hit) });
      const a = c === 'x' ? (s > 0 ? 0 : Math.PI) : s * (Math.PI / 2);
      for (let i = 0; i < 32; i++) { const d = Math.abs(Math.atan2(Math.sin((i / 32) * Math.PI * 2 - a), Math.cos((i / 32) * Math.PI * 2 - a))); g.dents[i] = Math.min(1.5, g.dents[i] + clamp(1 - d / 0.75) * hit * 0.012); }
      note(g, 'wall', hit, 'base');
    }
  }
}
function logRoll(g, p, dt, soft) {
  const mx = p.mu * soft * G;
  const my = p.muRoll * soft * G;
  const go = (v, a, mu) => { if (Math.abs(v) < 0.6 && Math.abs(a) <= mu) return 0; const d = Math.abs(v) > 0.6 ? Math.sign(v) : Math.sign(a); const n = v + (a - mu * d) * dt; return n * d < 0 && Math.abs(a) <= mu ? 0 : n; };
  p.vx = go(p.vx, -g.ax, mx);
  p.vy = go(p.vy, -g.ay, my);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.hypot(p.vx, p.vy) > 3) note(g, 'slip', Math.hypot(p.vx, p.vy), 'log');
  for (const [c, v, m, o] of [['x', 'vx', HALF - p.long, 'y'], ['y', 'vy', HALF - p.r, 'x']]) {
    if (Math.abs(p[c]) <= m) continue;
    const s = Math.sign(p[c]);
    const hit = Math.abs(p[v]);
    p[c] = s * m;
    if (p[v] * s <= 0) continue;
    p[v] = 0;
    if (hit > 4) { g.smears.push({ c, s, at: p[o], size: Math.min(70, hit), long: c === 'y' }); note(g, 'wall', hit, 'base'); }
  }
  p.roll = p.y / p.r;
}
function ride(g, p, log) {
  const a = p.ph + log.roll;
  p.x = p.x0 + log.x;
  p.y = log.y + Math.sin(a) * log.r;
  // 丸太がこれだけ回ると、上の物は落ちる
  if (Math.abs(a) > (p.tip ? 1.15 : 1.5)) { const s = Math.sign(a); p.on = -1; p.fell = true; p.y = clamp(log.y + s * (log.r + p.r * 0.6), -HALF + p.r, HALF - p.r); if (p.tip) p.tipped = { a: (s * Math.PI) / 2 }; note(g, 'drop', 1, p.k); }
}
/* 底に落ちた物は、台におされて、すみへ寄る。逃げ場がなければ、つぶれる */
function squeeze(g) {
  const b = g.parts[0];
  for (const p of g.parts) {
    if (!p.fell || p === b) continue;
    const keep = p.k === 'cream' || p.k === 'puffs' ? 1.08 : 0.7;
    p.x = clamp(p.x, -HALF + p.r, HALF - p.r);
    p.y = clamp(p.y, -HALF + p.r, HALF - p.r);
    const dx = b.long ? 0 : p.x - b.x;
    const dy = p.y - b.y || 0.01;
    const d = Math.hypot(dx, dy) || 0.01;
    const lap = b.r + p.r * 0.7 - d;
    if (lap <= 0) continue;
    p.x = clamp(p.x + (dx / d) * lap, -HALF + p.r * keep, HALF - p.r * keep);
    p.y = clamp(p.y + (dy / d) * lap, -HALF + p.r * keep, HALF - p.r * keep);
    const still = b.r + p.r * 0.7 - Math.hypot(b.long ? 0 : p.x - b.x, p.y - b.y);
    if (keep < 1 && still > p.r * 0.45 && !p.flat) { p.flat = true; note(g, 'flat', 1, p.k); }
  }
}

/* どの瞬間が、どれだけ こわしたか。歩きながら、あけたときの 点のひき算を そのまま数える */
function reckon(g) {
  const harm = losses(g).reduce((n, l) => n + l[1], 0);
  if (Math.abs(harm - g.harm) < 1e-4) return;
  let s = g.spans.at(-1);
  const why = causeOf(g);
  if (!s || g.t - s.to > 0.6 || (s.why !== why && why !== 'walk')) g.spans.push((s = { t: g.t, to: g.t, y: g.y, why, harm: 0 }));
  s.to = g.t;
  s.harm += harm - g.harm;
  g.harm = harm;
}
/** いちばん こわした瞬間。なければ null */
export function worst(g) {
  let best = null;
  for (const s of g.spans) if (s.harm > (best?.harm ?? 0.5)) best = s;
  return best;
}

/* ---- 箱をあけたら ---- */
/** 無事の度合い（0〜100）と、何がどうなったか。 */
export function judge(g) {
  const lost = losses(g);
  if (g.warm > 0) lost.push(['warm', g.warm * 18]);
  const berries = g.parts.filter((p) => p.k === 'berry' && p.fell).length;
  const sum = lost.reduce((n, l) => n + l[1], 0);
  const score = Math.max(0, Math.round(100 - sum));
  return { score, lost, berries, off: Math.hypot(g.parts[0].x, g.parts[0].y), grade: score >= 97 ? 4 : score >= 80 ? 3 : score >= 55 ? 2 : score >= 25 ? 1 : 0 };
}
/* 形の くずれで 引く点（保冷剤のぶんは、のぞく） */
function losses(g) {
  const b = g.parts[0];
  const lost = [];
  const off = Math.hypot(b.x, b.y);
  if (off > 0.35) lost.push(['off', Math.min(18, off * 4.5)]);
  if (b.long && Math.abs(b.roll) > 0.2) lost.push(['roll', Math.min(26, Math.abs(b.roll) * 16)]);
  const smear = g.smears.reduce((n, s) => n + s.size, 0);
  if (smear) lost.push(['smear', Math.min(20, 2 + smear * 0.14)]);
  for (const p of g.parts.slice(1)) {
    const tier = p.k === 'cream' || p.k === 'puffs';
    if (tier) {
      const up = g.parts[p.home];
      if (p.fell) lost.push(['tier', 16]);
      else { const q = Math.hypot(p.x - up.x, p.y - up.y); if (q > 0.5) lost.push(['lean', Math.min(11, q * 3.4)]); }
    } else if (p.fell) { lost.push([p.tip ? 'doll' : 'berry', p.tip ? 11 : p.flat ? 8 : 6]); }
    else if (p.tipped) lost.push(['doll', 8]);
    else if (!b.long) { const up = g.parts[p.home]; const q = Math.hypot(p.x - up.x - p.x0, p.y - up.y - p.y0); if (q > 0.5) lost.push(['stray', Math.min(4, q * 1.2)]); }
  }
  return lost;
}
export const PASS = 80;
