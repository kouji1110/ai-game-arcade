/*
 * 「石けんは止まれない」の決まり。画面のことは何も知らない。
 * # 壁  o 重い桶  . 床  x 排水口  m マット  * 泡  = すきま  b 軽い桶  S 石けん  G 石けん置き
 * 石けんは、何かに当たるまで止まらない。はじめの big 回は大きい: 排水口には落ちず、すきまは通れない。そのあとは小さい。
 * 軽い桶に当たると、石けんは止まり、桶が同じ向きへすべっていく。排水口に落ちた桶は、そこをふさいで床になる。
 */
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function parse(rows, big = 0) {
  const grid = rows.map((r) => r.split(''));
  const L = { w: grid[0].length, h: grid.length, grid, big, foam: [], crates: [], start: [0, 0], goal: [0, 0] };
  for (let y = 0; y < L.h; y++) {
    for (let x = 0; x < L.w; x++) {
      const c = grid[y][x];
      if (c === '*') L.foam.push(y * L.w + x);
      if (c === 'G') L.goal = [x, y];
      if (c === 'S') L.start = [x, y];
      if (c === 'b') L.crates.push(y * L.w + x);
      if (c === 'S' || c === 'b') grid[y][x] = '.';
    }
  }
  return L;
}
export const begin = (L) => ({ x: L.start[0], y: L.start[1], mask: 0, n: 0, crates: L.crates.slice(), plugs: [] });
export const isBig = (L, s) => s.n < L.big;

/**
 * d の向きへ、ひとすべり。動けなければ null。
 * path: 通ったます。pops: 消した泡 { step, at }。push: 動いた桶 { i, path, plug }。res: stop | mat | fall | win
 */
export function slide(L, s, d) {
  const [dx, dy] = DIRS[d];
  const big = isBig(L, s);
  const full = (1 << L.foam.length) - 1;
  const path = [];
  const pops = [];
  let { x, y, mask } = s;
  let res = 'stop';
  let push = null;
  for (;;) {
    const nx = x + dx;
    const ny = y + dy;
    const c = L.grid[ny]?.[nx] ?? '#';
    const at = ny * L.w + nx;
    if (c === '#' || c === 'o' || (c === '=' && big)) break;
    const i = s.crates.indexOf(at);
    if (i >= 0) {
      push = shove(L, s, i, nx, ny, dx, dy);
      break;
    }
    x = nx;
    y = ny;
    path.push([x, y]);
    if (c === '*') {
      const k = L.foam.indexOf(at);
      if (!(mask & (1 << k))) {
        mask |= 1 << k;
        pops.push({ step: path.length, at });
      }
    }
    if (c === 'x' && !big && !s.plugs.includes(at)) {
      res = 'fall';
      break;
    }
    if (c === 'G' && mask === full) {
      res = 'win';
      break;
    }
    if (c === 'm') {
      res = 'mat';
      break;
    }
  }
  if (!path.length && !push) return null;
  const crates = s.crates.slice();
  const plugs = s.plugs.slice();
  if (push) {
    crates[push.i] = push.plug ? -1 : push.to;
    if (push.plug) plugs.push(push.to);
  }
  return { path, pops, push, res, next: { x, y, mask, n: s.n + 1, crates, plugs } };
}
function shove(L, s, i, x, y, dx, dy) {
  const path = [];
  let plug = false;
  for (;;) {
    const nx = x + dx;
    const ny = y + dy;
    const c = L.grid[ny]?.[nx] ?? '#';
    const at = ny * L.w + nx;
    if (c === '#' || c === 'o' || c === '=' || c === 'G' || s.crates.includes(at)) break;
    x = nx;
    y = ny;
    path.push([x, y]);
    if (c === 'x' && !s.plugs.includes(at)) {
      plug = true;
      break;
    }
    if (c === 'm') break;
  }
  return path.length ? { i, path, plug, to: y * L.w + x } : null;
}

const keyOf = (L, s) => `${s.y * L.w + s.x},${s.mask},${Math.min(s.n, L.big)},${s.crates.length > 1 ? s.crates.slice().sort((a, b) => a - b) : s.crates},${s.plugs.length > 1 ? s.plugs.slice().sort((a, b) => a - b) : s.plugs}`;

/** いちばん短い道。ways: その長さの道が何通りあるか。states: 通れる形の数。見つからなければ null。 */
export function solve(L, from = begin(L), limit = 12000) {
  const seen = new Map([[keyOf(L, from), { ways: 1, depth: 0, prev: null, d: -1 }]]);
  let q = [from];
  for (let depth = 1; q.length && seen.size < limit; depth++) {
    const next = [];
    let ways = 0;
    let win = null;
    for (const s of q) {
      const me = seen.get(keyOf(L, s));
      for (let d = 0; d < 4; d++) {
        const r = slide(L, s, d);
        if (!r || r.res === 'fall') continue;
        if (r.res === 'win') {
          ways += me.ways;
          win ??= { prev: me, d };
          continue;
        }
        const key = keyOf(L, r.next);
        const old = seen.get(key);
        if (!old) {
          seen.set(key, { ways: me.ways, depth, prev: me, d });
          next.push(r.next);
        } else if (old.depth === depth) old.ways += me.ways;
      }
    }
    if (win) {
      const moves = [];
      for (let p = win; p && p.d >= 0; p = p.prev) moves.unshift(p.d);
      return { len: depth, ways, moves, states: seen.size };
    }
    q = next;
  }
  return null;
}
