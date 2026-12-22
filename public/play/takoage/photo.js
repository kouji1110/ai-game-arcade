/*
 * 送る絵（1280×800）。今回の3日間を、同じ田んぼに3列で並べる。
 * 線は凧がほんとうに通った道（左から右へ時間、上ほど高い）。
 * 日暮れまで持った日は凧が空に、切れた日は飛んでいき、落ちた日はカラスが乗る。
 * ゲームの描く関数をそのまま使うので、本体の ctx・tail・crow を一時的に差しかえる。
 */
'use strict';

function takoagePhoto() {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const keep = { ctx, tail, crow };
  try {
    ctx = cv.getContext('2d');
    takoageScene();
    return cv.toDataURL('image/jpeg', 0.85);
  } finally {
    ctx = keep.ctx;
    tail = keep.tail;
    crow = keep.crow;
  }
}

function takoageScene() {
  const lost = dayOutcome.filter((o) => o !== 'dusk').length;
  const d = [0.15, 0.4, 0.65, 0.95][lost]; // 多くなくすほど、日が暮れる
  ctx.save();
  ctx.setTransform(1.6, 0, 0, 1.6, 0, -160);
  drawSky(d);
  drawMountains(d);
  drawGround(d);
  crow = { x: 0, y: 0, gone: true, vx: 0, t: 0 };
  drawFarmhouse(d);
  drawPole(d);
  drawHasa(d);
  drawStubble(d);
  drawPines(d);
  ctx.restore();

  const ink = d > 0.6 ? '#fbf3df' : '#26304d';
  const yAlt = (a) => 572 - a * 4.1;
  for (let i = 0; i < 3; i++) {
    const tr = tracks[i];
    const out = dayOutcome[i];
    const x0 = 24 + i * 420;
    const foot = 738;
    const at = ([t, a]) => [x0 + 74 + (t / DAY_LEN) * 270, yAlt(a)];
    const pts = tr.map(at);
    const [ex, ey] = pts[pts.length - 1];
    const hand = [x0 + 56, foot - 80];

    // 通り道
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, n) => (n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.strokeStyle = 'rgba(40,40,60,0.35)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 5;
    ctx.stroke();

    if (out === 'dusk') {
      const k = { x: Math.min(ex, 1220), y: ey, rot: 0.22 };
      drawString({ x: hand[0], y: hand[1] }, { x: k.x, y: k.y + 8 }, 0.55, 0);
      photoKite(k, 1.5);
    } else if (out === 'snap') {
      // 切れたところ
      ctx.strokeStyle = '#d0301f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (const a of [-2.6, -1.7, 0.5, 1.4, 2.4]) {
        ctx.moveTo(ex + Math.cos(a) * 12, ey + Math.sin(a) * 12);
        ctx.lineTo(ex + Math.cos(a) * 27, ey + Math.sin(a) * 27);
      }
      ctx.stroke();
      drawString({ x: hand[0], y: hand[1] }, { x: hand[0] + 70, y: foot - 6 }, 0, 26);
      photoKite({ x: Math.min(ex + 66, x0 + 380, 1230), y: Math.max(150, ey - 88), rot: 0.85 }, 0.9);
    } else {
      // 落ちた凧の上で、カラスが休む
      const k = { x: Math.max(ex, x0 + 190), y: foot - 8, rot: 1.45 };
      drawString({ x: hand[0], y: hand[1] }, { x: k.x - 46, y: k.y }, 0, 24);
      ctx.strokeStyle = '#fffaf0';
      ctx.lineWidth = 5;
      ctx.setLineDash([2, 14]);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo(k.x + 20, ey, k.x, k.y - 90);
      ctx.stroke();
      ctx.setLineDash([]);
      drawKiteShape(k, 1.5);
      ctx.save();
      ctx.translate(k.x + 2, k.y - 58);
      ctx.scale(2.6, 2.6);
      crow = { x: 0, y: 0, gone: false, vx: 0, t: 0 };
      drawCrow(d);
      ctx.restore();
    }

    // 子ども（1日ごと）
    ctx.save();
    ctx.translate(x0 + 46, foot);
    ctx.scale(2, 2);
    ctx.translate(-296, -527);
    const hx = HAND.x;
    const hy = HAND.y;
    drawChild(out === 'dusk' ? 0.6 : 0, false);
    // なくした日は、しょんぼり汗
    if (out !== 'dusk') {
      ctx.fillStyle = '#dff1ff';
      ctx.beginPath();
      ctx.moveTo(hx + 11, hy - 1);
      ctx.quadraticCurveTo(hx + 17, hy + 8, hx + 11, hy + 9);
      ctx.quadraticCurveTo(hx + 5, hy + 8, hx + 11, hy - 1);
      ctx.fill();
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.font = `800 34px ${SERIF}`;
    ctx.fillStyle = '#26304d';
    ctx.fillText(DAYS[i].name, x0 + 46, 786);
  }

  const line = lost === 3 ? '3日とも、帰ってこなかった' : 'いちばん高く ' + Math.round(maxAlt) + 'メートル';
  ctx.textAlign = 'center';
  ctx.font = `800 58px ${SERIF}`;
  ctx.fillStyle = ink;
  ctx.fillText(line, 640, 84);
}

// 尾を風になびかせて、凧を1枚かく
function photoKite(k, sc) {
  tail = [];
  for (let i = 0; i < TAIL_N; i++) {
    tail.push({ x: k.x + i * 3 + Math.sin(i * 0.9) * 9, y: k.y + 30 * sc + i * 11 });
  }
  drawTail(sc);
  drawKiteShape(k, sc);
}
