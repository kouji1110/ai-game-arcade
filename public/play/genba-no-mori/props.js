/* インタビューの現場に1つずつ置く物。足もとが (0,0)、1 = 1マス。森さんの右に立つ */
const INK = '#1d1a2b';
const CREAM = '#fff6e3';
const RED = '#db3127';
const YELLOW = '#f7c52d';
const fill = (c, color, draw) => {
  c.beginPath();
  draw();
  c.closePath();
  c.fillStyle = color;
  c.fill();
};
const box = (c, color, x, y, w, h, r = 0) => fill(c, color, () => c.roundRect(x, y, w, h, r));
const oval = (c, color, x, y, rx, ry, a = 0) => fill(c, color, () => c.ellipse(x, y, rx, ry, a, 0, 7));
const shape = (c, color, pts) => fill(c, color, () => pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))));
const line = (c, color, w, pts) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.stroke();
};
const steam = (c, x, y) => {
  for (const d of [-0.16, 0.16]) {
    c.beginPath();
    c.moveTo(x + d, y);
    c.bezierCurveTo(x + d + 0.14, y - 0.14, x + d - 0.14, y - 0.26, x + d, y - 0.4);
    c.strokeStyle = CREAM;
    c.lineWidth = 0.07;
    c.lineCap = 'round';
    c.stroke();
  }
};
const table = (c, color) => {
  box(c, color, -0.75, -0.8, 1.5, 0.14, 0.04);
  for (const x of [-0.62, 0.5]) box(c, color, x, -0.7, 0.12, 0.7);
};
export const PROPS = [
  // 粉だらけの大きなパン
  (c) => {
    table(c, INK);
    oval(c, '#c9772e', 0, -1.12, 0.62, 0.34);
    for (const x of [-0.28, 0, 0.28]) line(c, CREAM, 0.08, [[x - 0.05, -1.2], [x + 0.07, -1.34]]);
    steam(c, 0, -1.55);
  },
  // 蒸籠のまんじゅう
  (c) => {
    table(c, INK);
    box(c, '#8c5a2e', -0.6, -1.08, 1.2, 0.28, 0.04);
    for (const x of [-0.32, 0.32]) oval(c, CREAM, x, -1.16, 0.28, 0.22);
    oval(c, CREAM, 0, -1.34, 0.28, 0.22);
    oval(c, RED, 0, -1.42, 0.06, 0.05);
    steam(c, 0, -1.62);
  },
  // 銅像と、頭の鳥
  (c) => {
    box(c, INK, -0.55, -0.7, 1.1, 0.7);
    box(c, YELLOW, -0.28, -0.46, 0.56, 0.2);
    const bronze = '#3f7a68';
    shape(c, bronze, [[-0.3, -0.7], [-0.36, -1.75], [0.36, -1.75], [0.3, -0.7]]);
    oval(c, bronze, 0, -2.02, 0.25, 0.29);
    line(c, bronze, 0.17, [[0.28, -1.62], [0.62, -1.95]]);
    line(c, INK, 0.06, [[-0.1, -1.96], [0.1, -1.96]]);
    oval(c, CREAM, 0, -2.42, 0.2, 0.12, -0.2);
    oval(c, CREAM, 0.17, -2.55, 0.09, 0.09);
    shape(c, YELLOW, [[0.24, -2.58], [0.38, -2.53], [0.24, -2.5]]);
  },
  // ろうかの人形。目だけこちらを見ている
  (c) => {
    box(c, INK, -0.55, -0.62, 1.1, 0.62);
    shape(c, RED, [[-0.46, -0.62], [-0.2, -1.4], [0.2, -1.4], [0.46, -0.62]]);
    box(c, YELLOW, -0.3, -1.12, 0.6, 0.16);
    oval(c, INK, 0, -1.68, 0.38, 0.4);
    box(c, INK, -0.38, -1.7, 0.76, 0.42);
    oval(c, CREAM, 0, -1.62, 0.26, 0.29);
    box(c, INK, -0.27, -1.93, 0.54, 0.18, 0.03);
    for (const x of [-0.12, 0.08]) oval(c, INK, x, -1.62, 0.035, 0.05);
    line(c, RED, 0.05, [[-0.05, -1.45], [0.03, -1.45]]);
  },
  // 月の旗。ひもだけ残っている
  (c) => {
    line(c, CREAM, 0.09, [[0, 0], [0, -2.3]]);
    line(c, CREAM, 0.05, [[0, -2.2], [0.3, -2.05], [0.42, -1.8]]);
    line(c, CREAM, 0.05, [[0, -1.6], [0.24, -1.42]]);
    oval(c, '#8f897a', 0.55, -0.1, 0.42, 0.24);
  },
  // 初売りの大きなちょうちん
  (c) => {
    line(c, INK, 0.1, [[-0.62, 0], [-0.62, -2.5], [0.2, -2.5]]);
    line(c, INK, 0.05, [[0.1, -2.5], [0.1, -2.3]]);
    oval(c, RED, 0.1, -1.5, 0.6, 0.76);
    for (const y of [-1.86, -1.5, -1.14]) line(c, '#a81f1a', 0.04, [[-0.42, y], [0.62, y]]);
    box(c, INK, -0.2, -2.34, 0.6, 0.14);
    box(c, INK, -0.2, -0.8, 0.6, 0.14);
  },
  // さいごのお弁当
  (c) => {
    table(c, CREAM);
    box(c, RED, -0.52, -1.1, 1.04, 0.3, 0.05);
    box(c, CREAM, -0.45, -1.2, 0.5, 0.16, 0.04);
    oval(c, RED, -0.2, -1.21, 0.06, 0.05);
    oval(c, YELLOW, 0.27, -1.15, 0.17, 0.12);
    line(c, INK, 0.05, [[0.62, -0.84], [-0.1, -1.36]]);
  },
];
