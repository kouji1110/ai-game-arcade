// 財布ひとつで年を越す: 決まりと計算（画面とは分けてある。globalThis.OtsuriSaki）。logic.js のあとに読む。
//
// 決まり:
// - 財布は1つ。朝の中身のまま、メモの所を上から順にまわる。
// - 所ごとに、受けとるお金（take）と、おつりに使うお金（back。null ならおつりは出ない）がちがう。
// - おつりは、back のお金だけで、いちばん少ない枚数で返ってくる。1回に出せるのは PIECES 枚まで。
// - swap の所（両替機）は、1枚を入れると決まったお金になる。やらずに通ってもよい。
// - 1月7日からは、回る順番も自分で決める（free）。last の所だけは、ほかが全部すんでから。
(function (root) {
  'use strict';
  const L = root.OtsuriLogic;
  const D = L.DENOMS;
  const N = D.length;
  const PIECES = 10;
  const ANY = [0, 1, 2, 3, 4, 5, 6, 7, 8];

  const takes = (p) => p.take || ANY;
  const backs = (p) => (p.back === undefined ? ANY : p.back);

  /** おつり。back のお金で作れなければ null */
  function change(p, amount) {
    const out = new Array(N).fill(0);
    if (!amount) return out;
    const b = backs(p);
    if (!b) return null;
    let rest = amount;
    for (const i of b) {
      out[i] = Math.floor(rest / D[i]);
      rest -= out[i] * D[i];
    }
    return rest ? null : out;
  }

  /** 1回払う。返すのは { ok, reason, sum, change, after } */
  function pay(p, wallet, out) {
    const sum = L.total(out);
    const used = L.pieces(out);
    const no = (reason, more) => Object.assign({ ok: false, reason, sum }, more);
    if (!used) return p.swap ? { ok: true, sum: 0, change: new Array(N).fill(0), after: wallet.slice(), skipped: true } : no('none');
    if (out.some((c, i) => c > wallet[i])) return no('wallet');
    if (used > PIECES) return no('many');
    const bad = out.findIndex((c, i) => c > 0 && !takes(p).includes(i));
    if (bad >= 0) return no('kind', { bad });
    let ch;
    if (p.swap) {
      if (used > 1) return no('one');
      ch = p.swap.slice();
    } else {
      if (sum < p.price) return no('short', { short: p.price - sum });
      ch = change(p, sum - p.price);
      if (!ch) return no(backs(p) ? 'nochange' : 'exact', { over: sum - p.price });
    }
    return { ok: true, sum, change: ch, after: wallet.map((c, i) => c - out[i] + ch[i]) };
  }

  /** この所での払い方ぜんぶ。同じお金が出て、そのまま返ってくるものは、のぞく（財布の中は、出さないのと同じ） */
  function ways(p, wallet) {
    const res = [];
    const out = new Array(N).fill(0);
    if (p.swap) res.push(pay(p, wallet, out));
    const t = takes(p);
    const can = new Array(t.length + 1).fill(0);
    for (let k = t.length - 1; k >= 0; k--) can[k] = can[k + 1] + wallet[t[k]] * D[t[k]];
    (function go(k, sum, used) {
      if (!p.swap && sum + can[k] < p.price) return;
      if (!p.swap && backs(p) === null && sum > p.price) return;
      if (k === t.length) {
        if (!used) return;
        const r = pay(p, wallet, out);
        if (r.ok && !(!p.swap && out.some((c, i) => c > 0 && r.change[i] > 0))) res.push(Object.assign(r, { out: out.slice() }));
        return;
      }
      const max = Math.min(wallet[t[k]], (p.swap ? 1 : PIECES) - used);
      for (let c = 0; c <= max; c++) {
        out[t[k]] = c;
        go(k + 1, sum + c * D[t[k]], used + c);
      }
      out[t[k]] = 0;
    })(0, 0, 0);
    return res;
  }
  const stuck = (p, wallet) => !p.swap && ways(p, wallet).length === 0;

  /**
   * いまの財布で、stops の at 番めから終わりまで行けるか。
   * 返すのは { best: 帰ったときの小銭の、いちばん少ない枚数, path: [出し方…] }。行けなければ null。
   */
  function solve(stops, wallet, at) {
    const from = at || 0;
    let level = new Map([[wallet.join(), { w: wallet, prev: null, out: null }]]);
    for (let s = from; s < stops.length; s++) {
      const next = new Map();
      for (const node of level.values()) {
        for (const r of ways(stops[s], node.w)) {
          const key = r.after.join();
          if (!next.has(key)) next.set(key, { w: r.after, prev: node, out: r.out || new Array(N).fill(0) });
        }
      }
      if (!next.size) return null;
      level = next;
    }
    let end = null;
    for (const node of level.values()) if (!end || L.coinCount(node.w) < L.coinCount(end.w)) end = node;
    const path = [];
    for (let n = end; n.prev; n = n.prev) path.unshift(n.out);
    return { best: L.coinCount(end.w), path, ends: level.size };
  }

  /** 順番が自由な日に、いま行ける所の番号（done[k] = すんだ） */
  const goable = (stops, done) => {
    const rest = stops.map((_, k) => k).filter((k) => !done[k]);
    return rest.filter((k) => !stops[k].last || rest.length === 1);
  };

  /**
   * 順番が自由な日: いまの財布とすんだ所から、終わりまで行ける道を1つ [{ at, out }…]。なければ null。
   * 見つけたらすぐ返す（いちばん少ない小銭は、日のほうに best で書いてある）。
   */
  function solveFree(stops, wallet, done) {
    const seen = new Set();
    return (function go(w, d) {
      const can = goable(stops, d);
      if (!can.length) return [];
      const key = d.map(Number).join('') + ':' + w.join();
      if (seen.has(key)) return null;
      seen.add(key);
      for (const k of can)
        for (const r of ways(stops[k], w)) {
          const rest = go(r.after, d.map((x, i) => x || i === k));
          if (rest) return [{ at: k, out: r.out || new Array(N).fill(0) }, ...rest];
        }
      return null;
    })(wallet, done || stops.map(() => false));
  }

  root.OtsuriSaki = { PIECES, change, pay, ways, stuck, solve, solveFree, goable, takes, backs };
})(typeof window !== 'undefined' ? window : globalThis);
