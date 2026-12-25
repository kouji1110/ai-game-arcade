/*
 * サンタの下見: 部屋と、足音と、眠りの計算。画面のことは何も知らない。
 * 部屋は 100×150。上が枕もと、下が窓。足は1歩ずつ、押した所に置く。
 */
export const W = 100;
export const H = 150;
/** 1歩で届く長さ。 */
export const REACH = 27;
/** 長ぐつの大きさ（円とみなした半径）。 */
export const FOOT = 4.2;
/** くつ下に手が届く近さ。 */
export const NEAR = 9;
/** 音がこれだけになると、目をさます。 */
export const AWAKE = 3;
export const START = { x: 50, y: 143 };

/** 床にあるもの。r は半径、noise は、ふんだときの音。 */
export const KINDS = {
  block: { name: 'ブロック', r: 4.4, noise: 1, cry: '……っ！！' },
  duck: { name: 'ピーピーあひる', r: 4.8, noise: 2, cry: 'ピーッ！' },
  train: { name: 'でんしゃ', r: 5, noise: 1, cry: 'つるっ', slide: 17 },
  bear: { name: 'くま', r: 6.5, noise: 0, cry: 'ふかっ' },
  drum: { name: 'たいこ', r: 6, noise: 2, cry: 'ドン！' },
  creak: { name: 'きしむ床', noise: 1, cry: 'ギシッ' },
  cat: { name: 'ねこ', r: 8, noise: 2, cry: 'ニャッ！' },
  string: { name: 'すずの糸', r: 0.6, noise: 2, cry: 'チリリン！' },
  table: { name: 'こたつ', noise: 1, cry: 'ゴン', solid: true },
  futon: { name: 'ふとん', noise: 1, cry: 'むぎゅ', solid: true },
  dad: { name: 'おとうさん', r: 7, noise: 1, cry: 'ぐう……' },
  tree: { name: 'ツリー', r: 11, noise: 1, cry: 'わさっ', solid: true },
  kame: { name: 'かめ', r: 5.5, noise: 0, cry: 'こつん', solid: true },
};

