/* 今年の番の馬と、来年の番の羊と、引き出し。toys.js と同じく、足もとのまん中が (0, 0)。 */
(() => {
  'use strict';
  const Y = globalThis.MABUTA_TOYS, { rng, L } = globalThis.MABUTA, { brushed, oval, round, shine, sheet, SUMI, TAU } = Y;
  const RED = '#c3352b', GOLD = '#e0b04a', PEEL = '#ee8a26';
  /** 綿のかたまり。まるを重ねて、下のほうを少し暗く */
  function wool(g, puffs, seed, tone = ['#d8cbb4', '#f6eedd', '#fffaf0']) {
    const r = rng(seed);
    for (const [i, c] of tone.entries()) for (const [x, y, q] of puffs) { g.fillStyle = c; g.fill(oval(x - i * 1.5, y - i * q * 0.13 + 2, q * (1 - i * 0.17), q * (0.96 - i * 0.17))); }
    g.lineCap = 'round'; g.lineWidth = 2; g.strokeStyle = 'rgba(140,112,84,.4)';
    for (const [x, y, q] of puffs) { const a = r() * TAU; g.beginPath(); g.arc(x - q * 0.1, y - q * 0.1, q * 0.36, a, a + 3.6); g.stroke(); }
  }
  /** みかんの皮の、うずまき */
  const curl = (g, x, y, s, turn) => {
    const line = (w, c, d) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let a = 0; a <= 8.4; a += 0.3) { const q = (3 + a * 2.5) * s; g.lineTo(x + Math.cos(a * turn) * q + d, y + Math.sin(a * turn) * q + d); } g.stroke(); };
    line(12 * s, '#a9530f', 1.6); line(10 * s, PEEL, 0); line(2.4 * s, 'rgba(255,226,170,.75)', -2);
  };
  /** 黒い馬。右を向いている */
  const horse = (s) => sheet(210, 210, 100, 196, s, (g) => {
    const r = rng(12);
    for (const [x, d] of [[-30, 1], [44, 1], [-46, 0], [28, 0]]) { const p = new Path2D(); p.roundRect(x - 12, -58, 24, 58, [6, 6, 9, 9]); round(g, p, d ? '#15131a' : '#2b2833', [x - 13, -58, 26, 60], r, { grit: 20 }); g.fillStyle = GOLD; g.fillRect(x - 12, -15, 24, 5); }
    brushed(g, [[-60, -96], [-82, -92], [-86, -60], [-78, -34]], 21, '#e9dcc0', 0.5); brushed(g, [[-62, -96], [-78, -84], [-80, -58]], 6, RED, 0.4);
    const b = new Path2D('M-66 -78C-70 -110 -40 -116 -8 -108C20 -112 40 -128 44 -156C52 -186 92 -182 100 -162C110 -150 114 -138 106 -130C96 -122 82 -128 74 -130C70 -112 70 -92 62 -72C54 -48 -56 -46 -66 -78Z');
    round(g, b, '#2b2833', [-72, -184, 186, 138], r, { gloss: 1, dark: 0.5 });
    g.save(); g.clip(b);
    // くらと、むねのかざり
    g.fillStyle = RED; g.fill(new Path2D('M-34 -122Q-8 -112 20 -122L24 -74Q-6 -64 -38 -74Z')); g.strokeStyle = GOLD; g.lineWidth = 5; g.stroke(new Path2D('M-34 -122L-38 -74Q-6 -64 24 -74L20 -122'));
    for (const [x, y] of [[-20, -90], [4, -88]]) { g.fillStyle = GOLD; for (let i = 0; i < 5; i++) g.fill(oval(x + Math.cos(i * 1.257) * 6, y + Math.sin(i * 1.257) * 6, 4, 4)); }
    brushed(g, [[34, -130], [52, -114], [74, -116]], 10, RED, 0.8); g.fillStyle = GOLD; g.fill(oval(56, -108, 7, 8));
    brushed(g, [[62, -178], [74, -150], [98, -140]], 6, RED, 0.8); brushed(g, [[90, -166], [90, -146], [84, -128]], 6, RED, 0.8);
    g.restore();
    // たてがみと耳
    for (const [x, y] of [[36, -142], [38, -156], [44, -170], [54, -180]]) brushed(g, [[x + 6, y], [x - 8, y - 6], [x - 16, y + 6]], 13, '#e9dcc0', 0.6);
    for (const x of [60, 72]) { g.fillStyle = '#2b2833'; g.fill(new Path2D(`M${x - 8} -174L${x - 1} -198L${x + 8} -174Z`)); }
    g.fillStyle = '#0b0a0d'; g.fill(oval(104, -148, 3, 3)); brushed(g, [[92, -132], [100, -136], [108, -136]], 3, '#e9dcc0');
    shine(g, -30, -106, 16, 4, -0.1, 0.4); shine(g, 74, -174, 10, 4, 0.2, 0.4);
  });
  /** 目は、あとからかく。綿と角も */
  function uma(g, o, art, look) {
    const k = o.wool; Y.put(g, art);
    g.fillStyle = '#f7f0df'; g.fill(oval(80, -160, 9, 8)); g.fillStyle = SUMI; g.fill(oval(80 + look[0] * 4 * o.face, -160 + look[1] * 3, 5, 5.4)); shine(g, 78 + look[0] * 4 * o.face, -162 + look[1] * 3, 1.8, 1.8, 0, 0.9);
    if (k > 0) {
      const puffs = [[-60, -74, 22], [-62, -98, 22], [-44, -116, 23], [-18, -122, 25], [10, -122, 25], [32, -128, 23], [38, -150, 21], [48, -170, 20], [64, -180, 18], [-38, -60, 21], [-10, -58, 21], [18, -58, 21], [44, -70, 21], [56, -92, 21], [58, -114, 19], [-30, -90, 27], [4, -90, 28], [34, -98, 26]];
      wool(g, puffs.slice(0, Math.ceil(puffs.length * k)), 5);
    }
    if (o.horns) { curl(g, 54, -166, 0.96, 1); curl(g, 82, -182, 0.66, -1); }
  }
  /** 羊。左を向いて、いつもねむい */
  const ewe = (s) => sheet(170, 140, 85, 126, s, (g) => {
    const r = rng(13);
    for (const x of [-22, 24, -8, 36]) { const p = new Path2D(); p.roundRect(x - 7, -26, 14, 26, [3, 3, 5, 5]); round(g, p, '#b98d66', [x - 8, -26, 16, 28], r, { grit: 12 }); }
    wool(g, [[-26, -32, 18], [-4, -28, 19], [20, -28, 19], [40, -36, 18], [48, -56, 18], [38, -76, 19], [16, -86, 20], [-8, -86, 19], [-26, -74, 18], [-30, -52, 19], [2, -56, 30], [26, -56, 25]], 6);
    round(g, new Path2D('M-30 -92C-48 -94 -70 -78 -74 -58C-76 -46 -58 -42 -46 -50C-32 -56 -18 -76 -30 -92Z'), '#d3a67c', [-76, -94, 58, 52], r, { gloss: 0.6, grit: 24 });
    brushed(g, [[-22, -84], [-8, -92], [2, -84]], 9, '#d3a67c', 0.6);
    g.fillStyle = '#7d5a45'; g.fill(oval(-70, -58, 3.4, 2.6)); brushed(g, [[-66, -50], [-60, -48], [-54, -51]], 3, '#7d5a45');
    wool(g, [[-34, -96, 13], [-20, -102, 13]], 8); g.strokeStyle = '#8a6a4a'; g.lineWidth = 8; g.beginPath(); for (let a = 0; a < 7.4; a += 0.3) g.lineTo(-20 + Math.cos(a + 2.6) * (2 + a * 1.7), -74 + Math.sin(a + 2.6) * (2 + a * 1.7)); g.stroke();
    g.strokeStyle = 'rgba(255,240,214,.5)'; g.lineWidth = 2; g.stroke();
  });
  function hitsuji(g, o, art) {
    Y.put(g, art); const x = -50, y = -72;
    if (o.sleep > 0.8) brushed(g, [[x - 8, y], [x, y + 5], [x + 8, y]], 4.4);
    else { g.fillStyle = '#f7f0df'; g.fill(oval(x, y, 8, 7)); g.fillStyle = SUMI; g.fill(oval(x - 2, y + 1.5, 4.4, 4.4)); g.save(); g.beginPath(); g.rect(x - 11, y - 10, 22, 7 + o.sleep * 9); g.clip(); g.fillStyle = '#c4966c'; g.fill(oval(x, y, 9.4, 8.4)); g.restore(); }
  }
  const fluff = (g, x, y, k) => { if (k > 0) wool(g, [[x + 14, y - 8, 12], [x - 6, y - 10, 19], [x - 24, y - 7, 14], [x + 4, y - 22, 15], [x + 28, y - 5, 10]].slice(0, Math.ceil(k * 5)).map(([a, b, q]) => [a, b, q * (0.55 + k * 0.5)]), 9); };
  /** 右の引き出し。中身（inside）は、前の板のうしろに見える。doze: 寝息でゆれる */
  function drawer(g, k, doze, board, inside) {
    const X = 460, T = L + 100, W = 430, H = 120, down = k * 62 + doze;
    if (k > 0) {
      g.save(); g.fillStyle = '#120805'; g.fillRect(X + 4, T, W - 8, down + 4); const q = g.createLinearGradient(0, T, 0, T + 62); q.addColorStop(0, 'rgba(0,0,0,.7)'); q.addColorStop(1, 'rgba(120,70,40,.6)'); g.fillStyle = q; g.fillRect(X + 12, T, W - 24, down); g.restore();
      wool(g, Array.from({ length: 24 }, (_, i) => [X + 34 + ((i * 7) % 24) * 15.8, T + 24 + ((i * 11) % 5) * 9, 19 + ((i * 5) % 4) * 5]), 10, ['#8a7866', '#b7a690', '#d2c4ac']);
    }
    if (k > 0) inside(T + down);
    if (k > 0 || doze) { g.save(); g.translate(0, down); g.fillStyle = 'rgba(8,2,0,.5)'; g.fillRect(X - 6 * k, T - 5, W + 12 * k, 8); g.drawImage(board.pic, X - 6 * k, T, W + 12 * k, H); g.restore(); }
  }
  /** 引き出しの前の板（room.js の右の引き出しと、同じ木と取っ手） */
  const front = (s) => sheet(430, 120, 0, 0, s, (g) => {
    const r = rng(14); g.fillStyle = '#4a2818'; g.fillRect(0, 0, 430, 120);
    for (let i = 0; i < 84; i++) { const y = r() * 120, a = r() * 6; g.strokeStyle = r() < 0.5 ? 'rgba(20,6,2,.16)' : 'rgba(230,170,110,.08)'; g.lineWidth = 0.8 + r() * 2; g.beginPath(); for (let u = 0; u <= 10; u++) g.lineTo(u * 43, y + Math.sin(u * 0.8 + a) * 3); g.stroke(); }
    g.strokeStyle = 'rgba(12,3,0,.62)'; g.lineWidth = 5; g.strokeRect(0, 0, 430, 120); g.fillStyle = 'rgba(255,214,160,.16)'; g.fillRect(3, 3, 424, 3);
    g.fillStyle = '#1d1512'; g.fill(oval(216, 52, 38, 7)); g.strokeStyle = '#2a211c'; g.lineWidth = 7; g.beginPath(); g.arc(216, 50, 30, 0.2, Math.PI - 0.2); g.stroke();
  });
  /** 皮をむいたみかん */
  const bare = (s) => sheet(100, 90, 50, 74, s, (g) => { const r = rng(15); round(g, oval(0, -28, 33, 28), '#f0a24a', [-34, -58, 68, 60], r, { gloss: 1, grit: 0 }); g.strokeStyle = 'rgba(255,240,214,.8)'; g.lineCap = 'round'; for (const x of [-27, -15, 0, 15, 27]) { g.lineWidth = x ? 3 : 4; g.beginPath(); g.moveTo(x * 0.1, -55); g.quadraticCurveTo(x * 1.5, -28, x * 0.1, -2); g.stroke(); } g.fillStyle = '#fff4dc'; g.fill(oval(0, -55, 8, 3.4)); });
  Object.assign(Y, { horse, uma, ewe, hitsuji, fluff, drawer, front, bare, curl });
})();
