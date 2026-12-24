/*
 * サンタの下見の絵。部屋を真上から見る。明かりのついた部屋（ふつうの絵の具）と、
 * その上にぬった黒いクレヨン。夜は、足を置いた所だけ、けずれて下の色が出る。
 */
import { H, W, rng } from './logic.js';

export const BLACK = '#15120f';
export const CREAM = '#fff4d8';
export const RED = '#e0301e';
export const WALL = 6;
const TOYS = ['#e5402a', '#f7b500', '#1f7fd1', '#23a05a', '#f27ea9'];

const poly = (c, pts, f) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (f) { c.fillStyle = f; c.fill(); }
};
const disc = (c, x, y, r, f) => {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = f;
  c.fill();
};
const oval = (c, x, y, a, b, f, t = 0) => {
  c.beginPath();
  c.ellipse(x, y, a, b, t, 0, 7);
  c.fillStyle = f;
  c.fill();
};
const box = (c, x, y, w, h, r, f) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = f;
  c.fill();
};
const line = (c, pts, w, col) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const at = (c, x, y, a, s, f) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  f();
  c.restore();
};

/* ---- 床 ---- */
const FLOOR = {
  wood(c) {
    c.fillStyle = '#e9a653';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? '#e39c46' : '#efb163';
      c.fillRect(i * 10, 0, 10, H);
      for (let k = 0; k < 3; k++) line(c, [[i * 10, ((i * 37 + k * 52) % 150)], [i * 10 + 10, ((i * 37 + k * 52) % 150)]], 0.6, '#c47f30');
    }
    box(c, 14, 50, 72, 74, 3, '#3a7fb8');
    box(c, 17, 53, 66, 68, 2, '#f6e6c4');
    box(c, 20, 56, 60, 62, 2, '#3a7fb8');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) poly(c, [[26 + i * 12, 59 + j * 12], [30 + i * 12, 63 + j * 12], [26 + i * 12, 67 + j * 12], [22 + i * 12, 63 + j * 12]], (i + j) % 2 ? '#5fa3d4' : '#f7c33c');
  },
  rug(c) {
    c.fillStyle = '#4ba3a0';
    c.fillRect(0, 0, W, H);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 11; i++) disc(c, i * 10 + (j % 2) * 5, j * 10, 1.3, '#7cc4bb');
    // 線路の絵のラグ
    box(c, 10, 46, 80, 82, 14, '#f3dfae');
    c.lineWidth = 9;
    c.strokeStyle = '#8c7a62';
    c.beginPath();
    c.roundRect(20, 56, 60, 62, 18);
    c.stroke();
    c.setLineDash([3, 3]);
    c.lineCap = 'butt';
    c.lineWidth = 1.2;
    c.strokeStyle = '#fff6dd';
    c.stroke();
    c.setLineDash([]);
    box(c, 36, 74, 28, 26, 5, '#7cba5d');
    disc(c, 44, 84, 5, '#4a9447');
    disc(c, 55, 90, 6, '#4a9447');
  },
  boards(c) {
    for (let j = 0; j < 17; j++) {
      c.fillStyle = ['#8d5a37', '#9a6540', '#84512f'][j % 3];
      c.fillRect(0, j * 9, W, 9);
      line(c, [[0, j * 9], [W, j * 9]], 0.7, '#5f371c');
      const x = (j * 41) % 100;
      line(c, [[x, j * 9], [x, j * 9 + 9]], 0.7, '#5f371c');
      line(c, [[(x + 20) % 80, j * 9 + 3], [((x + 20) % 80) + 14, j * 9 + 3.6]], 0.5, '#70452a');
      line(c, [[(x + 50) % 80, j * 9 + 6.4], [((x + 50) % 80) + 9, j * 9 + 6]], 0.5, '#70452a');
    }
  },
  star(c) {
    c.fillStyle = '#f6a5b8';
    c.fillRect(0, 0, W, H);
    for (let j = 0; j < 19; j++) {
      c.fillStyle = j % 2 ? '#f6a5b8' : '#f9bac8';
      c.fillRect(0, j * 8, W, 8);
    }
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 ? 23 : 46;
      pts.push([50 + Math.cos(a) * r, 88 + Math.sin(a) * r]);
    }
    c.lineJoin = 'round';
    poly(c, pts, '#fff3cf');
    c.strokeStyle = '#fff3cf';
    c.lineWidth = 6;
    c.stroke();
    c.save();
    c.translate(50, 88);
    c.scale(0.8, 0.8);
    c.translate(-50, -88);
    poly(c, pts, '#f7c33c');
    c.restore();
  },
  tatami(c) {
    c.fillStyle = '#bcc173';
    c.fillRect(0, 0, W, H);
    const mats = [[0, 0, 50, 75], [50, 0, 50, 75], [0, 75, 50, 75], [50, 75, 50, 75]];
    mats.forEach(([x, y, w, h], i) => {
      c.fillStyle = i % 3 ? '#b7bd6a' : '#c5ca80';
      c.fillRect(x, y, w, h);
      for (let k = 1.5; k < h; k += 1.7) line(c, [[x, y + k], [x + w, y + k]], 0.3, '#a5ab58');
      c.fillStyle = '#2f5a45';
      c.fillRect(x, y, 2.2, h);
      c.fillRect(x + w - 2.2, y, 2.2, h);
    });
  },
  night(c) {
    // 星図のカーペット
    c.fillStyle = '#4a3f9f';
    c.fillRect(0, 0, W, H);
    const r = rng(5);
    for (let i = 0; i < 120; i++) disc(c, r() * W, r() * H, 0.3 + r() * 0.9, i % 4 ? '#8f86d8' : '#ffe27a');
    for (const s of [18, 34, 50, 66]) {
      c.beginPath();
      c.arc(50, 84, s, 0, 7);
      c.lineWidth = 0.8;
      c.strokeStyle = '#7a70cb';
      c.stroke();
    }
    disc(c, 50, 84, 8, '#f7b500');
    disc(c, 74, 60, 4, '#f07a4a');
    disc(c, 22, 103, 5, '#5fc0d8');
    oval(c, 22, 103, 9, 1.4, '#bfe6ee', -0.4);
  },
};

