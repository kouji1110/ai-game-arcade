// ひなたねこ: 問題づくりと答えの確かめ。画面とは別のファイル（Node でも読める ES モジュール）。
// 盤は N×N。色で分けた N か所の「ひなた」がある。ねこを、どの横の列・縦の列・ひなたにも1匹ずつ置く。
// ねこどうしは、となり（ななめも）に置けない。
// 同じ種とレベルなら、どの端末でも同じ問題になる（整数の計算だけを使う）。

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash32(n) {
  n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  n ^= n >>> 13;
  n = Math.imul(n, 0xc2b2ae35);
  return (n ^ (n >>> 16)) >>> 0;
}
const ri = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));

/**
 * レベルごとの盤の大きさと、解くのに要る考え方の段（tier）。
 * 段1: 置ける場所が1つだけの列・ひなたに置く。段2: 「ここに置くと、どこかの列かひなたに置き場がなくなる」マスを消す。
 * 段3: 「k か所のひなたが k 本の列にしか置けない」なら、その列のほかのマスを消す（逆も）。
 * min = この段を使わないと解けないこと、max = この段までで解けること。
 */
export function params(level) {
  const lv = Math.max(1, Math.floor(level));
  const table = [
    null,
    { n: 5, min: 1, max: 2 },
    { n: 6, min: 1, max: 2 },
    { n: 6, min: 2, max: 2 },
    { n: 7, min: 2, max: 2 },
    { n: 7, min: 2, max: 3 },
    { n: 8, min: 2, max: 2 },
    { n: 8, min: 3, max: 3 },
    { n: 9, min: 2, max: 3 },
    { n: 9, min: 3, max: 3 },
  ];
  return lv < table.length ? table[lv] : { n: 10, min: 3, max: 3 };
}
export const MAX_LEVEL_TABLE = 9;

// ---------- 答え ----------

/** 答えの数を数える（cap で止める）。cats[r] = その行のねこの列。 */
export function countSolutions(p, cap = 2) {
  const n = p.n;
  const col = new Array(n).fill(false);
  const reg = new Array(n).fill(false);
  const pos = new Array(n).fill(-1);
  let count = 0;
  function go(r) {
    if (count >= cap) return;
    if (r === n) {
      count++;
      return;
    }
    for (let c = 0; c < n; c++) {
      if (col[c]) continue;
      const g = p.regions[r * n + c];
      if (reg[g]) continue;
      if (r > 0 && Math.abs(pos[r - 1] - c) <= 1) continue;
      col[c] = reg[g] = true;
      pos[r] = c;
      go(r + 1);
      col[c] = reg[g] = false;
      if (count >= cap) return;
    }
  }
  go(0);
  return count;
}

/** 答え sol（行ごとの列）とちがう答えを1つ探す（なければ null）。 */
export function otherSolution(p, sol) {
  const n = p.n;
  const col = new Array(n).fill(false);
  const reg = new Array(n).fill(false);
  const pos = new Array(n).fill(-1);
  let found = null;
  function go(r, diff) {
    if (found) return;
    if (r === n) {
      if (diff) found = pos.slice();
      return;
    }
    for (let c = 0; c < n; c++) {
      if (col[c]) continue;
      const g = p.regions[r * n + c];
      if (reg[g]) continue;
      if (r > 0 && Math.abs(pos[r - 1] - c) <= 1) continue;
      col[c] = reg[g] = true;
      pos[r] = c;
      go(r + 1, diff || c !== sol[r]);
      col[c] = reg[g] = false;
      if (found) return;
    }
  }
  go(0, false);
  return found;
}

/** ねこの置き方（マスの番号の集まり）が、決まりどおりで全部そろっているか。 */
export function isSolved(p, cats) {
  return conflicts(p, cats).size === 0 && cats.length === p.n;
}

/** 決まりにあわないねこ（マスの番号）の集まり。同じ列・ひなたに2匹、となりあう。 */
export function conflicts(p, cats) {
  const n = p.n;
  const bad = new Set();
  for (let i = 0; i < cats.length; i++) {
    for (let k = i + 1; k < cats.length; k++) {
      const a = cats[i];
      const b = cats[k];
      const ar = (a / n) | 0;
      const ac = a % n;
      const br = (b / n) | 0;
      const bc = b % n;
      if (ar === br || ac === bc || p.regions[a] === p.regions[b] || (Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1)) {
        bad.add(a);
        bad.add(b);
      }
    }
  }
  return bad;
}

// ---------- 人の考え方で解く（むずかしさを決める） ----------

