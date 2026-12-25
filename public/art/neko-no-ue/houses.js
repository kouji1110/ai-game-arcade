/* 家の絵。どれも足もとが (0, 0)。明かりは glow に別に描く（夜に、上から足すため） */
(() => {
  'use strict';
  const INK = '#3a2a24';
  function pen(g, glow) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    const p = {
      g, glow,
      poly(col, pts, line = 2.4) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } },
      box(col, x, y, w, h, line) { p.poly(col, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], line); },
      flat(col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w, h); },
      disc(col, x, y, r, line = 0) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } },
      stroke(col, w, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = col; g.lineWidth = w; g.stroke(); },
      win(x, y, w, h, warm = '#ffd77a') {
        p.box('#7f98a3', x, y, w, h, 1.8); p.flat('#a9c0c6', x + 1, y + 1, w - 2, h * 0.38);
        glow.fillStyle = warm; glow.fillRect(x + 1, y + 1, w - 2, h - 2);
        p.stroke(INK, 1.4, [[x + w / 2, y], [x + w / 2, y + h]]);
      },
      text(col, s, x, y, size) { g.fillStyle = col; g.font = `800 ${size}px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); },
      tiles(col, x0, x1, y0, y1, n) { for (let i = 1; i < n; i++) { const t = i / n; p.stroke(col, 1.4, [[x0 + (x1 - x0) * t, y1], [x0 + (x1 - x0) * (0.5 + (t - 0.5) * 0.72), y0]]); } },
      noren(col, x, y, w, h, n = 3) { for (let i = 0; i < n; i++) p.box(col, x + (w / n) * i, y, w / n - 1, h, 1.4); },
      gable(col, w, y, up, over = 7) { p.poly(col, [[-w / 2 - over, y], [0, y - up], [w / 2 + over, y]]); },
      hip(col, w, y, up, over = 8, dark = 'rgba(40,20,20,.25)') { p.poly(col, [[-w / 2 - over, y], [-w / 2 + over * 1.3, y - up], [w / 2 - over * 1.3, y - up], [w / 2 + over, y]]); p.tiles(dark, -w / 2 - over, w / 2 + over, y - up, y, 9); },
    };
    return p;
  }
  const DRAW = {
    hon(p) {
      p.box('#7d9a6b', -28, -62, 56, 62); p.box('#f1ead9', -32, -74, 64, 15); p.text('#33507a', '本', 0, -66, 14); p.win(-20, -53, 16, 13); p.win(4, -53, 16, 13); p.box('#5b3f2e', -24, -32, 48, 24, 2);
      ['#c8452f', '#f3c23f', '#33608f', '#fffdf4', '#e84f7d', '#2d7d8c', '#f3c23f', '#c8452f', '#fffdf4'].forEach((c, i) => p.flat(c, -21 + i * 4.8, -29 + (i % 3) * 2, 4, 20 - (i % 3) * 2));
    },
    mochi(p) {
      p.box('#f0dfbb', -34, -46, 68, 46); p.hip('#7a5a48', 68, -46, 22); p.box('#fffdf4', -20, -64, 40, 16, 2); p.text('#c8452f', 'もち', 0, -55.5, 13); p.win(-28, -36, 22, 14);
      p.box('#a8683c', 6, -20, 22, 20, 2); p.g.beginPath(); p.g.ellipse(17, -21, 13, 6, 0, 0, 7); p.g.fillStyle = '#fffdf4'; p.g.fill(); p.g.strokeStyle = INK; p.g.lineWidth = 1.8; p.g.stroke();
      p.stroke('#8b5a36', 4, [[4, -48], [20, -30]]); p.box('#c98d4d', 12, -38, 14, 10, 1.8); p.noren('#c8452f', -30, -20, 26, 12);
    },
    aka(p) { p.box('#efe0c4', -30, -42, 60, 42); p.hip('#c8452f', 60, -42, 26); p.win(-22, -31, 17, 15); p.win(5, -31, 17, 15); p.box('#7a4c32', -7, -18, 14, 18, 2); },
    ao(p) { p.box('#f1ead9', -28, -58, 56, 58); p.hip('#33608f', 56, -58, 22); p.win(-19, -48, 15, 14); p.win(5, -48, 15, 14); p.win(-19, -24, 15, 14); p.box('#5a7a55', 6, -21, 13, 21, 2); p.flat('#fff', -26, -30, 52, 2); },
    yagura(p) {
      p.stroke(INK, 5, [[-22, 0], [-9, -84]]); p.stroke(INK, 5, [[22, 0], [9, -84]]);
      for (const y of [-18, -40, -62]) { const w = 22 + y * 0.155; p.stroke('#8b5a36', 3.4, [[-w, y], [w, y]]); p.stroke('#8b5a36', 2.2, [[-w, y], [w - 3, y - 20]]); }
      p.box('#a8683c', -17, -98, 34, 15); p.poly('#c8452f', [[-23, -112], [0, -130], [23, -112]]); p.stroke(INK, 3, [[-13, -98], [-13, -112]]); p.stroke(INK, 3, [[13, -98], [13, -112]]);
      p.disc('#d9a53a', 0, -104, 6, 2);
      p.poly('#e8e4da', [[16, -92], [36, -102], [36, -80]]); p.poly('#e8e4da', [[-16, -92], [-36, -102], [-36, -80]]);
      p.glow.fillStyle = '#ffd77a'; p.glow.fillRect(-12, -111, 24, 12);
    },
    yu(p) {
      p.box('#8c8378', 18, -118, 13, 90); p.flat('#c8452f', 19, -112, 11, 7);
      p.box('#e9d9b8', -42, -40, 84, 40); p.hip('#4d5a63', 84, -40, 24, 7); p.poly('#4d5a63', [[-24, -52], [-19, -70], [0, -80], [19, -70], [24, -52]]); p.poly('#e9d9b8', [[-13, -54], [0, -70], [13, -54]], 1.8);
      p.noren('#2f5f95', -21, -30, 42, 17); p.text('#fff', 'ゆ', 0, -21, 15); p.win(-38, -29, 13, 14); p.win(25, -29, 13, 14); p.flat('#4a342b', -18, -13, 36, 13);
    },
    sakana(p) {
      p.box('#dfe7e4', -34, -52, 68, 52); p.box('#2d7d8c', -38, -66, 76, 19); p.text('#fff', '魚', -20, -56, 16);
      p.poly('#f3c23f', [[4, -56], [20, -63], [27, -57], [33, -62], [33, -51], [27, -55], [20, -50]], 1.6); p.disc(INK, 11, -57, 1.6);
      p.win(-26, -41, 52, 14, '#fff0b5');
      for (let i = 0; i < 6; i++) p.poly(i % 2 ? '#f4f4ef' : '#c8452f', [[-38 + i * 12.7, -47], [-25.3 + i * 12.7, -47], [-25.3 + i * 12.7, -36], [-38 + i * 12.7, -36]], 1.2);
      p.box('#9ed0dc', -30, -17, 60, 12); for (let i = 0; i < 4; i++) p.stroke('#4b6f86', 4, [[-24 + i * 14, -11], [-15 + i * 14, -12]]);
    },
    toufu(p) { p.box('#e3cfa5', -29, -44, 58, 44); p.gable('#5e6b4e', 58, -44, 22); p.box('#fffdf4', -13, -58, 26, 17, 2); p.text(INK, '豆', 0, -49, 13); p.noren('#fffdf4', -23, -36, 34, 13); p.win(-22, -21, 24, 12); p.box('#7a4c32', 10, -26, 14, 26, 2); p.box('#fffdf4', -24, -7, 9, 7, 1.6); p.box('#fffdf4', -13, -7, 9, 7, 1.6); },
    karaoke(p) {
      p.box('#5a3a6e', -26, -82, 52, 82); p.box('#e84f7d', -31, -93, 62, 17); p.text('#fff', 'カラオケ', 0, -84, 13);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) p.win(-20 + c * 23, -70 + r * 18, 17, 11, ['#ff8fc0', '#8fe3ff', '#ffe27a'][(r + c) % 3]);
      p.stroke('#f3c23f', 3, [[31, -70], [31, -40]]); p.disc('#d8d8d8', 31, -72, 6, 2); p.box('#2b1d33', -8, -15, 16, 15, 2);
      p.glow.fillStyle = '#ff9cc4'; p.glow.fillRect(-29, -91, 58, 13);
    },
    danchi(p) {
      p.box('#e6e2d6', -46, -92, 92, 92); p.flat('#cdc7b6', -46, -92, 92, 6); p.text('#5d6a70', '3', 34, -78, 14);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { p.win(-41 + c * 21, -80 + r * 20, 14, 10); p.flat('#b9c3bf', -43 + c * 21, -70 + r * 20, 18, 5); }
      p.flat('#c8452f', -34, -52, 5, 8); p.flat('#33608f', -28, -52, 6, 7); p.flat('#f3c23f', 8, -32, 6, 8); p.box('#7a7a72', -8, -96, 16, 5, 1.6);
    },
    gakkou(p) { p.box('#f0e3c6', -46, -50, 92, 50); p.box('#f0e3c6', -14, -80, 28, 80); p.poly('#c8452f', [[-19, -80], [0, -98], [19, -80]]); p.disc('#fff', 0, -66, 9, 2); p.stroke(INK, 1.8, [[0, -71], [0, -66], [4, -64]]); for (const x of [-40, -27, 17, 30]) { p.win(x, -42, 10, 11); p.win(x, -23, 10, 11); } p.box('#7a4c32', -8, -20, 16, 20, 2); p.stroke(INK, 2, [[42, -50], [42, -84]]); p.poly('#f3c23f', [[42, -84], [58, -79], [42, -73]], 1.6); },
    jinja(p) { p.box('#8f5a3a', -20, -44, 40, 40); p.poly('#4d6a5c', [[-38, -40], [-20, -58], [0, -74], [20, -58], [38, -40]]); p.stroke(INK, 3, [[-7, -76], [5, -88]]); p.stroke(INK, 3, [[7, -76], [-5, -88]]); p.win(-13, -34, 26, 14); p.stroke('#d23b26', 6, [[-29, 0], [-27, -34]]); p.stroke('#d23b26', 6, [[29, 0], [27, -34]]); p.stroke('#d23b26', 7, [[-38, -37], [38, -37]]); p.stroke('#d23b26', 4, [[-29, -26], [29, -26]]); },
    tokoya(p) { p.box('#d9e5df', -27, -48, 54, 48); p.box('#fff', -31, -60, 62, 14); p.text('#33608f', 'とこや', 0, -52, 12); p.win(-20, -38, 25, 20, '#fff0b5'); p.box('#33608f', 9, -30, 13, 30, 2); g3(p, 33, -46); },
    kouban(p) { p.box('#e8e6df', -23, -46, 46, 46); p.box('#5d6a70', -28, -56, 56, 12); p.disc('#e23a2a', 0, -64, 6, 2); p.text('#33507a', '交番', 0, -35, 14); p.box('#7f98a3', -13, -25, 26, 25, 2); p.glow.fillStyle = '#e8f3ff'; p.glow.fillRect(-12, -24, 24, 23); p.glow.fillStyle = '#ff5a48'; p.glow.beginPath(); p.glow.arc(0, -64, 6, 0, 7); p.glow.fill(); },
    inu(p) { p.box('#c98d4d', -25, -40, 50, 40); p.gable('#7d4a2c', 50, -40, 28); p.g.beginPath(); p.g.moveTo(-14, 0); p.g.lineTo(-14, -18); p.g.arc(0, -18, 14, Math.PI, 0); p.g.lineTo(14, 0); p.g.closePath(); p.g.fillStyle = '#41291f'; p.g.fill(); p.disc('#e8b878', 0, -12, 12, 1.8); p.poly('#8a5230', [[-8, -22], [-17, -18], [-15, -4], [-9, -9]], 1.6); p.poly('#8a5230', [[8, -22], [17, -18], [15, -4], [9, -9]], 1.6); p.disc('#fff6e4', 0, -7, 6); p.disc(INK, -4.6, -14, 1.9); p.disc(INK, 4.6, -14, 1.9); p.disc(INK, 0, -9.5, 2.6); p.flat('#e4616a', -2, -5, 4, 5); p.box('#f3ead6', -13, -46, 26, 11, 1.6); p.text(INK, 'ねこ', 0, -40, 10); },
    ramen(p) { p.box('#b8452f', -29, -46, 58, 46); p.box('#fbe9b8', -33, -60, 66, 16); p.text('#b8301e', 'ラーメン', 0, -51, 13); p.noren('#fff', -22, -38, 44, 14, 4); p.win(-22, -22, 21, 12); p.flat('#3c221b', 4, -24, 18, 24); p.disc('#e23a2a', 36, -34, 7, 2); p.stroke(INK, 2, [[30, -46], [36, -46], [36, -41]]); p.glow.fillStyle = '#ff7a50'; p.glow.beginPath(); p.glow.arc(36, -34, 7, 0, 7); p.glow.fill(); },
    byouin(p) { p.box('#f7f5ee', -35, -66, 70, 66); p.box('#f7f5ee', -14, -84, 28, 20); p.flat('#d8402e', -3, -81, 6, 14); p.flat('#d8402e', -7, -77, 14, 6); for (let r = 0; r < 2; r++) for (const x of [-28, -11, 6, 20]) p.win(x, -56 + r * 18, 10, 10, '#e9f6ff'); p.box('#8fb7bd', -9, -17, 18, 17, 2); },
    yuubin(p) { p.box('#f1e6d2', -30, -46, 60, 46); p.box('#c8452f', -34, -58, 68, 14); p.text('#fff', '〒', 0, -50, 14); p.win(-23, -36, 18, 15); p.win(5, -36, 18, 15); p.box('#7a4c32', -8, -18, 16, 18, 2); p.box('#d23b26', 33, -24, 12, 24, 2); p.flat(INK, 35, -19, 8, 2.4); },
  };
  function g3(p, x, y) { p.box('#fff', x - 4, y, 8, 26, 2); for (let i = 0; i < 3; i++) p.stroke(i % 2 ? '#33608f' : '#d23b26', 3, [[x - 3, y + 8 + i * 7], [x + 3, y + 3 + i * 7]]); }
  const BOX = { w: 130, h: 150, foot: 140 };
  function make(id, scale) {
    const sheet = () => { const c = document.createElement('canvas'); c.width = BOX.w * scale; c.height = BOX.h * scale; const g = c.getContext('2d'); g.scale(scale, scale); g.translate(BOX.w / 2, BOX.foot); return [c, g]; };
    const [pic, g] = sheet(), [glow, l] = sheet();
    DRAW[id](pen(g, l));
    return { pic, glow };
  }
  globalThis.NEKO_HOUSES = { make, BOX, INK, ids: Object.keys(DRAW), pen };
})();