/* ---- 床のもの ---- */
const THING = {
  block(c, t) {
    at(c, t.x, t.y, t.a, 1, () => {
      const col = TOYS[t.c];
      box(c, -4.6, -2.4, 10, 6.2, 0.8, '#00000030');
      box(c, -5, -3.1, 10, 6.2, 0.8, col);
      for (const x of [-2.4, 2.4]) for (const y of [-1.45, 1.45]) {
        disc(c, x + 0.25, y + 0.3, 1.1, '#0000002e');
        disc(c, x, y, 1.05, col);
        disc(c, x - 0.25, y - 0.25, 0.55, '#ffffff70');
      }
    });
  },
  duck(c, t) {
    at(c, t.x, t.y, t.a, 1, () => {
      oval(c, 0.4, 0.8, 5.4, 4.2, '#00000030');
      oval(c, 0, 0, 5.2, 4, '#ffd21c');
      poly(c, [[-4.5, -2], [-7, 0], [-4.5, 2]], '#ffd21c');
      oval(c, -0.6, -2.3, 2.6, 1.2, '#f2b100', 0.25);
      oval(c, -0.6, 2.3, 2.6, 1.2, '#f2b100', -0.25);
      poly(c, [[5, -1.4], [8, 0], [5, 1.4]], '#f0641e');
      disc(c, 3, 0, 2.9, '#ffde4a');
      disc(c, 4, -1.6, 0.55, BLACK);
      disc(c, 4, 1.6, 0.55, BLACK);
    });
  },
  train(c, t) {
    at(c, t.x, t.y, t.a, 1, () => {
      box(c, -7.2, -2.4, 15, 6.2, 1.6, '#00000030');
      for (const x of [-4.6, 0, 4.6]) { box(c, x - 1, -3.8, 2, 7.6, 0.5, '#33302c'); }
      box(c, -7.6, -3, 15, 6, 1.6, '#23a05a');
      box(c, -6.4, -2.1, 9, 4.2, 0.8, '#7fd39a');
      box(c, 3.8, -2.3, 2.2, 4.6, 0.7, '#d8f1ff');
      disc(c, 7, -1.7, 0.6, '#ffe27a');
      disc(c, 7, 1.7, 0.6, '#ffe27a');
      box(c, -4.6, -0.8, 5.6, 1.6, 0.5, '#f7b500');
    });
  },
  bear(c, t) {
    at(c, t.x, t.y, t.a - 1.57, 1, () => {
      const b = '#a9693a';
      oval(c, 0.6, 3.2, 5.4, 6, '#00000028');
      for (const s of [-1, 1]) {
        oval(c, s * 5, 1.2, 2.1, 3.4, b, s * 0.8);
        oval(c, s * 3.4, 7.6, 2.3, 2.8, b);
        disc(c, s * 3.4, 8.6, 1.3, '#e8bd8b');
        disc(c, s * 3.1, -7.4, 1.9, b);
        disc(c, s * 3.1, -7.4, 1, '#e8bd8b');
      }
      oval(c, 0, 3, 4.8, 5.4, b);
      oval(c, 0, 3.6, 2.8, 3.4, '#e8bd8b');
      disc(c, 0, -4.2, 4.6, b);
      oval(c, 0, -3, 2, 1.6, '#e8bd8b');
      disc(c, 0, -3.6, 0.7, BLACK);
      disc(c, -1.8, -5, 0.55, BLACK);
      disc(c, 1.8, -5, 0.55, BLACK);
    });
  },
  drum(c, t) {
    at(c, t.x, t.y, t.a, 1, () => {
      disc(c, 0.6, 1, 6.2, '#00000030');
      disc(c, 0, 0, 6.2, '#c4251a');
      for (let i = 0; i < 12; i++) disc(c, Math.cos((i * Math.PI) / 6) * 5.6, Math.sin((i * Math.PI) / 6) * 5.6, 0.5, '#ffd21c');
      disc(c, 0, 0, 5, '#fbeed2');
      disc(c, 0, 0, 1.8, '#ecd9b0');
      line(c, [[-8, -2.5], [2, 0.6]], 1, '#9a6540');
      disc(c, 2, 0.6, 1.1, '#c98d57');
      line(c, [[-7, 4.5], [2.4, 2.8]], 1, '#9a6540');
      disc(c, 2.4, 2.8, 1.1, '#c98d57');
    });
  },
  creak(c, t) {
    // そっている板。昼の光なら、すきまが見える
    box(c, t.x, t.y, t.w, t.h, 0.6, '#b98252');
    line(c, [[t.x, t.y + t.h], [t.x + t.w, t.y + t.h]], 1.3, '#3f2210');
    line(c, [[t.x + 4, t.y + 3], [t.x + t.w * 0.6, t.y + 3.4]], 0.6, '#8d5a37');
    line(c, [[t.x + t.w * 0.3, t.y + 6], [t.x + t.w - 3, t.y + 5.7]], 0.6, '#8d5a37');
    for (const x of [t.x + 2, t.x + t.w - 2]) disc(c, x, t.y + t.h / 2, 0.8, '#3f2210');
  },
  cat(c, t) {
    at(c, t.x, t.y, t.a, 1, () => {
      const o = '#f08a2c';
      oval(c, 0.6, 1, 8, 7.2, '#00000030');
      disc(c, 0, 0, 7.4, o);
      c.lineCap = 'round';
      c.strokeStyle = '#d06c14';
      c.lineWidth = 1.2;
      for (const a of [-2.2, -1.7, -1.2]) { c.beginPath(); c.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); c.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); c.stroke(); }
      c.beginPath();
      c.arc(0, 0, 5.6, 0.3, 2.5);
      c.lineWidth = 3;
      c.strokeStyle = '#ffd9a8';
      c.stroke();
      c.beginPath();
      c.arc(0, 0, 5.4, 0.9, 2.7);
      c.lineWidth = 2.6;
      c.strokeStyle = o;
      c.stroke();
      disc(c, 4.6, 1, 3.7, o);
      poly(c, [[3, -1.8], [4.2, -4.4], [5.6, -2.2]], o);
      poly(c, [[7, -1], [9, -2.6], [8.3, 0.6]], o);
      line(c, [[4.2, 1.4], [5, 1.9], [5.6, 1.4]], 0.5, BLACK);
      line(c, [[6.4, 0.8], [7, 1.4], [7.6, 0.8]], 0.5, BLACK);
    });
  },
  string(c, t) {
    line(c, [[t.x, t.y], [t.x2, t.y2]], 0.9, '#fff');
    for (const [x, y] of [[t.x, t.y], [t.x2, t.y2], [(t.x + t.x2) / 2, (t.y + t.y2) / 2]]) {
      disc(c, x + 0.3, y + 0.5, 2.2, '#00000040');
      disc(c, x, y, 2.1, '#ffcf26');
      line(c, [[x - 1.2, y + 0.5], [x + 1.2, y + 0.5]], 0.6, '#8a5a00');
      disc(c, x - 0.6, y - 0.8, 0.5, '#fff8d0');
    }
  },
  table(c, t) {
    box(c, t.x - 4, t.y - 3.4, t.w + 9, t.h + 9, 7, '#00000028');
    box(c, t.x - 5, t.y - 5, t.w + 10, t.h + 10, 8, '#c4342b');
    for (let i = 0; i < 7; i++) line(c, [[t.x - 4 + i * 6.3, t.y - 5], [t.x - 4 + i * 6.3, t.y + t.h + 5]], 0.7, '#e8674f');
    for (let i = 0; i < 6; i++) line(c, [[t.x - 5, t.y - 3 + i * 6.4], [t.x + t.w + 5, t.y - 3 + i * 6.4]], 0.7, '#f1c24a');
    box(c, t.x, t.y, t.w, t.h, 1.4, '#8d5a37');
    box(c, t.x + 1, t.y + 1, t.w - 2, t.h - 2, 1, '#a56d44');
    disc(c, t.x + 11, t.y + 12, 5.4, '#f4ead2');
    for (const [x, y] of [[9, 10], [13, 11.4], [10.6, 14]]) { disc(c, t.x + x, t.y + y, 2, '#f58a1f'); disc(c, t.x + x, t.y + y, 0.4, '#3f7a3a'); }
    box(c, t.x + 20, t.y + 5, 5, 8, 0.6, '#f4f4ef');
    disc(c, t.x + 22, t.y + 19, 2.4, '#2f6d8c');
    disc(c, t.x + 22, t.y + 19, 1.6, '#9ab85c');
  },
  dad(c, t) {
    const s = Math.sign(t.x2 - t.x);
    oval(c, t.x + s * 3, t.y + 1, 7, 7.6, '#00000022');
    oval(c, t.x + s * 1, t.y, 6, 7.4, '#51708f');
    line(c, [[t.x + s * 3, t.y - 5], [t.x + s * 9, t.y - 10]], 4, '#51708f');
    disc(c, t.x + s * 10, t.y - 10.6, 2, '#f2c39a');
    disc(c, t.x2 - s * 2.6, t.y2 + 1, 5.4, '#f2c39a');
    c.beginPath();
    c.arc(t.x2 - s * 1.8, t.y2 + 0.6, 5.6, s > 0 ? -1.3 : 1.85, s > 0 ? 1.3 : 4.45);
    c.fillStyle = '#2d2520';
    c.fill();
    line(c, [[t.x2 - s * 4, t.y2 - 1.4], [t.x2 - s * 4, t.y2 + 0.2]], 0.6, BLACK);
    line(c, [[t.x2 - s * 4, t.y2 + 2.4], [t.x2 - s * 4, t.y2 + 4]], 0.6, BLACK);
    oval(c, t.x2 - s * 6.4, t.y2 + 1.4, 0.8, 1.1, '#7c2f22');
  },
  tree(c, t) {
    disc(c, t.x + 0.8, t.y + 1.4, 12.4, '#00000030');
    for (const [r, f, n, o] of [[12.6, '#17653c', 14, 0], [9.6, '#1f7d4a', 12, 0.2], [6.6, '#2b9a5c', 10, 0.1], [3.8, '#43b673', 8, 0]]) {
      const pts = [];
      for (let i = 0; i < n * 2; i++) { const a = o + (i * Math.PI) / n; const q = i % 2 ? r * 0.76 : r; pts.push([t.x + Math.cos(a) * q, t.y + Math.sin(a) * q]); }
      poly(c, pts, f);
    }
    for (let i = 0; i < 9; i++) { const a = i * 2.4; const q = 3 + i * 0.95; disc(c, t.x + Math.cos(a) * q, t.y + Math.sin(a) * q, 1.2, ['#e5402a', '#ffd21c', '#6ec3f0', '#fff'][i % 4]); }
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - 1.57; const q = i % 2 ? 1.5 : 3.4; pts.push([t.x + Math.cos(a) * q, t.y + Math.sin(a) * q]); }
    poly(c, pts, '#ffd21c');
  },
  kame(c, t) {
    at(c, t.x, t.y, -Math.PI / 2 + 0.3, 1, () => {
      const g = '#8aa04a';
      for (const [x, y] of [[3.4, -4], [3.4, 4], [-3.4, -4], [-3.4, 4]]) oval(c, x, y, 2, 1.4, g, y > 0 ? 0.7 : -0.7);
      oval(c, 6.8, 0, 2.4, 1.8, g);
      disc(c, 7.8, -0.9, 0.4, BLACK);
      disc(c, 7.8, 0.9, 0.4, BLACK);
      oval(c, 0, 0, 5.8, 5, '#5f4a2a');
      oval(c, -0.2, 0, 5, 4.2, '#7d6438');
      for (const [x, y] of [[0, 0], [3, 0], [-3, 0], [1.5, 2.5], [1.5, -2.5], [-1.5, 2.5], [-1.5, -2.5]]) disc(c, x, y, 1.15, '#a88a4f');
    });
  },
  futon(c, t, o = {}) {
    const m = t.x + t.w / 2;
    box(c, t.x + 0.8, t.y + 1.4, t.w, t.h, 2, '#00000030');
    box(c, t.x, t.y, t.w, t.h, 2, '#fbf3e2');
    box(c, t.x + 4, t.y + 2, t.w - 8, 10, 3, '#ffffff');
    box(c, t.x + 4, t.y + 11, t.w - 8, 1, 0.5, '#e4d6b8');
    if (!o.empty) {
      if (!o.up) head(c, m, t.y + 9, o);
      c.save();
      c.beginPath();
      c.roundRect(t.x - 1, t.y + 14, t.w + 2, t.h - 13, 2.4);
      c.fillStyle = o.quilt ?? '#1f7fd1';
      c.fill();
      c.clip();
      for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) disc(c, t.x + 2 + i * 8 + (j % 2) * 4, t.y + 20 + j * 7, 1.5, '#ffffff90');
      c.restore();
      box(c, t.x - 1, t.y + 14, t.w + 2, 4.4, 2, '#ffffff');
      if (o.up) { oval(c, m, t.y + 17, 6.2, 5, o.shirt ?? '#ffd21c'); head(c, m, t.y + 12, { ...o, open: true }); }
    } else {
      // めくれたふとん
      box(c, t.x - 1, t.y + 26, t.w + 2, t.h - 25, 2.4, o.quilt ?? '#1f7fd1');
      poly(c, [[t.x - 1, t.y + 27], [t.x + t.w * 0.75, t.y + 27], [t.x + t.w * 0.2, t.y + 40]], '#ffffff');
    }
  },
};
/** まくらの上の頭。上を向いて寝ている。 */
function head(c, x, y, o) {
  disc(c, x, y - 0.6, 6, o.hair ?? '#2d2520');
  if (o.tails) { disc(c, x - 6.4, y + 1, 2.2, o.hair ?? '#2d2520'); disc(c, x + 6.4, y + 1, 2.2, o.hair ?? '#2d2520'); }
  oval(c, x, y + 0.8, 5, 4.7, '#f6cda4');
  oval(c, x - 3.2, y + 2.4, 1, 0.7, '#f0a08a');
  oval(c, x + 3.2, y + 2.4, 1, 0.7, '#f0a08a');
  if (o.open) {
    disc(c, x - 2, y + 0.8, 0.95, BLACK);
    disc(c, x + 2, y + 0.8, 0.95, BLACK);
    oval(c, x, y + 3.5, 0.9, 1.1, '#a33a2c');
  } else {
    for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 2, y + 0.4, 1.2, 0.3, 2.84); c.lineWidth = 0.6; c.strokeStyle = BLACK; c.stroke(); }
    line(c, [[x - 0.7, y + 3.3], [x + 0.7, y + 3.3]], 0.6, '#a33a2c');
  }
}
export const thing = (c, t, o) => THING[t.kind](c, t, o);

