/*
 * 送る絵（1280×800）。今夜の町を、一丁目から四丁目まで4本の通りにして並べる。
 * 1軒が、おじさんの打った1回ぶん。打ち返せた家は灯りがともり、まちがえた家は
 * 目をさました人が窓からのぞく。まだ行っていない家は暗いまま寝ている。
 * 2人は、今夜たどり着いたところに立っている。
 */
'use strict';

function yomawariPhoto() {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const keep = ctx;
  try {
    ctx = cv.getContext('2d');
    yomawariTown();
    return cv.toDataURL('image/jpeg', 0.85);
  } finally {
    ctx = keep;
  }
}

function yomawariTown() {
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, '#0a0f22');
  sky.addColorStop(1, '#1f2b4c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // 月
  ctx.fillStyle = 'rgba(240,235,214,0.08)';
  yomawariDot(1200, 52, 58);
  ctx.fillStyle = '#ece6cf';
  yomawariDot(1200, 52, 30);
  ctx.fillStyle = '#d9d2b8';
  yomawariDot(1191, 44, 6);
  yomawariDot(1210, 61, 4);

  const done = phrases.filter((p) => p.done).length;
  const heights = [104, 122, 92, 130, 98, 114];
  for (let row = 0; row < 4; row++) {
    const ground = 252 + row * 178;
    ctx.save();
    ctx.translate(0, ground - GROUND);
    ctx.fillStyle = '#c9d3e4';
    ctx.fillRect(0, GROUND, 1280, 16);
    ctx.fillStyle = '#8e9bb6';
    ctx.fillRect(0, GROUND + 16, 1280, 10);
    for (let k = 0; k < 6; k++) {
      const n = row * 6 + k;
      const ph = phrases[n];
      const x = 112 + k * 172;
      const reached = ph && ph.done;
      const ok = reached && !ph.flawed;
      const h = heights[(k + row * 5) % 6];
      const house = { w: 130, h, two: h > 120, wins: [{ lit: false }, { lit: false }], tone: (n * 0.37) % 1, lit: ok, litAt: -9, fence: (n * 5) % 3 === 0 };
      ctx.globalAlpha = reached ? 1 : 0.45; // まだ行っていない家は、夜にしずむ
      drawHouse(house, x, 100);
      ctx.globalAlpha = 1;
      const wy = GROUND - h + (house.two ? 30 : 36);
      const wx = x + (130 - 52) / 3; // drawHouse の左の窓
      if (reached && !ok) yomawariWoken(wx, wy);
      if (!reached) {
        ctx.fillStyle = 'rgba(200,212,240,0.75)';
        ctx.textAlign = 'left';
        ctx.font = `bold 24px ${SERIF}`;
        if ((n + row) % 2 === 0) ctx.fillText('z', x + 104, GROUND - h - 2);
        if ((n + row) % 2 === 0) ctx.fillText('z', x + 122, GROUND - h - 18);
      }
    }
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.floor(Math.max(0, done - 1) / 6) >= row && done > 0 ? '#f0b860' : '#7b86a8';
    ctx.font = `bold 28px ${SERIF}`;
    [...CHO_NAMES[row]].forEach((c, i) => ctx.fillText(c, 44, ground - 82 + i * 32));
  }

  // 2人（たどり着いたところ）。行っていない家の前か、通りの右はし
  const last = Math.max(0, done - 1);
  const row = Math.floor(last / 6);
  const col = last % 6;
  const ground = 252 + row * 178;
  const kidAt = col === 5 ? 1154 : 112 + (col + 1) * 172 + 22;
  ctx.save();
  ctx.translate(kidAt - KID_X * 0.9, ground + 10 - (GROUND + 6) * 0.9);
  ctx.scale(0.9, 0.9);
  drawLantern(KID_X - 34, GROUND - 44, 100);
  drawPerson(KID_X, 0.86, '#3f4f72', 100.2, 9, true, 0);
  drawPerson(KID_X + 66, 1.0, '#6a3027', 100.6, over.cleared ? 0.05 : 9, false, 0);
  ctx.restore();

  // 雪
  ctx.fillStyle = 'rgba(240,244,250,0.7)';
  for (let i = 0; i < 130; i++) yomawariDot((i * 373 + 41) % 1280, (i * 211 + 17) % 800, 1 + (i % 3) * 0.7);

  const line = over.cleared
    ? over.litCount === phrases.length
      ? `町じゅう ${over.litCount}軒に、灯り`
      : `町内一周、灯り ${over.litCount}軒`
    : over.litCount === 0
      ? '提灯が消えて、星だけが見ていた'
      : `${CHO_NAMES[Math.max(0, reachedCho - 1)]}で、提灯が消えた`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#efe6cf';
  ctx.font = `bold 54px ${SERIF}`;
  ctx.fillText(line, 640, 72);
}

function yomawariDot(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// 目をさました人が、窓からこちらを見ている
function yomawariWoken(x, y) {
  ctx.fillStyle = '#9fb4dc';
  ctx.fillRect(x, y, 26, 28);
  ctx.fillStyle = '#1a1f33';
  yomawariDot(x + 13, y + 15, 10);
  ctx.fillRect(x + 2, y + 21, 22, 7);
  ctx.fillStyle = '#f3ecd8';
  yomawariDot(x + 9, y + 14, 2.4);
  yomawariDot(x + 17, y + 14, 2.4);
  ctx.fillStyle = '#b9cbf0';
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${SERIF}`;
  ctx.fillText('?', x + 34, y - 2);
}
