// だれが先に通った？: 問題づくりと答えの確かめ。画面のことは game.js。
//
// 庭に何本かの道すじ（足あと）を引き、重なったところで「上にあるほうが、あと」。
// もう一度ふった雪と雪だるまと、落ちた手ぶくろも、足あとと同じ「できごと」として順番に入る。
// となりあう2つのできごとに、かならず見える手がかりがあるので、順番は1とおりに決まる。

export const W = 400;
export const H = 440;
export const SNOWMAN_R = 23;
export const WALKERS = ['nagagutsu', 'neko', 'jitensha', 'karasu', 'geta', 'inu', 'sori', 'kodomo'];
/** 行って帰ってくるのは、つま先の向きが足あとで分かるものだけ。id は「neko-iku」「neko-kaeri」。 */
export const HOMERS = ['nagagutsu', 'neko', 'inu'];
export const kindOf = (id) => id.split('-')[0];
/** 縁側（家の出入り口）。庭の下のはし。 */
const PORCH = { half: 62, depth: 17 };
let gapNow = 38; // 重なりどうしの間
const EDGE = 30; // 重なりと庭のはしの間
const STEP = 8; // 道すじの点の間

export function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash32(n) {
  let h = n | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** レベルごとの、足あとの数と、雪・雪だるまがあるか。 */
const LEVELS = [
  { trails: 4 },
  { trails: 5, glove: true },
  { trails: 5, snow: true },
  { trails: 5, man: true },
  { trails: 6, back: true },
  { trails: 6, snow: true },
  { trails: 6, man: true },
  { trails: 6, snow: true, back: true },
  { trails: 7, snow: true, glove: true },
  { trails: 7, snow: true, man: true },
];
export const MAX_LEVEL = LEVELS.length;
export function params(level) {
  const p = LEVELS[Math.min(MAX_LEVEL, Math.max(1, level)) - 1];
  return { trails: p.trails, snow: !!p.snow, man: !!p.man, back: !!p.back, glove: !!p.glove, items: p.trails + (p.snow ? 1 : 0) + (p.man ? 1 : 0) + (p.glove ? 1 : 0) };
}

/** 通る点をなめらかにつなぎ、同じ間かくの点にする。 */
export function smooth(way) {
  const raw = [];
  const at = (i) => way[Math.max(0, Math.min(way.length - 1, i))];
  for (let i = 0; i < way.length - 1; i++) {
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      raw.push([0, 1].map((d) => 0.5 * (2 * q[d] + (r[d] - p[d]) * t + (2 * p[d] - 5 * q[d] + 4 * r[d] - s[d]) * t * t + (3 * q[d] - p[d] - 3 * r[d] + s[d]) * t * t * t)));
    }
  }
  raw.push(way[way.length - 1]);
  return even(raw, STEP);
}
export function even(raw, step) {
  const out = [raw[0]];
  let left = step;
  for (let i = 1; i < raw.length; i++) {
    let a = raw[i - 1];
    let d = dist(a, raw[i]);
    while (d >= left) {
      const k = left / d;
      a = [a[0] + (raw[i][0] - a[0]) * k, a[1] + (raw[i][1] - a[1]) * k];
      out.push(a);
      d = dist(a, raw[i]);
      left = step;
    }
    left -= d;
  }
  return out;
}

/** 2本の道すじの重なり: 場所、それぞれの道のり、角度のすどさ（0〜1）。 */
export function crossings(a, b) {
  const out = [];
  for (let i = 1; i < a.length; i++) {
    const [p, q] = [a[i - 1], a[i]];
    for (let j = 1; j < b.length; j++) {
      const [r, s] = [b[j - 1], b[j]];
      if (Math.abs(p[0] - r[0]) > 2 * STEP + 2 || Math.abs(p[1] - r[1]) > 2 * STEP + 2) continue;
      const u = [q[0] - p[0], q[1] - p[1]];
      const v = [s[0] - r[0], s[1] - r[1]];
      const den = u[0] * v[1] - u[1] * v[0];
      if (Math.abs(den) < 1e-9) continue;
      const w = [r[0] - p[0], r[1] - p[1]];
      const t = (w[0] * v[1] - w[1] * v[0]) / den;
      const k = (w[0] * u[1] - w[1] * u[0]) / den;
      if (t < 0 || t >= 1 || k < 0 || k >= 1) continue;
      out.push({ x: p[0] + u[0] * t, y: p[1] + u[1] * t, sa: (i - 1 + t) * STEP, sb: (j - 1 + k) * STEP, sin: Math.abs(den) / (Math.hypot(...u) * Math.hypot(...v)) });
    }
  }
  return out;
}