/** 歩いている人を真上から。a は向き。k は足のはこび。 */
export function walker(c, x, y, a, k, o) {
  at(c, x, y, a, o.size ?? 1, () => {
    oval(c, 0.6, 0.8, 4.4, 7, '#00000026');
    const s = Math.sin(k) * 3.4;
    oval(c, 1 + s, -2.4, 2.8, 1.5, o.sock ?? '#fff');
    oval(c, 1 - s, 2.4, 2.8, 1.5, o.sock ?? '#fff');
    if (o.up) { line(c, [[0, -5], [6, -8]], 2.6, o.shirt); line(c, [[0, 5], [6, 8]], 2.6, o.shirt); disc(c, 6.6, -8.6, 1.5, '#f6cda4'); disc(c, 6.6, 8.6, 1.5, '#f6cda4'); }
    else { line(c, [[0, -5.6], [3.6 - s * 0.7, -6.4]], 2.6, o.shirt); line(c, [[0, 5.6], [3.6 + s * 0.7, 6.4]], 2.6, o.shirt); disc(c, 4.6 - s * 0.7, -6.4, 1.4, '#f6cda4'); disc(c, 4.6 + s * 0.7, 6.4, 1.4, '#f6cda4'); }
    oval(c, 0, 0, 3.6, 6.4, o.shirt);
    disc(c, 0.7, 0, 4.5, '#f6cda4');
    disc(c, -0.5, 0, 4.7, o.hair);
    if (o.tails) { oval(c, -2.4, -5, 2.6, 1.7, o.hair, 0.5); oval(c, -2.4, 5, 2.6, 1.7, o.hair, -0.5); }
    if (o.bun) disc(c, -3, 0, 2.4, o.hair === '#d9d6d0' ? '#c6c2ba' : '#4b3a30');
  });
}
/** サンタを真上から。ふくろを背おっている。 */
export function santa(c, x, y, a, o = {}) {
  at(c, x, y, a, 1, () => {
    disc(c, -8, 0.8, 7.4, '#00000040');
    disc(c, -8.4, 0, 7.2, '#d9b27a');
    for (const q of [-0.9, 0, 0.9]) line(c, [[-3.4, 0], [-8.4 - Math.cos(q) * 5.6, Math.sin(q) * 5.6]], 0.6, '#b58c52');
    // 両手を広げて、つりあいをとる
    const w = o.arms ?? 0.5;
    for (const s of [-1, 1]) {
      line(c, [[-0.6, s * 5], [1.4 + w * 2, s * (9 + w * 4)]], 3.8, RED);
      disc(c, 1.6 + w * 2.2, s * (10.2 + w * 4), 2, '#fff');
      disc(c, 2.6 + w * 2.4, s * (11.8 + w * 4), 1.9, '#1f5d3a');
    }
    oval(c, 0, 0, 4.6, 7.6, RED);
    oval(c, 3.4, 0, 4, 4.4, '#fff');
    disc(c, 0.4, 0, 5.1, '#fff');
    disc(c, 0, 0, 4.2, RED);
    poly(c, [[-0.5, -3.4], [-6.6, 2.4], [-0.5, 3.4]], '#c0230f');
    disc(c, -6.8, 2.6, 1.9, '#fff');
  });
}
export function stocking(c, x, y, full, s = 1) {
  at(c, x, y, -0.12, s, () => {
    line(c, [[0, -6.4], [0, -9]], 0.7, '#fff');
    c.beginPath();
    c.moveTo(-3, -5);
    c.lineTo(3, -5);
    c.lineTo(3, 2);
    c.quadraticCurveTo(9, 3, 8, 6.4);
    c.quadraticCurveTo(6.6, 8.4, 1, 7.6);
    c.quadraticCurveTo(-3.4, 7, -3, 2);
    c.closePath();
    c.fillStyle = '#23a05a';
    c.fill();
    if (full) { box(c, -2.6, -10, 5.2, 5, 0.6, '#ffd21c'); line(c, [[0, -10], [0, -5]], 1, RED); }
    disc(c, 6.8, 5.6, 1.9, '#fff');
    box(c, -4, -6.6, 8, 3.2, 1.2, '#fff');
  });
}
/** 長ぐつのそこの形（つま先が右）。 */
export function sole(c, x, y, a, s = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(-5.6, 0);
  c.bezierCurveTo(-5.6, -2.6, -2.6, -2.5, -1.4, -1.9);
  c.bezierCurveTo(0.2, -2.7, 5.6, -3.7, 5.8, 0);
  c.bezierCurveTo(5.6, 3.5, 0.2, 2.6, -1.4, 1.9);
  c.bezierCurveTo(-2.6, 2.5, -5.6, 2.6, -5.6, 0);
  c.restore();
}

