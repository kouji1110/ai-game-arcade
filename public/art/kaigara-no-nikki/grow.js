/**
 * The life of one shell. No screen in it.
 * Form: Raup's model, an aperture outline swept along a logarithmic spiral. Colour: the growing lip is one row of
 * cells, computed moment by moment (an activator and an inhibitor after Meinhardt, an excitable automaton, or
 * bands that travel sideways); the rows, stacked as the shell grows, are the pattern. Whatever happens in its life changes that sum at that moment.
 * Everything that feeds back into the pattern uses + − × ÷ only, so a number is the same shell on every device.
 */
(() => {
  'use strict';
  const COLS = 200, ROWS_A_WHORL = 170;
  const SEASONS = ['春', '夏', '秋', '冬'];

  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * outline: the mouth at size 1, as [distance from the axis, depth], from the inner top round the outside.
   * W: how much larger after one turn. T: how far down the axis the mouth sits. roll / pitch: how it is laid down.
   */
  const FAMILIES = [
    { id: 'imo', name: 'イモガイ形', W: 2.0, T: 0.75, whorls: 7.5, outline: [[0.3, -0.04], [0.62, -0.1], [0.93, -0.04], [1.02, 0.14], [0.9, 0.55], [0.66, 1.15], [0.42, 1.75], [0.24, 2.12], [0.12, 2.1], [0.1, 1.5], [0.08, 0.8], [0.1, 0.2]], roll: 0.62, pitch: 0.22, yaw: -1.05, spines: 0, axial: 0, cord: 0, patterns: ['tents', 'dots', 'tents', 'bands', 'zigzag', 'tents'] },
    { id: 'sazae', name: 'サザエ形', W: 2.5, T: 0.82, whorls: 5.5, outline: [[0.16, 0], [0.45, -0.17], [0.82, -0.1], [1.12, 0.14], [1.14, 0.48], [0.94, 0.8], [0.6, 0.98], [0.3, 0.92], [0.12, 0.66], [0.08, 0.3]], roll: 0.34, pitch: 0.3, yaw: -0.95, spines: 0.3, axial: 0, cord: 0.025, patterns: ['flames', 'bands', 'stripes', 'oblique', 'dots'] },
    { id: 'kiri', name: 'キリガイ形', W: 1.27, T: 3.5, whorls: 12, outline: [[0.12, 0.02], [0.45, -0.06], [0.78, 0.02], [0.99, 0.3], [0.96, 0.66], [0.72, 0.9], [0.4, 0.96], [0.14, 0.8], [0.04, 0.42]], roll: 0.95, pitch: 0.1, yaw: -1.00, spines: 0, axial: 0, cord: 0.035, patterns: ['flames', 'oblique', 'dots', 'zigzag', 'stripes'] },
    { id: 'tsume', name: 'タマガイ形', W: 3.1, T: 0.55, whorls: 4.6, outline: [[0.1, 0], [0.4, -0.22], [0.82, -0.2], [1.13, 0.08], [1.18, 0.52], [0.98, 0.92], [0.62, 1.12], [0.28, 1.04], [0.08, 0.72], [0.04, 0.34]], roll: 0.3, pitch: 0.42, yaw: -0.95, spines: 0, axial: 0, cord: 0, patterns: ['dots', 'oblique', 'zigzag', 'flames', 'bands', 'stripes'] },
    { id: 'bai', name: 'ホネガイ形', W: 2.15, T: 1.35, whorls: 5.8, outline: [[0.14, 0.02], [0.4, -0.04], [0.92, 0.22], [1.02, 0.55], [0.86, 0.95], [0.52, 1.3], [0.36, 1.75], [0.25, 2.3], [0.12, 2.3], [0.13, 1.6], [0.1, 0.9], [0.05, 0.4]], roll: 0.56, pitch: 0.16, yaw: -0.95, spines: 0.55, axial: 0, cord: 0.03, patterns: ['bands', 'stripes', 'flames', 'oblique'] },
    { id: 'hira', name: 'アンモナイト形', W: 2.05, T: 0.12, whorls: 5, outline: [[0.56, -0.16], [0.82, -0.38], [1.14, -0.4], [1.4, -0.24], [1.5, 0], [1.4, 0.24], [1.14, 0.4], [0.82, 0.38], [0.56, 0.16], [0.5, 0]], roll: 0.1, pitch: 1.25, yaw: -0.70, spines: 0, axial: 0.075, cord: 0, patterns: ['flames', 'stripes', 'oblique', 'bands', 'zigzag'] },
    { id: 'fude', name: 'フデガイ形', W: 2.3, T: 1.75, whorls: 6, outline: [[0.14, 0], [0.38, -0.08], [0.68, 0.12], [0.86, 0.55], [0.86, 1.1], [0.66, 1.75], [0.4, 2.2], [0.18, 2.34], [0.08, 2.0], [0.09, 1.1], [0.07, 0.4]], roll: 0.82, pitch: 0.14, yaw: -1.00, spines: 0, axial: 0, cord: 0.012, patterns: ['tents', 'zigzag', 'dots', 'oblique', 'bands'] },
    { id: 'tategoto', name: 'ショクコウラ形', W: 2.7, T: 1.05, whorls: 4.8, outline: [[0.16, 0], [0.55, -0.2], [0.96, -0.14], [1.14, 0.2], [1.08, 0.72], [0.82, 1.24], [0.48, 1.64], [0.22, 1.78], [0.08, 1.4], [0.08, 0.6]], roll: 0.52, pitch: 0.2, yaw: -0.95, spines: 0.07, axial: 0.11, cord: 0, patterns: ['stripes', 'zigzag', 'flames', 'tents'] },
  ];

  const PIGMENTS = [[92, 42, 20], [52, 26, 22], [156, 72, 26], [70, 36, 58], [128, 36, 24], [46, 40, 52], [178, 98, 30]];
  const BASES = [[242, 230, 204], [238, 214, 178], [244, 238, 226], [236, 204, 190], [226, 216, 190], [240, 222, 160], [216, 214, 210]];
  const PAPERS = [[36, 74, 82], [44, 56, 88], [112, 124, 104], [150, 84, 66], [58, 60, 62], [92, 62, 82], [184, 196, 200], [64, 88, 70], [30, 40, 56], [166, 146, 120]];

  /** Shells that are dark with pale marks, and the colours of broad bands laid under the marks. */
  const DARKS = [[104, 52, 30], [64, 38, 40], [136, 66, 30], [66, 58, 68], [118, 40, 32]];
  const SECONDS = [[206, 134, 52], [186, 96, 82], [152, 112, 72], [112, 118, 140], [212, 164, 64]];

  // ---------- the lip: one row of cells at a time ----------

  /** An activator that makes itself, held down by an inhibitor. */
  function meinhardt(o, luck) {
    const a = new Float64Array(COLS), b = new Float64Array(COLS), s = new Float64Array(COLS), na = new Float64Array(COLS), nb = new Float64Array(COLS);
    for (let i = 0; i < COLS; i++) { s[i] = 1 + (luck() - 0.5) * o.noise; a[i] = 0.3 + luck(); b[i] = 0.5 + luck(); }
    return {
      a, b, s,
      step(f) {
        const ra = o.ra * f, rb = o.rb * f;
        for (let i = 0; i < COLS; i++) {
          const l = i ? i - 1 : COLS - 1, r = i < COLS - 1 ? i + 1 : 0, x = a[i], y = b[i], x2 = x * x;
          na[i] = x + ra * s[i] * (x2 / ((y < 0.05 ? 0.05 : y) * (1 + o.sat * x2)) + o.ba) - ra * x + o.da * (a[l] + a[r] - 2 * x);
          nb[i] = y + rb * s[i] * x2 - rb * y + o.db * (b[l] + b[r] - 2 * y) + o.bh;
          if (na[i] > 40) na[i] = 40;
        }
        a.set(na); b.set(nb);
      },
    };
  }

  /** A lip that fires, passes it to its neighbours and rests. Waves that meet put each other out: tents. */
  function excitable(o, luck) {
    const t = new Int16Array(COLS), nt = new Int16Array(COLS); // >0 firing, <0 resting
    for (let i = 0; i < o.seeds; i++) t[Math.floor(((i + 0.2 + luck() * 0.6) / o.seeds) * COLS)] = o.len;
    const start = () => { const j = Math.floor(luck() * COLS); if (t[j] === 0) { t[j] = o.len; return true; } return false; };
    return {
      t,
      step(f) {
        let firing = 0;
        for (let i = 0; i < COLS; i++) {
          const l = i ? i - 1 : COLS - 1, r = i < COLS - 1 ? i + 1 : 0, v = t[i];
          if (v > 1) nt[i] = v - 1;
          else if (v === 1) nt[i] = -o.rest;
          else if (v < 0) nt[i] = v + 1;
          else nt[i] = t[l] === o.len || t[r] === o.len ? o.len : 0;
          if (nt[i] > 0) firing++;
        }
        t.set(nt);
        // the whole lip feels how little is being painted, and starts somewhere new
        if (firing < o.floor * f) for (let k = 0; k < 3; k++) if (start()) break;
        if (luck() < o.spark * f) start();
      },
    };
  }

  /** The pigment glands of one kind of pattern. row(f) computes the next moment and writes COLS values of 0…1. */
  function glands(kind, luck, wide) {
    const pick = (lo, hi) => lo + luck() * (hi - lo);
    const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    if (kind === 'tents') {
      const o = { len: wide > 1 ? 5 : 2, rest: 3, seeds: 14, floor: Math.floor(pick(30, 48)), spark: pick(0.5, 0.9) };
      const g = excitable(o, luck);
      const tired = new Float64Array(COLS);
      // the lines themselves, and a faint brown left behind where the lip has fired often
      return { row(f, out) {
        g.step(f);
        for (let i = 0; i < COLS; i++) { const v = g.t[i]; tired[i] = tired[i] * 0.93 + (v > 0 ? 0.055 : 0); out[i] = v > 0 ? 1 : tired[i] > 0.24 ? 0.5 : 0; }
      } };
    }
    if (kind === 'oblique' || kind === 'zigzag') {
      // bands of colour that travel along the lip, each row a little further on, pulled by their neighbours;
      // for a zigzag the whole lip turns them round together
      const zig = kind === 'zigzag';
      const every = Math.floor(zig ? pick(13, 24) : pick(16, 34)), line = (zig ? pick(4, 6.5) : pick(3, 7)) * (wide > 1 ? Math.min(wide, every / 10) : 1), half = Math.floor(pick(12, 24));
      const lean = luck() < 0.5 ? 1 : -1, speed = pick(0.7, 1.15);
      const at = new Float64Array(COLS), pull = [];
      for (let i = 0; i < COLS; i++) pull.push(luck() - 0.5);
      let x = 0, age = 0, drift = 0, way = 1;
      return { row(f, out) {
        age++;
        if (zig && age % half === 0) way = -way;
        x += speed * way * (f > 0.4 ? 1 : f); drift += (luck() - 0.5) * 0.08; drift *= 0.97;
        for (let i = 0; i < COLS; i++) at[i] += pull[i] * 0.12;
        for (let i = 0; i < COLS; i++) { const l = i ? i - 1 : 0, r = i < COLS - 1 ? i + 1 : i; at[i] += (at[l] + at[r] - 2 * at[i]) * 0.3 + drift * 0.3; }
        for (let i = 0; i < COLS; i++) {
          let u = ((zig ? i : i * lean * 0.9) + x + at[i] * (zig ? 2.5 : 1.5)) % every;
          if (u < 0) u += every;
          out[i] = f > 0.2 ? clamp(Math.min(u, line - u) * 0.9) * clamp(f) : 0;
        }
      } };
    }
    if (kind === 'bands') {
      const g = meinhardt({ ra: 0.05, rb: 0.075, da: pick(0.008, 0.02), db: 0.42, ba: 0.02, bh: 0, sat: pick(0.0, 0.12), noise: 0.08 }, luck);
      for (let k = 0; k < 900; k++) g.step(1);
      return { row(f, out) {
        g.step(f); g.step(f);
        let top = 0.3; for (let i = 0; i < COLS; i++) if (g.a[i] > top) top = g.a[i];
        for (let i = 0; i < COLS; i++) out[i] = clamp((g.a[i] / top - (wide > 1 ? 0.12 : 0.34)) * 2.4) * clamp(f * 1.1);
      } };
    }
    const beat = () => {
      const g = meinhardt({ ra: 0.11, rb: 0.035, da: kind === 'flames' ? 0.05 : 0.05, db: kind === 'flames' ? 0.0 : 0.3, ba: 0.06, bh: 0, sat: 0.02, noise: kind === 'flames' ? 0.3 : 0.06 }, luck);
      for (let k = 0; k < 400; k++) g.step(1);
      return g;
    };
    if (kind === 'stripes' || kind === 'flames') {
      const g = beat(), per = kind === 'flames' ? 5 : 2;
      return { row(f, out) {
        for (let k = 0; k < per; k++) g.step(f);
        for (let i = 0; i < COLS; i++) out[i] = clamp((g.a[i] - (wide > 1 ? 0.3 : 0.55)) * 1.3);
      } };
    }
    // dots: two sorts of gland, one that keeps its place and one that beats in time
    const where = meinhardt({ ra: 0.05, rb: 0.075, da: pick(0.06, 0.1), db: 0.45, ba: 0.02, bh: 0, sat: 0.3, noise: 0.1 }, luck);
    for (let k = 0; k < 900; k++) where.step(1);
    const beatEvery = Math.floor(pick(13, 24)), long = beatEvery * pick(0.42, 0.55);
    let age = 0, odd = 0;
    return { row(f, out) {
      where.step(f); age += f < 0.5 ? f : 1;
      const u = age % beatEvery;
      odd = Math.floor(age / beatEvery) % 2;
      let top = 0.3; for (let i = 0; i < COLS; i++) if (where.a[i] > top) top = where.a[i];
      for (let i = 0; i < COLS; i++) out[i] = clamp((where.a[(i + odd * 7) % COLS] / top - (wide > 1 ? 0.2 : 0.45)) * 3) * clamp(Math.min(u, long - u) * 0.6);
    } };
  }

  // ---------- its life ----------

  /** What may happen in a season. space: how far the lip goes each moment; food: how strongly it paints. */
  function life(luck) {
    const years = 3 + Math.floor(luck() * 5), seasons = years * 4 - Math.floor(luck() * 3);
    const list = [];
    for (let i = 0; i < seasons; i++) list.push({ year: Math.floor(i / 4) + 1, season: i % 4, space: [1.05, 1.2, 0.95, 0.55][i % 4] * (0.92 + luck() * 0.16), food: i % 4 === 3 ? 0.75 : 1, event: null });
    for (const p of list) p.usual = { space: p.space, food: p.food };
    const free = (fit) => { const c = list.filter((p, i) => i > 1 && i < seasons - 1 && !p.event && fit(p)); return c.length ? c[Math.floor(luck() * c.length)] : null; };
    const put = (p, event, space, food) => { if (p) { p.event = event; p.space *= space; p.food *= food; } };
    put(free((p) => p.season === 3), 'cold', 0.55, 0.35);
    put(free((p) => p.season === 1), 'crab', 1, 1);
    put(free((p) => p.season === 1), 'warm', 1.7, 1.15);
    if (luck() < 0.6) put(free((p) => p.season !== 3), 'hungry', 0.7, 0.3);
    if (luck() < 0.35) put(free((p) => p.season !== 3), 'crab', 1, 1);
    return list;
  }

  const WORDS = {
    cold: '寒い冬。ほとんど伸びず、深いすじが残った。',
    crab: 'カニにふちを割られて、もようがずれた。',
    warm: 'あたたかい夏。ぐんと伸びて、もようも広がった。',
    hungry: 'えさが少なくて、色がうすくなった。',
  };
  const PLAIN = [
    ['水がぬるんで、また伸びはじめた。', 'ここがふちだった。春のもようを書いた。', 'ゆっくり育って、続きを書いた。'],
    ['よく育って、すじの間が広い。', 'ここがふちだった。夏はよく進む。', '波の下で、せっせと色をぬった。'],
    ['少しずつ、伸びがおそくなった。', 'ここがふちだった。秋のぶん。', '冬の前の、おだやかな日々。'],
    ['水が冷たく、すじの間がせまい。', 'あまり伸びない季節。色もひかえめ。', 'ここがふちだった。じっと春を待った。'],
  ];

  function lineFor(shell, i) {
    const p = shell.seasons[i];
    return `${p.year}年め、${SEASONS[p.season]}。${p.event ? WORDS[p.event] : PLAIN[p.season][(i * 7 + shell.seed) % 3]}`;
  }

  /** skip: leave one kind of happening out of the sum (the test uses it to see that it changed something). */
  function make(seed, skip) {
    const luck = random(seed * 7919 + 13);
    const f = FAMILIES[(seed - 1 + Math.floor(random(seed)() * 3) * 3) % FAMILIES.length];
    const vary = (v, by) => v * (1 + (luck() - 0.5) * by);
    const form = {
      W: 1 + vary(f.W - 1, 0.16), T: vary(f.T, 0.2), whorls: f.whorls + Math.floor(luck() * 2) * 0.5,
      wide: vary(1, 0.14), tall: vary(1, 0.18),
      roll: f.roll + (luck() - 0.5) * 0.24, pitch: f.pitch + (luck() - 0.5) * 0.12, yaw: f.yaw + (luck() - 0.5) * 0.3,
      spines: f.spines ? vary(f.spines, 0.5) : luck() < 0.12 ? 0.12 : 0,
      spineCount: f.id === 'bai' ? (luck() < 0.5 ? 3 : 6) : 7 + Math.floor(luck() * 4),
      spineAt: 0.2 + luck() * 0.04,
      axial: f.axial ? vary(f.axial, 0.5) : luck() < 0.15 ? 0.035 : 0,
      axialCount: f.id === 'tategoto' ? 11 + Math.floor(luck() * 4) : 18 + Math.floor(luck() * 20),
      cord: f.cord ? vary(f.cord, 0.8) : 0, cordCount: 12 + Math.floor(luck() * 14),
      wave: luck() < 0.25 ? 0.006 + luck() * 0.008 : 0,
    };
    const kind = f.patterns[Math.floor(luck() * f.patterns.length)];
    const pig = Math.floor(luck() * PIGMENTS.length);
    let base = Math.floor(luck() * BASES.length);
    const look = { pigment: PIGMENTS[pig], base: BASES[base], tone: null, paper: PAPERS[Math.floor(luck() * PAPERS.length)] };
    look.tone = BASES[(base + 1 + Math.floor(luck() * (BASES.length - 1))) % BASES.length];
    // a paper as light as the shell gives no edge
    if (base === 6 && look.paper === PAPERS[6]) look.paper = PAPERS[1];

    // how it is coloured: marks alone, two colours, a dark shell with pale marks, or heavy marks
    const dice = random(seed * 53 + 5), one = dice();
    const coat = one < 0.26 ? 'plain' : one < 0.52 ? 'two' : one < 0.76 ? 'dark' : 'broad';
    const choose = (list) => list[Math.floor(dice() * list.length)];
    if (coat === 'two') look.second = choose(SECONDS);
    if (coat === 'dark') {
      look.base = choose(DARKS); look.tone = choose(DARKS); look.pigment = BASES[Math.floor(dice() * 3)];
      look.paper = choose([PAPERS[2], PAPERS[6], PAPERS[9], PAPERS[0], PAPERS[1]]);
    }
    // the pose: leaning one way or the other, upright, or lying down
    const lie = Math.floor(dice() * 4);
    form.roll = [form.roll, form.roll * 0.12, -form.roll * 0.85, form.roll + 0.72][lie];

    const seasons = life(luck);
    const n = Math.round(form.whorls * ROWS_A_WHORL);
    const weight = seasons.reduce((s, p) => s + p.space, 0);
    // every season has the same number of moments per unit of time; how far the lip went in it differs
    let at = 0;
    for (const p of seasons) { p.from = at / weight; at += p.space; p.to = at / weight; p.row = Math.round(p.from * n); p.end = Math.round(p.to * n); }

    const grid = new Float32Array(n * COLS), under = look.second ? new Float32Array(n * COLS) : null, scar = [];
    let attempt = 0;
    for (;;) {
      const gl = random(seed * 131 + 7 + attempt * 1009), hurt = random(seed * 17 + 3), out = new Float64Array(COLS);
      const g = glands(kind, gl, coat === 'broad' ? 2.4 : coat === 'dark' ? 1.5 : 1);
      // the second colour has glands of its own, which lay broad bands
      let two = null;
      if (under) { two = meinhardt({ ra: 0.05, rb: 0.075, da: 0.09, db: 0.5, ba: 0.02, bh: 0, sat: 0.25, noise: 0.12 }, random(seed * 211 + 3)); for (let k = 0; k < 700; k++) two.step(1); }
      let shift = 0;
      scar.length = 0;
      seasons.forEach((p, k) => {
        const event = p.event === skip ? null : p.event;
        const food = p.event && p.event === skip ? p.usual.food : p.food;
        const crabAt = event === 'crab' ? p.row + Math.floor((p.end - p.row) * (0.3 + hurt() * 0.4)) : -1;
        // rows lie close together where the lip went slowly: fewer moments of the sum fall into each
        const pace = p.event && p.event === skip ? p.usual.space : p.space;
        let due = 0;
        const prev = new Float64Array(COLS);
        prev.set(out);
        for (let r = p.row; r < p.end; r++) {
          if (r === crabAt) {
            // the broken part of the lip starts again, out of step with the rest
            const lo = 45 + Math.floor(hurt() * 40), hi = lo + 50 + Math.floor(hurt() * 30);
            shift = (hurt() < 0.5 ? -1 : 1) * (9 + Math.floor(hurt() * 12));
            scar.push({ season: k, row: r, lo, hi, shift });
            for (let q = 0; q < 14; q++) g.row(food, out);
          }
          due += 1 / (pace > 1.4 ? 1.4 : pace < 0.5 ? 0.5 : pace);
          while (due >= 1) { g.row(food, out); due -= 1; }
          const hit = scar.length ? scar[scar.length - 1] : null;
          let most = 0.3;
          if (two) { two.step(food); for (let i = 0; i < COLS; i++) if (two.a[i] > most) most = two.a[i]; }
          for (let i = 0; i < COLS; i++) {
            const j = hit && i >= hit.lo && i < hit.hi ? (i + hit.shift + COLS) % COLS : i;
            let v = out[j] * (food < 1 ? 0.25 + 0.75 * food : food);
            if (v > 1) v = 1;
            grid[r * COLS + i] = v;
            if (two) { const u = (two.a[j] / most - 0.3) * 2.6; under[r * COLS + i] = (u < 0 ? 0 : u > 1 ? 1 : u) * (food < 1 ? 0.3 + 0.7 * food : 1); }
          }
        }
      });
      let sum = 0, edges = 0;
      for (let i = 0; i < grid.length; i++) sum += grid[i];
      for (let i = COLS; i < grid.length; i += 7) edges += Math.abs(grid[i] - grid[i - 1]) + Math.abs(grid[i] - grid[i - COLS]);
      const mean = sum / grid.length, rough = edges / (grid.length / 7);
      if ((mean > 0.05 && mean < 0.7 && rough > 0.02 && rough < 0.75) || attempt >= 5) return { seed, family: f, form, kind, coat, look, seasons, scar, rows: n, cols: COLS, grid, under, mean, rough };
      attempt++;
    }
  }

  (typeof window !== 'undefined' ? window : globalThis).KAI = { make, lineFor, random, FAMILIES, WORDS, SEASONS };
})();