/** 列・ひなたの一覧（それぞれマスの番号の配列）。 */
function units(p) {
  const n = p.n;
  const rows = [];
  const cols = [];
  const regs = Array.from({ length: n }, () => []);
  for (let r = 0; r < n; r++) {
    rows.push([]);
    cols.push([]);
  }
  for (let i = 0; i < n * n; i++) {
    rows[(i / n) | 0].push(i);
    cols[i % n].push(i);
    regs[p.regions[i]].push(i);
  }
  return { rows, cols, regs, all: rows.concat(cols, regs) };
}
function seen(n, i) {
  // i にねこを置いたら置けなくなるマス（同じ行・列・となり）。ひなたは別に足す
  const r = (i / n) | 0;
  const c = i % n;
  const out = [];
  for (let k = 0; k < n; k++) {
    if (k !== c) out.push(r * n + k);
    if (k !== r) out.push(k * n + c);
  }
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr || !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
    }
  return out;
}

/**
 * 人の考え方で解く。戻りは { solved, tier }（tier = 使ったいちばん上の段。解けなければ solved=false）。
 * maxTier より上の段は使わない。
 */
export function logicSolve(p, maxTier = 3) {
  const n = p.n;
  const U = units(p);
  const cand = new Array(n * n).fill(true);
  const cat = new Array(n * n).fill(false);
  const peers = [];
  for (let i = 0; i < n * n; i++) {
    const s = new Set(seen(n, i));
    for (const k of U.regs[p.regions[i]]) if (k !== i) s.add(k);
    peers.push([...s]);
  }
  let tier = 0;
  let placed = 0;
  const place = (i) => {
    cat[i] = true;
    placed++;
    for (const k of peers[i]) cand[k] = false;
  };
  const live = (u) => u.filter((i) => cand[i] && !cat[i]);
  const done = (u) => u.some((i) => cat[i]);
  for (let guard = 0; guard < 500 && placed < n; guard++) {
    // 段1: 置き場が1つだけ
    let moved = false;
    for (const u of U.all) {
      if (done(u)) continue;
      const l = live(u);
      if (l.length === 0) return { solved: false, tier };
      if (l.length === 1) {
        place(l[0]);
        moved = true;
        tier = Math.max(tier, 1);
      }
    }
    if (moved) continue;
    if (maxTier < 2) break;
    // 段2: 置くと、どこかの列かひなたに置き場がなくなるマス
    for (let i = 0; i < n * n && !moved; i++) {
      if (!cand[i] || cat[i]) continue;
      const blocked = new Set(peers[i]);
      for (const u of U.all) {
        if (done(u) || u.includes(i)) continue;
        if (live(u).every((k) => blocked.has(k))) {
          cand[i] = false;
          moved = true;
          break;
        }
      }
    }
    if (moved) {
      tier = Math.max(tier, 2);
      continue;
    }
    if (maxTier < 3) break;
    // 段3: k か所のひなたが k 本の行（列）にしか置けない／k 本の行（列）が k か所のひなたにしか置けない
    moved = pigeon(n, U, cand, cat);
    if (moved) {
      tier = Math.max(tier, 3);
      continue;
    }
    break;
  }
  return { solved: placed === n, tier };
}
function pigeon(n, U, cand, cat) {
  const f = pigeonFind(n, U, cand, cat);
  if (!f) return false;
  for (const i of f.elim) cand[i] = false;
  return true;
}
/**
 * 段3を1つ見つける（消すマスは変えない）。戻りは { elim, group, a, b } か null。
 * group = 選んだ k 個の a（ひなた・行・列）のマス、a / b = 'reg' | 'row' | 'col'、k = 数。
 */
function pigeonFind(n, U, cand, cat) {
  const live = (u) => u.filter((i) => cand[i] && !cat[i]);
  const open = (list) => list.map((u, k) => ({ u, k })).filter((x) => !x.u.some((i) => cat[i]));
  const lines = [
    { a: U.regs, b: U.rows, an: 'reg', bn: 'row', key: (i) => (i / n) | 0 },
    { a: U.regs, b: U.cols, an: 'reg', bn: 'col', key: (i) => i % n },
    { a: U.rows, b: U.regs, an: 'row', bn: 'reg', key: null },
    { a: U.cols, b: U.regs, an: 'col', bn: 'reg', key: null },
  ];
  for (const L of lines) {
    const A = open(L.a);
    for (let size = 2; size <= Math.min(4, A.length - 1); size++) {
      const pickRec = (start, chosen) => {
        if (chosen.length === size) {
          const cells = chosen.flatMap((x) => live(x.u));
          const inSet = new Set(cells);
          // 選んだ A が触れる B
          const bs = new Set();
          for (const i of cells) {
            if (L.key) bs.add(L.key(i));
            else bs.add(U.regs.findIndex((g) => g.includes(i)));
          }
          if (bs.size !== size) return null;
          const elim = [];
          for (const b of bs) for (const i of L.b[b]) if (cand[i] && !cat[i] && !inSet.has(i)) elim.push(i);
          if (!elim.length) return null;
          return { elim, group: chosen.flatMap((x) => x.u), a: L.an, b: L.bn, k: size };
        }
        for (let k = start; k < A.length; k++) {
          const r = pickRec(k + 1, chosen.concat(A[k]));
          if (r) return r;
        }
        return null;
      };
      const r = pickRec(0, []);
      if (r) return r;
    }
  }
  return null;
}

