/* ろうそくのまわり: 壁、机、皿と、わきに置いた物。影は、火の高さから計算する（ろうそくが短くなると、影はのびる） */
window.TABLE = function (room, { W, H, CX, BASE, R }) {
  const EDGE = 905; // 机のむこうのはし
  const rnd = window.MELT.random(room.seed * 53 + 5);
  const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const [far, f] = sheet();
  const WALLS = [['#c9a57c', '#a67f58'], ['#8aa39a', '#6d877e'], ['#c7b7a0', '#ab9a82'], ['#8f9a78', '#77825f']][room.wall];
  f.fillStyle = WALLS[0]; f.fillRect(0, 0, W, H);
  if (room.wall === 0) { // 板
    for (let x = -30 + rnd() * 40; x < W; x += 118) { f.fillStyle = `rgba(60,30,10,${0.04 + rnd() * 0.12})`; f.fillRect(x, 0, 116, EDGE); f.fillStyle = 'rgba(40,18,6,.5)'; f.fillRect(x + 115, 0, 3, EDGE); for (let i = 0; i < 9; i++) { f.strokeStyle = `rgba(80,44,18,${0.08 + rnd() * 0.12})`; f.lineWidth = 1 + rnd() * 2; const u = x + 8 + rnd() * 100; f.beginPath(); f.moveTo(u, 0); f.bezierCurveTo(u + rnd() * 16 - 8, 300, u + rnd() * 16 - 8, 600, u, EDGE); f.stroke(); } }
  } else if (room.wall === 1) { // 小さい花のかべ紙
    for (let y = 20, k = 0; y < EDGE; y += 74, k++) for (let x = (k % 2) * 48 - 10; x < W; x += 96) { f.fillStyle = 'rgba(240,232,205,.55)'; for (let i = 0; i < 5; i++) { f.beginPath(); f.arc(x + Math.cos(i * 1.257) * 8, y + Math.sin(i * 1.257) * 8, 5, 0, 7); f.fill(); } f.fillStyle = WALLS[1]; f.beginPath(); f.arc(x, y, 4, 0, 7); f.fill(); }
  } else if (room.wall === 2) { // しっくい
    for (let i = 0; i < 900; i++) { f.strokeStyle = `rgba(${rnd() < 0.5 ? '255,250,235' : '90,70,50'},${rnd() * 0.07})`; f.lineWidth = 2 + rnd() * 10; const x = rnd() * W, y = rnd() * EDGE; f.beginPath(); f.moveTo(x, y); f.quadraticCurveTo(x + 40, y - 26 + rnd() * 30, x + 90, y + rnd() * 20); f.stroke(); }
  } else { // たてじま
    for (let x = 0; x < W; x += 58) { f.fillStyle = 'rgba(50,64,40,.24)'; f.fillRect(x, 0, 26, EDGE); f.fillStyle = 'rgba(250,236,220,.2)'; f.fillRect(x + 36, 0, 4, EDGE); }
  }
  // 机
  const wood = f.createLinearGradient(0, EDGE, 0, H); wood.addColorStop(0, '#8a5a34'); wood.addColorStop(1, '#6d4124');
  f.fillStyle = wood; f.fillRect(0, EDGE, W, H - EDGE);
  for (let i = 0; i < 70; i++) { const y = EDGE + 6 + Math.pow(i / 70, 1.5) * (H - EDGE); f.strokeStyle = `rgba(48,22,8,${0.1 + rnd() * 0.24})`; f.lineWidth = 1 + (i / 70) * 2.4; f.beginPath(); f.moveTo(0, y); for (let x = 0; x <= W; x += 90) f.lineTo(x, y + Math.sin(x / 210 + i * 0.4) * (3 + i * 0.12)); f.stroke(); }
  f.fillStyle = 'rgba(255,220,170,.28)'; f.fillRect(0, EDGE, W, 3);

  /* わきの物: 机の上の 1点 (x, y) に立ち、高さ h（ろうそくの半径が1） */
  const side = rnd() < 0.5 ? -1 : 1;
  const THING = { x: CX + side * (218 + rnd() * 40), y: 1062 + rnd() * 34, h: [0.72, 0.5, 1.5, 0.3, 1.0][room.thing] };
  function thing(g, shade) {
    const { x, y } = THING;
    const c = (v) => shade ?? v;
    g.save(); g.translate(x, y);
    const oval = (px, py, a, b, col) => { g.fillStyle = c(col); g.beginPath(); g.ellipse(px, py, a, b, 0, 0, 7); g.fill(); };
    const poly = (p, col) => { g.fillStyle = c(col); g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); };
    if (room.thing === 0) { // みかん
      oval(0, -36, 47, 41, '#e8872a'); if (!shade) { oval(-10, -50, 26, 18, '#f3a24a'); oval(4, -72, 8, 4, '#5c7a3a'); }
    } else if (room.thing === 1) { // マッチ箱と、使ったマッチ
      poly([[-58, -4], [30, 12], [62, -14], [62, -46], [-24, -60], [-58, -38]], '#c23b2c'); if (!shade) { poly([[-58, -38], [30, -22], [62, -46], [-24, -60]], '#ecd9a8'); poly([[-58, -4], [30, 12], [30, -22], [-58, -38]], '#b03226'); poly([[-46, -10], [18, 2], [18, -8], [-46, -20]], '#5a2a1c'); g.strokeStyle = '#ecd9a8'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-70, 30); g.lineTo(26, 40); g.stroke(); oval(-72, 30, 7, 6, '#17100c'); }
    } else if (room.thing === 2) { // 湯のみ
      poly([[-44, -122], [44, -122], [36, 0], [-36, 0]], '#dfe3dc'); oval(0, 0, 36, 10, '#c9cec6'); if (!shade) { poly([[-43, -100], [43, -100], [41, -78], [-41, -78]], '#35527e'); oval(0, -122, 44, 12, '#b9c0b8'); oval(0, -119, 37, 8, '#7a8a3c'); }
    } else if (room.thing === 3) { // めがね
      g.lineWidth = 7; g.strokeStyle = c('#2a1a14'); for (const e of [-34, 34]) { g.beginPath(); g.ellipse(e, -16, 29, 20, 0, 0, 7); g.stroke(); if (!shade) { g.fillStyle = 'rgba(220,235,240,.16)'; g.fill(); } } g.beginPath(); g.moveTo(-6, -20); g.quadraticCurveTo(0, -27, 6, -20); g.moveTo(-62, -20); g.lineTo(-40, -52); g.lineTo(26, -56); g.moveTo(62, -20); g.lineTo(80, -50); g.lineTo(10, -58); g.stroke();
    } else { // 左の長ぐつ（人形のくつ）
      poly([[-22, -104], [22, -104], [21, -36], [22, 0], [-58, 0], [-62, -18], [-52, -34], [-22, -42]], '#d9b02c'); if (!shade) { poly([[-22, -104], [22, -104], [22, -90], [-22, -90]], '#b88c17'); poly([[-60, -8], [22, -8], [22, 0], [-58, 0]], '#4a2c12'); oval(0, -104, 22, 6, '#6d5210'); }
    }
    g.restore();
  }
  const [over, o] = sheet(); // まわりの暗がり
  { const g = o.createRadialGradient(CX, 640, 300, CX, 640, 860); g.addColorStop(0, 'rgba(10,8,18,0)'); g.addColorStop(1, 'rgba(10,8,18,.5)'); o.fillStyle = g; o.fillRect(0, 0, W, H); }

  const [near, ng] = sheet();
  thing(ng);
  const DISH = ['#dcd8cb', '#7d8f9a', '#c08a4a', '#40586e'][room.dish];
  const [still, sg] = sheet(); // 光をかける前の、机の上。ゆっくりしか変わらないので、ときどきだけかく
  let turn = 0;
  function desk(g, fire, WAX, s, M) {
      g.globalCompositeOperation = 'source-over'; g.drawImage(far, 0, 0);
      // 影: 火から物の先へのびる線が、机に当たる所まで
      const cast = (x, y, h, w, dark) => {
        const reach = Math.min(9, h / Math.max(0.12, fire.height - h)), dx = x - CX, dy = (y - BASE) / 0.32, len = Math.hypot(dx, dy) || 1;
        const tip = [x + dx * reach * 0.9, y + (dy * reach * 0.9 + (dy > 0 ? 8 : 0)) * 0.32], nx = -dy / len, ny = (dx / len) * 0.32, big = 1 + reach * 0.8;
        const s1 = g.createLinearGradient(x, y, tip[0], tip[1]); s1.addColorStop(0, `rgba(14,8,14,${dark / 4})`); s1.addColorStop(1, `rgba(14,8,14,${dark * 0.06})`);
        g.save(); g.beginPath(); g.rect(0, EDGE, W, H - EDGE); g.clip(); g.fillStyle = s1;
        // ふちほどうすく: 同じ形を、すこしずつ細くして重ねる
        for (const k of [1.14, 1, 0.86, 0.7, 0.54]) {
          const u = w * k, v = w * big * (k * 1.25 - 0.2);
          g.beginPath(); g.moveTo(x + nx * u, y + ny * u); g.lineTo(tip[0] + nx * v, tip[1] + ny * v); g.quadraticCurveTo(tip[0] + dx * 0.05 * reach, tip[1] + 10, tip[0] - nx * v, tip[1] - ny * v); g.lineTo(x - nx * u, y - ny * u); g.closePath(); g.fill();
        }
        g.restore();
      };
      cast(THING.x, THING.y - 4, THING.h, [44, 52, 36, 58, 34][room.thing], 0.95);
      // 皿
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(10,6,12,.14)'; g.beginPath(); g.ellipse(CX + 6, BASE + 44, 220 + i * 5, 49 + i * 3, 0, 0, 7); g.fill(); }
      const oval = (y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(CX, y, a, b, 0, 0, 7); g.fill(); };
      oval(BASE + 34, 214, 50, '#3a2c28'); oval(BASE + 26, 214, 48, DISH); oval(BASE + 26, 184, 38, 'rgba(20,12,16,.28)'); oval(BASE + 29, 180, 34, DISH);
      // 皿に広がって固まったろう
      g.fillStyle = `rgb(${WAX.map((v) => v * 0.86).join(',')})`; g.beginPath();
      for (let i = 0; i <= M.N; i++) { const a = (i / M.N) * Math.PI * 2, k = s.foot[i % M.N], q = R * (1.06 + Math.min(0.62, k * 1.15)); const x = CX + Math.sin(a) * q, y = BASE + 14 + Math.cos(a) * q * 0.21; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.fill(); g.strokeStyle = 'rgba(255,245,225,.35)'; g.lineWidth = 2.5; g.stroke();
      g.drawImage(near, 0, 0);
  }
  return {
    draw(g, fire, lit, WAX, s, M) {
      if (turn++ % 24 === 0) desk(sg, fire, WAX, s, M);
      // 夜の青い部屋に、火の色をかける
      g.globalCompositeOperation = 'source-over'; g.drawImage(still, 0, 0);
      // 光: 火のまわりは暖かく、遠くは夜の青
      g.globalCompositeOperation = 'multiply';
      const l = g.createRadialGradient(fire.x, fire.y, 0, fire.x, fire.y, 900);
      const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(b[i] + (v - b[i]) * lit)).join(',')})`;
      const night = [34, 44, 72];
      l.addColorStop(0, mix([255, 214, 150], night)); l.addColorStop(0.16, mix([250, 186, 112], night)); l.addColorStop(0.42, mix([176, 106, 62], night)); l.addColorStop(0.75, mix([112, 68, 54], night)); l.addColorStop(1, mix([66, 46, 52], night));
      g.fillStyle = l; g.fillRect(0, 0, W, H);
      // 窓の月明かりが、壁にうすくさす
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = `rgba(70,96,150,${0.05 + 0.2 * (1 - lit)})`;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.beginPath(); const x = 540 + a * 128 - b * 26, y = 130 + b * 172 + a * 18; g.moveTo(x, y); g.lineTo(x + 114, y + 16); g.lineTo(x + 92, y + 172); g.lineTo(x - 22, y + 156); g.closePath(); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    },
    over(g, lit) { g.globalAlpha = 0.6 + 0.4 * lit; g.drawImage(over, 0, 0); g.globalAlpha = 1; },
  };
};
