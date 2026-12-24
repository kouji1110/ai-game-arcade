/* 皿の絵（ぜんぶ、その場で筆でかく）と、かけら・金の見せ方。長さは、皿の半径を1とする。 */
import { SHAPES, mulberry, shatter } from './logic.js';

const TAU = Math.PI * 2;
const GOSU = '#23539b';
const DEEP = '#173a74';

/* ---- 筆 ---- */
/** 太さの変わる線。w は数か、0〜1の場所ごとの太さ */
function brush(g, pts, w, color) {
  const q = pts.length < 4 ? pts : smooth(pts);
  const at = typeof w === 'function' ? w : (u) => w * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.1)));
  const [l, r] = [[], []];
  q.forEach(([x, y], i) => {
    const [a, b] = [q[Math.max(0, i - 1)], q[Math.min(q.length - 1, i + 1)]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const d = Math.hypot(dx, dy) || 1;
    const h = at(i / (q.length - 1)) / 2;
    l.push([x - (dy / d) * h, y + (dx / d) * h]);
    r.push([x + (dy / d) * h, y - (dx / d) * h]);
  });
  shape(g, [...l, ...r.reverse()], color);
}
function shape(g, pts, color) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
function smooth(p, steps = 7) {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  out.push(p[p.length - 1]);
  return out;
}
const dot = (g, x, y, r, color, s = 1, a = 0) => {
  g.beginPath();
  g.ellipse(x, y, r, r * s, a, 0, TAU);
  g.fillStyle = color;
  g.fill();
};
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const paint = (g, color) => {
  g.fillStyle = color;
  g.fillRect(-1.1, -1.1, 2.2, 2.2);
};

