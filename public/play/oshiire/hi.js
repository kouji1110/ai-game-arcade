// 押し入れにしまう「つかう日の順」: いくつかの荷物は、正月の決まった日にまた出す。
// 出すときは真上に持ち上げるので、そのとき上（同じ列の上のほう）に何かがあると出せない。
// ここは盤面づくりと確かめだけ（画面は hi-play.js）。gen.js の切り分けと落とし方を使う。y は下から数える。
(function (root) {
  'use strict';
  const G = () => root.OshiireGen;

  const DAYS = ['元日', '2日', '3日', '7日'];
  // その日に出すもの。ふだんは出さないものは LOOSE
  const ITEMS = {
    '元日': ['重箱', 'お年玉の箱', '晴れ着'],
    '2日': ['書き初めの筆', '羽子板'],
    '3日': ['すごろく', 'たこ', 'かるた'],
    '7日': ['七草の土鍋', 'お飾りの箱'],
  };
  const LOOSE = ['毛布', '扇風機', '座布団', '旅行かばん', 'まくら', '水着の箱', 'こたつ布団', 'ひな人形'];
  const NEVER = 99; // 出さない荷物の順位

  // レベルごとの押し入れ。k は日のある荷物の数。max はこのくらいまでの「出せる詰め方の割合」
  const SPECS = [
    null,
    null, // 1 は手で作った、はじめの3つ
    { w: 4, h: 3, min: 2, max: 4, k: 2 },
    { w: 4, h: 4, min: 3, max: 4, k: 2 },
    { w: 5, h: 4, min: 3, max: 5, k: 3 },
    { w: 5, h: 4, min: 3, max: 4, k: 3 },
    { w: 6, h: 4, min: 3, max: 5, k: 3 },
    { w: 6, h: 5, min: 4, max: 5, k: 4 },
    { w: 6, h: 5, min: 3, max: 5, k: 4 },
    { w: 7, h: 5, min: 4, max: 5, k: 4 },
  ];
  function spec(level) {
    const l = Math.max(2, Math.floor(level) || 2);
    return SPECS[Math.min(l, SPECS.length - 1)];
  }

  /** はじめの押し入れ。先に重箱を落とすと、上に毛布がのって出せない。 */
  function first() {
    const box = [[0, 0], [1, 0], [0, 1], [1, 1]];
    const bar = [[0, 0], [1, 0], [2, 0]];
    const up = [[0, 0], [0, 1]];
    const pieces = [
      { id: 0, shape: box, solution: [[0, 1], [1, 1], [0, 2], [1, 2]] },
      { id: 1, shape: bar, solution: [[0, 0], [1, 0], [2, 0]] },
      { id: 2, shape: up, solution: [[2, 1], [2, 2]] },
    ];
    const info = [
      { rank: 0, day: '元日', name: '重箱' },
      { rank: NEVER, day: '', name: '毛布' },
      { rank: 1, day: '2日', name: '羽子板' },
    ];
    return { level: 1, seed: 0, code: '', w: 3, h: 3, pieces, info, order: [1, 0, 2], tray: [0, 1, 2], hooks: 0 };
  }

  const rankOf = (info, id) => info[id].rank;

  /** 同じ列で、この荷物より上にある荷物（still に入っているものだけ）。 */
  function above(board, id, still) {
    const out = new Set();
    for (let x = 0; x < board.w; x++) {
      let seen = false;
      for (let y = 0; y < board.h; y++) {
        const c = board.cells[y * board.w + x];
        if (c === id) seen = true;
        else if (seen && c !== -1 && (!still || still.has(c))) out.add(c);
      }
    }
    return [...out];
  }

  /**
   * ふすまを開けて、日の順に出していく。上に何かがある荷物で止まる。
   * 返すのは [{ id, on: [上にのっている荷物] }]。最後の on が空でなければ、そこで落ちてきた。
   */
  function openDays(board, info) {
    const still = new Set(board.cells.filter((c) => c !== -1));
    const steps = [];
    const dated = [...still].filter((id) => info[id].rank !== NEVER).sort((a, b) => info[a].rank - info[b].rank);
    for (const id of dated) {
      const on = above(board, id, still);
      steps.push({ id, on });
      if (on.length) break;
      still.delete(id);
    }
    return steps;
  }
  const ok = (board, info) => openDays(board, info).every((s) => !s.on.length);

  function rotations(shape) {
    const g = G();
    const out = [];
    const seen = new Set();
    let s = g.normalize(shape);
    for (let k = 0; k < 4; k++) {
      const key = g.shapeKey(s);
      if (!seen.has(key)) {
        seen.add(key);
        const solid = s.every(([x]) => {
          const ys = s.filter((c) => c[0] === x).map((c) => c[1]);
          return Math.max(...ys) - Math.min(...ys) + 1 === ys.length;
        });
        if (solid) out.push(s);
      }
      s = g.rotate(s);
    }
    return out;
  }
  const kindOf = (shape) => rotations(shape).map((s) => G().shapeKey(s)).sort()[0];

  /**
   * すきまなく詰めた形を全部数える（落とす順がちがっても、できた形が同じなら1つ）。
   * all: 詰め方の数、good: そのうち日の順に出せる数。limit をこえたら capped。
   */
  function count(puzzle, limit) {
    const g = G();
    const { w, h, pieces, info } = puzzle;
    const max = limit || 20000;
    const rots = pieces.map((p) => rotations(p.shape).map((s) => {
      const low = Math.min(...s.filter((c) => c[1] === 0).map((c) => c[0]));
      return s.map(([x, y]) => [x - low, y]);
    }));
    const kinds = pieces.map((p) => kindOf(p.shape) + '|' + info[p.id].rank);
    const cells = new Array(w * h).fill(-1);
    const used = pieces.map(() => false);
    const res = { all: 0, good: 0, capped: false };
    let nodes = 0;
    function go(from, left) {
      if (res.capped) return;
      if (!left) {
        const groups = pieces.map((p) => []);
        cells.forEach((id, i) => groups[id].push([i % w, Math.floor(i / w)]));
        // 上から落として作れる形だけ
        if (!g.stackOrder(w, h, groups, () => 0)) return;
        res.all++;
        if (ok({ w, h, cells }, info)) res.good++;
        if (res.all >= max) res.capped = true;
        return;
      }
      if (++nodes > max * 20) {
        res.capped = true;
        return;
      }
      while (cells[from] !== -1) from++;
      const fx = from % w;
      const fy = Math.floor(from / w);
      const tried = new Set();
      for (let i = 0; i < pieces.length; i++) {
        if (used[i] || tried.has(kinds[i])) continue;
        tried.add(kinds[i]);
        for (const r of rots[i]) {
          const at = [];
          for (const [x, y] of r) {
            const px = fx + x;
            const py = fy + y;
            if (px < 0 || px >= w || py >= h || cells[py * w + px] !== -1) break;
            at.push(py * w + px);
          }
          if (at.length !== r.length) continue;
          for (const c of at) cells[c] = pieces[i].id;
          used[i] = true;
          go(from, left - 1);
          used[i] = false;
          for (const c of at) cells[c] = -1;
        }
      }
    }
    go(0, pieces.length);
    return res;
  }

  /**
   * ヒント用。いまの盤から、残りの荷物で全部しまえて日の順にも出せる手順を探す。
   * 見つかれば [{ id, shape, x, y }]、無ければ null、調べきれなければ undefined。
   */
  function solve(board, rest, info, maxNodes) {
    const g = G();
    const { w, h } = board;
    if (g.countGaps(board) > 0 || !ok(board, info)) return null;
    const heights = [];
    const tops = []; // 列のいちばん上の荷物の順位。この上には、これより早く出すものしか置けない
    for (let x = 0; x < w; x++) {
      let height = 0;
      let top = Infinity;
      for (let y = 0; y < h; y++) {
        const id = board.cells[y * w + x];
        if (id === -1) continue;
        height = y + 1;
        top = rankOf(info, id);
      }
      heights.push(height);
      tops.push(top);
    }
    const n = rest.length;
    const rots = rest.map((p) => rotations(p.shape));
    const kinds = rest.map((p) => kindOf(p.shape) + '|' + rankOf(info, p.id));
    const failed = new Set();
    const path = [];
    let nodes = 0;
    let gaveUp = false;
    function go(mask, hs, ts) {
      if (mask === (1 << n) - 1) return hs.every((v) => v === h);
      const key = mask + ':' + hs.join() + ':' + ts.join();
      if (failed.has(key)) return false;
      if (++nodes > (maxNodes || 200000)) {
        gaveUp = true;
        return false;
      }
      const tried = new Set();
      for (let i = 0; i < n; i++) {
        if (mask & (1 << i) || tried.has(kinds[i])) continue;
        tried.add(kinds[i]);
        const rank = rankOf(info, rest[i].id);
        for (const s of rots[i]) {
          const sw = g.width(s);
          const lo = [];
          const hi = [];
          for (const [cx, cy] of s) {
            lo[cx] = Math.min(cy, lo[cx] ?? 99);
            hi[cx] = Math.max(cy, hi[cx] ?? 0);
          }
          for (let x = 0; x + sw <= w; x++) {
            let y = 0;
            for (let c = 0; c < sw; c++) y = Math.max(y, hs[x + c] - lo[c]);
            let fits = true;
            for (let c = 0; c < sw; c++) {
              const t = ts[x + c];
              if (y + lo[c] !== hs[x + c] || y + hi[c] >= h || !(rank < t || (rank === NEVER && t === NEVER))) fits = false;
            }
            if (!fits) continue;
            const nh = hs.slice();
            const nt = ts.slice();
            for (let c = 0; c < sw; c++) {
              nh[x + c] = y + hi[c] + 1;
              nt[x + c] = rank;
            }
            path.push({ id: rest[i].id, shape: s, x, y });
            if (go(mask | (1 << i), nh, nt)) return true;
            path.pop();
            if (gaveUp) return false;
          }
        }
      }
      failed.add(key);
      return false;
    }
    if (go(0, heights, tops)) return path.slice();
    return gaveUp ? undefined : null;
  }

  // 作ったときの詰め方で、日の順に出せるように、k 個の荷物に日をつける（下にある荷物ほど、あとの日になりやすい）
  function assign(w, h, groups, order, k, rand) {
    const board = G().emptyBoard(w, h);
    order.forEach((id) => groups[id].forEach(([x, y]) => (board.cells[y * w + x] = id)));
    const still = new Set(order);
    const chosen = [];
    while (chosen.length < k) {
      const free = [...still].filter((id) => !above(board, id, still).length);
      // 上が空いたばかりの荷物をえらぶと、日の順が大事になる
      const deep = free.filter((id) => above(board, id).length);
      const list = deep.length && rand() < 0.75 ? deep : free;
      if (!list.length) return null;
      const id = list[Math.floor(rand() * list.length)];
      chosen.push(id);
      still.delete(id);
    }
    return chosen;
  }

  function pickDays(k, rand) {
    const rest = [1, 2, 3];
    while (rest.length > k - 1) rest.splice(Math.floor(rand() * rest.length), 1);
    return [0, ...rest].map((i) => DAYS[i]);
  }

  function generate(level, seed) {
    if (level <= 1) return first();
    const g = G();
    const s = spec(level);
    const rand = g.rng((seed * 2654435761) ^ (level * 7919 + 31));
    let best = null;
    let tries = 0;
    for (let i = 0; i < 300 && tries < 14; i++) {
      const groups = g.partition(s.w, s.h, s.min, s.max, rand);
      if (!groups || groups.length <= s.k) continue;
      const order = g.stackOrder(s.w, s.h, groups, rand);
      if (!order || !g.verify(s.w, s.h, groups, order)) continue;
      if (groups.some((p) => p.length === s.w && new Set(p.map((c) => c[1])).size === 1)) continue;
      const chosen = assign(s.w, s.h, groups, order, s.k, rand);
      if (!chosen) continue;
      tries++;
      const days = pickDays(s.k, rand);
      const loose = LOOSE.slice();
      const info = groups.map(() => ({ rank: NEVER, day: '', name: '' }));
      chosen.forEach((id, rank) => {
        const names = ITEMS[days[rank]];
        info[id] = { rank, day: days[rank], name: names[Math.floor(rand() * names.length)] };
      });
      for (const item of info) if (!item.name) item.name = loose.splice(Math.floor(rand() * loose.length), 1)[0] || '毛布';
      const pieces = groups.map((cells, id) => {
        let shape = g.normalize(cells);
        for (let t = Math.floor(rand() * 4); t > 0; t--) shape = g.rotate(shape);
        return { id, shape, solution: cells.map((c) => c.slice()) };
      });
      const tray = pieces.map((p) => p.id);
      for (let j = tray.length - 1; j > 0; j--) {
        const q = Math.floor(rand() * (j + 1));
        [tray[j], tray[q]] = [tray[q], tray[j]];
      }
      const puzzle = { level, seed, code: '', w: s.w, h: s.h, pieces, info, order, tray, hooks: 0 };
      const n = count(puzzle, 3000);
      // 出せる詰め方の割合が小さいほどいい。詰め方が1つしかない押し入れは、日が関係ないので後まわし
      puzzle.share = n.all ? n.good / n.all : 1;
      puzzle.packings = n;
      const score = n.all < 4 ? 2 : n.capped ? 1 + puzzle.share : puzzle.share;
      if (!best || score < best.score) best = { puzzle, score };
      if (score <= 0.2) break;
    }
    return best ? best.puzzle : first();
  }

  root.OshiireHi = { DAYS, NEVER, spec, first, above, openDays, ok, count, solve, generate };
})(typeof window !== 'undefined' ? window : globalThis);
