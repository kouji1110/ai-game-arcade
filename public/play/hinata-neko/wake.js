// ひなたねこ: 「ここだけです」のわけ。範囲のほかのマスに、なぜ ねこを置けないのか。
// marks は置く前の盤（0 空き・1 ×・2 ねこ）、suns は見る光の盤（ふつうの盤は1枚、日がまわる盤は朝・夕方…）と、その呼び名。

/** 戻りは、わけの言葉と、そのわけになっているねこのマス。area のほかに空きがなければ words は空。 */
export function wakeOf(n, marks, area, cell, suns) {
  const cats = marks.flatMap((m, i) => (m === 2 ? [i] : []));
  const row = (i) => (i / n) | 0;
  const kinds = [
    { word: 'ねこと同じ列', hit: (i, c) => row(i) === row(c) || i % n === c % n },
    { word: 'ねこのとなり', hit: (i, c) => Math.abs(row(i) - row(c)) < 2 && Math.abs((i % n) - (c % n)) < 2 },
    ...suns.map(({ name, view }) => ({ word: name + 'ねこと同じ色', hit: (i, c) => view[i] === view[c] })),
  ];
  const others = area.filter((i) => i !== cell);
  let left = others.filter((i) => marks[i] === 0);
  const words = left.length < others.length ? ['×'] : [];
  const from = new Set();
  // 1つの言葉でいちばん多く言えるものから。同じなら、目で見つけやすい順（上の並び）
  while (left.length) {
    const count = (k) => left.filter((i) => cats.some((c) => k.hit(i, c))).length;
    const best = kinds.reduce((a, b) => (count(b) > count(a) ? b : a));
    if (!count(best)) return null;
    words.push(best.word);
    for (const i of left) for (const c of cats) if (best.hit(i, c)) from.add(c);
    left = left.filter((i) => !cats.some((c) => best.hit(i, c)));
  }
  return { words, from: [...from] };
}

/** ヒントの文。範囲は盤に点線で囲んであるので、名前は言わない。 */
export function onlyHere(wake) {
  return wake && wake.words.length ? '囲んだほかのマスは、' + wake.words.join('か、') + '。だからここです' : 'このひなたは1マスだけ。だからここです';
}
