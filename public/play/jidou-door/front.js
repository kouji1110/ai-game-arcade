'use strict';
/* 正面から見た人と動物。はじめの画面・決まりの絵・防犯カメラの1枚で使う。
 * どれも (g, x, feet, h, o): x は中心、feet は足もとの高さ、h は背の高さ。 */

function disc(g, x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}
function box(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  g.fill();
}
function stroke(g, color, width, d) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke(new Path2D(d));
}
function shape(g, color, d) {
  g.fillStyle = color;
  g.fill(new Path2D(d));
}
/* unit の高さで描いた絵を、h の高さにのばす */
function stand(g, x, feet, h, unit, flip, paint) {
  g.save();
  g.translate(x, feet);
  g.scale(((flip ? -1 : 1) * h) / unit, h / unit);
  paint();
  g.restore();
}

function frontDog(g, x, feet, h, o = {}) {
  stand(g, x, feet, h, 80, o.flip, () => {
    disc(g, 0, 0, 26, 4, 'rgba(0,0,0,0.25)');
    stroke(g, '#d99a4e', 9, 'M20 -26Q36 -34 31 -48');
    shape(g, '#d99a4e', 'M-17 0Q-24 -44 0 -46Q24 -44 17 0Z');
    disc(g, 0, -16, 10, 14, '#fbe9cf');
    box(g, -15, -8, 12, 9, 4, '#fbe9cf');
    box(g, 3, -8, 12, 9, 4, '#fbe9cf');
    stroke(g, '#c23b36', 5, 'M-13 -40Q0 -33 13 -40');
    disc(g, 0, -57, 21, 18, '#d99a4e');
    shape(g, '#a5662a', 'M-17 -70Q-32 -70 -28 -46Q-20 -46 -15 -60ZM17 -70Q32 -70 28 -46Q20 -46 15 -60Z');
    disc(g, 0, -50, 11, 9, '#fbe9cf');
    disc(g, 0, -55, 4.5, 3.2, '#241c18');
    if (o.sad) {
      stroke(g, '#241c18', 2.5, 'M-12 -65L-5 -67M12 -65L5 -67M-5 -45Q0 -49 5 -45');
      disc(g, -14, -50, 2.4, 4, '#6fb9ea');
    } else shape(g, '#d9566a', 'M-3 -46H4V-39Q0 -35 -3 -39Z');
    disc(g, -8, -60, 2.6, 3, '#241c18');
    disc(g, 8, -60, 2.6, 3, '#241c18');
  });
}

function frontCat(g, x, feet, h, o = {}) {
  stand(g, x, feet, h, 80, o.flip, () => {
    disc(g, 0, 0, 22, 4, 'rgba(0,0,0,0.25)');
    stroke(g, '#5b5f6b', 7, 'M14 -8Q38 -6 32 -30Q30 -40 37 -44');
    shape(g, '#5b5f6b', 'M-14 0Q-20 -42 0 -44Q20 -42 14 0Z');
    shape(g, '#5b5f6b', 'M-19 -60L-19 -80L-6 -72ZM19 -60L19 -80L6 -72Z');
    disc(g, 0, -58, 21, 17, '#5b5f6b');
    disc(g, 0, -18, 8, 13, '#f3f0ea');
    disc(g, -7, -2, 6, 4, '#f3f0ea');
    disc(g, 7, -2, 6, 4, '#f3f0ea');
    disc(g, -8, -60, 5.4, 5.4, '#f6d743');
    disc(g, 8, -60, 5.4, 5.4, '#f6d743');
    // 目は、いつもドアのほうを見ている
    disc(g, -5.6, -60, 2, 4.6, '#17171a');
    disc(g, 10.4, -60, 2, 4.6, '#17171a');
    shape(g, '#e79aa0', 'M-3 -53H3L0 -49.6Z');
    stroke(g, '#17171a', 1.8, 'M0 -49Q-3 -45 -6 -48M0 -49Q3 -45 6 -48M-13 -51L-26 -53M-13 -48L-25 -46M13 -51L26 -53M13 -48L25 -46');
  });
}

