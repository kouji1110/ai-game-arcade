/**
 * One crystal, by the local model of C. A. Reiter (2005) on a hexagonal lattice. A cell holds water s; it is ice from 1 up.
 * Ice and its neighbours keep their water and gain gamma each step; the water of all other cells spreads to the six
 * neighbours (alpha). Far off the air holds beta. Only one twelfth is worked out: the lattice mirrors it. No screen in it.
 */
(() => {
  'use strict';
  const R = 190;
  const STEPS_MOST = 700; // in one slice of the fall

  let lattice = null;
  /** The twelfth: cube coordinates sorted by size (a = b + c, c ≤ b), so a is the distance from the middle. */
  function cells() {
    if (lattice) return lattice;
    const from = []; let n = 0;
    for (let a = 0; a <= R + 1; a++) { from.push(n); n += Math.floor(a / 2) + 1; }
    from.push(n);
    const index = (x, y, z) => {
      x = Math.abs(x); y = Math.abs(y); z = Math.abs(z);
      const a = Math.max(x, y, z), c = Math.min(x, y, z);
      return a > R + 1 ? -1 : from[a] + c;
    };
    const dist = new Uint16Array(n), side = new Uint16Array(n), next = new Int32Array(n * 6);
    const ways = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];
    for (let a = 0, i = 0; a <= R + 1; a++) for (let c = 0; c <= Math.floor(a / 2); c++, i++) {
      dist[i] = a; side[i] = c;
      ways.forEach(([dx, dy, dz], k) => { const j = index(a + dx, -(a - c) + dy, -c + dz); next[i * 6 + k] = j < 0 ? i : j; });
    }
    lattice = { n, from, dist, side, next, index };
    return lattice;
  }

  /** A crystal that falls through this sky. `work(steps)` goes on a little; `done` when the fall is over. */
  function make(sky) {
    const L = cells(), { n, next, dist } = L, slices = sky.slices, K = slices.length;
    const s = new Float64Array(n), u = new Float64Array(n), near = new Uint8Array(n);
    const froze = new Float32Array(n).fill(-1), first = new Float32Array(n), speed = new Float32Array(n);
    let beta = slices[0].b;
    s.fill(beta); s[0] = 1; froze[0] = 0; first[0] = 1;
    // how far the edge should be after each slice: a share of the whole for each, by how fast ice grows there
    const gains = slices.map((p) => p.gain), sum = gains.reduce((a, b) => a + b, 0);
    let acc = 0;
    const reach = gains.map((g) => 3 + (R - 12) * ((acc += g) / sum));
    const G = { R, froze, water: s, first, slices: K, step: 0, tip: 0, k: 0, done: false, marks: [0] };
    let inSlice = 0;

    G.work = (budget) => {
      for (let q = 0; q < budget && !G.done; q++) {
        const p = slices[G.k], a = p.a, g = p.g;
        const lim = L.from[Math.min(R, G.tip + 44) + 1];
        if (p.b !== beta) { const d = p.b - beta; for (let i = 0; i < n; i++) if (!near[i]) s[i] = Math.max(0, s[i] + d); beta = p.b; }
        for (let i = 0, o = 0; i < lim; i++, o += 6) {
          const r = s[i] >= 1 || s[next[o]] >= 1 || s[next[o + 1]] >= 1 || s[next[o + 2]] >= 1 || s[next[o + 3]] >= 1 || s[next[o + 4]] >= 1 || s[next[o + 5]] >= 1;
          near[i] = r ? 1 : 0; u[i] = r ? 0 : s[i];
        }
        // fresh air keeps coming from beyond: the crystal is falling
        const end = L.from[Math.min(R + 1, G.tip + 46) + 1];
        for (let i = lim; i < end; i++) { u[i] = beta; near[i] = 0; s[i] = beta; }
        const now = G.step + 1;
        for (let i = 0, o = 0; i < lim; i++, o += 6) {
          const mean = (u[next[o]] + u[next[o + 1]] + u[next[o + 2]] + u[next[o + 3]] + u[next[o + 4]] + u[next[o + 5]]) / 6;
          let v = u[i] + (a / 2) * (mean - u[i]);
          if (near[i]) v += s[i] + g;
          s[i] = v;
          if (v >= 1 && froze[i] < 0) { froze[i] = now; first[i] = v; if (dist[i] > G.tip) G.tip = dist[i]; }
        }
        G.step = now; inSlice++;
        if ((G.tip >= reach[G.k] && inSlice >= 3) || inSlice >= STEPS_MOST || G.tip >= R - 6) {
          G.marks.push(G.step); G.k++; inSlice = 0;
          if (G.k >= K) G.done = true;
          else if (G.tip >= R - 6) { while (G.k < K) { G.marks.push(G.step); G.k++; } G.done = true; }
        }
      }
      if (G.done && !G.when) finish();
      return G.done;
    };

    /** Step numbers into parts of the fall (0 born … 1 landed): inside a slice time runs evenly over its steps. */
    function finish() {
      const when = new Float32Array(n).fill(-1), marks = G.marks;
      let last = 1; for (let k = K; k > 0; k--) if (marks[k] > marks[k - 1]) { last = k; break; }
      for (let i = 0; i < n; i++) {
        const t = froze[i]; if (t < 0) continue;
        let lo = 0, hi = K;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (marks[m] < t) lo = m; else hi = m; }
        // if the edge got as far as it can before the ground, the rest of the steps are the whole rest of the fall
        const span = lo + 1 === last && last < K ? K - lo : 1;
        when[i] = t === 0 ? 0 : (lo + (span * (t - marks[lo])) / Math.max(1, marks[lo + 1] - marks[lo])) / K;
      }
      // where the edge came slowly, water had time to pile up: the lines of growth
      for (let i = 0, o = 0; i < n; i++, o += 6) {
        if (froze[i] < 0) continue;
        let m = 0, c = 0;
        for (let k = 0; k < 6; k++) { const j = next[o + k]; if (froze[j] >= 0) { m += Math.abs(froze[j] - froze[i]); c++; } }
        speed[i] = c ? Math.log(1 + m / c) : 0;
      }
      G.when = when; G.slow = speed;
    }
    return G;
  }

  (typeof window !== 'undefined' ? window : globalThis).GROW = { make, cells, R };
})();