/**
 * ヒントの1手と、そのわけ。marks は 0 空き・1 ×・2 ねこ（まちがった ねこ・× のない盤を渡す）。
 * 戻りは { cell, put: 'cat' | 'mark', area: マスの配列, why: 文 } か null（考え方で進めないとき）。
 */
export function nextStep(p, marks) {
  const n = p.n;
  const U = units(p);
  const cand = marks.map((m) => m === 0);
  const cat = marks.map((m) => m === 2);
  const peers = [];
  for (let i = 0; i < n * n; i++) {
    const s = new Set(seen(n, i));
    for (const k of U.regs[p.regions[i]]) if (k !== i) s.add(k);
    peers.push(s);
  }
  for (let i = 0; i < n * n; i++) if (cat[i]) for (const k of peers[i]) cand[k] = false;
  const live = (u) => u.filter((i) => cand[i] && !cat[i]);
  const done = (u) => u.some((i) => cat[i]);
  const named = U.rows.map((u, r) => ({ u, name: '上から' + (r + 1) + '行目' }))
    .concat(U.cols.map((u, c) => ({ u, name: '左から' + (c + 1) + '列目' })))
    .concat(U.regs.map((u) => ({ u, name: '囲んだひなた', reg: true })));
  // 段1: 置き場が1つだけ（ひなたを先に。いちばん目で見つけやすい）
  const order = named.filter((x) => x.reg).concat(named.filter((x) => !x.reg));
  for (const x of order) {
    if (done(x.u)) continue;
    const l = live(x.u);
    if (l.length === 1) return { cell: l[0], put: 'cat', area: x.u, why: (x.reg ? 'このひなた' : x.name) + 'で、ねこを置けるのはここだけです' };
  }
  // 段2: 置くと、どこかの列かひなたに置き場がなくなるマス
  for (let i = 0; i < n * n; i++) {
    if (!cand[i] || cat[i]) continue;
    for (const x of named) {
      if (done(x.u) || x.u.includes(i)) continue;
      if (live(x.u).every((k) => peers[i].has(k))) return { cell: i, put: 'mark', area: x.u, why: 'ここに ねこを置くと、' + x.name + 'に置ける場所がなくなります。だから ×' };
    }
  }
  // 段3
  const f = pigeonFind(n, U, cand, cat);
  if (f) {
    const word = { reg: 'ひなた', row: '行', col: '列' };
    const cnt = (kind, k) => k + (kind === 'reg' ? 'つの' : '本の') + word[kind];
    const why =
      '囲んだ' + cnt(f.a, f.k) + 'のねこは、' + cnt(f.b, f.k) + 'の中に入ります。だから、その' + word[f.b] + 'のほかのマスは ×';
    return { cell: f.elim[0], put: 'mark', area: f.group, why };
  }
  return null;
}

// ---------- 問題づくり ----------

function randomSolution(rnd, n) {
  const pos = new Array(n).fill(-1);
  const used = new Array(n).fill(false);
  function go(r) {
    if (r === n) return true;
    const order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const c of order) {
      if (used[c] || (r > 0 && Math.abs(pos[r - 1] - c) <= 1)) continue;
      used[c] = true;
      pos[r] = c;
      if (go(r + 1)) return true;
      used[c] = false;
    }
    return false;
  }
  return go(0) ? pos : null;
}

/** ねこの場所から、ひなたを広げて色分けする。 */
function grow(rnd, n, pos) {
  const regions = new Array(n * n).fill(-1);
  const size = new Array(n).fill(1);
  pos.forEach((c, r) => (regions[r * n + c] = r));
  let left = n * n - n;
  // ひなたごとに、伸びやすさをばらつかせる（大きいのと小さいのがまざる）
  const weight = Array.from({ length: n }, () => 0.35 + rnd() * 1.3);
  while (left > 0) {
    const front = [];
    for (let i = 0; i < n * n; i++) {
      if (regions[i] >= 0) continue;
      const r = (i / n) | 0;
      const c = i % n;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const g = regions[rr * n + cc];
        if (g >= 0) front.push([i, g]);
      }
    }
    let tot = 0;
    for (const [, g] of front) tot += weight[g];
    let x = rnd() * tot;
    let pick = front[front.length - 1];
    for (const f of front) {
      x -= weight[f[1]];
      if (x <= 0) {
        pick = f;
        break;
      }
    }
    regions[pick[0]] = pick[1];
    size[pick[1]]++;
    left--;
  }
  return regions;
}

