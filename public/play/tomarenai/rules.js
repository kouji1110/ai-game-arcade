/*
 * 「石けんは止まれない」の決まり。画面のことは何も知らない。
 * # 壁  o 重い桶  . 床  x 排水口  m マット  * 泡  = すきま  b 軽い桶  S 石けん  s もう1つの石けん  G 石けん置き
 * 石けんは、何かに当たるまで止まらない。はじめの big 回は大きい: 排水口には落ちず、すきまは通れない。そのあとは小さい。
 * 軽い桶に当たると、石けんは止まり、桶が同じ向きへすべっていく。排水口に落ちた桶は、そこをふさいで床になる。
 * 石けんが2つある面（s）では、2つがいっしょに同じ向きへすべる。どちらも小さい。片方がもう片方に当たると、くっついて
 * 大きい1つになり、もう小さくならない。石けん置きに着けるのは、くっついてから。
 * かけらのある面（kit: 使えるかけらを、曜日のビットで）では、石けんはいつも小さい。1手ごとに、かけらを1つ貼ってすべれる。
 * 貼ったかけらは、その1手だけ働いて、なくなる:
 * 0 月 1ます進むと、右へ曲がってすべる  1 火 ふくらんで、その1手だけ大きい  2 水 排水口に入ると、もう1つの排水口から出る
 * 3 木 木の桶をはねとばして進む  4 金 いた所に、軽い桶を置いていく  5 土 2ますで止まる
 */
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function parse(rows, big = 0, kit = null) {
  const grid = rows.map((r) => r.split(''));
  const L = { w: grid[0].length, h: grid.length, grid, big, kit, foam: [], crates: [], drains: [], start: [0, 0], twin: null, goal: [0, 0] };
  for (let y = 0; y < L.h; y++) {
    for (let x = 0; x < L.w; x++) {
      const c = grid[y][x];
      if (c === '*') L.foam.push(y * L.w + x);
      if (c === 'x') L.drains.push(y * L.w + x);
      if (c === 'G') L.goal = [x, y];
      if (c === 'S') L.start = [x, y];
      if (c === 's') L.twin = [x, y];
      if (c === 'b') L.crates.push(y * L.w + x);
      if (c === 'S' || c === 's' || c === 'b') grid[y][x] = '.';
    }
  }
  return L;
}
export const begin = (L) => ({ x: L.start[0], y: L.start[1], mask: 0, n: 0, crates: L.crates.slice(), plugs: [], twin: L.twin, used: 0, gone: [] });
export const isBig = (L, s) => (L.twin ? !s.twin : s.n < L.big);
/** 石けん置きに着けるか */
export const isOpen = (L, s) => s.mask === (1 << L.foam.length) - 1 && !s.twin;

/**
 * d の向きへ、ひとすべり。動けなければ null。
 * path: 通ったます。pops: 消した泡 { step, at }。push: 動いた桶 { i, path, plug }。res: stop | mat | fall | win
 */
export function slide(L, s, d, k = -1) {
  if (s.twin) return both(L, s, d);
  if (L.kit !== null) return glide(L, s, d, k);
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
  return { path, pops, push, res, next: { x, y, mask, n: s.n + 1, crates, plugs, twin: null, used: 0, gone: [] } };
}
const RIGHT_OF = [2, 3, 1, 0];
/**
 * かけら k（-1 なら、なし）を貼って、ひとすべり。
 * acts: 途中で起きたこと { step, type: bend | warp | fling | push, ... }。step は、path を何ます進んだところか
 */