/* ---- 1軒ぶんの絵 ---- */
export const LOOKS = {
  yui: { hair: '#5b3420', shirt: '#ffd21c', tails: true, quilt: '#ef7d9f' },
  kenta: { hair: '#2d2520', shirt: '#e5402a', quilt: '#f7b500' },
  baachan: { hair: '#2d2520', shirt: '#23a05a', quilt: '#d9483b' },
  futago: { hair: '#2d2520', shirt: '#1f7fd1', quilt: '#1f7fd1' },
  neko: { hair: '#7a4526', shirt: '#8b5fc7', tails: true, quilt: '#2b9a8c' },
  wana: { hair: '#2d2520', shirt: '#ff7a1c', quilt: '#e5402a' },
};
const HAIR = ['#2d2520', '#5b3420', '#7a4526'];
export function lookOf(house, i = 0) {
  if (house.id === 'futago' && i) return { ...LOOKS.futago, shirt: '#f27ea9', quilt: '#f27ea9' };
  if (LOOKS[house.id]) return LOOKS[house.id];
  const n = Number(house.id.slice(1)) + i * 3;
  return { hair: HAIR[n % 3], shirt: TOYS[(n + 1) % 5], quilt: TOYS[(n + 3) % 5], tails: n % 2 === 0 };
}
/**
 * 明かりのついた部屋。shown: 置かれたおもちゃの数（夕方のあいだ増えていく）。
 * beds: 'empty' まだ起きている / 'asleep' / 'up' おきあがった
 */
