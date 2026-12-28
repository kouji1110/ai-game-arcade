// おつりぴったり: 送る絵（1280×800）。ポスターと同じ赤いトレーに、結果の硬貨を置く。
// 今日の5問は、だれでも同じ問題なので、答えやお金の出し方は描かない（ぴったりの数だけ）。
(function (root) {
  'use strict';
  const M = { ag: ['#8f949b', '#f4f5f6', '#b9bec4', '#dfe2e5'], cu: ['#8a431d', '#f2ab78', '#b8632f', '#dc8a55'], au: ['#97751f', '#ffe9a0', '#c9a23c', '#eccb6b'] };
  const FONT = 'Coin, "Hiragino Sans", "Noto Sans JP", sans-serif';

  function tray(c, w, h) {
    c.fillStyle = '#c02a19';
    c.fillRect(0, 0, w, h);
    const dot = (x, y, r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
    for (let y = 0, j = 0; y < h + 20; y += 23, j++)
      for (let x = (j % 2) * 13.2; x < w + 20; x += 26.4) {
        dot(x + 2, y + 3, 7, '#981b0d');
        dot(x, y, 6.6, '#cd3522');
        dot(x - 1.8, y - 2, 2.2, '#e0523c');
      }
  }
  /** 硬貨のくぼみ。 */
  function well(c, x, y, r) {
    c.save();
    c.fillStyle = '#84150a';
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.clip();
    c.strokeStyle = 'rgba(50,4,0,.6)';
    c.lineWidth = r * 0.3;
    c.beginPath();
    c.arc(x + r * 0.09, y + r * 0.17, r * 1.13, 0, 7);
    c.stroke();
    c.restore();
  }
  function coin(c, x, y, r, metal, turn, write) {
    const [d, h, b, l] = M[metal];
    c.fillStyle = 'rgba(60,6,0,.5)';
    c.beginPath();
    c.arc(x + r * 0.04, y + r * 0.07, r, 0, 7);
    c.fill();
    c.fillStyle = d;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.strokeStyle = h;
    c.lineWidth = Math.max(1, r * 0.012);
    for (let a = 0; a < 6.283; a += 5 / Math.max(r, 60)) {
      c.beginPath();
      c.moveTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      c.stroke();
    }
    const g = c.createConicGradient ? c.createConicGradient(turn, x, y) : null;
    if (g) [[0, l], [0.08, h], [0.17, b], [0.32, l], [0.42, h], [0.55, b], [0.68, d], [0.8, b], [0.92, l], [1, l]].forEach((p) => g.addColorStop(...p));
    c.fillStyle = g || l;
    c.beginPath();
    c.arc(x, y, r * 0.95, 0, 7);
    c.fill();
    c.lineWidth = r * 0.016;
    for (const [color, o] of [[d, 0], [h, r * 0.012]]) {
      c.strokeStyle = color;
      c.beginPath();
      c.arc(x + o, y + o, r * 0.86, 0, 7);
      c.stroke();
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const ink = (t, tx, ty, size) => {
      c.font = size + 'px ' + FONT;
      c.fillStyle = h;
      c.fillText(t, tx + size * 0.012, ty + size * 0.018);
      c.fillStyle = '#1d1512';
      c.fillText(t, tx, ty);
    };
    write(ink);
  }

  /**
   * o = { n: ぴったりの数, small: ['レベル', '9'] か null, marks: [0,1,2…] か null }
   */
  /** 「財布ひとつで年を越す」: すんだメモと、残った小銭の枚数。払い方は描かない */
  function memo(o) {
    const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const c = cv.getContext('2d');
    tray(c, 1280, 800);
    c.fillStyle = '#5a0a03';
    c.fillRect(92, 82, 590, 660);
    c.fillStyle = '#fff3df';
    c.fillRect(76, 64, 590, 660);
    c.fillStyle = '#1d1512';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = '64px ' + FONT;
    c.fillText(o.date, 120, 134);
    c.font = '700 44px "Hiragino Sans", "Noto Sans JP", sans-serif';
    o.stops.forEach((name, k) => {
      const y = 232 + k * 80;
      c.fillText(name, 120, y);
      const w = c.measureText(name).width;
      c.fillRect(110, y - 3, w + 20, 6);
      // 止まった回数だけ、赤えんぴつの×
      const n = (o.halts || [])[k];
      if (n) {
        c.save();
        c.fillStyle = '#d0230f';
        c.font = '58px ' + FONT;
        c.fillText(n > 3 ? '×' + n : '×'.repeat(n), w + 160, y);
        c.restore();
      }
    });
    coin(c, 965, 400, 270, 'ag', 0.6, (ink) => {
      ink('小銭', 965, 262, 70);
      ink(String(o.n), 965, 420, 230);
      ink('枚', 965, 575, 62);
    });
    return cv.toDataURL('image/jpeg', 0.88);
  }

  function draw(o) {
    if (o.memo) return memo(o.memo);
    const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const c = cv.getContext('2d');
    tray(c, 1280, 800);
    const R = 352;
    coin(c, 380, 410, R, 'ag', 0.6, (ink) => {
      ink('ぴったり', 380, 410 - R * 0.52, 84);
      ink(String(o.n), 380, 410 + R * 0.1, String(o.n).length > 2 ? 210 : 300);
      ink('問', 380, 410 + R * 0.66, 76);
    });
    if (o.marks) {
      // くぼみは同じ大きさ。ぴったりの日の硬貨だけが、すきまなくはまる
      [[838, 172, 116], [1092, 236, 116], [906, 432, 116], [1152, 492, 116], [960, 676, 116]].forEach(([x, y, r], i) => {
        const g = o.marks[i];
        well(c, x, y, r);
        const k = [0.985, 0.72, 0.46][g];
        const slip = r * (1 - k) * 0.55;
        coin(c, x - slip * 0.5, y + slip, r * k, ['cu', 'ag', 'cu', 'au', 'ag'][i], 1 + i, (ink) => ink('問' + (i + 1), x - slip * 0.5, y + slip, r * k * 0.66));
      });
    } else if (o.small) {
      coin(c, 948, 236, 190, 'cu', 2, (ink) => {
        ink(o.small[0], 948, 150, 56);
        ink(o.small[1], 948, 262, 170);
      });
      well(c, 1046, 590, 150);
      coin(c, 1008, 566, 148, 'au', 1, () => {});
    }
    return cv.toDataURL('image/jpeg', 0.88);
  }
  root.OtsuriPhoto = { draw };
})(window);
