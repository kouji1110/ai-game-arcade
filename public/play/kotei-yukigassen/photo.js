/*
 * 送る絵（1280×800）。勝負がついた校庭を横から見たところ（左が白組、右が赤組）。
 * 足あと、雪玉の当たった跡、アウトになった子の雪の天使、雪だらけの子がそのまま残る。
 * ゲームの drawObstacle / drawKid をそのまま使うので、ctx を一時的に差しかえる。
 */
function yukiPhoto(win) {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const screen = ctx;
  ctx = cv.getContext('2d');
  try {
    ctx.fillStyle = C.snow;
    ctx.fillRect(0, 0, 1280, 800);
    const scale = 1.4;
    const ox = (1280 - ROWS * CELL * scale) / 2;
    const oy = 92;
    // 盤の (x, y) を横向きに：下の列が左に来る
    const side = (x, y) => [ROWS - 1 - y, x];
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    ctx.translate(-BX, -BY);
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const [gx, gy] = side(x, y);
        if ((gx + gy) % 2) {
          ctx.fillStyle = C.snow2;
          ctx.fillRect(px(gx), py(gy), CELL, CELL);
        }
      }
    ctx.strokeStyle = 'rgba(120,135,150,0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(px(4.5), py(0));
    ctx.lineTo(px(4.5), py(COLS));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(128,146,166,0.42)';
    for (const m of steps) {
      const [gx, gy] = side(m.x, m.y);
      ctx.save();
      ctx.translate(px(gx + 0.5), py(gy + 0.5));
      ctx.rotate(Math.atan2(Math.cos(m.a), -Math.sin(m.a)));
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(10 + i * 22, i % 2 ? 6 : -6, 6, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // 雪玉の跡。子どもに当たらなかったぶんは、壁のあった所に散る
    landed.forEach((s, i) => {
      const [gx, gy] = side(s.x, s.y);
      yukiSplat(px(gx + 0.5) + ((i * 13) % 17) - 8, py(gy + 0.5) + 14, s.kid ? 15 : 20, i);
    });
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const [gx, gy] = side(x, y);
        drawObstacle(grid[y][x], gx, gy);
      }
    const kids = units.map((u) => {
      const [gx, gy] = side(u.x, u.y);
      return { ...u, rx: gx, ry: gy, x: gx, photo: true, fade: 1, flash: 0, done: false, out: u.hp <= 0 };
    });
    kids.sort((a, b) => a.ry - b.ry);
    const winners = win ? 0 : 1;
    for (const u of kids) {
      const cx = px(u.rx + 0.5);
      const cy = py(u.ry + 0.5);
      if (u.out) {
        yukiAngel(u, cx, cy);
        continue;
      }
      if (u.team === winners) {
        // ばんざい
        ctx.strokeStyle = u.team === 0 ? C.our : C.their;
        ctx.lineCap = 'round';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy + 2);
        ctx.lineTo(cx - 29, cy - 24);
        ctx.moveTo(cx + 14, cy + 2);
        ctx.lineTo(cx + 29, cy - 24);
        ctx.stroke();
        ctx.fillStyle = '#f1d6bd';
        ctx.beginPath();
        ctx.arc(cx - 31, cy - 27, 6, 0, Math.PI * 2);
        ctx.arc(cx + 31, cy - 27, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      drawKid(u, 0);
      const wet = u.maxHp - u.hp;
      for (let i = 0; i < wet; i++) yukiSplat(cx + (i ? -10 : 7), cy + (i ? -17 : 7), 9, i + 2);
    }
    ctx.restore();

    // 盤の外の松の木
    ctx.save();
    ctx.translate(-BX, -BY);
    for (const [x, y] of [[20, 130], [70, 560], [1130, 250], [1180, 670], [44, 690], [1170, 110]])
      drawObstacle({ t: 'tree', v: (x % 7) / 7 }, x / CELL, y / CELL);
    ctx.restore();
    if (resultDusk) {
      ctx.fillStyle = 'rgba(232,140,90,0.17)';
      ctx.fillRect(0, 0, 1280, 800);
    }
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) {
      ctx.beginPath();
      ctx.arc((i * 397.3) % 1280, (i * 211.7) % 800, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    const out = units.filter((u) => u.team === 0 && u.hp <= 0).length;
    const line = win ? `白組の勝ち！　${round}回目` : out === 3 ? '白組、3人とも雪の上' : resultDusk ? '日が暮れて、赤組の勝ち' : '赤組の勝ち';
    ctx.fillStyle = '#2b2f36';
    ctx.fillRect(0, 0, 1280, 80);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '800 48px ' + FONT;
    ctx.fillText(line, 640, 58);
    return cv.toDataURL('image/jpeg', 0.86);
  } finally {
    ctx = screen;
  }
}

function yukiSplat(x, y, r, seed) {
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#8fa5b8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + seed;
    const d = i % 2 ? r * 0.55 : r * (0.85 + ((i * 7 + seed) % 4) * 0.12);
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** アウトの子は、雪の上に大の字。まわりに天使の形がつく。 */
function yukiAngel(u, cx, cy) {
  const coat = u.team === 0 ? C.our : C.their;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#bccad6';
  for (const s of [-1, 1]) {
    // 羽（腕を動かした跡）とすそ
    ctx.beginPath();
    ctx.moveTo(s * 4, -4);
    ctx.arc(s * 4, -4, 34, s > 0 ? -1.05 : Math.PI - 0.35, s > 0 ? 0.35 : Math.PI + 1.05);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(24, 34);
  ctx.lineTo(-24, 34);
  ctx.fill();
  ctx.strokeStyle = coat;
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-27, -12);
  ctx.lineTo(0, 3);
  ctx.lineTo(27, -12);
  ctx.moveTo(-13, 29);
  ctx.lineTo(0, 10);
  ctx.lineTo(13, 29);
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(0, 7, 13, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  if (u.boss) {
    ctx.fillStyle = '#e8c35a';
    ctx.fillRect(-12, 7, 24, 5);
  }
  ctx.fillStyle = '#f1d6bd';
  ctx.beginPath();
  ctx.arc(0, -17, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3330';
  ctx.beginPath();
  ctx.arc(0, -19, 12, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = u.team === 0 ? C.ourBand : C.theirBand;
  ctx.fillRect(-12, -23, 24, 5);
  // 目を閉じて、空を見ている
  ctx.strokeStyle = '#3a3330';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-5, -15, 2.6, 0.2, Math.PI - 0.2);
  ctx.moveTo(7.6, -14.5);
  ctx.arc(5, -15, 2.6, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
  yukiSplat(cx + 3, cy + 8, 10, 3);
}
