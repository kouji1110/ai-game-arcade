/*
 * 送る絵（1280×800）。左はすくった金魚がぜんぶ入ったおわん、右は舟とやぶれたポイ。
 * 1匹もとれなかった回は、舟の金魚がやぶれ穴から顔を出す。
 * ゲームの drawFish / drawPoi をそのまま使うので、ctx を一時的にこの絵へ向ける。
 */
function poiPhoto() {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const screen = ctx;
  const keep = { x: poi.x, y: poi.y, depth: poi.depth };
  ctx = cv.getContext('2d');
  try {
    // 夜店の台と、ちょうちんの明かり
    ctx.fillStyle = '#231719';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 3;
    for (let y = 70; y < 800; y += 82) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1280, y);
      ctx.stroke();
    }
    photoTub();
    photoBowl(370, 450, 292);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe8a6';
    ctx.font = `800 76px ${SANS}`;
    ctx.fillText(count ? `${count}匹すくった` : '0匹。ポイは一枚。', 370, 108, 660);

    // ポイ。穴はゲームのやぶれ方、ひびもこの回のもの
    const px = 944;
    const py = 370;
    ctx.fillStyle = 'rgba(10,40,60,0.25)';
    ctx.beginPath();
    ctx.arc(px + 16, py + 20, 166, 0, Math.PI * 2);
    ctx.fill();
    Object.assign(poi, { x: 0, y: 0, depth: 0 }); // 舟の外の座標にして、影は上で描いた1つだけにする
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(3.7, 3.7);
    drawPoi();
    ctx.restore();
    if (!count) {
      // やぶれ穴から「こんばんは」
      const peek = { k: KINDS.koaka, kind: 'koaka', phase: 1.2, patchSeed: 0.4 };
      ctx.strokeStyle = 'rgba(235,250,255,0.7)';
      ctx.lineWidth = 4;
      for (const r of [68, 96]) {
        ctx.beginPath();
        ctx.ellipse(px, py - 8, r, r * 0.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawFish(peek, px, py + 4, -Math.PI / 2 + 0.25, 3.6);
      ctx.fillStyle = 'rgba(245,252,255,0.85)';
      for (const [dx, dy, r] of [[50, -88, 11], [74, -122, 7], [58, -148, 5]]) {
        ctx.beginPath();
        ctx.arc(px + dx, py + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return cv.toDataURL('image/jpeg', 0.86);
  } finally {
    ctx = screen;
    Object.assign(poi, keep);
  }
}

/** 右側の舟。まだ泳いでいる金魚たち。0匹の回は、みんなポイを見に来る。 */
function photoTub() {
  const t = { x: 740, y: 40, w: 500, h: 720 };
  ctx.fillStyle = '#3f7fb8';
  roundRect(t.x - 18, t.y - 18, t.w + 36, t.h + 36, 64);
  ctx.fill();
  ctx.fillStyle = '#4f93bb';
  roundRect(t.x, t.y, t.w, t.h, 50);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,245,255,0.14)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    for (let x = t.x + 6; x <= t.x + t.w - 6; x += 16) ctx.lineTo(x, t.y + 46 + i * 78 + Math.sin(x * 0.02 + i * 1.7) * 14);
    ctx.stroke();
  }
  const spots = [
    [830, 120], [1140, 110], [1160, 640], [850, 660], [1010, 700], [805, 560], [1180, 560], [1000, 90],
  ];
  const others = fishes.slice(0, spots.length);
  others.forEach((f, i) => {
    const [x, y] = spots[i];
    // 0匹の回は見物、とれた回は思い思いに
    const a = count ? f.a : Math.atan2(370 - y, 944 - x);
    ctx.fillStyle = 'rgba(15,50,75,0.22)';
    ctx.beginPath();
    ctx.ellipse(x + 12, y + 16, f.k.len * 0.8, f.k.len * 0.26, a, 0, Math.PI * 2);
    ctx.fill();
    drawFish(f, x, y, a, 1.7);
  });
}

/** おわん。すくった数だけ、ぜんぶ入れる（大きいものを先に置いて、ひまわりの種の並びで）。 */
function photoBowl(x, y, r) {
  const disc = (rad, color, dx = 0, dy = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, rad, 0, Math.PI * 2);
    ctx.fill();
  };
  disc(r + 30, 'rgba(0,0,0,0.35)', 16, 22);
  disc(r + 28, '#9e2b24');
  disc(r, '#efe6d6');
  disc(r - 22, '#a9cdd6');
  const n = bowl.length;
  if (!n) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 5;
    for (const rad of [34, 82, 140]) {
      ctx.beginPath();
      ctx.arc(x + 24, y + 10, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    disc(9, '#fff', 24, 10); // しずくが1つ
    return;
  }
  const room = r - 30;
  const s = Math.min(3.1, 6.2 / Math.sqrt(n));
  const list = [...bowl].sort((a, b) => b.k.pts - a.k.pts);
  list.forEach((f, i) => {
    const d = n === 1 ? 0 : (room - 24 * s) * Math.sqrt((i + 0.35) / n);
    const a = i * 2.4;
    drawFish(f, x + Math.cos(a) * d, y + Math.sin(a) * d, a + Math.PI / 2 + Math.sin(i * 7) * 0.4, f.size * s);
  });
}
