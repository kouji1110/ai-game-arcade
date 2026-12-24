/* ろうそくの燃えかた。絵のことは、ここでは何も知らない。
   ろうそくは、まわりの角度ごとの、ふちの高さ rim[] と、おもてに固まったろうの厚さ skin[y][角度] でできている。
   火は、すきま風の向きへかたむき、その側のふちを先にとかす。低くなったふちから、たまったろうがあふれて、
   おもてを流れながら冷えて固まる。だれも、ろうの形を描いていない。長さの単位は、ろうそくの半径を1とする。 */
(function (root) {
  'use strict';
  const N = 72; // まわりの分けかた
  const DY = 0.05; // たての分けかた
  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** 番号から、その晩の部屋: ろうそくの形と、すきま風 */
  function room(seed) {
    const r = random(seed * 7919 + 13);
    const from = Math.PI + (r() - 0.5) * 2.5; // 見ている人のほうへ、すこし寄る
    const kind = Math.floor(r() * 4);
    return {
      seed,
      tall: 5.2 + r() * 2.6,
      from, // 風が吹いてくる向き
      wind: [0.05, 0.3, 0.55, 0.9][kind] * (0.8 + r() * 0.4),
      gust: 0.2 + r() * 0.8,
      turn: r() < 0.35 ? (r() - 0.5) * 3 : (r() - 0.5) * 0.5, // 燃えつきるまでに、風の向きがどれだけ変わるか
      lean: (r() - 0.5) * 0.05,
      wax: Math.floor(r() * 5),
      dish: Math.floor(r() * 4),
      wall: Math.floor(r() * 4),
      thing: Math.floor(r() * 5),
      kind,
      rnd: random(seed * 104729 + 7),
    };
  }
  function begin(q) {
    const rows = Math.ceil((q.tall + 1) / DY);
    return {
      q, rows,
      rim: Float32Array.from({ length: N }, (_, i) => q.tall + Math.sin(i * 0.7 + q.seed) * 0.02),
      skin: new Float32Array(rows * N),
      foot: new Float32Array(N), // 皿の上に広がったろう
      want: 0.05, pool: 0.05, age: 0, wick: q.tall + 0.35, drops: [], lost: 0, dir: q.from, blow: 0,
    };
  }
  const ang = (i) => (i / N) * Math.PI * 2;
  /** いまの風: 向きと強さ */
  function wind(s) {
    const q = s.q, t = s.age;
    const g = Math.sin(t * 9.1 + q.seed) * Math.sin(t * 23.7 + q.seed * 2) * Math.sin(t * 4.3);
    return { dir: q.from + q.turn * t + Math.sin(t * 5 + q.seed) * 0.35, force: Math.max(0, q.wind * (0.75 + q.gust * g)) };
  }
  /** dt: 0から1までの、燃えつきるまでの進み */
  function step(s, dt) {
    const q = s.q, w = wind(s), to = w.dir + Math.PI;
    s.age += dt; s.dir = to; s.blow = w.force;
    const burn = q.tall * 0.86 * dt; // 火の下がる速さ
    let low = 0, mean = 0;
    for (let i = 0; i < N; i++) { if (s.rim[i] < s.rim[low]) low = i; mean += s.rim[i] / N; }
    const level = q.tall - q.tall * 0.86 * s.age; // 火の高さが決める、とける面
    s.wick = level + 0.34;
    let melt = 0;
    for (let i = 0; i < N; i++) {
      // 火がかたむいた側ほど熱い。ふちは、火より高く残るほど、横から照らされてとける
      const near = 0.55 + 0.45 * Math.cos(ang(i) - to);
      const heat = 1 + w.force * (near * 2.1 - 0.95);
      const above = s.rim[i] - level;
      const d = burn * Math.max(0, heat * (0.45 + Math.max(0, above) * 2.1 / (1 + w.force)));
      s.rim[i] -= d; melt += d;
    }
    for (let k = 0; k < 2; k++) { const old = s.rim.slice(); for (let i = 0; i < N; i++) s.rim[i] = old[i] * 0.86 + (old[(i + 1) % N] + old[(i + N - 1) % N]) * 0.07; }
    s.pool += (melt / N) * 1.15 + burn * 0.35 - burn * 0.62; // とけた分から、燃えた分をひく
    s.level = level;
    // いちばん低いふちをこえたら、そこからあふれる
    low = 0; for (let i = 0; i < N; i++) if (s.rim[i] < s.rim[low]) low = i;
    const room_ = Math.max(0.045, (s.rim[low] - level) * 0.5 + 0.13);
    if (s.pool > room_ + s.want * 0.6) {
      const out = Math.min(s.pool - room_ * 0.55, 0.03 + s.want);
      s.want = 0.02 + q.rnd() * 0.12; // つぎにあふれるまでに、どれだけたまるか
      s.pool -= out;
      const at = (low + Math.round((q.rnd() - 0.5) * 11) + N) % N;
      s.drops.push({ a: at, y: s.rim[at], m: Math.min(1.25, out * 9), v: 1, hot: 1 });
      s.rim[at] -= 0.05; s.rim[(at + 1) % N] -= 0.03; s.rim[(at + N - 1) % N] -= 0.03; // 流れた所は、みぞになる
    }
    // 流れるしずく: 前に固まったすじのわきを通り、冷えながら細くなる
    for (const d of s.drops) {
      const n = Math.max(1, Math.round(dt * 1700 * d.hot));
      for (let k = 0; k < n && d.m > 0.004; k++) {
        const row = Math.floor(d.y / DY);
        if (row <= 0) { spread(s, d.a, d.m); d.m = 0; break; }
        const at = (i) => s.skin[row * N + ((i + N) % N)] + (s.skin[(row - 1) * N + ((i + N) % N)] || 0);
        const l = at(d.a - 1), m = at(d.a), r = at(d.a + 1);
        if (m > l + 0.17 && l <= r) d.a = (d.a - 1 + N) % N; else if (m > r + 0.17) d.a = (d.a + 1) % N;
        const leave = d.m * (0.004 + 0.012 * (1 - d.hot)) + 0.0012;
        const wide = 1.25 + d.m * 0.9;
        for (let j = -4; j <= 4; j++) { const g = Math.exp(-(j * j) / (wide * wide)); if (g > 0.03 && row < s.rows) s.skin[row * N + ((d.a + j + N) % N)] += leave * g * 8; }
        d.m -= leave; d.y -= DY * 0.5; d.hot *= 0.9972;
        if (d.hot < 0.34 || d.m < 0.06) { blob(s, d, row); d.m = 0; }
      }
    }
    s.drops = s.drops.filter((d) => d.m > 0.004);
  }
  /** 冷えて止まったしずくの先は、丸くふくらむ */
  function blob(s, d, row) {
    const r = 1.7 + d.m * 1.6;
    for (let y = -5; y <= 5; y++) for (let j = -4; j <= 4; j++) { const g = Math.exp(-(j * j + y * y * 0.6) / (r * r)), k = row + y; if (k >= 0 && k < s.rows) s.skin[k * N + ((d.a + j + N) % N)] += (0.05 + d.m * 0.16) * g; }
  }
  function spread(s, a, m) { for (let j = -9; j <= 9; j++) s.foot[(a + j + N) % N] += m * 0.12 * Math.exp(-(j * j) / 22); }
  root.MELT = { N, DY, room, begin, step, wind, random };
})(typeof window === 'undefined' ? globalThis : window);
