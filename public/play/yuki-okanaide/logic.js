/* 除雪車の決まり。画面のことは、ここでは何も知らない。
   車はいつも進む向きの左へ雪を置く。左に家があれば、家の人が道へ投げ返すので、道は雪のまま。
   坂は、雪があるあいだは下りにしか通れない。
   問題: { w, h, s: [x, y], T, e: [[x, y, 向き, 家, 坂, しめきり], …] }
     向き 0 は東へ、1 は南へのびる道。家 1 は進む向きの左、2 は右、4 は右に自分の家（だれも投げ返さない）
     家 8 は進む向きの左、16 は右に、雪がほしい子（反対がわに置くと、自分で道へもどして待つ）
     坂 1 は書いた向きに下り、-1 は逆に下り。しめきり k は、k 回めの動きが終わるまでに
     g: [x, y] は車庫。着くたびに、雪を置く側が左と右で入れかわる（flip 1 のあいだは右） */
export const SIDES = { left: 1, right: 2, own: 4, childLeft: 8, childRight: 16 };
/** 1回の動きは2分。始発のバスは 6:46 */
export const STEP = 2;
export const BUS = 6 * 60 + 46;
export const clock = (q, t) => {
  const m = BUS - (q.T - t) * STEP;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

export function prep(q) {
  const id = (x, y) => y * q.w + x;
  const edges = q.e.map(([x, y, dir, home = 0, hill = 0, by = 0]) => ({
    a: id(x, y),
    b: dir ? id(x, y + 1) : id(x + 1, y),
    x, y, dir, home, hill, by,
    // free[0]: 書いた向きの左に置けるか、free[1]: 右に置けるか
    free: [!(home & (1 | 16)), !(home & (2 | 8))],
  }));
  const next = Array.from({ length: q.w * q.h }, () => []);
  edges.forEach((e, i) => {
    next[e.a].push({ e: i, to: e.b, back: 0 });
    next[e.b].push({ e: i, to: e.a, back: 1 });
  });
  return { q, edges, next, start: id(...q.s), depot: q.g ? id(...q.g) : -1, all: 2 ** edges.length - 1, late: edges.map((e, i) => [e.by, 1 << i]).filter(([by]) => by) };
}
export const begin = (p) => ({ at: p.start, mask: 0, t: 0, flip: 0 });
/** 雪が行く側: 0 は書いた向きの左、1 は右 */
export const sideOf = (s, way) => way.back ^ (s.flip ?? 0);

/** その道へ入れるか。雪の坂は、のぼれない */
export const canGo = (p, s, way) => {
  const e = p.edges[way.e];
  return !e.hill || !!(s.mask & (1 << way.e)) || (e.hill > 0) === !way.back;
};
/** そこを走ると、何が起きるか: 'clean' もうきれい、'done' 雪がどいた、'back' 投げ返された */
export const effect = (p, s, way) => (s.mask & (1 << way.e) ? 'clean' : p.edges[way.e].free[sideOf(s, way)] ? 'done' : 'back');
export function go(p, s, way) {
  return { at: way.to, mask: effect(p, s, way) === 'done' ? s.mask | (1 << way.e) : s.mask, t: s.t + 1, flip: (s.flip ?? 0) ^ (way.to === p.depot ? 1 : 0) };
}
/** しめきりをすぎても雪のままの道（なければ -1） */
export const missed = (p, s) => p.edges.findIndex((e, i) => e.by && s.t >= e.by && !(s.mask & (1 << i)));
export const cleared = (p, s) => s.mask === p.all;

/** ここから、いちばん少ない回数で終わる道すじ。間にあわなければ null。limit は、何回めまでに */
export function solve(p, s = begin(p), limit = p.q.T) {
  if (cleared(p, s)) return [];
  if (missed(p, s) >= 0) return null;
  const n = p.next.length;
  const m = p.depot < 0 ? n : n * 2;
  const from = new Int32Array(m * (p.all + 1)).fill(-1);
  const key = (at, mask, flip) => mask * m + (flip ? n : 0) + at;
  const first = key(s.at, s.mask, s.flip);
  from[first] = first;
  let now = [first];
  for (let t = s.t + 1; t <= limit && now.length; t++) {
    const then = [];
    for (const k of now) {
      const u = { at: (k % m) % n, flip: k % m >= n ? 1 : 0, mask: Math.floor(k / m), t: t - 1 };
      for (const way of p.next[u.at]) {
        if (!canGo(p, u, way)) continue;
        const v = go(p, u, way);
        const j = key(v.at, v.mask, v.flip);
        if (from[j] >= 0 || p.late.some(([by, bit]) => t >= by && !(v.mask & bit))) continue;
        from[j] = k;
        if (v.mask === p.all) {
          const path = [];
          for (let z = j; z !== first; z = from[z]) path.push((z % m) % n);
          return path.reverse();
        }
        then.push(j);
      }
    }
    now = then;
  }
  return null;
}

/** 走った道すじ（交差点の番号の列）の、どこで間にあわなくなったか: その動きの番号（0から）。なければ -1 */
export function turningPoint(p, path) {
  let s = begin(p);
  for (let i = 0; i < path.length; i++) {
    const way = p.next[s.at].find((w) => w.to === path[i]);
    s = go(p, s, way);
    if (!solve(p, s)) return i;
  }
  return -1;
}

export function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 目の前だけを見る人: かたづく道があればそこへ、なければ、いちばん近いかたづく道へ */
export function shortSighted(p, rnd) {
  let s = begin(p);
  while (s.t < p.q.T && missed(p, s) < 0) {
    if (cleared(p, s)) return true;
    const id = (u) => u.at * 2 + (u.flip ?? 0);
    const seen = new Map([[id(s), null]]);
    let row = [s];
    let first = null;
    while (row.length && !first) {
      const then = [];
      const hits = [];
      for (const here of row)
        for (const way of p.next[here.at]) {
          if (!canGo(p, here, way)) continue;
          const head = seen.get(id(here)) ?? way;
          const there = go(p, here, way);
          if (effect(p, here, way) === 'done') hits.push(head);
          else if (!seen.has(id(there))) seen.set(id(there), head), then.push(there);
        }
      if (hits.length) first = hits[Math.floor(rnd() * hits.length)];
      row = then;
    }
    if (!first) return false;
    s = go(p, s, first);
  }
  return cleared(p, s) && missed(p, s) < 0;
}

/** 12月25日が 0 */
export const dayNo = (day) => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse('2026-12-25T00:00:00Z')) / 86400000);

/* 今日の町のうち、2027年からの水曜と土曜は、車庫のある町（DEPOT_DAYS を順に使う）。ほかの日は、今までどおり DAYS */
const weekday = (day) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const isDepotDay = (day) => day >= '2027-01-01' && (weekday(day) === 3 || weekday(day) === 6);
/** 車庫のある町の日の、何回めか（0 は 2027年1月2日の土曜） */
export const depotNo = (day) => {
  const k = dayNo(day) - dayNo('2027-01-01'); // 1月1日は金曜
  const rest = k % 7;
  return Math.floor(k / 7) * 2 + (rest >= 1 ? 1 : 0) + (rest >= 5 ? 1 : 0) - 1;
};
export function dailyTown(day, days, depotDays) {
  if (isDepotDay(day)) return depotDays[depotNo(day) % depotDays.length];
  const n = dayNo(day);
  return days[((n % days.length) + days.length) % days.length];
}
