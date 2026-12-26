// Pieces of land seen from straight above, on the shortest day of the year. North is up, and `M` pixels are one metre.
// Everything that stands has a height, and that is all the sun needs to know about it: `solids` throw the shadows.
(() => {
  'use strict';
  const KEY = '#2a2630';

  const hull = (pts) => {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return half(p).concat(half(p.reverse()));
  };
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const ring = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 6.2832) / n), y + r * Math.sin((i * 6.2832) / n)]);
  const ink = (c, w = 2) => { c.strokeStyle = KEY; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
  const box = (c, x, y, w, h, color, line = 2, rad = 0) => { c.beginPath(); if (rad) c.roundRect(x, y, w, h, rad); else c.rect(x, y, w, h); c.fillStyle = color; c.fill(); if (line) ink(c, line); };
  const dot = (c, x, y, r, color, line = 2) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = color; c.fill(); if (line) ink(c, line); };
  const shape = (c, p, color, line = 2) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (color) { c.fillStyle = color; c.fill(); } if (line) ink(c, line); };
  const stroke = (c, color, width, draw) => { c.beginPath(); draw(c); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };

  /**
   * An empty piece of land and the things that can be put on it. What is put there says how it is drawn on the ground (`paint`),
   * above it (`over`), where snow lies on it (`caps`: it shrinks with the day), and how high it is (`solids`).
   */
  function land(r, W, H, M, name) {
    const range = (a, b) => a + r() * (b - a), pick = (l) => l[Math.floor(r() * l.length)];
    const L = {
      name, M, W, H, r, range, pick, solids: [], roofs: [], paint: [], over: [], caps: [], stems: [], lamps: [], trees: [], keep: [], yard: null, door: null, wet: null, thin: null, night: null,
      ground: ['#8f7a58', ['#6f7a44', '#87904f', '#a79a5e', '#6b5a40', '#b8a878']],
      /** Anything with a flat top: `z` is where it begins, when it does not stand on the ground. */
      block: (p, h, z = 0) => L.solids.push({ pts: [...p.map(([x, y]) => [x, y, z]), ...p.map(([x, y]) => [x, y, h])] }),
      pole: (x, y, h, w) => L.solids.push({ line: [x, y, 0, x, y, h], w }),
      bar: (x, y, z, x2, y2, z2, w) => L.solids.push({ line: [x, y, z, x2, y2, z2], w }),
      clear: (x, y, rad) => L.keep.push([x, y, rad]),
      house(x, y, w, d, eave, ridge, colors, lie = 'x') {
        const mid = lie === 'x' ? [[x, y + d / 2], [x + w, y + d / 2]] : [[x + w / 2, y], [x + w / 2, y + d]];
        L.solids.push({ pts: [...rect(x, y, w, d).flatMap(([u, v]) => [[u, v, 0], [u, v, eave]]), ...mid.map(([u, v]) => [u, v, ridge])] });
        const t = { kind: 'house', x, y, w, d, colors, lie, eave: Math.min(9, M * 0.36), h: eave, p: rect(x, y, w, d) }; L.roofs.push(t); return t;
      },
      /** A roof one could walk on, of any outline. `z` lifts it off the ground: a platform roof, a footbridge. */
      flat(p, h, { color = '#a8a59c', z = 0, melt = 0.72, top = null, edge = 10 } = {}) { L.block(p, h, z); const t = { kind: 'flat', p, h: z ? 0 : h, color, melt, top, edge }; L.roofs.push(t); return t; },
      /** A bare tree: every bough and twig throws its own shadow. */
      tree(x, y, { h = 3.4, len = 41, arms = 7, n = 4, w = 1.7, up = 0.034, trunk = 13, fruit = null } = {}) {
        const boughs = [], grow = (x0, y0, z, a, l, k) => { const x2 = x0 + Math.cos(a) * l, y2 = y0 + Math.sin(a) * l * 0.92, z2 = z + l * up; boughs.push([x0, y0, z, x2, y2, z2, k]); if (k > 1) for (const s of [-1, 1]) grow(x2, y2, z2, a + s * range(0.25, 0.7), l * range(0.6, 0.8), k - 1); };
        for (let i = 0; i < arms; i++) grow(x, y, h * range(0.64, 1), (i * 6.2832) / arms + range(-0.3, 0.3), len * range(0.82, 1.17), n);
        L.pole(x, y, h, trunk); for (const b of boughs) L.solids.push({ line: b, w: b[6] * w });
        L.over.push((c) => { for (const [add, col] of [[3, KEY], [0, '#7a5f4a']]) for (const b of boughs) { c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[3], b[4]); c.strokeStyle = col; c.lineWidth = b[6] * w + add; c.lineCap = 'round'; c.stroke(); } dot(c, x, y, trunk * 0.7, '#8d7058'); if (fruit) boughs.forEach((b, i) => { if (b[6] === 1 && i % 3 === 0) dot(c, b[3], b[4], 4.4, fruit, 1.4); }); });
        L.trees.push({ x, y, boughs, fruit }); L.stems.push([x, y, trunk * 0.7]); L.clear(x, y, len * 2.6); return boughs;
      },
      /** An evergreen: a round thing on a stem, all its leaves in one shadow. */
      crown(x, y, rad, h, col = ['#2c5140', '#4f7d54', '#1f3c30']) {
        const lobes = Math.round(range(9, 13)), p0 = r() * 6, edge = Array.from({ length: lobes * 3 }, (_, i) => { const a = (i / (lobes * 3)) * 6.2832; return [x + Math.cos(a) * rad * (0.92 + 0.08 * Math.cos(a * lobes + p0)), y + Math.sin(a) * rad * (0.92 + 0.08 * Math.cos(a * lobes + p0))]; });
        L.solids.push({ pts: [...ring(x, y, rad * 0.62, 10).map((q) => [...q, h * 0.24]), ...ring(x, y, rad, 14).map((q) => [...q, h * 0.5]), ...ring(x, y, rad * 0.72, 10).map((q) => [...q, h * 0.8]), ...ring(x, y, rad * 0.24, 6).map((q) => [...q, h])] }); L.pole(x, y, h * 0.4, rad * 0.16);
        const leaves = Array.from({ length: Math.round(rad * 0.8) }, () => { const a = r() * 6.2832, d = Math.sqrt(r()) * rad * 0.86; return [x + Math.cos(a) * d, y + Math.sin(a) * d, a, r()]; });
        L.over.push((c) => { shape(c, edge, col[2], 2.2); c.save(); c.beginPath(); edge.forEach(([u, v], i) => (i ? c.lineTo(u, v) : c.moveTo(u, v))); c.clip(); dot(c, x - rad * 0.1, y - rad * 0.12, rad * 0.86, col[0], 0); c.restore(); const s = Math.max(3.4, rad * 0.115); for (const [u, v, a, k] of leaves) { c.beginPath(); c.ellipse(u, v, s, s * 0.5, a, 0, 7); c.fillStyle = k < 0.3 ? col[2] : k < 0.75 ? col[1] : '#6a9464'; c.fill(); } });
        for (let i = 0, k = Math.round(12 + rad * 0.3); i < k; i++) { const a = p0 + i * 2.4 + range(-0.3, 0.3), d = Math.sqrt((i + 0.3) / k) * rad * 0.84; L.caps.push([x + Math.cos(a) * d, y + Math.sin(a) * d, Math.min(12, rad * range(0.1, 0.24)), range(0.95, 2.1)]); }
        L.stems.push([x, y, rad * 0.12]); L.clear(x, y, rad + 24);
      },
      hedge(x, y, rad, h = 1.25, flower = null) { L.block(ring(x, y, rad, 10), h); const n = flower ? 9 : 10; L.over.push((c) => { dot(c, x, y, rad, flower ? '#2f5a40' : '#2c5140', 1.8); c.fillStyle = flower ? '#5a8a58' : '#4f7d54'; for (let k = 0; k < n; k++) { c.beginPath(); c.ellipse(x - 2 + Math.cos(k * 2.4 + y) * rad * 0.58, y - 2 + Math.sin(k * 2.4 + y) * rad * 0.58, rad * 0.3, rad * 0.17, k, 0, 7); c.fill(); } if (flower) dot(c, x + 3, y - 3, 2.6, flower, 0); }); L.caps.push([x - 1, y - 1, rad * 0.8, 2.2]); L.clear(x, y, rad + 20); },
      lampPost(x, y, h = 8.6, arm = 24, on = true) { L.pole(x, y, h, 7 * Math.min(1, M / 20)); L.bar(x - arm, y, h - 0.6, x + arm, y, h - 0.6, 4 * Math.min(1, M / 20)); const k = Math.min(1, M / 18); L.over.push((c) => { box(c, x - arm - 2, y - 3 * k, arm * 2 + 4, 6 * k, '#6d675d', 1.6); dot(c, x, y, 7 * k, '#b3aca0'); for (const d of [-0.84, -0.4, 0.4, 0.84]) dot(c, x + d * arm, y, 3 * k, '#f3f0e6', 1.2); }); L.stems.push([x, y, 4.5 * k]); if (on) L.lamps.push([x, y + 14 * k, 170 * Math.max(0.6, k)]); L.clear(x, y, 30); },
      bench(x, y, w = 3 * M, d = 0.62 * M) { L.block(rect(x, y, w, d), 0.75); L.over.push((c) => { for (let i = 0; i < 3; i++) box(c, x, y + (i * d) / 2.7, w, d / 3.2, i === 1 ? '#c9976a' : '#b98656', 1.6); }); L.clear(x + w / 2, y, w * 0.6 + 30); },
      /** A car, its nose to the east; `down` turns it to the south. */
      car(x, y, color, down = false) {
        const k = M / 26, w = 112 * k, d = 46 * k, at = (a, b, e, f) => (down ? rect(x + d - b - f, y + a, f, e) : rect(x + a, y + b, e, f)); L.block(at(0, 0, w, d), 0.9); L.block(at(26 * k, 4 * k, 58 * k, 38 * k), 1.45);
        const paint = (c, f) => { c.save(); c.translate(x, y); if (down) { c.translate(d, 0); c.rotate(Math.PI / 2); } c.scale(k, k); f(c); c.restore(); };
        L.over.push((c) => paint(c, () => { for (const [u, v] of [[14, -3], [84, -3], [14, 43], [84, 43]]) box(c, u, v, 18, 6, '#23222a', 1); box(c, 0, 0, 112, 46, color, 2.4 / Math.sqrt(k), 14); box(c, 26, 5, 60, 36, '#2f3f4e', 1.8, 8); box(c, 38, 5, 34, 36, color, 1.8, 4); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(10, 5, 92, 4); box(c, 104, 6, 7, 9, '#fbe9a8', 1.2, 2); box(c, 104, 31, 7, 9, '#fbe9a8', 1.2, 2); }));
        for (const [u, v, rad] of [[55, 23, 15], [96, 23, 9], [12, 23, 8]]) L.caps.push([down ? x + d - v * k : x + u * k, down ? y + u * k : y + v * k, rad * k, 1.9]); L.clear(x + (down ? d : w) / 2, y + (down ? w : d) / 2, w * 0.62);
      },
      /** Washing on a pole. */
      laundry(x, y, w, colors) { L.block(rect(x, y, w, 0.2 * M), 1.9); const n = colors.length, k = w / (n * 1.08); L.over.push((c) => { stroke(c, KEY, 5, (q) => { q.moveTo(x - 6, y); q.lineTo(x + w + 6, y); }); stroke(c, '#dfe3e4', 2.4, (q) => { q.moveTo(x - 6, y); q.lineTo(x + w + 6, y); }); colors.forEach((q, i) => box(c, x + k * 0.1 + i * k * 1.07, y - 0.19 * M, k * 0.9, 0.38 * M, q, 1.5, 3)); }); L.clear(x + w / 2, y, w * 0.5 + 24); },
      /** Posts and rails: a fence throws a grid. */
      fence(pts, h, gap, color = '#e9ebe6', rails = 2) {
        for (let i = 0; i + 1 < pts.length; i++) { const [x, y] = pts[i], [x2, y2] = pts[i + 1], l = Math.hypot(x2 - x, y2 - y), n = Math.max(1, Math.round(l / gap)); for (let k = 0; k <= n; k++) L.pole(x + ((x2 - x) * k) / n, y + ((y2 - y) * k) / n, h, 2.4); for (let k = 1; k <= rails; k++) L.bar(x, y, (h * k) / rails, x2, y2, (h * k) / rails, 2); }
        L.over.push((c) => { stroke(c, KEY, 5, (q) => pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)))); stroke(c, color, 2.6, (q) => pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)))); });
      },
      /** A bicycle from above, `a` its direction. */
      bicycle(x, y, a, color) { const l = 0.85 * M, u = Math.cos(a), v = Math.sin(a); L.bar(x - u * l, y - v * l, 0.45, x + u * l, y + v * l, 0.45, 0.7 * M * 0.5); L.bar(x + u * l * 0.55 - v * M * 0.28, y + v * l * 0.55 + u * M * 0.28, 1, x + u * l * 0.55 + v * M * 0.28, y + v * l * 0.55 - u * M * 0.28, 1, 3); L.over.push((c) => { stroke(c, KEY, 4.4, (q) => { q.moveTo(x - u * l, y - v * l); q.lineTo(x + u * l, y + v * l); }); stroke(c, color, 2.2, (q) => { q.moveTo(x - u * l * 0.6, y - v * l * 0.6); q.lineTo(x + u * l * 0.6, y + v * l * 0.6); }); stroke(c, KEY, 2.6, (q) => { q.moveTo(x + u * l * 0.55 - v * M * 0.3, y + v * l * 0.55 + u * M * 0.3); q.lineTo(x + u * l * 0.55 + v * M * 0.3, y + v * l * 0.55 - u * M * 0.3); }); dot(c, x - u * l * 0.25, y - v * l * 0.25, M * 0.13, '#3a2f2c', 1); }); },
    };
    return L;
  }

  /**
   * The shadow of everything on the ground, for a sun that throws one metre of height by (vx, vy) pixels.
   * `lift` is the height of what it falls on: on a roof the shadow of a tower begins later. A colour that covers may be laid on
   * a few pieces at a time (`batch`), which is much quicker; one that lets the ground through has to go down in one go.
   */
  function cast(c, solids, vx, vy, lift = 0, batch = 1e9) {
    // all pieces run the same way round: two that cross in opposite directions would cancel out and let the light in
    const add = (poly) => { let area = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) area += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1]; const n = poly.length; for (let i = 0; i < n; i++) { const p = poly[area < 0 ? n - 1 - i : i]; if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.closePath(); };
    const up = (z) => Math.max(0, z - lift);
    c.beginPath();
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i]; if (i && i % batch === 0) { c.fill('nonzero'); c.beginPath(); }
      if (s.line) {
        const [x, y, z, x2, y2, z2] = s.line, a0 = x + vx * up(z), a1 = y + vy * up(z), b0 = x2 + vx * up(z2), b1 = y2 + vy * up(z2);
        const dx = b0 - a0, dy = b1 - a1, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * s.w * 0.5, ny = (dx / l) * s.w * 0.5;
        add([[a0 + nx, a1 + ny], [b0 + nx * 0.7, b1 + ny * 0.7], [b0 - nx * 0.7, b1 - ny * 0.7], [a0 - nx, a1 - ny]]);
      } else add(hull(s.pts.map(([x, y, z]) => [x + vx * up(z), y + vy * up(z)])));
    }
    c.fill('nonzero');
  }

  window.TOWN = { KEY, land, cast, rect, ring, hull, ink, box, dot, shape, stroke };
})();