/* ---- 絵 ---- */
export const ART = {
  /** 皿いっぱいの、はねる魚 */
  sakana(g, luck) {
    paint(g, '#f3f3ea');
    for (let i = 0; i < 3; i++) brush(g, line(60, (u) => [Math.cos(u * TAU) * (0.93 - i * 0.045), Math.sin(u * TAU) * (0.93 - i * 0.045)]), i ? 0.008 : 0.022, GOSU);
    // 波
    for (const [x, y, w] of [[-0.62, 0.52, 0.5], [0.06, 0.7, 0.62], [-0.5, -0.56, 0.4], [0.5, -0.42, 0.34]])
      for (let j = 0; j < 3; j++) brush(g, line(8, (u) => [x + (u - 0.5) * w * (1 - j * 0.22), y + j * 0.05 + Math.sin(u * TAU * 1.5 + j) * 0.018]), 0.016, '#7da0cf');
    const spine = (u) => [-0.62 + u * 1.16, 0.26 * Math.sin(u * 3.3 + 0.35) - 0.06];
    const half = (u) => 0.28 * Math.sin(Math.PI * Math.min(1, u ** 0.72 * 0.93)) ** 0.62;
    const top = line(30, (u) => [spine(u)[0], spine(u)[1] - half(u)]);
    const low = line(30, (u) => [spine(u)[0], spine(u)[1] + half(u)]);
    // 尾とひれ
    const tail = spine(1);
    shape(g, smooth([[tail[0] - 0.12, tail[1] - 0.05], [tail[0] + 0.12, tail[1] - 0.17], [tail[0] + 0.3, tail[1] - 0.4], [tail[0] + 0.2, tail[1] - 0.04], [tail[0] + 0.34, tail[1] + 0.26], [tail[0] + 0.1, tail[1] + 0.12], [tail[0] - 0.12, tail[1] + 0.06]]), GOSU);
    shape(g, smooth([[-0.2, -0.16], [-0.08, -0.42], [0.2, -0.46], [0.34, -0.2], [0.1, -0.1]]), '#4b77b8');
    shape(g, smooth([[-0.18, 0.36], [-0.12, 0.62], [0.05, 0.6], [0.08, 0.36]]), '#4b77b8');
    shape(g, [...top, ...low.reverse()], '#dfe7f0');
    // うろこ
    g.save();
    g.beginPath();
    [...top, ...line(30, (u) => [spine(u)[0], spine(u)[1] + half(u)]).reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.clip();
    for (let i = 0; i < 19; i++)
      for (let j = -6; j < 7; j++) {
        const u = 0.3 + i * 0.038;
        const [x, y] = spine(u);
        const cy = y + (j + (i % 2) / 2) * 0.066;
        brush(g, line(8, (t) => [x + Math.cos(-1.3 + t * 2.6) * 0.045, cy + Math.sin(-1.3 + t * 2.6) * 0.036]), 0.013, j < -1 ? DEEP : GOSU);
      }
    shape(g, [...line(30, (u) => [spine(u)[0], spine(u)[1] - half(u)]), ...line(30, (u) => [spine(u)[0], spine(u)[1] - half(u) * 0.52]).reverse()], 'rgba(35,83,155,.45)');
    g.restore();
    brush(g, top, 0.026, DEEP);
    brush(g, line(30, (u) => [spine(u)[0], spine(u)[1] + half(u)]), 0.02, DEEP);
    brush(g, line(10, (t) => [-0.31 - Math.cos(-1.35 + t * 2.7) * -0.06, 0.1 + Math.sin(-1.35 + t * 2.7) * 0.2]), 0.026, DEEP);
    dot(g, -0.45, 0.04, 0.052, '#f3f3ea');
    dot(g, -0.44, 0.04, 0.03, DEEP);
    brush(g, [[-0.63, 0.12], [-0.57, 0.15], [-0.52, 0.14]], 0.018, DEEP);
    for (let i = 0; i < 6; i++) dot(g, -0.7 - luck() * 0.12, -0.1 - i * 0.07, 0.012 + luck() * 0.018, '#7da0cf');
  },
  /** たてじま。線の太さと色が、みんなちがう */
  shima(g, luck) {
    paint(g, '#f4eedf');
    const colors = [GOSU, '#b5452c', '#c9922a', '#3d6b4f', '#6d3b2c', GOSU, '#b5452c'];
    let x = -1.02;
    let i = 0;
    while (x < 1.02) {
      const w = [0.055, 0.018, 0.1, 0.03, 0.018, 0.075][i % 6] * (0.8 + luck() * 0.5);
      const p = luck() * 6;
      brush(g, line(14, (u) => [x + w / 2 + Math.sin(u * 4 + p) * 0.012, -1.05 + u * 2.1]), (u) => w * (0.9 + 0.16 * Math.sin(u * 9 + p)), colors[(i * 3 + (i >> 2)) % 7]);
      x += w + 0.045 + luck() * 0.045;
      i++;
    }
  },
  /** つばき */
  tsubaki(g, luck) {
    paint(g, '#f6f2e6');
    brush(g, [[-0.95, 0.62], [-0.6, 0.4], [-0.25, 0.3], [0.1, 0.02], [0.4, -0.1], [0.72, -0.5], [0.8, -0.62]], (u) => 0.055 * (1 - u * 0.6), '#5a4132');
    brush(g, [[-0.25, 0.3], [0.05, 0.5], [0.4, 0.58]], 0.03, '#5a4132');
    const leaf = (x, y, a, s, c) => {
      const p = (u, k) => {
        const [lx, ly] = [u * s, Math.sin(Math.PI * u ** 0.8) * s * 0.27 * k];
        return [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a)];
      };
      shape(g, [...line(12, (u) => p(u, 1)), ...line(12, (u) => p(1 - u, -1))], c);
      brush(g, line(5, (u) => p(u * 0.9, 0.06)), 0.012, '#dfe5c8');
    };
    for (const [x, y, a, s] of [[-0.55, 0.38, -2.2, 0.36], [-0.68, 0.46, 1.1, 0.34], [0.02, 0.1, -2.4, 0.4], [0.08, 0.06, 0.75, 0.36], [0.42, -0.1, -2.1, 0.36], [0.5, -0.18, 0.5, 0.38], [0.7, -0.46, -2.6, 0.32], [0.3, 0.55, 0.9, 0.28], [0.1, 0.5, 2.2, 0.3], [-0.25, 0.3, -1.5, 0.3]]) leaf(x, y, a, s, luck() < 0.5 ? '#2c5a43' : '#3f7550');
    const flower = (x, y, r) => {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + 0.3;
        dot(g, x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52, r * 0.56, i % 2 ? '#c9302a' : '#b8241f', 0.86, a);
        brush(g, line(4, (u) => [x + Math.cos(a + 0.12) * r * (0.35 + u * 0.55), y + Math.sin(a + 0.12) * r * (0.35 + u * 0.55)]), 0.012, '#e8796a');
      }
      dot(g, x, y, r * 0.34, '#f0b93a');
      for (let i = 0; i < 11; i++) dot(g, x + Math.cos(i * 2.4) * r * 0.2 * Math.sqrt(i / 4), y + Math.sin(i * 2.4) * r * 0.2 * Math.sqrt(i / 4), r * 0.05, '#fff3c4');
    };
    flower(-0.2, 0.0, 0.3);
    flower(0.42, -0.5, 0.25);
    flower(0.52, 0.42, 0.23);
    dot(g, -0.62, -0.02, 0.07, '#c9302a', 1.3);
    for (const [x, y] of [[-0.5, -0.56], [-0.36, -0.68], [0.0, -0.74], [-0.7, -0.36]]) dot(g, x, y, 0.028, '#e8a79c');
    brush(g, line(60, (u) => [Math.cos(u * TAU) * 0.925, Math.sin(u * TAU) * 0.925]), 0.016, '#b8241f');
  },
  /** 青海波 */
  nami(g) {
    paint(g, '#eef2f2');
    const r = 0.2;
    for (let j = -11; j < 13; j++)
      for (let i = -6; i < 7; i++) {
        const [x, y] = [i * r * 2 + (j % 2 ? r : 0), j * r * 0.5];
        dot(g, x, y, r, '#eef2f2');
        dot(g, x, y, r * 0.985, (i * 5 + j * 3) % 7 === 0 ? '#e7c768' : (i + j * 2) % 5 === 0 ? '#9db9dd' : '#eef2f2');
        for (const [k, w] of [[0.95, 0.024], [0.7, 0.016], [0.45, 0.014], [0.2, 0.012]]) {
          g.beginPath();
          g.arc(x, y, r * k, 0, TAU);
          g.strokeStyle = GOSU;
          g.lineWidth = w;
          g.stroke();
        }
      }
  },
  /** からくさ */
  karakusa(g) {
    paint(g, '#f2eddc');
    const c = '#2f6b52';
    const curl = (x, y, a, r, dir) => {
      brush(g, line(40, (u) => {
        const t = a + dir * u * 9.2;
        const d = r * (1 - u * 0.86);
        return [x + Math.cos(t) * d, y + Math.sin(t) * d];
      }), (u) => 0.036 * (1 - u * 0.45), c);
      const e = a + dir * 9.2;
      dot(g, x + Math.cos(e) * r * 0.14, y + Math.sin(e) * r * 0.14, 0.036, c);
      for (let i = 0; i < 4; i++) {
        const t = a + dir * (0.7 + i * 0.85);
        const d = r * (1.22 - i * 0.09);
        dot(g, x + Math.cos(t) * d, y + Math.sin(t) * d, 0.058, '#4f8c66', 0.42, t + dir * 0.9);
      }
    };
    [[-0.45, -0.42, 0.5, 0.3, 1], [0.28, -0.55, 2.6, 0.28, -1], [0.66, 0.02, 3.6, 0.25, 1], [0.02, 0.06, 0, 0.27, -1], [-0.62, 0.24, 5.4, 0.25, 1], [-0.18, 0.62, 5, 0.25, -1], [0.42, 0.56, 3.3, 0.26, 1]].forEach((q) => curl(...q));
    for (const [x, y] of [[-0.04, -0.3], [0.36, 0.18], [-0.32, 0.26], [-0.8, -0.1], [0.74, -0.42], [0.12, 0.84], [-0.12, -0.82]]) for (let i = 0; i < 5; i++) dot(g, x + Math.cos((i * TAU) / 5) * 0.045, y + Math.sin((i * TAU) / 5) * 0.045, 0.03, '#c8553a');
  },
  /** 白い皿。ふちの、さびた線だけ */
  shiro(g, luck) {
    paint(g, '#f4f2ea');
    for (let i = 0; i < 26; i++) dot(g, (luck() - 0.5) * 2, (luck() - 0.5) * 2, 0.004 + luck() * 0.005, '#b9a98a');
  },
  /** 月と、うさぎと、すすき */
  tsuki(g, luck) {
    paint(g, '#1d3158');
    for (let i = 0; i < 50; i++) dot(g, (luck() - 0.5) * 2, (luck() - 0.75) * 1.8, 0.005 + luck() * 0.008, '#cfd9ea');
    dot(g, 0.22, -0.2, 0.5, '#f1d98c');
    dot(g, 0.32, -0.36, 0.07, '#e3c56f');
    dot(g, 0.5, -0.12, 0.05, '#e3c56f');
    dot(g, 0.1, -0.42, 0.045, '#e3c56f');
    // 丘
    shape(g, [...smooth([[-1.1, 0.56], [-0.6, 0.38], [0, 0.3], [0.6, 0.44], [1.1, 0.36]]), [1.1, 1.1], [-1.1, 1.1]], '#14233f');
    // うさぎ
    const fur = '#f6f4ec';
    dot(g, 0.12, 0.17, 0.17, fur, 0.86);
    dot(g, -0.04, 0.0, 0.1, fur, 0.92);
    dot(g, -0.02, -0.17, 0.034, fur, 3, 0.18);
    dot(g, 0.06, -0.15, 0.034, fur, 3, 0.45);
    dot(g, 0.29, 0.2, 0.05, fur);
    dot(g, -0.02, 0.29, 0.05, fur, 0.6);
    dot(g, -0.075, -0.015, 0.016, '#b8322a');
    // すすき
    for (let i = 0; i < 9; i++) {
      const x = -0.88 + i * 0.066 + luck() * 0.03;
      const [tx, ty] = [x + 0.06 + luck() * 0.12, -0.46 + luck() * 0.5];
      brush(g, [[x, 0.95], [x + 0.03, 0.4], [(x + tx) / 2, ty + 0.12], [tx, ty]], 0.018, '#c9b273');
      for (let j = 0; j < 7; j++) brush(g, [[tx - j * 0.026, ty + j * 0.045], [tx + 0.06 - j * 0.02, ty + j * 0.05 + 0.02], [tx + 0.1 - j * 0.02, ty + 0.08 + j * 0.05]], 0.015, '#efe0ae');
    }
  },
  /** 山と海と、舟 */
  yama(g, luck) {
    paint(g, '#efe6cf');
    dot(g, 0.5, -0.56, 0.15, '#c6402e');
    for (const [y, x, w] of [[-0.4, -0.55, 0.7], [-0.28, 0.35, 0.8], [-0.7, 0, 0.5]]) for (let i = 0; i < 3; i++) brush(g, line(6, (u) => [x + (u - 0.5) * w + i * 0.06, y + i * 0.035 + Math.sin(u * 5) * 0.012]), 0.014, '#b9a57e');
    const hill = (p, c, snow) => {
      const q = smooth(p);
      shape(g, [...q, [p[p.length - 1][0], 0.32], [p[0][0], 0.32]], c);
      if (snow) shape(g, snow, '#f8f5ea');
    };
    hill([[-0.2, 0.32], [0.16, -0.02], [0.45, -0.14], [0.72, 0.08], [1.1, 0.24]], '#8ea48c');
    hill([[-1.1, 0.26], [-0.75, 0.0], [-0.4, -0.5], [-0.26, -0.56], [-0.12, -0.44], [0.18, 0.08], [0.46, 0.32]], '#3e5f73', [[-0.49, -0.36], [-0.4, -0.5], [-0.26, -0.565], [-0.12, -0.44], [-0.04, -0.3], [-0.12, -0.34], [-0.17, -0.25], [-0.26, -0.36], [-0.33, -0.26], [-0.4, -0.35]]);
    shape(g, [[-1.1, 0.24], [1.1, 0.24], [1.1, 1.1], [-1.1, 1.1]], '#c9d5cb');
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 6; i++) {
        const x = -0.95 + i * 0.36 + (j % 2) * 0.17 + luck() * 0.06;
        const y = 0.34 + j * 0.085;
        brush(g, line(6, (u) => [x + u * 0.2, y + Math.sin(u * TAU) * 0.013]), 0.013, '#5d8390');
      }
    // 舟
    shape(g, smooth([[0.2, 0.5], [0.32, 0.6], [0.62, 0.6], [0.78, 0.47], [0.5, 0.52]]), '#6a4128');
    shape(g, [[0.46, 0.5], [0.44, 0.1], [0.72, 0.18], [0.7, 0.46]], '#f8f5ea');
    brush(g, [[0.45, 0.52], [0.45, 0.06]], 0.018, '#6a4128');
    for (const y of [0.22, 0.32, 0.41]) brush(g, [[0.46, y - 0.02], [0.71, y + 0.03]], 0.01, '#b9a57e');
    // 松
    brush(g, [[-0.98, 0.9], [-0.78, 0.62], [-0.72, 0.36], [-0.52, 0.2]], 0.055, '#5b3b28');
    for (const [x, y, r] of [[-0.52, 0.14, 0.17], [-0.78, 0.26, 0.15], [-0.62, 0.42, 0.14], [-0.86, 0.5, 0.13]]) {
      dot(g, x, y, r, '#2f5a45', 0.52);
      for (let i = 0; i < 8; i++) brush(g, [[x + (i - 3.5) * r * 0.24, y + 0.03], [x + (i - 3.5) * r * 0.27, y - r * 0.44]], 0.011, '#7fa584');
    }
    for (const [x, y] of [[0.05, -0.62], [0.17, -0.7], [0.2, -0.56]]) brush(g, [[x - 0.05, y - 0.02], [x - 0.02, y - 0.03], [x, y], [x + 0.02, y - 0.03], [x + 0.055, y - 0.015]], 0.013, '#4a4038');
  },
  /** 前にも割れた皿: 青磁に、50年前の金 */
  mae(g) {
    paint(g, '#a9c4b4');
    for (let i = 0; i < 3; i++) brush(g, line(60, (u) => [Math.cos(u * TAU) * (0.62 + i * 0.022), Math.sin(u * TAU) * (0.62 + i * 0.022)]), 0.008, '#8fae9d');
    for (let i = 0; i < 24; i++) {
      const a = (i * TAU) / 24;
      brush(g, line(8, (u) => [Math.cos(a + 0.12 * Math.sin(u * 3)) * (0.68 + u * 0.26), Math.sin(a + 0.12 * Math.sin(u * 3)) * (0.68 + u * 0.26)]), 0.014, '#92b1a0');
    }
    const old = shatter({ hit: [0.34, 0.24], n: 7, seed: 1976 });
    for (const c of old.cracks) goldLine(g, c, 0.024);
  },
  /** 水玉 */
  mizutama(g) {
    paint(g, '#f4f1e6');
    for (const [ring, n, r] of [[0, 1, 0.15], [0.36, 6, 0.115], [0.68, 11, 0.1], [0.95, 17, 0.075]])
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n + ring * 2;
        const c = [GOSU, '#c4523a', '#d6a034'][(i * 2 + n) % 3];
        dot(g, Math.cos(a) * ring, Math.sin(a) * ring, r, c, 0.94, a);
        dot(g, Math.cos(a) * ring - r * 0.1, Math.sin(a) * ring - r * 0.1, r * 0.42, '#f4f1e6');
      }
  },
  /** 市松。1ますごとに、かき方がちがう */
  ichimatsu(g, luck) {
    paint(g, '#f1e8d2');
    const s = 0.25;
    for (let j = -4; j < 4; j++)
      for (let i = -4; i < 4; i++) {
        const [x, y] = [i * s, j * s];
        if ((i + j) % 2) {
          const e = () => (luck() - 0.5) * 0.022;
          shape(g, [[x + e(), y + e()], [x + s + e(), y + e()], [x + s + e(), y + s + e()], [x + e(), y + s + e()]], ['#7a4a2c', '#8d5a34', DEEP][Math.floor(luck() * 3)]);
        } else {
          const k = Math.floor(luck() * 4);
          const [cx, cy] = [x + s / 2, y + s / 2];
          if (k === 0) for (let q = 0; q < 4; q++) brush(g, [[x + 0.04, y + 0.05 + q * 0.05], [x + s - 0.04, y + 0.05 + q * 0.05]], 0.012, '#7a4a2c');
          if (k === 1) for (let q = 0; q < 5; q++) dot(g, cx + Math.cos((q * TAU) / 5) * 0.05, cy + Math.sin((q * TAU) / 5) * 0.05, 0.036, '#c4523a');
          if (k === 2) brush(g, line(20, (u) => [cx + Math.cos(u * 11) * 0.08 * (1 - u * 0.8), cy + Math.sin(u * 11) * 0.08 * (1 - u * 0.8)]), 0.014, DEEP);
        }
      }
  },
};
/** 名前（読み上げと、呼び継ぎのボタン） */
export const ART_NAMES = { sakana: 'さかな', shima: 'しま', tsubaki: 'つばき', nami: '波', karakusa: 'からくさ', shiro: '白', tsuki: '月', yama: '山', mae: '青磁', mizutama: '水玉', ichimatsu: '市松' };
const RIMS = { shiro: '#8a5436', tsuki: '#0f1c36', yama: '#6a4128', shima: '#6d3b2c', karakusa: '#2f6b52', nami: DEEP, mizutama: '#c4523a', ichimatsu: '#5b3820', mae: '#7f9f8e' };

