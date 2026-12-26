/*
 * 皿の割れ方と、つなぎ方。画面のことは何も知らない。長さは、皿の半径を1とする。
 *
 * 割れ目は、当たった所から外へ走る線（輻）と、その間をよこぎる線でできる。となりあうかけらは、同じ点の列を
 * 共有するので、すきまなく合う。かけらの場所は「皿のまん中がどこに来るか（x, y）と、45度を何回まわしたか（r）」
 * だけ。だから、2つのかけらが合うとは、となりどうしで、向きが同じで、まん中がほとんど同じこと。
 */
export const TURNS = 8;
const TAU = Math.PI * 2;

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 皿の形: 角度ごとの、ふちまでの長さ */
export const SHAPES = {
  maru: () => 1,
  kiku: (a) => 0.965 + 0.035 * Math.abs(Math.cos(a * 8)),
  daen: (a) => 0.8 / Math.hypot(0.8 * Math.cos(a), Math.sin(a)),
  kaku: (a) => 0.93 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2,
};

const round = (v) => Math.round(v * 1e5) / 1e5;
const mod = (v, m) => ((v % m) + m) % m;

/**
 * 皿を割る。hit は当たった所、n はかけらの数。
 * 返すもの: pieces（outline = 点の列、c = 重心、area、next = となりの番号）と、cracks（割れ目の線）。
 */
