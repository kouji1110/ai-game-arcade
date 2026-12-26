// 回覧板: 町づくり（問題づくり）と、回れるかどうかの判定。
// 画面とは分けてあるので、Node でそのまま読みこんで試せる（globalThis.KairanLogic）。
//
// 町はマス目。マスは r * cols + c の番号で表す。向きは 0=上 1=右 2=下 3=左。
// 問題は「先に全部の家を通る道を1本つくり、それを答えにして、へい・坂・家の決まりを足す」
// 方法で作るので、かならず回れる。足すたびに「答えとちがう回り方」を探し、
// それをつぶす決まりを1つ足す。見つからなくなったら、回り方は1とおり。
//
// 「おすそわけの日」の町は p.pairs を持つ: { food, from, to, k }。from の家で熱いものを受けとり、
// そこから k 軒以内に to の家へ届ける。受けとる前に to の家へは入れない。
(function (root) {
  'use strict';

  const DR = [-1, 0, 1, 0];
  const DC = [0, 1, 0, -1];

  // 家の種類
  const NORMAL = 0;
  const CHATTY = 1; // 長話の家: さいごに回る
  const ABSENT = 2; // 留守の家: 半分とどけてから
  const EARLY = 3; // 早寝の家: 半分とどけるまでに

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 15;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    return h >>> 0;
  }

  function pick(r, list) {
    return list[Math.floor(r() * list.length)];
  }

  // ---- 町の形 ----

  // 通れる向きの表。nb[c*4+d] = となりのマス（通れないときは -1）。
  // why[c*4+d] = 通れない理由（0 通れる / 1 町の外・空き地 / 2 へい / 3 坂の逆向き）
  function compile(p) {
    const N = p.cols * p.rows;
    const nb = new Int16Array(N * 4).fill(-1);
    const nbIn = new Int16Array(N * 4).fill(-1);
    const why = new Uint8Array(N * 4);
    for (let c = 0; c < N; c++) {
      const r0 = Math.floor(c / p.cols);
      const c0 = c % p.cols;
      for (let d = 0; d < 4; d++) {
        const r1 = r0 + DR[d];
        const c1 = c0 + DC[d];
        const i = c * 4 + d;
        if (!p.open[c] || r1 < 0 || c1 < 0 || r1 >= p.rows || c1 >= p.cols || !p.open[r1 * p.cols + c1]) {
          why[i] = 1;
          continue;
        }
        const v = r1 * p.cols + c1;
        // へいと坂は「右どなりとの間」「下どなりとの間」で持つ
        let wall = 0;
        let one = 0; // 1 = 番号の小さいほうから大きいほうへだけ、2 = その逆だけ
        if (d === 1) (wall = p.wallR[c]), (one = p.oneR[c]);
        else if (d === 3) (wall = p.wallR[v]), (one = p.oneR[v]);
        else if (d === 2) (wall = p.wallD[c]), (one = p.oneD[c]);
        else (wall = p.wallD[v]), (one = p.oneD[v]);
        if (wall) {
          why[i] = 2;
          continue;
        }
        const forward = d === 1 || d === 2;
        if (one && (one === 1) !== forward) {
          why[i] = 3;
          continue;
        }
        nb[i] = v;
      }
    }
    for (let c = 0; c < N; c++) {
      for (let d = 0; d < 4; d++) {
        const v = nb[c * 4 + d];
        if (v >= 0) nbIn[v * 4 + ((d + 2) & 3)] = c;
      }
    }
    return { nb, nbIn, why };
  }

  // 表は町ごとに1回だけ作る（決まりを足したら作り直す）
  const CACHE = new WeakMap();
  function graph(p) {
    let g = CACHE.get(p);
    if (!g) CACHE.set(p, (g = compile(p)));
    return g;
  }

  function dirBetween(p, a, b) {
    const diff = b - a;
    if (diff === -p.cols) return 0;
    if (diff === 1 && Math.floor(a / p.cols) === Math.floor(b / p.cols)) return 1;
    if (diff === p.cols) return 2;
    if (diff === -1 && Math.floor(a / p.cols) === Math.floor(b / p.cols)) return 3;
    return -1;
  }

  // ---- おすそわけ（熱いものを、冷めないうちに） ----

  // いまの道で、ひと組ずつがどうなっているか。
  // state: 'wait' まだ受けとっていない / 'carry' 持っている（あと left 軒） / 'done' 届けた / 'cold' 冷めた
  function carry(p, path) {
    return (p.pairs || []).map((q) => {
      const a = path.indexOf(q.from);
      const b = path.indexOf(q.to);
      if (a < 0) return { state: b < 0 ? 'wait' : 'cold', left: b < 0 ? q.k : 0 };
      if (b >= 0) return b > a && b - a <= q.k ? { state: 'done', left: q.k - (b - a) } : { state: 'cold', left: 0 };
      const left = q.k - (path.length - 1 - a);
      return left > 0 ? { state: 'carry', left } : { state: 'cold', left: 0 };
    });
  }
  function isCold(p, path) {
    return !!p.pairs && carry(p, path).some((c) => c.state === 'cold');
  }
  function far(p, a, b) {
    return Math.abs(Math.floor(a / p.cols) - Math.floor(b / p.cols)) + Math.abs((a % p.cols) - (b % p.cols));
  }

  // ---- 探索（回り方をさがす） ----

  // 探索で調べた場面の数の合計（町づくりに手間をかけすぎないための目安）
  let work = 0;

  // opts: { prefix, cap, avoid, limit, rand }
  //   prefix: いままでの道（なければ出発の家だけ）
  //   avoid: この回り方は数えない（答えとちがう回り方をさがすとき）
  //   limit: いくつ見つけたらやめるか（既定 1）
  // 返すもの: { status: 'found' | 'none' | 'cap', path, count, nodes }
  function search(p, opts) {
    const o = opts || {};
    const N = p.cols * p.rows;
    const n = p.n;
    const half = p.half;
    const g = graph(p);
    const nb = g.nb;
    const nbIn = g.nbIn;
    const kind = p.kind;
    const open = p.open;
    const cap = o.cap || 50000;
    const limit = o.limit || 1;
    const avoid = o.avoid || null;
    const rand = o.rand || null;
    const vis = new Uint8Array(N);
    const path = new Int16Array(n);
    const queue = new Int16Array(N);
    const seen = new Int32Array(N);
    let stamp = 0;
    const left = [0, 0, 0, 0];
    for (let c = 0; c < N; c++) if (open[c]) left[kind[c]]++;
    let nodes = 0;
    let capped = false;
    let count = 0;
    let first = null;
    const pairs = p.pairs && p.pairs.length ? p.pairs : null;
    const got = pairs ? pairs.map(() => -1) : null; // 受けとったのが、道の何番目か

    // len 番目の家を v にすると、おすそわけがだめになるか
    function spoils(v, len) {
      for (let i = 0; i < pairs.length; i++) {
        const q = pairs[i];
        if (got[i] < 0) {
          if (v === q.to) return true;
        } else if (!vis[q.to] && v !== q.to && got[i] + q.k - len < far(p, v, q.to)) return true;
        else if (!vis[q.to] && v === q.to && len - got[i] > q.k) return true;
      }
      return false;
    }
    function pickUp(v, at) {
      for (let i = 0; i < pairs.length; i++) if (pairs[i].from === v) got[i] = at;
    }

    function dead(head, len) {
      const d = len - 1;
      const slots = half - d; // 前半にあと何軒とどけられるか
      if (left[EARLY] > (slots > 0 ? slots : 0)) return true;
      if (slots > 0 && slots > left[NORMAL] + left[EARLY]) return true;
      const remain = n - len;
      const chatty = left[CHATTY] > 0;
      let ends = 0;
      for (let u = 0; u < N; u++) {
        if (vis[u] || !open[u]) continue;
        let inC = 0;
        let outC = 0;
        let inV = -1;
        let outV = -1;
        let toChatty = false;
        const b = u * 4;
        for (let k = 0; k < 4; k++) {
          const v = nb[b + k];
          if (v >= 0 && !vis[v]) {
            if (kind[v] === CHATTY) toChatty = true;
            else {
              outC++;
              outV = v;
            }
          }
          const w = nbIn[b + k];
          if (w >= 0 && (!vis[w] || w === head) && kind[w] !== CHATTY) {
            inC++;
            inV = w;
          }
        }
        if (inC === 0) return true;
        if (kind[u] === CHATTY) continue;
        if (outC === 0 || (inC === 1 && outC === 1 && inV === outV)) {
          // 通りぬけられない家は、さいごの家（長話の家があるなら、その1つ前）にしかなれない
          if (chatty && !toChatty) return true;
          if (++ends > 1) return true;
        }
      }
      // 残りの家が、いまの場所からひとつながりか
      stamp++;
      let qh = 0;
      let qt = 0;
      let reached = 0;
      queue[qt++] = head;
      seen[head] = stamp;
      while (qh < qt) {
        const u = queue[qh++];
        const b = u * 4;
        for (let k = 0; k < 4; k++) {
          const v = nb[b + k];
          if (v >= 0 && !vis[v] && seen[v] !== stamp) {
            seen[v] = stamp;
            reached++;
            if (kind[v] !== CHATTY) queue[qt++] = v;
          }
        }
      }
      return reached < remain;
    }

    const cand = new Int16Array(n * 4);
    const score = new Float32Array(n * 4);

    function rec(head, len, onAvoid) {
      if (len === n) {
        if (avoid && onAvoid) return false;
        count++;
        if (!first) first = Array.from(path);
        return count >= limit;
      }
      if (++nodes > cap) {
        capped = true;
        return true;
      }
      if (dead(head, len)) return false;
      const d = len - 1;
      const base = len * 4;
      let m = 0;
      for (let k = 0; k < 4; k++) {
        const v = nb[head * 4 + k];
        if (v < 0 || vis[v]) continue;
        const kd = kind[v];
        if (kd === CHATTY && len !== n - 1) continue;
        if (kd === ABSENT && d < half) continue;
        if (kd === EARLY && d >= half) continue;
        if (pairs && spoils(v, len)) continue;
        // 先に行ける家が少ないほうから試す
        let s = 0;
        for (let j = 0; j < 4; j++) {
          const w = nb[v * 4 + j];
          if (w >= 0 && !vis[w]) s++;
        }
        if (rand) s += rand() * 0.9;
        if (avoid && onAvoid && avoid[len] === v) s += 100;
        let i = m++;
        while (i > 0 && score[base + i - 1] > s) {
          cand[base + i] = cand[base + i - 1];
          score[base + i] = score[base + i - 1];
          i--;
        }
        cand[base + i] = v;
        score[base + i] = s;
      }
      for (let i = 0; i < m; i++) {
        const v = cand[base + i];
        vis[v] = 1;
        left[kind[v]]--;
        path[len] = v;
        if (pairs) pickUp(v, len);
        const stop = rec(v, len + 1, onAvoid && avoid !== null && avoid[len] === v);
        if (pairs) pickUp(v, -1);
        vis[v] = 0;
        left[kind[v]]++;
        if (stop) return true;
      }
      return false;
    }

    const prefix = o.prefix && o.prefix.length ? o.prefix : [p.start];
    let onAvoid = !!avoid;
    for (let i = 0; i < prefix.length; i++) {
      const c = prefix[i];
      vis[c] = 1;
      left[kind[c]]--;
      path[i] = c;
      if (avoid && avoid[i] !== c) onAvoid = false;
      if (pairs) pickUp(c, i);
    }
    if (pairs && isCold(p, prefix)) return { status: 'none', path: null, count: 0, nodes: 0, capped: false };
    rec(prefix[prefix.length - 1], prefix.length, onAvoid);
    work += nodes;
    if (capped) return { status: count > 0 ? 'found' : 'cap', path: first, count, nodes, capped: true };
    return { status: count > 0 ? 'found' : 'none', path: first, count, nodes, capped: false };
  }

  // ---- 遊ぶときの判定 ----

  // いまの道の先から to へ進めるか。{ ok } か { ok: false, why }
  // why: 'far' となりでない / 'hole' 空き地・町の外 / 'wall' へい / 'slope' 坂の逆向き /
  //      'visited' もう届けた / 'chatty' 長話はさいご / 'absent' まだ留守 / 'early' もう寝た /
  //      'cold' 持っていたものが冷めたので、先へ行かない / 'yet' まだ受けとっていないのに、待っている家へ
  function tryMove(p, path, to) {
    const g = graph(p);
    const head = path[path.length - 1];
    const N = p.cols * p.rows;
    if (to < 0 || to >= N) return { ok: false, why: 'hole' };
    const d = dirBetween(p, head, to);
    if (d < 0) return { ok: false, why: 'far' };
    const w = g.why[head * 4 + d];
    if (w === 1) return { ok: false, why: 'hole' };
    if (w === 2) return { ok: false, why: 'wall' };
    if (w === 3) return { ok: false, why: 'slope' };
    if (path.indexOf(to) >= 0) return { ok: false, why: 'visited' };
    if (p.pairs) {
      if (isCold(p, path)) return { ok: false, why: 'cold' };
      const i = p.pairs.findIndex((q) => q.to === to && path.indexOf(q.from) < 0);
      if (i >= 0) return { ok: false, why: 'yet', pair: i };
    }
    const delivered = path.length - 1;
    const kd = p.kind[to];
    if (kd === CHATTY && path.length !== p.n - 1) return { ok: false, why: 'chatty' };
    if (kd === ABSENT && delivered < p.half) return { ok: false, why: 'absent' };
    if (kd === EARLY && delivered >= p.half) return { ok: false, why: 'early' };
    return { ok: true };
  }

  // 見れば分かる行き止まりだけを知らせる（先まで読んだ答えは教えない）。
  // 返すもの: もう届けられない家のマスの一覧（なければ空）
  function stranded(p, path) {
    // 冷めたら、ふるえるのは待っている家だけ（先へは進めないので、ほかの家のことは言わない）
    if (isCold(p, path)) return carry(p, path).flatMap((c, i) => (c.state === 'cold' ? [p.pairs[i].to] : []));
    const g = graph(p);
    const N = p.cols * p.rows;
    const len = path.length;
    if (len >= p.n) return [];
    const vis = new Uint8Array(N);
    for (let i = 0; i < len; i++) vis[path[i]] = 1;
    const head = path[len - 1];
    const delivered = len - 1;
    const out = new Set();
    let chatty = -1;
    for (let c = 0; c < N; c++) if (p.open[c] && !vis[c] && p.kind[c] === CHATTY) chatty = c;
    // 早寝の家が寝てしまった
    for (let c = 0; c < N; c++) {
      if (p.open[c] && !vis[c] && p.kind[c] === EARLY && delivered >= p.half) out.add(c);
    }
    // いまの場所からたどれない家
    const seen = new Uint8Array(N);
    const queue = [head];
    seen[head] = 1;
    while (queue.length) {
      const u = queue.pop();
      for (let k = 0; k < 4; k++) {
        const v = g.nb[u * 4 + k];
        if (v >= 0 && !vis[v] && !seen[v]) {
          seen[v] = 1;
          if (p.kind[v] !== CHATTY || len === p.n - 1) queue.push(v);
        }
      }
    }
    for (let c = 0; c < N; c++) if (p.open[c] && !vis[c] && !seen[c]) out.add(c);
    // 通りぬけられない家が2つ以上ある（さいごになれるのは1軒だけ）
    const ends = [];
    for (let u = 0; u < N; u++) {
      if (vis[u] || !p.open[u] || u === chatty) continue;
      let inC = 0;
      let outC = 0;
      let inV = -1;
      let outV = -1;
      let toChatty = false;
      for (let k = 0; k < 4; k++) {
        const v = g.nb[u * 4 + k];
        if (v >= 0 && !vis[v]) {
          if (v === chatty) toChatty = true;
          else {
            outC++;
            outV = v;
          }
        }
        const w = g.nbIn[u * 4 + k];
        if (w >= 0 && (!vis[w] || w === head) && w !== chatty) {
          inC++;
          inV = w;
        }
      }
      if (inC === 0) out.add(u);
      else if (outC === 0 || (inC === 1 && outC === 1 && inV === outV)) {
        if (chatty >= 0 && !toChatty) out.add(u);
        else ends.push(u);
      }
    }
    if (ends.length > 1) for (const u of ends) out.add(u);
    return Array.from(out).sort((a, b) => a - b);
  }

  function solved(p, path) {
    return path.length === p.n && !isCold(p, path);
  }

  // ヒント。いまの道のままで回れるなら次の1軒、回れないなら「どこまで戻せば回れるか」。
  // 返すもの: { type: 'next', cell } | { type: 'back', keep }（keep = 残す道の長さ）
  function hint(p, path, cap) {
    const c = cap || 60000;
    let lo = 0;
    while (lo < path.length && lo < p.solution.length && path[lo] === p.solution[lo]) lo++;
    let next = lo < p.solution.length ? p.solution[lo] : -1;
    let hi = path.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      const res = search(p, { prefix: path.slice(0, mid), cap: c });
      if (res.status === 'found') {
        lo = mid;
        next = res.path[mid];
      } else hi = mid - 1;
    }
    if (lo === path.length) return { type: 'next', cell: next };
    return { type: 'back', keep: lo };
  }

  // ---- 町をつくる ----

  function emptyPuzzle(cols, rows) {
    const N = cols * rows;
    return {
      cols,
      rows,
      open: new Array(N).fill(1),
      kind: new Array(N).fill(NORMAL),
      wallR: new Array(N).fill(0),
      wallD: new Array(N).fill(0),
      oneR: new Array(N).fill(0),
      oneD: new Array(N).fill(0),
      start: 0,
      n: N,
      half: Math.ceil((N - 1) / 2),
      solution: [],
      unique: false,
      effort: 0,
      extra: 0,
      rules: [],
    };
  }

  // 空き地を置く。残りがひとつながりで、市松の色の数の差が1以下（でないと回れない）
  function carve(p, holes, r) {
    const N = p.cols * p.rows;
    for (let t = 0; t < 40; t++) {
      const open = new Array(N).fill(1);
      let placed = 0;
      let guard = 0;
      while (placed < holes && guard++ < 200) {
        const c = Math.floor(r() * N);
        if (!open[c]) continue;
        open[c] = 0;
        placed++;
        // ときどき、となりも空き地にして広い空き地にする
        if (placed < holes && r() < 0.45) {
          const d = Math.floor(r() * 4);
          const rr = Math.floor(c / p.cols) + DR[d];
          const cc = (c % p.cols) + DC[d];
          if (rr >= 0 && cc >= 0 && rr < p.rows && cc < p.cols && open[rr * p.cols + cc]) {
            open[rr * p.cols + cc] = 0;
            placed++;
          }
        }
      }
      let black = 0;
      let white = 0;
      let firstOpen = -1;
      for (let c = 0; c < N; c++) {
        if (!open[c]) continue;
        if (firstOpen < 0) firstOpen = c;
        if ((Math.floor(c / p.cols) + (c % p.cols)) & 1) black++;
        else white++;
      }
      if (Math.abs(black - white) > 1) continue;
      // ひとつながりか。となりが1軒しかない家は2つまで（出発とさいごにしかなれない）
      const seen = new Uint8Array(N);
      const stack = [firstOpen];
      seen[firstOpen] = 1;
      let cnt = 1;
      let tips = 0;
      while (stack.length) {
        const u = stack.pop();
        let deg = 0;
        for (let d = 0; d < 4; d++) {
          const rr = Math.floor(u / p.cols) + DR[d];
          const cc = (u % p.cols) + DC[d];
          if (rr < 0 || cc < 0 || rr >= p.rows || cc >= p.cols) continue;
          const v = rr * p.cols + cc;
          if (!open[v]) continue;
          deg++;
          if (!seen[v]) {
            seen[v] = 1;
            cnt++;
            stack.push(v);
          }
        }
        if (deg <= 1) tips++;
      }
      if (cnt !== black + white || tips > 1) continue;
      p.open = open;
      p.n = cnt;
      p.half = Math.ceil((cnt - 1) / 2);
      CACHE.delete(p);
      return true;
    }
    return false;
  }

  // 全部の家を通る道を1本、でたらめに作る
  function randomPath(p, r) {
    const N = p.cols * p.rows;
    const opens = [];
    for (let c = 0; c < N; c++) if (p.open[c]) opens.push(c);
    let black = 0;
    for (const c of opens) if ((Math.floor(c / p.cols) + (c % p.cols)) & 1) black++;
    const white = opens.length - black;
    let path = null;
    for (let t = 0; t < 12 && !path; t++) {
      let s = pick(r, opens);
      const isBlack = (Math.floor(s / p.cols) + (s % p.cols)) & 1;
      if (black !== white && (black > white) !== !!isBlack) continue; // 数の多い色から出ないと回れない
      p.start = s;
      CACHE.delete(p);
      const res = search(p, { cap: 4000, rand: r });
      if (res.status === 'found') path = res.path;
    }
    if (!path) return null;
    // 端をつなぎかえて、道をよくまぜる（つなぎかえても、全部を通る道のまま）
    const n = path.length;
    const pos = new Int16Array(N).fill(-1);
    for (let i = 0; i < n; i++) pos[path[i]] = i;
    const steps = n * 12;
    for (let s = 0; s < steps; s++) {
      const atEnd = r() < 0.5;
      const tip = atEnd ? path[n - 1] : path[0];
      const d = Math.floor(r() * 4);
      const rr = Math.floor(tip / p.cols) + DR[d];
      const cc = (tip % p.cols) + DC[d];
      if (rr < 0 || cc < 0 || rr >= p.rows || cc >= p.cols) continue;
      const x = rr * p.cols + cc;
      if (!p.open[x]) continue;
      const i = pos[x];
      if (atEnd) {
        if (i === n - 2) continue;
        for (let a = i + 1, b = n - 1; a < b; a++, b--) {
          const tmp = path[a];
          path[a] = path[b];
          path[b] = tmp;
          pos[path[a]] = a;
          pos[path[b]] = b;
        }
      } else {
        if (i === 1) continue;
        for (let a = 0, b = i - 1; a < b; a++, b--) {
          const tmp = path[a];
          path[a] = path[b];
          path[b] = tmp;
          pos[path[a]] = a;
          pos[path[b]] = b;
        }
      }
    }
    return path;
  }

  // 答えとちがう回り方をさがし、それをつぶす決まりを足していく
  function constrain(p, spec, r) {
    const sol = p.solution;
    const n = p.n;
    const N = p.cols * p.rows;
    const solIdx = new Int16Array(N).fill(-1);
    for (let i = 0; i < n; i++) solIdx[sol[i]] = i;
    const quota = {
      wall: spec.walls || 0,
      slope: spec.slopes || 0,
      absent: spec.absent || 0,
      early: spec.early || 0,
      chatty: spec.chatty ? 1 : 0,
    };
    const used = { wall: 0, slope: 0, absent: 0, early: 0, chatty: 0 };
    const maxRounds = spec.rounds === undefined ? 80 : spec.rounds;
    const cap = spec.cap || 2000;
    p.unique = false;
    const end = sol[n - 1];

    function setWall(a, b) {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      if (hi - lo === 1) p.wallR[lo] = 1;
      else p.wallD[lo] = 1;
    }
    function setSlope(a, b) {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const v = a < b ? 1 : 2;
      if (hi - lo === 1) p.oneR[lo] = v;
      else p.oneD[lo] = v;
    }
    function hasSlope(a, b) {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      return hi - lo === 1 ? p.oneR[lo] : p.oneD[lo];
    }
    function add(type, a, b) {
      if (type === 'chatty') p.kind[end] = CHATTY;
      else if (type === 'absent') p.kind[a] = ABSENT;
      else if (type === 'early') p.kind[a] = EARLY;
      else if (type === 'slope') setSlope(a, b);
      else setWall(a, b);
      used[type]++;
      CACHE.delete(p);
    }

    // へいを足せる場所（答えの道が通っていない、となりどうしの間）
    function freeEdges() {
      const edges = [];
      for (let c = 0; c < N; c++) {
        if (!p.open[c]) continue;
        for (const d of [1, 2]) {
          const rr = Math.floor(c / p.cols) + DR[d];
          const cc = (c % p.cols) + DC[d];
          if (rr >= p.rows || cc >= p.cols) continue;
          const v = rr * p.cols + cc;
          if (!p.open[v] || Math.abs(solIdx[c] - solIdx[v]) === 1) continue;
          if (d === 1 ? p.wallR[c] : p.wallD[c]) continue;
          edges.push([c, v]);
        }
      }
      return edges;
    }

    for (let round = 0; round < maxRounds; round++) {
      const res = search(p, { cap, avoid: sol });
      if (res.status === 'none') {
        p.unique = true;
        break;
      }
      if (res.status === 'cap') {
        // 調べきれないほど広いときは、へいを1つ足してせまくする
        const edges = freeEdges();
        if (!edges.length || used.wall >= quota.wall) break;
        const e = pick(r, edges);
        add('wall', e[0], e[1]);
        continue;
      }
      const alt = res.path;
      const options = [];
      if (used.chatty < quota.chatty && alt[n - 1] !== end) options.push(['chatty', end, -1, 6]);
      if (used.absent < quota.absent || used.early < quota.early) {
        for (let i = 1; i < n; i++) {
          const c = alt[i];
          const si = solIdx[c];
          if (p.kind[c] !== NORMAL || c === end) continue;
          if (used.absent < quota.absent && si > p.half && i <= p.half) options.push(['absent', c, -1, 2]);
          if (used.early < quota.early && si <= p.half && i > p.half) options.push(['early', c, -1, 2]);
        }
      }
      for (let i = 0; i < n - 1; i++) {
        const a = alt[i];
        const b = alt[i + 1];
        if (solIdx[b] === solIdx[a] + 1) continue; // 答えと同じ向きに通っている
        if (solIdx[a] === solIdx[b] + 1) {
          // 答えの道を逆向きに通っている → 坂でつぶせる
          if (used.slope < quota.slope && !hasSlope(a, b)) options.push(['slope', b, a, 3]);
        } else if (used.wall < quota.wall) options.push(['wall', a, b, 1]);
      }
      if (!options.length) break;
      // 家の決まりと坂を先に使い、足りないぶんをへいでうめる
      let total = 0;
      for (const o of options) total += o[3];
      let x = r() * total;
      let chosen = options[options.length - 1];
      for (const o of options) {
        x -= o[3];
        if (x < 0) {
          chosen = o;
          break;
        }
      }
      add(chosen[0], chosen[1], chosen[2]);
    }

    // この町で見せたい決まりが1つも入らなかったら、答えに合う場所に1つ置く
    const must = spec.must || [];
    for (const type of must) {
      if (used[type] > 0) continue;
      if (type === 'chatty') add('chatty');
      else if (type === 'absent' || type === 'early') {
        const cells = [];
        for (let i = 1; i < n - 1; i++) {
          if (p.kind[sol[i]] !== NORMAL) continue;
          if (type === 'absent' ? i > p.half : i <= p.half) cells.push(sol[i]);
        }
        if (cells.length) add(type, pick(r, cells));
      } else if (type === 'slope') {
        const i = Math.floor(r() * (n - 1));
        if (!hasSlope(sol[i], sol[i + 1])) add('slope', sol[i], sol[i + 1]);
      } else if (type === 'wall') {
        const edges = freeEdges();
        if (edges.length) {
          const e = pick(r, edges);
          add('wall', e[0], e[1]);
        }
      }
    }

    // むずかしすぎるときは、手がかりのへいを足す。
    // 目安は「先の少ない家から、でたらめに試したとき、むだに歩く数」（5回の真ん中）
    p.effort = 0;
    if (spec.ease) {
      const maxExtra = Math.floor(n / 2);
      for (let extra = 0; ; extra++) {
        const runs = [];
        for (let i = 0; i < 5; i++) {
          const res = search(p, { rand: r, cap: spec.ease * 3 + n });
          runs.push(res.capped ? 1e9 : res.nodes - (n - 1));
        }
        runs.sort((a, b) => a - b);
        p.effort = runs[2];
        if (p.effort <= spec.ease || extra >= maxExtra) break;
        const edges = freeEdges();
        if (!edges.length) break;
        const e = pick(r, edges);
        add('wall', e[0], e[1]);
        p.extra = extra + 1;
      }
    }
    p.rules = ['wall', 'chatty', 'slope', 'absent', 'early'].filter((t) => used[t] > 0);
    p.counts = used;
    CACHE.delete(p);
  }

  const WORK_LIMIT = 12000;

  // spec: { cols, rows, holes, walls, slopes, absent, early, chatty, rounds, must, unique, tries, ease, min }
  //   ease: むずかしさの上限（これをこえたら、手がかりのへいを足す）
  //   min: むずかしさの下限（これより下なら、tries 回まで作り直して、いちばん近いものを出す）
  function generate(spec, seed) {
    const tries = spec.tries || 1;
    const min = spec.min || 0;
    let best = null;
    let bestScore = -1;
    let made = 0;
    work = 0;
    for (let attempt = 0; attempt < 40 && made < tries; attempt++) {
      // 手間がかかりすぎたら、作り直しはやめて、いまあるものを出す（遅い端末で待たせない）
      if (best && work > WORK_LIMIT) break;
      const r = rng((seed + Math.imul(attempt, 0x9e3779b1)) >>> 0);
      const p = emptyPuzzle(spec.cols, spec.rows);
      if (spec.holes && !carve(p, spec.holes, r)) continue;
      const path = randomPath(p, r);
      if (!path) continue;
      p.solution = path;
      p.start = path[0];
      CACHE.delete(p);
      constrain(p, spec, r);
      made++;
      const okUnique = !spec.unique || p.unique;
      const score = (okUnique ? 100000 : 0) + Math.min(p.effort, min);
      if (score > bestScore) {
        best = p;
        bestScore = score;
      }
      if (okUnique && p.effort >= min) break;
    }
    if (!best) {
      // ここには来ないはずだが、念のため: 空き地なしのへびの道
      const p = emptyPuzzle(spec.cols, spec.rows);
      const path = [];
      for (let rr = 0; rr < p.rows; rr++) {
        for (let cc = 0; cc < p.cols; cc++) path.push(rr * p.cols + (rr % 2 ? p.cols - 1 - cc : cc));
      }
      p.solution = path;
      p.start = path[0];
      best = p;
    }
    best.seed = seed >>> 0;
    best.work = work;
    return best;
  }

  // ---- むずかしさの段階 ----

  // どんどん遊ぶ: レベルごとの町の決まり。新しい決まりは1つずつ出てくる。
  function levelSpec(level) {
    const L = Math.max(1, Math.floor(level));
    const U = { unique: true, tries: 3 };
    const T = [
      null,
      { cols: 3, rows: 3, rounds: 0 },
      { cols: 4, rows: 4, rounds: 0, ease: 6 },
      { cols: 4, rows: 4, holes: 1, rounds: 0, ease: 6 },
      { cols: 4, rows: 4, walls: 3, rounds: 3, must: ['wall'], intro: 'wall', ease: 8 },
      { cols: 4, rows: 5, walls: 5, rounds: 5, must: ['wall'], ease: 12 },
      { cols: 5, rows: 5, walls: 12, ...U, ease: 18 },
      { cols: 5, rows: 5, chatty: true, walls: 12, ...U, must: ['chatty'], intro: 'chatty', ease: 18 },
      { cols: 5, rows: 5, holes: 1, chatty: true, walls: 12, ...U, ease: 28, min: 5 },
      { cols: 5, rows: 6, chatty: true, walls: 14, ...U, ease: 35, min: 7 },
      { cols: 5, rows: 5, slopes: 3, walls: 12, ...U, must: ['slope'], intro: 'slope', ease: 22 },
      { cols: 5, rows: 6, holes: 2, slopes: 3, chatty: true, walls: 14, ...U, ease: 40, min: 8 },
      { cols: 6, rows: 6, slopes: 4, walls: 18, ...U, ease: 50, min: 10 },
      { cols: 6, rows: 6, holes: 2, chatty: true, slopes: 3, walls: 18, ...U, ease: 60, min: 12 },
      { cols: 5, rows: 5, absent: 2, walls: 12, ...U, must: ['absent'], intro: 'absent', ease: 22 },
      { cols: 5, rows: 6, absent: 3, chatty: true, walls: 14, ...U, ease: 45, min: 9 },
      { cols: 6, rows: 6, holes: 2, absent: 3, slopes: 2, walls: 18, ...U, ease: 60, min: 12 },
      { cols: 6, rows: 6, absent: 2, chatty: true, walls: 18, ...U, ease: 70, min: 14 },
      { cols: 5, rows: 5, early: 2, absent: 1, walls: 12, ...U, must: ['early'], intro: 'early', ease: 25 },
      { cols: 6, rows: 6, early: 2, absent: 2, chatty: true, walls: 18, ...U, ease: 70, min: 14 },
      { cols: 6, rows: 6, holes: 3, early: 2, absent: 2, slopes: 3, walls: 18, ...U, ease: 80, min: 16 },
      { cols: 6, rows: 7, early: 2, absent: 2, slopes: 2, chatty: true, walls: 22, ...U, ease: 95, min: 19 },
      { cols: 6, rows: 7, holes: 2, early: 3, absent: 3, slopes: 3, walls: 22, ...U, ease: 110, min: 22 },
      { cols: 7, rows: 7, early: 2, absent: 2, slopes: 3, chatty: true, walls: 26, ...U, ease: 120, min: 24 },
      { cols: 7, rows: 7, holes: 3, early: 3, absent: 3, slopes: 3, chatty: true, walls: 26, ...U, ease: 140, min: 28 },
    ];
    if (L < T.length) return Object.assign({ level: L }, T[L]);
    // その先は、大きい町がいろいろな組み合わせで出る。少しずつ手がかりが減る
    const r = rng(hashSeed('kairanban-spec-' + L));
    const sizes = [
      [6, 6],
      [6, 7],
      [7, 7],
      [7, 7],
      [6, 7],
    ];
    const size = sizes[Math.floor(r() * sizes.length)];
    const cells = size[0] * size[1];
    return {
      level: L,
      cols: size[0],
      rows: size[1],
      holes: Math.floor(r() * 5),
      chatty: r() < 0.6,
      slopes: Math.floor(r() * 4),
      absent: Math.floor(r() * 4),
      early: Math.floor(r() * 4),
      walls: Math.floor(cells * 0.55),
      unique: true,
      tries: 3,
      ease: Math.min(240, Math.round(cells * 2.4 + (L - 25) * 4)),
      min: Math.round(cells * 0.6),
    };
  }

  function levelSeed(level) {
    return hashSeed('kairanban-level-' + level);
  }

  // n = 同じレベルの何問目か（0 はいつもの町。1 から先は、同じむずかしさの別の町）
  function levelPuzzle(level, n) {
    const spec = levelSpec(level);
    const p = generate(spec, n ? hashSeed('kairanban-level-' + level + '-' + n) : levelSeed(level));
    p.intro = (!n && spec.intro) || null;
    return p;
  }

  // 今日の問題: 3つの町（1丁目・2丁目・3丁目）。日付が同じなら、だれでも同じ町。
  function dailySpecs(ymd) {
    const r = rng(hashSeed('kairanban-daily-' + ymd));
    const extra = ['slope', 'absent', 'early'];
    const a = pick(r, extra);
    const b = pick(
      r,
      extra.filter((x) => x !== a),
    );
    const q = (type, list, k) => (list.includes(type) ? k : 0);
    const one = [a];
    const two = [a, b];
    return [
      {
        cols: 5,
        rows: 5,
        holes: r() < 0.5 ? 1 : 0,
        chatty: r() < 0.5,
        slopes: q('slope', one, 2),
        absent: q('absent', one, 2),
        early: q('early', one, 2),
        walls: 12,
        unique: true,
        tries: 3,
        ease: 25,
        min: 4,
      },
      {
        cols: 6,
        rows: 6,
        holes: Math.floor(r() * 3),
        chatty: true,
        slopes: q('slope', two, 2),
        absent: q('absent', two, 2),
        early: q('early', two, 2),
        walls: 18,
        unique: true,
        tries: 3,
        ease: 60,
        min: 15,
      },
      {
        cols: r() < 0.5 ? 6 : 7,
        rows: 7,
        holes: 1 + Math.floor(r() * 3),
        chatty: r() < 0.7,
        slopes: 3,
        absent: 2 + Math.floor(r() * 2),
        early: 2 + Math.floor(r() * 2),
        walls: 26,
        unique: true,
        tries: 4,
        ease: 120,
        min: 40,
      },
    ];
  }

  function dailyPuzzles(ymd) {
    return dailySpecs(ymd).map((spec, i) => generate(spec, hashSeed('kairanban-daily-' + ymd + '-' + i)));
  }

  // ---- おすそわけの日の町 ----

  const FOODS = ['oden', 'imo'];

  // レベルごとの町。ふた組（両手がふさがる）は Lv.5 から
  function osuSpec(level) {
    const L = Math.max(1, Math.floor(level));
    const T = [
      null,
      { cols: 4, rows: 4, pairs: 1, walls: 8, ease: 12 },
      { cols: 4, rows: 5, pairs: 1, walls: 10, ease: 18 },
      { cols: 5, rows: 5, pairs: 1, walls: 12, ease: 24 },
      { cols: 5, rows: 5, holes: 1, pairs: 1, walls: 12, ease: 30 },
      { cols: 5, rows: 5, pairs: 2, walls: 12, ease: 24 },
      { cols: 5, rows: 5, holes: 1, pairs: 2, walls: 12, ease: 32 },
      { cols: 5, rows: 6, pairs: 2, walls: 14, ease: 40 },
      { cols: 5, rows: 6, pairs: 2, chatty: true, walls: 14, ease: 45 },
      { cols: 6, rows: 6, pairs: 2, walls: 18, ease: 55 },
    ];
    if (L < T.length) return Object.assign({ level: L }, T[L]);
    const r = rng(hashSeed('kairanban-osu-spec-' + L));
    return {
      level: L,
      cols: r() < 0.5 ? 5 : 6,
      rows: 6,
      holes: Math.floor(r() * 3),
      pairs: 2,
      chatty: r() < 0.5,
      slopes: Math.floor(r() * 3),
      walls: 18,
      ease: Math.min(140, 55 + (L - 9) * 6),
    };
  }

  // 答えの道から、受けとる家（i番目）と待つ家（j番目）を選ぶ。k = j - i（ぎりぎり）。
  // まっすぐ行けば着くより遠回りになる組を先に。ふた組のときは、持っている間が重なるようにする
  function choosePairs(p, count, lastTaken, r) {
    const sol = p.solution;
    const last = lastTaken ? p.n - 1 : p.n;
    const some = [];
    for (let i = 1; i < last; i++) {
      for (let j = i + 3; j < Math.min(last, i + 7); j++) {
        // ひと回り寄り道できるだけの余りがある組を、多めに
        const spare = j - i - far(p, sol[i], sol[j]);
        some.push({ i, j, w: spare >= 2 ? 4 : 1 });
      }
    }
    const take = (list) => {
      let x = r() * list.reduce((a, o) => a + o.w, 0);
      for (const o of list) if ((x -= o.w) < 0) return o;
      return list[list.length - 1];
    };
    if (!some.length) return null;
    const one = take(some);
    const chosen = [one];
    if (count > 1) {
      const rest = some.filter((o) => {
        if (o.i === one.i || o.i === one.j || o.j === one.i || o.j === one.j) return false;
        return Math.max(o.i, one.i) < Math.min(o.j, one.j);
      });
      if (!rest.length) return null;
      chosen.push(take(rest));
      chosen.sort((a, b) => a.i - b.i);
    }
    return chosen.map((o, n) => ({ food: FOODS[n], from: sol[o.i], to: sol[o.j], k: o.j - o.i }));
  }

  /** その町の回り方を、limit 個まで数える。pairs を渡すと、その組だけを決まりにする */
  function routes(p, limit, pairs, cap) {
    const q = Object.assign({}, p, { pairs: pairs === undefined ? p.pairs : pairs });
    return search(q, { limit, cap: cap || 6000 }).count;
  }

  // 決まりが効く町を選ぶ: 回り方が1とおりになるまでへいを足したあと、
  // 「おすそわけがなかったら何とおりあるか」が多いものほどよい。どの組も要るものにする
  function osuGenerate(spec, seed) {
    let best = null;
    let bestScore = -1;
    work = 0;
    for (let attempt = 0; attempt < 30; attempt++) {
      if (best && (bestScore >= 1000 || work > WORK_LIMIT * 5)) break;
      const r = rng((seed + Math.imul(attempt, 0x9e3779b1)) >>> 0);
      const p = emptyPuzzle(spec.cols, spec.rows);
      if (spec.holes && !carve(p, spec.holes, r)) continue;
      const path = randomPath(p, r);
      if (!path) continue;
      p.solution = path;
      p.start = path[0];
      p.pairs = choosePairs(p, spec.pairs, spec.chatty, r);
      if (!p.pairs) continue;
      CACHE.delete(p);
      constrain(p, Object.assign({ unique: true }, spec), r);
      const without = routes(p, 12, null);
      // ふた組: 片方をなくしても、回り方がふえること
      const both = p.pairs.length < 2 || p.pairs.every((x, i) => routes(p, 2, [p.pairs[1 - i]]) > 1);
      // 1000 以上 = 文句なし（なければ4とおり以上、答えは1とおり、どちらの組も要る）
      const score = without + (p.unique ? 100 : 0) + (both ? 50 : 0) + (p.unique && both && without >= 4 ? 1000 : 0);
      if (score > bestScore) {
        best = p;
        bestScore = score;
      }
    }
    if (!best) {
      // ここには来ないはずだが、念のため: 小さな町の答えで
      best = generate({ cols: spec.cols, rows: spec.rows }, seed);
      best.pairs = choosePairs(best, 1, false, rng(seed));
    }
    best.seed = seed >>> 0;
    best.work = work;
    return best;
  }

  // n = 同じレベルの何問目か
  function osuPuzzle(level, n) {
    return osuGenerate(osuSpec(level), hashSeed('kairanban-osu-' + level + (n ? '-' + n : '')));
  }

  const api = {
    carry,
    routes,
    osuSpec,
    osuGenerate,
    osuPuzzle,
    NORMAL,
    CHATTY,
    ABSENT,
    EARLY,
    rng,
    hashSeed,
    compile,
    dirBetween,
    search,
    tryMove,
    stranded,
    solved,
    hint,
    generate,
    levelSpec,
    levelSeed,
    levelPuzzle,
    dailySpecs,
    dailyPuzzles,
  };
  root.KairanLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