/** はしからはしへ歩く道すじを1本。 */
function randomTrail(rnd, via) {
  const side = Math.floor(rnd() * 4);
  let other = Math.floor(rnd() * 3);
  if (other >= side) other++;
  const onEdge = (s) => {
    const k = 0.12 + rnd() * 0.76;
    return s === 0 ? [k * W, -26] : s === 1 ? [W + 26, k * H] : s === 2 ? [k * W, H + 26] : [-26, k * H];
  };
  const a = onEdge(side);
  const b = onEdge(other);
  const mid = via ? [via] : rnd() < 0.55 ? [[W * (0.2 + rnd() * 0.6), H * (0.2 + rnd() * 0.6)]] : [[W * (0.15 + rnd() * 0.7), H * (0.15 + rnd() * 0.7)], [W * (0.15 + rnd() * 0.7), H * (0.15 + rnd() * 0.7)]];
  return smooth([a, ...mid, b]);
}
/** 縁側から、庭のはしへ出ていく道すじ。帰りは、これを逆にたどる。 */
function homeTrail(rnd, x) {
  const side = Math.floor(rnd() * 3); // 上・右・左
  const k = 0.1 + rnd() * 0.6;
  const far = side === 0 ? [(0.1 + rnd() * 0.8) * W, -26] : side === 1 ? [W + 26, k * H] : [-26, k * H];
  return smooth([[x, H - PORCH.depth - 4], [x + (rnd() - 0.5) * 30, H - 80], [W * (0.15 + rnd() * 0.7), H * (0.2 + rnd() * 0.45)], far]);
}
/** ぐにゃりと曲がりすぎず、自分の足あとを踏まないか。 */
function tidy(t) {
  if (t.length < 40) return false;
  for (let i = 4; i < t.length - 4; i++) {
    const u = [t[i][0] - t[i - 4][0], t[i][1] - t[i - 4][1]];
    const v = [t[i + 4][0] - t[i][0], t[i + 4][1] - t[i][1]];
    if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < 0.45) return false;
  }
  for (let i = 0; i < t.length; i++) for (let j = i + 9; j < t.length; j++) if (dist(t[i], t[j]) < 34) return false;
  return true;
}
/** もうある道すじに、見分けやすい重なり方で足せるか。足せるなら重なりを返す。 */
function fits(t, trails, spots, man) {
  const found = [];
  for (let k = 0; k < trails.length; k++) {
    const cs = crossings(trails[k], t);
    for (const c of cs) {
      if (c.sin < 0.62 || c.x < EDGE || c.y < EDGE || c.x > W - EDGE || c.y > H - EDGE) return null;
      if ([...spots, ...found].some((o) => dist([o.x, o.y], [c.x, c.y]) < gapNow)) return null;
      found.push({ x: c.x, y: c.y, a: k, b: trails.length, sa: c.sa, sb: c.sb });
    }
    // 重なっていないのに、すれすれを歩かない
    for (let i = 0; i < t.length; i += 2) {
      if (cs.some((c) => dist([c.x, c.y], t[i]) < 32)) continue;
      for (let j = 0; j < trails[k].length; j += 2) if (dist(t[i], trails[k][j]) < 19) return null;
    }
  }
  if (man && t.some((p) => dist(p, man) < SNOWMAN_R + 24)) return null;
  return found;
}
/** 雪だるまをよけて、まわりを半周する。 */
function detour(t, man, turn) {
  const r = SNOWMAN_R + 16;
  const i = t.findIndex((p) => dist(p, man) < r + 14);
  const j = t.findLastIndex((p) => dist(p, man) < r + 14);
  if (i < 6 || j > t.length - 7) return null;
  const a = Math.atan2(t[i][1] - man[1], t[i][0] - man[0]);
  let b = Math.atan2(t[j][1] - man[1], t[j][0] - man[0]);
  while ((b - a) * turn < 0) b += turn * 2 * Math.PI;
  const span = Math.abs(b - a);
  if (span < 2 || span > 4.3) return null;
  const arc = [0.2, 0.5, 0.8].map((k) => [man[0] + Math.cos(a + (b - a) * k) * r, man[1] + Math.sin(a + (b - a) * k) * r]);
  const pick = (from, to) => [from, Math.round((from + to) / 2), to].map((k) => t[k]);
  return smooth([...pick(0, i - 4), ...arc, ...pick(j + 4, t.length - 1)]);
}

