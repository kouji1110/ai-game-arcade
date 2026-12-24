/* カメの1歩は、10年。画面のことは、ここでは何も知らない。
   決まりは2つだけ:
     カメが通った所は道になる。道のとなりは、3歩（30年）たつと、草地なら家が建ち、川なら橋がかかる。
     家のとなりの森は、つぎの1歩で切られて、草地になる。
   道と橋には、いつでも入れる。家・森・岩・橋のない川には入れない。
   問題: { w, h, m: ['..T~', …], y: はじめの年 }  . 草地 T 森 ~ 川 # 岩 S カメ G 友だち * みやげ */
export const BUILD = 3;
export const YEARS = 10;
export const GRASS = 0;
export const FOREST = 1;
export const WATER = 2;
export const ROCK = 3;
export const GOAL = 4;

export function prep(q) {
  const cells = q.m.join('');
  const near = [];
  for (let i = 0; i < cells.length; i++) {
    const x = i % q.w;
    const y = (i - x) / q.w;
    near.push([y > 0 ? i - q.w : -1, x < q.w - 1 ? i + 1 : -1, y < q.h - 1 ? i + q.w : -1, x > 0 ? i - 1 : -1].filter((j) => j >= 0));
  }
  const ground = [...cells].map((c) => ({ T: FOREST, '~': WATER, '#': ROCK, G: GOAL })[c] ?? GRASS);
  const gifts = [...cells].flatMap((c, i) => (c === '*' ? [i] : []));
  return { q, near, ground, gifts, start: cells.indexOf('S'), goal: cells.indexOf('G') };
}

/** land 地面、road 道か、n となりが道になってから何歩（3で完成）、got ひろったみやげ */
export function begin(p) {
  const road = p.ground.map(() => 0);
  road[p.start] = 1;
  return { at: p.start, t: 0, land: [...p.ground], road, n: p.ground.map(() => 0), got: p.gifts.map(() => 0) };
}
export const isHouse = (s, i) => s.land[i] === GRASS && !s.road[i] && s.n[i] >= BUILD;
export const isBridge = (s, i) => s.land[i] === WATER && s.n[i] >= BUILD;
export const isOpen = (s, i) => {
  if (s.road[i] || s.land[i] === GOAL) return true;
  if (s.land[i] === GRASS) return s.n[i] < BUILD;
  return s.land[i] === WATER && s.n[i] >= BUILD;
};

/** 10年たつ。カメは to へ（いる所のままなら、待つ）。着くころに入れなければ null */
export function step(p, s, to) {
  const { near } = p;
  const land = [...s.land];
  const n = [...s.n];
  for (let i = 0; i < land.length; i++) {
    if (s.road[i]) continue;
    if (land[i] === FOREST) {
      if (near[i].some((j) => isHouse(s, j))) land[i] = GRASS;
    } else if ((land[i] === GRASS || land[i] === WATER) && n[i] < BUILD && near[i].some((j) => s.road[j])) n[i]++;
  }
  const next = { at: to, t: s.t + 1, land, n, road: s.road, got: s.got };
  if (!isOpen(next, to)) return null;
  if (!s.road[to]) {
    next.road = [...s.road];
    next.road[to] = 1;
  }
  const g = p.gifts.indexOf(to);
  if (g >= 0 && !s.got[g]) next.got = s.got.map((v, k) => (k === g ? 1 : v));
  return next;
}
export const lostGift = (p, s) => p.gifts.findIndex((i, k) => !s.got[k] && isHouse(s, i));
export const arrived = (p, s) => s.at === p.goal && s.got.every(Boolean);
export const choices = (p, s) => [...p.near[s.at], s.at].filter((to) => step(p, s, to));

const key = (s) => {
  let k = `${s.at}|${s.got.join('')}|`;
  for (let i = 0; i < s.land.length; i++) k += s.road[i] ? 'r' : String.fromCharCode(97 + s.land[i] * 4 + s.n[i]);
  return k;
};

/** ここからいちばん早い道すじ（行き先の列）。limit 歩めまで、most 通りまで調べる。
    着けなければ null、調べきれなければ undefined */
export function solve(p, s = begin(p), limit = s.t + 24, most = 60000) {
  if (arrived(p, s)) return [];
  const gx = p.goal % p.q.w;
  const gy = (p.goal - gx) / p.q.w;
  const far = (i) => Math.abs((i % p.q.w) - gx) + Math.abs(Math.floor(i / p.q.w) - gy);
  const seen = new Set([key(s)]);
  let row = [{ s, from: null }];
  while (row.length && row[0].s.t < limit) {
    const then = [];
    for (const u of row)
      // 待っても同じなら、行ったり来たりせずに待つ
      for (const to of [u.s.at, ...p.near[u.s.at]]) {
        const v = step(p, u.s, to);
        if (!v || lostGift(p, v) >= 0 || v.t + far(v.at) > limit) continue;
        if (arrived(p, v)) {
          const path = [to];
          for (let z = u; z.from; z = z.from) path.push(z.s.at);
          return path.reverse();
        }
        const k = key(v);
        if (seen.has(k)) continue;
        seen.add(k);
        if (seen.size > most) return undefined;
        then.push({ s: v, from: u });
      }
    row = then;
  }
  return null;
}

export function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** いま空いている所だけを見て、いちばん近そうな方へ歩く人。行けないときは待つ。着いた歩数（着けなければ Infinity） */
export function hasty(p, rnd = () => 0, limit = 40) {
  let s = begin(p);
  while (s.t < limit && !arrived(p, s)) {
    const left = p.gifts.filter((_, k) => !s.got[k]);
    const aims = left.length ? left : [p.goal];
    const dist = new Map(aims.map((i) => [i, 0]));
    const queue = [...aims];
    // 森・川・岩・家をよけた道がなければ、川と森もまたいで数える
    const spread = (ok) => {
      for (const i of queue) for (const j of p.near[i]) if (!dist.has(j) && ok(j)) dist.set(j, dist.get(i) + 1), queue.push(j);
    };
    spread((j) => isOpen(s, j) || j === s.at);
    if (!dist.has(s.at)) {
      dist.clear();
      queue.length = 0;
      for (const i of aims) dist.set(i, 0), queue.push(i);
      spread((j) => s.land[j] !== ROCK && !isHouse(s, j));
    }
    const best = choices(p, s).filter((to) => dist.has(to)).map((to) => [dist.get(to) + (to === s.at ? 0.5 : 0) + rnd() * 0.4, to]).sort((a, b) => a[0] - b[0])[0];
    s = step(p, s, best ? best[1] : s.at) ?? s;
    if (lostGift(p, s) >= 0) return Infinity;
  }
  return arrived(p, s) ? s.t : Infinity;
}
/** 12月26日が 0 */
export const dayNo = (day) => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse('2026-12-26T00:00:00Z')) / 86400000);