export function room(c, house, { things = house.things, beds = 'asleep', full = [], awake = -1 } = {}) {
  FLOOR[house.floor](c);
  // 窓の下のマット
  let k = 0;
  const order = ['creak', 'futon', 'tree', 'table', 'dad', 'string'];
  const rank = (t) => (order.includes(t.kind) ? order.indexOf(t.kind) : 9);
  for (const t of [...things].sort((a, b) => rank(a) - rank(b))) {
    if (t.kind === 'futon') {
      const i = k++;
      thing(c, t, { ...lookOf(house, i), empty: beds === 'empty', up: beds === 'up' && (awake < 0 || awake === i) });
    } else thing(c, t);
  }
  house.goals.forEach((q, i) => stocking(c, q.x, q.y - 3, full.includes(i)));
}
/** 部屋のまわり。壁と、窓と、外の雪。 */
export function walls(c) {
  c.fillStyle = '#7a4a2c';
  c.beginPath();
  c.rect(-WALL, -WALL, W + WALL * 2, H + WALL * 2);
  c.rect(0, 0, W, H);
  c.fill('evenodd');
  c.fillStyle = '#a56d44';
  c.beginPath();
  c.rect(-WALL + 1.4, -WALL + 1.4, W + WALL * 2 - 2.8, H + WALL * 2 - 2.8);
  c.rect(-1.4, -1.4, W + 2.8, H + 2.8);
  c.fill('evenodd');
  // 窓
  box(c, 22, H - 0.6, 56, WALL + 0.8, 0.6, '#fff4d8');
  box(c, 24, H + 0.8, 25, WALL - 2.4, 0.4, '#a9d3ea');
  box(c, 51, H + 0.8, 25, WALL - 2.4, 0.4, '#a9d3ea');
}

