// おつりぴったり: 問題づくり・正解の計算・採点。
// 画面とは分けてあり、Node でそのまま読みこんで確かめられる（globalThis.OtsuriLogic）。
//
// 決まり:
// - 財布から出せるのは「トレーにのる枚数」まで（お札も1枚と数える）。
// - おつりは、いちばん少ない枚数で返ってくる。
// - 払ったあと財布に残る硬貨（お札は数えない）の枚数が少ないほど良い。
// - 問題ごとに、トレーにのる払い方をすべて調べて、いちばん少ない枚数（best）を先に求める。
// 同じ「レベル・種」からは、いつも同じ問題ができる（Math.random は使わない）。
(function (root) {
  'use strict';

  const DENOMS = [10000, 5000, 1000, 500, 100, 50, 10, 5, 1];
  const N = DENOMS.length;
  const FIRST_COIN = 3; // DENOMS[3] = 500円から先が硬貨
  const MAX_LEVEL = 12;
  const MAX_TRAY = 9;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash(text) {
    let h = 0x811c9dc5;
    const s = String(text);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function total(counts) {
    let s = 0;
    for (let i = 0; i < N; i++) s += counts[i] * DENOMS[i];
    return s;
  }
  function pieces(counts) {
    let s = 0;
    for (let i = 0; i < N; i++) s += counts[i];
    return s;
  }
  function coinCount(counts) {
    let s = 0;
    for (let i = FIRST_COIN; i < N; i++) s += counts[i];
    return s;
  }

  // おつり。円の種類は「小さいほうが大きいほうを割りきる」ので、大きいほうから取れば最少の枚数になる。
  function makeChange(amount) {
    const out = new Array(N).fill(0);
    let rest = amount;
    for (let i = 0; i < N; i++) {
      const n = Math.floor(rest / DENOMS[i]);
      out[i] = n;
      rest -= n * DENOMS[i];
    }
    return out;
  }

  // 払い方を1つ調べる。puzzle = { price, wallet, tray }、pay = 種類ごとの枚数。
  function evaluate(puzzle, pay) {
    const sum = total(pay);
    const used = pieces(pay);
    for (let i = 0; i < N; i++) {
      if (pay[i] < 0 || pay[i] > puzzle.wallet[i]) return { valid: false, reason: 'wallet', sum, pieces: used };
    }
    if (used > puzzle.tray) return { valid: false, reason: 'tray', sum, pieces: used };
    if (sum < puzzle.price) return { valid: false, reason: 'short', sum, pieces: used, short: puzzle.price - sum };
    const change = sum - puzzle.price;
    const changeCounts = makeChange(change);
    const after = puzzle.wallet.map((c, i) => c - pay[i] + changeCounts[i]);
    return {
      valid: true,
      sum,
      pieces: used,
      change,
      changeCounts,
      after,
      coinsLeft: coinCount(after),
      changeCoins: coinCount(changeCounts),
    };
  }

  // トレーに tray 枚までのせる払い方をすべて調べる。
  function solve(wallet, price, tray) {
    const pay = new Array(N).fill(0);
    const walletCoins = coinCount(wallet);
    // suffixMax[i]: i 番目から先を全部出したときの金額（足りない枝を早めに切る）
    const suffix = new Array(N + 1).fill(0);
    for (let i = N - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + wallet[i] * DENOMS[i];
    let best = Infinity;
    let optimal = [];
    let nValid = 0;
    let minPieces = Infinity; // 払うのに要る最少の枚数
    let exactBest = null; // ちょうど払う払い方のうち、硬貨をいちばん多く出すもの
    function go(i, sum, used, coinsOut) {
      if (sum + suffix[i] < price) return;
      if (i === N) {
        nValid++;
        if (used < minPieces) minPieces = used;
        const changeCoins = coinCount(makeChange(sum - price));
        const left = walletCoins - coinsOut + changeCoins;
        if (sum === price && (exactBest === null || left < exactBest)) exactBest = left;
        if (left < best) {
          best = left;
          optimal = [pay.slice()];
        } else if (left === best) {
          optimal.push(pay.slice());
        }
        return;
      }
      const max = Math.min(wallet[i], tray - used);
      for (let k = 0; k <= max; k++) {
        pay[i] = k;
        go(i + 1, sum + k * DENOMS[i], used + k, coinsOut + (i >= FIRST_COIN ? k : 0));
      }
      pay[i] = 0;
    }
    go(0, 0, 0, 0);
    return { best, optimal, nValid, minPieces, exactBest };
  }

  // 「とりあえずの払い方」: いちばん少ない枚数で足りる払い方（同じなら金額の小さいほう）。
  function lazyPay(wallet, price) {
    let bestPay = null;
    let bestKey = Infinity;
    const pay = new Array(N).fill(0);
    function go(i, sum, used) {
      const key = used * 1e6 + sum;
      if (key >= bestKey) return;
      if (sum >= price) {
        bestKey = key;
        bestPay = pay.slice();
        return;
      }
      if (i === N) return;
      for (let k = wallet[i]; k >= 0; k--) {
        pay[i] = k;
        go(i + 1, sum + k * DENOMS[i], used + k);
      }
      pay[i] = 0;
    }
    go(0, 0, 0);
    return bestPay;
  }

  // 「細かいのから全部」: 足りるだけ出したあと、あいた所に小さい硬貨から順にのせる。
  function smallFirstPay(wallet, price, tray) {
    const pay = lazyPay(wallet, price);
    if (!pay) return null;
    let used = pieces(pay);
    for (let i = N - 1; i >= FIRST_COIN && used < tray; i--) {
      while (pay[i] < wallet[i] && used < tray) {
        pay[i]++;
        used++;
      }
    }
    return pay;
  }

  function sameCoins(a, b) {
    for (let i = FIRST_COIN; i < N; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // 枚数の制限がないとき:
  // 残る金額（財布の合計 − 代金）を、いちばん少ない枚数で持つ形が、行きつける最少（全部出せばそうなる）。
  // そこへ、いちばん少ない枚数を出して届く払い方の枚数を返す。
  // 硬貨は「持ちすぎている分」をかならず出すことになり、足りない分はおつりでもらう。お札は足りるだけ。
  function idealPay(wallet, price) {
    const rest = total(wallet) - price;
    const ideal = makeChange(rest);
    let coinsOut = 0;
    let need = price; // お札で払わなければならない金額
    for (let i = FIRST_COIN; i < N; i++) {
      const out = Math.max(0, wallet[i] - ideal[i]);
      coinsOut += out;
      need += (Math.max(0, ideal[i] - wallet[i]) - out) * DENOMS[i];
    }
    let bills = 0;
    if (need > 0) {
      bills = Infinity;
      for (let a = 0; a <= wallet[0]; a++) {
        for (let b = 0; b <= wallet[1]; b++) {
          for (let c = 0; c <= wallet[2]; c++) {
            if (a * 10000 + b * 5000 + c * 1000 >= need) bills = Math.min(bills, a + b + c);
          }
        }
      }
    }
    return { best: coinCount(ideal), pieces: coinsOut + bills };
  }

  // 問題をくわしく調べる（むずかしさを決める材料）。
  function analyze(puzzle) {
    const s = solve(puzzle.wallet, puzzle.price, puzzle.tray);
    const coinWays = [];
    for (const p of s.optimal) if (!coinWays.some((q) => sameCoins(p, q))) coinWays.push(p);
    const lazy = evaluate(puzzle, lazyPay(puzzle.wallet, puzzle.price));
    const smallPay = smallFirstPay(puzzle.wallet, puzzle.price, puzzle.tray);
    const small = evaluate(puzzle, smallPay);
    const evals = s.optimal.map((p) => evaluate(puzzle, p));
    const needChange = evals.every((e) => e.changeCoins > 0);
    // 見せる正解: 出す枚数がいちばん少なく、金額も小さいもの
    let answer = s.optimal[0];
    let answerKey = Infinity;
    for (const p of s.optimal) {
      const key = pieces(p) * 1e6 + total(p);
      if (key < answerKey) {
        answerKey = key;
        answer = p;
      }
    }
    return {
      best: s.best,
      answer,
      nValid: s.nValid,
      nOpt: s.optimal.length,
      nOptCoin: coinWays.length,
      minPieces: s.minPieces,
      walletCoins: coinCount(puzzle.wallet),
      lazyLeft: lazy.valid ? lazy.coinsLeft : null,
      smallLeft: small.valid ? small.coinsLeft : null,
      exactLeft: s.exactBest,
      needChange,
    };
  }

  // ---- レベル ----
  // step: 代金のきざみ。coins: [500,100,50,10,5,1] それぞれの最大枚数。count: 硬貨の合計の範囲。
  // bills: [1000円札の範囲, 5000円札を入れる割合, 10000円札を入れる割合]
  // slack: トレーの枚数 = 「枚数の制限がないときの最少に届く、いちばん少ない出し方の枚数」+ slack
  //        （0 ならむだなく出してちょうど届く。マイナスなら届かないので、どこをあきらめるかを選ぶ）
  // need: 受け入れる条件（check で見る）
  //   gain: 財布の小銭が何枚以上減るか / exact: ちょうど払うのが最少か / change: おつりをもらわないと最少にならない
  //   small: 「細かいのから全部」で最少になるか / maxWays: 最少になる硬貨の出し方が何とおりまでか
  //   minValid: トレーにのる払い方が何とおり以上あるか（多いほど、あてずっぽうで当たらない）
  const SPECS = [
    null,
    // 1: ちょうど払えば最少。1円・5円は出てこない
    { step: 10, pmin: 60, pmax: 990, coins: [1, 4, 1, 4, 0, 0], count: [4, 7], bills: [[1, 1], 0, 0], slack: [1, 2], need: { gain: 2, exact: true } },
    // 2: 多めに出すと減る。ちょうどでは最少にならない
    { step: 10, pmin: 110, pmax: 950, coins: [1, 4, 1, 4, 0, 0], count: [5, 7], bills: [[1, 1], 0, 0], slack: [1, 2], need: { gain: 2, exact: false, change: true, maxWays: 6 } },
    // 3: 1円・5円が入る
    { step: 1, pmin: 101, pmax: 990, coins: [1, 3, 1, 3, 1, 4], count: [6, 9], bills: [[1, 1], 0, 0], slack: [1, 2], need: { gain: 2, maxWays: 6 } },
    // 4: 多めに出して、5のつく硬貨をもらう
    { step: 1, pmin: 101, pmax: 990, coins: [1, 4, 1, 4, 1, 5], count: [7, 10], bills: [[1, 1], 0, 0], slack: [0, 1], need: { gain: 2, exact: false, change: true, maxWays: 4 } },
    // 5: トレーがきつい。細かいのから全部では届かない
    { step: 1, pmin: 201, pmax: 1990, coins: [1, 4, 1, 5, 1, 5], count: [8, 11], bills: [[1, 2], 0, 0], slack: [0, 0], need: { gain: 3, small: false, maxWays: 3 } },
    // 6: 4けた。ちょうども、細かいのからも、だめ
    { step: 1, pmin: 301, pmax: 3990, coins: [1, 5, 1, 5, 1, 6], count: [9, 12], bills: [[1, 3], 0.3, 0], slack: [-1, 0], need: { gain: 3, exact: false, small: false, maxWays: 2 } },
    // 7: トレーが足りない。どこをあきらめるか
    { step: 1, pmin: 301, pmax: 4990, coins: [2, 5, 2, 5, 2, 6], count: [10, 13], bills: [[1, 3], 0.4, 0], slack: [-2, -1], need: { gain: 3, exact: false, small: false, maxWays: 2, minValid: 100 } },
    // 8: 最少の払い方は1とおり
    { step: 1, pmin: 501, pmax: 4990, coins: [2, 6, 2, 6, 2, 6], count: [11, 14], bills: [[1, 3], 0.4, 0], slack: [-1, 0], need: { gain: 4, exact: false, small: false, maxWays: 1, minValid: 200 } },
    // 9: 財布が重い。1とおり
    { step: 1, pmin: 1001, pmax: 7990, coins: [2, 6, 2, 6, 2, 7], count: [12, 15], bills: [[1, 4], 0.5, 0], slack: [-2, -1], need: { gain: 3, exact: false, small: false, maxWays: 1, minValid: 300 } },
    // 10: 1万円札まで
    { step: 1, pmin: 1001, pmax: 9990, coins: [2, 6, 2, 6, 2, 7], count: [13, 16], bills: [[1, 4], 0.5, 0.5], slack: [-1, 0], need: { gain: 4, exact: false, small: false, maxWays: 1, minValid: 500 } },
    // 11: トレーが足りず、払い方も多い
    { step: 1, pmin: 1001, pmax: 9990, coins: [2, 6, 2, 7, 2, 7], count: [14, 17], bills: [[1, 4], 0.5, 0.5], slack: [-3, -1], need: { gain: 4, exact: false, small: false, maxWays: 1, minValid: 800 } },
    // 12: いちばん重い財布
    { step: 1, pmin: 1001, pmax: 9990, coins: [2, 7, 2, 7, 2, 8], count: [15, 18], bills: [[1, 4], 0.6, 0.5], slack: [-3, 0], need: { gain: 5, exact: false, small: false, maxWays: 1, minValid: 1200 } },
  ];

  function levelSpec(level) {
    const lv = Math.max(1, Math.floor(level));
    return SPECS[Math.min(lv, MAX_LEVEL)];
  }

  function pick(rand, lo, hi) {
    return lo + Math.floor(rand() * (hi - lo + 1));
  }

  function candidate(spec, rand) {
    const wallet = new Array(N).fill(0);
    let coins = 0;
    for (let tries = 0; tries < 40; tries++) {
      coins = 0;
      for (let j = 0; j < 6; j++) {
        wallet[FIRST_COIN + j] = pick(rand, 0, spec.coins[j]);
        coins += wallet[FIRST_COIN + j];
      }
      if (coins >= spec.count[0] && coins <= spec.count[1]) break;
    }
    if (coins < spec.count[0] || coins > spec.count[1]) return null;
    wallet[2] = pick(rand, spec.bills[0][0], spec.bills[0][1]);
    wallet[1] = rand() < spec.bills[1] ? 1 : 0;
    wallet[0] = rand() < spec.bills[2] ? 1 : 0;
    const sum = total(wallet);
    const pmax = Math.min(spec.pmax, sum - spec.step);
    if (pmax < spec.pmin) return null;
    const steps = Math.floor((pmax - spec.pmin) / spec.step);
    const price = spec.pmin + spec.step * pick(rand, 0, steps);
    return { price, wallet };
  }

  // 条件にいくつ合わないか（0 なら合格）。
  function check(spec, info) {
    const need = spec.need;
    let miss = 0;
    // どのレベルでも: 何も考えずに払うより2枚は減らせること
    if (info.lazyLeft - info.best < 2) miss += 2;
    // 財布の小銭が、はっきり減ること（減らない問題は気持ちよくない）
    if (info.walletCoins - info.best < (need.gain || 2)) miss += 2;
    if (need.exact === true && info.exactLeft !== info.best) miss++;
    if (need.exact === false && info.exactLeft === info.best) miss++;
    if (need.change && !info.needChange) miss++;
    if (need.small === false && info.smallLeft === info.best) miss++;
    if (need.maxWays && info.nOptCoin > need.maxWays) miss++;
    if (need.minValid && info.nValid < need.minValid) miss++;
    return miss;
  }

  function build(spec, rand) {
    const c = candidate(spec, rand);
    if (!c) return null;
    const all = pieces(c.wallet);
    const kStar = idealPay(c.wallet, c.price).pieces;
    const minPieces = pieces(lazyPay(c.wallet, c.price));
    const slack = pick(rand, spec.slack[0], spec.slack[1]);
    let tray = kStar + slack;
    tray = Math.max(tray, minPieces + 1, 3);
    tray = Math.min(tray, all - 1, MAX_TRAY);
    if (tray < minPieces) return null;
    const puzzle = { price: c.price, wallet: c.wallet, tray };
    const info = analyze(puzzle);
    return { puzzle, info, miss: check(spec, info) };
  }

  // レベルと種から問題を1つ作る。かならず払える問題が返る。
  function generate(level, seed) {
    const lv = Math.max(1, Math.floor(level));
    const spec = levelSpec(lv);
    const rand = rng(hash('otsuri:' + lv + ':' + seed));
    let pickBest = null;
    let attempts = 0;
    for (; attempts < 200; attempts++) {
      const b = build(spec, rand);
      if (!b) continue;
      if (!pickBest || b.miss < pickBest.miss) pickBest = b;
      if (b.miss === 0) break;
    }
    if (!pickBest) return fallback(lv, seed);
    const { puzzle, info } = pickBest;
    return {
      level: lv,
      seed,
      price: puzzle.price,
      wallet: puzzle.wallet,
      tray: puzzle.tray,
      best: info.best,
      answer: info.answer,
      ways: info.nOptCoin,
      walletCoins: info.walletCoins,
      valid: info.nValid,
      nOpt: info.nOpt,
      relaxed: pickBest.miss,
      attempts: attempts + 1,
    };
  }

  // 万一どの候補も作れなかったときの、決まった問題（ふつうは通らない）。
  function fallback(lv, seed) {
    const puzzle = { price: 680, wallet: [0, 0, 1, 0, 2, 1, 3, 1, 3], tray: 7 };
    const info = analyze(puzzle);
    return { level: lv, seed, price: puzzle.price, wallet: puzzle.wallet, tray: puzzle.tray, best: info.best, answer: info.answer, ways: info.nOptCoin, walletCoins: info.walletCoins, valid: info.nValid, nOpt: info.nOpt, relaxed: 9, attempts: 0 };
  }

  // 採点: 0 = ぴったり最少、1 = おしい（1枚多い）、2 = もっと減らせた
  function grade(coinsLeft, best) {
    const d = coinsLeft - best;
    return d <= 0 ? 0 : d === 1 ? 1 : 2;
  }

  /**
   * もっと減らせたとき、いちばん分かりやすい直し方を1つ: 少しだけ出し方を変えて、いちばん多く減るもの。
   * 正解そのものではない（続きは自分で考えられる）。直しようがなければ null。
   * 返すのは { add, drop, e }: 足す枚数・しまう枚数（種類ごと）と、直したときの結果。
   */
  function improve(puzzle, pay) {
    const mine = evaluate(puzzle, pay);
    if (!mine.valid) return null;
    const p = new Array(N).fill(0);
    let found = null;
    let bestKey = 0;
    const suffix = new Array(N + 1).fill(0);
    for (let i = N - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + puzzle.wallet[i] * DENOMS[i];
    function go(i, sum, used, moved) {
      if (sum + suffix[i] < puzzle.price) return;
      if (i === N) {
        const e = moved > 0 ? evaluate(puzzle, p) : null;
        if (!e || !e.valid || e.coinsLeft >= mine.coinsLeft) return;
        // 出したお金と同じお金が、そのまま返ってくる払い方（1000円札も出して、おつり1000円）は、手本にしない
        if (p.some((c, k) => c > 0 && e.changeCounts[k] > 0)) return;
        // 1枚動かすごとに何枚減るか。同じなら、動かす枚数の少ないほう、しまうより足すほう
        const key = (mine.coinsLeft - e.coinsLeft) / moved - moved * 1e-3 + used * 1e-4;
        if (key > bestKey) {
          bestKey = key;
          found = { add: p.map((c, k) => Math.max(0, c - pay[k])), drop: p.map((c, k) => Math.max(0, pay[k] - c)), e };
        }
        return;
      }
      const max = Math.min(puzzle.wallet[i], puzzle.tray - used);
      for (let k = 0; k <= max; k++) {
        p[i] = k;
        go(i + 1, sum + k * DENOMS[i], used + k, moved + Math.abs(k - pay[i]));
      }
      p[i] = 0;
    }
    go(0, 0, 0, 0);
    return found;
  }

  // 今日の5問。日本時間の日付（YYYY-MM-DD）から決まる。1問ずつ、1つか2つだけむずかしくなる。
  // 12月24日までは、3問目から急にむずかしかった。前の日の問題は変えない。
  const GENTLE_FROM = '2026-12-25';
  function dailyLevels(ymd) {
    const r = rng(hash('otsuri:daily:' + ymd));
    if (ymd >= GENTLE_FROM) return [1, 2, 3, 4 + Math.floor(r() * 2), 6 + Math.floor(r() * 3)];
    return [1, 2 + Math.floor(r() * 2), 4 + Math.floor(r() * 2), 6 + Math.floor(r() * 2), 8 + Math.floor(r() * 4)];
  }
  function dailyPuzzle(ymd, index) {
    return generate(dailyLevels(ymd)[index], 'd' + ymd + '#' + index);
  }
  function daily(ymd) {
    return dailyLevels(ymd).map((lv, i) => generate(lv, 'd' + ymd + '#' + i));
  }

  const api = {
    DENOMS, FIRST_COIN, MAX_LEVEL, MAX_TRAY,
    rng, hash, total, pieces, coinCount, makeChange, evaluate, solve, lazyPay, smallFirstPay, idealPay, analyze,
    levelSpec, generate, grade, improve, dailyLevels, dailyPuzzle, daily,
  };
  root.OtsuriLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
