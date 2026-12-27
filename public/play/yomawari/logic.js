/*
 * 「夜回り」の計算。画面のことは何も知らない。
 * だまっているほど、次の拍子木は遠くまで届く。押しているあいだは、輪がちぢむ（加減して打つ）。
 * 届いた家は、みんな起きる。
 * 犬も、赤ちゃんの泣き声も、同じ「音」。音が音を呼ぶ。
 * だれの役にも立たない音（空打ち）は、うるさいだけ。3つたまると、町の人にしかられて提灯が消える（役に立つ1回で、1つへる）。
 * 点は、当てつづけるほど高い。空打ちをするか赤ちゃんを起こすと、はじめにもどる。だから、目をつぶって同じ間で打っても、点にならない。
 */
export const W = 300;
export const H = 400;
export const DT = 1 / 60;
const COLS = [38, 113, 187, 262];
const ROWS = [36, 118, 200, 282, 364];
/** 家のある20か所。0〜19（左上から、横に読む順）。 */
export const SLOTS = ROWS.flatMap((y) => COLS.map((x) => ({ x, y })));
/** 歩く道。町をひとまわり。 */
export const ROUTE = [
  { x: 75, y: 323 },
  { x: 75, y: 77 },
  { x: 225, y: 77 },
  { x: 225, y: 323 },
];
const LEGS = ROUTE.map((a, i) => {
  const b = ROUTE[(i + 1) % ROUTE.length];
  const len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
  return { a, b, len, ux: (b.x - a.x) / len, uy: (b.y - a.y) / len };
});
export const LAP = LEGS.reduce((s, l) => s + l.len, 0);
export function onRoute(s) {
  s = ((s % LAP) + LAP) % LAP;
  for (const l of LEGS) {
    if (s <= l.len) return { x: l.a.x + l.ux * s, y: l.a.y + l.uy * s, ux: l.ux, uy: l.uy };
    s -= l.len;
  }
  return { ...ROUTE[0], ux: 0, uy: -1 };
}

export const WALK = 46; // 1秒に歩く長さ
export const NEAR = 30; // 打ってすぐ、また打ったときに届く長さ
export const GROW = 34; // 1秒だまるごとにのびる長さ
export const FAR = 172; // いちばん遠く
export const SOFT = 125; // 押しているあいだ、1秒にちぢむ長さ
const GRACE = 0.16; // これより短い「押す」は、加減しない
export const LAMPS = 5;
export const NOISY = 3; // うるさいだけの1回がこれだけたまると、しかられる
export const CHAIN = 5; // つづけて当てたときの点は、100点の5倍まで
const SOUND = 330; // 音の輪が広がる速さ
const DOG = 96; // 犬の声が届く長さ
const CRY = 62; // 赤ちゃんの泣き声が届く長さ
export const LULL = 4.5; // 鐘が鳴ったあと、赤ちゃんが起きない秒
const TOLL = [22, 12]; // はじめの鐘と、次の鐘までの秒
const KIDS_NEAR = 58; // こども向け: つづけて打ってもとなりの家には届く
const BLOW = 58; // 風で輪の中心が流される長さ

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 12月25日から大みそかまでの7晩。
 * len: 一晩の長さ（秒）、fires: 火の数、life: ぼやになるまでの秒、aka: 赤ちゃん、inu: 犬、mimi: 火のうち、耳の遠いじいちゃんの家の割合、
 * doro: どろぼうの数、kaze: 風の強さ（0〜1）、tanu: 送り拍子木、kane: 除夜の鐘。fresh: その晩に、はじめて出るもの
 * 数は、scripts/yomawari-sim.mjs で「見て打つ人」が勝つ割合を測り、ひと晩ごとに少しずつ下がるように決めた
 */
