// Nine places of the town on a night with snow. A number is a place: the first is the house by the road, the tenth is that house
// again with other things before it. Everything is drawn in daylight colours; index.html lays the night over it and lets it snow.
// S.piece(x, y, w, h, draw) is anything whose tops shall hold snow, S.bank(…) ground on which it grows, S.white(…) ground seen flat.
// `flips` lets a place be seen turned over. A left boot lies somewhere in every one of them.
(() => {
  'use strict';
  const KEY = '#1b2233';

  // ---------- what several places have in common ----------
  /** Colours laid over each other the way a printer wipes the block. */
  const wipe = (c, x, y, w, h, ...cols) => { const g = c.createLinearGradient(0, y, 0, y + h); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); c.fillStyle = g; c.fillRect(x, y, w, h); };
  const poly = (...p) => (c) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
  const hills = (c, y, amp, col, p, f = 0.006, to = 1200) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, to); for (let x = 0; x <= 900; x += 15) c.lineTo(x, y - amp * Math.sin(x * f + p) - amp * 0.4 * Math.sin(x * f * 2.8 + p * 2)); c.lineTo(900, to); c.fill(); };
  /** A cedar far away: tiers of boughs. */
  const cedar = (c, x, y, h, w, col) => {
    c.fillStyle = col; const top = y - h; c.beginPath(); c.moveTo(x, top); const n = 9;
    for (let s = 1; s <= n; s++) { const v = top + (h * s) / n, u = (w * s) / n / 2; c.lineTo(x + u, v); c.lineTo(x + u * 0.62, v - 8); }
    for (let s = n; s >= 1; s--) { const v = top + (h * s) / n, u = (w * s) / n / 2; c.lineTo(x - u * 0.62, v - 8); c.lineTo(x - u, v); }
    c.fill();
  };
  /** Roofs of a town far off, and the few windows that are still lit in it. */
  function town(S, c, x0, x1, y, size, cols, lights, chance = 0.35) {
    for (let x = x0; x < x1;) {
      const w = size * S.range(0.9, 2), h = size * S.range(0.5, 1), roof = size * S.range(0.25, 0.45), col = S.pick(cols);
      c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.lineTo(x - 4, y - h); c.lineTo(x + w * 0.2, y - h - roof); c.lineTo(x + w * 0.8, y - h - roof); c.lineTo(x + w + 4, y - h); c.lineTo(x + w, y - h); c.lineTo(x + w, y); c.fill();
      if (S.r() < chance) lights.push({ x: x + w * S.range(0.2, 0.6), y: y - h * S.range(0.6, 0.8), w: size * 0.18, h: size * 0.16, c: S.pick(['#b8742c', '#c08a40', '#a8652c']) });
      x += w + size * S.range(0, 0.5);
    }
  }
  /** 左の長ぐつ。町のどこかに、いつも片方だけある */
  function boot(b, col) {
    b.fill(col, (c) => { c.moveTo(-13, -56); c.lineTo(11, -56); c.lineTo(12, -24); c.bezierCurveTo(16, -18, 34, -18, 36, -6); c.lineTo(36, 0); c.lineTo(-14, 0); c.closePath(); });
    b.box(-15, -61, 28, 9, '#f3ead2', 2, 3); b.box(-16, -5, 53, 6, '#3a404b', 1.4, 2); b.fill('rgba(255,255,255,.35)', (c) => c.rect(-7, -48, 5, 26), 0);
  }
  /** The same boot over the night, for those who carry it. */
  const booted = (c, tone, col) => boot({ fill: (col, d, w = 2.4) => { c.beginPath(); d(c); c.fillStyle = col.startsWith('#') ? tone(col) : col; c.fill(); if (w) { c.strokeStyle = KEY; c.lineWidth = w; c.stroke(); } }, box(x, y, w, h, col, lw = 2.4) { c.beginPath(); c.rect(x, y, w, h); c.fillStyle = tone(col); c.fill(); if (lw) { c.strokeStyle = KEY; c.lineWidth = lw; c.stroke(); } } }, col);
  const lostBoot = (S, x, y, s = 1) => { let col; S.boot = S.piece(x - 24 * s, y - 72 * s, 72 * s, 80 * s, (b) => { b.c.translate(x, y); b.c.scale(s, s); boot(b, (col ??= S.pick(['#d2442f', '#e6b422', '#3f6fa3', '#5b8a4a']))); }); return col; };
  /** 部長 */
  const tortoise = (S, x, y, s = 1) => S.piece(x - 60 * s, y - 60 * s, 120 * s, 66 * s, (b) => {
    b.c.translate(x, y); b.c.scale(s, s);
    b.fill('#9a9a5e', (c) => c.ellipse(41, -20, 13, 10, -0.2, 0, 7)); b.dot(46, -23, 2, KEY, 0);
    for (const k of [-26, 20]) b.box(k, -12, 14, 12, '#8a8a52', 2, 4);
    const shell = (c) => { c.moveTo(-42, -11); c.bezierCurveTo(-40, -52, 26, -56, 34, -11); c.closePath(); };
    b.fill('#7a6a3c', shell).line('#4d4426', 2, (c) => { c.moveTo(-28, -12); c.lineTo(-18, -32); c.lineTo(8, -34); c.lineTo(20, -12); c.moveTo(-18, -32); c.lineTo(-14, -44); c.moveTo(8, -34); c.lineTo(6, -45); c.moveTo(-4, -33); c.lineTo(-4, -12); });
  });

  // ---------- 1 道ばたの家 ----------
  function house(S) {
    const X = (x) => (S.flip ? 900 - x : x);
    const { r, range, piece } = S, EAVE = 566, RIDGE = 398, EDGE = Math.round(range(540, 650)), GROUND = 1000;
    S.back((b, c) => {
      wipe(c, 0, 0, 900, 760, '#2f558c', '#6f9cc6', '#a9cbdf', '#d5e4e6');
      hills(c, 560, 60, '#8fb2c9', range(0, 6), 0.006, 800); hills(c, 610, 46, '#6d93b2', range(0, 6), 0.006, 800);
      const far = Array.from({ length: 9 }, () => ({ x: range(-20, 920), h: range(300, 520), w: range(70, 120), near: r() })).sort((p, q) => p.near - q.near);
      for (const t of far) cedar(c, t.x, 760, t.h, t.w, t.near < 0.4 ? '#5b7f97' : t.near < 0.75 ? '#41637c' : '#2f4c62');
      wipe(c, 0, 940, 900, 260, '#59687a', '#46566b');
      for (const [x, y, w, h, k] of Array.from({ length: 46 }, () => [range(-20, 920), range(1002, 1210), range(34, 92), range(12, 26), r()]).sort((p, q) => p[1] - q[1])) b.fill(k < 0.4 ? '#7d8b99' : k < 0.75 ? '#8d99a3' : '#6b7a8b', (k2) => k2.ellipse(x, y, w / 2, h / 2, 0, 0, 7), 2);
    });
    const panes = [], left = range(20, 60), door = left + 236, cx = Math.min(EDGE - 92, door + 214);
    const home = piece(0, 370, 900, 640, (b) => {
      const c = b.c;
      b.box(EDGE - 30, 742, 900, 236, '#8a6a4c'); b.line('#5f452f', 2, (k) => { for (let x = EDGE; x < 940; x += 34) { k.moveTo(x, 744); k.lineTo(x, 976); } });
      b.fill('#4f5b6c', poly(EDGE - 30, 748, EDGE - 30, 722, 920, 722, 920, 748)); b.line(KEY, 1.8, (k) => { for (let x = EDGE - 10; x < 920; x += 22) { k.moveTo(x, 724); k.lineTo(x, 746); } });
      b.box(-20, EAVE, EDGE - 10, 414, '#9b7550'); b.box(-20, 878, EDGE - 10, 102, '#6e4f36');
      b.line('#4f3826', 2, (k) => { for (let x = 10; x < EDGE - 40; x += 27) { k.moveTo(x, 880); k.lineTo(x, 978); } });
      b.box(-20, EAVE, EDGE - 10, 40, '#50382a', 0);
      const lat = (x, y, w, h, cols, rows) => { panes.push({ x, y, w, h }); b.box(x, y, w, h, '#ffd486'); b.line('#4a3323', 3.4, (k) => { for (let i = 1; i < cols; i++) { k.moveTo(x + (w * i) / cols, y); k.lineTo(x + (w * i) / cols, y + h); } for (let i = 1; i < rows; i++) { k.moveTo(x, y + (h * i) / rows); k.lineTo(x + w, y + (h * i) / rows); } }, 'butt'); b.box(x - 5, y - 5, w + 10, 9, '#4a3323', 0); b.box(x - 5, y + h - 4, w + 10, 10, '#4a3323', 0); };
      lat(left, 640, 200, 196, 12, 2);
      b.box(door - 8, 628, 146, 350, '#4a3323'); lat(door, 640, 62, 330, 3, 7); lat(door + 68, 640, 62, 330, 3, 7);
      if (cx > door + 180) { panes.push({ x: cx, y: 720, r: 48 }); b.dot(cx, 720, 48, '#ffd486', 6); b.line('#4a3323', 3, (k) => { k.moveTo(cx, 672); k.lineTo(cx, 768); k.moveTo(cx - 48, 720); k.lineTo(cx + 48, 720); }); }
      for (const x of [-10, EDGE - 46]) b.box(x, EAVE, 18, 414, '#5d4330');
      const roof = poly(-60, EAVE, -60, RIDGE, EDGE - 60, RIDGE, EDGE + 44, EAVE);
      b.fill('#56657a', roof); c.save(); c.beginPath(); roof(c); c.clip();
      for (let row = 0; row < 9; row++) { const y = RIDGE + 14 + row * 19; b.line('#39455a', 2, (k) => { for (let x = -60 + (row % 2) * 14; x < EDGE + 60; x += 28) { k.moveTo(x, y); k.quadraticCurveTo(x + 14, y + 11, x + 28, y); k.moveTo(x, y); k.lineTo(x, y - 15); } }); }
      c.restore();
      b.box(-60, EAVE - 6, EDGE + 106, 15, '#39455a', 2.4); b.fill('#39455a', poly(-60, RIDGE + 6, -60, RIDGE - 20, EDGE - 66, RIDGE - 20, EDGE - 48, RIDGE + 6));
    }, { floor: GROUND - 24, panes, slopes: [{ p: [[-60, EAVE - 2], [-60, RIDGE - 4], [EDGE - 62, RIDGE - 4], [EDGE + 40, EAVE - 2]], edge: [-60, EAVE - 6, EDGE + 44, EAVE - 6] }] });
    for (const p of panes) S.glow(p.r ? p.x : p.x + p.w / 2, p.r ? p.y : p.y + p.h / 2, (p.r ? p.r * 2 : Math.max(p.w, p.h)) * 1.05);
    const PX = EDGE + 62, LX = PX - 62;
    S.wires([[PX - 64, 125], [PX + 30, 125], [PX - 30, 171], [PX + 64, 171]].flatMap(([x, y]) => { const s = range(26, 58), to = range(-10, 24); return [[x, y, -20, y + to, s + 10], [x, y, 920, y + to, s]]; }));
    piece(PX - 110, 80, 200, 910, (b) => {
      b.box(PX - 9, 96, 18, 884, '#6b5140'); b.line('#4a372b', 1.6, (k) => { for (let y = 120; y < 970; y += 46) { k.moveTo(PX - 3, y); k.lineTo(PX - 3, y + 26); } });
      for (const y of [140, 186]) { b.box(PX - 74, y, 148, 11, '#6b5140'); for (const x of [-64, -30, 30, 64]) b.box(PX + x - 5, y - 15, 10, 15, '#e3e8ea', 1.8, 3); }
      b.tube('#39455a', 5, (k) => { k.moveTo(PX, 340); k.quadraticCurveTo(PX - 40, 322, LX, 346); });
      b.fill('#3b6f66', (k) => { k.moveTo(LX - 34, 372); k.quadraticCurveTo(LX - 24, 344, LX, 342); k.quadraticCurveTo(LX + 24, 344, LX + 34, 372); k.closePath(); });
    }, { floor: GROUND - 24 });
    S.glow(LX, 432, 430, '255,186,104', 0.95); S.halo(LX, 378); S.lamp(LX, 372);
    S.white([[-10, 974], [910, 974], [910, 1200], [-10, 1200]]);
    // four things that somebody has left before it
    const pool = window.THINGS.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const chosen = []; let room = 790;
    for (const t of pool) if (chosen.length < 4 && t.w <= room && !(t.glow && chosen.some((k) => k.glow))) { chosen.push(t); room -= t.w; }
    let at = 40 + range(0.1, 0.4) * room; const gap = (room * 0.6) / Math.max(1, chosen.length - 1), near = [];
    for (const t of chosen) { near.push(S.thing(t.id, at + t.w / 2, GROUND + range(-14, 26))); at += t.w + gap * range(0.7, 1.1); }
    lostBoot(S, Math.min(850, at - gap * 0.3 + 6), GROUND + 34, 0.86);
    const front = S.bank({ y: GROUND + 40, most: 250, near }); S.cat(1096, 1156);
    // whoever lives there hears every stroke of it
    const [knock, quiet] = window.CALLERS.upstairs(S, { win: [left, 640, 200, 196], roof: home, edge: EDGE, eave: EAVE, ridge: RIDGE, ground: GROUND, bank: front });
    S.thanks([0.2, 0.5, 0.8].map((k) => ({ x: X(k * (EDGE - 40)), w: EDGE * 0.17, y: EAVE + 20, h: EAVE - RIDGE + 60, low: 20 })), knock, 2, quiet);
  }

  // ---------- 2 駅のホーム ----------
  /** Colours of something drawn over the night, darkened by hand. */
  const inks = (k) => (hex) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (k + (1 - k) * [-0.12, 0.06, 0.55][(i - 1) / 2]))).join(',')})`;
  /** Somebody who has got off: it lifts its hat to whoever cleared the sign, once, `v` seconds in. */
  function snowTraveller(c, x, y, tone, v) {
    const hi = v > 0 && v < 1.8 ? Math.sin((v / 1.8) * Math.PI) : 0, ink = (w = 2.4) => { c.strokeStyle = KEY; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(30,44,80,.35)'; c.beginPath(); c.ellipse(2, 0, 50, 8, 0, 0, 7); c.fill();
    c.beginPath(); c.rect(38, -36, 46, 34); c.fillStyle = tone('#a9683a'); c.fill(); ink(); c.beginPath(); c.arc(61, -36, 9, Math.PI, 0); ink(3.4); c.beginPath(); c.moveTo(50, -36); c.lineTo(50, -2); c.moveTo(72, -36); c.lineTo(72, -2); ink(1.6);
    c.beginPath(); c.arc(0, -36, 37, 0, 7); c.fillStyle = tone('#f6f8fb'); c.fill(); ink(); c.beginPath(); c.moveTo(30, -46); c.lineTo(52, -42); ink(3.6);
    c.rotate(hi * 0.12); c.beginPath(); c.arc(0, -90, 26, 0, 7); c.fillStyle = tone('#f6f8fb'); c.fill(); ink();
    c.beginPath(); c.moveTo(-24, -72); c.quadraticCurveTo(0, -58, 24, -72); c.lineTo(23, -62); c.quadraticCurveTo(0, -48, -23, -62); c.closePath(); c.moveTo(-14, -60); c.lineTo(-20, -30); c.lineTo(-8, -31); c.lineTo(-5, -58); c.closePath(); c.fillStyle = tone('#d2442f'); c.fill(); ink(2);
    c.fillStyle = KEY; for (const d of [-9, 9]) { c.beginPath(); c.arc(d, -94, 3, 0, 7); c.fill(); } c.beginPath(); c.moveTo(-1, -89); c.lineTo(-17, -84); c.lineTo(-1, -82); c.closePath(); c.fillStyle = tone('#f0902e'); c.fill(); ink(1.6);
    const hx = -hi * 40, hy = -112 - hi * 26; c.beginPath(); c.moveTo(-30, -48); c.lineTo(hi ? hx - 16 : -52, hi ? hy + 2 : -34); ink(3.6);
    c.translate(hx, hy); c.rotate(-hi * 0.5); c.beginPath(); c.moveTo(-32, 0); c.lineTo(32, 0); c.lineTo(20, -5); c.lineTo(17, -28); c.lineTo(-17, -28); c.lineTo(-20, -5); c.closePath(); c.fillStyle = tone('#46505c'); c.fill(); ink(); c.beginPath(); c.rect(-19, -11, 38, 6); c.fillStyle = tone('#e0a92e'); c.fill(); c.restore();
  }
  function station(S) {
    const { r, range, piece } = S, far = [], EDGE = 900, hut = range(40, 84), roofEnd = hut + range(470, 540);
    Object.assign(S.night, { top: [20, 50, 82], low: [62, 112, 132], foot: [44, 76, 104], mid: 0.55 }); S.sky.wind = 0.6;
    S.back((b, c) => {
      wipe(c, 0, 0, 900, 700, '#3b7a97', '#6fa6b8', '#a9cdd2', '#d9e6e2');
      hills(c, 610, 34, '#93b7c0', range(0, 6), 0.005, 760); hills(c, 646, 22, '#6f98a6', range(0, 6), 0.008, 760);
      town(S, c, -10, 910, 684, 26, ['#5d818f', '#547684', '#4b6b7a'], far, 0.3);
      wipe(c, 0, 684, 900, 220, '#a7bfc4', '#c2d3d4'); // fields that sleep
      b.line('#86a3ab', 2, (k) => { for (let i = 0; i < 6; i++) { const y = 700 + i * i * 6; k.moveTo(-10, y); k.lineTo(910, y); } for (let i = -6; i < 12; i++) { k.moveTo(450 + i * 60, 686); k.lineTo(450 + i * 260, 890); } });
      for (let i = 0; i < 7; i++) { const s = 0.8 ** i, x = 960 - (1 - s) * 760, h = 230 * s; c.strokeStyle = '#41606d'; c.lineWidth = 7 * s; c.beginPath(); c.moveTo(x, 690 + 30 * s); c.lineTo(x, 690 + 30 * s - h); c.moveTo(x - 30 * s, 700 - h + 30 * s); c.lineTo(x + 30 * s, 700 - h + 30 * s); c.stroke(); }
      b.box(-10, 868, 920, 40, '#8f9a9c', 0); // the platform, seen from the other side of the line
      b.box(-10, 906, 920, 104, '#6d777b', 2.4); b.line('#4d565b', 2, (k) => { for (let row = 0; row < 3; row++) { k.moveTo(-10, 938 + row * 30); k.lineTo(910, 938 + row * 30); for (let x = -10 + (row % 2) * 46; x < 910; x += 92) { k.moveTo(x, 908 + row * 30); k.lineTo(x, 938 + row * 30); } } });
      wipe(c, 0, 1008, 900, 192, '#5b5f62', '#6e6a66');
      for (let i = 0; i < 900; i++) { c.fillStyle = ['#84837f', '#4d5053', '#9a958c'][i % 3]; c.beginPath(); c.ellipse(range(0, 900), range(1014, 1200), range(3, 8), range(2, 5), 0, 0, 7); c.fill(); }
      for (let x = -20; x < 900; x += 62) b.box(x, 1044, 38, 108, '#5a4436', 1.6);
    });
    S.lights(far);
    const cover = (x) => { const d = Math.min(x - hut + 26, roofEnd + 18 - x) / 44; return 1 - 0.94 * Math.max(0, Math.min(1, d)); };
    S.white([[-10, 868], [hut - 20, 868], [hut + 4, 904], [-10, 904]]); S.white([[roofEnd + 10, 868], [910, 868], [910, 904], [roofEnd - 8, 904]]);
    S.white([[-10, 1012], [910, 1012], [910, 1200], [-10, 1200]], ['#c3d0d6', '#dfe8ec', '#cfdbe2'], 60);
    const panes = [], x0 = hut + 24;
    piece(x0 - 8, 600, 270, 290, (b) => { // the waiting room
      b.box(x0, 620, 250, 266, '#d9d2b8'); b.box(x0, 800, 250, 86, '#4f8a80'); b.line('#3a6a62', 1.8, (k) => { for (let x = x0 + 14; x < x0 + 250; x += 14) { k.moveTo(x, 802); k.lineTo(x, 884); } });
      for (const x of [x0 + 18, x0 + 94]) { panes.push({ x, y: 672, w: 66, h: 108 }); b.box(x, 672, 66, 108, '#ffe0a0'); b.line('#4a3323', 4, (k) => { k.moveTo(x + 33, 672); k.lineTo(x + 33, 780); k.moveTo(x, 716); k.lineTo(x + 66, 716); }, 'butt'); }
      const d = x0 + 174; b.box(d, 664, 60, 220, '#5a4436'); panes.push({ x: d + 9, y: 674, w: 42, h: 116 }); b.box(d + 9, 674, 42, 116, '#ffe0a0'); b.box(d + 10, 806, 40, 66, '#6d5342', 1.6); b.dot(d + 53, 806, 3, '#e6b422', 1);
      b.box(x0 + 34, 742, 50, 38, '#3a2f2c', 0).box(x0 + 54, 672, 8, 72, '#3a2f2c', 0); // a stove, and somebody dozing beside it
      b.fill('#3a2f2c', (k) => { k.arc(x0 + 128, 742, 13, 0, 7); k.rect(x0 + 110, 754, 36, 28); }, 0);
    }, { panes });
    piece(hut - 16, 560, roofEnd - hut + 40, 332, (b) => { // posts and the roof over them
      for (const x of [roofEnd - 60, roofEnd - 200]) { b.box(x, 620, 13, 266, '#4c5a63'); b.line(KEY, 9, (k) => { k.moveTo(x + 6, 690); k.lineTo(x - 38, 628); k.moveTo(x + 6, 690); k.lineTo(x + 50, 628); }); b.line('#4c5a63', 5, (k) => { k.moveTo(x + 6, 690); k.lineTo(x - 38, 628); k.moveTo(x + 6, 690); k.lineTo(x + 50, 628); }); }
      const m = (hut + roofEnd) / 2; b.fill('#5b6d78', poly(hut, 612, m, 580, roofEnd, 612, roofEnd + 8, 628, hut - 8, 628)); b.box(hut - 10, 624, roofEnd - hut + 20, 13, '#3f4c55');
    });
    const cx = roofEnd - 126, cy = 682;
    piece(cx - 40, 632, 80, 90, (b) => { b.box(cx - 3, 634, 6, 18, '#3f4c55', 1.6); b.dot(cx, cy, 33, '#3f4c55', 2.6); b.dot(cx, cy, 27, '#fff8e0', 1.6); b.line(KEY, 2.4, (k) => { for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; k.moveTo(cx + Math.sin(a) * 23, cy - Math.cos(a) * 23); k.lineTo(cx + Math.sin(a) * 19, cy - Math.cos(a) * 19); } }); }, { bare: true, panes: [{ x: cx, y: cy, r: 27, c: '#8a7a50' }] });
    // The whole night goes by on this clock, and like the one before the station it is three minutes fast.
    S.late((c, fall) => { const min = 21 * 60 + 30 + ((fall - 9) / 511) * 560 + 3; c.strokeStyle = '#171420'; c.lineCap = 'round'; for (const [a, l, w] of [[min / 720, 13, 4], [min / 60, 21, 2.6]]) { c.lineWidth = w; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + (S.flip ? -1 : 1) * Math.sin(a * 6.2832) * l, cy - Math.cos(a * 6.2832) * l); c.stroke(); } });
    const bx = roofEnd - 128; S.thing('bench', bx, 890, 0.62, { bare: true }); // under the roof it stays as it is
    const nx = range(roofEnd + 116, 730);
    piece(nx - 106, 676, 212, 214, (b) => { // the name of the station
      for (const x of [nx - 78, nx + 68]) b.box(x, 690, 10, 198, '#e3e8ea'); b.box(nx - 100, 690, 200, 104, '#fbf7ea', 2.6, 4); b.box(nx - 100, 758, 200, 13, '#3b8f7c', 0); b.box(nx + 14, 758, 34, 13, '#3b6fd0', 0);
      b.text('となり町', nx, 727, 37, KEY); b.text('ふもと', nx - 64, 783, 14, KEY); b.text('川と橋', nx + 62, 783, 14, KEY);
    }, { panes: [{ x: nx - 98, y: 692, w: 196, h: 64, c: '#3c4448' }] });
    const lx = Math.min(866, nx + range(130, 170));
    piece(lx - 60, 440, 80, 450, (b) => { b.tube('#4c5a63', 7, (k) => { k.moveTo(lx, 888); k.lineTo(lx, 480); k.quadraticCurveTo(lx, 456, lx - 26, 458); }); b.fill('#3b6f66', (k) => { k.moveTo(lx - 54, 480); k.quadraticCurveTo(lx - 48, 452, lx - 28, 452); k.quadraticCurveTo(lx - 8, 452, lx - 2, 480); k.closePath(); }); });
    S.glow(lx - 28, 560, 400, '255,206,140', 0.9); S.halo(lx - 28, 486, 130); S.lamp(lx - 28, 482, 0.4, 900);
    S.glow((hut + roofEnd) / 2 + 60, 760, 300, '214,236,214', 0.75); S.glow(x0 + 100, 730, 190, '255,206,130', 0.6); S.glow(nx, 740, 150, '235,240,230', 0.5);
    const slow = r() < 0.45; if (slow) tortoise(S, roofEnd + 40, 900, 0.62); lostBoot(S, slow ? hut - 14 : roofEnd + 34, 898, 0.66);
    if (r() < 0.5) S.piece(nx - 200, 840, 60, 56, (b) => { b.box(nx - 196, 850, 50, 40, '#a9774a', 2.4, 4); b.tube('#5a3f2c', 4, (k) => k.arc(nx - 171, 850, 9, Math.PI, 0)); b.line('#6d4c30', 3, (k) => { k.moveTo(nx - 184, 850); k.lineTo(nx - 184, 890); k.moveTo(nx - 158, 850); k.lineTo(nx - 158, 890); }); });
    S.bank({ y: 906, most: 62, to: 909, cover, tones: ['#f6f8f9', '#e7eef2', '#bfcfda'] }); S.cat(884, 892, 0.62);
    // the line itself: two rails, and snow that comes up from below until they are gone
    const rail = (y, h) => piece(-20, y - 4, 940, h + 8, (b) => { b.box(-20, y, 940, h, '#8d9aa2', 2); b.box(-20, y, 940, h * 0.35, '#d6dfe3', 0); }, { rate: 0.3 });
    rail(1062, 13); S.bank({ y: 1078, most: 26, tones: ['#eaf0f4', '#d9e4ea', '#c2d1dc'] });
    rail(1128, 17); 
    const sx = range(640, 800); piece(sx - 40, 1010, 80, 170, (b) => { b.box(sx - 5, 1070, 10, 106, '#3f4c55'); b.box(sx - 20, 1020, 40, 62, '#2c343c', 2.4, 8); b.dot(sx, 1040, 10, '#5a2a2a', 1.6); b.dot(sx, 1064, 10, '#ff5a3c', 1.6); b.box(sx - 24, 1016, 48, 7, '#2c343c', 2); }, { panes: [{ x: sx, y: 1064, r: 10, c: '#ff5030' }] });
    S.glow(sx, 1070, 190, '255,90,70', 0.6); S.halo(sx, 1064, 46, '255,120,90', 0.8);
    S.bank({ y: 1156, most: 74, near: [{ x: sx, w: 120 }] });
    // Once the name of the station can be read, the last train knows where to stop. It stands on the near rails, before everything else but the signal.
    const X = (x) => (S.flip ? 900 - x : x), who = X(nx + 122), CAR = 1010, LONG = CAR * 2 + 16, riders = Array.from({ length: 14 }, () => range(0, 1));
    S.thanks([{ x: X(nx), w: 112, y: 690, h: 40, low: 110 }], (c, u, dawn, puff) => {
      const tone = inks(0.52 + 0.48 * dawn), warm = 1 - 0.55 * dawn, IN = 3.4, STAY = 3, OUT = 4.2;
      const box = (x, y, w, h, f, lw = 2.6, rad = 0) => { c.beginPath(); if (rad && c.roundRect) c.roundRect(x, y, w, h, rad); else c.rect(x, y, w, h); if (f) { c.fillStyle = f; c.fill(); } if (lw) { c.strokeStyle = KEY; c.lineWidth = lw; c.stroke(); } };
      if (u > IN + STAY * 0.6) snowTraveller(c, who, 892, tone, u - IN - STAY - 1.6);
      if (u > IN + STAY + OUT) return;
      const go = u - IN - STAY, x0 = u < IN ? 960 + (-(LONG - 900) / 2 - 960) * (1 - (1 - u / IN) ** 2.4) : go < 0 ? -(LONG - 900) / 2 : -(LONG - 900) / 2 - (go / OUT) ** 2 * (LONG - (LONG - 900) / 2 + 80), shake = go < 0 && u > IN ? 0 : Math.sin(u * 31) * 0.9;
      c.save(); c.beginPath(); c.rect(0, 0, 900, 1200); c.rect(X(sx) - 25, 1015, 50, 185); c.clip('evenodd'); c.translate(x0, shake);
      for (const n of [0, 1]) {
        const x = n * (CAR + 16), door = [150, CAR / 2 - 38, CAR - 226];
        if (!n) box(CAR - 4, 1010, 26, 40, tone('#2c343c'), 2);
        for (const w of [110, 190, CAR - 190, CAR - 110]) { c.beginPath(); c.arc(x + w, 1086, 27, 0, 7); c.fillStyle = tone('#3a434b'); c.fill(); c.strokeStyle = KEY; c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(x + w, 1086, 9, 0, 7); c.fillStyle = tone('#8d9aa2'); c.fill(); }
        box(x + 60, 1050, CAR - 120, 26, tone('#2c343c')); box(x, 690, CAR, 366, tone('#f0dfb4'), 3.4, 20); box(x + 2, 884, CAR - 4, 100, tone('#c4432f'), 0); box(x + 2, 878, CAR - 4, 6, tone('#fbf7ea'), 0); box(x, 690, CAR, 366, null, 3.4, 20);
        // snow it has brought along on its roof
        c.beginPath(); c.moveTo(x - 4, 704); c.quadraticCurveTo(x, 654, x + 50, 656); for (let i = 0; i < 9; i++) c.quadraticCurveTo(x + 100 + i * ((CAR - 100) / 9), 640 + (i % 3) * 7, x + 50 + (i + 1) * ((CAR - 100) / 9), 656); c.quadraticCurveTo(x + CAR, 654, x + CAR + 4, 704); for (let i = 20; i > 0; i--) c.quadraticCurveTo(x + (i - 0.5) * (CAR / 20), 716 + (i % 4) * 7, x + (i - 1) * (CAR / 20), 704); c.closePath(); c.fillStyle = tone('#f3f6f8'); c.fill(); c.strokeStyle = KEY; c.lineWidth = 2.4; c.stroke();
        const lit = `rgba(255,214,140,${0.35 + 0.65 * warm})`;
        for (const d of door) { box(x + d, 740, 76, 306, tone('#e3cf9c'), 2.8, 6); box(x + d + 14, 762, 48, 104, lit, 2.4, 6); }
        const seats = [30, 238, 322, 556, 640, 896]; seats.forEach((w, i) => {
          box(x + w, 756, 74, 110, lit, 2.8, 8); const k = riders[(i + n * 6) % 14]; c.save(); c.beginPath(); c.rect(x + w + 2, 758, 70, 106); c.clip(); c.fillStyle = 'rgba(58,40,40,.82)';
          // who sits in it: people asleep, and further on others who came with the snow
          if (k < 0.62) { c.beginPath(); c.arc(x + w + 34 + k * 10, 826, 15, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + w + 36, 872, 27, 32, 0, 0, 7); c.fill(); } else if (k < 0.86) { c.fillStyle = '#fbfaf4'; c.beginPath(); c.arc(x + w + 37, 824, 18, 0, 7); c.fill(); c.beginPath(); c.arc(x + w + 37, 868, 28, 0, 7); c.fill(); c.fillStyle = KEY; c.beginPath(); c.arc(x + w + 31, 821, 2.4, 0, 7); c.arc(x + w + 43, 821, 2.4, 0, 7); c.fill(); }
          c.restore(); c.strokeStyle = tone('#8a6a44'); c.lineWidth = 3; c.beginPath(); c.moveTo(x + w, 790); c.lineTo(x + w + 74, 790); c.stroke();
        });
        if (n === 0) { c.fillStyle = tone('#fbf7ea'); c.font = '800 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('さいしゅう', x + 334, 934); }
      }
      // the light of its windows on the snow in front
      c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, 1096, 0, 1200); g.addColorStop(0, `rgba(150,96,40,${0.55 * warm})`); g.addColorStop(1, 'rgba(150,96,40,0)'); c.fillStyle = g; c.fillRect(0, 1096, LONG, 104);
      c.restore(); if (u > IN + STAY) puff(who, 892);
    });
  }

  // ---------- 3 神社の石段 ----------
  function steps(S) {
    const { r, range, piece } = S, cx = 450 + range(-70, 70), N = 18, q = 0.934, at = [];
    Object.assign(S.night, { top: [18, 34, 58], low: [58, 86, 104], foot: [66, 92, 120], mid: 0.7 }); S.sky.count = 170; S.sky.wind = 0.15;
    let y = 1226, s = 1; for (let i = 0; i <= N; i++) { at.push({ y, s, w: 318 * s, tread: Math.max(0, ((y - 760) / 440) * 26) * s }); y -= 66 * s; s *= q; }
    const top = at[N], tops = top.y, red = r() < 0.65;
    S.back((b, c) => {
      wipe(c, 0, 0, 900, 760, '#3f6a86', '#7ba3b2', '#c3d6cf');
      for (let i = 0; i < 16; i++) cedar(c, range(-20, 920), 760, range(380, 640), range(90, 170), S.pick(['#57798a', '#4d6f80', '#446374']));
      c.fillStyle = '#5a6660'; c.beginPath(); c.moveTo(0, 1200); c.lineTo(0, 760); c.quadraticCurveTo(cx - 260, 700, cx - top.w, tops); c.lineTo(cx + top.w, tops); c.quadraticCurveTo(cx + 260, 700, 900, 760); c.lineTo(900, 1200); c.fill();
      for (let i = 0; i < 260; i++) { const x = range(0, 900), v = range(700, 1200); c.strokeStyle = S.pick(['#6f7a5a', '#4a5650', '#7d6f56']); c.lineWidth = 2; c.beginPath(); c.moveTo(x, v); c.quadraticCurveTo(x + 6, v - 14, x + range(-16, 16), v - range(12, 26)); c.stroke(); }
    });
    // the hall behind the gate: a light at the end of the climb
    const hx = cx, hy = tops + 6;
    piece(hx - 150, hy - 190, 300, 196, (b) => {
      b.box(hx - 84, hy - 84, 168, 84, '#6d4c36'); for (let i = 0; i < 6; i++) b.box(hx - 72 + i * 25, hy - 74, 19, 62, '#ffd486', 1.6);
      b.fill('#4d6a66', (k) => { k.moveTo(hx - 140, hy - 82); k.quadraticCurveTo(hx - 84, hy - 104, hx - 60, hy - 168); k.lineTo(hx + 60, hy - 168); k.quadraticCurveTo(hx + 84, hy - 104, hx + 140, hy - 82); k.closePath(); }); b.box(hx - 66, hy - 178, 132, 12, '#3b524f');
    }, { panes: [{ x: hx - 72, y: hy - 74, w: 144, h: 62, c: '#a8621c' }], slopes: [{ p: [[hx - 128, hy - 86], [hx - 80, hy - 108], [hx - 58, hy - 166], [hx + 58, hy - 166], [hx + 80, hy - 108], [hx + 128, hy - 86]], edge: [hx - 136, hy - 84, hx + 136, hy - 84], s: 0.4 }] });
    S.glow(hx, hy - 40, 210, '255,196,112', 0.95);
    S.white([[0, 760], [cx - 200, 690], [cx - top.w, tops], [cx + top.w, tops], [cx + 200, 690], [900, 760], [900, 1200], [0, 1200]], ['#c5d3d8', '#dbe5ea', '#d5e0e8'], 46);
    const trunk = (x, foot, w, bare = false) => piece(x - w * 1.1, -10, w * 2.2, foot + 14, (b) => {
      const t = (k) => { k.moveTo(x - w * 0.36, -10); k.lineTo(x - w * 0.46, foot - w * 0.9); k.quadraticCurveTo(x - w * 0.52, foot - w * 0.2, x - w, foot); k.lineTo(x + w, foot); k.quadraticCurveTo(x + w * 0.52, foot - w * 0.2, x + w * 0.46, foot - w * 0.9); k.lineTo(x + w * 0.36, -10); k.closePath(); };
      b.fill('#6a5145', t).shade(t, '#4c3a34', (k) => k.rect(x + w * 0.08, -20, w, foot + 30)); b.line('#3c2e2a', 2, (k) => { for (let i = -3; i <= 3; i++) for (let v = range(0, 60); v < foot - w * 0.7; v += range(90, 190)) { k.moveTo(x + i * w * 0.115, v); k.lineTo(x + i * w * 0.125, v + range(40, 90)); } });
    }, { floor: foot - 8, bare });
    const L = range(-14, 14);
    trunk(cx - 236 + L, 742, 40); trunk(cx + 246 + L, 730, 44); trunk(cx - 330 - L, 850, 66); trunk(cx + 356 + L, 838, 62);
    // the gate
    const gw = 128, gy = tops + 4, main = red ? '#cf4632' : '#a3a9a7', dark = red ? '#a93426' : '#7f8688';
    for (const [x, k] of [[cx - gw + 6, -1], [cx + gw - 6, 1]]) piece(x - 24, gy - 262, 48, 266, (b) => { const p = poly(x - 9, gy, x + 9, gy, x + 9 - k * 7, gy - 256, x - 9 - k * 7, gy - 256); b.fill(main, p).shade(p, dark, (c) => c.rect(x + 2 - k * 4, gy - 260, 20, 262)); b.box(x - 13, gy - 18, 26, 20, '#3a404b'); }, { bare: true });
    piece(cx - 190, gy - 312, 380, 130, (b) => {
      b.box(cx - gw - 22, gy - 206, gw * 2 + 44, 17, main); b.box(cx - 13, gy - 250, 26, 46, '#3b4454'); b.text('社', cx, gy - 227, 20, '#f0c84a');
      b.fill(main, (k) => { k.moveTo(cx - 172, gy - 284); k.quadraticCurveTo(cx, gy - 262, cx + 172, gy - 284); k.lineTo(cx + 166, gy - 254); k.quadraticCurveTo(cx, gy - 240, cx - 166, gy - 254); k.closePath(); }); b.fill('#3a404b', (k) => { k.moveTo(cx - 178, gy - 292); k.quadraticCurveTo(cx, gy - 270, cx + 178, gy - 292); k.lineTo(cx + 173, gy - 278); k.quadraticCurveTo(cx, gy - 256, cx - 173, gy - 278); k.closePath(); });
    }, { rate: 0.85 });
    piece(cx - 110, gy - 200, 220, 70, (b) => { b.line('#c9a96a', 9, (k) => { k.moveTo(cx - 104, gy - 186); k.quadraticCurveTo(cx, gy - 164, cx + 104, gy - 186); }); for (const x of [-60, 0, 60]) b.fill('#fbf7ea', poly(cx + x - 6, gy - 172, cx + x + 7, gy - 172, cx + x + 1, gy - 160, cx + x + 9, gy - 160, cx + x, gy - 142, cx + x + 1, gy - 154, cx + x - 7, gy - 154), 1.2); }, { bare: true });
    // the steps: a mask with nothing but their front edges, so that each of them holds what falls on it
    const mask = (b) => { b.c.fillStyle = '#000'; for (let i = 0; i < N; i++) { const a = at[i], up = at[i + 1]; b.c.fillRect(cx - a.w, up.y + a.tread, a.w * 2, 14 * a.s); } };
    piece(cx - 360, tops - 6, 720, 1210 - tops, (b) => {
      for (let i = N - 1; i >= 0; i--) {
        const a = at[i], up = at[i + 1], joint = 6 + (i % 2);
        b.box(cx - a.w, up.y, a.w * 2, a.y - up.y + 2, i % 3 ? '#8b918c' : '#949a94', 2); if (a.tread > 2) b.box(cx - a.w, up.y, a.w * 2, a.tread, '#b3b8b1', 1.6);
        b.line('#5f6664', 1.6, (k) => { for (let j = 1; j < joint; j++) { const x = cx - a.w + (a.w * 2 * (j + 0.3 * Math.sin(i * 7 + j * 3))) / joint; k.moveTo(x, up.y + a.tread); k.lineTo(x, a.y); } });
      }
      for (const k of [-1, 1]) { b.fill('#7b827f', poly(cx + k * (at[0].w), at[0].y, cx + k * (at[0].w + 40), at[0].y, cx + k * (top.w + 12), tops, cx + k * top.w, tops)); }
    }, { mask, open: 1, rate: (v) => 0.35 + 1.25 * Math.max(0, (v - tops) / (1226 - tops)), slopes: [-1, 1].map((k) => ({ p: [[cx + k * at[0].w, at[0].y], [cx + k * (at[0].w + 40), at[0].y], [cx + k * (top.w + 12), tops], [cx + k * top.w, tops]] })) });
    // lanterns that light the way
    const spots = [[15, 0.36], [11, 0.5], [7, 0.72], [2.4, 1.04]];
    for (const [i, size] of spots) { const a = at[Math.floor(i)], b = at[Math.floor(i) + 1], f = i % 1, gy2 = a.y + (b.y - a.y) * f, w = (a.w + (b.w - a.w) * f) + 46 * a.s + 52 * size; for (const k of [-1, 1]) if (cx + k * w > -40 && cx + k * w < 940) { S.thing('lantern', cx + k * w, gy2 + 14 * size, size); S.glow(cx + k * (w - 60 * size), gy2 - 60 * size, 330 * size, '255,170,84', 0.5); } }
    trunk(range(-14, 16), 1420, 132, true); trunk(900 + range(-10, 26), 1420, 120, true);
    const bough = (x, y2, l, k) => piece(k > 0 ? x : x - l, y2 - 60, l, 230, (b) => {
      const n = Math.round(l / 24), leaf = (c) => { c.moveTo(x, y2 - 26); c.quadraticCurveTo(x + k * l * 0.5, y2 - 46, x + k * l, y2 + 58); for (let i = 0; i < n; i++) { const t = 1 - i / n, v = y2 - 6 + 64 * t * t; c.lineTo(x + k * (l * t - 8), v + 34 + 26 * Math.sin(i * 5.1 + l)); c.lineTo(x + k * (l * t - 19), v + 12); } c.lineTo(x, y2 + 26); c.closePath(); };
      b.fill('#2f5348', leaf); b.line('#4a7862', 2, (c) => { for (let i = 1; i < n * 2; i++) { const t = i / (n * 2), v = y2 - 20 + 76 * t * t; c.moveTo(x + k * l * t, v); c.lineTo(x + k * (l * t + 5), v + 17); } });
    });
    for (const [v, l, k] of [[70, 330, 1], [40, 300, -1], [190, 250, 1], [170, 270, -1], [300, 180, 1], [330, 190, -1], [430, 120, 1], [470, 110, -1]]) bough(k > 0 ? -6 : 906, v + range(-26, 26), l * range(0.85, 1.12), k);
    const b0 = at[3 + Math.floor(r() * 3)]; lostBoot(S, cx + range(-0.6, 0.6) * b0.w, b0.y - 2, 0.86 * b0.s);
    if (r() < 0.4) { const t0 = at[1]; tortoise(S, cx + range(-0.5, 0.5) * t0.w, t0.y - 2, 0.8); }
    S.lamp(cx, tops - 40, 0.5, 900);
    // Whoever clears a way up (one stroke along the middle does it) has something come down it.
    S.thanks(at.slice(1, 13).map((a) => ({ x: cx, w: a.w, y: a.y - 28 * a.s, h: 34 * a.s, low: 34 * a.s })), (c, u, dawn, puff) => {
      const tone = inks(0.66 + 0.34 * dawn), foot = 1168;
      const roll = (u0, hop, size) => { // from the hall to the bottom, step by step; `size` over the way down
        const v = (u - u0) / hop; if (v < 0) return null;
        const i = Math.min(N, v), n = Math.floor(i), f = i - n, a = at[N - n], b = at[Math.max(0, N - n - 1)], z = a.s + (b.s - a.s) * f;
        return { done: v >= N, x: cx + Math.sin(i * 0.9 + u0) * 26 * z * (1 - i / N), y: a.y + (b.y - a.y) * f - Math.abs(Math.sin(f * Math.PI)) * 30 * z - 4, z, r: size(i / N) * z, spin: i * 1.7 };
      };
      const ball = (x, y, rad, sy, spin) => {
        c.save(); c.translate(x, y); c.scale(1, sy); c.beginPath(); c.arc(0, -rad, rad, 0, 7); c.fillStyle = tone('#f6f8fb'); c.fill(); c.save(); c.clip(); c.beginPath(); c.arc(rad * 0.55, -rad * 0.55, rad * 1.05, 0, 7); c.rect(-rad * 2, -rad * 3, rad * 4, rad * 4); c.fillStyle = tone('#bccbdf'); c.fill('evenodd');
        if (spin !== null) { c.translate(0, -rad); c.rotate(spin); c.strokeStyle = tone('#9fb3cc'); c.lineWidth = Math.max(1, rad * 0.07); c.beginPath(); c.arc(0, 0, rad * 0.6, 0.2, 1.7); c.moveTo(-rad * 0.3, 0); c.arc(0, 0, rad * 0.3, 3.1, 4.6); c.stroke(); }
        c.restore(); c.beginPath(); c.arc(0, -rad, rad, 0, 7); c.strokeStyle = KEY; c.lineWidth = 2.8; c.stroke(); c.restore();
      };
      const fly = (v, x0, y0, x1, y1, up) => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v - Math.sin(v * Math.PI) * up];
      const orange = (x, y, rad, spin) => { c.save(); c.translate(x, y - rad); c.rotate(spin); c.beginPath(); c.arc(0, 0, rad, 0, 7); c.fillStyle = tone('#f29a36'); c.fill(); c.strokeStyle = KEY; c.lineWidth = Math.max(1.2, rad * 0.13); c.stroke(); c.beginPath(); c.ellipse(rad * 0.35, -rad * 1.08, rad * 0.5, rad * 0.24, -0.4, 0, 7); c.fillStyle = tone('#4f8d55'); c.fill(); c.stroke(); c.restore(); };
      // Two snowballs that grow on the way, and what belongs on top of them.
      const one = roll(0.2, 0.2, (k) => 9 + 77 * k), two = roll(2.2, 0.17, (k) => 8 + 50 * k), top2 = roll(4.2, 0.15, () => 21), T1 = 0.2 + 0.2 * N, T2 = 2.2 + 0.17 * N, T3 = 4.2 + 0.15 * N, flat = (t) => (u < t ? 1 : u < t + 0.4 ? 0.72 - 0.16 * Math.sin(((u - t) / 0.4) * Math.PI) : 0.72);
      const H1 = 172 * 0.72, H2 = 116 * 0.72;
      if (one) { if (one.done) { c.fillStyle = 'rgba(40,58,98,.35)'; c.beginPath(); c.ellipse(cx + 5, foot, 96, 14, 0, 0, 7); c.fill(); ball(cx, foot, 86, flat(T1), null); if (u > T1 + 0.02) puff(cx, foot); } else ball(one.x, one.y, one.r, 1, one.spin); }
      if (two) { const v = Math.min(1, (u - T2) / 0.42); if (!two.done) ball(two.x, two.y, two.r, 1, two.spin); else { const [x, y] = fly(v, cx, foot - 40, cx, foot - H1 + 14, 120); ball(x, y, 58, flat(T2 + 0.42), null); } }
      if (top2) { const v = Math.min(1, (u - T3) / 0.5); if (!top2.done) orange(top2.x, top2.y, top2.r, top2.spin); else { const [x, y] = fly(v, cx, foot - 40, cx, foot - H1 - H2 + 25, 170); orange(x, y, 24, (1 - v) * 9); } }
    }, 5);
  }

  // ---------- 4 銭湯 ----------
  function bath(S) {
    const X = (x) => (S.flip ? 900 - x : x);
    const { r, range, piece } = S, G = 1002, far = [], cx = 430, chim = 716 + range(-20, 30);
    Object.assign(S.night, { top: [84, 62, 112], low: [140, 104, 140], foot: [88, 82, 136], mid: 0.5 });
    S.back((b, c) => { wipe(c, 0, 0, 900, 800, '#8f86ae', '#c3aebf', '#e8d2c6', '#f0dccb'); hills(c, 640, 18, '#a294ae', range(0, 6), 0.009, 1000); town(S, c, -10, 910, 760, 70, ['#8d7f9c', '#7d718f', '#857693'], far, 0.6); wipe(c, 0, 980, 900, 220, '#6a6a7c', '#565a70'); });
    S.lights(far);
    piece(chim - 60, 40, 120, 740, (b) => { // the chimney; the fire is lit, so it stays dark on top
      const p = poly(chim - 36, 780, chim - 22, 66, chim + 22, 66, chim + 36, 780); b.fill('#c9c0b4', p).shade(p, '#a0968f', (k) => k.rect(chim + 5, 40, 60, 760)); b.box(chim - 27, 58, 54, 12, '#8d8580');
      b.line('#8d8580', 2, (k) => { for (let y = 120; y < 780; y += 62) { k.moveTo(chim - 34, y); k.lineTo(chim + 34, y); } }); b.line('#6d665f', 2.4, (k) => { for (let y = 90; y < 780; y += 13) { k.moveTo(chim + 13, y); k.lineTo(chim + 25, y); } });
      for (const [i, t] of [...'となり湯'].entries()) b.text(t, chim - 5, 190 + i * 48, 38, '#b5341f');
    }, { bare: true });
    const roof = [[cx - 400, 636], [cx - 290, 470], [cx + 290, 470], [cx + 400, 636]], panes = [];
    piece(-10, 380, 910, 630, (b) => {
      const c = b.c; b.box(cx - 350, 620, 700, 378, '#e6d8bd'); b.box(cx - 350, 870, 700, 128, '#7a5640'); b.line('#5b3f2e', 2, (k) => { for (let x = cx - 336; x < cx + 350; x += 22) { k.moveTo(x, 872); k.lineTo(x, 996); } });
      for (const x of [cx - 350, cx - 190, cx + 176, cx + 336]) b.box(x, 620, 15, 378, '#5b3f2e');
      for (const x of [cx - 326, cx + 200]) { panes.push({ x, y: 690, w: 126, h: 120, c: '#8a5a2c' }); b.box(x, 690, 126, 120, '#ffe6b0'); b.line('#5b3f2e', 4, (k) => { for (let i = 1; i < 4; i++) { k.moveTo(x + i * 31.5, 690); k.lineTo(x + i * 31.5, 810); } k.moveTo(x, 750); k.lineTo(x + 126, 750); }, 'butt'); }
      const rf = poly(...roof.flat()); b.fill('#5f6b82', rf); c.save(); c.beginPath(); rf(c); c.clip(); b.line('#434d63', 2, (k) => { for (let row = 0; row < 10; row++) { const y = 486 + row * 17; for (let x = 20 + (row % 2) * 13; x < 880; x += 26) { k.moveTo(x, y); k.quadraticCurveTo(x + 13, y + 10, x + 26, y); } } }); c.restore();
      b.box(cx - 408, 630, 816, 16, '#434d63'); b.box(cx - 300, 452, 600, 22, '#434d63', 2.4, 5); for (const k of [-1, 1]) b.fill('#434d63', poly(cx + k * 300, 474, cx + k * 312, 440, cx + k * 284, 452, cx + k * 280, 474));
    }, { panes, floor: G - 20, slopes: [{ p: roof, edge: [cx - 404, 636, cx + 404, 636] }] });
    for (const p of panes) S.glow(p.x + 63, 750, 150);
    piece(cx - 190, 452, 380, 170, (b) => { // the gable over the middle
      b.fill('#e6d8bd', poly(cx - 128, 614, cx, 512, cx + 128, 614)); b.fill('#5b3f2e', poly(cx - 9, 520, cx + 9, 520, cx + 9, 612, cx - 9, 612), 1.4); b.fill('#c9a227', (k) => { k.moveTo(cx - 20, 560); k.quadraticCurveTo(cx, 596, cx + 20, 560); k.quadraticCurveTo(cx, 566, cx - 20, 560); }, 1.6);
      b.fill('#434d63', (k) => { k.moveTo(cx, 466); k.quadraticCurveTo(cx - 70, 548, cx - 180, 612); k.lineTo(cx - 146, 618); k.quadraticCurveTo(cx - 60, 566, cx, 500); k.quadraticCurveTo(cx + 60, 566, cx + 146, 618); k.lineTo(cx + 180, 612); k.quadraticCurveTo(cx + 70, 548, cx, 466); }); b.box(cx - 13, 456, 26, 24, '#434d63', 2.4, 4);
    });
    // the porch: a roof like a wave, and the curtain that says hot water
    const door = [];
    piece(cx - 160, 730, 320, 272, (b) => {
      b.box(cx - 150, 740, 300, 258, '#4a3323'); for (const x of [cx - 128, cx + 6]) { door.push({ x, y: 800, w: 122, h: 192, c: '#a05a1c' }); b.box(x, 800, 122, 192, '#ffd486'); b.line('#4a3323', 5, (k) => { k.moveTo(x + 61, 800); k.lineTo(x + 61, 992); k.moveTo(x, 930); k.lineTo(x + 122, 930); }, 'butt'); }
      b.box(cx - 168 + 8, 730, 18, 268, '#6d4c36'); b.box(cx + 142, 730, 18, 268, '#6d4c36');
    }, { bare: true, panes: door });
    const blue = r() < 0.5 ? '#2f4f8f' : '#b5341f';
    piece(cx - 142, 756, 284, 104, (b) => { b.box(cx - 142, 758, 284, 7, '#c9a96a', 1.6, 3); for (let i = 0; i < 4; i++) { const x = cx - 134 + i * 67; b.fill(blue, (k) => { k.moveTo(x, 765); k.lineTo(x + 66, 765); k.lineTo(x + 66, 848); k.quadraticCurveTo(x + 33, 856 + (i % 2) * 5, x, 848); k.closePath(); }); } b.text('ゆ', cx - 67, 808, 58, '#fff6df').text('ゆ', cx + 67, 808, 58, '#fff6df'); }, { bare: true, panes: [{ x: cx - 134, y: 766, w: 268, h: 82, c: blue === '#2f4f8f' ? '#1c2f50' : '#4a1c10' }] });
    piece(cx - 220, 630, 440, 130, (b) => {
      const w = (o) => (k) => { k.moveTo(cx - 212, 738 + o); k.bezierCurveTo(cx - 120, 738 + o, cx - 122, 652 + o, cx, 652 + o); k.bezierCurveTo(cx + 122, 652 + o, cx + 120, 738 + o, cx + 212, 738 + o); };
      b.fill('#e6d8bd', (k) => { w(18)(k); k.closePath(); }); b.fill('#c9a227', (k) => { k.moveTo(cx - 34, 706); k.quadraticCurveTo(cx, 758, cx + 34, 706); k.quadraticCurveTo(cx + 14, 716, cx, 704); k.quadraticCurveTo(cx - 14, 716, cx - 34, 706); }, 1.8);
      b.line(KEY, 27, w(8), 'butt'); b.line('#434d63', 22, w(8), 'butt'); b.line('#7b8aa3', 3, w(3), 'butt'); b.box(cx - 12, 636, 24, 24, '#434d63', 2.4, 4);
    });
    S.glow(cx, 880, 330, '255,186,100', 1); S.glow(cx, 1060, 320, '255,176,90', 0.7, 0.4); S.halo(cx - 178, 790, 70); S.halo(cx + 178, 790, 70);
    for (const k of [-1, 1]) piece(cx + k * 178 - 20, 750, 40, 70, (b) => { b.box(cx + k * 178 - 3, 752, 6, 12, KEY, 0); b.fill('#fff1cf', (c) => c.ellipse(cx + k * 178, 790, 17, 25, 0, 0, 7)); b.box(cx + k * 178 - 11, 762, 22, 6, '#3a404b', 1.4); }, { panes: [{ x: cx + k * 178, y: 790, r: 16, c: '#a07a40' }], rate: 0.6 });
    S.white([[-10, 978], [910, 978], [910, 1200], [-10, 1200]], ['#dfe1ea', '#f0f1f5', '#d5d8e6']);
    // firewood by the side, taller than it will look in the morning
    const wood = []; for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - (row > 3 ? 1 : 0); i++) wood.push([808 + i * 31 + (row % 2) * 12, G - 14 - row * 26]);
    piece(780, G - 150, 130, 156, (b) => { for (const [x, y] of wood) { b.dot(x, y, 15, S.pick(['#d9b07a', '#caa06a', '#e0ba88'])); b.line('#9a7040', 1.4, (k) => { k.arc(x, y, 9, 0, 7); k.moveTo(x + 4, y); k.arc(x, y, 4, 0, 7); }); } }, { floor: G - 30 });
    const list = S.pick([['bicycle', 'sazanka'], ['tricycle', 'jizo'], ['bench', 'bicycle'], ['bicycle', 'post'], ['kennel', 'bench']]), near = [];
    near.push(S.thing(list[0], 130 + range(0, 20), G + 18, 0.84)); near.push(S.thing(list[1], 690 + range(-10, 10), G + 14, 0.74));
    lostBoot(S, cx + S.pick([-168, 150]), G + 14, 0.8);
    S.bank({ y: G + 46, most: 190, near, tones: ['#f6f5f8', '#e6e6f0', '#c2c5dc'] }); S.cat(1100, 1160);
    // the snow over the door gone, one hears what they say inside
    S.thanks([-110, 110].map((d) => ({ x: X(cx + d), w: 112, y: 720, h: 100, low: 30 })), window.CALLERS.chimney(S, { x: chim, y: 60 }));
    // smoke, drifting
    const [puff, p] = S.sheet(128, 128, 1); const g = p.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(226,212,232,.34)'); g.addColorStop(0.5, 'rgba(210,196,222,.14)'); g.addColorStop(1, 'rgba(210,196,222,0)'); p.fillStyle = g; p.fillRect(0, 0, 128, 128);
    S.each((c, t) => { for (let i = 0; i < 7; i++) { const k = ((t * 0.035 + i / 7) % 1), size = 46 + 210 * k; c.globalAlpha = Math.min(1, k * 8) * (1 - k); c.drawImage(puff, chim - size / 2 - 330 * k ** 1.3 + 12 * Math.sin(i * 2 + t * 0.2), 56 - 40 * Math.sin(k * 1.6) - size / 2 - 40 * k, size, size); } c.globalAlpha = 1; });
  }

  // ---------- 5 みどりと青の橋 ----------
  function bridge(S) {
    const { r, range, piece } = S, far = [], DECK = 600, WATER = 704, crown = range(236, 300), xa = 26, xb = 874;
    Object.assign(S.night, { top: [26, 34, 74], low: [66, 82, 132], foot: [46, 60, 108], mid: 0.52 }); S.sky.count = 190;
    const arch = (x, lift = 0) => DECK - (DECK - crown - lift) * (1 - ((x - 450) / 424) ** 2), GREEN = ['#4fb07e', '#2f7f5a'], BLUE = ['#4a8ae0', '#2f5fae'];
    /** One side of the arch. It is painted half and half, and stays so: the town has voted on it. */
    const ribs = (b, dx, dy, dim) => {
      for (const [from, to, [col, dark]] of [[xa, 450, GREEN], [450, xb, BLUE]]) {
        const curve = (o) => (k) => { for (let x = from; x <= to; x += 8) (x === from ? k.moveTo(x + dx, arch(x) + dy + o) : k.lineTo(x + dx, arch(x) + dy + o)); k.lineTo(to + dx, arch(to) + dy + o); };
        for (let x = 76; x < 860; x += 53.5) if (x >= from && x < to && arch(x) < DECK - 40) { b.line(KEY, 8, (k) => { k.moveTo(x + dx, arch(x) + dy + 14); k.lineTo(x + dx, DECK + dy); }, 'butt'); b.line(dim ? dark : col, 4.4, (k) => { k.moveTo(x + dx, arch(x) + dy + 14); k.lineTo(x + dx, DECK + dy); }, 'butt'); }
        b.line(KEY, 31, curve(8), 'butt'); b.line(dim ? dark : col, 26, curve(8), 'butt'); b.line(dark, 7, curve(17), 'butt');
        b.c.fillStyle = KEY; for (let x = from + 20; x < to; x += 26.7) { b.c.beginPath(); b.c.arc(x + dx, arch(x) + dy + 4, 1.8, 0, 7); b.c.fill(); }
      }
    };
    const bank = [];
    S.back((b, c) => {
      wipe(c, 0, 0, 900, 720, '#4a6296', '#8ba4c4', '#c3d2dc', '#dfe3df');
      hills(c, 540, 50, '#9fb2c6', range(0, 6), 0.005, 720); hills(c, 588, 30, '#8299b2', range(0, 6), 0.007, 720);
      town(S, c, -10, 910, 690, 44, ['#6f829a', '#64778f', '#5b6d86'], far, 0.55);
      wipe(c, 0, 688, 900, 24, '#5e6b78', '#48525e');
      wipe(c, 0, WATER, 900, 500, '#4b5f7e', '#2c3a57', '#222d47');
      // the other bridge, the one in the water
      const [m, mc] = S.sheet(900, 520, 1); mc.translate(0, WATER); mc.scale(1, -1);
      const mb = window.brush(mc); mc.translate(0, WATER - DECK - 34); ribs(mb, 0, 0, false); mb.box(-10, DECK, 460, 30, GREEN[1], 0).box(450, DECK, 460, 30, BLUE[1], 0);
      for (let y = 0; y < 440; y += 3) { c.globalAlpha = 0.95 - y / 900; c.drawImage(m, 0, Math.min(516, y * 1.08), 900, 3, 7 * Math.sin(y * 0.21) * (0.2 + y / 300) + 3 * Math.sin(y * 0.6), WATER + y, 900, 3); } c.globalAlpha = 1;
      const g = c.createLinearGradient(0, WATER, 0, 1200); g.addColorStop(0, 'rgba(34,45,71,0)'); g.addColorStop(0.8, 'rgba(34,45,71,.7)'); c.fillStyle = g; c.fillRect(0, WATER, 900, 500);
      b.line('rgba(190,210,235,.22)', 2, (k) => { for (let i = 0; i < 60; i++) { const y = WATER + 8 + 480 * r() ** 1.6, x = range(-20, 900), l = range(14, 70) * (0.5 + (y - WATER) / 400); k.moveTo(x, y); k.lineTo(x + l, y); } });
    });
    S.lights(far);
    piece(0, crown - 60, 900, DECK - crown + 70, (b) => { b.c.save(); b.c.globalAlpha = 1; ribs(b, 22, -20, true); b.c.restore(); for (let x = 180; x < 740; x += 53.5) b.line(x < 440 ? GREEN[1] : BLUE[1], 5, (k) => { k.moveTo(x, arch(x) + 6); k.lineTo(x + 22, arch(x) - 14); }); }, { rate: 0.5 });
    const lamps = [150, 352, 554, 756];
    for (const x of lamps) { piece(x - 20, DECK - 160, 40, 162, (b) => { b.tube('#4c5a63', 5, (k) => { k.moveTo(x, DECK); k.lineTo(x, DECK - 122); }); b.dot(x, DECK - 134, 14, '#fff1cf', 2.2); b.box(x - 9, DECK - 152, 18, 6, '#3a404b', 1.4); }, { panes: [{ x, y: DECK - 134, r: 13, c: '#a8824a' }] }); S.glow(x, DECK - 120, 230, '255,206,140', 0.62); S.halo(x, DECK - 134, 84); S.glow(x, WATER + 130, 60, '255,210,150', 0.8, 3.4); S.lamp(x, DECK - 130, 0.34, DECK + 20); }
    piece(-10, DECK - 64, 920, 170, (b) => {
      for (const [x, k] of [[-10, 1], [840, -1]]) { b.fill('#8b918c', k > 0 ? poly(-10, DECK + 20, 64, DECK + 20, 84, 706, -10, 706) : poly(910, DECK + 20, 836, DECK + 20, 816, 706, 910, 706)); b.line('#5f6664', 1.8, (c) => { for (let y = DECK + 40; y < 700; y += 20) { c.moveTo(x, y); c.lineTo(x + 70, y); } }); }
      b.line('#3a4760', 3, (k) => { for (let x = 0; x <= 900; x += 12) { k.moveTo(x, DECK - 44); k.lineTo(x, DECK); } }, 'butt');
      for (const [x, w, [col, dark]] of [[-10, 460, GREEN], [450, 460, BLUE]]) { b.box(x, DECK - 50, w, 8, col, 1.8); b.box(x, DECK, w, 26, col); b.box(x, DECK + 16, w, 10, dark, 0); }
    }, { rate: 0.62 });
    // stakes in the shallows, each with a cap of its own; and a boat that nobody has covered
    const left = r() < 0.5, px = left ? range(590, 620) : range(50, 76), stakes = Array.from({ length: 6 }, (_, i) => ({ x: px + i * range(46, 54), y: 1030 + (i % 2) * 34 + range(0, 20), h: range(90, 190) }));
    for (const s of stakes.sort((p, q) => p.y - q.y)) { S.white([[s.x - 30, s.y - 3], [s.x + 34, s.y - 3], [s.x + 24, s.y + 5], [s.x - 24, s.y + 5]], ['#54688a', '#54688a', '#54688a']); piece(s.x - 26, s.y - s.h - 26, 52, s.h + 32, (b) => { const p = (k) => { k.moveTo(s.x - 17, s.y); k.lineTo(s.x - 15, s.y - s.h); k.quadraticCurveTo(s.x, s.y - s.h - 8, s.x + 15, s.y - s.h); k.lineTo(s.x + 17, s.y); k.closePath(); }; b.fill('#7a6250', p).shade(p, '#5a463a', (k) => k.rect(s.x + 3, 0, 30, 1200)); b.line('#46362e', 1.6, (k) => { k.moveTo(s.x - 7, s.y - s.h + 12); k.lineTo(s.x - 8, s.y - 14); }); }, { rate: 1.5 }); }
    const bx = left ? range(246, 300) : range(600, 650), by = range(1060, 1090), hull = [['#a5744a', '#7d5434'], ['#5a86a0', '#3f6379'], ['#b5563c', '#8a3c2a']][Math.floor(r() * 3)];
    S.white([[bx - 210, by - 4], [bx + 224, by - 4], [bx + 180, by + 26], [bx - 160, by + 26]], ['#1e2942', '#1e2942', '#243250'], 1);
    piece(bx - 220, by - 118, 450, 80, (b) => b.fill(hull[1], (k) => { k.moveTo(bx - 206, by - 78); k.quadraticCurveTo(bx, by - 92, bx + 218, by - 112); k.lineTo(bx + 200, by - 60); k.lineTo(bx - 190, by - 50); k.closePath(); }), { rate: 0.3 });
    S.white([[bx - 190, by - 72], [bx + 190, by - 92], [bx + 176, by - 44], [bx - 180, by - 44]], ['#cfdbe6', '#e6edf2', '#cfdbe6'], 90);
    piece(bx - 150, by - 116, 300, 90, (b) => { for (const [x, y, w] of [[-120, -76, 74], [-10, -80, 80]]) b.box(bx + x, by + y, w, 12, '#c99b6a'); b.tube('#c9a070', 6, (k) => { k.moveTo(bx - 142, by - 62); k.lineTo(bx + 132, by - 104); }); });
    const lost = lostBoot(S, bx + 104, by - 48, 0.86);
    piece(bx - 226, by - 112, 460, 130, (b) => {
      const h = (k) => { k.moveTo(bx - 214, by - 66); k.quadraticCurveTo(bx, by - 26, bx + 226, by - 104); k.quadraticCurveTo(bx + 206, by - 26, bx + 156, by + 6); k.quadraticCurveTo(bx, by + 18, bx - 164, by + 6); k.quadraticCurveTo(bx - 206, by - 20, bx - 214, by - 66); };
      b.fill(hull[0], h).shade(h, hull[1], (k) => k.rect(bx - 230, by - 14, 470, 40)); b.line(hull[1], 3, (k) => { k.moveTo(bx - 210, by - 42); k.quadraticCurveTo(bx, by - 2, bx + 212, by - 70); }); b.line('#e9d9b8', 5, (k) => { k.moveTo(bx - 212, by - 62); k.quadraticCurveTo(bx, by - 21, bx + 224, by - 99); });
    }, { rate: 0.55 });
    S.wires([left ? [bx + 222, by - 102, stakes[0].x, stakes[0].y - 60, 34] : [bx - 212, by - 64, stakes[5].x, stakes[5].y - 60, 34]], 3);
    // Whoever clears the boat from end to end is brought what the river has kept: in this one place the left boot gets its right one.
    S.thanks([-105, 95].map((d) => ({ x: bx + d, w: 105, y: by - 100, h: 60, low: 120 })), window.CALLERS.river(S, { x: bx - 66, y: 1176, rim: by - 62, to: [bx + 60, by - 50], boot: (c, tone) => booted(c, tone, lost) }));
    S.glow(bx + 40, by - 40, 330, '255,206,150', 0.42, 0.7); S.glow(px + 120, 1000, 230, '255,206,150', 0.34);
    // the lamps again, in pieces, on the water: the river takes in all the snow there is and does not change
    S.each((c, t, dawn) => {
      if (dawn < 0.95) { c.globalAlpha = 1 - dawn; c.lineCap = 'round'; c.lineWidth = 3.2; for (let i = 0; i < 15; i++) { const y = WATER + 10 + i * (9 + i * 0.75), o = 3 * Math.sin(t * 0.7 + i); c.strokeStyle = `rgba(255,214,140,${0.62 - i * 0.036})`; c.beginPath(); for (const x of lamps) { if (y > by - 118 && x > bx - 216 && x < bx + 226) continue; const l = (13 - i * 0.5) * (0.65 + 0.35 * Math.sin(t * 1.1 + i * 1.9 + x)) + 3; c.moveTo(x - l + o, y); c.lineTo(x + l + o, y); } c.stroke(); } c.globalAlpha = 1; }
      c.strokeStyle = `rgba(150,176,214,${0.2 + dawn * 0.2})`; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 16; i++) { const y = WATER + 24 + ((i * 97) % 470), x = ((i * 211) % 940) - 30 + 14 * Math.sin(t * 0.4 + i), l = 10 + (20 + 0.1 * (y - WATER)) * (0.6 + 0.4 * Math.sin(t * 0.9 + i * 2.1)); c.moveTo(x, y); c.lineTo(x + l, y); } c.stroke(); });
  }

  // ---------- 6 商店街 ----------
  /** Seen from a window upstairs, so that one looks down on the awnings and on what grows there. */
  function street(S) {
    const X = (x) => (S.flip ? 900 - x : x);
    const { r, range, piece } = S, VX = 450 + range(-100, 100), VY = 392, WALL = 1010, OUT = 610, FLOOR = 1100;
    Object.assign(S.night, { top: [66, 48, 92], low: [140, 104, 126], foot: [104, 88, 134], mid: 0.5 }); S.sky.count = 200;
    const at = (x, y, z) => [VX + x / z, VY + y / z], quad = (...p) => (c) => { p.forEach(([x, y, z], i) => { const [u, v] = at(x, y, z); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); };
    S.back((b, c) => {
      wipe(c, 0, 0, 900, 460, '#6d5f92', '#b79fb6', '#ecd6c0'); hills(c, VY - 6, 9, '#8d7f9c', range(0, 6), 0.02, 700);
      c.fillStyle = '#8a7f86'; c.fillRect(0, VY + 8, 900, 900); b.fill('#a89f9f', quad([-WALL, FLOOR, 40], [WALL, FLOOR, 40], [WALL, FLOOR, 1.2], [-WALL, FLOOR, 1.2]), 0);
      b.line('#8d8185', 2, (k) => { for (let z = 1.3; z < 16; z *= 1.09) { k.moveTo(...at(-WALL, FLOOR, z)); k.lineTo(...at(WALL, FLOOR, z)); } for (let i = -9; i <= 9; i++) { k.moveTo(...at(i * 110, FLOOR, 40)); k.lineTo(...at(i * 110, FLOOR, 1.3)); } });
    });
    S.white([at(-OUT - 40, FLOOR, 1.3), at(-OUT - 40, FLOOR, 40), at(OUT + 40, FLOOR, 40), at(OUT + 40, FLOOR, 1.3)], ['#efe6e2', '#f6f3f3', '#e4e1ea'], 34);
    // the clock before the station closes the street, very small
    const [kx, ky] = at(0, 60, 24);
    piece(kx - 14, ky - 16, 28, 62, (b) => { b.box(kx - 1.5, ky, 3, 42, '#4c5a63', 1); b.dot(kx, ky, 10, '#fff8e0', 2); b.line(KEY, 1.4, (c) => { c.moveTo(kx, ky); c.lineTo(kx, ky - 7); c.moveTo(kx, ky); c.lineTo(kx + 5, ky + 2); }); }, { panes: [{ x: kx, y: ky, r: 9, c: '#8a6a3a' }] }); S.halo(kx, ky, 76, '255,214,150', 0.9);
    const names = ['花', '本', '薬', '靴', '茶', '豆腐', 'パン', '酒', '時計', '米', '魚', '写真'];
    for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
    const cloth = [['#c9442f', '#f3ead2'], ['#3f7a5a', '#f3ead2'], ['#3f5fa3', '#e9eef2'], ['#d99a2b', '#fbf3dc'], ['#7a4a72', '#efe2ea'], ['#4a8a98', '#eef3ee']], walls = ['#c9b79a', '#a98f7a', '#b9b1a4', '#d9cbb0', '#9a7f6d', '#b7a08e'];
    let no = 0; const c0 = Math.floor(r() * 6), depth = [14, 11.4, 9, 7, 5.2, 3.6, 2.1, 0.9], strings = []; let arch;
    for (let i = 0; i < 7; i++) {
      for (const s of [-1, 1]) {
        const zb = depth[i], zf = depth[i + 1], X = s * WALL, k = no++, [ca, cb] = cloth[(k * 5 + c0) % 6], open = r() < 0.82 || i > 4, tall = range(900, 1500), panes = [];
        const [x1, y1] = at(X, -tall, zf), [x2] = at(X, 0, zb), y2 = at(X, FLOOR, zf)[1], lx = Math.max(-20, Math.min(x1, x2) - 24), rx = Math.min(920, Math.max(x1, x2) + 24), ty = Math.max(-20, y1 - 24);
        if (rx - lx > 12) piece(lx, ty, rx - lx, Math.min(1210, y2 + 8) - ty, (b) => {
          b.fill(walls[(k * 5 + c0) % 6], quad([X, -tall, zb], [X, -tall, zf], [X, FLOOR, zf], [X, FLOOR, zb]));
          b.fill('#4a3f4c', quad([X, -tall - 60, zb], [X, -tall - 60, zf], [X * 0.96, -tall, zf], [X * 0.96, -tall, zb]), 1.8);
          const za = zb - (zb - zf) * 0.1, ze = zf + (zb - zf) * 0.1, win = [[X, 300, za], [X, 300, ze], [X, 1000, ze], [X, 1000, za]];
          if (open) { b.fill('#ffe0a0', quad(...win)); panes.push({ p: win.map((p) => at(...p)), c: '#a0601c' });
            b.line('#4a3323', Math.max(1.6, Math.min(5, 14 / zf)), (c) => { for (const t of [0.34, 0.67]) { const z = za + (ze - za) * t; c.moveTo(...at(X, 300, z)); c.lineTo(...at(X, 1000, z)); } c.moveTo(...at(X, 840, za)); c.lineTo(...at(X, 840, ze)); }, 'butt');
            for (let j = 0; j < 7; j++) { const z = za + (ze - za) * (0.06 + 0.13 * j), z2 = z - (za - ze) * 0.09, h = 100 + 60 * ((j * 7 + k) % 3); b.fill([ca, '#5b8a4a', '#d9a13a', '#a4633a'][(j + k) % 4], quad([X, 840, z], [X, 840, z2], [X, 840 - h, z2], [X, 840 - h, z]), 1); }
          } else { b.fill('#8d939a', quad(...win)); b.line('#6d747c', 1.6, (c) => { for (let y = 340; y < 1000; y += 60) { c.moveTo(...at(X, y, za)); c.lineTo(...at(X, y, ze)); } }); }
          for (const t of [0.18, 0.58]) { const z = zb + (zf - zb) * t, z3 = zb + (zf - zb) * (t + 0.24), w = [[X, -470, z], [X, -470, z3], [X, -130, z3], [X, -130, z]], on = r() < 0.4; b.fill(on ? '#ffd486' : '#5b5668', quad(...w), 1.8); b.line('#4a3323', 1.4, (c) => { const m = (z + z3) / 2; c.moveTo(...at(X, -470, m)); c.lineTo(...at(X, -130, m)); }); if (on) { panes.push({ p: w.map((p) => at(...p)), c: '#8a5420' }); const [gx, gy] = at(X, -300, z); S.glow(gx, gy, 260 / z, '255,196,116', 0.5, 1.4); } }
        }, { panes });
        if (open) { const zm = (zb + zf) / 2, [gx, gy] = at(s * 700, FLOOR, zm), [hx, hy] = at(X, 640, zm); S.glow(hx, hy, 620 / zm, '255,196,116', 0.5, 1.5); S.glow(gx, gy, 760 / zm, '255,190,110', 0.62, 0.55); }
        // the awning, striped, out over the pavement
        const za = zb - 0.1, ze = zf + 0.08, up = 40, low = 250, pA = at(X, up, za), pB = at(X, up, ze), pC = at(s * OUT, low, ze), pD = at(s * OUT, low, za), xs = [pA[0], pB[0], pC[0], pD[0]], ys = [pA[1], pB[1], pC[1], pD[1]], ax = Math.max(-30, Math.min(...xs) - 8), aw = Math.min(930, Math.max(...xs) + 8) - ax, ay = Math.min(...ys) - 12;
        if (aw > 6) piece(ax, ay, aw, Math.min(1210, Math.max(...ys) + 20 + 90 / zf) - ay, (b) => {
          const n = 8; for (let j = 0; j < n; j++) { const u = za + (ze - za) * (j / n), v = za + (ze - za) * ((j + 1) / n), col = j % 2 ? cb : ca, flap = [at(s * OUT, low, u), at(s * OUT, low, v), at(s * OUT, low + 62, v), at(s * OUT, low + 92, (u + v) / 2), at(s * OUT, low + 62, u)]; b.fill(col, quad([X, up, u], [X, up, v], [s * OUT, low, v], [s * OUT, low, u]), 1.4); b.fill(col, (c) => { c.moveTo(...flap[0]); c.lineTo(...flap[1]); c.lineTo(...flap[2]); c.quadraticCurveTo(...flap[3], ...flap[4]); c.closePath(); }, 1.4); }
        }, { bare: true, slopes: [{ p: [pA, pB, pC, pD], edge: s < 0 ? [...pD, ...pC] : [...pC, ...pD], s: Math.min(1.5, 3.4 / zf), most: 0.97 }] });
        // the sign that sticks out over it
        if (r() < 0.8) { const z = zf + (zb - zf) * 0.3, [sx, sy] = at(s * (WALL - 120), -560, z), w = 200 / z, h = 400 / z, t = names[k % names.length]; if (w > 13 && sx > 20 && sx < 880) { piece(sx - w / 2 - 8, sy - 28, w + 16, h + 36, (b) => { b.box(sx - w / 2, sy, w, h, open ? '#fff3d2' : '#b9b4b0', 2.2, 3); b.box(sx - w / 2, sy, w, h * 0.09, ca, 1); [...t].forEach((ch, j) => b.text(ch, sx, sy + h * (t.length > 1 ? 0.33 + 0.4 * j : 0.54), Math.min(w * 0.72, h * 0.36), '#7a1f1a')); }, { panes: open ? [{ x: sx - w / 2, y: sy, w, h, c: '#5a4024' }] : [], rate: Math.min(1, 3 / z) }); if (open) S.glow(sx, sy + h / 2, w * 2.4, '255,206,140', 0.45); } }
      }
      if (i === 3) { // the arch with the name of the street
        const z = 5.6, [ax, foot] = at(-OUT + 20, FLOOR, z), [bx] = at(OUT - 20, FLOOR, z), ay = at(0, -330, z)[1], my = ay - 62, m = (ax + bx) / 2; arch = [m, my];
        piece(ax - 14, my - 66, bx - ax + 28, foot - my + 70, (b) => {
          for (const x of [ax, bx]) { b.tube('#4a8a98', 6, (c) => { c.moveTo(x, foot); c.lineTo(x, ay); }); b.box(x - 7, foot - 22, 14, 22, '#4a8a98', 1.8); }
          for (const [o, w] of [[0, 7], [22, 4]]) b.tube('#4a8a98', w, (c) => { c.moveTo(ax, ay + o); c.quadraticCurveTo(m, my * 2 - ay + o - 6, bx, ay + o); });
          b.box(m - 104, my - 20, 208, 44, '#fff3d2', 2.4, 5); b.text('となり町商店街', m, my + 3, 26, '#a02a20'); b.dot(m - 118, my + 2, 8, '#ffd486', 1.8); b.dot(m + 118, my + 2, 8, '#ffd486', 1.8);
        }, { panes: [{ x: m - 102, y: my - 18, w: 204, h: 40, c: '#6a4a26' }, { x: m - 118, y: my + 2, r: 7 }, { x: m + 118, y: my + 2, r: 7 }], rate: 0.8 });
        S.glow(m, my + 10, 200, '255,206,140', 0.6);
      }
    }
    // small bulbs from side to side
    const [spark, p] = S.sheet(32, 32, 1); const g = p.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,244,214,1)'); g.addColorStop(0.2, 'rgba(255,214,140,.8)'); g.addColorStop(1, 'rgba(255,190,100,0)'); p.fillStyle = g; p.fillRect(0, 0, 32, 32);
    [10.4, 8.2, 3.1, 2.4].forEach((q, i) => { const up = i < 2 ? 420 : 640; strings.push([...at(-WALL, -up - (i % 2) * 90, q), ...at(WALL, -up - ((i + 1) % 2) * 90, q + 0.4), 250 / q]); });
    S.wires(strings, 1.6);
    S.late((c, f, dawn) => { c.globalAlpha = 1 - dawn * 0.85; strings.forEach(([x1, y1, x2, y2, sag], i) => { const n = 11, size = [9, 11, 24, 31][i]; for (let j = 1; j < n; j++) { const t = j / n, u = 1 - t, qx = (x1 + x2) / 2, qy = (y1 + y2) / 2 + sag; c.drawImage(spark, u * u * x1 + 2 * u * t * qx + t * t * x2 - size / 2, u * u * y1 + 2 * u * t * qy + t * t * y2 - size / 2 + 3, size, size); } }); c.globalAlpha = 1; });
    // what stands in the street, at its own distance
    const near = [], put = (id, x, z) => { const [u, v] = at(x, FLOOR, z); near.push(S.thing(id, u, v, 1.75 / z)); }, side = S.pick([-1, 1]);
    put('post', side * -470, 5); put(S.pick(['bicycle', 'bench', 'tricycle']), side * 380, 3); if (r() < 0.6) put('sazanka', side * -400, 2.5);
    const bx = side * range(-160, -40), bz = range(2, 2.4), [ux, uy] = at(bx, FLOOR, bz), col = lostBoot(S, ux, uy, 0.72), shoe = S.boot;
    // the arch cleared, something comes down the street
    const [roll, back] = window.CALLERS.snowball(S, { at, floor: FLOOR, end: [bx, bz], hide: (is) => S.gone(shoe, is), boot: (c, tone) => { c.scale(0.8, 0.8); booted(c, tone, col); } });
    S.thanks([{ x: X(arch[0]), w: 135, y: arch[1] + 10, h: 60, low: 40 }], roll, 1, back);
    S.bank({ y: (x) => 1204 - 30 * ((x - VX) / 500) ** 2, most: 120, tones: ['#f8f4f2', '#ece6ea', '#c9c4d6'] }); S.cat(800, 900, 0.62);
  }

  // ---------- 7 大きな木と、バスの待合所 ----------
  function tree(S) {
    const { r, range, piece } = S, G = 966, tx = 330 + range(-50, 40), hx = 690 + range(-20, 40);
    Object.assign(S.night, { top: [70, 78, 124], low: [146, 146, 178], foot: [128, 134, 176], mid: 0.7 }); Object.assign(S.sky, { count: 230, size: 1.3, speed: 1.15, wind: 0.5, color: [226, 230, 244] });
    S.back((b, c) => {
      wipe(c, 0, 0, 900, 960, '#7f8db4', '#98a3c2', '#b9bed0', '#d6d5da');
      hills(c, 872, 26, '#c3cad6', range(0, 6), 0.005, 1000); hills(c, 900, 14, '#aeb8c8', range(0, 6), 0.011, 1000);
      for (let i = 0; i < 8; i++) { const k = 0.76 ** i, x = 40 + (1 - k) * 900, h = 300 * k; c.strokeStyle = `rgba(92,104,130,${0.3 + 0.6 * k})`; c.lineWidth = 9 * k; c.beginPath(); c.moveTo(x, 926 + 34 * k); c.lineTo(x, 926 + 34 * k - h); c.moveTo(x - 36 * k, 926 + 48 * k - h); c.lineTo(x + 36 * k, 926 + 48 * k - h); c.stroke(); }
      wipe(c, 0, 926, 900, 274, '#9aa3b2', '#a8adb6', '#b3b3b8');
      b.line('#8a8f98', 3, (k) => { for (let i = 0; i < 240; i++) { const y = 930 + 270 * r() ** 1.3, x = range(-10, 910); k.moveTo(x, y); k.lineTo(x + range(-6, 6), y - range(5, 16) * (y - 900) / 200); } });
    });
    S.white([[-10, 924], [910, 924], [910, 1200], [-10, 1200]], ['#dfe3ec', '#f3f4f7', '#e2e5ee'], 20);
    // the tree: every branch forks, and every twig holds its own line of snow
    const limbs = [];
    const grow = (x, y, a, l, w, n) => {
      const bend = range(-0.2, 0.2), x1 = x + Math.cos(a) * l * 0.5, y1 = y + Math.sin(a) * l * 0.5, x2 = x1 + Math.cos(a + bend) * l * 0.5, y2 = y1 + Math.sin(a + bend) * l * 0.5; limbs.push([x, y, x1, y1, x2, y2, w]);
      if (n < 1) return; const kids = n > 5 ? 3 : 2, open = n > 5 ? 0.5 : 0.4;
      for (let i = 0; i < kids; i++) { const side = kids === 2 ? (i ? 1 : -1) : i - 1; let t = a + bend + side * open * range(0.6, 1.35); if (n < 6) t += ((t > -1.57 ? -0.3 : -2.84) - t) * (n < 4 ? 0.34 : 0.2); grow(x2, y2, t, l * range(0.76, 0.96), w * (kids === 3 ? 0.62 : 0.66), n - 1); }
    };
    grow(tx, G - 170, -1.57 + range(-0.08, 0.08), 138, 46, 6);
    piece(-10, 40, 920, G - 30, (b, k) => {
      const c = b.c, trunk = (d) => { d.moveTo(tx - 24, G - 172); d.bezierCurveTo(tx - 28, G - 70, tx - 40, G - 30, tx - 84, G + 2); d.lineTo(tx - 30, G - 6); d.lineTo(tx - 6, G + 6); d.lineTo(tx + 34, G - 6); d.lineTo(tx + 88, G + 2); d.bezierCurveTo(tx + 44, G - 30, tx + 28, G - 70, tx + 24, G - 172); d.closePath(); };
      c.lineCap = 'round'; c.lineJoin = 'round'; b.fill('#574a4e', trunk).shade(trunk, '#423840', (d) => d.rect(tx + 4, 0, 100, 1200));
      for (const [x, y, x1, y1, x2, y2, w] of limbs) { c.strokeStyle = w > 9 ? '#574a4e' : w > 3 ? '#4d434a' : '#5b525c'; c.lineWidth = Math.max(1.5, w); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke(); }
      b.line('#39313a', 2, (d) => { for (let i = 0; i < 16; i++) { const y = G - 20 - i * 9, x = tx + range(-16, 14); d.moveTo(x, y); d.lineTo(x + range(-3, 3), y - 18); } });
    }, { fine: true, open: 0.22, rate: 1.7, floor: G - 14, least: 4 });
    // the hut where one waits
    const w = 232, top = G - 178, inside = '#ffe2a4';
    piece(hx - w / 2 - 6, top - 6, w + 12, 186, (b) => {
      b.box(hx - w / 2, top, w, 178, '#8a6a4c'); b.box(hx - w / 2 + 12, top + 14, w - 24, 164, inside, 2); b.line('#d9a860', 1.8, (k) => { for (let x = hx - w / 2 + 30; x < hx + w / 2 - 14; x += 19) { k.moveTo(x, top + 16); k.lineTo(x, G - 4); } });
      b.box(hx - 88, top + 34, 50, 40, '#fbf7ea', 1.6); b.line('#8f9aa3', 1.4, (k) => { for (let i = 0; i < 4; i++) { k.moveTo(hx - 82, top + 43 + i * 7); k.lineTo(hx - 44, top + 43 + i * 7); } });
      b.dot(hx + 6, top + 26, 8, '#fffbe8', 1.6); b.box(hx - 90, G - 46, 180, 9, '#8a5f3a', 2); for (const x of [-80, 72]) b.box(hx + x, G - 38, 9, 36, '#6d4c30', 1.8);
      if (r() < 0.7) { const px = hx + range(8, 44), coat = S.pick(['#b5341f', '#2f5f8f', '#5b7a4a', '#7a4a72']); b.fill('#3a3540', (k) => k.roundRect(px - 17, G - 42, 34, 40, 6), 1.8); b.fill(coat, (k) => { k.moveTo(px - 22, G - 40); k.bezierCurveTo(px - 24, G - 92, px + 24, G - 92, px + 22, G - 40); k.closePath(); }); b.dot(px, G - 98, 14, '#eec9a4', 2); b.fill('#e6b422', (k) => { k.arc(px, G - 101, 15, Math.PI, 0); k.closePath(); }); b.dot(px, G - 118, 5, '#f3ead2', 1.6); b.box(px - 13, G - 87, 26, 9, '#f3ead2', 1.6, 4); } // somebody waits, warmly dressed
      b.box(hx - w / 2, top, 12, 178, '#7a5a3e'); b.box(hx + w / 2 - 12, top, 12, 178, '#7a5a3e');
    }, { bare: true, panes: [{ x: hx - w / 2 + 12, y: top + 14, w: w - 24, h: 164, c: '#6a4318' }] });
    piece(hx - 160, top - 60, 320, 70, (b) => { b.fill('#6b7a8b', poly(hx - 146, top + 4, hx - 112, top - 46, hx + 112, top - 46, hx + 146, top + 4)); b.line('#4f5d6d', 2, (k) => { for (let i = -7; i <= 7; i++) { k.moveTo(hx + i * 15.5, top - 44); k.lineTo(hx + i * 20, top + 2); } }); }, { slopes: [{ p: [[hx - 144, top + 3], [hx - 111, top - 46], [hx + 111, top - 46], [hx + 144, top + 3]], edge: [hx - 146, top + 4, hx + 146, top + 4], s: 0.8 }] });
    S.thing('busstop', hx - 170, G + 14, 0.56, { panes: [] });
    S.glow(hx, G - 80, 260, '255,214,150', 0.8); S.glow(hx - 10, G + 60, 250, '255,206,140', 0.8, 0.34);
    if (r() < 0.4) tortoise(S, tx - range(110, 170), G + 30, 0.5); lostBoot(S, tx + range(96, 130), G + 26, 0.56);
    // whoever came has left the way behind; before long nobody can tell
    let sx = range(180, 420), sy = 1206, k = 0; const ex = hx - 60; while (sy > G + 24) { const t = (1206 - sy) / (1206 - G - 24), x = sx + (ex - sx) * t ** 1.7, size = 1.25 - 0.8 * t; S.steps(x + (k % 2 ? 9 : -9) * size, sy, 0, 150, size); sy -= 17 * size; k++; }
    S.bank({ y: (x) => 1216 - 26 * Math.sin((x + 120) * 0.004), most: 110, tones: ['#f6f7fa', '#e8ebf2', '#cdd3e2'] });
    // Whoever brushes the branches clear gets a tree that is full again, though not of leaves.
    const X = (x) => (S.flip ? 900 - x : x), flat = limbs.filter((l) => l[6] < 14 && l[6] > 1.2 && l[2] > 40 && l[2] < 860 && l[3] > 150 && Math.abs(l[5] - l[1]) < 0.8 * Math.abs(l[4] - l[0])), perches = [];
    for (const l of flat) if (perches.length < 25 && perches.every(([x, y]) => Math.hypot(x - l[2], (y - l[3]) * 1.15) > 62)) perches.push([l[2], l[3] - l[6] / 2]);
    // the last and largest comes down in the middle, on something thick
    const mid = limbs.filter((l) => l[6] > 11 && l[6] < 32).sort((p, q) => Math.abs(p[2] - tx) - Math.abs(q[2] - tx))[0], best = [mid[2], mid[3] - mid[6] / 2];
    const seats = [...perches.filter(([x, y]) => Math.hypot(x - best[0], y - best[1] + 20) > 78), best];
    S.thanks([-200, -70, 70, 200].map((d) => ({ x: X(tx + d), w: 80, y: 520 - Math.abs(d) * 0.3, h: 190, low: 170 })), window.CALLERS.sparrows(S, seats), 3);
  }

  // ---------- 8 公園 ----------
  function park(S) {
    const { r, range, piece } = S, G = 1012, far = [], slide = r() < 0.5, lx = 640 + range(-20, 20);
    Object.assign(S.night, { top: [30, 58, 116], low: [86, 128, 178], foot: [74, 104, 160], mid: 0.55 }); S.sky.wind = 0.45;
    S.back((b, c) => {
      wipe(c, 0, 0, 900, 900, '#3f7aac', '#78abc9', '#b5d3dd', '#d9e6e4');
      const x0 = range(330, 420), top = range(250, 330), cols = 9, cw = (900 - x0 + 40) / cols, rows = 7, rh = 74; // flats behind the trees
      c.fillStyle = '#7f9bb0'; c.fillRect(x0, top, 900, 700); c.fillStyle = '#6c889e'; c.fillRect(x0 - 26, top + 10, 26, 700); c.fillStyle = '#8facc0'; c.fillRect(x0 - 8, top - 10, 900, 12); c.fillRect(x0 + 180, top - 46, 90, 38);
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = x0 + 14 + i * cw, y = top + 22 + j * rh; c.fillStyle = '#5f7a90'; c.fillRect(x, y, cw - 18, 34); c.fillStyle = '#93b0c4'; c.fillRect(x - 5, y + 34, cw - 8, 15); if (r() < 0.16) far.push({ x: x + (r() < 0.5 ? 0 : (cw - 18) / 2), y, w: (cw - 18) / 2, h: 34, c: S.pick(['#a8742c', '#b08a4a', '#8a6a3a']) }); }
      b.text('3', x0 + 52, top + 6 + 5, 0.1, '#fff');
      for (let i = 0; i < 26; i++) { const x = -20 + i * 38 + range(-10, 10), h = range(60, 130); b.fill(S.pick(['#3f6a72', '#4a7680', '#365e68']), (k) => k.ellipse(x, 900 - h * 0.3, range(40, 64), h, 0, 0, 7), 0); }
      wipe(c, 0, 880, 900, 320, '#7d8a86', '#8d8f80', '#7f7f74');
      for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? 'rgba(60,60,60,.18)' : 'rgba(255,255,255,.14)'; c.fillRect(range(0, 900), range(890, 1200), 4, 2); }
    });
    S.lights(far);
    S.white([[-10, 880], [910, 880], [910, 1200], [-10, 1200]], ['#cfe0e8', '#eef4f6', '#d3e0ea'], 30);
    piece(-10, 800, 920, 100, (b) => { b.line(KEY, 5, (k) => { for (let x = 0; x < 910; x += 30) { k.moveTo(x, 832); k.lineTo(x, 896); } }, 'butt'); b.line('#8fa0a6', 2.6, (k) => { for (let x = 0; x < 910; x += 30) { k.moveTo(x, 832); k.lineTo(x, 896); } }, 'butt'); b.box(-10, 828, 920, 7, '#8fa0a6', 1.6); b.box(-10, 876, 920, 6, '#8fa0a6', 1.6); }, { rate: 0.4 });
    piece(lx - 40, 370, 80, 580, (b) => { b.tube('#4c5a63', 8, (k) => { k.moveTo(lx, 944); k.lineTo(lx, 440); }); b.dot(lx, 412, 27, '#fff6dc', 2.6); b.box(lx - 13, 434, 26, 9, '#3a404b', 1.8); b.box(lx - 15, 384, 30, 7, '#3a404b', 1.8, 3); }, { panes: [{ x: lx, y: 412, r: 26, c: '#9a7a48' }] });
    S.glow(lx, 480, 430, '255,226,176', 0.92); S.halo(lx, 412, 170); S.lamp(lx, 412, 0.5); S.glow(lx, 990, 330, '255,220,170', 0.42, 0.4);
    const pipe = ['#e0b030', '#d2503c', '#3f86c0', '#5a9a5a'];
    if (slide) {
      const x = 640; piece(x - 30, 600, 290, 400, (b) => {
        for (const o of [0, 44]) b.tube('#c3c8cc', 6, (k) => { k.moveTo(x + 6 + o * 0.4, 984 - o * 0.3); k.lineTo(x + 52 + o, 690 - o * 0.1); }); b.line('#c3c8cc', 5, (k) => { for (let i = 1; i < 8; i++) { const t = i / 8; k.moveTo(x + 6 + 46 * t, 984 - 294 * t); k.lineTo(x + 24 + 72 * t, 971 - 285 * t); } });
        b.box(x + 46, 684, 70, 10, '#d2503c'); b.tube('#d2503c', 6, (k) => { k.moveTo(x + 50, 684); k.lineTo(x + 50, 622); k.quadraticCurveTo(x + 80, 600, x + 112, 622); k.lineTo(x + 112, 684); }); b.tube('#8f969b', 7, (k) => { k.moveTo(x + 108, 690); k.lineTo(x + 108, 984); });
        const ch = (k) => { k.moveTo(x + 112, 676); k.bezierCurveTo(x + 150, 760, x + 170, 940, x + 250, 958); k.lineTo(x + 250, 980); k.bezierCurveTo(x + 150, 972, x + 140, 790, x + 104, 700); k.closePath(); }; b.fill('#e0b030', ch).shade(ch, '#b98c10', (k) => { k.moveTo(x + 104, 700); k.bezierCurveTo(x + 140, 790, x + 150, 972, x + 250, 980); k.lineTo(x + 250, 970); k.bezierCurveTo(x + 160, 960, x + 150, 790, x + 112, 690); });
      }, { floor: G - 20 });
    } else {
      piece(560, 610, 340, 400, (b) => { for (const x of [586, 868]) b.tube('#3f86c0', 9, (k) => { k.moveTo(x - 26, 992); k.lineTo(x, 632); k.lineTo(x + 26, 992); }); b.tube('#3f86c0', 10, (k) => { k.moveTo(576, 632); k.lineTo(880, 632); }); }, { floor: G - 30, rate: 0.6 });
      for (const [x, d] of [[652, 0], [778, 1]]) piece(x - 40, 630, 80, 320, (b) => { b.line(KEY, 4.4, (k) => { for (const o of [-26, 26]) { k.moveTo(x + o, 638); k.lineTo(x + o, 916 - d * 8); } }); b.line('#aab0b5', 2.2, (k) => { for (const o of [-26, 26]) { k.moveTo(x + o, 638); k.lineTo(x + o, 916 - d * 8); } }); b.box(x - 34, 914 - d * 8, 68, 11, '#d2503c', 2.4, 3); }, { rate: 1.1 });
    }
    // the climbing frame: three frames one behind the other, so that every bar has its own snow
    const x0 = range(86, 120), n = 4, m = 4, cell = 88, base = G + 14, dx = 40, dy = -26;
    for (let d = 2; d >= 0; d--) piece(x0 + d * dx - 20, base + d * dy - m * cell - 110, n * cell + 100, m * cell + 124, (b) => {
      const X = (i) => x0 + d * dx + i * cell, Y = (j) => base + d * dy - j * cell, cut = (i, j) => j > m - 1 && (i < 1 || i > n - 1);
      if (d < 2) for (let i = 0; i <= n; i++) for (let j = 1; j <= m; j++) if (!cut(i, j)) b.tube(pipe[j % 4], 5.4, (k) => { k.moveTo(X(i), Y(j)); k.lineTo(X(i) + dx, Y(j) + dy); });
      for (let i = 0; i <= n; i++) b.tube('#c9ced2', 6, (k) => { k.moveTo(X(i), Y(0)); k.lineTo(X(i), Y(i < 1 || i > n - 1 ? m - 1 : m)); });
      for (let j = 1; j <= m; j++) b.tube(pipe[j % 4], 6.6, (k) => { k.moveTo(X(j > m - 1 ? 1 : 0), Y(j)); k.lineTo(X(j > m - 1 ? n - 1 : n), Y(j)); });
    }, { rate: 0.62, floor: base + d * dy - 20 });
    // a whale on a spring
    const wx = range(690, 780), wy = 1076;
    const spring = piece(wx - 90, wy - 150, 190, 156, (b) => {
      b.line(KEY, 16, (k) => { k.moveTo(wx, wy - 4); k.lineTo(wx, wy - 52); }); b.line('#c3c8cc', 11, (k) => { k.moveTo(wx, wy - 4); k.lineTo(wx, wy - 52); }); b.line(KEY, 2, (k) => { for (let i = 0; i < 6; i++) { k.moveTo(wx - 8, wy - 8 - i * 8); k.lineTo(wx + 8, wy - 13 - i * 8); } }); b.box(wx - 24, wy - 6, 48, 8, '#8f969b', 2);
    });
    const swims = piece(wx - 90, wy - 150, 190, 156, (b) => {
      const w = (k) => { k.moveTo(wx - 74, wy - 88); k.bezierCurveTo(wx - 74, wy - 128, wx + 10, wy - 132, wx + 44, wy - 92); k.quadraticCurveTo(wx + 58, wy - 90, wx + 62, wy - 112); k.quadraticCurveTo(wx + 54, wy - 128, wx + 46, wy - 136); k.quadraticCurveTo(wx + 66, wy - 138, wx + 72, wy - 124); k.quadraticCurveTo(wx + 80, wy - 138, wx + 96, wy - 130); k.quadraticCurveTo(wx + 84, wy - 118, wx + 80, wy - 104); k.bezierCurveTo(wx + 74, wy - 58, wx + 20, wy - 46, wx - 24, wy - 52); k.bezierCurveTo(wx - 60, wy - 56, wx - 74, wy - 68, wx - 74, wy - 88); };
      b.fill('#4a90c8', w).shade(w, '#e8eef0', (k) => { k.moveTo(wx - 80, wy - 78); k.quadraticCurveTo(wx - 10, wy - 62, wx + 60, wy - 74); k.lineTo(wx + 60, wy - 40); k.lineTo(wx - 80, wy - 40); }); b.dot(wx - 48, wy - 90, 4, KEY, 0); b.tube('#d2503c', 6, (k) => { k.moveTo(wx - 18, wy - 92); k.lineTo(wx - 18, wy - 112); }); b.line('#2f6a9a', 2, (k) => { for (let i = 0; i < 4; i++) { k.moveTo(wx - 60 + i * 20, wy - 70); k.lineTo(wx - 56 + i * 20, wy - 58); } });
    });
    lostBoot(S, range(540, 600), 1094, 0.9); if (r() < 0.35) tortoise(S, range(200, 420), 1100, 0.8);
    const snow = S.bank({ y: G + 104, most: 215, near: [{ x: x0 + 220, w: 460 }, { x: wx, w: 170 }] }); S.cat(1140, 1170);
    // Whoever clears the whale lets it go for a swim. All this snow must look like a sea to it.
    const X = (x) => (S.flip ? 900 - x : x), both = (is) => { S.gone(swims, is); S.gone(spring, is); };
    S.thanks([{ x: X(wx), w: 105, y: wy - 150, h: 70, low: 130 }], window.CALLERS.swimmer(S, { x: wx, y: wy, surf: (x, fall) => snow.base(X(x)) - snow.deep(X(x), fall), leave: () => both(true) }), 1, () => both(false));
  }

  // ---------- 9 六地蔵 ----------
  function jizo(S) {
    const { r, range, piece } = S, B = 1096;
    Object.assign(S.night, { top: [26, 52, 66], low: [92, 118, 124], foot: [70, 92, 116], mid: 0.7 }); Object.assign(S.sky, { count: 120, size: 1.7, speed: 1.2, wind: 0.25 });
    S.back((b, c) => {
      wipe(c, 0, 0, 900, 1000, '#4f8088', '#86aeb0', '#b9d0c6', '#cfdccb');
      for (const [n, w0, w1, col, dark] of [[34, 6, 11, '#8fb3a8', '#7fa399'], [22, 11, 18, '#6c988a', '#5b8678'], [11, 18, 30, '#4a7a68', '#396455']]) for (let i = 0; i < n; i++) { // a grove of bamboo
        const x = (i + r()) * (940 / n) - 20, w = range(w0, w1), lean = range(-26, 26); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, 1010); c.lineTo(x + lean, -10); c.stroke(); c.strokeStyle = dark; c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(x + w * 0.3, 1010); c.lineTo(x + lean + w * 0.3, -10); c.stroke();
        c.strokeStyle = '#d5e2d2'; c.lineWidth = 2; for (let y = 1000 - r() * 90; y > 0; y -= w * 5.4 + 24) { const u = x + (lean * (1010 - y)) / 1020; c.beginPath(); c.moveTo(u - w / 2, y); c.lineTo(u + w / 2, y); c.stroke(); }
      }
      wipe(c, 0, 960, 900, 240, '#5d6a5a', '#4f5a50'); for (let i = 0; i < 300; i++) { const x = range(0, 900), y = range(960, 1200); c.strokeStyle = S.pick(['#7d7a58', '#8f8a62', '#5a6650']); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + range(-22, 22), y - range(2, 10)); c.stroke(); }
    });
    S.white([[-10, 962], [910, 962], [910, 1200], [-10, 1200]], ['#cfdcdc', '#eaf0f0', '#d5e0e6'], 30);
    // culms that already bow; they will hold more
    const bow = (x, k, reach, y0, drop) => piece(Math.min(x, x + k * reach) - 70, y0 - 60, reach + 140, drop + 200, (b) => {
      const end = [x + k * reach, y0 + drop], ctl = [x + k * reach * 0.55, y0 - 60], pt = (t) => [(1 - t) ** 2 * x + 2 * t * (1 - t) * ctl[0] + t * t * end[0], (1 - t) ** 2 * (y0 + 80) + 2 * t * (1 - t) * ctl[1] + t * t * end[1]];
      b.tube('#5f9a74', 9, (c) => { c.moveTo(x, y0 + 80); c.quadraticCurveTo(...ctl, ...end); }); b.c.fillStyle = '#e3eeda';
      for (let i = 1; i < 14; i++) { const [u, v] = pt(i / 14); b.c.fillRect(u - 1.5, v - 5, 3, 10); for (let j = 0; j < 4; j++) { const a = 1.57 + k * range(-0.9, 0.7), l = range(38, 72), w = 6.5; b.fill(S.pick(['#3f7a5a', '#4f8d66', '#2f6a50']), (c) => { const ex = u + Math.cos(a) * l, ey = v + Math.sin(a) * l * 0.8; c.moveTo(u, v); c.quadraticCurveTo(u + Math.cos(a - 0.4) * l * 0.5, v + Math.sin(a - 0.4) * l * 0.4, ex, ey); c.quadraticCurveTo(u + Math.cos(a + 0.4) * l * 0.5 + w, v + Math.sin(a + 0.4) * l * 0.4, u, v); }, 1.5); } }
    }, { rate: 0.8 });
    const side = S.pick([-1, 1]), edge = side > 0 ? -30 : 930; bow(edge, side, range(430, 520), range(70, 120), range(190, 250)); bow(edge, side, range(290, 350), range(250, 300), range(130, 170)); bow(side > 0 ? 930 : -30, -side, range(230, 290), range(150, 210), range(120, 170));
    const heads = ['towel', 'kasa', 'kasa', 'kasa', 'cap', r() < 0.5 ? 'cap' : 'none']; for (let i = 5; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [heads[i], heads[j]] = [heads[j], heads[i]]; }
    const near = [], clean = [];
    heads.forEach((head, i) => {
      const x = 76 + i * 150 + range(-6, 6), y = B + (i % 2 ? 0 : 14) + range(-6, 6), s = range(0.94, 1.08), moss = r(); near.push({ x, w: 130 }); clean.push({ x, y: y - 370 * s, w: 74, h: 90, cheek: 33 * s, y2: y - 281 * s });
      const stone = S.pick(['#a9afae', '#b2b3a8', '#a0a8aa']), dark = '#7f888a';
      piece(x - 112 * s, y - 500 * s, 224 * s, 504 * s, (b) => {
        const c = b.c; c.translate(x, y); c.scale(s, s);
        b.box(-74, -30, 148, 30, '#858b8d', 2.8, 4); b.fill('#9aa09f', (k) => k.ellipse(0, -36, 66, 15, 0, 0, 7), 2.8); b.line('#7f8688', 2, (k) => { for (let j = -3; j <= 3; j++) { k.moveTo(j * 17, -48); k.quadraticCurveTo(j * 20, -36, j * 21, -26); } });
        const body = (k) => { k.moveTo(-54, -38); k.bezierCurveTo(-72, -130, -72, -238, -30, -262); k.lineTo(30, -262); k.bezierCurveTo(72, -238, 72, -130, 54, -38); k.closePath(); };
        b.fill(stone, body, 2.8).shade(body, dark, (k) => { k.moveTo(24, -270); k.bezierCurveTo(48, -200, 40, -100, 30, -30); k.lineTo(90, -30); k.lineTo(90, -270); });
        b.line('#5f686c', 2.4, (k) => { k.moveTo(-28, -140); k.bezierCurveTo(-26, -96, -34, -70, -38, -44); k.moveTo(28, -140); k.bezierCurveTo(24, -96, 32, -70, 36, -44); k.moveTo(0, -112); k.lineTo(0, -44); });
        b.fill(stone, (k) => { k.moveTo(-13, -122); k.quadraticCurveTo(-15, -160, 0, -172); k.quadraticCurveTo(15, -160, 13, -122); k.closePath(); }, 2.4); b.line('#5f686c', 1.8, (k) => { k.moveTo(0, -168); k.lineTo(0, -124); }); // hands
        const face = (k) => k.ellipse(0, -300, 53, 57, 0, 0, 7); for (const k2 of [-1, 1]) b.fill(stone, (k) => k.ellipse(k2 * 53, -292, 9, 21, k2 * -0.1, 0, 7), 2.4);
        b.fill('#b7bbb7', face, 2.8).shade(face, dark, (k) => k.ellipse(44, -296, 26, 62, 0, 0, 7)); if (moss < 0.5) b.shade(face, '#7d9268', (k) => { k.ellipse(-46, -262, 18, 26, 0, 0, 7); k.ellipse(-20, -248, 22, 9, 0, 0, 7); });
        const sm = range(-3, 4); b.line(KEY, 2.8, (k) => { k.moveTo(-32, -302); k.quadraticCurveTo(-20, -293, -9, -302); k.moveTo(9, -302); k.quadraticCurveTo(20, -293, 32, -302); k.moveTo(-10, -270); k.quadraticCurveTo(0, -266 + sm, 10, -270); }); b.line('#6d7678', 2.4, (k) => { k.moveTo(-3, -296); k.quadraticCurveTo(-9, -282, 2, -281); k.moveTo(-34, -318); k.quadraticCurveTo(-20, -326, -8, -318); k.moveTo(8, -318); k.quadraticCurveTo(20, -326, 34, -318); }); b.dot(0, -326, 3.4, '#8f9896', 1.4);
        const red = S.pick(['#c93a2d', '#c93a2d', '#b8332a', '#cf5a3a']), bib = (k) => { k.moveTo(-44, -258); k.quadraticCurveTo(0, -226, 44, -258); k.bezierCurveTo(62, -206, 44, -158, 0, -152); k.bezierCurveTo(-44, -158, -62, -206, -44, -258); };
        b.fill(red, bib, 2.8).shade(bib, '#9a281f', (k) => { k.moveTo(20, -270); k.quadraticCurveTo(34, -200, 10, -146); k.lineTo(80, -146); k.lineTo(80, -270); }); b.line('#f3ead2', 3.4, (k) => { k.moveTo(-44, -254); k.quadraticCurveTo(0, -221, 44, -254); }); b.line('#e8a08a', 2, (k) => { k.moveTo(-46, -200); k.bezierCurveTo(-34, -168, -18, -162, 0, -161); k.bezierCurveTo(18, -162, 34, -168, 46, -200); });
        if (head === 'kasa') { const h = range(60, 84), kasa = (k) => { k.moveTo(-104, -322); k.quadraticCurveTo(-34, -344 - h * 0.55, 0, -338 - h); k.quadraticCurveTo(34, -344 - h * 0.55, 104, -322); k.quadraticCurveTo(0, -298, -104, -322); }; b.fill('#d9b46c', kasa, 2.8).shade(kasa, '#b48a44', (k) => { k.moveTo(6, -430); k.lineTo(120, -430); k.lineTo(120, -290); k.lineTo(40, -300); }); b.line('#94702f', 2, (k) => { for (let j = -7; j <= 7; j++) { k.moveTo(j, -336 - h); k.lineTo(j * 14, -315 + Math.abs(j) * -0.6); } }); b.line('#7d5a24', 2, (k) => { k.moveTo(-62, -334); k.quadraticCurveTo(0, -316, 62, -334); }); b.line('#b5341f', 3, (k) => { k.moveTo(-50, -312); k.quadraticCurveTo(-42, -262, -8, -246); k.moveTo(50, -312); k.quadraticCurveTo(42, -262, 8, -246); }); }
        if (head === 'cap') { const cap = (k) => { k.moveTo(-56, -318); k.bezierCurveTo(-56, -384, 56, -384, 56, -318); k.quadraticCurveTo(0, -338, -56, -318); }, col = S.pick(['#c93a2d', '#e0a92e', '#4a7fae', '#c96a8a']); b.fill(col, cap, 2.8); b.line('rgba(255,255,255,.5)', 2, (k) => { for (let j = -4; j <= 4; j++) { k.moveTo(j * 11, -330); k.quadraticCurveTo(j * 10, -352, j * 6, -364); } }); b.line(KEY, 15, (k) => { k.moveTo(-54, -318); k.quadraticCurveTo(0, -338, 54, -318); }); b.line('#f3ead2', 10.5, (k) => { k.moveTo(-54, -318); k.quadraticCurveTo(0, -338, 54, -318); }); b.dot(0, -372, 11, '#f3ead2', 2.4); }
        if (head === 'towel') { const t = (k) => { k.moveTo(-58, -292); k.bezierCurveTo(-64, -378, 64, -378, 58, -292); k.quadraticCurveTo(62, -262, 34, -240); k.quadraticCurveTo(48, -290, 40, -318); k.quadraticCurveTo(0, -340, -40, -318); k.quadraticCurveTo(-48, -290, -34, -240); k.quadraticCurveTo(-62, -262, -58, -292); }; b.fill('#f1efe6', t, 2.8).shade(t, '#4a78a8', (k) => { for (let j = 0; j < 8; j++) k.rect(-70 + j * 19, -390, 6, 170); }); b.fill('#f1efe6', poly(-8, -246, -24, -222, -6, -230, 6, -214, 8, -246), 2.4); }
      });
    });
    // what was put down for them, and a light among it
    const cx = 226 + 150 * Math.floor(r() * 3), y = 1132;
    piece(cx - 40, y - 96, 80, 100, (b) => { b.fill('#5a4436', poly(cx - 26, y, cx - 26, y - 62, cx + 26, y - 62, cx + 26, y)); b.box(cx - 19, y - 56, 38, 46, '#ffd88c', 2); b.line('#5a4436', 3, (k) => { k.moveTo(cx, y - 56); k.lineTo(cx, y - 10); k.moveTo(cx - 19, y - 33); k.lineTo(cx + 19, y - 33); }); b.fill('#4a3a34', poly(cx - 36, y - 60, cx - 14, y - 82, cx + 14, y - 82, cx + 36, y - 60)); }, { panes: [{ x: cx - 19, y: y - 56, w: 38, h: 46, c: '#a8641c' }] });
    S.glow(cx, y - 40, 420, '255,190,110', 1); S.glow(cx, y - 260, 470, '255,196,130', 0.5); const light = S.halo(cx, y - 33, 90, '255,206,130', 0.8);
    const dish = cx + S.pick([-150, 150]);
    piece(dish - 50, y - 60, 100, 70, (b) => { b.dot(dish - 17, y - 20, 14, '#f0902e'); b.dot(dish + 15, y - 19, 14, '#f0902e'); b.dot(dish - 1, y - 41, 14, '#f59a3a'); b.fill('#4f8d66', (k) => k.ellipse(dish + 5, y - 55, 8, 4, -0.4, 0, 7), 1.6); b.fill('#f3ead2', poly(dish - 38, y - 9, dish + 38, y - 9, dish + 24, y + 2, dish - 24, y + 2)); });
    lostBoot(S, S.pick([92, 808]), y + 6, 1.1);
    const wheels = [[cx + 74, 852, '#d2442f', '#f3ead2'], [dish + (dish > cx ? 74 : -74), 880, '#e6b422', '#4a90c8']]; for (const [x, v] of wheels) piece(x - 6, v, 12, y - v, (b) => b.box(x - 2.5, v, 5, y - v, '#c9a070', 1.6), { bare: true });
    light.under = S.bank({ y: 1150, most: 262, near, tau: 300 }); // buried, it only glimmers through
    // Whoever brushes the snow off all six finds something in front of them afterwards. Nobody was seen to bring it.
    const gx = dish > 450 ? 250 : 650, gy = 1168;
    S.thanks(clean, (c, u, dawn, puff) => {
      const k = 0.6 + 0.4 * dawn, tone = (hex) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join(',')})`;
      const shape2 = (fill, w, f) => { c.beginPath(); f(c); if (fill) { c.fillStyle = tone(fill); c.fill(); } if (w) { c.strokeStyle = KEY; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
      const steps = Math.min(9, Math.floor(u / 0.42)); // footprints out of the row of six, one after the other; bare stone feet
      for (let i = 0; i < steps; i++) { const t = i / 8, x = clean[2].x + (gx - clean[2].x) * t + (i % 2 ? 11 : -11), y = 1046 + 78 * t; c.fillStyle = `rgba(74,98,136,${0.62 - 0.3 * dawn})`; c.beginPath(); c.ellipse(x, y, 10, 6.5, 0.1, 0, 7); c.fill(); }
      const v = u - 4.6; if (v < 0) return; const drop = v < 0.28 ? -170 * (1 - (v / 0.28) ** 2) : 0, squash = v > 0.28 && v < 0.6 ? 1 - 0.1 * Math.sin(((v - 0.28) / 0.32) * Math.PI) : 1; if (v > 0.28) puff(gx, gy);
      c.save(); c.translate(gx, gy + drop); c.scale(2 - squash, squash);
      c.fillStyle = 'rgba(40,58,98,.35)'; c.beginPath(); c.ellipse(4, -2, 116, 13, 0, 0, 7); c.fill();
      // a bale of rice, two rice cakes with a mandarin on them, and radishes
      shape2('#d9b660', 2.8, (q) => { q.moveTo(-104, -8); q.bezierCurveTo(-118, -30, -118, -62, -102, -82); q.lineTo(12, -82); q.bezierCurveTo(28, -62, 28, -30, 14, -8); q.closePath(); });
      shape2(null, 1.5, (q) => { for (const y of [-68, -54, -40, -26]) { q.moveTo(-108, y); q.lineTo(20, y + 2); } }); shape2('#e9cd84', 2.4, (q) => q.ellipse(8, -45, 15, 37, 0, 0, 7)); shape2(null, 1.4, (q) => { q.ellipse(8, -45, 8, 22, 0, 0, 7); });
      for (const x of [-86, -48, -12]) { c.beginPath(); c.moveTo(x, -82); c.quadraticCurveTo(x - 8, -45, x, -8); c.strokeStyle = KEY; c.lineWidth = 8; c.stroke(); c.strokeStyle = tone('#a87a30'); c.lineWidth = 4.6; c.stroke(); }
      for (const [x, y, a] of [[-70, -88, -0.12], [-40, -92, 0.1]]) { c.save(); c.translate(x, y); c.rotate(a); for (const d of [-0.5, 0, 0.5]) shape2('#4f8d55', 2, (q) => q.ellipse(-46 - 8 * Math.cos(d), 20 * d, 20, 6, d, 0, 7)); shape2('#fbf8ee', 2.6, (q) => { q.moveTo(-34, -12); q.bezierCurveTo(6, -17, 40, -10, 66, 0); q.bezierCurveTo(40, 8, 6, 14, -34, 12); q.closePath(); }); c.restore(); }
      shape2('#f3ead2', 2.6, (q) => { q.moveTo(36, -14); q.lineTo(120, -14); q.lineTo(110, 0); q.lineTo(46, 0); q.closePath(); }); shape2('#fdfbf4', 2.8, (q) => q.ellipse(78, -28, 38, 17, 0, 0, 7)); shape2('#fdfbf4', 2.8, (q) => q.ellipse(78, -52, 27, 13, 0, 0, 7)); shape2('#f0902e', 2.6, (q) => q.arc(78, -73, 13, 0, 7)); shape2('#4f8d55', 1.8, (q) => q.ellipse(87, -87, 9, 4, -0.4, 0, 7));
      c.restore();
    });
    // two paper wheels feel the wind
    const lit = (hex, dawn) => { const k = 0.62 + 0.38 * dawn; return `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join(',')})`; };
    S.each((c, t, dawn) => wheels.forEach(([x, v, a, b2], i) => { c.save(); c.translate(x, v); c.rotate(t * 0.9 + 1.6 * Math.sin(t * 0.23 + i * 2)); for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(30, -6, 33, -25); c.quadraticCurveTo(12, -31, 0, 0); c.fillStyle = lit(k % 2 ? a : b2, dawn); c.fill(); c.strokeStyle = KEY; c.lineWidth = 1.8; c.stroke(); } c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fillStyle = lit('#f3ead2', dawn); c.fill(); c.restore(); }));
  }

  window.PLACES = [
    { name: '道ばたの家', flips: true, draw: house },
    { name: '駅のホーム', flips: true, draw: station },
    { name: '神社の石段', draw: steps },
    { name: '銭湯', flips: true, draw: bath },
    { name: 'みどりと青の橋', draw: bridge },
    { name: '商店街', draw: street },
    { name: '大きな木とバスの待合所', flips: true, draw: tree },
    { name: '公園', flips: true, draw: park },
    { name: '六地蔵', draw: jizo },
  ];
})();
