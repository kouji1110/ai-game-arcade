/** 「お先に失礼します」の絵。1つの窓は 104×92。人は、窓の下のふちのまん中を (0, 0) にしてかく。 */
(function (root) {
  'use strict';
  const O = root.OSAKI, CW = 108, CH = 96, X0 = 72, Y0 = 208, WW = 96, WH = 80;
  const INK = '#1d2233';
  const WALLS = ['#f6d68a', '#f3c977', '#f7dfa4', '#e9d9a8', '#cfe0c4', '#f2c58c', '#f5d08a', '#bfd9d6'];
  const SKIN = ['#f0c19c', '#e6b08a', '#d99d76', '#f4ccab'], HAIR = ['#2a2430', '#3a2b2a', '#5a3c2c', '#222a3a', '#8b8a8c', '#d8d3c8'];
  const SUIT = ['#2f4a6d', '#6b3d4a', '#3f5a48', '#4a4658', '#8a5a34', '#27566a', '#7a3a34', '#59634a'], COAT = ['#b5483a', '#27566a', '#d08a3a', '#4c6b4a', '#6d4a78', '#c9b48a', '#394a86', '#8b3b52'];
  const cellOf = (i) => ({ x: X0 + (i % O.COLS) * CW + (CW - WW) / 2, y: Y0 + Math.floor(i / O.COLS) * CH + 6 });

  function peopleOf(seed) {
    const r = O.rng(seed * 7 + 3), pick = (a) => a[Math.floor(r() * a.length)];
    return Array.from({ length: O.N }, () => ({ skin: pick(SKIN), hair: pick(HAIR), style: Math.floor(r() * 7), suit: pick(SUIT), coat: pick(COAT), wall: pick(WALLS), glasses: r() < 0.22, tie: r() < 0.45, side: r() < 0.5 ? -1 : 1, thing: Math.floor(r() * 9), high: r() * 7, t: r() * 9, wide: 0.92 + r() * 0.18, hat: r() < 0.3, umbrella: r() < 0.3, way: r() < 0.5 ? -1 : 1 }));
  }
  const E = (g, x, y, a, b, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fill(); };
  const P = (g, pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };

  /** 頭。(0,0) は首のつけ根。look: 目の向き */
  function head(g, p, look, shut, down = 0) {
    g.fillStyle = p.skin; g.fillRect(-4.5, -8, 9, 11);
    if (p.style === 2) { g.fillStyle = p.hair; E(g, 0, -17, 16, 17); g.fillRect(-16, -18, 32, 17); } // 長い髪
    if (p.style === 5) { g.fillStyle = p.hair; E(g, -p.side * 13, -12, 5, 12, p.side * 0.25); }
    g.fillStyle = p.skin; E(g, 0, -18, 12, 13.5); E(g, -12, -17, 2.6, 3.6); E(g, 12, -17, 2.6, 3.6);
    g.fillStyle = p.hair; g.beginPath();
    if (p.style === 0) { g.arc(0, -20, 13.4, Math.PI, 0); g.quadraticCurveTo(7, -26, -4, -26); g.quadraticCurveTo(-11, -25, -13.4, -20); }
    else if (p.style === 1) { g.arc(0, -20, 13.6, Math.PI * 0.96, 0.1); g.lineTo(10, -23); g.quadraticCurveTo(0, -30, -10, -22); }
    else if (p.style === 2) { g.arc(0, -20, 14, Math.PI, 0); g.quadraticCurveTo(4, -25, p.side * 3, -31); g.quadraticCurveTo(-5, -24, -14, -20); }
    else if (p.style === 3) { g.ellipse(-12, -18, 3, 6, 0, 0, 7); g.ellipse(12, -18, 3, 6, 0, 0, 7); } // 上のうすい人
    else if (p.style === 4) { g.arc(0, -20, 14.5, Math.PI * 0.85, Math.PI * 0.15); g.quadraticCurveTo(12, -27, 0, -26); g.quadraticCurveTo(-12, -27, -13, -14); }
    else if (p.style === 5) { g.arc(0, -20, 13.6, Math.PI, 0); g.quadraticCurveTo(0, -27, -13.6, -20); }
    else { g.arc(0, -20, 13.4, Math.PI, 0); g.quadraticCurveTo(4, -27, -13.4, -20); g.moveTo(7, -36); g.arc(0, -36, 7, 0, 7); } // おだんご
    g.fill();
    g.fillStyle = INK; const ex = look * 3.4, ey = -17 + down * 2.4;
    for (const s of [-1, 1]) { if (shut) g.fillRect(s * 5 + ex - 2.4, ey, 4.8, 1.5); else E(g, s * 5 + ex, ey, 1.65, 2.1); }
    if (p.glasses) { g.strokeStyle = INK; g.lineWidth = 1.3; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 5 + ex * 0.6, -17, 4.4, 0, 7); g.stroke(); } }
    g.strokeStyle = '#8c4a3c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2.4 + ex, -10 + down); g.lineTo(2.4 + ex, -10 + down); g.stroke();
  }
  function body(g, p, coat) {
    g.fillStyle = coat ? p.coat : p.suit; g.beginPath(); g.moveTo(-24 * p.wide, 40); g.quadraticCurveTo(-25 * p.wide, 5, -9, 1); g.lineTo(9, 1); g.quadraticCurveTo(25 * p.wide, 5, 24 * p.wide, 40); g.fill();
    if (coat) { g.fillStyle = p.suit; g.beginPath(); g.roundRect(-11, -3, 22, 8, 4); g.fill(); g.fillRect(p.side * 5 - 3.5, 2, 7, 17); }
    else { g.fillStyle = '#f7f3e8'; P(g, [[-6, 1], [6, 1], [0, 14]]); g.fill(); if (p.tie) { g.fillStyle = p.coat; P(g, [[-2, 3], [2, 3], [3, 15], [0, 19], [-3, 15]]); g.fill(); } }
  }
  const bag = (g, x, y) => { g.strokeStyle = '#4a2f22'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y - 13, 5, Math.PI, 0); g.stroke(); g.fillStyle = '#8a5230'; g.beginPath(); g.roundRect(x - 12, y - 14, 24, 14, 3); g.fill(); g.fillStyle = '#c98b4b'; g.fillRect(x - 2.5, y - 14, 5, 6); };

  /** 部屋の、動かない所。 */
  function room(g, p, need) {
    g.fillStyle = p.wall; g.fillRect(0, 0, WW, WH);
    g.fillStyle = 'rgba(255,255,255,.34)'; g.fillRect(8, 0, WW - 16, 4);
    const sx = p.side > 0 ? 6 : WW - 28; // 人のいないほうの壁
    g.fillStyle = 'rgba(70,50,40,.3)';
    if (p.thing === 0) { g.fillStyle = '#3f7a50'; for (const a of [-0.7, -0.2, 0.35, 0.8]) E(g, sx + 11 + a * 11, 36 - Math.abs(a) * -7, 4.5, 14, a); g.fillStyle = '#a5552f'; g.fillRect(sx + 4, 49, 14, 12); }
    else if (p.thing === 1) { g.fillStyle = '#fffaf0'; g.fillRect(sx, 14, 22, 26); g.fillStyle = '#b5483a'; g.fillRect(sx, 14, 22, 6); g.fillStyle = 'rgba(40,40,60,.4)'; for (let i = 0; i < 12; i++) g.fillRect(sx + 3 + (i % 4) * 4.6, 24 + Math.floor(i / 4) * 5, 2.6, 2.6); }
    else if (p.thing === 2) { for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? '#fffaf0' : '#e8dcc0'; g.fillRect(sx + (i % 2) * 2, 57 - i * 4.4, 20, 3.6); } }
    else if (p.thing === 3) { g.fillStyle = '#7a5138'; g.fillRect(sx, 10, 23, 48); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { g.fillStyle = ['#b5483a', '#27566a', '#e2c27a', '#4c6b4a', '#f2ead8'][(i + j * 2) % 5]; g.fillRect(sx + 2 + i * 4, 13 + j * 15, 3.2, 12); } }
    else if (p.thing === 4) { g.fillStyle = '#fff'; E(g, sx + 11, 24, 10.5, 10.5); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(sx + 11, 24, 10.5, 0, 7); g.moveTo(sx + 11, 24); g.lineTo(sx + 11, 17); g.moveTo(sx + 11, 24); g.lineTo(sx + 6, 27); g.stroke(); }
    else if (p.thing === 5) { g.fillStyle = '#c98b4b'; g.fillRect(sx, 42, 22, 18); g.fillStyle = '#fffaf0'; E(g, sx + 11, 38, 9, 5); E(g, sx + 11, 31, 6.5, 4); g.fillStyle = '#e08a2c'; E(g, sx + 11, 25, 4, 4); }
    else if (p.thing === 6) { g.fillStyle = '#fbf7ea'; g.fillRect(sx - 2, 13, 27, 21); g.strokeStyle = '#b5483a'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx + 1, 17); g.lineTo(sx + 8, 21); g.lineTo(sx + 13, 20); g.lineTo(sx + 22, 31); g.stroke(); }
    else if (p.thing === 7) { g.strokeStyle = '#6a4a38'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(sx + 11, 62); g.lineTo(sx + 11, 14); g.moveTo(sx + 3, 18); g.lineTo(sx + 19, 18); g.stroke(); if (need > 1) { g.fillStyle = p.coat; g.beginPath(); g.moveTo(sx + 5, 18); g.lineTo(sx + 17, 18); g.lineTo(sx + 21, 54); g.lineTo(sx + 1, 54); g.fill(); } }
    else { g.fillStyle = '#e8b23c'; E(g, sx + 11, 47, 11, 9); g.fillStyle = '#e8b23c'; E(g, sx + 4, 37, 6.4, 6); P(g, [[sx - 1, 35], [sx, 27], [sx + 5, 32]]); g.fill(); P(g, [[sx + 4, 32], [sx + 9, 28], [sx + 9, 36]]); g.fill(); g.fillStyle = 'rgba(70,50,40,.3)'; g.fillRect(sx - 2, 55, 28, 5); } // ねこ
  }
  /** 人と机。need が小さいほど、帰るしたくができている。leave: 0〜1（立って出ていく） */
  function worker(g, p, need, t, look, leave) {
    const shut = (t * 0.31 + p.t) % 1 < 0.035, out = Math.max(0, leave - 0.45) / 0.55, up = Math.min(1, leave / 0.3);
    g.save(); g.translate(WW / 2 + p.side * (8 + out * out * 78), 46 - up * 9);
    const coat = need <= 1 || leave > 0.25, busy = need >= 4 && !leave, watch = need === 3 && !leave;
    g.save(); g.translate(0, busy ? Math.sin(t * 9 + p.t) * 0.6 : Math.sin(t * 1.6 + p.t) * 0.5);
    body(g, p, coat); head(g, p, leave ? p.side : busy ? 0 : look, shut, busy || watch ? 1 : 0);
    if (watch) { g.strokeStyle = p.suit; g.lineWidth = 8.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-p.side * 19, 22); g.lineTo(-p.side * 3, 10); g.stroke(); g.fillStyle = p.skin; E(g, p.side * 2, 6, 4.5, 4); g.fillStyle = '#fff'; E(g, -p.side * 3.5, 10, 4.2, 4.2); g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.arc(-p.side * 3.5, 10, 4.2, 0, 7); g.stroke(); }
    if (leave > 0.25) bag(g, p.side * 21, 34);
    g.restore(); g.restore();
    // 机
    g.fillStyle = '#7a4a33'; g.fillRect(0, WH - 17, WW, 17); g.fillStyle = '#95603f'; g.fillRect(0, WH - 17, WW, 3.5);
    const mx = p.side > 0 ? 26 : WW - 26;
    if (need === 2 && !leave) bag(g, mx, WH - 15);
    if (need === 3) { g.fillStyle = '#fffaf0'; g.fillRect(mx - 12, WH - 21, 22, 4); g.fillStyle = '#e9e0cb'; g.fillRect(mx - 10, WH - 25, 22, 4); }
    if (need >= 4) { g.fillStyle = '#2b3145'; g.beginPath(); g.roundRect(mx - 16, WH - 45, 32, 24, 3); g.fill(); g.fillRect(mx - 3, WH - 23, 6, 7); g.fillStyle = '#46506e'; g.fillRect(mx - 12, WH - 41, 24, 16); }
    if (need >= 5 && !leave) { g.fillStyle = '#c0392f'; const hx = WW / 2 + p.side * 8; g.fillRect(hx - 13, 19, 26, 5); g.fillStyle = '#fff'; E(g, hx, 21.5, 2.6, 2.6); }
  }
  /** need の数だけの点。まわりが帰るたびに、黄色くなる。 */
  function dots(g, need, have) {
    const w = Math.min(17, 82 / need), x = WW / 2 - ((need - 1) * w) / 2;
    g.fillStyle = 'rgba(29,34,51,.86)'; g.beginPath(); g.roundRect(x - 11, WH - 18, (need - 1) * w + 22, 19, 9.5); g.fill();
    for (let i = 0; i < need; i++) { g.fillStyle = i < have ? '#ffd52e' : '#7f89a6'; E(g, x + i * w, WH - 8.5, 6, 6); }
  }

  /** 道を歩く人。(0,0) は足もと、身長 74。 */
  function walker(g, p, step, dir, stop) {
    const s = stop ? 0 : Math.sin(step), lift = stop ? 0 : Math.abs(Math.cos(step)) * 1.8;
    g.save(); g.scale(dir * 0.92, 0.92); g.lineCap = 'round'; g.strokeStyle = '#232a3e'; g.lineWidth = 6.5;
    g.beginPath(); g.moveTo(-1, -27); g.lineTo(s * 9 - 1, -2 - Math.max(0, -Math.cos(step)) * 4); g.moveTo(1, -27); g.lineTo(-s * 9 + 1, -2 - Math.max(0, Math.cos(step)) * 4); g.stroke();
    g.translate(0, -lift); g.fillStyle = p.coat; g.beginPath(); g.moveTo(-12, -20); g.quadraticCurveTo(-12, -52, -4, -53); g.lineTo(5, -53); g.quadraticCurveTo(12, -50, 13, -20); g.fill();
    g.strokeStyle = p.coat; g.lineWidth = 6; g.beginPath(); g.moveTo(-2, -45); g.lineTo(-2 - s * 9, -27); g.stroke(); g.save(); g.translate(-2 - s * 9, -14); g.scale(0.62, 0.62); bag(g, 0, 0); g.restore();
    g.fillStyle = p.suit; g.beginPath(); g.roundRect(-6, -57, 14, 6, 3); g.fill();
    g.save(); g.translate(1, -54); g.scale(0.72, 0.72); head(g, p, 0.9, false); if (p.hat) { g.fillStyle = p.suit; g.beginPath(); g.arc(0, -22, 14.5, Math.PI, 0); g.fill(); g.fillRect(-15, -24, 30, 5); E(g, 0, -37, 4, 4); } g.restore(); g.restore();
  }
  /** 屋台で、むこうを向いてすわる人。(0,0) はいす。 */
  function guest(g, p, t) {
    const lean = Math.sin(t * 1.1 + p.t) * 1.2; g.fillStyle = '#5a3a28'; g.fillRect(-9, -5, 18, 5); g.fillRect(-7, 0, 3, 17); g.fillRect(4, 0, 3, 17);
    g.fillStyle = p.coat; g.beginPath(); g.moveTo(-13, -3); g.quadraticCurveTo(-14, -31, -4, -33); g.lineTo(4, -33); g.quadraticCurveTo(14, -31, 13, -3); g.fill();
    g.fillStyle = p.suit; g.fillRect(-7, -36, 14, 5); g.save(); g.translate(lean, 0); g.fillStyle = p.style === 3 ? p.skin : p.hair; E(g, 0, -44, 9.4, 10); if (p.style === 3) { g.fillStyle = p.hair; g.fillRect(-9.4, -44, 18.8, 5); } if (p.style === 6) E(g, 0, -56, 5, 5); if (p.style === 2) g.fillRect(-9.4, -44, 18.8, 13); g.restore();
  }
  root.OSAKI_ART = { cellOf, peopleOf, room, worker, dots, walker, guest, WW, WH, CW, CH, X0, Y0, INK };
})(globalThis);
