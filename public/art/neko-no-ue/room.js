/* ねこのいる部屋。空の色は、いまの時刻（日本時間）から */
(() => {
  'use strict';
  const { mixc, css } = globalThis.NEKO_CAT;
  // 時, 空の上, 空の下, 部屋にかける色, 夜の深さ
  const DAY = [
    [0, [22, 30, 66], [46, 58, 104], [126, 136, 182], 1], [5, [28, 38, 80], [74, 76, 122], [132, 140, 182], 1], [6.4, [92, 112, 164], [244, 178, 148], [218, 184, 190], 0.5],
    [7.8, [128, 184, 220], [246, 232, 206], [255, 246, 236], 0], [11, [122, 188, 226], [222, 238, 238], [255, 255, 252], 0], [15, [130, 182, 214], [250, 234, 204], [255, 250, 238], 0],
    [16.6, [104, 128, 180], [248, 168, 110], [246, 196, 160], 0.45], [17.6, [52, 60, 112], [176, 104, 118], [164, 144, 176], 0.9], [19, [24, 32, 70], [58, 62, 108], [130, 139, 184], 1], [24, [22, 30, 66], [46, 58, 104], [126, 136, 182], 1],
  ];
  function lightAt(hour) {
    let i = 0; while (i < DAY.length - 2 && hour >= DAY[i + 1][0]) i++;
    const a = DAY[i], b = DAY[i + 1], t = (hour - a[0]) / (b[0] - a[0]);
    return { top: mixc(a[1], b[1], t), low: mixc(a[2], b[2], t), tint: mixc(a[3], b[3], t), night: a[4] + (b[4] - a[4]) * t };
  }
  /** 動かない所をぜんぶ1枚に */
  function paint(g, W, H, L, hour, r, date) {
    let moon = null;
    const un = (c) => c.map((v, i) => Math.min(255, (v / L.tint[i]) * 255)); // あとで部屋の色をかけても、空の色が残るように
    let q = g.createLinearGradient(0, 0, 0, 620); q.addColorStop(0, css(un(L.top))); q.addColorStop(1, css(un(L.low))); g.fillStyle = q; g.fillRect(0, 0, W, 760);
    if (L.night > 0.6) {
      g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.beginPath(); g.arc(r() * W, r() * 480, 0.8 + r() * 1.5, 0, 7); g.fill(); } g.globalAlpha = 1;
      const age = (((date / 86400000 - 10962.76) % 29.5306) + 29.5306) % 29.5306, way = (((hour - 17.6 + 24) % 24) / 13), mx = 120 + way * 660, my = 345 - Math.sin(way * Math.PI) * 125; // 月のみちかけは本物
      if (way < 1 && age > 2 && age < 27.5) moon = { x: mx, y: my, age };
    } else {
      g.fillStyle = 'rgba(255,255,255,.72)'; for (let i = 0; i < 4; i++) { const x = r() * W, y = 90 + r() * 260, k = 0.7 + r() * 0.8; g.beginPath(); for (const [a, b, c] of [[-46, 6, 20], [-20, -8, 28], [14, -4, 24], [42, 7, 17]]) { g.moveTo(x + a * k, y + b * k); g.arc(x + a * k, y + b * k, c * k, 0, 7); } g.rect(x - 48 * k, y + 4 * k, 92 * k, 20 * k); g.fill(); }
    }
    // 庭のむこう
    for (const [y, c, a] of [[560, [112, 138, 140], 46], [640, [84, 110, 96], 34]]) { g.fillStyle = css(c); g.beginPath(); g.moveTo(0, 900); const s = r() * 9; for (let x = 0; x <= W; x += 14) g.lineTo(x, y - Math.sin(x * 0.008 + s) * a - Math.sin(x * 0.021 + s * 2) * a * 0.4 - (y > 600 ? Math.abs(Math.sin(x * 0.09 + s)) * 16 : 0)); g.lineTo(W, 900); g.fill(); }
    // ガラス戸
    const wood = '#8a5d3d', dark = '#5c3a28';
    const bar = (x, y, w, h) => { g.fillStyle = dark; g.fillRect(x + 4, y + 4, w, h); g.fillStyle = wood; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,220,170,.25)'; g.fillRect(x, y, w > h ? w : 3, w > h ? 3 : h); };
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(90, 60); g.lineTo(220, 60); g.lineTo(60, 520); g.lineTo(-70, 520); g.fill(); g.beginPath(); g.moveTo(640, 60); g.lineTo(700, 60); g.lineTo(520, 560); g.lineTo(460, 560); g.fill();
    bar(438, 40, 26, 800); bar(0, 420, W, 13); bar(-8, 40, 26, 800); bar(882, 40, 26, 800); bar(0, 0, W, 48); bar(0, 720, W, 130);
    // たたみ
    q = g.createLinearGradient(0, 840, 0, H); q.addColorStop(0, '#b9b27e'); q.addColorStop(1, '#d9cf9c'); g.fillStyle = q; g.fillRect(0, 840, W, H);
    g.lineWidth = 1; for (let y = 844; y < H; y += 5) { g.strokeStyle = `rgba(110,100,50,${0.12 + r() * 0.16})`; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#3f5148'; g.beginPath(); g.moveTo(700, 840); g.lineTo(726, 840); g.lineTo(886, H); g.lineTo(830, H); g.fill();
    g.fillStyle = 'rgba(40,20,20,.35)'; g.fillRect(0, 840, W, 9);
    // ざぶとん
    const pad = (dy, c, e) => { g.beginPath(); g.moveTo(14, 1000 + dy); g.quadraticCurveTo(26, 930 + dy, 130, 944 + dy); g.quadraticCurveTo(450, 914 + dy, 770, 944 + dy); g.quadraticCurveTo(874, 930 + dy, 886, 1000 + dy); g.quadraticCurveTo(900, 1086 + dy, 790, 1088 + dy); g.quadraticCurveTo(450, 1116 + dy, 110, 1088 + dy); g.quadraticCurveTo(0, 1086 + dy, 14, 1000 + dy); g.fillStyle = c; g.fill(); if (e) { g.save(); g.clip(); e(); g.restore(); } };
    g.save(); g.filter = 'blur(10px)'; pad(34, 'rgba(60,40,20,.5)'); g.restore();
    pad(20, '#6f2432'); pad(0, '#a83a48', () => {
      g.strokeStyle = 'rgba(255,214,170,.42)'; g.lineWidth = 3; g.fillStyle = 'rgba(255,214,170,.3)';
      for (let j = 0; j < 6; j++) for (let i = 0; i < 16; i++) { const x = i * 62 + (j % 2) * 31 - 10, y = 940 + j * 32; for (const k of [30, 19, 8]) { g.beginPath(); g.ellipse(x, y + 10, k, k * 0.62, 0, Math.PI, 0); g.stroke(); } }
      const s = g.createLinearGradient(0, 940, 0, 1110); s.addColorStop(0, 'rgba(60,0,20,.45)'); s.addColorStop(0.5, 'rgba(60,0,20,0)'); s.addColorStop(1, 'rgba(60,0,20,.35)'); g.fillStyle = s; g.fillRect(0, 900, W, 260);
    });
    for (const [x, y, d] of [[30, 1076, -1], [870, 1076, 1]]) { g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.strokeStyle = i % 2 ? '#f0c75a' : '#cf9a35'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * i * 1.6, y + 20, x + d * (i * 3.4 - 12), y + 40 + r() * 8); g.stroke(); } }
    return moon;
  }
  /** 月は自分で光るので、部屋の色をかけたあとに描く */
  function drawMoon(g, { x, y, age }, sky) {
    const p = Math.cos((age / 29.53) * Math.PI * 2), grow = age < 14.77, R = 34;
    let q = g.createRadialGradient(x, y, 20, x, y, 110); q.addColorStop(0, 'rgba(255,240,190,.3)'); q.addColorStop(1, 'rgba(255,240,190,0)');
    g.save(); g.beginPath(); for (const [a, b] of [[18, 438], [464, 882]]) g.rect(a, 48, b - a, 372); g.clip();
    g.fillStyle = q; g.fillRect(x - 110, y - 110, 220, 220); g.fillStyle = '#fff3cd'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    g.fillStyle = 'rgba(196,176,120,.35)'; for (const [a, b, c] of [[-10, -8, 9], [8, 6, 11], [-6, 14, 5]]) { g.beginPath(); g.arc(x + a, y + b, c, 0, 7); g.fill(); }
    g.beginPath(); g.arc(x, y, R + 1, 0, 7); g.clip(); g.fillStyle = css(sky, 0.94);
    if (Math.abs(age - 14.77) > 1.2) { g.beginPath(); if (grow) { g.arc(x, y, R + 1, Math.PI / 2, Math.PI * 1.5); g.ellipse(x, y, (R + 1) * Math.abs(p), R + 1, 0, Math.PI * 1.5, Math.PI / 2, p > 0 ? false : true); } else { g.arc(x, y, R + 1, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, (R + 1) * Math.abs(p), R + 1, 0, Math.PI / 2, -Math.PI / 2, p > 0 ? false : true); } g.fill(); }
    g.restore();
  }
  globalThis.NEKO_ROOM = { lightAt, paint, drawMoon };
})();