function connectedWithout(regions, n, g, skip) {
  const cells = [];
  for (let i = 0; i < n * n; i++) if (regions[i] === g && i !== skip) cells.push(i);
  if (!cells.length) return false;
  const seenSet = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const i = stack.pop();
    const r = (i / n) | 0;
    const c = i % n;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
      const k = rr * n + cc;
      if (k !== skip && regions[k] === g && !seenSet.has(k)) {
        seenSet.add(k);
        stack.push(k);
      }
    }
  }
  return seenSet.size === cells.length;
}

/** ほかの答えがなくなるまで、ほかの答えのねこのマスを、となりのひなたへ移す。だめなら null。 */
function repair(rnd, n, pos, regions) {
  const p = { n, regions };
  const solSet = new Set(pos.map((c, r) => r * n + c));
  for (let step = 0; step < 60; step++) {
    const alt = otherSolution(p, pos);
    if (!alt) return regions;
    // ほかの答えにだけあるねこのマスを、となりのひなたへ移す（移したひなたは、ほかの答えのねこがいるひなた）
    const cells = alt.map((c, r) => r * n + c).filter((i) => !solSet.has(i));
    const altRegs = new Set(alt.map((c, r) => regions[r * n + c]));
    const moves = [];
    for (const i of cells) {
      const r = (i / n) | 0;
      const c = i % n;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const g = regions[rr * n + cc];
        if (g === regions[i] || !altRegs.has(g)) continue;
        moves.push([i, g]);
      }
    }
    for (let k = moves.length - 1; k > 0; k--) {
      const j = Math.floor(rnd() * (k + 1));
      [moves[k], moves[j]] = [moves[j], moves[k]];
    }
    const mv = moves.find(([i]) => connectedWithout(regions, n, regions[i], i));
    if (!mv) return null;
    regions[mv[0]] = mv[1];
  }
  return null;
}

/** 色の番号を、左上から出てきた順にふりなおす（同じ盤なら、いつも同じ色）。 */
function renumber(regions) {
  const map = new Map();
  return regions.map((g) => {
    if (!map.has(g)) map.set(g, map.size);
    return map.get(g);
  });
}

/** level のむずかしさの問題を、種 seed から作る。同じ (seed, level) なら、いつも同じ問題。 */
export function generate(seed, level) {
  const pr = params(level);
  const n = pr.n;
  let loose = null;
  for (let t = 0; t < 4000; t++) {
    const rnd = mulberry32(hash32((seed | 0) * 7919 + t * 104729 + level * 31));
    const pos = randomSolution(rnd, n);
    if (!pos) continue;
    const grown = repair(rnd, n, pos, grow(rnd, n, pos));
    if (!grown) continue;
    const regions = renumber(grown);
    // 1マスだけのひなたは、小さい盤で1つまで、大きい盤ではなし（すぐ決まってしまう）
    const sizes = new Array(n).fill(0);
    regions.forEach((g) => sizes[g]++);
    if (sizes.filter((s) => s === 1).length > (n <= 6 ? 1 : 0)) continue;
    const p = { seed, level, n, regions, solution: pos.map((c, r) => r * n + c) };
    if (countSolutions(p, 2) !== 1) continue;
    const res = logicSolve(p, pr.max);
    if (!res.solved) continue;
    if (res.tier >= pr.min) return { ...p, tier: res.tier };
    if (!loose) loose = { ...p, tier: res.tier };
  }
  return loose;
}

// ---------- 今日の問題・どんどん遊ぶ ----------
/**
 * 今日の問題3問のレベル。2問目は段2まで（段3は使わない）、3問目はかならず段3が要る。
 * 前は [2, 5, 8] で、2問目に段3、3問目が段2までの日が、40日のうち7日あった（3問目のほうがやさしい）。
 */
export const DAILY_LEVELS = [2, 4, 9];
/** この日より前は、前のレベルのまま（もう解いた人の問題を変えない）。大きさ（6・7・9）は同じ。 */
export const DAILY_LEVELS_FROM = '2026-12-21';
const OLD_DAILY_LEVELS = [2, 5, 8];
export function dailyLevels(ymd) {
  return ymd < DAILY_LEVELS_FROM ? OLD_DAILY_LEVELS : DAILY_LEVELS;
}
export function dailyBase(ymd) {
  return hash32(parseInt(ymd.replace(/-/g, ''), 10) + 0x4e4b);
}
export function dailyPuzzle(ymd, i) {
  return generate(hash32(dailyBase(ymd) + 7919 * (i + 1)) % 1000003, dailyLevels(ymd)[i]);
}
export function endlessPuzzle(base, level, k) {
  return generate(hash32(base + 104729 * level + 15485863 * (k || 0)) % 1000003, level);
}