/** となりどうしに手がかりがある並びを1つ探す（すべてを1回ずつ通る道）。 */
function chain(n, linked, rnd, ok) {
  const seq = [];
  const used = new Array(n).fill(false);
  let budget = 500;
  const go = () => {
    if (seq.length === n) return ok(seq);
    if (budget-- < 0) return false;
    const last = seq[seq.length - 1];
    const next = [];
    for (let i = 0; i < n; i++) if (!used[i] && (last === undefined || linked(last, i))) next.push([rnd(), i]);
    for (const [, i] of next.sort((x, y) => x[0] - y[0])) {
      used[i] = true;
      seq.push(i);
      if (go()) return true;
      seq.pop();
      used[i] = false;
    }
    return false;
  };
  return go() ? seq : null;
}

function attempt(rnd, p) {
  gapNow = p.trails > 6 ? 31 : 37;
  const trails = [];
  const spots = [];
  let man = null;
  let porch = null;
  const add = (t, first) => {
    if (!t || !tidy(t)) return false;
    const found = fits(t, trails, spots, trails.length > 1 ? man : null);
    if (!found || (trails.length && !found.length && !first)) return false;
    if (porch && !first && t.some((q) => q[1] > H - 44 && Math.abs(q[0] - porch) < PORCH.half + 14)) return false;
    trails.push(t);
    spots.push(...found);
    return true;
  };
  if (p.man) {
    // 0番は雪だるまの下を通っていて、1番はよけて歩く
    man = [W * (0.3 + rnd() * 0.4), H * (0.3 + rnd() * 0.4)];
    for (let i = 0; i < 40 && !trails.length; i++) add(randomTrail(rnd, man));
    for (let i = 0; i < 80 && trails.length === 1; i++) {
      const t = detour(randomTrail(rnd, man), man, rnd() < 0.5 ? 1 : -1);
      if (t && t.every((q) => dist(q, man) > SNOWMAN_R + 9)) add(t);
    }
    if (trails.length < 2) return null;
  }
  let home = -1; // 行きの道の番号。次の番号が帰り
  if (p.back) {
    if (p.man && trails.some((t) => t.some((q) => q[1] > H - 44 && q[0] > 60 && q[0] < W - 60))) return null;
    porch = W * (0.3 + rnd() * 0.4);
    home = trails.length;
    for (const dx of [-27, 27]) {
      const want = trails.length + 1;
      for (let i = 0; i < 60 && trails.length < want; i++) add(homeTrail(rnd, porch + dx), true);
      if (trails.length < want) return null;
    }
  }
  for (let i = 0; i < 140 && trails.length < p.trails; i++) add(randomTrail(rnd));
  if (trails.length < p.trails) return null;

  const n = p.trails;
  const SNOW = p.snow ? n : -1;
  const MAN = p.man ? n + (p.snow ? 1 : 0) : -1;
  const total = p.items - (p.glove ? 1 : 0); // 手ぶくろは、並びが決まってから足す
  const linked = (a, b) => {
    if (a === MAN || b === MAN) return (a === MAN ? b : a) <= 1;
    if (a === SNOW || b === SNOW) return true;
    return spots.some((s) => (s.a === a && s.b === b) || (s.a === b && s.b === a));
  };
  let seq = chain(total, linked, rnd, (q) => {
    const m = q.indexOf(MAN);
    const s = q.indexOf(SNOW);
    if (p.back && (q.indexOf(home) > q.indexOf(home + 1) || (p.man && q.indexOf(0) > q.indexOf(1)))) return false;
    return !(p.man && (m === 0 || m === total - 1)) && !(p.snow && (s < 2 || s > total - 2));
  });
  if (!seq) return null;
  if (p.man && seq.indexOf(0) > seq.indexOf(1)) seq = seq.reverse();
  if (p.snow && (seq.indexOf(SNOW) < 1 || seq.indexOf(SNOW) > total - 2)) return null;
  return { trails, spots, man, seq, SNOW, MAN, home, porch };
}

