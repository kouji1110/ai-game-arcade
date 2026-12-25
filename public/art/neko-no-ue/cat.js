/* ねこ。毛を1本ずつ、流れの向きに描いておく（体・頭・耳・しっぽは別の紙。動くときは紙を動かす） */
(() => {
  'use strict';
  const RX = 385, RY = 490;
  /** 高さ k の道の、左右 u の所。足もとのまん中が (0, 0) */
  const onBack = (k, u) => {
    const v = Math.min(1, Math.abs(u) / (0.55 + 0.45 * k)), y = RY * k * Math.pow(1 - Math.pow(v, 2.3), 1 / 2.3);
    return { x: u * RX, y: -y, lean: Math.sign(u) * Math.pow(v, 2.2) * 0.34 };
  };
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const COATS = {
    chatora: { base: [226, 146, 72], dark: [181, 92, 34], light: [250, 226, 188], nose: '#d9807a' },
    kijitora: { base: [164, 132, 98], dark: [84, 62, 46], light: [232, 214, 186], nose: '#b8695a' },
    sabatora: { base: [168, 170, 168], dark: [92, 96, 100], light: [238, 236, 228], nose: '#c98484' },
    mike: { base: [247, 238, 220], dark: [222, 208, 184], light: [253, 249, 240], nose: '#e39a94', patch: [[219, 136, 62], [66, 54, 50]] },
    hachiware: { base: [88, 84, 94], dark: [60, 58, 68], light: [248, 244, 234], nose: '#d98f8c' },
    kuro: { base: [86, 78, 88], dark: [58, 52, 62], light: [96, 88, 92], nose: '#4a3a3e' },
    shiro: { base: [246, 240, 228], dark: [224, 214, 196], light: [255, 252, 246], nose: '#eaa6a0' },
  };
  function noiseOf(r) {
    const g = Array.from({ length: 1024 }, () => r()), at = (x, y) => g[((x * 57 + y * 131) % 1024 + 1024) % 1024], s = (t) => t * t * (3 - 2 * t);
    return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  }
  function make(coat, r, scale) {
    const C = COATS[coat], noise = noiseOf(r);
    const striped = coat.endsWith('tora');
    const sheet = (w, h, ox, oy) => { const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const g = c.getContext('2d'); g.scale(scale, scale); g.translate(ox, oy); return { pic: c, g, w, h, ox, oy }; };
    /** outline: 点の列。毛は flow の向き。color は所ごとの色 */
    function fur(s, outline, color, flow, n, len = 15) {
      const { g } = s, path = new Path2D();
      outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath();
      g.save(); g.fillStyle = css(C.base); g.fill(path); g.clip(path);
      for (let y = -s.oy; y < s.h - s.oy; y += 3.5) for (let x = -s.ox; x < s.w - s.ox; x += 3.5) { g.fillStyle = css(color(x + (r() - 0.5) * 9, y + (r() - 0.5) * 9)); g.fillRect(x, y, 4, 4); }
      g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const x = r() * s.w - s.ox, y = r() * s.h - s.oy, a = flow(x, y) + (r() - 0.5) * 0.7, l = len * (0.6 + r() * 0.8), c = color(x, y), t = r();
        g.strokeStyle = css(t < 0.5 ? mixc(c, [255, 246, 226], 0.1 + r() * 0.2) : mixc(c, [50, 26, 20], 0.05 + r() * 0.14), 0.55); g.lineWidth = 1 + r() * 1.4;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.25) * l, y + Math.sin(a + 0.25) * l); g.stroke();
      }
      g.restore();
      // ふちの毛
      for (let i = 0; i < outline.length; i++) {
        const [x0, y0] = outline[i], [x1, y1] = outline[(i + 1) % outline.length], d = Math.hypot(x1 - x0, y1 - y0), k = Math.max(1, Math.round(d / 2.2)), nx = (y1 - y0) / (d || 1), ny = -(x1 - x0) / (d || 1);
        for (let j = 0; j < k; j++) { const t = r(), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(ny, nx) + (r() - 0.5) * 1.1, l = 4 + r() * 7; g.strokeStyle = css(mixc(color(x - nx * 8, y - ny * 8), coat === 'kuro' || coat === 'hachiware' ? [176, 172, 196] : [255, 246, 226], r() * (coat === 'kuro' || coat === 'hachiware' ? 0.75 : 0.18)), 0.8); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - nx * 3, y - ny * 3); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      }
      return path;
    }
    const shade = (s, path, paint) => { s.g.save(); s.g.clip(path); s.g.globalCompositeOperation = 'multiply'; paint(s.g); s.g.restore(); };
    const patchAt = (x, y, f = 1) => { const a = noise(x * 0.0062 * f + 3, y * 0.0062 * f + 9), b = noise(x * 0.0055 * f + 40, y * 0.0055 * f + 21); return a > 0.62 ? 1 : b > 0.66 ? 2 : 0; };

    /* 体（頭は左、もも は右） */
    const body = sheet(900, 620, 450, 560), line = [];
    for (let i = 0; i <= 90; i++) { const u = -1 + (2 * i) / 90, q = onBack(1, u); line.push([q.x, q.y]); }
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; line.push([Math.cos(a) * RX * 1.0, Math.sin(a) * 44]); }
    const bodyColor = (x, y) => {
      const wob = (noise(x * 0.012, y * 0.012) - 0.5) * 46;
      // 道は、しまもようの上を通る
      let road = 0;
      for (const [k, wide] of [[1, 26], [0.77, 17], [0.53, 16]]) { const u = x / RX; if (Math.abs(u) > 0.55 + 0.45 * k) continue; const d = y - onBack(k, u).y - (k === 1 ? 14 : 2); road = Math.max(road, 1 - Math.min(1, Math.abs(d + wob * 0.12) / wide)); }
      road = Math.min(1, road * 2.2);
      if (striped) {
        const v = Math.sin((Math.hypot(x * 0.95, y) + wob) * 0.058), low = Math.min(1, Math.max(0, (y + 90) / 90));
        return mixc(mixc(mixc(C.base, C.dark, Math.max(0, v - 0.35) * 0.85), C.dark, road * 0.92), C.light, low * 0.6);
      }
      if (coat === 'mike') { const p = patchAt(x, y); return mixc(p ? C.patch[p - 1] : C.base, p === 2 ? [110, 92, 84] : [186, 152, 112], road * 0.6); }
      if (coat === 'hachiware') { const low = y > -70 + wob ? 1 : 0; return mixc(low ? C.light : C.base, [120, 112, 112], road * 0.55); }
      if (coat === 'kuro') return mixc(C.base, [128, 112, 110], road * 0.6);
      return mixc(C.base, [206, 188, 158], road * 0.8);
    };
    const bp = fur(body, line, bodyColor, (x) => Math.atan2(260, x * 0.9), 9000, 17);
    shade(body, bp, (g) => {
      let q = g.createRadialGradient(-60, -330, 120, 0, -160, 520); q.addColorStop(0, '#fff'); q.addColorStop(0.62, '#f3ddcc'); q.addColorStop(1, '#a5796f'); g.fillStyle = q; g.fillRect(-450, -560, 900, 620);
      // もも
      g.filter = 'blur(10px)'; g.strokeStyle = 'rgba(120,66,54,.4)'; g.lineWidth = 20; g.beginPath(); g.ellipse(262, -62, 168, 138, -0.12, Math.PI * 0.92, Math.PI * 1.72); g.stroke();
      g.strokeStyle = 'rgba(110,60,50,.5)'; g.lineWidth = 12; g.beginPath(); g.moveTo(96, 6); g.quadraticCurveTo(140, 22, 200, 18); g.stroke(); g.filter = 'none';
    });
    // うしろ足
    const foot = (s, x, y, rx, ry, col, turn = 0) => {
      const pts = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return [x + Math.cos(a) * rx * Math.cos(turn) - Math.sin(a) * ry * Math.sin(turn), y + Math.cos(a) * rx * Math.sin(turn) + Math.sin(a) * ry * Math.cos(turn)]; });
      const p = fur({ ...s, w: rx * 2 + 10, h: ry * 2 + 10, ox: rx + 5 - x, oy: ry + 5 - y }, pts, () => col, () => Math.PI, 160, 9);
      shade(s, p, (g) => { const q = g.createLinearGradient(0, y - ry, 0, y + ry); q.addColorStop(0, '#fff'); q.addColorStop(1, '#c49a8c'); g.fillStyle = q; g.fillRect(x - rx - 9, y - ry - 9, rx * 2 + 18, ry * 2 + 18); g.strokeStyle = 'rgba(80,40,34,.7)'; g.lineWidth = 3; for (const d of [0.25, 0.6]) { g.beginPath(); g.moveTo(x - rx * 0.92, y - ry * 0.1 + d * ry * 0.9 - 6); g.lineTo(x - rx * 0.62, y - ry * 0.15 + d * ry * 0.9 - 6); g.stroke(); } });
    };
    const socks = coat === 'kuro' ? C.base : C.light;
    foot(body, 150, 22, 62, 24, socks);

    /* 頭 */
    const HR = 150, head = sheet(420, 360, 210, 190), hl = Array.from({ length: 80 }, (_, i) => { const a = (i / 80) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 0.9) * HR * 1.14, (s > 0 ? 0.84 : 0.9) * Math.sign(s) * Math.pow(Math.abs(s), 0.92) * HR]; });
    const headColor = (x, y) => {
      const wob = (noise(x * 0.03 + 7, y * 0.03) - 0.5) * 16, muzzle = Math.hypot(x / 74, (y - 56) / 50) + wob * 0.012;
      if (striped) {
        let d = 0; const m = Math.abs(x) + wob * 0.4;
        if (y < -28) for (const c of [0, 30, 62]) d = Math.max(d, 1 - Math.abs(m - c - (y + 130) * 0.06) / (c ? 9 : 7));
        if (m > 92 && y > -30) d = Math.max(d, Math.sin((y + m * 0.25) * 0.125) * 1.4 - 0.35);
        return mixc(mixc(C.base, C.dark, Math.min(1, Math.max(0, d) * 1.7) * 0.9), C.light, muzzle < 1 ? 1 : Math.max(0, 1.25 - muzzle) * 4);
      }
      if (coat === 'mike') return muzzle < 1.05 || Math.abs(x + wob) < 20 + Math.max(0, y) * 0.7 ? C.base : y < 34 + wob * 2 ? C.patch[x > 0 ? 0 : 1] : C.base;
      if (coat === 'hachiware') return y + 62 > Math.abs(x) * 1.05 + wob ? C.light : C.base;
      return muzzle < 1 && coat === 'kuro' ? mixc(C.base, C.light, 0.2) : C.base;
    };
    const hp = fur(head, hl, headColor, (x, y) => Math.atan2(y - 40, x), 3200, 12);
    shade(head, hp, (g) => { const q = g.createRadialGradient(-20, -50, 40, 0, 0, 200); q.addColorStop(0, '#fff'); q.addColorStop(0.6, '#f7e4d6'); q.addColorStop(1, '#ab8076'); g.fillStyle = q; g.fillRect(-210, -190, 420, 360); });
    /* 耳（つけ根が 0,0） */
    const ear = (side) => {
      const s = sheet(150, 160, 75, 125), pts = [];
      const L = [[-56, 22], [-42, -46], [-8 + side * 14, -102], [2 + side * 14, -106], [12 + side * 14, -102], [44, -44], [56, 22]];
      for (let i = 0; i < L.length - 1; i++) for (let t = 0; t < 8; t++) pts.push([L[i][0] + ((L[i + 1][0] - L[i][0]) * t) / 8, L[i][1] + ((L[i + 1][1] - L[i][1]) * t) / 8]);
      const col = coat === 'mike' ? C.patch[side > 0 ? 0 : 1] : striped ? mixc(C.base, C.dark, 0.35) : C.base;
      fur(s, pts, () => col, () => -Math.PI / 2, 420, 13);
      const g = s.g; g.fillStyle = coat === 'kuro' || coat === 'hachiware' ? '#8d6468' : '#e9a99b'; g.beginPath(); g.moveTo(-32, 14); g.quadraticCurveTo(-24, -44, 1 + side * 11, -80); g.quadraticCurveTo(24, -42, 32, 14); g.fill();
      g.lineCap = 'round'; for (let i = 0; i < 34; i++) { const x = -30 + r() * 60; g.strokeStyle = css(mixc(C.light, [255, 255, 255], 0.3), 0.75); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 18); g.quadraticCurveTo(x * 0.8, -10, x * 0.55 + side * 4, -14 - r() * 36); g.stroke(); }
      return s;
    };
    /* 前足 */
    const paws = sheet(300, 90, 150, 45);
    foot(paws, -52, 4, 68, 27, socks); foot(paws, 58, 8, 66, 26, socks);

    /* しっぽ: 道のりの上の丸を重ねて、その場で描く */
    const tailColor = (t) => { if (striped) return Math.sin(t * 34) > 0.1 ? css(C.dark) : css(C.base); if (coat === 'mike') return t > 0.55 ? css(C.patch[0]) : css(C.base); if (coat === 'hachiware') return t > 0.88 ? css(C.light) : css(C.base); return css(C.base); };
    const hairs = Array.from({ length: 420 }, () => [r(), r() * 2 - 1, r(), r()]);
    return { C, coat, body, head, ears: [ear(-1), ear(1)], paws, tailColor, hairs, HR };
  }
  globalThis.NEKO_CAT = { make, onBack, RX, RY, css, mixc };
})();
