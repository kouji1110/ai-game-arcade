// A corner of a town seen from straight above, on the shortest day of the year. 26 pixels are one metre, north is up.
// Everything that stands has a height, and that is all the sun needs to know about it.
(() => {
  'use strict';
  const M = 26, KEY = '#2a2630';

  const hull = (pts) => {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return half(p).concat(half(p.reverse()));
  };
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const ring = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 6.2832) / n), y + r * Math.sin((i * 6.2832) / n)]);

  /** What stands in this corner. `r` gives the chances of the number. */
  function plan(r, W, H) {
    const range = (a, b) => a + r() * (b - a), pick = (l) => l[Math.floor(r() * l.length)];
    const ROOF = [['#4f6276', '#3b4b5e'], ['#8a4b3a', '#6c382b'], ['#5b6158', '#454a43'], ['#6b5a72', '#524558']];
    const road = 640 + range(-14, 22), things = [], solids = [];
    // solids: { base: polygon, h } and lines { line: [x, y, z, x2, y2, z2], w }, heights in metres
    const house = (x, y, w, d, eave, ridge, colors, lie = 'x') => {
      const base = rect(x, y, w, d), mid = lie === 'x' ? [[x, y + d / 2], [x + w, y + d / 2]] : [[x + w / 2, y], [x + w / 2, y + d]];
      things.push({ kind: 'house', x, y, w, d, colors, lie, seed: r() });
      solids.push({ base, h: eave }, { base: base.concat(), h: eave, top: mid, topH: ridge });
    };
    const gap = range(300, 380), leftW = range(270, 330), rightW = range(260, 340), park = 70 + leftW;
    house(range(50, 74), road - range(300, 330), leftW, range(176, 204), 5.4, 7.6, pick(ROOF));
    house(park + gap + range(10, 40), road - range(300, 340), rightW, range(170, 210), pick([3.2, 5.6]), 7.2, pick(ROOF), pick(['x', 'x', 'z']));
    // over the road, to the south: roofs that reach into the picture and throw the longest shadows
    let sx = range(-60, 20);
    while (sx < W) { const w = range(190, 320), tall = r() < 0.3; if (tall) { things.push({ kind: 'flat', x: sx, y: H - 74, w, d: 140, seed: r() }); solids.push({ base: rect(sx, H - 74, w, 140), h: 6.4 }); } else house(sx, H - range(66, 84), w, 200, 3.4, 5.2, pick(ROOF)); sx += w + range(50, 120); }
    things.push({ kind: 'wall', x: -10, y: road + 142, w: W + 20, gaps: [range(200, 330), range(700, 900)] });
    for (const [a, b] of [[-10, things[things.length - 1].gaps[0]], [things[things.length - 1].gaps[0] + 74, things[things.length - 1].gaps[1]], [things[things.length - 1].gaps[1] + 74, W + 10]]) solids.push({ base: rect(a, road + 142, b - a, 7), h: 1.5 });
    // the open lot between the houses, with a clipped hedge on either side
    const px = park, pw = gap;
    for (const x of [px + 4, px + pw - 22]) for (let y = road - 330 + range(-20, 20), end = road - range(56, 90); y < end; y += 26) { things.push({ kind: 'hedge', x: x + 9, y, r: 12 + r() * 3 }); solids.push({ base: ring(x + 9, y, 12), h: 1.25 }); }
    const tx = px + pw * range(0.34, 0.64), ty = road - range(170, 240);
    const boughs = [];
    const grow = (x, y, z, a, l, n) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l * 0.92, z2 = z + l * 0.034; boughs.push([x, y, z, x2, y2, z2, n]); if (n > 1) for (const s of [-1, 1]) grow(x2, y2, z2, a + s * range(0.25, 0.7), l * range(0.6, 0.8), n - 1); };
    const arms = 6 + Math.floor(r() * 2); for (let i = 0; i < arms; i++) grow(tx, ty, range(2.2, 3.4), (i * 6.2832) / arms + range(-0.3, 0.3), range(34, 48), 4);
    things.push({ kind: 'tree', x: tx, y: ty, boughs });
    solids.push({ line: [tx, ty, 0, tx, ty, 3.4], w: 13 }); for (const b of boughs) solids.push({ line: b, w: b[6] * 1.7 });
    for (const x of [range(26, 40), px + pw + range(-24, -6), W - range(34, 60)]) { const y = road - 14; things.push({ kind: 'pole', x, y, lamp: r() < 0.8 }); solids.push({ line: [x, y, 0, x, y, 8.6], w: 7 }, { line: [x - 24, y, 8, x + 24, y, 8], w: 4 }); }
    const bx = px + range(24, 60), by = road - range(60, 96); things.push({ kind: 'bench', x: bx, y: by }); solids.push({ base: rect(bx, by, 78, 16), h: 0.75 });
    const mx = px + pw - range(56, 84), my = road - range(30, 44); things.push({ kind: 'post', x: mx, y: my }); solids.push({ base: ring(mx, my, 11), h: 1.35 });
    const cx = range(240, 760), cy = road + range(26, 36); things.push({ kind: 'car', x: cx, y: cy, color: pick(['#c9442f', '#d9b23a', '#3f7a86', '#e9e4d8', '#4a5a78']) }); solids.push({ base: rect(cx, cy, 112, 46), h: 0.9 }, { base: rect(cx + 26, cy + 4, 58, 38), h: 1.45 });
    if (r() < 0.7) { const lx = things[1].x + 20, ly = things[1].y + things[1].d + 34; things.push({ kind: 'laundry', x: lx, y: ly, w: 110, colors: [pick(['#d96a5b', '#6fa8c8', '#e2a33a']), '#f4f1e8', pick(['#88b06a', '#c98ab5'])] }); solids.push({ base: rect(lx, ly, 110, 5), h: 1.9 }); }
    for (let i = 0; i < 5; i++) { const sx2 = things[0].x + 16 + i * range(24, 34), sy = things[0].y + things[0].d + 16; things.push({ kind: 'bush', x: sx2, y: sy, r: range(9, 15) }); solids.push({ base: ring(sx2, sy, 11), h: 0.9 }); }
    return { things, solids, road, park: { x: px, w: pw } };
  }

  /** The shadow of everything on the ground, for a sun that throws one metre of height by (vx, vy) pixels. */
  function cast(c, solids, vx, vy) {
    // all pieces run the same way round: two that cross in opposite directions would cancel out and let the light in
    const add = (poly) => { let area = 0; poly.forEach((p, i) => { const o = poly[(i + 1) % poly.length]; area += p[0] * o[1] - o[0] * p[1]; }); (area < 0 ? poly.slice().reverse() : poly).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
    c.beginPath();
    for (const s of solids) {
      if (s.line) {
        const [x, y, z, x2, y2, z2] = s.line, a = [x + vx * z, y + vy * z], b = [x2 + vx * z2, y2 + vy * z2];
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * s.w * 0.5, ny = (dx / l) * s.w * 0.5;
        add([[a[0] + nx, a[1] + ny], [b[0] + nx * 0.7, b[1] + ny * 0.7], [b[0] - nx * 0.7, b[1] - ny * 0.7], [a[0] - nx, a[1] - ny]]);
        continue;
      }
      const up = s.base.map(([x, y]) => [x + vx * s.h, y + vy * s.h]);
      const poly = s.top ? hull(up.concat(s.top.map(([x, y]) => [x + vx * s.topH, y + vy * s.topH]))) : hull(s.base.concat(up));
      add(poly);
    }
    c.fill('nonzero');
  }

  window.TOWN = { M, KEY, plan, cast, rect, ring };
})();
