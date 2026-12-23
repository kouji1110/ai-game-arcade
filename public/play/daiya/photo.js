// ダイヤ: その人の走りを、時刻表の1本の線にする。横がかかった時間、縦が問題。
// 結果の画面と、送る絵（1280×800）に使う。問題の答え（発車の時刻）は、どこにも出さない。
window.DaiyaRun = (function () {
  'use strict';
  const K = window.DaiyaKit;
  const FONT = (px) => '900 ' + px + "px Dia, 'Hiragino Sans', 'Noto Sans JP', sans-serif";
  const STEPS = [5, 10, 20, 30, 60, 120, 180, 300, 600, 1200, 1800, 3600];

  /** stops = [{ name, r: { m, h, t } }]（終わった順）。from は出発の駅の名前。紙ぜんぶに目もりを引き、box の中に線を描く。z は字と線の大きさ */
  function paint(c, PW, PH, box, from, stops, z, u) {
    const { w: W, h: H } = box;
    const at = [0];
    stops.forEach((s) => at.push(at[at.length - 1] + Math.max(1, s.r.t)));
    const total = at[at.length - 1];
    const x0 = 78 * z;
    const y0 = 74 * z;
    const px = (W - x0 - 96 * z) / total;
    const step = STEPS.find((s) => s * px >= 66 * z) || 7200;
    const gap = (H - y0 - 62 * z) / stops.length;
    const P = at.map((t, i) => [x0 + t * px, y0 + i * gap]);
    c.fillStyle = '#1c46c8';
    c.fillRect(0, 0, PW, PH);
    c.save();
    c.translate(box.x, box.y);
    const [L, R, T, B] = [-box.x, PW - box.x, -box.y, PH - box.y];
    const line = (x1, y1, x2, y2, color, w) => {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    };
    const write = (s, x, y, size, color, align) => {
      c.font = FONT(size);
      c.textAlign = align || 'left';
      c.fillStyle = color;
      c.fillText(s, x, y);
    };
    const fine = (step * px) / 5;
    for (let n = Math.ceil((L - x0) / fine); x0 + n * fine < R; n++) line(x0 + n * fine, T, x0 + n * fine, B, '#3a60d8', n % 5 ? 1 : 3);
    for (let n = Math.ceil((T - y0) / gap); y0 + n * gap < B; n++) line(L, y0 + n * gap, R, y0 + n * gap, '#5f80e8', 1.6);
    for (let n = 0; x0 + n * step * px < W - 30 * z; n++) write(K.fmtClock(n * step), x0 + n * step * px + 5 * z, 20 * z, 15 * z, '#cfdbff');
    // 細い線で紙の外から来て、太く走り、また外へ
    const far = (a, b) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [b[0] + ((b[0] - a[0]) / d) * 3000, b[1] + ((b[1] - a[1]) / d) * 3000];
    };
    const n = P.length;
    line(...P[0], ...far(P[1], P[0]), '#fff', 2.4 * z);
    line(...P[n - 1], ...far(P[n - 2], P[n - 1]), '#fff', 2.4 * z);
    c.save();
    c.beginPath();
    c.rect(L, T, PW, box.y + y0 + (P[n - 1][1] - y0) * u + 12 * z);
    c.clip();
    c.strokeStyle = '#fff';
    c.lineWidth = 24 * z;
    c.lineJoin = 'miter';
    c.beginPath();
    P.forEach((p) => c.lineTo(...p));
    c.stroke();
    c.restore();
    write(from, 10 * z, y0 + 6 * z, 17 * z, '#fff');
    stops.forEach((s, i) => {
      const [x, y] = P[i + 1];
      if (u < (i + 1) / stops.length - 0.01) return;
      write(s.name, 10 * z, y + 6 * z, 17 * z, '#fff');
      c.fillStyle = '#ffe500';
      c.beginPath();
      c.arc(x, y, 8 * z, 0, 7);
      c.fill();
      // かかった時間は、線のあいている側に
      const mark = K.MARKS[K.markOf(s.r)];
      c.lineWidth = 7 * z;
      c.strokeStyle = '#1c46c8';
      c.lineJoin = 'round';
      c.font = FONT(30 * z);
      const word = K.fmtClock(s.r.t) + ' ' + mark;
      const right = x + 26 * z + c.measureText(word).width < R - 8;
      const tx = x + (right ? 26 : -26) * z;
      const ty = y - (right ? 8 : -30) * z;
      c.textAlign = right ? 'left' : 'right';
      c.strokeText(word, tx, ty);
      write(word, tx, ty, 30 * z, '#fff', right ? 'left' : 'right');
    });
    // 走っていく赤い電車
    const a = P[n - 2];
    const b = P[n - 1];
    const seg = u * stops.length;
    const k = Math.min(stops.length - 1, Math.floor(seg));
    const f = u >= 1 ? 1 : seg - k;
    const ang = Math.atan2(P[k + 1][1] - P[k][1], P[k + 1][0] - P[k][0]);
    const lead = u >= 1 ? 46 * z : 0;
    const end = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const cx = P[k][0] + (P[k + 1][0] - P[k][0]) * f + Math.cos(end) * lead;
    const cy = P[k][1] + (P[k + 1][1] - P[k][1]) * f + Math.sin(end) * lead;
    c.save();
    c.translate(cx, cy);
    c.rotate(ang);
    c.scale(z, z);
    c.fillStyle = '#ff4a2b';
    c.strokeStyle = '#fff';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(-30, -13, 60, 26, 6);
    c.stroke();
    c.fill();
    c.fillStyle = '#1c46c8';
    for (const x of [-22, -9, 4]) c.fillRect(x, -6, 9, 9);
    c.beginPath();
    c.moveTo(18, -6);
    c.lineTo(24, -6);
    c.lineTo(27, 3);
    c.lineTo(18, 3);
    c.fill();
    c.restore();
    c.restore();
  }

  /** 画面の canvas に、線が走っていくように描く。area は線をおく所 */
  function play(canvas, area, from, stops) {
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = Math.min(3, window.devicePixelRatio || 1);
    const t0 = performance.now() + 250;
    const frame = (now) => {
      if (!canvas.isConnected) return;
      const [pw, ph] = [canvas.clientWidth, canvas.clientHeight];
      const q = area.getBoundingClientRect();
      const o = canvas.getBoundingClientRect();
      const box = { x: q.left - o.left, y: q.top - o.top, w: q.width, h: q.height };
      const [w, h] = [Math.round(pw * r), Math.round(ph * r)];
      const u = calm ? 1 : Math.max(0, Math.min(1, (now - t0) / 1500));
      if (w > 0 && h > 0) {
        if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
        const c = canvas.getContext('2d');
        c.setTransform(r, 0, 0, r, 0, 0);
        paint(c, pw, ph, box, from, stops, Math.max(0.87, Math.min(1.6, box.h / 380, box.w / 420)), u);
      }
      if (u < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    const redraw = () => (canvas.isConnected ? requestAnimationFrame(frame) : window.removeEventListener('resize', redraw));
    window.addEventListener('resize', redraw);
    if (document.fonts) document.fonts.ready.then(redraw);
  }

  /** 送る絵。描けなくても、文だけは送る */
  function picture(from, stops) {
    try {
      const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
      paint(cv.getContext('2d'), 1280, 800, { x: 0, y: 0, w: 1280, h: 800 }, from, stops, 1.8, 1);
      return cv.toDataURL('image/jpeg', 0.88);
    } catch (e) {
      return undefined;
    }
  }
  return { play, picture };
})();