const calm = { inu: 0, mimi: 0, doro: 0, kaze: 0, tanu: false, kane: false };
export const NIGHTS = [
  { ...calm, len: 56, fires: 13, life: 16, aka: 2, fresh: ['hi', 'aka'] },
  { ...calm, len: 60, fires: 18, life: 13, aka: 3, inu: 1, fresh: ['inu'] },
  { ...calm, len: 64, fires: 16, life: 13.5, aka: 3, inu: 1, mimi: 0.25, fresh: ['mimi'] },
  { ...calm, len: 66, fires: 15, life: 13.5, aka: 3, inu: 1, doro: 3, fresh: ['doro'] },
  { ...calm, len: 68, fires: 21, life: 13, aka: 3, inu: 1, kaze: 0.35, fresh: ['kaze'] },
  { ...calm, len: 70, fires: 23, life: 12.5, aka: 3, inu: 1, tanu: true, fresh: ['tanu'] },
  { ...calm, len: 80, fires: 30, life: 12, aka: 3, inu: 1, mimi: 0.1, doro: 2, tanu: true, kane: true, fresh: ['kane'] },
];
const MIX = [
  { inu: 2, mimi: 0, doro: 2, kaze: 0.5, tanu: false, kane: false },
  { inu: 1, mimi: 0.3, doro: 0, kaze: 0, tanu: true, kane: false },
  { inu: 2, mimi: 0, doro: 3, kaze: 0, tanu: false, kane: false },
  { inu: 1, mimi: 0.2, doro: 2, kaze: 0.5, tanu: true, kane: false },
];
/** 年が明けたあとは、毎晩ちがう取り合わせで、少しずつ忙しくなる。 */
export function nightOf(i) {
  if (i < NIGHTS.length) return NIGHTS[i];
  const k = i - NIGHTS.length;
  return { len: 72, fires: Math.min(40, 22 + k), life: Math.max(9, 12 - k * 0.1), aka: Math.min(6, 3 + Math.floor(k / 4)), fresh: [], ...MIX[k % MIX.length] };
}
/*
 * 点の目安。200晩ずつ回した、まん中の点（打つ人の書き方は scripts/yomawari-sim.mjs と同じ）。
 * blind: 目をつぶって同じ間で打つ（0.8〜4秒のうち、いちばん点になる間）。careful: 見て打ち、輪の大きさを少しまちがえる（miss 10）。
 * 年が明けたあとは、晩ごとの差（blind 150〜650、careful 3400〜4950）のまん中。NIGHTS や点を変えたら測りなおす。
 */
const MARKS = [[550, 2900], [450, 3400], [300, 2500], [350, 2600], [450, 4500], [500, 3900], [800, 8200]];
export function marksOf(i) {
  const [blind, careful] = MARKS[i] ?? [400, 4000];
  return { blind, careful };
}
/** 0番は12月25日。 */
export function dateOf(i) {
  if (i < 7) return `12月${25 + i}日`;
  return i < 38 ? `1月${i - 6}日` : `2月${Math.min(28, i - 37)}日`;
}

const dist = (a, b) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));

/** 今夜、だれがどこに住んでいて、いつ火を消し忘れるか。 */
export function plan(night, seed) {
  const r = rng(seed);
  const int = (n) => Math.floor(r() * n);
  const free = SLOTS.map((_, i) => i);
  const take = (ok) => {
    const list = free.filter(ok);
    const i = list.length ? list[int(list.length)] : free[int(free.length)];
    free.splice(free.indexOf(i), 1);
    return i;
  };
  const far = (list, d) => (i) => list.every((q) => dist(SLOTS[q], SLOTS[i]) > d);
  const aka = [];
  for (let k = 0; k < night.aka; k++) aka.push(take(far(aka, 90)));
  const inu = [];
  for (let k = 0; k < night.inu; k++) inu.push(take(far(inu, 100)));
  const tanu = night.tanu ? take(() => true) : -1;
  // 火: だんだん間がつまる。はじめの1つは、すぐ
  const fires = [];
  const last = night.len - night.life * 0.75;
  for (let k = 0; k < night.fires; k++) {
    const u = k / (night.fires - 1);
    fires.push({ at: k === 0 ? 1.2 : 1.2 + (last - 1.2) * (u * 0.8 + u * u * 0.2) + (r() - 0.5) * 1.8, mimi: k > 1 && r() < night.mimi });
  }
  // 2つ、つづけて出る所をつくる（まとめて届けるか、すぐ打つか）
  for (let k = 3; k < fires.length; k += 3) fires[k].at = fires[k - 1].at + 0.6 + r() * 1.2;
  const doro = [];
  for (let k = 0; k < night.doro; k++) doro.push(9 + ((night.len - 26) * k) / Math.max(1, night.doro - 1) + r() * 3);
  return { aka, inu, tanu, fires: fires.sort((a, b) => a.at - b.at), doro, homes: free.slice() };
}

