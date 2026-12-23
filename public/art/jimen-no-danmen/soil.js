// The face of a trench: earth with lumps and layers in it, lit from the upper left, the same on both sides of a
// lot's border (everything is asked for by its place along the whole street). One picture, worked out once.
(() => {
  'use strict';
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (a, b, c) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

  /** A square of rough noise that joins itself at the edges, 0…1. */
  function tile(size, seed, cells) {
    const out = new Float32Array(size * size), r = rng(seed);
    let amp = 1, sum = 0;
    for (const n of cells) {
      const grid = Float32Array.from({ length: n * n }, () => r());
      for (let y = 0; y < size; y++) {
        const v = (y * n) / size, j = Math.floor(v), f = v - j, fy = f * f * (3 - 2 * f);
        for (let x = 0; x < size; x++) {
          const u = (x * n) / size, i = Math.floor(u), g = u - i, fx = g * g * (3 - 2 * g);
          const i1 = (i + 1) % n, j1 = (j + 1) % n;
          const a = grid[j * n + i], b = grid[j * n + i1], c = grid[j1 * n + i], d = grid[j1 * n + i1];
          out[y * size + x] += amp * (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy);
        }
      }
      sum += amp; amp *= 0.62;
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum;
    return out;
  }
  const A = 256, B = 199;
  const rough = tile(A, 11, [6, 14, 32, 64, 128]), other = tile(B, 23, [4, 9, 23, 61]);

  // how each kind of earth looks: colour, how lumpy, how much it lies in thin sheets, how strongly the light catches it
  const LOOK = {
    paved: { c: [70, 69, 68], v: 26, sheet: 1, relief: 260 },
    top: { c: [82, 60, 42], v: 44, sheet: 1, relief: 300 },
    fill: { c: [146, 122, 92], v: 52, sheet: 1, relief: 340 },
    burnt: { c: [58, 44, 38], v: 40, sheet: 2, relief: 220 },
    paddy2: { c: [120, 121, 108], v: 26, sheet: 5, relief: 130 },
    flood: { c: [208, 186, 138], v: 24, sheet: 7, relief: 90 },
    paddy1: { c: [97, 101, 92], v: 24, sheet: 5, relief: 130 },
    black: { c: [47, 40, 35], v: 30, sheet: 1.4, relief: 200 },
    shell: { c: [188, 176, 152], v: 34, sheet: 1.6, relief: 260 },
    loam: { c: [168, 94, 54], v: 34, sheet: 1, relief: 230 },
    pumice: { c: [222, 212, 188], v: 34, sheet: 1.4, relief: 260 },
    loam2: { c: [142, 76, 46], v: 32, sheet: 1, relief: 230 },
  };

  /**
   * Paints the earth. `top(i, x)` is where layer i begins at pixel x, `ids` its layers from above,
   * `wet(x)` the depth from which water stands in it.
   */
  function paint(ctx, W, H, from, gx0, ids, top, wet) {
    const h = H - from, img = ctx.createImageData(W, h), d = img.data;
    const looks = ids.map((id) => LOOK[id]);
    const start = new Float32Array(ids.length);
    for (let x = 0; x < W; x++) {
      const g = gx0 + x, ga = g % A, gb = g % B;
      // borders are not drawn with a ruler
      for (let i = 0; i < ids.length; i++) start[i] = top(i, x) + (i ? (rough[(((i * 37) % A) * A) + ga] - 0.5) * 13 + (other[((i * 53) % B) * B + ((g * 5) % B)] - 0.5) * 5 : 0);
      const water = wet(x);
      let i = 0;
      for (let y = 0; y < h; y++) {
        const Y = from + y;
        while (i + 1 < ids.length && Y >= start[i + 1]) i++;
        const L = looks[i], sy = Math.floor(Y * L.sheet);
        const row = (sy % A) * A, up = (((sy - 1 + A) % A) * A);
        const n = rough[row + ga], m = other[(Math.floor(Y * (L.sheet > 2 ? 1.7 : 1)) % B) * B + gb];
        // the light comes from the upper left: a lump is bright on that side
        const lit = (n - rough[up + ((ga + A - 1) % A)]) * L.relief;
        const seam = Math.min(1, (Y - start[i]) / 7), deep = (Y - from) / h;
        let k = 1 - 0.16 * (1 - seam) - 0.16 * deep;
        if (Y > water) k *= 0.74 + 0.06 * Math.min(1, (Y - water) / 30);
        const v = (n - 0.5) * L.v * 1.5 + (m - 0.5) * L.v * 1.3 + lit;
        const o = (y * W + x) * 4;
        d[o] = (L.c[0] + v) * k; d[o + 1] = (L.c[1] + v * 0.92) * k; d[o + 2] = (L.c[2] + v * 0.8) * (Y > water ? k * 1.08 : k); d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, from);
  }

  /** A stone, a crumb of brick, a shell: something lying in the earth, with its light and its shadow. */
  function lump(c, x, y, rx, ry, turn, color, edges = 0, r = Math.random) {
    c.save(); c.translate(x, y); c.rotate(turn);
    const p = new Path2D();
    if (edges) { for (let i = 0; i < edges; i++) { const a = (i / edges) * 6.283 + r() * 0.5, q = 0.78 + r() * 0.3; p.lineTo(Math.cos(a) * rx * q, Math.sin(a) * ry * q); } p.closePath(); } else p.ellipse(0, 0, rx, ry, 0, 0, 7);
    c.save(); c.translate(1.6, 2.4); c.fillStyle = 'rgba(20,14,10,.5)'; c.fill(p); c.restore();
    c.fillStyle = color; c.fill(p); c.save(); c.clip(p);
    c.rotate(-turn); c.fillStyle = 'rgba(255,248,230,.28)'; c.beginPath(); c.ellipse(-rx * 0.35, -ry * 0.5, rx * 0.8, ry * 0.62, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(24,16,12,.26)'; c.beginPath(); c.ellipse(rx * 0.5, ry * 0.8, rx, ry * 0.6, 0, 0, 7); c.fill();
    c.restore(); c.restore();
  }

  /** What is mixed into each layer, by cells along the whole street. */
  function strew(c, W, H, gx0, ids, span) {
    const say = {
      paved: { cell: 15, p: 0.95, r: [3, 6.5], colors: ['#8d8a84', '#6f6d69', '#a19c92', '#55534f'], edges: 7 },
      top: { cell: 44, p: 0.5, r: [2, 6], colors: ['#8b7a66', '#6d5a48', '#a4978a'], edges: 0 },
      fill: { cell: 46, p: 0.85, r: [4, 15], colors: ['#a5523a', '#b9b2a4', '#8b8276', '#6f655a', '#c9b79a', '#99402c'], edges: 6 },
      burnt: { cell: 26, p: 0.6, r: [2, 6], colors: ['#b0532c', '#1f1a18', '#7a3b22'], edges: 6 },
      flood: { cell: 40, p: 0.4, r: [2, 6], colors: ['#9b9890', '#7f8488', '#b8a98c'], edges: 0 },
      shell: { cell: 17, p: 0.9, r: [4, 9], colors: ['#f2ece0', '#ddd2bd', '#e9dccb', '#c9bca6'], shell: true },
      loam: { cell: 90, p: 0.4, r: [2, 6], colors: ['#7f4326', '#c98a5a'], edges: 0 },
      pumice: { cell: 11, p: 0.95, r: [2, 5], colors: ['#f4eedd', '#d8cdb3', '#c4b89c', '#fffaf0'], edges: 6 },
      loam2: { cell: 90, p: 0.4, r: [2, 7], colors: ['#6f3a22', '#b87a4c'], edges: 0 },
    };
    ids.forEach((id, i) => {
      const S = say[id]; if (!S) return;
      for (let gx = Math.floor((gx0 - 40) / S.cell); gx * S.cell < gx0 + W + 40; gx++) for (let gy = 0; gy < Math.ceil(H / S.cell); gy++) {
        if (hash(gx, gy, i * 7 + 1) > S.p) continue;
        const r = rng(Math.floor(hash(gx, gy, i * 7 + 2) * 1e9));
        const x = (gx + r()) * S.cell - gx0, y = (gy + r()) * S.cell, size = S.r[0] + (S.r[1] - S.r[0]) * r() ** 2.2;
        const [a, b] = span(i, x); if (y < a + size * 0.8 || y > b - size * 0.6 || b - a < 5) continue;
        const col = S.colors[Math.floor(r() * S.colors.length)];
        if (S.shell) {
          c.save(); c.translate(x, y); c.rotate(r() * 6.3); c.fillStyle = 'rgba(30,22,14,.45)'; c.beginPath(); c.arc(1, 2, size, 3.14, 0); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, size, 3.14, 0); c.quadraticCurveTo(0, size * 0.5, -size, 0); c.fill();
          c.strokeStyle = 'rgba(110,90,66,.55)'; c.lineWidth = 0.8; c.beginPath(); for (let k = -2; k <= 2; k++) { c.moveTo(0, size * 0.1); c.lineTo(Math.sin(k * 0.5) * size, -Math.cos(k * 0.5) * size); } c.stroke(); c.restore();
        } else lump(c, x, y, size * (1 + r() * 0.5), size * (0.6 + r() * 0.35), r() * 3.1, col, S.edges, r);
      }
    });
  }

  window.SOIL = { paint, strew, hash, rng };
})();
