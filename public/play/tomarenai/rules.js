/*
 * 「石けんは止まれない」の決まり。画面のことは何も知らない。
 * # 壁  o 重い桶  . 床  x 排水口  m マット  * 泡  = すきま  b 軽い桶  S 石けん  s もう1つの石けん  G 石けん置き
 * 石けんは、何かに当たるまで止まらない。はじめの big 回は大きい: 排水口には落ちず、すきまは通れない。そのあとは小さい。
 * 軽い桶に当たると、石けんは止まり、桶が同じ向きへすべっていく。排水口に落ちた桶は、そこをふさいで床になる。
 * 石けんが2つある面（s）では、2つがいっしょに同じ向きへすべる。どちらも小さい。片方がもう片方に当たると、くっついて
 * 大きい1つになり、もう小さくならない。石けん置きに着けるのは、くっついてから。
 */
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function parse(rows, big = 0) {
  const grid = rows.map((r) => r.split(''));
  const L = { w: grid[0].length, h: grid.length, grid, big, foam: [], crates: [], start: [0, 0], twin: null, goal: [0, 0] };
  for (let y = 0; y < L.h; y++) {
    for (let x = 0; x < L.w; x++) {
      const c = grid[y][x];
      if (c === '*') L.foam.push(y * L.w + x);
      if (c === 'G') L.goal = [x, y];
      if (c === 'S') L.start = [x, y];
      if (c === 's') L.twin = [x, y];
      if (c === 'b') L.crates.push(y * L.w + x);
      if (c === 'S' || c === 's' || c === 'b') grid[y][x] = '.';
    }
  }
  return L;
}
export const begin = (L) => ({ x: L.start[0], y: L.start[1], mask: 0, n: 0, crates: L.crates.slice(), plugs: [], twin: L.twin });
export const isBig = (L, s) => (L.twin ? !s.twin : s.n < L.big);
/** 石けん置きに着けるか */
export const isOpen = (L, s) => s.mask === (1 << L.foam.length) - 1 && !s.twin;

/**
 * d の向きへ、ひとすべり。動けなければ null。
 * path: 通ったます。pops: 消した泡 { step, at }。push: 動いた桶 { i, path, plug }。res: stop | mat | fall | win
 */
export function slide(L, s, d) {
  if (s.twin) return both(L, s, d);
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
  return { path, pops, push, res, next: { x, y, mask, n: s.n + 1, crates, plugs, twin: null } };
}
/** 小さい石けんが2つ。先に行くほうから動かす。paths: S と s の通ったます。fell: 落ちたほう（0 / 1）。joined: くっついたか */
function both(L, s, d) {
  const [dx, dy] = DIRS[d];
  const at = [[s.x, s.y], s.twin.slice()];
  const paths = [[], []];
  const ahead = (at[1][0] - at[0][0]) * dx + (at[1][1] - at[0][1]) * dy > 0 ? 1 : 0;
  let joined = false;
  const fell = [];
  for (const i of [ahead, 1 - ahead]) {
    const other = at[1 - i];
    for (;;) {
      const [nx, ny] = [at[i][0] + dx, at[i][1] + dy];
      const c = L.grid[ny]?.[nx] ?? '#';
      if (c === '#' || c === 'o') break;
      if (i !== ahead && !fell.length && nx === other[0] && ny === other[1]) {
        joined = true;
        break;
      }
      at[i] = [nx, ny];
      paths[i].push(at[i]);
      if (c === 'x') {
        fell.push(i);
        break;
      }
      if (c === 'm') break;
    }
  }
  if (!paths[0].length && !paths[1].length && !joined) return null;
  const [x, y] = joined ? at[ahead] : at[0];
  const res = fell.length ? 'fall' : joined && L.grid[y][x] === 'G' ? 'win' : 'stop';
  return { path: paths[0], paths, pops: [], push: null, res, fell, joined, at, next: { x, y, mask: s.mask, n: s.n + 1, crates: s.crates, plugs: s.plugs, twin: joined ? null : at[1] } };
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

const keyOf = (L, s) => `${s.y * L.w + s.x},${s.mask},${Math.min(s.n, L.big)},${s.crates.length > 1 ? s.crates.slice().sort((a, b) => a - b) : s.crates},${s.twin ?? ''},${s.plugs.length > 1 ? s.plugs.slice().sort((a, b) => a - b) : s.plugs}`;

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