function glide(L, s, d, k) {
  if (k >= 0 && (!(L.kit & (1 << k)) || s.used & (1 << k))) return null;
  const path = [];
  const acts = [];
  const now = { crates: s.crates.slice(), plugs: s.plugs.slice(), gone: s.gone.slice() };
  let { x, y } = s;
  let dir = d;
  let res = 'stop';
  let warped = false;
  for (;;) {
    if (k === 5 && path.length === 2) break;
    if (k === 0 && path.length === 1) {
      dir = RIGHT_OF[dir];
      acts.push({ step: 1, type: 'bend', d: dir });
    }
    const [dx, dy] = DIRS[dir];
    const nx = x + dx;
    const ny = y + dy;
    const at = ny * L.w + nx;
    let c = L.grid[ny]?.[nx] ?? '#';
    if (c === 'o' && k === 3 && !now.gone.includes(at)) {
      now.gone.push(at);
      acts.push({ step: path.length, type: 'fling', at });
    }
    if (now.gone.includes(at)) c = '.';
    const i = now.crates.indexOf(at);
    if (c === '#' || c === 'o' || (c === '=' && k === 1) || i >= 0) {
      const push = i >= 0 ? shove(L, now, i, nx, ny, dx, dy) : null;
      if (push) {
        now.crates[i] = push.plug ? -1 : push.to;
        if (push.plug) now.plugs.push(push.to);
        acts.push({ step: path.length, type: 'push', ...push });
      }
      break;
    }
    x = nx;
    y = ny;
    path.push([x, y]);
    if (c === 'x' && k !== 1 && !now.plugs.includes(at)) {
      const out = k === 2 && !warped ? L.drains.find((p) => p !== at && !now.plugs.includes(p)) : undefined;
      if (out === undefined) {
        res = 'fall';
        break;
      }
      warped = true;
      x = out % L.w;
      y = Math.floor(out / L.w);
      path.push([x, y]);
      acts.push({ step: path.length, type: 'warp' });
    }
    if (c === 'G') {
      res = 'win';
      break;
    }
    if (c === 'm') {
      res = 'mat';
      break;
    }
  }
  if (!path.length && !acts.some((a) => a.type !== 'bend')) return null;
  if (k === 4 && path.length) {
    const at = s.y * L.w + s.x;
    if (L.grid[s.y][s.x] === 'x' && !now.plugs.includes(at)) now.plugs.push(at);
    else now.crates.push(at);
  }
  return { path, pops: [], push: null, acts, k, res, next: { x, y, mask: 0, n: s.n + 1, ...now, twin: null, used: k < 0 ? s.used : s.used | (1 << k) } };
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
/** 通ったます。排水口から排水口へ飛んだ所には null をはさむ（線がつながらないように） */
export const trail = (r) => (r.acts ? r.path.flatMap((p, i) => (r.acts.some((a) => a.type === 'warp' && a.step === i + 1) ? [null, p] : [p])) : r.path);
function shove(L, s, i, x, y, dx, dy) {
  const path = [];
  let plug = false;
  for (;;) {
    const nx = x + dx;
    const ny = y + dy;
    const at = ny * L.w + nx;
    const c = s.gone?.includes(at) ? '.' : L.grid[ny]?.[nx] ?? '#';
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

const keyOf = (L, s) => `${s.y * L.w + s.x},${s.mask},${Math.min(s.n, L.big)},${s.crates.length > 1 ? s.crates.slice().sort((a, b) => a - b) : s.crates},${s.twin ?? ''},${s.plugs.length > 1 ? s.plugs.slice().sort((a, b) => a - b) : s.plugs}${L.kit ? `,${s.used},${s.gone.length > 1 ? s.gone.slice().sort((a, b) => a - b) : s.gone}` : ''}`;
/** 1手の番号。かけらなしなら向き（0〜3）、かけら k を貼るなら 4k + 4 + 向き */
export const moveOf = (m) => [m % 4, Math.floor(m / 4) - 1];
const same = (a, b) => a && a.res === b.res && a.next.x === b.next.x && a.next.y === b.next.y && a.next.crates.join() === b.next.crates.join() && a.next.plugs.length === b.next.plugs.length && a.next.gone.length === b.next.gone.length;

/** いちばん短い道。moves は moveOf で読む番号。ways: その長さの道が何通りあるか。states: 通れる形の数。見つからなければ null（形が limit をこえてやめたときは、note.cut が true）。 */
export function solve(L, from = begin(L), limit = 12000, note = {}) {
  const seen = new Map([[keyOf(L, from), { ways: 1, depth: 0, prev: null, d: -1 }]]);
  const tries = L.kit ? 28 : 4;
  const bare = [null, null, null, null];
  let q = [from];
  for (let depth = 1; q.length && seen.size < limit; depth++) {
    const next = [];
    let ways = 0;
    let win = null;
    for (const s of q) {
      const me = seen.get(keyOf(L, s));
      for (let d = 0; d < tries; d++) {
        const [to, k] = moveOf(d);
        if (k >= 0 && (!(L.kit & (1 << k)) || s.used & (1 << k))) continue;
        const r = slide(L, s, to, k);
        if (k < 0) bare[to] = r;
        if (!r || r.res === 'fall') continue;
        if (k >= 0 && same(bare[to], r)) continue; // 貼っても貼らなくても同じ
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
  note.cut = q.length > 0;
  return null;
}
