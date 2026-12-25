// 流しそうめん: 問題づくり・流れの計算・答えの数え方。画面とは別のファイル（Node でも読める ES モジュール）。
// 同じ種なら、どの端末でも同じ問題になる（整数の計算だけを使う）。
//
// 形: ノードは上から下へ並ぶ。kind は 's' 流し口、'j' 分かれ目（2本に分ける）、'm' 合流点（1本にまとめる）、'b' お椀。
// 分かれ目の設定 0 = 左へ全部 / 1 = 右へ全部 / 2 = 半分ずつ（割りきれないときは左に1本多く）。
// 2本以上の流れが入ってくるノードは、その数を足す（合流）。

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
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

export const SETTINGS = ['左へ全部', '右へ全部', '半分ずつ'];
export const MAX_JUNCTIONS = 10;
export const MAX_COLS = 4;

/** レベルごとのつくり。J = 分かれ目の数、B = お椀の数、merges = 合流のさいてい数。 */
export function params(level) {
  const lv = Math.max(1, Math.floor(level));
  const N = lv <= 2 ? [6, 7, 8, 9] : lv <= 4 ? [8, 9, 10, 12] : lv <= 6 ? [12, 14, 15, 16] : lv <= 8 ? [16, 18, 20, 24] : [18, 20, 24, 28, 30, 36];
  return {
    J: Math.min(MAX_JUNCTIONS, 1 + Math.ceil(lv * 0.9)),
    B: Math.min(5, 2 + Math.floor(lv / 3)),
    N,
    mNodes: lv >= 3 ? 1 + (lv >= 6 ? 1 : 0) : 0, // 合流だけの点
    merges: lv >= 3 ? 1 + (lv >= 7 ? 1 : 0) + (lv >= 10 ? 1 : 0) : 0,
    maxSolutions: lv >= 7 ? 1 : lv >= 4 ? 3 : 6,
  };
}

/** 1つの分かれ目に n 本入ったときの [左, 右]。 */
export function split(n, setting) {
  if (setting === 0) return [n, 0];
  if (setting === 1) return [0, n];
  return [Math.ceil(n / 2), Math.floor(n / 2)];
}

/** 流れを計算する。settings は分かれ目 j の番号順。戻りは { inflow, out }（out[id] = [左へ, 右へ]）。 */
export function flow(p, settings) {
  const inflow = new Array(p.nodes.length).fill(0);
  const out = p.nodes.map(() => [0, 0]);
  inflow[0] = p.n;
  p.nodes.forEach((nd, id) => {
    const n = inflow[id];
    if (nd.kind === 'b') return;
    let o;
    if (nd.kind === 'j') o = split(n, settings[nd.j]);
    else o = [n, 0];
    out[id] = o;
    if (nd.l >= 0) inflow[nd.l] += o[0];
    if (nd.r >= 0) inflow[nd.r] += o[1];
  });
  return { inflow, out };
}

export function bowls(p) {
  return p.nodes.filter((nd) => nd.kind === 'b');
}
export function bowlCounts(p, settings) {
  const { inflow } = flow(p, settings);
  return bowls(p).map((b) => inflow[b.id]);
}
export function isSolved(p, settings) {
  const { inflow } = flow(p, settings);
  return bowls(p).every((b) => inflow[b.id] === b.order);
}

/** 答えの数（3^J の全部を試すが、お椀がきまった枝は早めに切る）。cap に届いたらそこでやめる。 */
export function countSolutions(p, cap = 1e9) {
  const nodes = p.nodes;
  const inflow = new Array(nodes.length).fill(0);
  inflow[0] = p.n;
  // お椀ごとに、いちばん遅い親（id）を調べて、そこを過ぎたら確かめる
  const lastParent = new Map();
  nodes.forEach((nd) => {
    for (const c of [nd.l, nd.r]) if (c >= 0) lastParent.set(c, Math.max(lastParent.get(c) ?? -1, nd.id));
  });
  const checkAfter = nodes.map(() => []);
  nodes.forEach((nd) => {
    if (nd.kind === 'b') checkAfter[lastParent.get(nd.id)].push(nd);
  });
  let count = 0;
  function go(i) {
    if (count >= cap) return;
    if (i === nodes.length) {
      count++;
      return;
    }
    const nd = nodes[i];
    const n = inflow[i];
    const after = () => {
      for (const b of checkAfter[i]) if (inflow[b.id] !== b.order) return false;
      return true;
    };
    if (nd.kind === 'b') return go(i + 1);
    const opts = nd.kind === 'j' ? [0, 1, 2] : [0];
    for (const s of opts) {
      const o = nd.kind === 'j' ? split(n, s) : [n, 0];
      if (nd.l >= 0) inflow[nd.l] += o[0];
      if (nd.r >= 0) inflow[nd.r] += o[1];
      if (after()) go(i + 1);
      if (nd.l >= 0) inflow[nd.l] -= o[0];
      if (nd.r >= 0) inflow[nd.r] -= o[1];
      if (count >= cap) return;
    }
  }
  go(0);
  return count;
}

