// ダイヤ「線は、駅でしか交われない」: 線路が1本しかない鉄道の、朝の時刻表。画面とは別のファイル（Node でも読める）。
// 図の上で2本の線が駅のあいだで交わる所は、電車どうしが鼻をつきあわせる所。電車を駅で待たせて、交わる所を全部、駅へ動かす。
//
// 問題 = { seg: [駅のあいだの分], two: [すれちがえる駅か], end: しめきり, trains: [{ c: 色, from, to, start, slow }] }
// want[k][i] = 電車 k が、i 番めの駅を「早くても」出る時刻。遅れて着いたら、着いたときに出る。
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
  const FAR = 200;

  /** 電車が通る駅の番号（順に） */
  function stopsOf(tr) {
    const out = [];
    const d = tr.to > tr.from ? 1 : -1;
    for (let s = tr.from; s !== tr.to + d; s += d) out.push(s);
    return out;
  }
  /** a 駅から、となりの b 駅までの分 */
  const runTime = (p, tr, a, b) => p.seg[Math.min(a, b)] + (tr.slow || 0);

  /** だれも待たせないときの出発の時刻 */
  function plain(p) {
    return p.trains.map((tr) => {
      const st = stopsOf(tr);
      let t = tr.start;
      return st.slice(0, -1).map((s, i) => {
        if (i > 0) t += runTime(p, tr, st[i - 1], s);
        return t;
      });
    });
  }
  /** want から、本当の動きを出す: それぞれの駅に着く時刻と、出る時刻 */
  function timetable(p, want) {
    return p.trains.map((tr, k) => {
      const st = stopsOf(tr);
      const arr = [tr.start];
      const dep = [];
      for (let i = 0; i < st.length - 1; i++) {
        dep.push(Math.max(arr[i], want[k][i]));
        arr.push(dep[i] + runTime(p, tr, st[i], st[i + 1]));
      }
      return { st, arr, dep, done: arr[arr.length - 1] };
    });
  }

  /**
   * うまくいっていない所。時刻の早い順。
   * kind 'x' = 駅のあいだで交わる（a, b, 区間 at 〜 at+1、交わる時刻 t と高さ y）
   * kind 'full' = 駅に入りきらない（駅 at、時刻 t、電車 who）
   * kind 'late' = しめきりに遅れる（電車 a）
   */
  function troubles(p, tt) {
    const out = [];
    const n = p.trains.length;
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++)
        for (let i = 0; i < tt[a].dep.length; i++) {
          const lo = Math.min(tt[a].st[i], tt[a].st[i + 1]);
          for (let j = 0; j < tt[b].dep.length; j++) {
            if (Math.min(tt[b].st[j], tt[b].st[j + 1]) !== lo) continue;
            const A = [tt[a].dep[i], tt[a].arr[i + 1]];
            const B = [tt[b].dep[j], tt[b].arr[j + 1]];
            const same = tt[a].st[i] === tt[b].st[j];
            const bad = same ? (A[0] - B[0]) * (A[1] - B[1]) <= 0 : Math.max(A[0], B[0]) < Math.min(A[1], B[1]);
            if (!bad) continue;
            // 交わる点: 区間の中の割合 u で、2本の時刻が同じになる所
            const f = (T, k, m) => (tt[k].st[m] === lo ? T : [T[1], T[0]]);
            const [a0, a1] = f(A, a, i);
            const [b0, b1] = f(B, b, j);
            const den = a1 - a0 - (b1 - b0);
            const u = den ? Math.max(0, Math.min(1, (b0 - a0) / den)) : 0.5;
            out.push({ kind: 'x', a, b, at: lo, i, j, same, t: a0 + (a1 - a0) * u, y: lo + u });
          }
        }
    for (let s = 0; s < p.two.length; s++) {
      const here = [];
      tt.forEach((x, k) => {
        const i = x.st.indexOf(s);
        // 出発の駅では、時刻が来るまで外にいる。終点に着いたら、車庫へ入る
        if (i >= 0 && i < x.dep.length) here.push({ k, i, from: x.arr[i], to: x.dep[i] });
        else if (i >= 0) here.push({ k, i, from: x.arr[i], to: x.arr[i] });
      });
      // 線路が1本の駅では、むかいあう2本は、ちょうど同じ時刻でもすれちがえない
      if (!p.two[s]) {
        const hit = here.flatMap((h, n) => here.slice(n + 1).filter((o) => tt[h.k].st[1] > tt[h.k].st[0] !== tt[o.k].st[1] > tt[o.k].st[0] && Math.max(h.from, o.from) <= Math.min(h.to, o.to)).map((o) => [h, o]))[0];
        if (hit) {
          out.push({ kind: 'full', at: s, t: Math.max(hit[0].from, hit[1].from), y: s, who: hit.map((h) => h.k), facing: true });
          continue;
        }
      }
      const room = p.two[s] ? 2 : 1;
      const marks = [...new Set(here.flatMap((h) => [h.from, h.to]))].sort((x, y) => x - y);
      for (let m = 0; m < marks.length; m++) {
        const next = m + 1 < marks.length ? (marks[m] + marks[m + 1]) / 2 : marks[m];
        // ちょうどその時刻に通りぬける電車と、そのあいだずっと止まっている電車
        const now = here.filter((h) => (h.from === h.to ? h.from === marks[m] && here.some((o) => o.from < marks[m] && o.to > marks[m]) : false) || (h.from < marks[m] && h.to > marks[m]));
        const span = here.filter((h) => h.from < next && h.to > next);
        const who = span.length > now.length ? span : now;
        if (who.length > room) {
          out.push({ kind: 'full', at: s, t: marks[m], y: s, who: who.map((h) => h.k), last: who.reduce((x, h) => (h.from > x.from ? h : x)).k });
          break;
        }
      }
    }
    tt.forEach((x, k) => {
      const by = p.trains[k].by || p.end;
      if (x.done > by) out.push({ kind: 'late', a: k, t: x.done, y: x.st[x.st.length - 1] });
    });
    return out.sort((x, y) => x.t - y.t);
  }

  /** 1つの困りごとを片づける、待たせかた: [{ k, i, till }]（電車 k を i 番めの駅で till まで待たせる） */
  function ways(p, tt, tr) {
    const out = [];
    const wait = (k, i, till, need) => {
      if (i >= 0 && till > tt[k].dep[i]) out.push({ k, i, till, need: need || till - tt[k].dep[i] });
    };
    if (tr.kind === 'x') {
      const A = tt[tr.a];
      const B = tt[tr.b];
      if (!tr.same) {
        wait(tr.a, tr.i, B.arr[tr.j + 1]);
        wait(tr.b, tr.j, A.arr[tr.i + 1]);
      } else {
        // 同じ向き: 1分あけて、あとから出る。前の電車が遅ければ、着くのも1分あと
        const ra = A.arr[tr.i + 1] - A.dep[tr.i];
        const rb = B.arr[tr.j + 1] - B.dep[tr.j];
        wait(tr.a, tr.i, B.dep[tr.j] + 1 + Math.max(0, rb - ra));
        wait(tr.b, tr.j, A.dep[tr.i] + 1 + Math.max(0, ra - rb));
      }
    } else if (tr.kind === 'full') {
      for (const z of tr.who)
        for (const w of tr.who) {
          if (z === w) continue;
          const i = tt[z].st.indexOf(tr.at);
          const j = tt[w].st.indexOf(tr.at);
          if (i < 1) continue;
          if (tr.facing) {
            // むこうが、手前の駅に着くまで待つ
            const back = tt[w].st.indexOf(tt[z].st[i - 1]);
            if (back >= 0) wait(z, i - 1, tt[w].arr[back]);
            continue;
          }
          const out_ = j < tt[w].dep.length ? tt[w].dep[j] : tt[w].arr[j];
          const run = tt[z].arr[i] - tt[z].dep[i - 1];
          wait(z, i - 1, out_ - run);
        }
    }
    return out;
  }

  const copy = (w) => w.map((r) => r.slice());

  /** 答えを1つさがす（from = いまの want。それより早くはしない）。見つからなければ null */
  function solve(p, from, cap) {
    let left = cap || 4000;
    let best = null;
    const seen = new Set();
    function rec(want, depth) {
      if (left-- <= 0 || best) return;
      const key = want.join('|');
      if (seen.has(key)) return;
      seen.add(key);
      const tt = timetable(p, want);
      const bad = troubles(p, tt);
      if (bad.some((b) => b.kind === 'late')) return;
      if (!bad.length) {
        best = want;
        return;
      }
      if (depth > 30) return;
      for (const w of ways(p, tt, bad[0]).sort((x, y) => x.need - y.need)) {
        const next = copy(want);
        next[w.k][w.i] = w.till;
        rec(next, depth + 1);
      }
    }
    rec(copy(from || plain(p)), 0);
    return best;
  }

  /** 考えない人: いつも同じ決めかたで片づける。着けた時刻の、いちばん遅いもの（だめなら FAR） */
  function habit(p, pick) {
    let want = plain(p);
    for (let n = 0; n < 40; n++) {
      const tt = timetable(p, want);
      const bad = troubles(p, tt).filter((b) => b.kind !== 'late');
      if (!bad.length) return troubles(p, tt).length ? FAR : Math.max(...tt.map((x) => x.done));
      const w = ways(p, tt, bad[0]);
      if (!w.length) return FAR;
      const c = pick(w, tt, bad[0]);
      want = copy(want);
      want[c.k][c.i] = c.till;
    }
    return FAR;
  }
  const HABITS = {
    /** 待つのが短いほうを待たせる */
    short: (w) => w.reduce((a, b) => (b.need < a.need ? b : a)),
    /** 先に来たほうを通す */
    first: (w, tt) => w.reduce((a, b) => (tt[b.k].dep[b.i] > tt[a.k].dep[a.i] ? b : a)),
    /** 先に着くほうを通す */
    ahead: (w, tt) => w.reduce((a, b) => (tt[b.k].done > tt[a.k].done ? b : a)),
  };
  /** でたらめに選んでいって、うまくいく割合 */
  function luck(p, rnd, times) {
    let ok = 0;
    for (let n = 0; n < times; n++) if (habit(p, (w) => w[Math.floor(rnd() * w.length)]) < FAR) ok++;
    return ok / times;
  }

  /** いちばん早く全部が着ける時刻 */
  function bestEnd(p, cap) {
    let lo = Math.max(...timetable(p, plain(p)).map((x) => x.done));
    for (let e = lo; e < lo + 30; e++) if (solve({ ...p, end: e }, null, cap)) return e;
    return 0;
  }

  /** 問題を1つ作ってみる。shape = { S: 駅, L: 電車, one: すれちがえない駅の数, slow: 貨物の数, by: 急ぎの電車の数 }。だめなら null */
  function draft(rnd, shape) {
    const ri = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
    const { S, L } = shape;
    const seg = Array.from({ length: S - 1 }, () => ri(3, 6));
    const two = new Array(S).fill(true);
    for (let n = 0; n < (shape.one || 0); n++) two[ri(1, S - 2)] = false;
    const trains = [];
    for (let k = 0; k < L; k++) {
      const down = k % 2 === 0;
      // 1本めと2本めは、かならず端から端まで
      const short = k > 1 && S > 4 && rnd() < 0.3 ? 1 : 0;
      const from = down ? 0 : S - 1;
      const to = down ? S - 1 - short : short;
      trains.push({ c: k, from, to, start: k < 2 ? ri(0, 4) : ri(0, 12), slow: 0 });
    }
    for (let n = 0; n < (shape.slow || 0); n++) trains[L - 1 - n].slow = 2;
    const p = { seg, two, end: FAR, trains };
    // 同じ駅から同じ時刻に出るものは、作らない
    for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) if (trains[a].from === trains[b].from && Math.abs(trains[a].start - trains[b].start) < 2) return null;
    p.end = bestEnd(p, shape.cap || 1500);
    if (!p.end || p.end > 46) return null;
    for (let n = 0; n < (shape.by || 0); n++) {
      const w = solve(p, null, 3000);
      const k = ri(0, L - 1);
      const done = timetable(p, w)[k].done;
      if (done >= p.end - 3 || trains[k].by) return null;
      trains[k].by = done;
    }
    p.end += shape.room || 0;
    return p;
  }

  const api = { mulberry32, stopsOf, runTime, plain, timetable, troubles, ways, solve, habit, HABITS, luck, bestEnd, draft, copy, FAR };
  root.DaiyaRail = api;
})(typeof window !== 'undefined' ? window : globalThis);