export function open(night, seed, { kids = false } = {}) {
  const p = plan(night, seed);
  const houses = SLOTS.map((s, i) => ({
    i,
    x: s.x,
    y: s.y,
    kind: kids ? 'ie' : p.aka.includes(i) ? 'aka' : p.inu.includes(i) ? 'inu' : 'ie',
    fire: null, // { left, life, mimi, heard }
    awake: 0, // 起きている（赤ちゃんは泣いている）残りの秒
    tired: 0, // 犬がほえて、つかれている
    lit: false, // こども向け: 灯りがついた
    burnt: 0,
  }));
  const blow = Number(night.kaze); // はじめて吹く夜は弱め。輪のずれに気づかない人が急に負けないように
  const [kx, ky] = [[1, 0], [-1, 0], [0, 1], [0, -1]][seed % 4];
  const kaze = { x: kx * blow, y: ky * blow };
  return {
    night,
    seed,
    kids,
    t: 0,
    at: 60, // 道の上のどこか
    pos: onRoute(60),
    hold: false, // 押している（立ち止まって、加減している）
    held: 0,
    reach: kids ? 92 : NEAR, // いま打つと届く長さ
    quiet: 0, // 前に打ってからの秒
    houses,
    homes: p.homes,
    fires: p.fires,
    doro: p.doro,
    thief: [], // { x, y, to, home, run }
    tanu: p.tanu >= 0 ? { i: p.tanu, x: SLOTS[p.tanu].x, y: SLOTS[p.tanu].y, wait: 0, r: 0, move: 0 } : null,
    kaze,
    toll: night.kane ? TOLL[0] : Infinity,
    lull: 0,
    sounds: [], // いま広がっている音 { x, y, r, max, root, by, hit }
    claps: [], // 打った記録 { t, x, y, r, quiet, n }
    lamps: LAMPS,
    losses: [], // 提灯が消えたわけ（blame が読む）
    score: 0,
    chain: 0, // つづけて当てた回数
    noise: 0, // うるさいだけの1回がいくつたまっているか
    roots: [], // 音がまだ鳴っている1回
    put: 0, // 間に合った火
    scared: 0, // 逃げたどろぼう
    woke: 0,
    burnt: 0,
    stolen: 0,
    events: [],
    over: false,
    won: false,
    rand: rng(seed + 77),
  };
}

/** いま打つと、どこを中心に、どこまで届くか（風で流される）。 */
export function ringOf(w) {
  const r = w.reach;
  const k = (BLOW * r) / FAR;
  return { x: w.pos.x + w.kaze.x * k, y: w.pos.y + w.kaze.y * k, r };
}
export const hears = (ring, q) => dist(ring, q) <= ring.r;
/** いま打ったら、何点か（犬とたぬきが広げる分は、数えない）。赤ちゃんが起きるなら 0。 */
export function ifNow(w) {
  const q = ringOf(w);
  const inside = w.houses.filter((h) => hears(q, h));
  if (inside.some((h) => h.kind === 'aka' && h.awake <= 0)) return 0;
  const n = inside.filter((h) => h.fire && !(h.fire.mimi && !h.fire.heard)).length + w.thief.filter((t) => !t.run && hears(q, t)).length;
  return (worth(w) * n * (n + 1)) / 2;
}