/**
 * さいしょの設定から、いちばん近い答えまでの手間。分かれ目は押すたびに 左→右→半分→左… と回る。
 * presses = 押す回数のさいしょう、changed = 変える分かれ目の数のさいしょう（どちらも、答えのうちいちばん近いもの）。
 */
export function minMoves(p, start = p.start) {
  const J = p.nodes.filter((nd) => nd.kind === 'j').length;
  const total = 3 ** J;
  const s = new Array(J).fill(0);
  let presses = Infinity;
  let changed = Infinity;
  for (let k = 0; k < total; k++) {
    let x = k;
    for (let i = 0; i < J; i++) {
      s[i] = x % 3;
      x = (x - s[i]) / 3;
    }
    if (!isSolved(p, s)) continue;
    let pr = 0;
    let ch = 0;
    for (let i = 0; i < J; i++) {
      const d = (s[i] - start[i] + 3) % 3;
      pr += d;
      if (d) ch++;
    }
    presses = Math.min(presses, pr);
    changed = Math.min(changed, ch);
  }
  return { presses, changed };
}

/** 低いレベルで、さいしょの形から答えまでに要る手間のさいしょう（2026-12-20 からの問題）。 */
export function effortFloor(level) {
  if (level <= 1) return { presses: 2, changed: 1 };
  if (level <= 4) return { presses: 3, changed: 2 };
  return null;
}

/** 答えを1つ見つける（なければ null）。 */
export function findSolution(p) {
  const js = p.nodes.filter((nd) => nd.kind === 'j').length;
  const total = 3 ** js;
  const s = new Array(js).fill(0);
  for (let k = 0; k < total; k++) {
    let x = k;
    for (let i = 0; i < js; i++) {
      s[i] = x % 3;
      x = (x - s[i]) / 3;
    }
    if (isSolved(p, s)) return s.slice();
  }
  return null;
}

// ---------- 問題づくり ----------

/** 1回ぶんの組み立て。つながりが作れなければ null。 */
function build(rnd, level, pr) {
  const J = pr.J;
  // 層ごとの分かれ目の数（上から）。最初は1つ
  const d = ri(rnd, Math.max(2, Math.ceil(J / 4)), Math.min(5, J));
  const widths = new Array(d).fill(1);
  for (let k = J - d; k > 0; k--) {
    const open = [];
    for (let l = 1; l < d; l++) if (widths[l] < MAX_COLS && widths[l] + 1 <= 2 * widths[l - 1]) open.push(l);
    if (!open.length) return null;
    widths[pick(rnd, open)]++;
  }
  // 層のノードの種類（j か m）。合流だけの点は、2層目より下に置く
  const layers = widths.map((w) => Array.from({ length: w }, () => 'j'));
  let m = pr.mNodes;
  for (let tries = 0; m > 0 && tries < 20; tries++) {
    const l = ri(rnd, 1, d - 1);
    if (layers[l].length >= MAX_COLS) continue;
    layers[l].splice(ri(rnd, 0, layers[l].length), 0, 'm');
    m--;
  }
  // 分かれ目は2本の出口が要るので、1つしかない層には、ただ流すだけの点を足す
  for (let l = 1; l < d; l++) if (layers[l].length < 2) layers[l].push('m');
  const outs = layers[d - 1].reduce((a, k) => a + (k === 'j' ? 2 : 1), 0);
  const B = Math.min(pr.B, outs, MAX_COLS + 1);
  if (B < 2) return null;
  layers.push(Array.from({ length: B }, () => 'b'));
  // ノード（id は上から順）
  const nodes = [{ id: 0, kind: 's', layer: 0, x: 0.5, l: -1, r: -1 }];
  const rows = [[0]];
  layers.forEach((kinds, li) => {
    const ids = kinds.map((kind, i) => {
      const nd = { id: nodes.length, kind, layer: li + 1, x: (i + 0.5) / kinds.length, l: -1, r: -1 };
      nodes.push(nd);
      return nd.id;
    });
    rows.push(ids);
  });
  nodes[0].l = rows[1][0];
  let jn = 0;
  nodes.forEach((nd) => {
    if (nd.kind === 'j') nd.j = jn++;
  });
  // つなぐ（つぎの層のどのノードにも、親が1つはいる）
  for (let li = 1; li < rows.length - 1; li++) {
    const a = rows[li];
    const b = rows[li + 1];
    let ok = false;
    for (let t = 0; t < 30 && !ok; t++) {
      const used = new Set();
      a.forEach((id, i) => {
        const nd = nodes[id];
        const c = ((i + 0.5) * b.length) / a.length - 0.5;
        if (nd.kind === 'j') {
          if (b.length < 2) return;
          const lc = Math.max(0, Math.min(b.length - 2, Math.round(c) - ri(rnd, 0, 1)));
          const rc = Math.min(b.length - 1, lc + 1 + ri(rnd, 0, 1));
          nd.l = b[lc];
          nd.r = b[rc];
        } else {
          nd.l = b[Math.max(0, Math.min(b.length - 1, Math.round(c) + ri(rnd, -1, 1)))];
          nd.r = -1;
        }
        used.add(nd.l);
        if (nd.r >= 0) used.add(nd.r);
      });
      ok = b.every((id) => used.has(id)) && a.every((id) => nodes[id].l >= 0 && (nodes[id].kind !== 'j' || nodes[id].r >= 0));
      // 管が交差しすぎると見づらいので、低いレベルほど交差を許さない
      if (ok && crossings(nodes, a) > (level < 5 ? 0 : level < 8 ? 1 : 2)) ok = false;
    }
    if (!ok) return null;
  }
  return { nodes, J };
}

