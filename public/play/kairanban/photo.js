// 回覧板: 送る絵（1280×800）。どんどん遊ぶは、1本の線でかけた町に、済の判。
// 今日の3町内は、だれでも同じ町なので、道は見せない（家だけの町と、かかった時間）。
(function (root) {
  'use strict';
  const B = root.KairanBoard;
  const GREEN = '#8fd07f';
  const INK = '#1b1d18';
  const RED = '#d2331f';
  const FONT = 'Sen, "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';

  function sheet() {
    const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const c = cv.getContext('2d');
    c.fillStyle = GREEN;
    c.fillRect(0, 0, 1280, 800);
    c.lineCap = c.lineJoin = 'round';
    return [cv, c];
  }
  function write(c, t, x, y, size, color, align) {
    c.font = size + 'px ' + FONT;
    c.textAlign = align || 'left';
    c.fillStyle = c.strokeStyle = color || INK;
    c.lineWidth = size * 0.055;
    c.strokeText(t, x, y);
    c.fillText(t, x, y);
  }
  /** 町。line があれば、その1本の線も */
  function lay(c, t, x, y, k) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    for (const h of t.houses) {
      c.save();
      c.translate(h.x + 5, h.y + 6);
      c.fillStyle = '#ffffff';
      c.fill(new Path2D(h.d));
      c.restore();
      if (t.line) continue;
      c.save();
      c.translate(h.x, h.y);
      c.strokeStyle = INK;
      c.lineWidth = 7;
      c.stroke(new Path2D(h.d));
      c.restore();
    }
    if (t.line) {
      c.strokeStyle = INK;
      c.lineWidth = 14;
      c.stroke(new Path2D(t.line));
    }
    c.fillStyle = INK;
    for (const h of t.houses) {
      c.beginPath();
      c.arc(h.x, h.y + 6, 5.5, 0, 7);
      c.fill();
    }
    c.restore();
  }
  function stamp(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.17);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(0, 0, r * 1.19, 0, 7);
    c.fill();
    c.strokeStyle = RED;
    c.lineWidth = r * 0.17;
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.stroke();
    c.font = '900 ' + r * 1.22 + 'px Han, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = RED;
    c.fillText('済', 0, r * 0.44);
    c.restore();
  }

  /** 解いた町: 自分の通った1本の線 */
  function ofTown(p, path, words) {
    const [cv, c] = sheet();
    const t = B.town(p, path);
    const k = Math.min(700 / t.w, 740 / t.h);
    lay(c, t, 1240 - t.w * k, 400 - (t.h * k) / 2, k);
    stamp(c, 262, 250, 150);
    words.forEach((w, i) => write(c, w, 60, 560 + i * 96, i ? 62 : 84));
    return cv.toDataURL('image/jpeg', 0.88);
  }
  /** 今日の3町内: 道のない町を3つと、済の判と、時間 */
  function ofDay(towns, times, total) {
    const [cv, c] = sheet();
    towns.forEach((p, i) => {
      const t = B.town(p);
      const x = 60 + i * 400;
      const k = Math.min(330 / t.w, 440 / t.h);
      lay(c, t, x + (330 - t.w * k) / 2, 40 + (440 - t.h * k) / 2, k);
      stamp(c, x + 250, 400, 74);
      write(c, i + 1 + '丁目', x, 566, 46);
      write(c, times[i], x + 330, 566, 46, INK, 'right');
    });
    c.fillStyle = INK;
    c.fillRect(60, 606, 1130, 8);
    write(c, 'ぜんぶで', 60, 736, 64);
    write(c, total, 1190, 744, 112, INK, 'right');
    return cv.toDataURL('image/jpeg', 0.88);
  }
  root.KairanPhoto = { ofTown, ofDay };
})(typeof globalThis !== 'undefined' ? globalThis : this);