function sound(w, x, y, max, root, by, delay = 0) {
  w.sounds.push({ x, y, r: 0, max, root, by, delay, hit: new Set() });
}
export function clap(w) {
  if (w.over) return null;
  const c = ringOf(w);
  const root = { t: w.t, x: c.x, y: c.y, r: c.r, quiet: w.quiet, n: 0, pts: 0, use: 0, woke: 0, bark: false, tanu: false, safe: 0 };
  w.claps.push(root);
  w.roots.push(root);
  for (const h of w.houses) if (h.fire) near(h.fire, root, h.x, h.y);
  for (const q of w.thief) if (!q.run) near(q, root, q.x, q.y);
  sound(w, c.x, c.y, c.r, root, 'hyou');
  w.quiet = 0;
  w.held = 0;
  w.reach = w.kids ? KIDS_NEAR : NEAR;
  w.events.push({ k: 'clap', root });
  return root;
}
/** 火やどろぼうに、いちばん近くまで届いた1回を覚えておく。間に合わなかったとき、どの1回だったかを見せる */
function near(o, root, x, y) {
  o.tries = (o.tries ?? 0) + 1;
  const gap = dist(root, { x, y }) - root.r;
  if (o.best && gap >= o.gap) return;
  o.gap = gap;
  o.best = { root, x, y };
}
function lose(w, what) {
  if (w.kids) return;
  w.losses.push({ t: w.t, ...what });
  w.lamps--;
  if (w.lamps <= 0) {
    w.over = true;
    w.won = false;
    w.events.push({ k: 'over', won: false });
  }
}
/** いま1つ見つけたら、何点か。はじめは50、つづけて当てるたびに100ずつ上がる */
export const worth = (w) => (w.chain ? 100 * Math.min(CHAIN, w.chain) : 50);
function gain(w, root, x, y, k) {
  root.n++;
  root.use++;
  const pts = root.n * worth(w);
  root.pts += pts;
  w.score += pts;
  w.events.push({ k, x, y, n: root.n, pts, root });
}
/** 音 s が、家 h に届いた。 */
function reach(w, s, h) {
  if (w.kids) {
    if (!h.lit) {
      h.lit = true;
      h.awake = 3;
      s.root.lit = (s.root.lit ?? 0) + 1;
      w.final = h.i;
      w.put++;
      w.events.push({ k: 'lit', h });
    }
    return;
  }
  if (h.kind === 'aka') {
    if (h.awake > 0 || w.lull > 0) return;
    h.awake = 9;
    w.woke++;
    s.root.woke++;
    w.events.push({ k: 'naku', h, by: s.by });
    sound(w, h.x, h.y, CRY, s.root, 'aka', 0.4);
    lose(w, { k: 'naku', x: h.x, y: h.y, by: s.by, from: { x: s.x, y: s.y, r: s.max }, root: s.root, since: s.root.t - s.root.quiet });
  } else if (h.kind === 'inu') {
    if (h.tired > 0) return;
    h.tired = 5;
    s.root.bark = true;
    w.events.push({ k: 'wan', h });
    sound(w, h.x, h.y, DOG, s.root, 'inu', 0.35);
  } else if (h.fire) {
    if (h.fire.mimi && !h.fire.heard) {
      h.fire.heard = true;
      h.fire.left = Math.max(h.fire.left, 6);
      s.root.use++;
      w.events.push({ k: 'hee', h });
      return;
    }
    h.fire = null;
    h.awake = 2.2;
    w.put++;
    gain(w, s.root, h.x, h.y, 'keshita');
  }
}
function spread(w, dt) {
  for (const s of w.sounds.slice()) {
    if (s.delay > 0) {
      s.delay -= dt;
      if (s.delay <= 0) w.events.push({ k: 'oto', s });
      continue;
    }
    s.r = Math.min(s.max, s.r + SOUND * dt);
    for (const h of w.houses) {
      if (s.hit.has(h) || dist(s, h) > s.r) continue;
      s.hit.add(h);
      if (!(s.by !== 'hyou' && s.by !== 'tanu' && s.r < 1)) reach(w, s, h);
    }
    for (const q of w.thief) {
      if (q.run || dist(s, q) > s.r) continue;
      q.run = 1;
      w.scared++;
      gain(w, s.root, q.x, q.y, 'nige');
    }
    const n = w.tanu;
    if (n && s.by === 'hyou' && !n.wait && !n.move && !s.hit.has(n) && dist(s, n) <= s.r) {
      s.hit.add(n);
      n.wait = 0.8;
      n.r = s.max;
      n.root = s.root;
    }
    if (s.r >= s.max) {
      s.done = true;
      // ぎりぎり届かなかった赤ちゃん
      if (s.by === 'hyou' && !w.kids && s.root.n)
        for (const h of w.houses) {
          if (h.kind !== 'aka' || h.awake > 0) continue;
          const d = dist(s, h) - s.max;
          if (d > 0 && d < 9) {
            s.root.safe++;
            w.score += 50;
            w.events.push({ k: 'munya', h });
          }
        }
    }
  }
  w.sounds = w.sounds.filter((s) => !s.done);
  // 音が鳴りやんだ。役に立った1回だったか
  for (const root of w.roots.slice()) {
    if (w.sounds.some((s) => s.root === root) || (w.tanu?.wait > 0 && w.tanu.root === root)) continue;
    w.roots.splice(w.roots.indexOf(root), 1);
    if (!w.kids) settle(w, root);
  }
}
function settle(w, root) {
  if (root.use && !root.woke) {
    w.chain++;
    w.noise = Math.max(0, w.noise - 1);
    return;
  }
  // うるさいだけの1回。赤ちゃんを起こしたなら、点も取り消し
  w.score -= root.pts;
  if (root.pts) w.events.push({ k: 'zero', root });
  w.chain = 0;
  w.noise++;
  const h = w.houses.filter((q) => q.kind === 'ie').sort((a, b) => dist(a, root) - dist(b, root))[0];
  w.events.push({ k: 'muda', h, noise: w.noise, root });
  if (w.noise < NOISY) return;
  w.noise = 0;
  lose(w, { k: 'muda', x: h.x, y: h.y, root, since: w.claps.at(-NOISY)?.t ?? 0 });
}