/** 1つの層から下への管が、たがいに交差する数。 */
function crossings(nodes, parents) {
  const edges = [];
  parents.forEach((id, i) => {
    for (const c of [nodes[id].l, nodes[id].r]) if (c >= 0) edges.push([i, c]);
  });
  let n = 0;
  for (const e of edges) for (const f of edges) if (e[0] < f[0] && e[1] > f[1]) n++;
  return n;
}

function indegrees(nodes) {
  const deg = nodes.map(() => 0);
  nodes.forEach((nd) => {
    if (nd.l >= 0) deg[nd.l]++;
    if (nd.r >= 0) deg[nd.r]++;
  });
  return deg;
}

/** level のむずかしさの問題を、種 seed から作る。同じ (seed, level) なら、いつも同じ問題。 */
export function generate(seed, level, opts) {
  const pr = params(level);
  let best = null;
  // 2026-12-17 までの「今日の問題」は、解答が複数のものを含めて当時のまま（legacy）。それ以降のレベル7以上は、かならず答え1つ
  const strict = level >= 7 && !(opts && opts.legacy);
  const MAX_TRIES = strict ? 400000 : level >= 8 ? 9000 : level >= 6 ? 3000 : opts && opts.effort ? 3000 : 300;
  for (let t = 0; t < MAX_TRIES; t++) {
    const rnd = mulberry32(hash32((seed | 0) * 7919 + t * 104729 + level));
    const b = build(rnd, level, pr);
    if (!b) continue;
    const { nodes, J } = b;
    const deg = indegrees(nodes);
    const merges = deg.filter((x) => x >= 2).length;
    if (merges < pr.merges) continue;
    const n = pick(rnd, pr.N);
    const p = { seed, level, n, nodes: nodes.map((nd) => ({ ...nd })), junctions: J, start: [], solution: [], nSolutions: 0 };
    // 答えの設定を決めて、注文を作る
    const sol = Array.from({ length: J }, () => ri(rnd, 0, 2));
    const f = flow(p, sol);
    // 流れがとだえた分かれ目は、設定が意味をもたない
    // （1本しか来ないときは「左へ全部」と「半分ずつ」が同じになるので、2本以上にする）
    if (p.nodes.some((nd) => (nd.kind === 'j' && f.inflow[nd.id] < 2) || (nd.kind === 'm' && f.inflow[nd.id] < 1))) continue;
    const bs = bowls(p);
    const orders = bs.map((x) => f.inflow[x.id]);
    if (level > 1 && orders.some((o) => o === n)) continue;
    if (orders.filter((o) => o === 0).length > 1) continue;
    // 同じ設定でも少なくとも2つの分かれ目で「半分ずつ」以外を使う（数の仕組みを見せる）
    if (J >= 3 && sol.filter((s) => s === 2).length === J) continue;
    bs.forEach((x, i) => {
      p.nodes[x.id].order = orders[i];
    });
    // さいしょの設定（かならず未完成）
    const start = Array.from({ length: J }, () => ri(rnd, 0, 2));
    if (isSolved(p, start)) continue;
    if (start.every((s, i) => s === sol[i])) continue;
    // 1回押すだけで解けてしまう問題をさける（低いレベルだけ。2026-12-19 までの今日の問題は当時のまま）
    const floor = opts && opts.effort ? effortFloor(level) : null;
    if (floor) {
      const mv = minMoves(p, start);
      if (mv.presses < floor.presses || mv.changed < floor.changed) continue;
    }
    p.start = start;
    p.solution = sol;
    const cap = strict ? 2 : Math.max(pr.maxSolutions + 1, 12);
    const cnt = countSolutions(p, cap);
    p.nSolutions = cnt;
    if (!best || cnt < best.nSolutions) best = p;
    if (cnt <= pr.maxSolutions) {
      // 数えた答えと、決めた答えが合っていることは countSolutions が保証する
      return finish(p);
    }
  }
  // strict のときは、答えが1つのものだけを返す（作れなければ、かならず答え1つの小さな問題）
  return best && (!strict || best.nSolutions === 1) ? finish(best) : fallback(seed, level);
}
function finish(p) {
  // 答えが複数あるときも、画面で使う solution は「ほんとうに解ける設定」
  p.solution = isSolved(p, p.solution) ? p.solution : findSolution(p);
  return p;
}
// どうしても作れなかったとき用の、かならず解ける小さな問題
function fallback(seed, level) {
  const nodes = [
    { id: 0, kind: 's', layer: 0, x: 0.5, l: 1, r: -1 },
    { id: 1, kind: 'j', layer: 1, x: 0.5, l: 2, r: 3, j: 0 },
    { id: 2, kind: 'b', layer: 2, x: 0.25, l: -1, r: -1, order: 4 },
    { id: 3, kind: 'b', layer: 2, x: 0.75, l: -1, r: -1, order: 4 },
  ];
  return { seed, level, n: 8, nodes, junctions: 1, start: [0], solution: [2], nSolutions: 1 };
}