export function rimPath(g, shapeName, k = 1) {
  const f = SHAPES[shapeName ?? 'maru'];
  g.beginPath();
  for (let i = 0; i <= 180; i++) {
    const a = (i * TAU) / 180;
    g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * f(a) * k, Math.sin(a) * f(a) * k);
  }
  g.closePath();
}
const canvas = (w, h = w) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const store = new Map();
/** 皿1枚の絵。size は、皿の直径（画面の点）。絵は 1.05 の余白つき */
export const EDGE = 1.05;
export function plateArt(art, shapeName, size) {
  const key = `${art}/${shapeName}/${Math.round(size)}`;
  if (store.has(key)) return store.get(key);
  if (store.size > 14) store.delete(store.keys().next().value);
  const cv = canvas(size * EDGE);
  const g = cv.getContext('2d');
  g.translate(cv.width / 2, cv.width / 2);
  g.scale(size / 2, size / 2);
  g.lineCap = g.lineJoin = 'round';
  g.save();
  rimPath(g, shapeName);
  g.clip();
  ART[art](g, mulberry(art.length * 97 + art.charCodeAt(0)));
  // うわぐすり: 見こみのくぼみと、ふちの立ち上がり
  const pool = g.createRadialGradient(-0.12, -0.16, 0.1, 0, 0, 1.05);
  pool.addColorStop(0, 'rgba(255,255,255,.13)');
  pool.addColorStop(0.66, 'rgba(255,255,255,0)');
  pool.addColorStop(0.74, 'rgba(38,48,70,.11)');
  pool.addColorStop(0.8, 'rgba(255,255,255,.1)');
  pool.addColorStop(1, 'rgba(30,38,60,.16)');
  g.fillStyle = pool;
  g.fillRect(-1.1, -1.1, 2.2, 2.2);
  g.restore();
  if (RIMS[art]) {
    rimPath(g, shapeName, 0.988);
    g.strokeStyle = RIMS[art];
    g.lineWidth = 0.026;
    g.stroke();
  }
  store.set(key, cv);
  return cv;
}
export const outline = (g, pts) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
};