export function step(w, dt = DT) {
  if (w.over) return;
  w.t += dt;
  w.quiet += dt;
  if (w.hold) {
    w.held += dt;
    if (w.held > GRACE && !w.kids) w.reach = Math.max(NEAR, w.reach - SOFT * dt);
  } else {
    w.held = 0;
    w.at += WALK * dt;
    w.reach = Math.min(FAR, w.reach + GROW * dt);
  }
  w.pos = onRoute(w.at);
  spread(w, dt);
  if (w.kids) {
    for (const h of w.houses) h.awake = Math.max(0, h.awake - dt);
    if (!w.sounds.length && w.houses.every((h) => h.lit)) {
      w.over = w.won = true;
      w.events.push({ k: 'over', won: true });
    }
    return;
  }
  // 除夜の鐘
  w.lull = Math.max(0, w.lull - dt);
  if (w.t >= w.toll) {
    w.toll += TOLL[1];
    w.lull = LULL;
    w.events.push({ k: 'kane' });
  }
  // 消し忘れ
  while (w.fires.length && w.fires[0].at <= w.t) {
    const f = w.fires.shift();
    const list = w.homes.map((i) => w.houses[i]).filter((h) => !h.fire && h.awake <= 0 && h.burnt <= 0);
    if (!list.length) continue;
    const life = w.night.life + (f.mimi ? 4 : 0);
    // 歩いていくうちに、赤ちゃんを起こさずに届く所がある家だけ
    const fair = list.filter((h) => canReach(w, h, life - 4));
    if (!fair.length) {
      f.at = w.t + 1; // いまはどこに出ても間に合わない。少し待つ
      w.fires.unshift(f);
      break;
    }
    const h = fair[Math.floor(w.rand() * fair.length)];
    h.fire = { left: life, life, mimi: f.mimi, heard: false };
    w.events.push({ k: 'kemuri', h });
  }
  for (const h of w.houses) {
    h.awake = Math.max(0, h.awake - dt);
    h.tired = Math.max(0, h.tired - dt);
    h.burnt = Math.max(0, h.burnt - dt);
    if (!h.fire) continue;
    h.fire.left -= dt;
    if (h.fire.left <= 0) {
      const { tries = 0, gap, best, heard, life } = h.fire;
      h.fire = null;
      h.burnt = 5;
      w.burnt++;
      w.events.push({ k: 'boya', h });
      lose(w, { k: 'boya', x: h.x, y: h.y, since: Math.max(0, w.t - life), tries, gap, best, heard });
      if (w.over) return;
    }
  }
  // どろぼう: 町の外から、屋根づたいに
  if (w.doro.length && w.doro[0] <= w.t) {
    w.doro.shift();
    const homes = w.homes.map((i) => w.houses[i]);
    const to = homes[Math.floor(w.rand() * homes.length)];
    const left = to.x > W / 2;
    w.thief.push({ x: left ? -14 : W + 14, y: 60 + w.rand() * 280, to, left, run: 0, t: 0 });
    w.events.push({ k: 'doro' });
  }
  for (const q of w.thief) {
    q.t += dt;
    if (q.run) {
      q.run += dt;
      q.x += (q.left ? -1 : 1) * 105 * dt;
      continue;
    }
    const d = dist(q, q.to);
    const v = 16;
    if (d < 4) {
      q.gone = true;
      w.stolen++;
      w.events.push({ k: 'nusumu', h: q.to });
      lose(w, { k: 'nusumu', x: q.to.x, y: q.to.y, since: w.t - q.t, tries: q.tries ?? 0, gap: q.gap, best: q.best });
      if (w.over) return;
    } else {
      q.x += ((q.to.x - q.x) / d) * v * dt;
      q.y += ((q.to.y - q.y) / d) * v * dt;
    }
  }
  w.thief = w.thief.filter((q) => !q.gone && q.run < 4);
  // 送り拍子木: 届いた拍子木を、少しあとで、そのまま打ち返す
  const n = w.tanu;
  if (n) {
    if (n.wait > 0) {
      n.wait -= dt;
      if (n.wait <= 0) {
        n.wait = 0;
        n.move = 2.5;
        n.root.tanu = true;
        sound(w, n.x, n.y, n.r, n.root, 'tanu');
        w.events.push({ k: 'okuri', x: n.x, y: n.y, r: n.r });
      }
    } else if (n.move > 0) {
      n.move -= dt;
      if (n.move <= 0) {
        n.move = 0;
        const list = w.homes.filter((i) => i !== n.i && !w.houses[i].fire);
        n.i = list.length ? list[Math.floor(w.rand() * list.length)] : n.i;
        n.x = SLOTS[n.i].x;
        n.y = SLOTS[n.i].y;
        w.events.push({ k: 'tanu' });
      }
    }
  }
  if (w.t >= w.night.len || (!w.fires.length && !w.doro.length && !w.sounds.length && !w.thief.length && !w.houses.some((h) => h.fire) && w.t > w.night.len * 0.7)) {
    w.over = true;
    w.won = true;
    w.events.push({ k: 'over', won: true });
  }
}

