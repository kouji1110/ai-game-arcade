// まんなかの字: 送る絵（1280×800）。今日の5問は、だれでも同じ問題なので、字は見せない。
// 十字にならんだ5つの穴と、点だけ。まちがえずに入った問は、紙が穴にぴったりはまっている。
window.mannakaPhoto = function (d) {
  'use strict';
  const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const c = cv.getContext('2d');
  const INK = '#17131f';
  const FONT = "Mon, 'Hiragino Mincho ProN', serif";
  c.fillStyle = '#b8a4e3';
  c.fillRect(0, 0, 1280, 800);
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.strokeStyle = '#fff';
  for (let i = 0; i < 1500; i++) {
    c.globalAlpha = 0.05 + rnd() * 0.17;
    c.lineWidth = 0.8 + rnd() * 1.6;
    const [x, y, l] = [rnd() * 1300 - 40, rnd() * 800, 30 + rnd() * 150];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + l, y + rnd() * 6 - 3);
    c.stroke();
  }
  c.globalAlpha = 1;
  const S = 232;
  const G = 262;
  const at = [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]];
  c.textAlign = 'center';
  d.rows.slice(0, 5).forEach((r, i) => {
    const [x, y] = [424 + at[i][0] * G, 400 + at[i][1] * G];
    // 穴
    c.fillStyle = '#d9a900';
    c.fillRect(x - S / 2, y - S / 2, S, S);
    c.fillStyle = '#a98200';
    c.fillRect(x - S / 2, y - S / 2, S, 20);
    c.fillRect(x - S / 2, y - S / 2, 17, S);
    c.save();
    c.beginPath();
    c.rect(x - S / 2, y - S / 2, S, S);
    if (r.miss) {
      c.clip();
      c.translate(x + 14, y + 20);
      c.rotate(0.13);
      c.scale(0.93, 0.93);
    } else c.translate(x, y);
    c.fillStyle = '#ffd60a';
    c.fillRect(-S / 2, -S / 2, S, S);
    c.fillStyle = INK;
    c.font = '800 78px ' + FONT;
    c.fillText(String(r.pts), 0, 8);
    c.font = '800 42px ' + FONT;
    c.fillText('点', 0, 68);
    c.restore();
    c.strokeStyle = '#8f79c4';
    c.lineWidth = 3;
    c.strokeRect(x - S / 2 - 1.5, y - S / 2 - 1.5, S + 3, S + 3);
  });
  c.fillStyle = INK;
  c.textAlign = 'right';
  c.font = '800 196px ' + FONT;
  c.fillText(String(d.score), 1246, 300, 440);
  c.font = '800 84px ' + FONT;
  c.fillText('点', 1246, 400);
  c.font = '800 54px ' + FONT;
  c.fillText(d.m + '月' + d.day + '日の5問', 1246, 744);
  return cv.toDataURL('image/jpeg', 0.88);
};
