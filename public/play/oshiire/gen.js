// 押し入れにしまう: 盤面づくり。
// 長方形の押し入れを荷物（ブロック）に切り分け、上から落として必ず埋められる順番があることを
// 実際に落としてみて確かめてから出す。同じ「レベル・番号」からは、いつも同じ押し入れができる。
// y は下から数える（0 がいちばん下の段）。
(function (root) {
  'use strict';

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // レベルごとの押し入れの大きさと荷物の大きさ（マスの数）。12 から先は同じ大きさで、ひっかかりが増える。
  const SPECS = [
    null,
    { w: 4, h: 3, min: 2, max: 3, hooks: 0 },
    { w: 4, h: 3, min: 2, max: 4, hooks: 1 },
    { w: 5, h: 3, min: 3, max: 4, hooks: 1 },
    { w: 5, h: 4, min: 3, max: 4, hooks: 1 },
    { w: 5, h: 4, min: 3, max: 5, hooks: 2 },
    { w: 6, h: 4, min: 3, max: 5, hooks: 2 },
    { w: 6, h: 5, min: 3, max: 5, hooks: 2 },
    { w: 6, h: 5, min: 4, max: 5, hooks: 3 },
    { w: 7, h: 5, min: 3, max: 5, hooks: 3 },
    { w: 7, h: 5, min: 4, max: 5, hooks: 3 },
    { w: 7, h: 6, min: 4, max: 5, hooks: 4 },
    { w: 8, h: 6, min: 4, max: 5, hooks: 4 },
  ];

  function levelSpec(level) {
    const l = Math.max(1, Math.floor(level) || 1);
    if (l < SPECS.length) return SPECS[l];
    const last = SPECS[SPECS.length - 1];
    return { w: last.w, h: last.h, min: last.min, max: last.max, hooks: Math.min(7, last.hooks + Math.floor((l - 12) / 3)) };
  }

  // ---- 形の操作 ----
  function normalize(cells) {
    let mx = Infinity;
    let my = Infinity;
    for (const [x, y] of cells) {
      if (x < mx) mx = x;
      if (y < my) my = y;
    }
    return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  // 時計回りに90度（y は上向き）
  function rotate(cells) {
    return normalize(cells.map(([x, y]) => [y, -x]));
  }
  function shapeKey(cells) {
    return normalize(cells)
      .map((c) => c.join(','))
      .join(' ');
  }
  function cellsKey(cells) {
    return cells
      .map((c) => c.slice())
      .sort((a, b) => a[1] - b[1] || a[0] - b[0])
      .map((c) => c.join(','))
      .join(' ');
  }
  function width(cells) {
    return Math.max(...cells.map((c) => c[0])) + 1;
  }
  function height(cells) {
    return Math.max(...cells.map((c) => c[1])) + 1;
  }

  // ---- 盤（押し入れの中） ----
  function emptyBoard(w, h) {
    return { w, h, cells: new Array(w * h).fill(-1) };
  }
  function at(board, x, y) {
    return board.cells[y * board.w + x];
  }
  // 形 shape（左下が 0,0）を左端 x の列から上から落としたときの y（左下の段）。入らなければ null。
  function dropY(board, shape, x) {
    if (x < 0 || x + width(shape) > board.w) return null;
    let y = board.h; // 押し入れのすぐ上から
    const fits = (yy) => shape.every(([cx, cy]) => {
      const py = yy + cy;
      if (py < 0) return false;
      if (py >= board.h) return true;
      return at(board, x + cx, py) === -1;
    });
    // 上から入れるので、通り道がふさがっていたら入らない（押し入れより上は空いている）
    while (y - 1 >= 0 && fits(y - 1)) y--;
    if (y + height(shape) > board.h) return null; // はみ出す
    return y;
  }
  function place(board, shape, x, y, id) {
    for (const [cx, cy] of shape) board.cells[(y + cy) * board.w + (x + cx)] = id;
  }
  // 空いているのに、真上がふさがっているマス（もう埋められないすきま）の数
  function countGaps(board) {
    let n = 0;
    for (let x = 0; x < board.w; x++) {
      let covered = false;
      for (let y = board.h - 1; y >= 0; y--) {
        if (at(board, x, y) !== -1) covered = true;
        else if (covered) n++;
      }
    }
    return n;
  }
  function isFull(board) {
    return board.cells.every((c) => c !== -1);
  }

  // ---- 切り分け ----
  function partition(w, h, min, max, rand) {
    const owner = new Array(w * h).fill(-1);
    const pieces = [];
    const nb = (i) => {
      const x = i % w;
      const y = (i - x) / w;
      const out = [];
      if (x > 0) out.push(i - 1);
      if (x < w - 1) out.push(i + 1);
      if (y > 0) out.push(i - w);
      if (y < h - 1) out.push(i + w);
      return out;
    };
    for (;;) {
      const free = [];
      for (let i = 0; i < owner.length; i++) if (owner[i] === -1) free.push(i);
      if (!free.length) break;
      // 空きマスの少ないところ（角やすみ）から切ると、小さな取り残しが出にくい
      let best = [];
      let bestN = 9;
      for (const i of free) {
        const n = nb(i).filter((j) => owner[j] === -1).length;
        if (n < bestN) {
          bestN = n;
          best = [i];
        } else if (n === bestN) best.push(i);
      }
      const start = best[Math.floor(rand() * best.length)];
      const target = min + Math.floor(rand() * (max - min + 1));
      const id = pieces.length;
      const mine = [start];
      owner[start] = id;
      while (mine.length < target) {
        const front = [];
        for (const i of mine) for (const j of nb(i)) if (owner[j] === -1 && !front.includes(j)) front.push(j);
        if (!front.length) break;
        const j = front[Math.floor(rand() * front.length)];
        owner[j] = id;
        mine.push(j);
      }
      pieces.push(mine);
    }
    // 小さすぎる切れ端は、となりの荷物にくっつける
    for (let id = 0; id < pieces.length; id++) {
      const mine = pieces[id];
      if (!mine.length || mine.length >= min) continue;
      const cands = new Set();
      for (const i of mine) for (const j of nb(i)) if (owner[j] !== id) cands.add(owner[j]);
      const list = [...cands].filter((o) => pieces[o].length + mine.length <= max + 1);
      if (!list.length) return null;
      list.sort((a, b) => pieces[a].length - pieces[b].length);
      const to = list[0];
      for (const i of mine) owner[i] = to;
      pieces[to] = pieces[to].concat(mine);
      pieces[id] = [];
    }
    return pieces.filter((p) => p.length).map((p) => p.map((i) => [i % w, Math.floor(i / w)]));
  }

  // 下の荷物から順に入れていく順番（入れられないなら null）
  function stackOrder(w, h, pieces, rand) {
    const owner = new Array(w * h).fill(-1);
    pieces.forEach((p, id) => p.forEach(([x, y]) => (owner[y * w + x] = id)));
    const after = pieces.map(() => new Set());
    const need = pieces.map(() => 0);
    for (let x = 0; x < w; x++) {
      for (let y = 1; y < h; y++) {
        const lo = owner[(y - 1) * w + x];
        const hi = owner[y * w + x];
        if (lo !== hi && !after[lo].has(hi)) {
          after[lo].add(hi);
          need[hi]++;
        }
      }
    }
    const order = [];
    let ready = need.map((n, i) => (n === 0 ? i : -1)).filter((i) => i >= 0);
    while (ready.length) {
      const k = Math.floor(rand() * ready.length);
      const id = ready.splice(k, 1)[0];
      order.push(id);
      for (const j of after[id]) if (--need[j] === 0) ready.push(j);
    }
    return order.length === pieces.length ? order : null;
  }

  // ほかの荷物の上に「ひさし」のようにかぶさる荷物の数（順番を考えないといけない荷物）
  function countHooks(w, pieces) {
    let n = 0;
    for (const p of pieces) {
      const lowest = new Map();
      for (const [x, y] of p) if (!lowest.has(x) || y < lowest.get(x)) lowest.set(x, y);
      const minY = Math.min(...lowest.values());
      if ([...lowest.values()].some((y) => y > minY)) n++;
    }
    return n;
  }

  // 実際に落として、答えの位置にぴったり止まるかを確かめる
  function verify(w, h, pieces, order) {
    const board = emptyBoard(w, h);
    for (const id of order) {
      const cells = pieces[id];
      const shape = normalize(cells);
      const x0 = Math.min(...cells.map((c) => c[0]));
      const y0 = Math.min(...cells.map((c) => c[1]));
      const y = dropY(board, shape, x0);
      if (y !== y0) return false;
      place(board, shape, x0, y, id);
    }
    return isFull(board) && countGaps(board) === 0;
  }

  function parseCode(code) {
    const m = /^\s*(\d{1,3})\s*[-ー－‐]\s*(\d{1,6})\s*$/.exec(String(code || ''));
    if (!m) return null;
    const level = parseInt(m[1], 10);
    const seed = parseInt(m[2], 10);
    if (level < 1 || level > 999) return null;
    return { level, seed };
  }
  function makeCode(level, seed) {
    return level + '-' + seed;
  }

  function generate(level, seed) {
    const spec = levelSpec(level);
    const rand = rng((seed * 2654435761) ^ (level * 40503));
    let fallback = null;
    for (let tries = 0; tries < 400; tries++) {
      const pieces = partition(spec.w, spec.h, spec.min, spec.max, rand);
      if (!pieces) continue;
      const order = stackOrder(spec.w, spec.h, pieces, rand);
      if (!order || !verify(spec.w, spec.h, pieces, order)) continue;
      // 押し入れの幅いっぱいの一本ものは、つまらないので避ける
      if (pieces.some((p) => p.length === spec.w && new Set(p.map((c) => c[1])).size === 1)) continue;
      const hooks = countHooks(spec.w, pieces);
      const puzzle = build(level, seed, spec, pieces, order, rand, hooks);
      if (hooks >= spec.hooks) return puzzle;
      if (!fallback || hooks > fallback.hooks) fallback = puzzle;
    }
    return fallback;
  }

  function build(level, seed, spec, pieces, order, rand, hooks) {
    const list = pieces.map((cells, id) => {
      let shape = normalize(cells);
      const turns = Math.floor(rand() * 4);
      for (let t = 0; t < turns; t++) shape = rotate(shape);
      return { id, solution: cells.map((c) => c.slice()), shape };
    });
    // 並べる順はばらばらに
    const tray = list.map((p) => p.id);
    for (let i = tray.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [tray[i], tray[j]] = [tray[j], tray[i]];
    }
    return { level, seed, code: makeCode(level, seed), w: spec.w, h: spec.h, pieces: list, order, tray, hooks };
  }

  // 日本時間の日付から、その日の5問をつくる。5問目は「むずかしい押し入れ」:
  // その日の候補を HARD_CANDIDATES 個作り、最初の1手のわなが多いものをえらぶ。えらぶのに時間がかかるので、
  // 前もって scripts/oshiire-hard.mjs で計算した表（hard.js の OshiireHard）を使う。表にない日は候補の1つ目。
  const DAILY_LEVELS = [3, 5, 7, 9, 11];
  const HARD_CANDIDATES = 12;
  function hardSeeds(dateStr) {
    const out = [];
    for (let k = 0; k < HARD_CANDIDATES; k++) out.push(dailySeed(dateStr, 4 + k * 10));
    return out;
  }
  function dayIndex(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 86400000);
  }
  function hardEntry(dateStr, table) {
    const t = table || root.OshiireHard;
    if (!t) return null;
    const row = t.days[dayIndex(dateStr) - dayIndex(t.start)];
    return row ? { seed: row[0], good: row[1], traps: row[2] } : null;
  }
  function dailySeed(dateStr, i) {
    let h = 2166136261;
    const s = dateStr + '#' + i;
    for (let k = 0; k < s.length; k++) {
      h ^= s.charCodeAt(k);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 900000 + 100;
  }
  function dailyCodes(dateStr, table) {
    return DAILY_LEVELS.map((level, i) => {
      if (i < DAILY_LEVELS.length - 1) return { level, seed: dailySeed(dateStr, i) };
      const e = hardEntry(dateStr, table);
      if (e) return { level, seed: e.seed, hard: true, good: e.good, traps: e.traps };
      return { level, seed: dailySeed(dateStr, i) };
    });
  }

  // 荷物の向きの種類（同じ形になる向きは1つ）と、列ごとのいちばん下・上のマス。
  // 列の中でとぎれる向きは、すきまを作らずには置けないので入れない。
  function solidRotations(shape) {
    const out = [];
    const seen = new Set();
    let s = normalize(shape);
    for (let k = 0; k < 4; k++) {
      const key = shapeKey(s);
      if (!seen.has(key)) {
        seen.add(key);
        const sw = width(s);
        const lo = new Array(sw).fill(Infinity);
        const hi = new Array(sw).fill(-1);
        for (const [cx, cy] of s) {
          if (cy < lo[cx]) lo[cx] = cy;
          if (cy > hi[cx]) hi[cx] = cy;
        }
        const solid = lo.every((l, cx) => s.filter((c) => c[0] === cx).length === hi[cx] - l + 1);
        if (solid) out.push({ shape: s, w: sw, lo, hi });
      }
      s = rotate(s);
    }
    return out;
  }
  function shapeKind(shape) {
    let s = normalize(shape);
    const keys = [];
    for (let k = 0; k < 4; k++) {
      keys.push(shapeKey(s));
      s = rotate(s);
    }
    return keys.sort()[0];
  }
  // 列の高さ hs に、向き r の荷物を列 x から落としたとき、すきまなく止まるならその後の高さ（だめなら null）
  function dropFlat(hs, r, x, h) {
    let y = 0;
    for (let cx = 0; cx < r.w; cx++) y = Math.max(y, hs[x + cx] - r.lo[cx]);
    for (let cx = 0; cx < r.w; cx++) if (y + r.lo[cx] !== hs[x + cx] || y + r.hi[cx] >= h) return null;
    const next = hs.slice();
    for (let cx = 0; cx < r.w; cx++) next[x + cx] = y + r.hi[cx] + 1;
    return { y, next };
  }

  // 押し入れのむずかしさ。空の押し入れに最初の1手を置くとき、すきまを作らない置き方のうち、
  // いくつが「わな」（置いたとたんに、もう全部はしまえない）か。全部たどると時間がかかるので、
  // 最初の1手だけを、それぞれ solve で確かめる（調べきれないものは数えない）。
  // trap: わなの数 / 調べきれた置き方の数（0〜1）。good: 全部しまえる最初の1手の数。
  function difficulty(puzzle, maxNodes) {
    const w = puzzle.w;
    const h = puzzle.h;
    const pieces = puzzle.pieces;
    const start = new Array(w).fill(0);
    let traps = 0;
    let good = 0;
    const tried = new Set();
    pieces.forEach((p, i) => {
      const kind = shapeKind(p.shape);
      if (tried.has(kind)) return;
      tried.add(kind);
      const rest = pieces.filter((_, j) => j !== i);
      for (const r of solidRotations(p.shape)) {
        for (let x = 0; x + r.w <= w; x++) {
          const d = dropFlat(start, r, x, h);
          if (!d) continue;
          const board = emptyBoard(w, h);
          place(board, r.shape, x, d.y, p.id);
          const res = solve(board, rest, maxNodes || 4000);
          if (res === null) traps++;
          else if (res) good++;
        }
      }
    });
    const n = traps + good;
    return { trap: n ? traps / n : 0, traps, good };
  }

  // いまの押し入れから、残りの荷物で全部しまえる手順を探す（ヒント用）。
  // 盤の答えは1つとはかぎらないので、作ったときの答えと比べるのではなく、実際に解けるかを調べる。
  // pieces: [{ id, shape }]（並べた順に先に試す）。見つかれば [{ id, shape, x, y }, ...]、
  // 解けないと分かれば null、調べきれなければ undefined。
  // すきまのない盤は「列ごとの高さ」だけで決まるので、それと残りの荷物で、一度見た形を覚えておける。
  function solve(board, pieces, maxNodes) {
    if (countGaps(board) > 0) return null;
    const limit = maxNodes || 200000;
    const w = board.w;
    const h = board.h;
    const heights = [];
    for (let x = 0; x < w; x++) {
      let top = 0;
      for (let y = 0; y < h; y++) if (at(board, x, y) !== -1) top = y + 1;
      heights.push(top);
    }
    const n = pieces.length;
    const rots = pieces.map((p) => solidRotations(p.shape));
    const kinds = pieces.map((p) => shapeKind(p.shape));
    const failed = new Set();
    let nodes = 0;
    let gaveUp = false;
    const path = [];
    function go(mask, hs) {
      if (mask === (1 << n) - 1) return hs.every((v) => v === h);
      const key = mask + ':' + hs.join(',');
      if (failed.has(key)) return false;
      if (++nodes > limit) {
        gaveUp = true;
        return false;
      }
      const tried = new Set();
      for (let i = 0; i < n; i++) {
        if (mask & (1 << i) || tried.has(kinds[i])) continue;
        tried.add(kinds[i]);
        for (const r of rots[i]) {
          for (let x = 0; x + r.w <= w; x++) {
            const d = dropFlat(hs, r, x, h);
            if (!d) continue;
            const y = d.y;
            const next = d.next;
            path.push({ id: pieces[i].id, shape: r.shape, x, y });
            if (go(mask | (1 << i), next)) return true;
            path.pop();
            if (gaveUp) return false;
          }
        }
      }
      failed.add(key);
      return false;
    }
    const found = go(0, heights);
    if (found) return path.slice();
    return gaveUp ? undefined : null;
  }

  const api = {
    rng, levelSpec, normalize, rotate, shapeKey, cellsKey, width, height,
    emptyBoard, at, dropY, place, countGaps, isFull,
    partition, stackOrder, countHooks, verify, generate, parseCode, makeCode, dailyCodes, hardSeeds, hardEntry, solve, difficulty,
  };
  root.OshiireGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