/** 夜の時刻。夜9時から朝5時まで。 */
export function hourOf(w) {
  const m = Math.floor((Math.min(1, w.t / w.night.len) * 8 * 60) / 10) * 10;
  const h = 21 + Math.floor(m / 60);
  return `${h % 24}時${String(m % 60).padStart(2, '0')}分`;
}

/** sec 秒のあいだに、赤ちゃんを起こさずに h だけへ届く所を通るか。 */
export function canReach(w, h, sec) {
  const babies = w.houses.filter((q) => q.kind === 'aka');
  for (let t = 1; t <= sec; t += 0.5) {
    const p = onRoute(w.at + WALK * t);
    for (let r = NEAR; r <= Math.min(FAR, NEAR + GROW * t); r += 6) {
      const k = (BLOW * r) / FAR;
      const c = { x: p.x + w.kaze.x * k, y: p.y + w.kaze.y * k };
      if (dist(c, h) < r - 4 && babies.every((b) => dist(c, b) > r + 5)) return true;
    }
  }
  return false;
}

/**
 * 提灯が1つ消えたわけ。どの1回（root）か、どの沈黙（since から）か。
 * from: 犬や赤ちゃんやたぬきの声が中に入ったときの、その輪。to: そのとき、届かせたかった所
 */
export function blame(l) {
  if (l.k === 'muda') return { text: 'むだに打ってしかられた', root: l.root, from: null, to: null };
  if (l.k === 'naku') {
    const text = { hyou: `${l.root.quiet.toFixed(1)}秒だまって打った輪`, inu: '犬がほえて起きた', aka: 'となりの泣き声で起きた', tanu: 'たぬきの音で起きた' }[l.by];
    return { text, root: l.root, from: l.by === 'hyou' ? null : l.from, to: null };
  }
  if (!l.best) return { text: `${Math.round(l.t - l.since)}秒、打たなかった`, root: null, from: null, to: null };
  const { root, x, y } = l.best;
  const text = l.heard ? '1回しか聞かせていない' : l.gap < 14 ? 'もう少しで聞こえた' : l.tries > 1 ? `${l.tries}回とも聞こえなかった` : 'この輪では聞こえない';
  return { text, root, from: null, to: { x, y } };
}
/** 終わったあとの、今夜の「間」。3回も打っていなければ null */
export function pauses(w) {
  const q = w.claps.slice(1).map((c) => c.quiet);
  if (q.length < 3) return null;
  // top: いちばん点になった1回
  const top = w.claps.reduce((a, c) => (!c.woke && c.pts > a.pts ? c : a), { pts: 0 });
  return { mean: q.reduce((a, b) => a + b, 0) / q.length, long: Math.max(...q), top };
}