/** はじめての人の1問: 7本を2つのお椀へ。2回押すと「半分ずつ」になり、左が1本多いことも、そこで見える。 */
export function firstPuzzle() {
  const nodes = [
    { id: 0, kind: 's', layer: 0, x: 0.5, l: 1, r: -1 },
    { id: 1, kind: 'j', layer: 1, x: 0.5, l: 2, r: 3, j: 0 },
    { id: 2, kind: 'b', layer: 2, x: 0.25, l: -1, r: -1, order: 4 },
    { id: 3, kind: 'b', layer: 2, x: 0.75, l: -1, r: -1, order: 3 },
  ];
  return { seed: 0, level: 0, n: 7, nodes, junctions: 1, start: [0], solution: [2], nSolutions: 1 };
}

// ---------- 今日の問題 ----------
export const DAILY_LEVELS = [2, 5, 8];
export function dailyBase(ymd) {
  return hash32(parseInt(ymd.replace(/-/g, ''), 10) + 0x50ee);
}
export const LEGACY_UNTIL = 20261217; // この日までの問題は、答えが複数のこともあった作り方のまま
export const EFFORT_FROM = 20261220; // この日からの問題は、低いレベルでも1回押すだけでは解けない
export const BANDS_FROM = 20261227; // この日からは、3問の手数が日によって大きくちがわない（前は3問目が5手の日も15手の日もあった）
export const BANDS = [[3, 4], [4, 6], [7, 10]];
export function dailyPuzzle(ymd, i) {
  const d = parseInt(ymd.replace(/-/g, ''), 10);
  const seed = hash32(dailyBase(ymd) + 7919 * (i + 1));
  const make = (n) => generate(hash32(seed + 15485863 * n) % 1000003, DAILY_LEVELS[i], { effort: true });
  if (d < BANDS_FROM) return generate(seed % 1000003, DAILY_LEVELS[i], { legacy: d <= LEGACY_UNTIL, effort: d >= EFFORT_FROM });
  let p = make(1);
  for (let n = 2; n < 40; n++) {
    const { presses } = minMoves(p);
    if (presses >= BANDS[i][0] && presses <= BANDS[i][1]) break;
    p = make(n);
  }
  return p;
}
/** どんどん遊ぶ。同じレベルでも、n（何問目か）がちがえば別の問題。 */
export function endlessPuzzle(base, level, n) {
  return generate(hash32(base + 104729 * level + 15485863 * (n || 0)) % 1000003, level, { effort: true });
}
