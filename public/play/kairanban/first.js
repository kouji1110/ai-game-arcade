// 回覧板: 説明を読むかわりに、遊んで覚える小さな町（3〜5軒）。
// 初めての人には「home」、新しい決まりの家や坂が出てくる町の前には、その決まりの町を1つ。
// 時間・レベル・記録には数えない。へい（黒い棒）は、見て、通ろうとすれば分かるので、町は作らない。
(function (root) {
  'use strict';

  const TOWNS = {
    // おすそわけの日: 右へ出ておでんを受けとり、3軒のうちに、下の段のじいちゃんへ。
    // 先に下へ行くと「まだ？」と言われる。1本でかけば分かる
    osusowake: { cols: 3, rows: 2, start: 0, solution: [0, 1, 2, 5, 4, 3], pairs: [{ food: 'oden', from: 1, to: 4, k: 3 }], label: 'おすそわけ', line: 'おでんは冷めないうちに' },
    // 右へ、右へとのばしていけば、ひと回りできる
    home: { cols: 3, rows: 2, start: 0, solution: [0, 1, 2, 5, 4, 3], label: 'はじめの町', line: '全部の家に1回ずつ' },
    // となりの紫の家へ行きたくなる。先に行こうとすると、ことわられる
    chatty: { cols: 2, rows: 2, start: 0, solution: [0, 2, 3, 1], kind: { 1: 1 }, label: '長話の家', line: '長話の家はさいごに' },
    // 下へは矢印が逆、右へは矢印のとおり
    slope: { cols: 2, rows: 2, start: 0, solution: [0, 1, 3, 2], oneR: { 0: 1 }, oneD: { 0: 2 }, label: '坂', line: '坂は矢印の向きだけ' },
    // 2軒とどけると、帰ってくる
    absent: { cols: 2, rows: 2, start: 3, solution: [3, 1, 0, 2], kind: { 2: 2 }, label: '留守の家', line: '留守の家は半分とどけてから' },
    // 2軒とどけると、寝てしまう
    early: { cols: 2, rows: 2, start: 1, solution: [1, 0, 2, 3], kind: { 0: 3 }, label: '早寝の家', line: '早寝の家は半分までに' },
  };

  function fill(n, some) {
    const a = new Array(n).fill(0);
    for (const k in some || {}) a[k] = some[k];
    return a;
  }
  function town(type) {
    const t = TOWNS[type];
    const n = t.cols * t.rows;
    return {
      cols: t.cols,
      rows: t.rows,
      open: new Array(n).fill(1),
      kind: fill(n, t.kind),
      wallR: fill(n),
      wallD: fill(n),
      oneR: fill(n, t.oneR),
      oneD: fill(n, t.oneD),
      start: t.start,
      n,
      half: Math.ceil((n - 1) / 2),
      solution: t.solution.slice(),
      pairs: t.pairs,
      rules: type === 'home' || t.pairs ? [] : [type],
      tiny: type,
      label: t.label,
      line: t.line,
    };
  }

  root.KairanFirst = { town, types: Object.keys(TOWNS) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