/** 種から問題を1つ。同じ種なら、いつも同じ問題。 */
export function generate(seed, level) {
  const p = params(level);
  for (let k = 0; k < 400; k++) {
    const rnd = mulberry32(hash32(seed + k * 7919));
    const r = attempt(rnd, p);
    if (!r) continue;
    const kinds = WALKERS.map((w) => [rnd(), w]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, p.trails);
    if (p.back) {
      const who = HOMERS[Math.floor(rnd() * HOMERS.length)];
      const rest = WALKERS.map((w) => [rnd(), w]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).filter((w) => w !== who);
      for (let i = 0; i < kinds.length; i++) kinds[i] = i === r.home ? who + '-iku' : i === r.home + 1 ? who + '-kaeri' : rest.pop();
    }
    const id = (i) => (i === r.SNOW ? 'yuki' : i === r.MAN ? 'daruma' : kinds[i]);
    const order = r.seq.map(id);
    const rank = Object.fromEntries(order.map((x, i) => [x, i]));
    // 手がかり: before が先、after があと
    const clues = r.spots.map((s) => {
      const [a, b] = [kinds[s.a], kinds[s.b]];
      return rank[a] < rank[b] ? { before: a, after: b, x: s.x, y: s.y, kind: 'cross' } : { before: b, after: a, x: s.x, y: s.y, kind: 'cross' };
    });
    if (r.man) {
      const near = r.trails[1].reduce((q, t) => (dist(t, r.man) < dist(q, r.man) ? t : q));
      clues.push({ before: kinds[0], after: 'daruma', x: r.man[0], y: r.man[1], kind: 'under' });
      clues.push({ before: 'daruma', after: kinds[1], x: near[0], y: near[1], kind: 'round' });
    }
    // 手ぶくろ: 続けて通った2つの足あとの重なりに落とす。先の足あとの上、あとの足あとの下
    let glove = null;
    if (p.glove) {
      const near = clues.filter((c) => c.kind === 'cross' && rank[c.after] === rank[c.before] + 1);
      if (!near.length) continue;
      const { before, after, x, y } = near[Math.floor(rnd() * near.length)];
      glove = { x, y, turn: rnd() * 6.28 };
      order.splice(rank[after], 0, 'tebukuro');
      order.forEach((q, i) => (rank[q] = i));
      clues.push({ before, after: 'tebukuro', x, y, kind: 'on' }, { before: 'tebukuro', after, x, y, kind: 'stepped' });
      if (p.snow) clues.push(rank.tebukuro < rank.yuki ? { before: 'tebukuro', after: 'yuki', x, y, kind: 'faint' } : { before: 'yuki', after: 'tebukuro', x, y, kind: 'clear' });
    }
    if (p.snow) {
      kinds.forEach((w, i) => {
        const mid = r.trails[i][Math.floor(r.trails[i].length * 0.5)];
        clues.push(rank[w] < rank.yuki ? { before: w, after: 'yuki', x: mid[0], y: mid[1], kind: 'faint' } : { before: 'yuki', after: w, x: mid[0], y: mid[1], kind: 'clear' });
      });
    }
    const walkers = Object.fromEntries(
      kinds.map((w, i) => {
        const at = r.spots.flatMap((s) => (s.a === i ? [s.sa] : s.b === i ? [s.sb] : [])).sort((a, b) => a - b);
        const back = p.back && (i === r.home || i === r.home + 1) ? i === r.home + 1 : rnd() < 0.5;
        const len = (r.trails[i].length - 1) * STEP;
        return [w, { path: back ? r.trails[i].toReversed() : r.trails[i], at: back ? at.map((s) => len - s).reverse() : at }];
      }),
    );
    const cards = order.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return { seed, level, order, cards, clues, walkers, man: r.man, porch: r.porch, glove };
  }
  throw new Error('no puzzle for seed ' + seed + ' level ' + level);
}

