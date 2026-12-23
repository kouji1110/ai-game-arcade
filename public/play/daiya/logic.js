// ダイヤ: 問題づくり・答えの数え方・乗りかえの判定。画面とは別のファイル（Node でも読める）。
// 時刻は「7:00 からの分」（0〜60）。同じ種なら、どの端末でも同じ問題になる（整数の計算だけを使う）。
(function (root) {
  'use strict';

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash32(n) {
    n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
    n ^= n >>> 13;
    n = Math.imul(n, 0xc2b2ae35);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function shuffled(list, rnd) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  const ri = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));

  // ---------- 駅と線 ----------
  const STATION_NAMES = [
    '本町', '川口', '港', '学校前', '市場', '丘の上', '駅前', '北町', '公園', '橋本', '西口', '東口',
    '城下', '桜台', '浜辺', '三叉路', '病院前', '図書館', '郵便局', '古道',
  ];
  // 白地でも暗い地でも読める、はっきり違う色（青・赤・緑・紫・橙）
  const LINES = [
    { name: '青線', color: '#2f6bff', dark: '#7da2ff' },
    { name: '赤線', color: '#e5342a', dark: '#ff7a70' },
    { name: '緑線', color: '#13955a', dark: '#3fd18d' },
    { name: '紫線', color: '#8b4dff', dark: '#b794ff' },
    { name: '橙線', color: '#e8780a', dark: '#ffa545' },
  ];
  const SPAN = 60; // 7:00〜8:00
  const RANGE = 30; // 動かせる発車時刻は 7:00〜7:30
  const TIERS = [
    { S: 4, L: 2, deadline: false }, // 0
    { S: 4, L: 3, deadline: false },
    { S: 5, L: 3, deadline: false },
    { S: 5, L: 4, deadline: true },
    { S: 6, L: 4, deadline: true },
    { S: 6, L: 5, deadline: true },
    { S: 7, L: 5, deadline: true },
  ];
  const MAX_TIER = TIERS.length - 1;

  /** 線 k が駅 st に着く（発車する）時刻。stops は { st, off }、start は発車時刻。通らなければ -1。 */
  function timeAt(line, start, st) {
    for (let i = 0; i < line.stops.length; i++) if (line.stops[i].st === st) return start + line.stops[i].off;
    return -1;
  }
  /** 時刻 m に、電車がどこにいるか。at は駅の番号（駅のあいだなら小数）、out は走っているか。 */
  function whereAt(line, start, m) {
    const s = line.stops;
    const t = m - start;
    if (t <= 0) return { at: s[0].st, out: false };
    for (let i = 1; i < s.length; i++) {
      if (t <= s[i].off) return { at: s[i - 1].st + ((s[i].st - s[i - 1].st) * (t - s[i - 1].off)) / (s[i].off - s[i - 1].off), out: true };
    }
    return { at: s[s.length - 1].st, out: false };
  }
  const lineEnd = (line, start) => start + line.stops[line.stops.length - 1].off;

  /** 乗りかえ t = { a, b, st, min, max } は、b が st を出る時刻 − a が st に着く時刻 が min〜max のとき満たされる。 */
  function transferGap(p, t, starts) {
    return timeAt(p.lines[t.b], starts[t.b], t.st) - timeAt(p.lines[t.a], starts[t.a], t.st);
  }
  function transferOk(p, t, starts) {
    const g = transferGap(p, t, starts);
    return g >= t.min && g <= t.max;
  }
  function deadlineOk(p, d, starts) {
    return lineEnd(p.lines[d.line], starts[d.line]) <= d.t;
  }
  /** まだ満たされていない条件の数（乗りかえ + 到着時刻）。 */
  function unmet(p, starts) {
    let n = 0;
    p.transfers.forEach((t) => {
      if (!transferOk(p, t, starts)) n++;
    });
    p.deadlines.forEach((d) => {
      if (!deadlineOk(p, d, starts)) n++;
    });
    return n;
  }

  /** 答えの数を数える（limit に達したら止める）。線 0 は動かさない。 */
  function countSolutions(p, limit, extra) {
    const n = p.lines.length;
    const transfers = extra ? p.transfers.concat(extra.transfers || []) : p.transfers;
    const deadlines = extra ? p.deadlines.concat(extra.deadlines || []) : p.deadlines;
    const byLast = [];
    const dlBy = [];
    for (let i = 0; i < n; i++) {
      byLast.push([]);
      dlBy.push([]);
    }
    transfers.forEach((t) => byLast[Math.max(t.a, t.b)].push(t));
    deadlines.forEach((d) => dlBy[d.line].push(d));
    const starts = new Array(n).fill(0);
    let found = 0;
    const view = { lines: p.lines };
    function rec(k) {
      if (found >= limit) return;
      if (k === n) {
        found++;
        return;
      }
      const lo = k === 0 ? p.fixed : 0;
      const hi = k === 0 ? p.fixed : RANGE;
      for (let s = lo; s <= hi && found < limit; s++) {
        starts[k] = s;
        let ok = true;
        for (const d of dlBy[k]) if (lineEnd(p.lines[k], s) > d.t) ok = false;
        if (ok) for (const t of byLast[k]) if (!transferOk(view, t, starts)) ok = false;
        if (ok) rec(k + 1);
      }
    }
    rec(0);
    return found;
  }
  /** すべての答え（上限つき）。つくるときに、足す条件を選ぶのに使う。 */
  function listSolutions(p, cap) {
    const n = p.lines.length;
    const out = [];
    const starts = new Array(n).fill(0);
    const byLast = [];
    for (let i = 0; i < n; i++) byLast.push([]);
    p.transfers.forEach((t) => byLast[Math.max(t.a, t.b)].push(t));
    const dl = p.deadlines;
    const view = { lines: p.lines };
    function rec(k) {
      if (out.length > cap) return;
      if (k === n) {
        out.push(starts.slice());
        return;
      }
      const lo = k === 0 ? p.fixed : 0;
      const hi = k === 0 ? p.fixed : RANGE;
      for (let s = lo; s <= hi; s++) {
        starts[k] = s;
        let ok = true;
        for (const d of dl) if (d.line === k && lineEnd(p.lines[k], s) > d.t) ok = false;
        if (ok) for (const t of byLast[k]) if (!transferOk(view, t, starts)) ok = false;
        if (ok) rec(k + 1);
      }
    }
    rec(0);
    return out;
  }

  // ---------- 問題をつくる ----------
  function makeLines(rnd, tier, names) {
    const { S, L } = TIERS[tier];
    for (let tries = 0; tries < 200; tries++) {
      const lines = [];
      let bad = false;
      for (let k = 0; k < L; k++) {
        const len = ri(rnd, 3, Math.min(S, tier <= 1 ? 4 : 5 + (tier > 3 ? 1 : 0)));
        const idx = shuffled(Array.from({ length: S }, (_, i) => i), rnd).slice(0, len).sort((x, y) => x - y);
        if (rnd() < 0.5) idx.reverse();
        let off = 0;
        const stops = idx.map((st, i) => {
          if (i > 0) off += Math.abs(st - idx[i - 1]) * ri(rnd, 2, 4);
          return { st, off };
        });
        if (off > 26) bad = true;
        lines.push({ name: LINES[k].name, stops });
      }
      if (bad) continue;
      // 線どうしが、つながっていること（乗りかえできる駅がある）
      const seen = [true];
      let grew = true;
      while (grew) {
        grew = false;
        for (let a = 0; a < L; a++)
          for (let b = 0; b < L; b++) {
            if (seen[a] && !seen[b] && lines[a].stops.some((x) => lines[b].stops.some((y) => y.st === x.st))) {
              seen[b] = true;
              grew = true;
            }
          }
      }
      if (seen.filter(Boolean).length === L) return lines;
    }
    return null;
  }

  /** 答え sol のもとで成り立つ乗りかえの候補（窓の幅いろいろ）。 */
  function candidates(p, sol, rnd, tier) {
    const out = [];
    const WIN = [[0, 0], [1, 1], [0, 2], [2, 0], [1, 2], [2, 1], [2, 2], [1, 3], [3, 1]];
    const n = p.lines.length;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        if (a === b) continue;
        const bs = p.lines[b].stops;
        // a の始発駅では「着く」ことがなく、b の終点からは「出る」ことがないので、そこでは乗りかえにしない
        for (const sa of p.lines[a].stops.slice(1)) {
          if (sa.st === bs[bs.length - 1].st) continue;
          const tb = timeAt(p.lines[b], sol[b], sa.st);
          if (tb < 0) continue;
          const g = tb - (sol[a] + sa.off);
          if (g < 1 || g > 9) continue;
          for (const w of WIN) {
            const min = Math.max(1, g - w[0]);
            out.push({ kind: 't', c: { a, b, st: sa.st, min, max: g + w[1] }, width: g + w[1] - min });
          }
        }
      }
    if (TIERS[tier].deadline) {
      for (let k = 1; k < n; k++) {
        const e = lineEnd(p.lines[k], sol[k]);
        for (let d = 0; d <= 3; d++) if (e + d <= SPAN) out.push({ kind: 'd', c: { line: k, t: e + d }, width: 2 + d });
      }
    }
    return shuffled(out, rnd);
  }

  function build(seed, tier) {
    const rnd = mulberry32(hash32(seed * 31 + tier * 7 + 1));
    const stNames = shuffled(STATION_NAMES, rnd).slice(0, TIERS[tier].S);
    const lines = makeLines(rnd, tier, stNames);
    if (!lines) return null;
    const n = lines.length;
    const sol = lines.map((l, k) => (k === 0 ? ri(rnd, 4, 22) : ri(rnd, 0, RANGE)));
    const p = { lines, fixed: sol[0], transfers: [], deadlines: [], stations: stNames, tier };
    const cands = candidates(p, sol, rnd, tier);
    const hasT = (c) => p.transfers.some((t) => t.a === c.a && t.b === c.b && t.st === c.st) || p.transfers.some((t) => t.a === c.b && t.b === c.a && t.st === c.st);
    // まず、どの線も前の線のどれかと乗りかえでつなぐ
    for (let k = 1; k < n; k++) {
      const opts = cands.filter((x) => x.kind === 't' && x.c.width !== 0 && Math.max(x.c.a, x.c.b) === k && Math.min(x.c.a, x.c.b) < k && x.width >= 2 && x.width <= 4);
      if (!opts.length) return null;
      p.transfers.push(opts[0].c);
    }
    let sols = listSolutions(p, 4000);
    let guard = 0;
    while (sols.length !== 1 && guard++ < 40) {
      if (sols.length > 4000) {
        // 答えが多すぎるときは、乗りかえをひとつ足してから数えなおす
        const x = cands.find((c) => c.kind === 't' && !hasT(c.c) && c.width <= 3);
        if (!x) return null;
        p.transfers.push(x.c);
        sols = listSolutions(p, 4000);
        continue;
      }
      // いちばん答えを減らす条件を選ぶ（同じなら幅の広いほう＝やさしいほう）
      let best = null;
      let bestLeft = sols.length;
      const sample = cands.slice(guard * 7 % cands.length).concat(cands).slice(0, 36);
      for (const x of sample) {
        if (x.kind === 't') {
          if (p.transfers.some((t) => t.a === x.c.b && t.b === x.c.a && t.st === x.c.st)) continue;
          const same = p.transfers.find((t) => t.a === x.c.a && t.b === x.c.b && t.st === x.c.st);
          if (same && x.c.max - x.c.min >= same.max - same.min) continue;
        }
        let left = 0;
        const view = { lines };
        for (const s of sols) {
          const ok = x.kind === 't' ? transferOk(view, x.c, s) : lineEnd(lines[x.c.line], s[x.c.line]) <= x.c.t;
          if (ok) left++;
        }
        if (left < 1) continue;
        if (left < bestLeft || (best && left === bestLeft && x.width > best.width)) {
          best = x;
          bestLeft = left;
        }
      }
      if (!best) return null;
      if (best.kind === 't') {
        p.transfers = p.transfers.filter((t) => !(t.a === best.c.a && t.b === best.c.b && t.st === best.c.st));
        p.transfers.push(best.c);
      } else p.deadlines.push(best.c);
      sols = listSolutions(p, 4000);
    }
    if (sols.length !== 1) return null;
    // いらない条件をはずす
    for (const key of ['transfers', 'deadlines']) {
      const order = shuffled(p[key].map((_, i) => i), rnd);
      const drop = {};
      for (const i of order) {
        const keepT = p.transfers.filter((_, j) => key !== 'transfers' || (j !== i && !drop['t' + j]));
        const keepD = p.deadlines.filter((_, j) => key !== 'deadlines' || (j !== i && !drop['d' + j]));
        const q = { lines, fixed: p.fixed, transfers: keepT, deadlines: keepD };
        if (countSolutions(q, 2) === 1) drop[(key === 'transfers' ? 't' : 'd') + i] = true;
      }
      p[key] = p[key].filter((_, j) => !drop[(key === 'transfers' ? 't' : 'd') + j]);
    }
    if (countSolutions(p, 2) !== 1) return null;
    // 手を出した形（最初の並び）。答えとはちがい、できるだけ遠くする
    const start = sol.map((s, k) => {
      if (k === 0) return s;
      let v;
      let t = 0;
      do v = ri(rnd, 0, RANGE);
      while ((Math.abs(v - s) < 5 || v === s) && t++ < 30);
      return v;
    });
    p.solution = sol;
    p.start = start;
    p.seed = seed;
    return p;
  }

  /** 種と大きさから、かならず答えが1つだけの問題をつくる。 */
  function generate(seed, tier) {
    for (let i = 0; i < 40; i++) {
      const p = build(seed + i * 104729, tier);
      if (p && unmet(p, p.start) > 0) return p;
    }
    throw new Error('daiya: could not build ' + seed + ':' + tier);
  }

  /** はじめての人の1問: 赤で来て、青に乗りかえる。青は、赤が着く8分前に出てしまっている。帯が広いので、左へひと引きで届く。 */
  function tutorial() {
    return {
      tier: 0,
      seed: 0,
      stations: ['本町', '川口', '港'],
      lines: [
        { name: LINES[0].name, stops: [{ st: 1, off: 0 }, { st: 2, off: 12 }] },
        { name: LINES[1].name, stops: [{ st: 0, off: 0 }, { st: 1, off: 10 }] },
      ],
      fixed: 24,
      transfers: [{ a: 1, b: 0, st: 1, min: 2, max: 5 }],
      deadlines: [],
      start: [24, 22],
      solution: [24, 10],
    };
  }

  // ---------- 文 ----------
  function clock(m) {
    const t = 420 + m;
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }
  function transferText(p, t) {
    const w = t.min === t.max ? t.min + '分' : t.min + '〜' + t.max + '分';
    return p.stations[t.st] + 'で ' + p.lines[t.a].name + '→' + p.lines[t.b].name + ' に乗りかえ（待ち ' + w + '）';
  }
  function deadlineText(p, d) {
    const last = p.lines[d.line].stops[p.lines[d.line].stops.length - 1].st;
    return p.lines[d.line].name + 'は ' + clock(d.t) + ' までに ' + p.stations[last] + ' へ';
  }

  const api = {
    mulberry32, hash32, generate, tutorial, countSolutions, listSolutions, unmet, transferOk, transferGap, deadlineOk, timeAt, lineEnd, whereAt,
    clock, transferText, deadlineText, TIERS, MAX_TIER, LINES, SPAN, RANGE,
  };
  root.DaiyaLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