export function shatter({ shape = 'maru', hit = [0.1, 0.1], n = 8, seed = 1 }) {
  // 割れ目どうしがまじわったり、小さすぎるかけらが出たりしたら、割りなおす
  const full = Array.from({ length: 720 }, (_, i) => (SHAPES[shape]((i * TAU) / 720) ** 2 * TAU) / 1440).reduce((a, b) => a + b);
  let s;
  for (let i = 0; i < 60; i++) {
    s = crack(shape, hit, n, seed + i * 1009);
    if (Math.abs(s.pieces.reduce((t, p) => t + p.area, 0) - full) < 0.02 && Math.min(...s.pieces.map((p) => p.area)) > 0.62 / n) break;
  }
  return s;
}
function crack(shape, hit, n, seed) {
  const rim = SHAPES[shape];
  const luck = mulberry(seed * 7919 + n);
  const k = Math.max(3, Math.min(7, Math.round(n * 0.58)));
  const first = luck() * TAU;
  // 当たった所から、ふちまで
  const reach = (a) => {
    let [lo, hi] = [0, 2.2];
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      const x = hit[0] + Math.cos(a) * m;
      const y = hit[1] + Math.sin(a) * m;
      if (Math.hypot(x, y) < rim(Math.atan2(y, x))) lo = m;
      else hi = m;
    }
    return lo;
  };
  const STEPS = 26;
  const gap = TAU / k;
  const rays = Array.from({ length: k }, (_, i) => {
    const base = first + gap * (i + (luck() - 0.5) * 0.42);
    const waves = [1.3, 2.9, 6.1].map((f, w) => [f * (0.8 + luck() * 0.5), luck() * TAU, [0.2, 0.09, 0.03][w] * gap * (0.6 + luck() * 0.6)]);
    const bend = (u) => waves.reduce((s, [f, p, h]) => s + (Math.sin(u * f * 2 + p) - Math.sin(p)) * h, 0);
    // ふちは、曲がった先の角度で
    const end = base + bend(1);
    const len = reach(end);
    const pts = Array.from({ length: STEPS + 1 }, (_, j) => {
      const u = j / STEPS;
      const a = base + bend(u) + (j && j < STEPS ? ((luck() - 0.5) * 0.03) / (0.3 + u) : 0);
      const d = len * u;
      return [round(hit[0] + Math.cos(a) * d), round(hit[1] + Math.sin(a) * d)];
    });
    return { end, len, pts, at: (j) => [base + bend(j / STEPS), (len * j) / STEPS] };
  });
  // よこぎる線を、広い所から順に
  const wide = rays.map((r, i) => {
    const q = rays[(i + 1) % k];
    return { i, w: mod(q.end - r.end, TAU) * r.len * q.len, across: [] };
  });
  for (let left = n - k; left > 0; left--) {
    const s = [...wide].sort((a, b) => b.w / (b.across.length + 1) ** 1.7 - a.w / (a.across.length + 1) ** 1.7)[0];
    s.across.push(0);
  }
  const cracks = rays.map((r) => r.pts);
  const pieces = [];
  for (const s of wide) {
    const a = rays[s.i];
    const b = rays[(s.i + 1) % k];
    const m = s.across.length;
    const cuts = s.across.map((_, j) => {
      const f = m === 1 ? 0.42 + luck() * 0.2 : [0.34, 0.68][j] + (luck() - 0.5) * 0.1;
      const ja = Math.round(STEPS * (f + (luck() - 0.5) * 0.16));
      const jb = Math.round(STEPS * (f + (luck() - 0.5) * 0.16));
      const [a0, d0] = a.at(ja);
      let [a1, d1] = b.at(jb);
      a1 = a0 + mod(a1 - a0, TAU);
      const count = Math.max(6, Math.round(((a1 - a0) * (d0 + d1)) / 2 / 0.05));
      const [p1, p2, h] = [luck() * TAU, luck() * TAU, 0.05 + luck() * 0.05];
      const line = Array.from({ length: count + 1 }, (_, c) => {
        if (!c) return a.pts[ja];
        if (c === count) return b.pts[jb];
        const u = c / count;
        const t = a0 + (a1 - a0) * u;
        const flat = Math.sin(u * Math.PI);
        // 弧ではなく、弦に近い線
        const d = (d0 + (d1 - d0) * u) * (1 - 0.22 * flat * Math.min(1, a1 - a0)) + flat * h * (Math.sin(u * 5 + p1) + 0.5 * Math.sin(u * 13 + p2)) + (luck() - 0.5) * 0.012;
        return [round(hit[0] + Math.cos(t) * d), round(hit[1] + Math.sin(t) * d)];
      });
      cracks.push(line);
      return { ja, jb, line };
    });
    // ふち
    const angle = (p) => Math.atan2(p[1], p[0]);
    const [e0, e1] = [a.pts[STEPS], b.pts[STEPS]];
    const t0 = angle(e0);
    const span = mod(angle(e1) - t0, TAU);
    const arcs = Math.max(3, Math.round(span / 0.06));
    const edge = Array.from({ length: arcs - 1 }, (_, c) => {
      const t = t0 + (span * (c + 1)) / arcs;
      return [round(Math.cos(t) * rim(t)), round(Math.sin(t) * rim(t))];
    });
    const levels = [{ ja: 0, jb: 0, line: null }, ...cuts, null];
    for (let l = 0; l + 1 < levels.length; l++) {
      const [lo, hi] = [levels[l], levels[l + 1]];
      const outline = a.pts.slice(lo.ja, (hi ? hi.ja : STEPS) + 1);
      outline.push(...(hi ? hi.line.slice(1, -1) : edge));
      outline.push(...b.pts.slice(lo.jb, (hi ? hi.jb : STEPS) + 1).reverse());
      if (lo.line) outline.push(...lo.line.slice(1, -1).reverse());
      else outline.pop();
      pieces.push({ id: pieces.length, outline, ...middle(outline) });
    }
  }
  // となり: 点を2つ以上、共有するかけら
  const own = pieces.map((p) => new Set(p.outline.map(String)));
  for (const p of pieces) p.next = pieces.filter((q) => q !== p && p.outline.filter((v) => own[q.id].has(String(v))).length > 2).map((q) => q.id);
  return { pieces, cracks };
}
function middle(o) {
  let [s, x, y] = [0, 0, 0];
  o.forEach(([ax, ay], i) => {
    const [bx, by] = o[(i + 1) % o.length];
    const w = ax * by - bx * ay;
    s += w;
    x += (ax + bx) * w;
    y += (ay + by) * w;
  });
  return { c: [x / 3 / s, y / 3 / s], area: Math.abs(s) / 2 };
}
export function inside(o, [x, y]) {
  let hit = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    const [ax, ay] = o[i];
    const [bx, by] = o[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

/* ---- 場所 ---- */
const COS = Array.from({ length: TURNS }, (_, i) => Math.cos((i * TAU) / TURNS));
const SIN = Array.from({ length: TURNS }, (_, i) => Math.sin((i * TAU) / TURNS));
/** 皿の上の点が、机のどこに来るか */
export const place = (g, [x, y]) => [g.x + x * COS[g.r] - y * SIN[g.r], g.y + x * SIN[g.r] + y * COS[g.r]];
export const unplace = (g, [X, Y]) => {
  const [x, y] = [X - g.x, Y - g.y];
  return [x * COS[g.r] + y * SIN[g.r], -x * SIN[g.r] + y * COS[g.r]];
};
/** その点を動かさずに、45度まわす */
export function turn(g, by, pivot) {
  const p = unplace(g, pivot);
  g.r = mod(g.r + by, TURNS);
  const q = place(g, p);
  g.x += pivot[0] - q[0];
  g.y += pivot[1] - q[1];
}
/** かたまりのまん中（重さの中心） */
export function heart(table, g) {
  let [w, x, y] = [0, 0, 0];
  for (const id of g.ids) {
    const p = table.plates[g.plate].pieces[id];
    w += p.area;
    x += p.c[0] * p.area;
    y += p.c[1] * p.area;
  }
  return place(g, [x / w, y / w]);
}
const near = (table, a, b) => a.ids.some((i) => table.plates[a.plate].pieces[i].next.some((j) => b.ids.includes(j)));
/** g に合うかたまり。向きが同じで、ずれが tol より小さいもの */
export const fitting = (table, g, tol) => table.groups.filter((o) => o !== g && o.plate === g.plate && o.r === g.r && Math.hypot(o.x - g.x, o.y - g.y) < tol && near(table, g, o));
/** 合うものを、ぜんぶつなぐ。大きいほうは動かさない。つないだ数を返す */
export function join(table, g, tol) {
  let count = 0;
  for (let list = fitting(table, g, tol); list.length; list = fitting(table, g, tol)) {
    const o = list[0];
    const area = (h) => h.ids.reduce((s, i) => s + table.plates[h.plate].pieces[i].area, 0);
    if (area(o) > area(g)) [g.x, g.y] = [o.x, o.y];
    g.ids = [...g.ids, ...o.ids];
    table.groups.splice(table.groups.indexOf(o), 1);
    count++;
  }
  return count;
}
/** g と o が分け合う割れ目の、まん中（皿の上の点） */
function seam(table, g, o) {
  const { pieces } = table.plates[g.plate];
  const theirs = new Set(o.ids.flatMap((i) => pieces[i].outline.map(String)));
  const both = g.ids.flatMap((i) => pieces[i].outline.filter((v) => theirs.has(String(v))));
  return [0, 1].map((k) => both.reduce((s, v) => s + v[k], 0) / both.length);
}
/**
 * 置いたのに、つながらなかったわけ。'turn' 相手は合っているが、向きがちがう／'near' あと少しずれている／
 * 'other' 重ねた相手が、となりではない／null 何もない所に置いた
 */
export function why(table, g, tol) {
  const mates = table.groups.filter((o) => o !== g && o.plate === g.plate && near(table, g, o));
  for (const o of mates) {
    const m = seam(table, g, o);
    const [a, b] = [place(g, m), place(o, m)];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (o.r === g.r ? d < tol * 2.6 : d < tol * 3) return { kind: o.r === g.r ? 'near' : 'turn', mate: o };
  }
  const solid = (h) => {
    const list = shapeOf(table, h);
    return { list, box: boxOf(list) };
  };
  const me = solid(g);
  const under = table.groups.filter((o) => o !== g && lap(me, solid(o), 0, 0));
  return under.length && !under.some((o) => mates.includes(o)) ? { kind: 'other', mate: null } : null;
}
/** なくしたかけら（lost）のほかは、ぜんぶつながった */
export const whole = (table) => table.groups.length === table.plates.length;
/** いま合わせられる2つ。大きなかたまりから。ヒントに使う */
export function pair(table) {
  // 同じ大きさなら番号の順。まわしているあいだに、別の2つに変わらないように
  const order = (a, b) => b.ids.length - a.ids.length || a.plate - b.plate || Math.min(...a.ids) - Math.min(...b.ids);
  for (const g of [...table.groups].sort(order)) {
    const o = table.groups.filter((h) => h !== g && h.plate === g.plate && near(table, g, h)).sort(order)[0];
    if (o) return order(o, g) < 0 ? [o, g] : [g, o];
  }
  return null;
}

const shapeOf = (table, g) => g.ids.map((id) => table.plates[g.plate].pieces[id].outline.map((p) => place(g, p)));
const boxOf = (list) => {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const o of list)
    for (const [x, y] of o) {
      b[0] = Math.min(b[0], x);
      b[1] = Math.min(b[1], y);
      b[2] = Math.max(b[2], x);
      b[3] = Math.max(b[3], y);
    }
  return b;
};
const lap = (a, b, dx, dy) =>
  a.box[0] + dx < b.box[2] && a.box[2] + dx > b.box[0] && a.box[1] + dy < b.box[3] && a.box[3] + dy > b.box[1] &&
  (a.list.some((o) => o.some(([x, y], i) => i % 3 === 0 && b.list.some((q) => inside(q, [x + dx, y + dy])))) ||
    b.list.some((o) => o.some(([x, y], i) => i % 3 === 0 && a.list.some((q) => inside(q, [x - dx, y - dy])))));
/**
 * movers を、fixed と机のふちに重ならない、いちばん近い空きへどかす。空きがなければ、そのまま。
 * 動いた分を返す（[かたまり, dx, dy]）。
 */
export function makeRoom(table, movers, fixed, w, h) {
  const solid = (g) => {
    const list = shapeOf(table, g);
    return { list, box: boxOf(list) };
  };
  const walls = fixed.map(solid);
  const moved = [];
  moved.stuck = 0;
  for (const g of movers) {
    const me = solid(g);
    const free = (dx, dy) => me.box[0] + dx > 0 && me.box[2] + dx < w && me.box[1] + dy > 0 && me.box[3] + dy < h && !walls.some((q) => lap(me, q, dx, dy));
    let to = walls.some((q) => lap(me, q, 0, 0)) ? null : [0, 0];
    for (let d = 0.08; !to && d < Math.hypot(w, h); d += 0.1)
      for (let i = 0; i < 20 && !to; i++) {
        const v = [Math.cos((i * TAU) / 20 + d) * d, Math.sin((i * TAU) / 20 + d) * d];
        if (free(...v)) to = v;
      }
    if (to && (to[0] || to[1])) {
      g.x += to[0];
      g.y += to[1];
      moved.push([g, ...to]);
    }
    if (!to) moved.stuck++;
    walls.push(solid(g));
  }
  return moved;
}

/** 机に散らす。w×h の机（半径1の長さで）に、重ならないように置く */
export function scatter(plates, { w, h, seed, turned = true }) {
  // 重なりが残ったら、散らしなおす
  let best = null;
  for (let i = 0; i < 8; i++) {
    const t = strew(plates, w, h, seed + i * 101, turned);
    if (!best || t.stuck < best.stuck) best = t;
    if (!best.stuck) break;
  }
  return { plates, groups: best.groups };
}
/**
 * かけらの多い皿は、n こつながった所から始める。いちばん大きいかけらに、となりを1つずつ足して、机のまん中に置き、
 * ほかのかけらをどかす。どかす所がなければ、何もしない。つないだ数を返す
 */
export function headStart(table, n, w, h) {
  const before = table.groups.map((g) => ({ ...g, ids: [...g.ids] }));
  const area = (g) => g.ids.reduce((s, i) => s + table.plates[g.plate].pieces[i].area, 0);
  const g = [...table.groups].sort((a, b) => area(b) - area(a))[0];
  while (g.ids.length < n) {
    const o = table.groups.filter((q) => q !== g && q.plate === g.plate && near(table, g, q)).sort((a, b) => area(b) - area(a))[0];
    if (!o) break;
    g.ids = [...g.ids, ...o.ids];
    table.groups.splice(table.groups.indexOf(o), 1);
  }
  const at = heart(table, g);
  g.x += w / 2 - at[0];
  g.y += h / 2 - at[1];
  if (makeRoom(table, table.groups.filter((o) => o !== g), [g], w, h).stuck) {
    table.groups = before;
    return 0;
  }
  return g.ids.length - 1;
}
function strew(plates, w, h, seed, turned) {
  const luck = mulberry(seed + 31);
  const groups = [];
  plates.forEach((pl, plate) =>
    pl.pieces.forEach((p) => {
      if (p.id === pl.lost) return;
      groups.push({ plate, ids: [p.id], x: 0, y: 0, r: turned ? Math.floor(luck() * TURNS) : 0, size: Math.max(...p.outline.map((o) => Math.hypot(o[0] - p.c[0], o[1] - p.c[1]))) * 0.86, m: [(luck() * 0.8 + 0.1) * w, (luck() * 0.8 + 0.1) * h] });
    }),
  );
  for (let step = 0; step < 400; step++) {
    for (const a of groups) {
      for (const b of groups) {
        if (a === b) continue;
        const [dx, dy] = [a.m[0] - b.m[0], a.m[1] - b.m[1]];
        const d = Math.hypot(dx, dy) || 0.01;
        const over = a.size + b.size + 0.03 - d;
        if (over > 0) {
          a.m[0] += ((dx || 0.01) / d) * over * 0.3;
          a.m[1] += ((dy || 0.01) / d) * over * 0.3;
        }
      }
      const keep = Math.min(a.size * 1.14, w * 0.48, h * 0.48);
      a.m[0] = Math.max(keep, Math.min(w - keep, a.m[0]));
      a.m[1] = Math.max(keep, Math.min(h - keep, a.m[1]));
    }
  }
  for (const g of groups) {
    const q = place(g, plates[g.plate].pieces[g.ids[0]].c);
    g.x += g.m[0] - q[0];
    g.y += g.m[1] - q[1];
    delete g.m;
    delete g.size;
  }
  const table = { plates, groups };
  const wide = (g) => plates[g.plate].pieces[g.ids[0]].area;
  const { stuck } = makeRoom(table, [...groups].sort((a, b) => wide(b) - wide(a)), [], w, h);
  return { groups, stuck };
}

/* ---- 金 ---- */
/** 割れ目の短い線の列。金は、押した所から割れ目をつたって広がるので、線ごとに、そこまでの長さ d を持つ */
export function flow(cracks, from) {
  const nodes = new Map();
  const segs = [];
  const node = (p) => {
    const key = String(p);
    if (!nodes.has(key)) nodes.set(key, { p, d: Infinity, to: [] });
    return nodes.get(key);
  };
  for (const c of cracks)
    for (let i = 1; i < c.length; i++) {
      const [a, b] = [node(c[i - 1]), node(c[i])];
      const len = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]);
      a.to.push([b, len]);
      b.to.push([a, len]);
      segs.push({ a, b, len });
    }
  const all = [...nodes.values()];
  const start = all.reduce((m, q) => (Math.hypot(q.p[0] - from[0], q.p[1] - from[1]) < Math.hypot(m.p[0] - from[0], m.p[1] - from[1]) ? q : m));
  start.d = 0;
  const open = new Set([start]);
  while (open.size) {
    const q = [...open].reduce((m, o) => (o.d < m.d ? o : m));
    open.delete(q);
    for (const [o, len] of q.to)
      if (q.d + len < o.d - 1e-9) {
        o.d = q.d + len;
        open.add(o);
      }
  }
  return { segs: segs.map(({ a, b, len }) => (a.d <= b.d ? { a: a.p, b: b.p, d: a.d, len } : { a: b.p, b: a.p, d: b.d, len })), far: Math.max(...all.map((q) => q.d)), away: Math.hypot(start.p[0] - from[0], start.p[1] - from[1]) };
}