/* ---- 金 ---- */
export const GOLD = 0.029;
/** 金の線。light は光の来る向き。線の向きによって、光る所が変わる */
export function goldLine(g, pts, w, upto = 1) {
  const n = Math.max(2, Math.ceil(pts.length * upto));
  goldSegs(g, pts.slice(0, n - 1).map((a, i) => ({ a, b: pts[i + 1] })), w, 0.8);
}
export function goldSegs(g, segs, w, light) {
  g.lineCap = 'round';
  const width = ({ a }) => w * (0.82 + 0.3 * Math.sin(a[0] * 23 + a[1] * 17) + 0.14 * Math.sin(a[0] * 61 - a[1] * 47));
  const go = (color, k, dx = 0, dy = 0) => {
    g.strokeStyle = color;
    for (const s of segs) {
      g.lineWidth = Math.max(0.004, width(s) * k);
      g.beginPath();
      g.moveTo(s.a[0] + dx, s.a[1] + dy);
      g.lineTo(s.b[0] + dx, s.b[1] + dy);
      g.stroke();
    }
  };
  go('#6b2f12', 1.3, w * 0.08, w * 0.12);
  go('#c98d17', 1.06);
  go('#e9b93a', 0.66, -w * 0.08, -w * 0.1);
  for (const s of segs) {
    const a = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
    const k = Math.abs(Math.cos(a - light + s.a[0] * 0.5)) ** 9;
    if (k < 0.05) continue;
    g.strokeStyle = `rgba(255,250,214,${k.toFixed(2)})`;
    g.lineWidth = Math.max(0.004, width(s) * 0.5);
    g.beginPath();
    g.moveTo(s.a[0] - w * 0.1, s.a[1] - w * 0.12);
    g.lineTo(s.b[0] - w * 0.1, s.b[1] - w * 0.12);
    g.stroke();
  }
}
/** 借りた絵を、穴の形に。d = { art, x, y, r }（r は45度きざみ、x・y は皿の中のずれ） */
export function patch(g, piece, d, size) {
  g.save();
  outline(g, piece.outline);
  g.clip();
  g.translate(piece.c[0] + d.x, piece.c[1] + d.y);
  g.rotate((d.r * TAU) / 8);
  const cv = plateArt(d.art, 'maru', size);
  g.drawImage(cv, -EDGE, -EDGE, EDGE * 2, EDGE * 2);
  g.restore();
}
/** できあがった皿（食器棚、結果の絵）。g は、皿のまん中が原点、半径が1 */
export function mended(g, plate, segs, size, light = 0.8) {
  const cv = plateArt(plate.art, plate.shape ?? 'maru', size);
  g.drawImage(cv, -EDGE, -EDGE, EDGE * 2, EDGE * 2);
  if (plate.lost >= 0 && plate.patch) patch(g, plate.pieces[plate.lost], plate.patch, size);
  goldSegs(g, segs, GOLD, light);
}
