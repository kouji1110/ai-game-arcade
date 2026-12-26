/* 棚と、壁と、窓と、柱時計。 */
(() => {
  'use strict';
  const Y = globalThis.MABUTA_TOYS, { rng, U, L } = globalThis.MABUTA, W = 900, H = 1200;
  const WALLS = ['#7a6a48', '#5f6b52', '#80604a', '#4f5f66', '#7a5a5c'], CLOTH = [['#2f4a6b', '#e6dcc2'], ['#7a2430', '#e8d2a0'], ['#3c5a42', '#eadfc0'], ['#5a3a62', '#e6d6c0']];
  function wood(g, x, y, w, h, base, r) {
    g.fillStyle = base; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let i = 0; i < h * 0.7; i++) { const yy = y + r() * h, a = r() * 6; g.strokeStyle = r() < 0.5 ? 'rgba(20,6,2,.16)' : 'rgba(230,170,110,.08)'; g.lineWidth = 0.8 + r() * 2; g.beginPath(); for (let u = 0; u <= 10; u++) g.lineTo(x + (w * u) / 10, yy + Math.sin(u * 0.8 + a) * 3); g.stroke(); }
    g.restore();
  }
  const WIN = [44, 40, 372, 300], CLOCK = [664, 176, 82];
  const make = (kind, s) => ({
    kind,
    wall: Y.sheet(W, H, 0, 0, s, (g) => {
      const r = rng(61 + kind.wall); g.fillStyle = WALLS[kind.wall]; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,200,.05)' : 'rgba(20,10,0,.08)'; const a = r() * 3; g.save(); g.translate(r() * W, r() * H); g.rotate(a); g.fillRect(0, 0, 3 + r() * 13, 1.4); g.restore(); }
      wood(g, 0, 0, W, 22, '#3a2114', r); wood(g, W - 34, 0, 34, H, '#452a19', r);
    }),
    frame: Y.sheet(W, 380, 0, 0, s, (g) => {
      const r = rng(62), [x, y, w, h] = WIN; for (const a of [[x - 18, y - 18, w + 36, 18], [x - 26, y + h, w + 52, 24], [x - 18, y, 18, h], [x + w, y, 18, h], [x + w / 2 - 6, y, 12, h], [x, y + h * 0.48, w, 9]]) wood(g, ...a, '#4a2c1a', r);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 26, y + h + 24, w + 52, 7);
    }),
    // もう1つの夜の窓は、右の半分が横にあく
    outer: Y.sheet(W, 380, 0, 0, s, (g) => { const r = rng(62), [x, y, w, h] = WIN; for (const a of [[x - 18, y - 18, w + 36, 18], [x - 26, y + h, w + 52, 24], [x - 18, y, 18, h], [x + w, y, 18, h]]) wood(g, ...a, '#4a2c1a', r); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 26, y + h + 24, w + 52, 7); }),
    pane: Y.sheet(WIN[2] / 2 + 6, WIN[3], 0, 0, s, (g) => { const r = rng(65), w = WIN[2] / 2 + 6, h = WIN[3]; for (const a of [[0, 0, 12, h], [w - 8, 0, 8, h], [0, h * 0.48, w, 9], [0, 0, w, 5], [0, h - 7, w, 7]]) wood(g, ...a, '#4a2c1a', r); g.fillStyle = 'rgba(190,210,235,.07)'; g.fillRect(12, 5, w - 20, h - 12); g.fillStyle = 'rgba(230,240,250,.10)'; g.fill(new Path2D(`M30 ${h * 0.4}L74 12L96 12L44 ${h * 0.44}Z`)); }),
    boards: Y.sheet(W, H, 0, 0, s, (g) => {
      const r = rng(63);
      wood(g, 0, U - 2, W - 34, 34, '#6b4024', r); g.fillStyle = 'rgba(255,220,170,.22)'; g.fillRect(0, U - 2, W - 34, 4); g.fillStyle = 'rgba(10,2,0,.5)'; g.fillRect(0, U + 28, W - 34, 5);
      const k = g.createLinearGradient(0, U + 32, 0, U + 100); k.addColorStop(0, 'rgba(14,4,2,.55)'); k.addColorStop(1, 'rgba(14,4,2,0)'); g.fillStyle = k; g.fillRect(0, U + 32, W, 70);
    }),
    chest: Y.sheet(W, H, 0, 0, s, (g) => {
      const r = rng(64), [cloth, thread] = CLOTH[kind.cloth];
      wood(g, 0, L - 26, W, 76, '#5a3420', r); g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(0, L - 26, W, 3);
      const p = new Path2D(); p.moveTo(40, L - 24); p.lineTo(860, L - 24); p.lineTo(886, L + 50); for (let i = 0; i <= 12; i++) p.lineTo(886 - ((i * 2 + 1) * 872) / 26, L + (i % 1 ? 50 : 82)), p.lineTo(886 - ((i + 1) * 872) / 13, L + 50); p.closePath();
      wood(g, 0, L + 50, W, H - L - 50, '#4a2818', r);
      g.fillStyle = 'rgba(10,2,0,.4)'; g.save(); g.translate(5, 9); g.fill(p); g.restore(); g.fillStyle = cloth; g.fill(p); g.save(); g.clip(p); // 刺し子
      g.strokeStyle = thread; g.globalAlpha = 0.5; g.lineWidth = 2; g.setLineDash([8, 6]); for (let y = L - 20, i = 0; y < L + 84; y += 17, i++) for (let x = -40; x < W + 40; x += 48) { g.beginPath(); g.arc(x + (i % 2) * 24, y + 24, 24, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } g.setLineDash([]); g.restore();
      for (const x of [8, 460]) { g.strokeStyle = 'rgba(12,3,0,.62)'; g.lineWidth = 5; g.strokeRect(x, L + 100, 430, 120); }
      g.fillStyle = '#1d1512'; g.fill(Y.oval(676, L + 152, 38, 7)); g.strokeStyle = '#2a211c'; g.lineWidth = 7; g.beginPath(); g.arc(676, L + 150, 30, 0.2, Math.PI - 0.2); g.stroke();
    }),
    drops: Array.from({ length: 46 }, (_, i) => { const r = rng(i + 400); return [r(), r(), r(), r()]; }),
  });
  function back(g, room, st, dawn, clock, calm, outside) {
    Y.put(g, room.wall);
    const [x, y, w, h] = WIN, mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * dawn)).join(',')})`;
    const k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, mix([12, 20, 44], [126, 164, 196])); k.addColorStop(0.62, mix([24, 38, 70], [246, 196, 150])); k.addColorStop(1, mix([40, 54, 84], [250, 224, 190])); g.fillStyle = k; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = mix([26, 34, 58], [120, 112, 130]); g.fill(new Path2D(`M${x} ${y + h - 70}L${x + 80} ${y + h - 118}L${x + 160} ${y + h - 74}L${x + 250} ${y + h - 134}L${x + w} ${y + h - 70}V${y + h}H${x}Z`));
    g.fillStyle = mix([150, 166, 196], [252, 244, 236]); g.fill(new Path2D(`M${x} ${y + h - 34}Q${x + w * 0.4} ${y + h - 58} ${x + w} ${y + h - 30}V${y + h}H${x}Z`));
    outside?.();
    if (dawn < 1) for (const [a, b, c, d] of room.drops) { const f = calm ? 0 : clock * (0.05 + c * 0.05); g.fillStyle = `rgba(240,244,250,${(0.5 + d * 0.4) * (1 - dawn)})`; g.fill(Y.oval(x + ((a + Math.sin(f * 9 + d * 6) * 0.02 + 1) % 1) * w, y + ((b + f) % 1) * h, 1.8 + d * 2.4, 1.8 + d * 2.4)); }
    g.restore();
    if (st.sash === undefined) Y.put(g, room.frame);
    else { const half = w / 2; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (const px of [x - 6, x + half - 6 - st.sash * (half - 16)]) { g.save(); g.translate(px, y); Y.put(g, room.pane); g.restore(); } g.restore(); Y.put(g, room.outer); }
    // 時計: 夜の10時から朝の6時半まで
    const [cx, cy, R] = CLOCK, hour = 22 + (st.t / 60) * 8.5; g.save(); g.translate(cx, cy);
    g.fillStyle = 'rgba(20,6,2,.35)'; g.fill(Y.oval(9, 12, R + 12, R + 12)); Y.round(g, Y.oval(0, 0, R + 11, R + 11), '#4a2413', [-R - 11, -R - 11, R * 2 + 22, R * 2 + 22], rng(8), { gloss: 1, grit: 0 }); Y.round(g, Y.oval(0, 0, R - 4, R - 4), '#ecdfc0', [-R, -R, R * 2, R * 2], rng(9), { grit: 0, dark: 0.3 });
    g.fillStyle = Y.SUMI; for (let i = 0; i < 12; i++) { g.save(); g.rotate((i * Math.PI) / 6); g.fillRect(-2 - (i % 3 ? 0 : 1.6), -R + 12, 4 + (i % 3 ? 0 : 3), i % 3 ? 8 : 14); g.restore(); }
    for (const [a, l, t] of [[(hour / 12) * Y.TAU, 40, 9], [(hour % 1) * Y.TAU, 60, 5]]) { g.save(); g.rotate(a); g.beginPath(); g.roundRect(-t / 2, -l, t, l + 10, t / 2); g.fill(); g.restore(); } g.fillStyle = '#b3231f'; g.fill(Y.oval(0, 0, 6, 6)); g.restore();
    Y.put(g, room.chest);
  }
  /** 窓のすぐ外につもった雪。外の人の足もとをかくす */
  function bank(g, dawn) { const [x, y, w, h] = WIN; g.fillStyle = `rgb(${[176, 192, 220].map((v, i) => Math.round(v + ([255, 246, 238][i] - v) * dawn)).join(',')})`; g.fill(new Path2D(`M${x} ${y + h - 14}Q${x + 90} ${y + h - 24} ${x + 190} ${y + h - 13}T${x + w} ${y + h - 16}V${y + h}H${x}Z`)); }
  const board = (g, room) => Y.put(g, room.boards);
  function light(g, w, h, dawn) {
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1 - dawn * 0.8;
    const k = g.createRadialGradient(w * 0.46, h * 0.5, 90, w * 0.48, h * 0.56, h * 0.76); k.addColorStop(0, '#fff1d2'); k.addColorStop(0.5, '#e6b98c'); k.addColorStop(0.8, '#8a6474'); k.addColorStop(1, '#4a3c58'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.restore();
    if (dawn > 0) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = dawn * 0.8; const d = g.createLinearGradient(0, 0, w * 0.8, h); d.addColorStop(0, '#fff0d0'); d.addColorStop(1, '#c08a70'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.restore(); }
  }
  /** 引き出しにはった紙 */
  function sign(g, [a, b]) {
    g.save(); g.translate(236, L + 134); g.rotate(-0.018); g.fillStyle = 'rgba(10,2,0,.4)'; g.fillRect(-202, -46, 412, 108); g.fillStyle = '#f3ead2'; g.fillRect(-208, -52, 412, 108);
    g.fillStyle = Y.SUMI; g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Hiragino Mincho ProN","Yu Mincho","Shippori Mincho","Noto Serif JP",serif';
    g.font = `600 34px ${F}`; g.fillText(a, -2, -22, 390); g.font = `800 ${b.length > 8 ? 37 : 44}px ${F}`; g.fillText(b, -2, 26, 390); g.restore();
  }
  globalThis.MABUTA_ROOM = { make, back, bank, board, light, sign };
})();
