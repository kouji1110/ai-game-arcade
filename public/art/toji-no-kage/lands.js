// Seven pieces of land. A number is one of them: the first is a street corner, the eighth that corner again with other houses.
// They were chosen by what their shadows draw: long fingers, a wood, stripes, great blocks, the hand of a clock.
(() => {
  'use strict';
  const { KEY, land, rect, ring, ink, box, dot, shape, stroke } = window.TOWN;
  const ROOF = [['#4f6276', '#3b4b5e'], ['#8a4b3a', '#6c382b'], ['#5b6158', '#454a43'], ['#6b5a72', '#524558']];
  const CARS = ['#c9442f', '#d9b23a', '#3f7a86', '#e9e4d8', '#4a5a78'];
  const soft = (g, x, y, s, col) => { const e = g.createRadialGradient(x, y, 0, x, y, s); e.addColorStop(0, `rgba(${col},.22)`); e.addColorStop(1, `rgba(${col},0)`); g.fillStyle = e; g.fillRect(x - s, y - s, s * 2, s * 2); };
  /** Asphalt with its grain. */
  const asphalt = (L, g, x, y, w, h, n = 1200) => { box(g, x, y, w, h, '#5b5f68', 2); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.12)'; g.fillRect(x + 2 + L.r() * (w - 6), y + 2 + L.r() * (h - 6), 2, 2); } };

  // ---------- 1 町かど ----------
  function corner(r, W, H) {
    const L = land(r, W, H, 26, '町かど'), { range, pick } = L, road = 640 + range(-14, 22);
    const gap = range(300, 380), leftW = range(270, 330), rightW = range(260, 340), px = 70 + leftW, pw = gap;
    const a = L.house(range(50, 74), road - range(300, 330), leftW, range(176, 204), 5.4, 7.6, pick(ROOF)), b = L.house(px + gap + range(10, 40), road - range(300, 340), rightW, range(170, 210), pick([3.2, 5.6]), 7.2, pick(ROOF), pick(['x', 'x', 'z']));
    // over the road, to the south: roofs that reach into the picture and throw the longest shadows
    let sx = range(-60, 20); while (sx < W) { const w = range(190, 320); if (r() < 0.3) L.flat(rect(sx, H - 74, w, 140), 6.4); else L.house(sx, H - range(66, 84), w, 200, 3.4, 5.2, pick(ROOF)); sx += w + range(50, 120); }
    const g0 = range(200, 330), g1 = range(700, 900), walls = [[-10, g0], [g0 + 74, g1], [g1 + 74, W + 10]]; for (const [x, x2] of walls) L.block(rect(x, road + 142, x2 - x, 7), 1.5);
    for (const x of [px + 4, px + pw - 22]) for (let y = road - 330 + range(-20, 20), end = road - range(56, 90); y < end; y += 26) L.hedge(x + 9, y, 12 + r() * 3);
    L.tree(px + pw * range(0.34, 0.64), road - range(170, 240), { arms: 6 + Math.floor(r() * 2) });
    const poles = [range(26, 40), px + pw + range(-24, -6), W - range(34, 60)].map((x) => { L.lampPost(x, road - 14, 8.6, 24, r() < 0.8); return x; });
    L.over.push((c) => { for (const d of [-20, 20]) stroke(c, 'rgba(30,28,38,.7)', 1.4, (q) => { q.moveTo(-20, road - 14); for (const p of poles) q.lineTo(p + d * 0.2, road - 14 + d * 0.12); q.lineTo(W + 20, road - 14); }); });
    L.bench(px + range(24, 60), road - range(60, 96));
    const mx = px + pw - range(56, 84), my = road - range(30, 44); L.block(ring(mx, my, 11), 1.35); L.over.push((c) => { dot(c, mx, my, 12, '#cf4632', 2.2); dot(c, mx - 3, my - 3, 5, '#e57a62', 0); });
    L.car(range(240, 760), road + range(26, 36), pick(CARS));
    if (r() < 0.7) L.laundry(b.x + 20, b.y + b.d + 34, 110, [pick(['#d96a5b', '#6fa8c8', '#e2a33a']), '#f4f1e8', pick(['#88b06a', '#c98ab5'])]);
    for (let i = 0; i < 5; i++) L.hedge(a.x + 16 + i * range(24, 34), a.y + a.d + 16, range(9, 15), 0.9, '#d2495a');
    L.yard = [px + 34, 96, pw - 68, road - 190]; L.door = [a.x + a.w * 0.62 + 10, a.y + a.d + 24, [a.x + a.w * 0.62 + 30, road - 44], [px + 60, road - 44]]; L.thin = (x, y) => (y > road && y < road + 118 ? 0.2 : 0.27);
    L.paint.push((g) => {
      for (const t of [a, b]) for (let y = t.y + t.d + 10; y < road - 8; y += 27) { g.beginPath(); g.ellipse(t.x + t.w * 0.62 + (r() - 0.5) * 8, y + 8, 17, 11, r() * 0.6, 0, 7); g.fillStyle = r() < 0.5 ? '#b3aca0' : '#a39c92'; g.fill(); ink(g, 1.6); }
      for (let i = 0; i < 90; i++) soft(g, px + 60 + r() * (pw - 120), 40 + r() * (road - 90), 40 + r() * 60, '204,172,124');
      for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * (road - 30); g.fillStyle = ['#b5612e', '#d39a3c', '#8a5a34', '#c8b48a'][i % 4]; g.beginPath(); g.ellipse(x, y, 3.4, 2, r() * 3, 0, 7); g.fill(); }
      for (const y of [road - 26, road + 118]) { box(g, -10, y, W + 20, 26, '#b9b4aa', 2); stroke(g, 'rgba(42,38,48,.35)', 1.4, (q) => { for (let x = 0; x < W; x += 34) { q.moveTo(x, y); q.lineTo(x, y + 26); } }); }
      asphalt(L, g, -10, road, W + 20, 118, 2600); g.fillStyle = '#e9e6dc'; for (let x = 20; x < W; x += 96) g.fillRect(x, road + 57, 50, 5);
      const zx = px + pw * 0.36; for (let k = 0; k < 6; k++) g.fillRect(zx + k * 21, road + 8, 12, 102); dot(g, zx - 90, road + 84, 15, '#7d8088'); stroke(g, 'rgba(42,38,48,.6)', 2, (q) => { for (let k = 5; k < 14; k += 4) { q.moveTo(zx - 90 + k, road + 84); q.arc(zx - 90, road + 84, k, 0, 7); } });
      for (const [x, x2] of walls) { box(g, x, road + 142, x2 - x, 8, '#c9c3b6', 1.8); stroke(g, 'rgba(42,38,48,.4)', 1, (q) => { for (let k = x + 20; k < x2; k += 20) { q.moveTo(k, road + 142); q.lineTo(k, road + 150); } }); }
      for (const t of [a, b]) { const cx = t.x + 34, y = t.y + t.d * 0.68; box(g, cx, y, 46, 28, '#1f3a5c', 1.8); stroke(g, 'rgba(180,210,235,.55)', 1, (q) => { for (let k = 1; k < 4; k++) { q.moveTo(cx + k * 11.5, y); q.lineTo(cx + k * 11.5, y + 28); } }); }
    });
    return L;
  }

  // ---------- 2 学校 ----------
  function school(r, W, H) {
    const L = land(r, W, H, 12, '学校'), { range, pick, M } = L; L.ground = ['#b99a6c', ['#c7aa7c', '#a98a5e', '#c2a171', '#ad8f63', '#cdb288']];
    const bx = range(120, 170), by = range(40, 60), bw = range(640, 700), tx = 470 + range(-20, 20), ty = 500 + range(-14, 14), RX = 330, RY = 172;
    L.flat(rect(bx, by, bw, 128), 11.6, { top: (g) => { for (const [x, w] of [[bx + 40, 60], [bx + bw - 130, 80]]) box(g, x, by + 26, w, 56, '#c9c6bc', 1.8); for (let i = 0; i < 4; i++) dot(g, bx + 220 + i * 46, by + 60, 13, '#b9c6cc', 1.6); g.fillStyle = 'rgba(42,38,48,.25)'; for (let x = bx + 14; x < bx + bw; x += 58) g.fillRect(x, by + 116, 40, 3); } });
    const gym = L.house(bx + bw + range(70, 100), by + 4, 190, 268, 7, 10.5, pick([['#5f8f86', '#47736b'], ['#8a5a4a', '#6c4437']]), 'z');
    // a row of tall trees along the south: fingers over the whole yard
    const kind = r() < 0.5, n = 8; for (let i = 0; i < n; i++) L.tree(60 + i * range(104, 118), H - range(26, 44), { h: range(9, 12), len: kind ? 17 : 24, arms: 6, n: 3, w: 1.5, up: kind ? 0.16 : 0.07, trunk: 8 });
    // the pool behind its fence
    const px = range(944, 970), py = 420, pw = 160, ph = 310; L.fence([[px - 22, py - 22], [px + pw + 22, py - 22], [px + pw + 22, py + ph + 22], [px - 22, py + ph + 22], [px - 22, py - 22]], 1.9, 22); L.clear(px + pw / 2, py + ph / 2, 190);
    L.wet = (c) => c.rect(px, py, pw, ph);
    for (const k of [-1, 1]) { // goals: two posts, a bar, and a net behind them
      const x = tx + k * (RX - 6), h = 43; L.bar(x, ty - h, 0, x, ty - h, 2.6, 4); L.bar(x, ty + h, 0, x, ty + h, 2.6, 4); L.bar(x, ty - h, 2.6, x, ty + h, 2.6, 4); L.bar(x + k * 22, ty - h, 0, x, ty - h, 2.6, 2); L.bar(x + k * 22, ty + h, 0, x, ty + h, 2.6, 2);
      L.over.push((c) => { stroke(c, 'rgba(255,255,255,.65)', 1, (q) => { for (let i = -5; i <= 5; i++) { q.moveTo(x, ty + (i * h) / 5); q.lineTo(x + k * 22, ty + (i * h) / 5); } for (let j = 0; j < 4; j++) { q.moveTo(x + k * j * 7.3, ty - h); q.lineTo(x + k * j * 7.3, ty + h); } }); stroke(c, KEY, 7, (q) => { q.moveTo(x, ty - h); q.lineTo(x, ty + h); }); stroke(c, '#f6f4ec', 4, (q) => { q.moveTo(x, ty - h); q.lineTo(x, ty + h); }); }); L.clear(x, ty, 60);
    }
    const sx = tx + range(-30, 30), sy = by + 176; L.block(rect(sx, sy, 34, 22), 1.1); L.over.push((c) => { box(c, sx, sy, 34, 22, '#c9ced2', 2); stroke(c, KEY, 1.4, (q) => { q.moveTo(sx + 6, sy + 22); q.lineTo(sx + 6, sy + 30); q.moveTo(sx + 28, sy + 22); q.lineTo(sx + 28, sy + 30); }); }); L.clear(sx + 17, sy + 10, 40);
    for (let i = 0; i < 3; i++) { const x = sx + 90 + i * 26; L.pole(x, sy, 10, 4); L.over.push((c) => dot(c, x, sy, 5, '#f3f0e6', 1.8)); L.stems.push([x, sy, 3]); }
    // the climbing frame and the bars, by the west fence
    const jx = 40, jy = 590; for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) { L.pole(jx + i * 20, jy + j * 20, 2.6, 2.6); for (const z of [1.3, 2.6]) { if (i < 3) L.bar(jx + i * 20, jy + j * 20, z, jx + i * 20 + 20, jy + j * 20, z, 2.4); if (j < 3) L.bar(jx + i * 20, jy + j * 20, z, jx + i * 20, jy + j * 20 + 20, z, 2.4); } }
    L.over.push((c) => { for (const [w, col] of [[5.4, KEY], [2.8, pick(['#d2503c', '#e0b030', '#3f86c0'])]]) stroke(c, col, w, (q) => { for (let i = 0; i <= 3; i++) { q.moveTo(jx + i * 20, jy); q.lineTo(jx + i * 20, jy + 60); q.moveTo(jx, jy + i * 20); q.lineTo(jx + 60, jy + i * 20); } }); }); L.clear(jx + 30, jy + 30, 70);
    for (let i = 0; i < 4; i++) { const y = 300 + i * 34, h = 1 + i * 0.4; L.pole(46, y, h, 3); L.pole(46, y + 30, h, 3); L.bar(46, y, h, 46, y + 30, h, 3); L.over.push((c) => { stroke(c, KEY, 5, (q) => { q.moveTo(46, y); q.lineTo(46, y + 30); }); stroke(c, '#aab6bd', 2.6, (q) => { q.moveTo(46, y); q.lineTo(46, y + 30); }); }); }
    for (let x = bx + 20; x < bx + bw - 20; x += 30) if (r() < 0.8) L.hedge(x, by + 146, range(9, 13), 0.8, pick(['#d2495a', '#e6b422', '#f3f0e6']));
    L.yard = [tx - RX + 70, ty - RY + 40, RX * 2 - 140, RY * 2 - 70]; L.door = [bx + bw * 0.5, by + 150, [tx + 60, ty - RY + 10]];
    L.paint.push((g) => {
      for (let i = 0; i < 60; i++) soft(g, r() * W, 200 + r() * 700, 50 + r() * 90, '222,196,150');
      asphalt(L, g, -10, H - 62, W + 20, 80, 700); box(g, -10, H - 70, W + 20, 9, '#b9b4aa', 1.8);
      stroke(g, '#f7f3e6', 4, (q) => { for (let k = 0; k < 5; k++) { const a = RX - k * 15, b = RY - k * 15, s = a - b; q.moveTo(tx - s, ty - b); q.lineTo(tx + s, ty - b); q.arc(tx + s, ty, b, -Math.PI / 2, Math.PI / 2); q.lineTo(tx - s, ty + b); q.arc(tx - s, ty, b, Math.PI / 2, Math.PI * 1.5); } for (let k = 0; k < 5; k++) { q.moveTo(tx + 40 + k * 12, ty + RY); q.lineTo(tx + 40 + k * 12, ty + RY - 60); } q.moveTo(tx + 46, ty); q.arc(tx, ty, 46, 0, 7); q.moveTo(tx, ty - RY + 60); q.lineTo(tx, ty + RY - 60); });
      box(g, px - 20, py - 20, pw + 40, ph + 40, '#c3cdcb', 2); box(g, px, py, pw, ph, '#3f7f86', 2.6, 4); g.fillStyle = 'rgba(214,236,240,.34)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(px + 14 + r() * (pw - 28), py + 14 + r() * (ph - 28), 10 + r() * 26, 5 + r() * 14, r() * 3, 0, 7); g.fill(); }
      stroke(g, 'rgba(240,244,238,.7)', 2.4, (q) => { for (let i = 1; i < 6; i++) { q.moveTo(px + (pw * i) / 6, py + 6); q.lineTo(px + (pw * i) / 6, py + ph - 6); } }); for (let i = 0; i < 6; i++) box(g, px + 6 + (pw * i) / 6, py - 17, 14, 12, '#e9e6dc', 1.4, 2);
      box(g, 100, 640, 70, 44, '#dcc79a', 2.4); // sand
    });
    return L;
  }

  // ---------- 3 鎮守の森 ----------
  function shrine(r, W, H) {
    const L = land(r, W, H, 19, '鎮守の森'), { range, pick, M } = L; L.ground = ['#7d6b4c', ['#5f6b3c', '#8a7a4c', '#6b5a40', '#96854f', '#7a5a38']];
    const cx = 600 + range(-90, 90), hy = range(170, 210), way = 74, hw = 210, hd = 150;
    L.house(cx - hw / 2, hy, hw, hd, 4, 8.4, pick([['#6d9088', '#4f7069'], ['#6b5a4a', '#4f4136']])); L.house(cx - 78, hy - 96, 156, 84, 3.4, 6, ['#6b5a4a', '#4f4136'], 'z');
    // the wood: rounds of every size, left open around the hall and the way that leads to it
    const own = [], free = (x, y, rad) => { const dx = Math.abs(x - cx), side = y < hy + hd + 190 && y > hy - 120 ? 250 : way; return dx > side + rad * 0.8 && own.every(([u, v, q]) => Math.hypot(u - x, v - y) > (q + rad) * 0.8); };
    for (let i = 0; i < 900 && own.length < 46; i++) { const rad = i < 40 ? range(78, 104) : i < 300 ? range(46, 74) : range(26, 46), x = range(-40, W + 40), y = range(-30, H + 50); if (free(x, y, rad)) own.push([x, y, rad]); }
    own.sort((a, b) => a[2] - b[2]); const leaf = [['#2c5140', '#4f7d54', '#1f3c30'], ['#33583a', '#5f8a4e', '#23402a'], ['#3a5a48', '#58856a', '#294237'], ['#46582f', '#76874a', '#334022']];
    for (const [x, y, rad] of own) L.crown(x, y, rad, rad / M * 2.6 + range(2, 5), pick(leaf));
    const gate = (y, w, col) => { for (const s of [-1, 1]) { L.pole(cx + s * w, y, 5, 9); L.stems.push([cx + s * w, y, 5]); } L.bar(cx - w - 24, y, 5.3, cx + w + 24, y, 5.3, 12); L.bar(cx - w - 6, y, 4.2, cx + w + 6, y, 4.2, 7); L.over.push((c) => { for (const s of [-1, 1]) dot(c, cx + s * w, y, 8, col[1], 2.2); box(c, cx - w - 26, y - 8, w * 2 + 52, 15, col[0], 2.4, 3); box(c, cx - w - 30, y - 3.5, w * 2 + 60, 6, '#3a404b', 1.4, 2); }); };
    const red = r() < 0.7 ? ['#cf4632', '#a93426'] : ['#a3a9a7', '#7f8688']; gate(range(760, 800), 56, red); if (r() < 0.6) gate(range(560, 590), 50, red);
    for (let y = hy + hd + 60; y < H; y += range(84, 100)) for (const s of [-1, 1]) { const x = cx + s * (way - 14); if (r() < 0.86) { L.block(ring(x, y, 7, 8), 1.9); L.block(rect(x - 11, y - 11, 22, 22), 1.6, 1.3); L.over.push((c) => { box(c, x - 12, y - 12, 24, 24, '#a3a9a7', 2, 4); box(c, x - 6, y - 6, 12, 12, '#c3c8c4', 1.4, 2); }); L.caps.push([x, y, 9, 1.8]); L.lamps.push([x, y, 74]); L.clear(x, y, 30); } }
    for (const s of [-1, 1]) { const x = cx + s * 66, y = hy + hd + 26; L.block(rect(x - 9, y - 13, 18, 26), 1.7); L.over.push((c) => { box(c, x - 11, y - 15, 22, 30, '#8f9896', 2); dot(c, x, y + 4, 8, '#b4b9b6', 1.8); dot(c, x, y - 6, 6, '#a3a9a7', 1.4); }); }
    const wx = cx + pick([-1, 1]) * range(170, 196), wy = hy + hd + 60; L.flat(rect(wx - 34, wy - 26, 68, 52), 3, { z: 2.4, color: '#6b5a4a', melt: 0.6 }); for (const [a, b] of [[-28, -20], [28, -20], [-28, 20], [28, 20]]) L.pole(wx + a, wy + b, 2.6, 4);
    L.yard = [cx - 200, hy + hd + 60, 400, 150]; L.door = [cx - 6, H - 10, [cx + 8, 640]]; L.clear(wx, wy, 66);
    L.paint.push((g) => {
      for (let i = 0; i < 130; i++) soft(g, r() * W, r() * H, 40 + r() * 70, i % 2 ? '96,104,58' : '150,120,76'); for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H; g.fillStyle = ['#b5612e', '#d39a3c', '#8a5a34', '#5f6b3c'][i % 4]; g.beginPath(); g.ellipse(x, y, 3.6, 2, r() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 260; i++) { const x = cx + (r() - 0.5) * 460, y = hy - 60 + r() * 420; soft(g, x, y, 30 + r() * 30, '206,196,170'); }
      const y0 = hy + hd + 6; for (let y = y0; y < H; y += 30) for (let k = 0; k < 3; k++) box(g, cx - 39 + k * 26 + (r() - 0.5) * 2, y, 25, 28, pick(['#b3aca0', '#a8a196', '#bdb6aa']), 1.6, 3);
    });
    return L;
  }

  // ---------- 4 畑の一軒家 ----------
  function farm(r, W, H) {
    const L = land(r, W, H, 16, '畑の一軒家'), { range, pick, M } = L; L.ground = ['#8f8452', ['#7a8a48', '#a39a5a', '#6f7a44', '#b0a468', '#8a7a4a']];
    const flip = r() < 0.5, X = (x, w = 0) => (flip ? W - x - w : x), y1 = range(300, 330), y2 = range(590, 620), x1 = range(420, 470), x2 = range(800, 850), crops = [];
    // fields: ridges that run east keep the snow behind them, ridges that run north do not
    const field = (x, y, w, h, kind) => {
      const fx = X(x, w), step = kind === 'stubble' ? 26 : pick([24, 27, 30]), east = kind === 'east';
      crops.push({ x: fx, y, w, h, kind, step });
      if (kind === 'east' || kind === 'north') for (let i = 0, n = Math.floor(((east ? h : w) - 16) / step); i < n; i++) { const o = 14 + i * step; if (east) L.block(rect(fx + 8, y + o, w - 16, step * 0.5), 0.42); else L.block(rect(fx + o, y + 8, step * 0.5, h - 16), 0.42); }
      if (kind === 'cabbage') for (let v = y + 20; v < y + h - 10; v += 34) for (let u = fx + 18; u < fx + w - 10; u += 30) { L.block(ring(u, v, 9, 6), 0.42); }
      if (kind === 'stubble') { const n = pick([3, 4]); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const u = fx + (w * (i + 0.5)) / n + range(-8, 8), v = y + h * (0.3 + 0.44 * j) + range(-6, 6); L.solids.push({ pts: [...ring(u, v, 17, 10).map((p) => [...p, 0]), ...ring(u, v, 15, 8).map((p) => [...p, 1.5]), [u, v, 2.7]] }); L.over.push((c) => { dot(c, u, v, 18, '#c9a75c', 2.2); stroke(c, '#94702f', 1.3, (q) => { for (let k = 0; k < 12; k++) { q.moveTo(u, v); q.lineTo(u + 16 * Math.cos(k * 0.52), v + 16 * Math.sin(k * 0.52)); } }); dot(c, u, v, 4, '#e0c27c', 1.4); }); L.caps.push([u, v, 13, 1.7]); L.clear(u, v, 44); } }
    };
    const kinds = ['north', 'east', 'cabbage', 'stubble', 'east', 'north']; for (let i = 5; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    field(x1 + 26, -20, x2 - x1 - 40, y1 + 6, kinds[0]); field(x2 + 14, -20, W - x2, y1 + 6, kinds[1]);
    field(x2 + 14, y1 + 20, W - x2, y2 - y1 - 34, kinds[2]); field(-20, y2 + 20, x1 - 4, H - y2, kinds[3]); field(x1 + 26, y2 + 20, x2 - x1 - 40, H - y2, kinds[4]); field(x2 + 14, y2 + 20, W - x2, H - y2, kinds[5]);
    const hw = 190, hd = 120, hx = X(150, hw), hy = range(150, 170); const h = L.house(hx, hy, hw, hd, 3.6, 7.4, pick([['#8a7a52', '#6d5f3e'], ...ROOF])); L.house(X(40, 72), hy + 70, 72, 96, 3, 4.8, pick(ROOF), 'z');
    for (let i = 0; i < 9; i++) L.crown(X(34 + i * 42) + range(-4, 4), 70 + range(-10, 10) + (i < 2 ? 30 : 0), range(24, 31), range(7, 10)); // the trees that keep the north wind off
    // two long greenhouses: snow slides from them first
    for (let i = 0; i < 2; i++) { const gx = X(x1 + 60 + i * 124, 84), gy = y1 + 34, gh = y2 - y1 - 60; L.solids.push({ pts: [...rect(gx, gy, 84, gh).map((p) => [...p, 0]), ...rect(gx + 12, gy, 60, gh).map((p) => [...p, 1.7]), [gx + 42, gy, 2.6], [gx + 42, gy + gh, 2.6]] }); L.roofs.push({ kind: 'flat', p: rect(gx, gy, 84, gh), h: 0, color: '#d5e4e2', melt: 0.2, edge: 0, top: (c) => { box(c, gx, gy, 84, gh, 'rgba(222,236,236,.78)', 0); stroke(c, 'rgba(90,120,124,.6)', 1.6, (q) => { for (let y = gy + 18; y < gy + gh; y += 22) { q.moveTo(gx + 2, y); q.quadraticCurveTo(gx + 42, y - 6, gx + 82, y); } q.moveTo(gx + 42, gy); q.lineTo(gx + 42, gy + gh); }); c.fillStyle = 'rgba(86,132,74,.35)'; for (const o of [10, 34, 58]) c.fillRect(gx + o, gy + 8, 16, gh - 16); } }); L.clear(gx + 42, gy + 60, 90); L.clear(gx + 42, gy + gh - 60, 90); }
    const tx = X(330) + range(-20, 20), ty = y1 + range(70, 120); L.tree(tx, ty, { h: 2.6, len: 33, arms: 7, n: 4, w: 1.6, up: 0.04, trunk: 11, fruit: '#f0902e' });
    const kx = X(x2 + 150), ky = y1 + 150; L.pole(kx, ky, 2.1, 4); L.bar(kx - 20, ky, 1.5, kx + 20, ky, 1.5, 7); L.block(ring(kx, ky, 9, 8), 2.2, 1.9); L.over.push((c) => { stroke(c, KEY, 9, (q) => { q.moveTo(kx - 20, ky); q.lineTo(kx + 20, ky); }); stroke(c, '#4a6f9a', 6, (q) => { q.moveTo(kx - 20, ky); q.lineTo(kx + 20, ky); }); dot(c, kx, ky, 11, '#d9b46c', 2); dot(c, kx, ky, 4, '#b48a44', 1); });
    L.car(X(300, 69), y2 - 70, '#e9e4d8'); L.hedge(X(118), hy + hd + 22, 11, 0.9, '#d2495a'); L.hedge(X(142), hy + hd + 24, 10, 0.9, '#d2495a');
    L.yard = [X(50, 330), y1 + 30, 330, y2 - y1 - 90]; L.door = [hx + hw * 0.5, hy + hd + 16, [hx + hw * 0.5 + 20, y1 + 40]];
    // the little river runs open all winter
    const sx = X(x1 + 6), river = (q) => { q.moveTo(sx, -20); q.bezierCurveTo(sx + 26, 200, sx - 30, 380, sx + 4, 560); q.bezierCurveTo(sx + 20, 700, sx - 16, 800, sx + 6, H + 20); }; L.wet = river; L.wetWidth = 15; L.clear(sx, 450, 30);
    const paths = [[0, y1 + 8, W, 13], [0, y2 + 4, W, 15], [X(x2 - 1, 12), 0, 12, H]];
    L.thin = (x, y) => (Math.abs(y - y2 - 11) < 9 ? 0.2 : 0.27);
    L.paint.push((g) => {
      for (const { x, y, w, h: d, kind, step } of crops) {
        box(g, x, y, w, d, kind === 'stubble' ? '#b59a5e' : '#7a5a40', 1.6); for (let i = 0; i < (w * d) / 90; i++) { g.fillStyle = i % 2 ? 'rgba(255,230,190,.12)' : 'rgba(30,16,10,.14)'; g.fillRect(x + r() * w, y + r() * d, 3, 2); }
        if (kind === 'east' || kind === 'north') { const e = kind === 'east'; for (let i = 0, n = Math.floor(((e ? d : w) - 16) / step); i < n; i++) { const o = 14 + i * step; if (e) box(g, x + 8, y + o, w - 16, step * 0.5, '#94704f', 1.2, 4); else box(g, x + o, y + 8, step * 0.5, d - 16, '#94704f', 1.2, 4); for (let k = 12; k < (e ? w : d) - 14; k += 13) { const u = e ? x + 8 + k : x + o + step * 0.25, v = e ? y + o + step * 0.25 : y + 8 + k; stroke(g, i % 3 ? '#5f9a4a' : '#7fae54', 2.4, (q) => { q.moveTo(u - 3, v - 3); q.lineTo(u + 3, v + 3); q.moveTo(u + 3, v - 4); q.lineTo(u - 2, v + 3); }); } } }
        if (kind === 'cabbage') for (let v = y + 20; v < y + d - 10; v += 34) for (let u = x + 18; u < x + w - 10; u += 30) { dot(g, u, v, 11, '#5f8f5a', 1.8); dot(g, u - 1, v - 1, 6.5, '#a9cc86', 1.2); }
        if (kind === 'stubble') { g.fillStyle = '#8a7238'; for (let v = y + 10; v < y + d; v += 13) for (let u = x + 8; u < x + w; u += 11) g.fillRect(u, v + (u % 3), 3, 5); }
      }
      for (const [x, y, w, d] of paths) { g.fillStyle = '#c2a878'; g.fillRect(x, y, w, d); } stroke(g, 'rgba(90,66,40,.5)', 2, (q) => { q.moveTo(0, y2 + 9); q.lineTo(W, y2 + 9); q.moveTo(0, y2 + 15); q.lineTo(W, y2 + 15); });
      for (const [w, col] of [[27, '#8a8a72'], [21, KEY], [17, '#5f93a4'], [5, 'rgba(230,244,246,.6)']]) stroke(g, col, w, river); for (const y of [y1 + 14, y2 + 11]) box(g, sx - 24, y - 12, 48, 24, '#b98656', 2);
      for (let i = 0; i < 60; i++) soft(g, X(40 + r() * 340), 200 + r() * (y2 - 230), 30 + r() * 50, '204,172,124');
    });
    L.crops = crops; return L;
  }

  // ---------- 5 団地 ----------
  function flats(r, W, H) {
    const L = land(r, W, H, 10.5, '団地'), { range, pick, M } = L, h = 14.2, d = 104, flip = r() < 0.5, X = (x, w = 0) => (flip ? W - x - w : x), rows = [-30, 366 + range(-8, 8), 760 + range(-8, 8)];
    const top = (x, y, w) => (g) => { for (let i = 0; i < 4; i++) { const u = x + (w * (i + 0.5)) / 4; box(g, u - 17, y + 14, 34, 30, '#c9c6bc', 1.8); stroke(g, '#5a5f66', 1.6, (q) => { q.moveTo(u + 40, y + 62); q.lineTo(u + 40, y + 86); for (let k = 0; k < 4; k++) { q.moveTo(u + 34 + k, y + 64 + k * 6); q.lineTo(u + 46 - k, y + 64 + k * 6); } }); dot(g, u - 40, y + 66, 5, '#c9c6bc', 1.4); } };
    const blocks = rows.map((y, i) => { const x = X(i === 1 ? range(150, 190) : range(-60, 40), 760), w = i === 1 ? range(690, 760) : 760; L.flat(rect(x, y, w, d), h, { color: ['#b4aea2', '#aeb2ac', '#b5a99c'][i], top: top(x, y, w) }); return { x, y, w }; });
    // the star houses: three arms, so that every room has a window to the sun
    for (const [x, y, a] of [[X(1010), 214, range(0, 1)], [X(1030), 640, range(0, 1)]]) { const q = []; for (let i = 0; i < 3; i++) { const t = a + i * 2.0944, m = t + 1.0472, u = Math.cos(t), v = Math.sin(t); q.push([x + u * 92 + v * 33, y + v * 92 - u * 33], [x + u * 92 - v * 33, y + v * 92 + u * 33], [x + Math.cos(m) * 38, y + Math.sin(m) * 38]); }
      for (let i = 0; i < 3; i++) { const t = a + i * 2.0944, u = Math.cos(t), v = Math.sin(t); L.block([[x + v * 33, y - u * 33], [x + u * 92 + v * 33, y + v * 92 - u * 33], [x + u * 92 - v * 33, y + v * 92 + u * 33], [x - v * 33, y + u * 33]], h); } L.roofs.push({ kind: 'flat', p: q, h, color: '#b9b3a4', melt: 0.72, edge: 0, top: (g) => { dot(g, x, y, 17, '#c9c6bc', 1.8); for (let i = 0; i < 3; i++) { const t = a + i * 2.0944; dot(g, x + Math.cos(t) * 66, y + Math.sin(t) * 66, 5, '#c9c6bc', 1.4); } } }); }
    const tx = X(76), ty = 420; for (let i = 0; i < 6; i++) L.pole(tx + 22 * Math.cos(i * 1.047), ty + 22 * Math.sin(i * 1.047), 17, 5); L.solids.push({ tall: true, pts: [...ring(tx, ty, 26).map((p) => [...p, 16]), ...ring(tx, ty, 42).map((p) => [...p, 19]), ...ring(tx, ty, 42).map((p) => [...p, 22]), ...ring(tx, ty, 14, 8).map((p) => [...p, 24])] }); // the water tower
    L.over.push((c) => { dot(c, tx, ty, 43, '#c3cdd0', 2.8); dot(c, tx, ty, 30, '#d8dfe0', 1.4); stroke(c, 'rgba(42,38,48,.4)', 1.4, (q) => { for (let i = 0; i < 12; i++) { q.moveTo(tx, ty); q.lineTo(tx + 42 * Math.cos(i * 0.5236), ty + 42 * Math.sin(i * 0.5236)); } }); dot(c, tx, ty, 11, '#8fa0a6', 2); }); L.caps.push([tx, ty, 34, 0.95]); L.clear(tx, ty, 70);
    // between the blocks: washing in rows, cars in rows, and a round patch of sand
    const cloth = ['#d96a5b', '#6fa8c8', '#e2a33a', '#f4f1e8', '#88b06a', '#c98ab5', '#f4f1e8', '#4f6f9a'], lx = X(210, 300); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) L.laundry(lx + i * 78, 176 + j * 46, 62, Array.from({ length: 6 }, () => pick(cloth)));
    const cars = X(560, 270); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) if (r() < 0.74) L.car(cars + i * 30, 180 + j * 88, pick(CARS), true);
    const sx = X(300), sy = 640; for (let i = 0; i < 7; i++) { const t = i * 0.9, u = sx + Math.cos(t) * 84, v = sy + Math.sin(t) * 74; if (i !== 2) L.tree(u, v, { h: 3.6, len: 17, arms: 6, n: 3, w: 1.5, up: 0.09, trunk: 7 }); } // sand, and a ring of cherry trees
    const gx = X(480, 90), gy = 650; for (const u of [0, 45, 90]) { L.bar(gx + u, gy - 14, 0, gx + u, gy, 2.6, 3); L.bar(gx + u, gy + 14, 0, gx + u, gy, 2.6, 3); } L.bar(gx, gy, 2.6, gx + 90, gy, 2.6, 3); for (const u of [15, 30, 60, 75]) L.block(rect(gx + u - 5, gy - 3, 10, 6), 0.55, 0.45); L.over.push((c) => { stroke(c, KEY, 5, (q) => { q.moveTo(gx, gy); q.lineTo(gx + 90, gy); for (const u of [0, 45, 90]) { q.moveTo(gx + u, gy - 14); q.lineTo(gx + u, gy + 14); } }); stroke(c, '#d2503c', 2.8, (q) => { q.moveTo(gx, gy); q.lineTo(gx + 90, gy); for (const u of [0, 45, 90]) { q.moveTo(gx + u, gy - 14); q.lineTo(gx + u, gy + 14); } }); for (const u of [15, 30, 60, 75]) box(c, gx + u - 5, gy + 2, 10, 6, '#e0b030', 1.2); }); L.clear(gx + 45, gy, 80);
    const jx = X(640, 170); for (let i = 0; i < 12; i++) L.bicycle(jx + i * 14, 610, 1.57, pick(['#c9442f', '#3f7a86', '#d9b23a', '#5b8a4a', '#8a8f96'])); L.flat(rect(jx - 12, 594, 190, 32), 2.3, { z: 2.1, color: '#8fa0a6', melt: 0.5, edge: 4 }); L.clear(jx + 90, 610, 110);
    for (let i = 0; i < 20; i++) L.hedge(blocks[1].x + 16 + i * 35, rows[1] + d + 16, range(8, 11), 1, r() < 0.3 ? '#d2495a' : null); for (const x of [X(140), X(560), X(880)]) L.lampPost(x, 566, 5, 12);
    L.yard = [X(420, 420), 520, 420, 220]; L.door = [blocks[1].x + blocks[1].w * 0.62, rows[1] + d + 34, [X(600), 560]];
    L.thin = (x, y) => (y > 556 && y < 582 ? 0.2 : 0.27);
    L.paint.push((g) => {
      for (let i = 0; i < 70; i++) soft(g, r() * W, r() * H, 40 + r() * 70, i % 2 ? '120,130,76' : '204,180,136');
      asphalt(L, g, -10, 556, W + 20, 26, 500); asphalt(L, g, X(540, 310), 156, 310, 168, 900); stroke(g, '#e9e6dc', 2.6, (q) => { for (let j = 0; j < 2; j++) for (let i = 0; i <= 9; i++) { q.moveTo(cars - 6 + i * 30, 172 + j * 88); q.lineTo(cars - 6 + i * 30, 228 + j * 88); } });
      box(g, lx - 16, 158, 330, 128, '#c2b79c', 1.8, 6); dot(g, sx, sy, 46, '#b3aca0', 2.4); dot(g, sx, sy, 39, '#e0cc9c', 1.4); stroke(g, '#c2a878', 13, (q) => { q.moveTo(sx, sy - 46); q.lineTo(sx, 582); q.moveTo(X(1030), 582); q.lineTo(X(1030), 570); q.moveTo(X(940), 556); q.quadraticCurveTo(X(930), 340, X(860), 250); });
    });
    return L;
  }

  // ---------- 6 駅前 ----------
  function station(r, W, H) {
    const L = land(r, W, H, 15, '駅前'), { range, pick, M } = L, T = [96, 128, 236, 268], PY = 150, PH = 64, flip = r() < 0.5, X = (x, w = 0) => (flip ? W - x - w : x);
    // two lines on either side of one platform, and wires over them
    L.block(rect(X(110, 900), PY, 900, PH), 1.1); const cw = 380, cx0 = X(250, cw); L.flat(rect(cx0, PY + 8, cw, PH - 16), 4.6, { z: 4.2, color: '#7f93a0', melt: 0.5, edge: 0, top: (g) => stroke(g, 'rgba(42,38,48,.35)', 1.6, (q) => { for (let x = cx0 + 16; x < cx0 + cw; x += 16) { q.moveTo(x, PY + 9); q.lineTo(x, PY + PH - 9); } }) }); for (let i = 0; i < 5; i++) L.pole(cx0 + 24 + (i * (cw - 48)) / 4, PY + PH / 2, 4.3, 5);
    for (let i = 0; i < 7; i++) { const x = 40 + i * 184 + (flip ? 24 : 0); L.pole(x, 64, 7.4, 6); L.pole(x, 304, 7.4, 6); L.bar(x, 64, 7, x, 304, 7, 5); L.over.push((c) => { stroke(c, KEY, 7, (q) => { q.moveTo(x, 64); q.lineTo(x, 304); }); stroke(c, '#8f9aa0', 4, (q) => { q.moveTo(x, 64); q.lineTo(x, 304); }); dot(c, x, 64, 6, '#b3aca0', 1.8); dot(c, x, 304, 6, '#b3aca0', 1.8); }); L.stems.push([x, 304, 4]); }
    for (const y of [112, 252]) { L.bar(-20, y, 6, W + 20, y, 6, 1.6); L.over.push((c) => stroke(c, 'rgba(30,28,38,.75)', 1.6, (q) => { q.moveTo(-20, y); q.lineTo(W + 20, y); })); }
    // the bridge over the lines: a roofed way on legs, and its stairs
    const bx = X(800, 52); L.flat(rect(bx, 46, 52, 316), 8.2, { z: 5.4, color: '#8fa898', melt: 0.56, edge: 6, top: (g) => stroke(g, 'rgba(42,38,48,.3)', 1.6, (q) => { q.moveTo(bx + 26, 46); q.lineTo(bx + 26, 362); for (let y = 66; y < 362; y += 24) { q.moveTo(bx, y); q.lineTo(bx + 52, y); } }) }); for (const y of [54, 182, 354]) for (const u of [8, 44]) L.pole(bx + u, y, 5.6, 6);
    const stair = (x, y, w, up) => { const n = 9; for (let i = 0; i < n; i++) L.block(rect(x + (w * i) / n, y, w / n + 1, 34), up ? 5.4 * (1 - i / n) : (5.4 * (i + 1)) / n); L.over.push((c) => { box(c, x, y, w, 34, '#b9b4aa', 2.2); stroke(c, 'rgba(42,38,48,.6)', 1.6, (q) => { for (let i = 1; i < 14; i++) { q.moveTo(x + (w * i) / 14, y); q.lineTo(x + (w * i) / 14, y + 34); } }); }); };
    stair(flip ? bx + 52 : bx - 120, PY + 15, 120, flip); stair(flip ? bx - 120 : bx + 52, 326, 120, !flip);
    const sw = 300, sx = X(330, sw), hy = 336; L.house(sx, hy, sw, 122, 4.4, 7.6, pick([['#a8503c', '#86402f'], ['#5f7f8f', '#47616f'], ['#6b8a72', '#527059']])); const porch = rect(sx + 110, hy + 122, 80, 40); L.flat(porch, 3.4, { z: 3, color: '#c9b79a', melt: 0.4, edge: 5 }); for (const u of [116, 184]) L.pole(sx + u, hy + 156, 3, 5);
    // The square, and the clock on its pole. Its shadow is the hand of the biggest clock in town; and because the clock runs three
    // minutes fast, the marks on the ground have been put three minutes wrong as well.
    const px = 600 + (flip ? -1 : 1) * range(-70, -30), py = range(756, 772), CH = 4.4, R = 1.05; L.pole(px, py, CH, 6); L.solids.push({ pts: ring(0, 0, 1, 18).map(([u, v]) => [px + u * R * M, py, CH + R * 0.6 + v * R]) });
    L.dial = { x: px, y: py, h: CH + R * 0.6 }; L.stems.push([px, py, 5]); L.clear(px, py, 120);
    L.over.push((c) => { box(c, px - R * M, py - 5, R * M * 2, 10, '#3a404b', 2.2, 4); dot(c, px, py, 6, '#e9e6dc', 2); });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 13; i++) if (r() < 0.86) L.bicycle(X(60 + i * 15), 420 + j * 46, 1.57 + range(-0.08, 0.08), pick(['#c9442f', '#3f7a86', '#d9b23a', '#5b8a4a', '#8a8f96'])); L.flat(rect(X(48, 206), 402, 206, 34), 2.3, { z: 2.1, color: '#8fa0a6', melt: 0.5, edge: 4 }); L.clear(X(150), 440, 130);
    const bus = [X(900, 158), 560]; L.block(rect(...bus, 158, 38), 3.1); L.over.push((c) => { const [x, y] = bus; box(c, x, y, 158, 38, '#e9e4d8', 2.4, 7); box(c, x + 4, y + 14, 150, 10, '#3f8f76', 0); box(c, x + (flip ? 4 : 146), y + 3, 8, 32, '#2f3f4e', 1.4, 3); for (const u of [40, 96]) box(c, x + u, y + 5, 28, 28, '#d8d2c2', 1.4, 3); }); L.caps.push([bus[0] + 60, bus[1] + 19, 16, 1.4], [bus[0] + 112, bus[1] + 19, 15, 1.4]); L.clear(bus[0] + 80, bus[1] + 18, 120);
    for (let i = 0; i < 3; i++) L.car(X(880 + i * 92, 64), 470, i ? '#3a404b' : '#d9b23a'); for (const x of [X(60), X(330), X(880), X(1130)]) L.lampPost(x, 528, 6, 14);
    for (let i = 0; i < 6; i++) L.tree(X(70 + i * 30) + (i % 2) * 6, 640 + i * 34, { h: 3.4, len: 17, arms: 6, n: 3, w: 1.5, up: 0.08, trunk: 7 });
    let u0 = range(-50, 0); while (u0 < W) { const w = range(120, 220), t = r(); if (t < 0.5) L.flat(rect(u0, H - 26, w, 90), range(5, 9)); else L.house(u0, H - 30, w, 120, 4, 6, pick(ROOF)); u0 += w + range(16, 60); } // shops along the south
    L.yard = [px - 290, 600, 580, 210]; L.door = [sx + 150, hy + 170, [px + 60, 600]]; L.thin = () => 0.23;
    L.paint.push((g) => {
      g.fillStyle = '#7d766e'; g.fillRect(0, 60, W, 250); for (let i = 0; i < 3400; i++) { g.fillStyle = ['#948c82', '#665f58', '#a59c90'][i % 3]; g.fillRect(r() * W, 62 + r() * 246, 4, 3); }
      for (const y of T) { g.fillStyle = '#5a4436'; for (let x = 0; x < W; x += 15) g.fillRect(x, y - 11, 7, 22); for (const o of [-7, 7]) { stroke(g, KEY, 4.4, (q) => { q.moveTo(-10, y + o); q.lineTo(W + 10, y + o); }); stroke(g, '#c3cbd0', 2, (q) => { q.moveTo(-10, y + o); q.lineTo(W + 10, y + o); }); } }
      box(g, X(110, 900), PY, 900, PH, '#c9c3b6', 2.4); for (const y of [PY + 7, PY + PH - 11]) box(g, X(116, 888), y, 888, 4, '#e6c23a', 0);
      asphalt(L, g, -10, 384, W + 20, H - 360, 5200); box(g, sx - 40, hy + 100, sw + 80, 70, '#c2bbae', 2, 6); box(g, px - 330, 590, 660, 244, '#c9bfae', 2.4, 40); stroke(g, 'rgba(42,38,48,.16)', 1.4, (q) => { for (let x = px - 310; x < px + 320; x += 26) { q.moveTo(x, 594); q.lineTo(x, 830); } for (let y = 612; y < 830; y += 26) { q.moveTo(px - 326, y); q.lineTo(px + 326, y); } }); stroke(g, '#e9e6dc', 3, (q) => { q.moveTo(0, 530); q.lineTo(sx - 60, 530); q.moveTo(sx + sw + 60, 530); q.lineTo(W, 530); });
    });
    return L;
  }

  // ---------- 7 岬の灯台 ----------
  function cape(r, W, H) {
    const L = land(r, W, H, 13, '岬の灯台'), { range, pick, M } = L; L.ground = ['#9a8f5c', ['#87904f', '#a79a5e', '#7a7a48', '#b8a878', '#8a7a50']];
    const flip = r() < 0.5, X = (x, w = 0) => (flip ? W - x - w : x), lx = X(range(640, 700)), ly = range(600, 640), T = 20.5;
    // the edge of the land, walked from the north to the west; beyond it the sea takes all the snow
    const shore = [[930, -20], [900, 80], [985, 190], [940, 300], [1010, 400], [955, 520], [975, 640], [890, 730], [780, 770], [680, 830], [560, 790], [440, 838], [330, 770], [210, 800], [90, 745], [-30, 780]].map(([x, y]) => [X(x + range(-22, 22)), y + range(-18, 18)]);
    const coast = (c) => { c.moveTo(...shore[0]); for (let i = 1; i < shore.length - 1; i++) { const [x, y] = shore[i], [u, v] = shore[i + 1]; c.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); } c.lineTo(...shore[shore.length - 1]); };
    L.wet = (c) => { coast(c); c.lineTo(X(-30), H + 30); c.lineTo(X(W + 30), H + 30); c.lineTo(X(W + 30), -30); c.closePath(); };
    const tower = [[3.2, 0], [2.9, 6], [2.5, 14], [3.1, 16], [3.1, 16.6], [1.9, 16.7], [1.9, 19], [0.3, T]]; for (let i = 0; i + 1 < tower.length; i++) { const [a, z] = tower[i], [b, z2] = tower[i + 1]; L.solids.push({ tall: true, pts: [...ring(lx, ly, a * M, 16).map((p) => [...p, z]), ...ring(lx, ly, b * M, 16).map((p) => [...p, z2])] }); }
    const band = r() < 0.5 ? '#cf4632' : '#3f5f86'; L.over.push((c) => { dot(c, lx, ly, 3.2 * M, '#f3f1ea', 2.8); dot(c, lx, ly, 3.1 * M - 5, band, 2); dot(c, lx, ly, 2.55 * M, '#f6f4ee', 2.2); stroke(c, 'rgba(42,38,48,.5)', 1.6, (q) => { for (let i = 0; i < 16; i++) { q.moveTo(lx + 2.55 * M * Math.cos(i * 0.3927), ly + 2.55 * M * Math.sin(i * 0.3927)); q.lineTo(lx + 3.1 * M * Math.cos(i * 0.3927), ly + 3.1 * M * Math.sin(i * 0.3927)); } }); dot(c, lx, ly, 1.9 * M, '#9fc4cc', 2.4); dot(c, lx, ly, 1.5 * M, band, 2); dot(c, lx, ly, 4, '#f3f0e6', 1.6); }); L.caps.push([lx, ly, 1.2 * M, 1.7]); L.stems.push([lx, ly, 3.2 * M]); L.clear(lx, ly, 90);
    const wall = ring(lx, ly, 104, 26), door = flip ? 0 : 13; const arc = wall.filter((_, i) => Math.abs(i - door) > 1); const at = arc.findIndex((p, i) => i && Math.hypot(p[0] - arc[i - 1][0], p[1] - arc[i - 1][1]) > 60), turn = at > 0 ? [...arc.slice(at), ...arc.slice(0, at)] : arc; for (let i = 0; i + 1 < turn.length; i++) L.bar(...turn[i], 0.6, ...turn[i + 1], 0.6, 1.2 * M * 0.6); for (let i = 0; i + 1 < turn.length; i++) { const [a, b] = turn[i], [u, v] = turn[i + 1]; L.solids.push({ pts: [[a, b, 0], [u, v, 0], [a, b, 1.2], [u, v, 1.2], [a + 4, b + 4, 1.2], [u + 4, v + 4, 1.2]] }); }
    L.over.push((c) => { stroke(c, KEY, 11, (q) => turn.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)))); stroke(c, '#f3f1ea', 7, (q) => turn.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)))); });
    const hx = X(330, 170), hy = range(470, 500); L.house(hx, hy, 170, 104, 3.4, 5.8, pick(ROOF)); L.house(X(262, 52), hy + 40, 52, 58, 2.6, 3.8, pick(ROOF), 'z'); L.laundry(hx + 30, hy + 132, 84, ['#6fa8c8', '#f4f1e8', '#e2a33a', '#f4f1e8']);
    // pines that the wind has combed to one side
    for (let i = 0; i < 9; i++) { const x = X(80 + i * 66 + range(-20, 20)), y = 130 + range(-70, 60) + (i % 3) * 34; L.crown(x, y, range(26, 46), range(5, 9), ['#2f5648', '#54806a', '#203f35']); }
    const way = [[X(500), hy + 70], [X(560), hy + 96], [X(600), ly + 10]], fx = [[X(850), 60], [X(850), 200], [X(880), 330], [X(866), 470]]; L.fence(fx, 1.2, 34); L.bench(X(770, 40), 300, 40, 9);
    const sx = X(760), sy = 440; L.block(rect(sx - 9, sy - 7, 18, 14), 2.4); L.over.push((c) => box(c, sx - 10, sy - 8, 20, 16, '#8f9896', 2)); L.clear(sx, sy, 40);
    const rocks = shore.slice(1, -1).flatMap(([x, y]) => Array.from({ length: 5 }, () => [x + range(-46, 46), y + range(-26, 50), range(6, 21)]));
    for (const [x, y, k] of rocks) if (k > 12) L.block(ring(x, y, k, 7), k / 13);
    const boats = [0, 1, 2].slice(0, 2 + Math.floor(r() * 2)).map((i) => [X(150 + i * 74), 690 + i * 6, pick(['#5a86a0', '#b5563c', '#e9e4d8'])]); for (const [x, y] of boats) L.block([[x - 14, y + 34], [x + 14, y + 34], [x + 15, y - 10], [x, y - 40], [x - 15, y - 10]], 0.9);
    L.over.push((c) => { for (const [x, y, col] of boats) { shape(c, [[x - 14, y + 34], [x + 14, y + 34], [x + 15, y - 10], [x, y - 40], [x - 15, y - 10]], col, 2.4); shape(c, [[x - 9, y + 28], [x + 9, y + 28], [x + 10, y - 8], [x, y - 28], [x - 10, y - 8]], '#d9c49a', 1.6); box(c, x - 10, y + 6, 20, 5, '#a9774a', 1.2); box(c, x - 9, y - 10, 18, 5, '#a9774a', 1.2); } });
    L.yard = [X(180, 560), 230, 560, 220]; L.door = [hx + 100, hy + 116, way[1], way[2]]; L.night = [lx, ly];
    L.paint.push((g) => {
      for (let i = 0; i < 60; i++) soft(g, r() * W, r() * H, 40 + r() * 80, i % 2 ? '120,130,76' : '206,184,130');
      stroke(g, '#cdb88a', 17, (q) => { q.moveTo(hx + 100, hy + 118); q.quadraticCurveTo(...way[1], ...way[2]); q.moveTo(hx + 100, hy + 118); q.bezierCurveTo(X(400), 660, X(230), 600, X(170), 670); q.moveTo(hx + 60, hy); q.bezierCurveTo(X(400), 320, X(480), 200, X(430), -20); });
      const [m, c] = [document.createElement('canvas')].map((k) => { k.width = W; k.height = H; return [k, k.getContext('2d')]; })[0]; // the sea, on a sheet of its own
      c.fillStyle = '#2f6f8a'; c.beginPath(); L.wet(c); c.fill(); c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 90; i++) soft(c, r() * W, r() * H, 60 + r() * 110, i % 2 ? '20,64,96' : '86,160,170');
      for (const [w, col] of [[92, 'rgba(96,170,176,.35)'], [54, 'rgba(140,200,196,.4)'], [26, 'rgba(236,246,244,.55)'], [12, '#f4f8f6']]) { c.beginPath(); coast(c); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); }
      stroke(c, 'rgba(236,246,246,.5)', 2.4, (q) => { for (let i = 0; i < 150; i++) { const x = r() * W, y = r() * H, l = 10 + r() * 26; q.moveTo(x, y); q.quadraticCurveTo(x + l / 2, y - 6, x + l, y); } });
      g.drawImage(m, 0, 0); g.beginPath(); coast(g); ink(g, 3);
    });
    // drawn over snow and sea alike: rocks with their own cap
    L.over.unshift((c) => { for (const [x, y, k] of rocks) { shape(c, ring(x, y, k, 7).map(([u, v], i) => [u + 3 * Math.sin(i * 3 + k), v + 3 * Math.cos(i * 5 + k)]), ['#7d7a76', '#8f8a82', '#6d6a68'][Math.round(k) % 3], 2); } }); for (const [x, y, k] of rocks) if (k > 9) L.caps.push([x - 1, y - 2, k * 0.56, 2]);
    return L;
  }

  window.LANDS = [corner, school, shrine, farm, flats, station, cape];
})();