/** 並びと合わない手がかり（見せる順）。空なら正解。 */
export function broken(puzzle, order) {
  const at = Object.fromEntries(order.map((x, i) => [x, i]));
  return puzzle.clues.filter((c) => at[c.before] > at[c.after]);
}
/** 手がかりに合う並びがいくつあるか（cap まで数える）。 */
export function countOrders(puzzle, cap = 2) {
  const left = new Set(puzzle.order);
  let n = 0;
  const go = () => {
    if (!left.size) return void n++;
    for (const x of [...left]) {
      if (puzzle.clues.some((c) => c.after === x && left.has(c.before))) continue;
      left.delete(x);
      go();
      left.add(x);
      if (n >= cap) return;
    }
  };
  go();
  return n;
}
/** 次に見るとよい手がかり: いまの並びで、答えのとなりどうしがまだ決まっていない最初のところ。 */
export function hintFor(puzzle, placed) {
  const at = (x) => placed.indexOf(x);
  for (let i = 0; i < puzzle.order.length - 1; i++) {
    const [a, b] = [puzzle.order[i], puzzle.order[i + 1]];
    if (at(a) >= 0 && at(b) === at(a) + 1) continue;
    const c = puzzle.clues.find((q) => q.before === a && q.after === b);
    if (c) return c;
  }
  return null;
}

/** 足あとを置く道のり。重なりのところには、かならず1つ置く（true）。 */
export function steps(length, at, stride) {
  const out = [];
  const pins = [-stride, ...at, length];
  for (let i = 1; i < pins.length; i++) {
    const gap = pins[i] - pins[i - 1];
    const n = Math.max(1, Math.round(gap / stride));
    for (let k = 1; k <= n; k++) out.push({ s: pins[i - 1] + (gap * k) / n, pin: k === n && i < pins.length - 1 });
  }
  return out;
}
/** 道のり s の場所と向き。 */
export function along(path, s) {
  const k = Math.max(0, Math.min(path.length - 1.001, s / STEP));
  const i = Math.floor(k);
  const [a, b] = [path[i], path[i + 1]];
  return { x: a[0] + (b[0] - a[0]) * (k - i), y: a[1] + (b[1] - a[1]) * (k - i), turn: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
export const lengthOf = (path) => (path.length - 1) * STEP;

export const DAILY_LEVELS = [1, 3, 7];
/** 行って帰ってくる足あとは、12/24 から、1日おきに2問目か3問目に出る。 */
export const BACK_FROM = '2026-12-24';
/** 落ちた手ぶくろは、12/25 から、3日に2回出る。 */
export const GLOVE_FROM = '2026-12-25';
export const dailyLevels = (ymd) => {
  const day = Math.floor(Date.parse(ymd + 'T00:00:00Z') / 86400000);
  if (ymd < BACK_FROM) return DAILY_LEVELS;
  if (ymd < GLOVE_FROM) return day % 2 ? [1, 3, 8] : [1, 5, 7];
  return [[1, 2, 7], [1, 3, 8], [1, 5, 9]][(day - Date.parse(GLOVE_FROM + 'T00:00:00Z') / 86400000) % 3];
};
export const dailyPuzzle = (ymd, i) => generate(hash32(Math.floor(Date.parse(ymd + 'T00:00:00Z') / 86400000) * 10 + i), dailyLevels(ymd)[i]);
export const endlessPuzzle = (base, level, k = 0) => generate(hash32(base + level * 1009 + k * 31), level);