/* ---- 黒いクレヨン ---- */
/** 紙いっぱいに黒をぬる。ところどころ、ぬりむらが残る。 */
export function crayon(c, seed = 3) {
  c.save();
  c.fillStyle = BLACK;
  c.fillRect(-WALL - 2, -WALL - 2, W + WALL * 2 + 4, H + WALL * 2 + 4);
  const r = rng(seed);
  for (let i = 0; i < 260; i++) {
    const x = r() * W;
    const y = r() * H;
    line(c, [[x, y], [x + 4 + r() * 12, y - 3 - r() * 9]], 0.3 + r() * 0.5, i % 2 ? '#2a251f' : '#0c0a08');
  }
  c.restore();
}
/** けずって、下の色を出す。くつの形に、細い線を何本も。 */
export function scratchSole(c, x, y, a, seed) {
  const r = rng(seed * 31 + 5);
  c.save();
  c.globalCompositeOperation = 'destination-out';
  sole(c, x, y, a, 1.6);
  c.clip();
  for (let i = -14; i <= 14; i++) {
    const w = 0.55 + r() * 0.35;
    line(c, [[x + i * 0.75 - 7 + r(), y + 10], [x + i * 0.75 + 7 + r(), y - 10]], w, '#000');
  }
  c.restore();
  // はみ出した、ひっかききず
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 5; i++) {
    const t = a + (r() - 0.5) * 0.7;
    const s = (r() - 0.5) * 5;
    line(c, [[x - Math.cos(t) * 8 - Math.sin(t) * s, y - Math.sin(t) * 8 + Math.cos(t) * s], [x + Math.cos(t) * 5 - Math.sin(t) * s, y + Math.sin(t) * 5 + Math.cos(t) * s]], 0.35, '#000');
  }
  c.restore();
}
export function scratchLine(c, pts, w = 0.8) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  line(c, pts, w, '#000');
  c.restore();
}
export function scratchRing(c, x, y, r, w = 0.7) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.lineWidth = w;
  c.stroke();
  c.restore();
}
/** ふとんと、寝ている子の顔と、くつ下。はじめから、線でひっかいてある。 */
export function scratchBeds(c, house) {
  for (const t of house.things.filter((q) => q.kind === 'futon')) {
    const { x, y, w, h } = t;
    const m = x + w / 2;
    scratchLine(c, [[x, y + 1], [x + w, y], [x + w + 0.6, y + h], [x - 0.6, y + h - 0.6], [x, y + 1]]);
    scratchLine(c, [[x - 1, y + 15], [x + w + 1, y + 14.4]]);
    scratchRing(c, m, y + 9, 5.6);
    scratchLine(c, [[m - 3, y + 9.6], [m - 1.2, y + 9.8]], 0.7);
    scratchLine(c, [[m + 1.2, y + 9.8], [m + 3, y + 9.6]], 0.7);
    scratchLine(c, [[m - 0.8, y + 12.3], [m + 0.8, y + 12.3]], 0.7);
    for (let i = 0; i < 4; i++) scratchLine(c, [[x + 3 + i * 6, y + 20 + i * 5], [x + 6 + i * 6, y + 18 + i * 5]], 0.7);
  }
  for (const q of house.goals) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    stocking(c, q.x, q.y - 3, false, 1.12);
    c.restore();
  }
}
/** 斜めに行ったり来たりして、けずりとる（またはぬりつぶす）線。k は 0〜1。 */
export function scrub(c, k, erase) {
  const N = 9;
  const pts = [];
  for (let i = 0; i <= N; i++) pts.push([i % 2 ? W + 14 : -14, -16 + (i * (H + 34)) / N]);
  const all = k * N;
  const out = [];
  for (let i = 0; i <= N && i <= all; i++) out.push(pts[i]);
  const n = Math.floor(all);
  if (n < N) out.push([pts[n][0] + (pts[n + 1][0] - pts[n][0]) * (all - n), pts[n][1] + (pts[n + 1][1] - pts[n][1]) * (all - n)]);
  c.save();
  c.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
  // 筆のかすれ: 少しずつずれた、太さのちがう線をかさねる
  [[0, 25], [-13, 3], [13, 2.4], [-15.4, 0.9], [15.6, 1.2]].forEach(([d, w]) => line(c, out.map(([x, y]) => [x, y + d]), w, erase ? '#000' : BLACK));
  c.restore();
  return out[out.length - 1];
}