const SHEET = 'M-27 -4Q-30 -98 0 -98Q30 -98 27 -4Q20 -13 13 -4Q6 -13 0 -4Q-7 -13 -13 -4Q-20 -13 -27 -4Z';
function frontGhost(g, x, feet, h, o = {}) {
  stand(g, x, feet, h, 100, o.flip, () => {
    g.globalAlpha *= 0.86;
    g.translate(0, -8);
    shape(g, '#dff1ff', 'M-26 -20Q-30 -92 0 -92Q30 -92 26 -36Q24 -6 40 2Q6 8 -8 -8Q-14 4 -26 -20Z');
    g.globalAlpha = 1;
    disc(g, -9, -62, 4, 6, '#2a3550');
    disc(g, 9, -62, 4, 6, '#2a3550');
    disc(g, -16, -50, 5, 3, '#f5b7c4');
    disc(g, 16, -50, 5, 3, '#f5b7c4');
    if (o.sad) {
      stroke(g, '#2a3550', 3, 'M-7 -42Q0 -49 7 -42M-15 -74L-6 -77M15 -74L6 -77');
      disc(g, -12, -48, 3, 5, '#5fb0ea');
      disc(g, 13, -44, 3, 5, '#5fb0ea');
    } else disc(g, 0, -47, 4, 5, '#2a3550');
    stroke(g, '#dff1ff', 9, 'M-22 -44Q-36 -44 -34 -32M22 -44Q36 -44 34 -32');
  });
}
/* 布をかぶったアルバイト。足とくつが見える */
function frontSheet(g, x, feet, h, o = {}) {
  stand(g, x, feet, h, 112, o.flip, () => {
    disc(g, 0, 0, 27, 4, 'rgba(0,0,0,0.3)');
    box(g, -13, -18, 9, 14, 2, '#3c4a6b');
    box(g, 4, -18, 9, 14, 2, '#3c4a6b');
    box(g, -19, -8, 17, 9, 4, '#d8432f');
    box(g, 2, -8, 17, 9, 4, '#d8432f');
    g.translate(0, -11);
    shape(g, '#ffffff', SHEET);
    stroke(g, '#c9ccd6', 2.5, 'M-15 -20Q-16 -40 -12 -52M14 -20Q17 -38 14 -50');
    const squish = o.face === 'squish';
    disc(g, -9, -70, 5.5, squish ? 2 : 7, '#17171a');
    disc(g, 9, -70, 5.5, squish ? 2 : 7, '#17171a');
    if (squish) disc(g, 0, -56, 7, 4, '#17171a');
  });
}

function frontPenguin(g, x, feet, h, o = {}) {
  stand(g, x, feet, h, 80, o.flip, () => {
    disc(g, 0, 0, 20, 4, 'rgba(0,0,0,0.25)');
    disc(g, -9, -2, 9, 4, '#f29a2e');
    disc(g, 9, -2, 9, 4, '#f29a2e');
    stroke(g, '#1f2a44', 9, 'M-17 -44Q-31 -32 -28 -20M17 -44Q31 -32 28 -20');
    shape(g, '#1f2a44', 'M-20 -4Q-25 -52 -15 -66Q0 -84 15 -66Q25 -52 20 -4Z');
    shape(g, '#ffffff', 'M-14 -4Q-18 -40 0 -47Q18 -40 14 -4Z');
    disc(g, -7, -58, 7, 8, '#ffffff');
    disc(g, 7, -58, 7, 8, '#ffffff');
    disc(g, -5 + (o.away ? 4 : 0), -58, 2.6, 3, '#17171a');
    disc(g, 5 + (o.away ? 4 : 0), -58, 2.6, 3, '#17171a');
    shape(g, '#f29a2e', 'M-6 -52H6L0 -43Z');
  });
}

function frontGull(g, x, feet, h, o = {}) {
  stand(g, x, feet, h, 70, o.flip, () => {
    disc(g, 0, 0, 22, 4, 'rgba(0,0,0,0.25)');
    stroke(g, '#f2a52e', 3.5, 'M-7 -14L-8 -1M7 -14L8 -1M-8 -1H-15M8 -1H15');
    disc(g, 0, -26, 22, 17, '#ffffff');
    shape(g, '#aeb8c6', 'M-23 -36Q-34 -16 -24 -10Q-8 -16 -8 -34ZM23 -36Q34 -16 24 -10Q8 -16 8 -34Z');
    disc(g, 0, -50, 15, 14, '#ffffff');
    shape(g, '#f2a52e', 'M-7 -51H7L2 -36H-2Z');
    disc(g, 0, -40, 1.8, 1.8, '#d8432f');
    disc(g, -7, -55, 3.4, 3.4, '#f6e27a');
    disc(g, 7, -55, 3.4, 3.4, '#f6e27a');
    disc(g, -6.4, -55, 1.7, 1.7, '#17171a');
    disc(g, 7.6, -55, 1.7, 1.7, '#17171a');
    stroke(g, '#4a5262', 2.6, 'M-13 -62L-4 -58M13 -62L4 -58');
  });
}
