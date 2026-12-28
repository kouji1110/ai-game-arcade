/**
 * 「お先に失礼します」のきまり。56の窓に1人ずつ。まわり8つの窓のうち need 人が帰ったら、その人も帰る。
 * 絵のことは何も知らない（draw.js と index.html が使い、tests/osaki-ni.test.ts が確かめる）。
 */
(function (root) {
  'use strict';
  const COLS = 7, ROWS = 8, N = COLS * ROWS;
  const rng = (seed) => { let s = (Math.imul(seed, 2654435761) ^ 0x9e3779b9) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const around = Array.from({ length: N }, (_, i) => {
    const x = i % COLS, y = Math.floor(i / COLS), out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < COLS && y + dy >= 0 && y + dy < ROWS) out.push(i + dx + dy * COLS);
    return out;
  });

  /** だれに声をかけると、何番めにだれが帰るか。gone: もう帰った人。返すのは、順番ごとの並び（はじめは本人）。 */
  function spread(need, gone, first) {
    if (gone.has(first)) return [];
    const out = new Set(gone).add(first), waves = [[first]];
    for (;;) {
      const next = [];
      for (let i = 0; i < N; i++) if (!out.has(i) && around[i].filter((j) => out.has(j)).length >= need[i]) next.push(i);
      if (!next.length) return waves;
      for (const i of next) out.add(i);
      waves.push(next);
    }
  }
  /** 声をかけた人たちから、だれが帰るか。何度も数えるので、列のまま速く。 */
  function reach(need, firsts) {
    const seen = new Uint8Array(N), miss = Int8Array.from(need), todo = [...firsts], gone = new Set();
    for (const i of todo) seen[i] = 1;
    while (todo.length) { const i = todo.pop(); gone.add(i); for (const j of around[i]) if (!seen[j] && --miss[j] <= 0) { seen[j] = 1; todo.push(j); } }
    return gone;
  }

  /** いちばん少なくて何人に声をかければ、全員が帰るか（2人まで探す。見つからなければ 3）。 */
  function fewest(need) {
    const one = around.map((_, i) => reach(need, [i])), ways = one.flatMap((g, i) => (g.size === N ? [[i]] : []));
    if (ways.length) return { n: 1, ways, one };
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) if (one[a].size + one[b].size > 8 && !one[a].has(b) && reach(need, [a, b]).size === N) ways.push([a, b]);
    return { n: ways.length ? 2 : 3, ways, one };
  }

  /** 番号ごとのビル。たいていの人は、声をかけても近くの数人しか帰らない。全員が帰る1人（3の倍数の番号では2人）が、どこかにいる。 */
  function building(seed) {
    const rand = rng(seed), pair = seed % 3 === 0;
    for (let tries = 1; ; tries++) {
      const need = around.map((near) => { const r = rand(); return Math.min(near.length, r < 0.2 ? 1 : r < 0.5 ? 2 : r < 0.85 ? 3 : r < 0.96 ? 4 : 6); });
      const sizes = around.map((_, i) => reach(need, [i]).size).sort((a, b) => a - b), top = sizes[N - 1];
      if (sizes[N / 2] < 3 || sizes[N / 2] > 16 || new Set(sizes).size < 6 || (pair ? top < 20 || top === N : top < N || sizes[N - 11] === N)) continue;
      const best = fewest(need);
      if (best.n === (pair ? 2 : 1)) return { need, best, seed, tries };
    }
  }
  const api = { COLS, ROWS, N, around, rng, spread, reach, fewest, building };
  root.OSAKI = api;
})(globalThis);