/* ---- 皿 ---- */
/** art: draw.js の絵の名前。lost: なくしたかけら（大きすぎず、ふちに近いもの）は、割ってから決める */
export const STAGES = [
  { id: 'sakana', name: 'さかなの皿', who: 'ねこの飼い主', why: 'ねこは、さわっていないと言っています。', after: 'ねこが毎晩、この皿を見にきます。', plates: [{ art: 'sakana', hit: [0.16, -0.1], n: 4, seed: 21 }] },
  { id: 'shima', name: 'しまの皿', who: '床屋', why: 'かみなりに、びっくりして。', after: 'しまがずれていないか、何度も見てしまいました。', plates: [{ art: 'shima', hit: [-0.2, 0.15], n: 6, seed: 5 }] },
  { id: 'tsubaki', name: 'つばきの皿', who: '結婚した2人', why: 'はじめて2人で買った皿です。', after: '割れてからのほうが好きな皿になりました。', plates: [{ art: 'tsubaki', hit: [0.3, 0.2], n: 8, seed: 12, shape: 'kiku' }] },
  { id: 'nimai', name: '2枚いっぺん', who: 'あの2人', why: 'けんかです。どちらが先かは聞かないで。', after: '次のけんかはこの皿を見て、とちゅうで終わりました。', plates: [{ art: 'nami', hit: [0.1, 0.25], n: 6, seed: 33 }, { art: 'karakusa', hit: [-0.25, -0.1], n: 6, seed: 44 }] },
  { id: 'shiro', name: '白い皿', who: '食堂', why: 'もようがないので、見分けがつきません。', after: 'いまは、どれがうちの皿か、すぐ分かります。', plates: [{ art: 'shiro', hit: [-0.15, 0.28], n: 8, seed: 52, shape: 'daen' }] },
  { id: 'tsuki', name: '月の皿', who: '保育園', why: '1つだけどこにもないんです。', after: '子どもたちは、借りた所を「まど」とよんでいます。', plates: [{ art: 'tsuki', hit: [0.25, -0.2], n: 9, seed: 61, lost: true }] },
  { id: 'yama', name: '山の大皿', who: '旅館', why: '宴会の、いちばんいい所で。', after: 'お客さんが料理より先に皿を見ます。', plates: [{ art: 'yama', hit: [0.05, 0.12], n: 13, seed: 77, shape: 'kaku' }], given: 3 },
  { id: 'mae', name: '前にも割れた皿', who: '古い家の人', why: '50年前にも一度直した皿です。', after: 'では、また50年後に。', plates: [{ art: 'mae', hit: [-0.3, -0.12], n: 12, seed: 88, lost: true }], given: 3 },
];
export const DAILY_ARTS = ['sakana', 'shima', 'tsubaki', 'nami', 'karakusa', 'tsuki', 'yama', 'mizutama', 'ichimatsu', 'shiro'];
const FORMS = ['maru', 'kiku', 'maru', 'daen', 'kaku'];
export const dayNumber = (date) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse('2026-12-24T00:00:00Z')) / 864e5);
/** 今日の皿: 日付から決まる。10日で、ぜんぶの絵がひとまわり */
export function daily(date) {
  const day = dayNumber(date);
  const luck = mulberry(day * 977 + 5);
  const round10 = Math.floor(day / 10);
  // 10枚の順番を、ひとまわりごとに混ぜる
  const order = DAILY_ARTS.map((_, i) => i);
  const mix = mulberry(round10 * 613 + 9);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(mix() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const art = DAILY_ARTS[order[mod(day, 10)]];
  const plain = art === 'shiro';
  const a = luck() * TAU;
  const d = 0.12 + luck() * 0.25;
  return {
    id: `day-${date}`,
    name: '今日の皿',
    plates: [{ art, hit: [round(Math.cos(a) * d), round(Math.sin(a) * d)], n: plain ? 8 : 9 + Math.floor(luck() * 4), seed: day * 31 + 400, shape: FORMS[Math.floor(luck() * FORMS.length)], lost: luck() < 0.4 }],
  };
}
/** 呼び継ぎ: 借りられる皿は3枚。なおす皿と同じ絵は出ない */
export function donors(spec, seed) {
  const used = spec.plates.map((p) => p.art);
  const rest = DAILY_ARTS.filter((a) => a !== 'shiro' && !used.includes(a));
  const luck = mulberry(seed * 13 + 3);
  return Array.from({ length: 3 }, () => rest.splice(Math.floor(luck() * rest.length), 1)[0]);
}
/** 皿を割って、なくすかけらも決める */
export function broken(p) {
  const s = shatter(p);
  const pick = s.pieces.filter((q) => q.next.length >= 2 && q.area > 0.12 && q.area < 0.5).sort((a, b) => Math.abs(a.area - 0.3) - Math.abs(b.area - 0.3))[0];
  return { ...p, ...s, lost: p.lost && pick ? pick.id : -1 };
}
/** いちばん少ない手数 = つなぐ回数 */
export const fewest = (plates) => plates.reduce((s, p) => s + p.pieces.length - (p.lost >= 0 ? 1 : 0) - 1, 0);