/** 点から、ものの表面まで。中なら負。 */
export function gap(t, x, y) {
  if (t.w) {
    const dx = Math.max(t.x - x, 0, x - t.x - t.w);
    const dy = Math.max(t.y - y, 0, y - t.y - t.h);
    if (dx || dy) return Math.hypot(dx, dy);
    return -Math.min(x - t.x, t.x + t.w - x, y - t.y, t.y + t.h - y);
  }
  const r = t.r ?? KINDS[t.kind].r;
  if (t.x2 !== undefined) {
    const vx = t.x2 - t.x;
    const vy = t.y2 - t.y;
    const k = Math.max(0, Math.min(1, ((x - t.x) * vx + (y - t.y) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(x - t.x - vx * k, y - t.y - vy * k) - r;
  }
  return Math.hypot(x - t.x, y - t.y) - r;
}
/** 夜の部屋にあるもの（昼と場所のちがうものは、夜の場所で）。 */
export const night = (house) => house.things.map((t) => (t.at2 ? { ...t, ...t.at2 } : t));
/** ここに足を置くと、ふむもの。いちばん深いもの。なければ null。 */
export function under(things, x, y, foot = FOOT) {
  let worst = null;
  let deep = 0;
  for (const t of things) {
    const d = gap(t, x, y) - foot;
    if (d < deep) {
      deep = d;
      worst = t;
    }
  }
  return worst;
}
const inside = (x, y) => ({ x: Math.max(FOOT, Math.min(W - FOOT, x)), y: Math.max(FOOT, Math.min(H - 5, y)) });

export function open(house) {
  return { house, things: night(house), feet: [{ ...START, n: 0 }], at: { ...START }, noise: 0, steps: 0, hits: [], left: house.goals.map((_, i) => i), over: null };
}
/** 1歩。いちどに届かない所は、そちらへ届くだけ。起きたことを順に返す。 */
export function step(g, x, y) {
  if (g.over) return [];
  const say = [];
  const dx = x - g.at.x;
  const dy = y - g.at.y;
  const far = Math.hypot(dx, dy);
  const k = far > REACH ? REACH / far : 1;
  let p = inside(g.at.x + dx * k, g.at.y + dy * k);
  const from = { ...g.at };
  g.steps++;
  const land = (q, slid) => {
    const t = under(g.things, q.x, q.y);
    if (!t) return q;
    const kind = KINDS[t.kind];
    g.noise += kind.noise;
    g.hits.push({ kind: t.kind, x: q.x, y: q.y, step: g.steps });
    say.push({ hit: t, noise: kind.noise, x: q.x, y: q.y });
    if (kind.solid) return { ...g.at, back: true };
    if (kind.slide && !slid) {
      const a = t.a ?? 0;
      // すべる向きは、歩いてきた勢いのほう
      const s = Math.cos(a) * dx + Math.sin(a) * dy < 0 ? -1 : 1;
      const to = inside(q.x + Math.cos(a) * s * kind.slide, q.y + Math.sin(a) * s * kind.slide);
      say.push({ slide: t, from: q, to });
      return land(to, true);
    }
    return q;
  };
  p = land(p, false);
  if (!p.back) {
    g.at = { x: p.x, y: p.y };
    g.feet.push({ x: p.x, y: p.y, n: g.steps, from, close: closest(g.things, p.x, p.y) });
  }
  if (g.noise >= AWAKE) {
    g.over = 'awake';
    say.push({ awake: true });
    return say;
  }
  for (const i of [...g.left]) {
    const goal = g.house.goals[i];
    if (Math.hypot(goal.x - g.at.x, goal.y - g.at.y) > NEAR) continue;
    g.left = g.left.filter((j) => j !== i);
    say.push({ gift: i });
  }
  if (!g.left.length) {
    g.over = 'done';
    say.push({ done: true });
  }
  return say;
}
/** ふまなかったもののうち、いちばん近くを通ったもの。 */
function closest(things, x, y) {
  let best = null;
  for (const t of things) {
    const d = gap(t, x, y) - FOOT;
    if (d >= 0 && (!best || d < best.d)) best = { d, kind: t.kind };
  }
  return best;
}
/** いちばんのすれすれ。1 は、部屋の中の約2cm。 */
export function shave(g) {
  let best = null;
  for (const f of g.feet) if (f.n && f.close && (!best || f.close.d < best.d)) best = { ...f.close, n: f.n };
  return best && { kind: best.kind, n: best.n, cm: Math.max(1, Math.round(best.d * 2)) };
}

/** 音を立てずに、いちばん少なくて何歩か（すべてのくつ下をまわる）。行けなければ null。 */
export function best(house, margin = 1.2) {
  const G = 3;
  const cols = Math.floor(W / G);
  const rows = Math.floor(H / G);
  const things = night(house);
  const free = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i + 0.5) * G;
    const y = (j + 0.5) * G;
    if (x >= FOOT && x <= W - FOOT && y >= FOOT && y <= H - 5 && !under(things, x, y, FOOT + margin)) free.push({ x, y });
  }
  const walk = (from, goal) => {
    let edge = [{ ...from, path: [] }];
    let rest = free;
    for (let n = 1; n < 24 && edge.length; n++) {
      const next = [];
      const keep = [];
      for (const q of rest) {
        const p = edge.find((e) => Math.hypot(e.x - q.x, e.y - q.y) <= REACH);
        if (!p) { keep.push(q); continue; }
        const here = { ...q, path: [...p.path, q] };
        if (Math.hypot(q.x - goal.x, q.y - goal.y) <= NEAR - 1) return here;
        next.push(here);
      }
      edge = next;
      rest = keep;
    }
    return null;
  };
  let win = null;
  const orders = house.goals.length === 1 ? [[0]] : [[0, 1], [1, 0]];
  for (const order of orders) {
    let at = START;
    let path = [];
    for (const i of order) {
      const end = walk(at, house.goals[i]);
      if (!end) { path = null; break; }
      path = [...path, ...end.path];
      at = end;
    }
    if (path && (!win || path.length < win.length)) win = path;
  }
  return win;
}

export function rng(seed) {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 足の置き場所を seed で少しずつ外して、まっすぐ歩いた人・道を覚えて歩いた人。測るためのもの。 */
export function wander(house, seed, how) {
  const r = rng(seed);
  const g = open(house);
  const off = () => (r() + r() + r() - 1.5) * how.miss * 1.15;
  const way = how.path ?? null;
  for (let i = 0; i < 30 && !g.over; i++) {
    let to = way ? way[Math.min(i, way.length - 1)] : house.goals[g.left[0]];
    if (way && i >= way.length) to = house.goals[g.left[0]];
    const d = Math.hypot(to.x - g.at.x, to.y - g.at.y);
    const k = Math.min(1, REACH / (d || 1));
    step(g, g.at.x + (to.x - g.at.x) * k + off(), g.at.y + (to.y - g.at.y) * k + off());
  }
  return g;
}

const bed = (x, w = 26, h = 46) => ({ kind: 'futon', x, y: 4, w, h });
const string = (x, y, x2, y2) => ({ kind: 'string', x, y, x2, y2 });
/** 6軒の家。tip は、夕方のひとこと。seed は、まっすぐでは無理で、覚えれば行ける部屋。 */
export const HOUSES = [
  { id: 'yui', tip: 'おもちゃの 場所を おぼえる', kid: 'ゆい', name: 'ゆいの家', floor: 'wood', toys: { block: 7, bear: 1 }, seed: 26, walls: false, bed: 'left' },
  { id: 'kenta', tip: '電車を ふむと、すべる', kid: 'けんた', name: 'けんたの家', floor: 'rug', toys: { block: 5, train: 4, duck: 1 }, seed: 533, bed: 'right' },
  { id: 'baachan', tip: '鳴る床を おぼえる', kid: 'まご', name: 'おばあちゃんの家', floor: 'boards', toys: { block: 5, duck: 2, bear: 1 }, creaks: 4, seed: 23, bed: 'left' },
  { id: 'futago', tip: 'くつ下は 2つ ある', kid: 'ふたご', name: 'ふたごの家', floor: 'star', toys: { block: 7, train: 3, drum: 2, duck: 2 }, seed: 6, bed: 'both' },
  { id: 'neko', tip: 'おとうさんは、そのまま 寝た', kid: 'みお', name: 'こたつの家', floor: 'tatami', toys: { block: 7, train: 2, duck: 2, bear: 1 }, table: true, cat: true, dad: true, bus: 3, seed: 4, bed: 'right' },
  { id: 'wana', tip: '「こんやは、つかまえる」', kid: 'ソウタ', name: 'わなの家', floor: 'night', toys: { block: 6, train: 2, duck: 2, drum: 2 }, strings: 4, kame: true, bus: 4, seed: 14, bed: 'left' },
];

/** 部屋を1つ作る。同じ plan なら、いつも同じ部屋。だめな部屋なら null。 */
export function build(plan, seed = plan.seed) {
  const walls = plan.walls !== false;
  const r = rng(seed * 7919 + 13);
  const goals = [];
  const things = [];
  if (plan.bed === 'both') {
    things.push(bed(4, 24), bed(72, 24));
    goals.push({ x: 35, y: 16 }, { x: 65, y: 16 });
  } else {
    const left = plan.bed === 'left';
    things.push(bed(left ? 6 : 66, 28));
    goals.push({ x: left ? 43 : 57, y: 15 });
    things.push({ kind: 'tree', x: left ? 86 : 14, y: 15 });
  }
  const goal = goals[0];
  const ok = (t, room) => {
    const pts = t.x2 !== undefined ? [0, 0.25, 0.5, 0.75, 1].map((k) => [t.x + (t.x2 - t.x) * k, t.y + (t.y2 - t.y) * k]) : t.w ? [[t.x, t.y], [t.x + t.w, t.y], [t.x, t.y + t.h], [t.x + t.w, t.y + t.h], [t.x + t.w / 2, t.y + t.h / 2]] : [[t.x, t.y]];
    const own = t.w ? 0 : (t.r ?? KINDS[t.kind].r);
    return pts.every(([x, y]) => x > own + 1 && x < W - own - 1 && y > own + 2 && y < 128 - own
      && goals.every((q) => Math.hypot(q.x - x, q.y - y) > NEAR + own + 3)
      && Math.hypot(START.x - x, START.y - y) > 15 + own
      && things.every((o) => gap(o, x, y) > own + room));
  };
  const place = (make, room, tries = 90) => {
    for (let i = 0; i < tries; i++) {
      const t = make();
      if (ok(t, room)) {
        things.push(t);
        return t;
      }
    }
    return null;
  };
  if (plan.table && !place(() => ({ kind: 'table', x: 26 + r() * 20, y: 62 + r() * 16, w: 30, h: 26 }), 3)) return null;
  const table = things.find((t) => t.kind === 'table');
  if (plan.dad) {
    // こたつから、頭と腕が出ている
    const s = r() < 0.5 ? -1 : 1;
    const t = { kind: 'dad', x: s < 0 ? table.x - 3 : table.x + table.w + 3, y: table.y + 13, x2: s < 0 ? table.x - 15 : table.x + table.w + 15, y2: table.y + 11, r: 6 };
    if (t.x2 < 9 || t.x2 > W - 9) return null;
    things.push(t);
  }
  if (plan.cat && !place(() => ({ kind: 'cat', x: 10 + r() * 80, y: 40 + r() * 80, a: r() * 6.28 }), 3)) return null;
  for (let i = 0; i < (plan.strings ?? 0); i++) {
    const y = 48 + i * 21 + r() * 6;
    const x = 4 + r() * 34;
    if (!place(() => string(x, y + r() * 8 - 4, x + 44 + r() * 16, y + r() * 16 - 8), 3)) return null;
  }
  for (let i = 0; i < (plan.creaks ?? 0); i++) if (!place(() => ({ kind: 'creak', x: 6 + Math.floor(r() * 4) * 18, y: 52 + i * 18 + r() * 5, w: 30, h: 9 }), 2)) return null;
  const list = Object.entries(plan.toys).flatMap(([kind, n]) => Array(n).fill(kind));
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  for (const [i, kind] of list.entries()) {
    // 半分は、まっすぐ行く人の通り道の近くに。のこりは、壁ぎわ（左、右、とかわりばんこ）
    const t = place(() => {
      const k = r();
      const near = i % 5 < 3;
      if (walls && !near) return { kind, x: (i % 2 ? 8 : 76) + r() * 16, y: 40 + r() * 80, a: r() * 6.28, c: Math.floor(r() * 5) };
      const x = near ? START.x + (goal.x - START.x) * k + (r() - 0.5) * 34 : 8 + r() * 84;
      const y = near ? 122 + (goal.y + 14 - 122) * k + (r() - 0.5) * 8 : 34 + r() * 90;
      return { kind, x, y, a: r() * 6.28, c: Math.floor(r() * 5) };
    }, 2.5);
    if (!t) return null;
  }
  if (plan.kame) {
    const t = place(() => ({ kind: 'kame', x: 10 + r() * 80, y: 100 + r() * 20, a: 0 }), 2);
    if (!t) return null;
    // だれも見ていないあいだに、枕もとの近くまで
    for (let i = 0; i < 200 && !t.at2; i++) {
      const q = { x: goal.x + (r() - 0.5) * 46, y: goal.y + 14 + r() * 30 };
      if (ok({ kind: 'kame', ...q }, 2.5)) t.at2 = q;
    }
    if (!t.at2) return null;
  }
  return { ...plan, seed, goals, things };
}
/** 部屋のむずかしさ: 何も見ないでまっすぐ歩く人と、道を覚えて歩く人が、とどけられる割合。 */
export function measure(house, n = 80) {
  const path = best(house);
  if (!path) return null;
  let blind = 0;
  let sure = 0;
  let clean = 0;
  let wall = 0;
  // 何も覚えずに、壁づたいに行く人（左の壁と右の壁）
  const along = [9, W - 9].map((x) => [120, 95, 70, 45, 28].map((y) => ({ x, y })));
  for (let i = 0; i < n; i++) {
    if (wander(house, i + 1, { miss: 4 }).over === 'done') blind++;
    const g = wander(house, i + 1, { miss: 3, path });
    if (g.over === 'done') sure++;
    if (g.over === 'done' && !g.noise) clean++;
    for (const w of along) {
      const e = wander(house, i + 1, { miss: 2, path: w });
      if (e.over === 'done' && e.noise < 2) wall++;
    }
  }
  return { par: path.length, blind: blind / n, sure: sure / n, clean: clean / n, wall: wall / n / 2 };
}
/** まっすぐでも壁づたいでも無理で、覚えれば行ける部屋か。 */
export const fair = (m, blind = 0.3, wall = 1) => !!m && m.blind <= blind && m.wall <= wall && m.sure >= 0.8 && m.par >= 5;

const KIDS = ['ハル', 'リク', 'サナ', 'コウ', 'メイ', 'ノゾミ', 'タクミ', 'アヤ', 'ジン', 'ヒナ', 'カイ', 'ユズ'];
const FLOORS = ['wood', 'rug', 'tatami', 'star', 'night', 'boards'];
/** 番号の家。よい部屋になるまで、作りなおす。 */
export function houseOf(number) {
  const r = rng(number * 104729 + 7);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const kid = pick(KIDS);
  const extra = pick(['table', 'cat', 'strings', 'creaks', 'none', 'both']);
  const plan = {
    id: `n${number}`, kid, name: `${kid}の家`, floor: pick(FLOORS), bed: extra === 'both' ? 'both' : pick(['left', 'right']),
    toys: { block: 6 + Math.floor(r() * 3), train: 2 + Math.floor(r() * 2), duck: 1 + Math.floor(r() * 2), drum: 1, bear: 1 },
    ...(extra === 'table' ? { table: true, dad: true } : extra === 'cat' ? { cat: true } : extra === 'strings' ? { strings: 2 } : extra === 'creaks' ? { creaks: 3 } : {}),
    ...(r() < 0.4 ? { bus: 3 } : {}),
    // 2026-12-26 の家から: 壁づたいに歩くだけでは、着けない（それより前の日の家は、そのまま）
    walls: number < 20000 || number >= 20813,
  };
  let spare = null;
  for (let s = 1; s < 60; s++) {
    const house = build(plan, number * 97 + s);
    if (!house) continue;
    const m = measure(house, 30);
    if (!m) continue;
    spare ??= house;
    if (fair(m, 0.35, plan.walls ? 0.15 : 1)) return house;
  }
  return spare ?? houseOf(number + 1000003);
}
