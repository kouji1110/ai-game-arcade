// 4つの場所。道を進むと、百貨店 → 夜の水族館 → 駅の地下 → 温泉旅館。
// ここは壁、屋根、地下、出入口だけ。床・穴・看板は draw.js で、どこでも同じように読める色にする。
import { H, N, SLAB } from './sim.js';

export const FONT = "'Yuka', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
export const INK = '#15203a';
export const box = (p, x, y, w, h, r = 0) => {
  p.beginPath();
  p.roundRect(x, y, w, h, r);
  p.fill();
};
export const line = (p, pts, w, color) => {
  p.strokeStyle = color;
  p.lineWidth = w;
  p.lineCap = 'round';
  p.lineJoin = 'round';
  p.beginPath();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.stroke();
};
export function text(p, s, x, y, px, color, align = 'center') {
  p.fillStyle = color;
  p.font = `900 ${px}px ${FONT}`;
  p.textAlign = align;
  p.textBaseline = 'middle';
  p.fillText(s, x, y);
}
const fill = (p, color, x, y, w, h, r = 0) => {
  p.fillStyle = color;
  box(p, x, y, w, h, r);
};
const oval = (p, color, x, y, rx, ry = rx, turn = 0) => {
  p.fillStyle = color;
  p.beginPath();
  p.ellipse(x, y, rx, ry, turn, 0, 7);
  p.fill();
};
const poly = (p, color, pts) => {
  p.fillStyle = color;
  p.beginPath();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.fill();
};
const clip = (p, x, y, w, h, draw) => {
  p.save();
  p.beginPath();
  p.rect(x, y, w, h);
  p.clip();
  draw();
  p.restore();
};
const frac = (v) => v - Math.floor(v);

/** 建物の上の看板 */
function roofSign(p, z, roof, name, plate, ink, legs = plate) {
  if (!name) return;
  const { u, x: X } = z;
  const w = 3.3 * u;
  const mid = X + (N * u) / 2;
  for (const a of [-1.2, 1.2]) line(p, [[mid + a * u, roof - 0.22 * u], [mid + a * u, roof - 0.08 * u]], 0.06 * u, legs);
  fill(p, plate, mid - w / 2, roof - 0.72 * u, w, 0.52 * u, 0.06 * u);
  text(p, name, mid, roof - 0.45 * u, 0.34 * u, ink);
}

/* 百貨店 */
const depart = {
  name: 'となり百貨店',
  short: '百貨店',
  chrome: '#2458e6',
  sky: '#2458e6',
  under: '#15203a',
  basement: '#26324f',
  frame: '#ffffff',
  slab: ['#8a93a8', '#c3cad8'],
  label: '#15203a99',
  mark: INK,
  tint: 0.3,
  glass: ['rgb(150 215 232 / 0.6)', '#3c8ea6'],
  walls: [['#f7efe0', '#ecdfc6'], ['#dcefe6', '#c8e2d6'], ['#f9ddd2', '#f0c9ba']],
  hole(f) {
    return this.walls[f % 3][0];
  },
  wall(p, z, f, top) {
    const { u, x: X } = z;
    const [a, b] = this.walls[f % 3];
    fill(p, a, X, top, N * u, H * u);
    fill(p, b, X, top + (H - 0.5) * u, N * u, 0.5 * u);
    // 柱と、商品のたな
    for (const c of [2.2, 4.1]) {
      fill(p, b, X + c * u, top + 0.55 * u, 1.3 * u, 0.06 * u);
      for (let i = 0; i < 4; i += 1) fill(p, b, X + (c + 0.08 + i * 0.3) * u, top + (0.55 - 0.16 - ((i + f) % 3) * 0.05) * u, 0.2 * u, (0.16 + ((i + f) % 3) * 0.05) * u, 0.03 * u);
    }
  },
  over(p, z, more, roof) {
    const { u, x: X } = z;
    if (more) {
      fill(p, this.frame, X - 0.12 * u, roof - 0.12 * u, (N + 0.24) * u, more * 1.3 * u + 0.12 * u);
      for (let i = 0; i < more; i += 1) for (let c = 0; c < N; c += 1) {
        const wx = X + (c + 0.1) * u;
        const wy = roof + (i * 1.3 + 0.18) * u;
        fill(p, '#b9c8ee', wx, wy, 0.8 * u, 0.9 * u);
        // 半分だけ下りたブラインド
        fill(p, '#dfe7fa', wx, wy, 0.8 * u, ((c * 7 + i * 5) % 4) * 0.2 * u + 0.15 * u);
      }
    }
    if (roof > 0.8 * u) roofSign(p, z, roof, this.quiet ? '' : this.name, '#ffffff', '#2458e6');
  },
  outside() {},
  door(p, x, y, u, out) {
    const color = out ? '#0a8a4a' : '#59657f';
    fill(p, color, x + 0.12 * u, y - 1.18 * u, 0.76 * u, 1.18 * u);
    fill(p, out ? '#c9f3da' : '#59657f', x + 0.2 * u, y - 1.1 * u, 0.6 * u, 1.1 * u);
    if (out) line(p, [[x + 0.5 * u, y - 1.08 * u], [x + 0.5 * u, y - 0.02 * u]], 0.025 * u, '#0a8a4a');
  },
};

/* 夜の水族館 */
/** 大きな魚。目はいつも、歩いている人を見る */
function bigFish(p, x, y, u, dir, eye, now) {
  const tail = Math.sin(now * 2.2) * 0.08 * u;
  p.save();
  p.translate(x, y);
  p.scale(dir, 1);
  poly(p, '#6fa9bd', [[-0.45 * u, 0], [-0.82 * u, -0.3 * u + tail], [-0.72 * u, tail * 0.5], [-0.82 * u, 0.28 * u + tail]]);
  poly(p, '#6fa9bd', [[-0.2 * u, -0.25 * u], [0.02 * u, -0.48 * u], [0.22 * u, -0.26 * u]]);
  oval(p, '#9cccd8', 0, 0, 0.56 * u, 0.3 * u);
  oval(p, '#6fa9bd', -0.02 * u, 0.1 * u, 0.15 * u, 0.07 * u, 0.5);
  line(p, [[0.36 * u, 0.12 * u], [0.5 * u, 0.09 * u]], 0.028 * u, INK);
  p.restore();
  const ex = x + dir * 0.27 * u;
  const ey = y - 0.06 * u;
  oval(p, '#ffffff', ex, ey, 0.12 * u);
  const a = Math.atan2(eye[1] - ey, eye[0] - ex);
  oval(p, INK, ex + Math.cos(a) * 0.055 * u, ey + Math.sin(a) * 0.055 * u, 0.058 * u);
}
const WATER = [['#2f7f9f', '#4999b4'], ['#2d8490', '#479fa8'], ['#3a74a2', '#548fba']];
const aqua = {
  name: 'となり水族館',
  short: '夜の水族館',
  chrome: '#101f45',
  sky: '#0a1533',
  under: '#060d22',
  basement: '#111d3f',
  frame: '#1b2d5a',
  slab: ['#93a3c0', '#dde5f2'],
  label: '#ffffffcc',
  mark: '#ffffff',
  tint: 0.46,
  glass: ['rgb(225 250 255 / 0.6)', '#ffffff'],
  hole() {
    return '#0f1c3d';
  },
  wall(p, z, f, top, o) {
    const { u, x: X } = z;
    const [a, b] = WATER[f % 3];
    fill(p, this.frame, X, top, N * u, H * u);
    const tx = X + 0.06 * u;
    const ty = top + (SLAB + 0.08) * u;
    const tw = (N - 0.12) * u;
    const th = (H - SLAB - 0.16) * u;
    clip(p, tx, ty, tw, th, () => {
      fill(p, a, tx, ty, tw, th);
      // 水面
      p.fillStyle = b;
      p.beginPath();
      p.moveTo(tx, ty);
      for (let i = 0; i <= 24; i += 1) p.lineTo(tx + (i / 24) * tw, ty + (0.2 + Math.sin(i * 1.3 + o.now * 1.4) * 0.035) * u);
      p.lineTo(tx + tw, ty);
      p.fill();
      // 砂と海そう
      for (let i = 0; i < 7; i += 1) {
        const sx = tx + (0.2 + i * 0.93 + (f % 2) * 0.3) * u;
        const sway = Math.sin(o.now * 1.1 + i) * 0.07 * u;
        const tall = (0.32 + ((i * 5 + f) % 3) * 0.17) * u;
        const bed = ty + th;
        p.strokeStyle = '#1f6272';
        p.lineWidth = 0.08 * u;
        p.lineCap = 'round';
        p.beginPath();
        p.moveTo(sx, bed);
        p.quadraticCurveTo(sx - sway, bed - tall * 0.55, sx + sway, bed - tall);
        p.stroke();
        oval(p, '#1f6272', sx + 0.4 * u, bed, 0.3 * u, 0.1 * u);
      }
      // 小さな魚のむれ
      for (let i = 0; i < 5; i += 1) {
        const q = frac(o.now * 0.035 + f * 0.37 + i * 0.022);
        const fx = tx + tw - q * (tw + u) + (i % 2) * 0.12 * u;
        const fy = ty + (0.34 + i * 0.09) * u;
        oval(p, '#b5e2ea', fx, fy, 0.075 * u, 0.04 * u);
        poly(p, '#b5e2ea', [[fx + 0.06 * u, fy], [fx + 0.13 * u, fy - 0.045 * u], [fx + 0.13 * u, fy + 0.045 * u]]);
      }
      // 大きな魚は、行ったり来たり
      const sweep = Math.sin(o.now * 0.17 + f * 2.1 + 0.6);
      const dir = Math.cos(o.now * 0.17 + f * 2.1 + 0.6) > 0 ? 1 : -1;
      const fx = X + (N / 2 + sweep * (N / 2 - 1.8)) * u;
      bigFish(p, fx, ty + 0.6 * u, 1.35 * u, dir, o.eye, o.now);
    });
    for (const c of [2, 4]) fill(p, this.frame, X + (c - 0.035) * u, ty, 0.07 * u, th);
  },
  over(p, z, more, roof, o) {
    const { u, x: X } = z;
    if (more) {
      const h = more * 1.3 * u;
      fill(p, this.frame, X - 0.12 * u, roof - 0.12 * u, (N + 0.24) * u, h + 0.12 * u);
      clip(p, X + 0.06 * u, roof + 0.06 * u, (N - 0.12) * u, h - 0.18 * u, () => {
        fill(p, '#173d70', X, roof, N * u, h);
        for (let i = 0; i < more * 4; i += 1) {
          const jx = X + (0.45 + ((i * 2.3) % 5.3)) * u;
          const jy = roof + frac(i * 0.29 - o.now * 0.025) * (h + 0.6 * u) - 0.2 * u;
          const beat = 1 + Math.sin(o.now * 2 + i) * 0.12;
          const r = (0.17 + (i % 3) * 0.04) * u;
          p.fillStyle = i % 3 ? '#cfe3ff' : '#ffc7d9';
          p.beginPath();
          p.ellipse(jx, jy, r * beat, r / beat, 0, Math.PI, 0);
          p.fill();
          for (const a of [-0.55, 0, 0.55]) line(p, [[jx + a * r, jy], [jx + a * r + Math.sin(o.now * 2 + i + a) * 0.05 * u, jy + r * 0.8], [jx + a * r, jy + r * 1.5]], 0.022 * u, i % 3 ? '#cfe3ff' : '#ffc7d9');
        }
      });
      for (const c of [2, 4]) fill(p, this.frame, X + (c - 0.04) * u, roof, 0.08 * u, h - 0.1 * u);
    }
    if (roof > 0.8 * u) roofSign(p, z, roof, this.quiet ? '' : this.name, '#dff4ff', '#101f45');
  },
  outside(p, z, o) {
    const { u } = z;
    for (let i = 0; i < 26; i += 1) {
      const x = frac(i * 0.618) * z.w;
      const y = (1 - frac(i * 0.377 + o.now * 0.02)) * z.h;
      p.strokeStyle = '#35508c';
      p.lineWidth = 2;
      p.beginPath();
      p.arc(x, y, (0.03 + (i % 4) * 0.018) * u, 0, 7);
      p.stroke();
    }
  },
  door(p, x, y, u, out) {
    // まるい入口のトンネル
    const arch = (color, side, top) => {
      p.fillStyle = color;
      p.beginPath();
      p.roundRect(x + side * u, y - top * u, (1 - side * 2) * u, top * u, [(0.5 - side) * u, (0.5 - side) * u, 0, 0]);
      p.fill();
    };
    arch(out ? '#27c787' : '#8395c4', 0.06, 1.24);
    arch(out ? '#d5fff0' : '#2a3a66', 0.19, 1.11);
    if (out) for (const [dx, dy] of [[0.36, 0.3], [0.62, 0.55], [0.44, 0.8]]) oval(p, '#27c787', x + dx * u, y - dy * u, 0.04 * u);
  },
};

/* 駅の地下 */
const station = {
  name: 'となり駅',
  short: '駅の地下',
  chrome: '#343c4a',
  sky: '#5b5f69',
  under: '#3a3d46',
  basement: '#23262f',
  frame: '#2f3542',
  slab: ['#7e879b', '#c6ccda'],
  label: '#15203a99',
  mark: INK,
  tint: 0.32,
  glass: ['rgb(130 200 225 / 0.65)', '#2c7d99'],
  hole() {
    return '#343c4a';
  },
  wall(p, z, f, top, o) {
    const { u, x: X } = z;
    fill(p, '#e4ebe6', X, top, N * u, H * u);
    const t = 0.25 * u;
    for (let j = 1; j < 8; j += 1) line(p, [[X, top + j * t], [X + N * u, top + j * t]], 1, '#c4d1cb');
    for (let j = 0; j < 8; j += 1) for (let i = 0; i <= N * 2; i += 1) line(p, [[X + Math.min(N, i * 0.5 + (j % 2) * 0.25) * u, top + j * t], [X + Math.min(N, i * 0.5 + (j % 2) * 0.25) * u, top + (j + 1) * t]], 1, '#c4d1cb');
    fill(p, ['#ee7f2d', '#2b9c74', '#7a68c8'][f % 3], X, top + 0.86 * u, N * u, 0.11 * u);
    // コインロッカー
    const lx = X + (f % 2 ? 1.25 : 3.05) * u;
    for (let i = 0; i < 5; i += 1) for (let j = 0; j < 2; j += 1) {
      const x = lx + i * 0.36 * u;
      const y = top + (1.14 + j * 0.43) * u;
      fill(p, '#aab9ca', x, y, 0.34 * u, 0.41 * u, 0.02 * u);
      fill(p, (i * 3 + j + f) % 4 ? '#6d7d92' : '#e8574a', x + 0.24 * u, y + 0.16 * u, 0.05 * u, 0.09 * u, 0.02 * u);
      line(p, [[x + 0.06 * u, y + 0.08 * u], [x + 0.16 * u, y + 0.08 * u]], 0.02 * u, '#6d7d92');
    }
    // 発車の案内板。字は読めない
    const bx = X + (f % 2 ? 3.5 : 1.85) * u;
    const by = top + 0.34 * u;
    for (const a of [0.25, 1.45]) line(p, [[bx + a * u, top], [bx + a * u, by]], 0.03 * u, '#2f3542');
    fill(p, '#1c222e', bx, by, 1.7 * u, 0.46 * u, 0.05 * u);
    for (let j = 0; j < 3; j += 1) {
      const y = by + (0.11 + j * 0.12) * u;
      fill(p, '#ffa63d', bx + 0.1 * u, y - 0.03 * u, 0.24 * u, 0.06 * u);
      for (let i = 0; i < 6; i += 1) if ((i * 5 + j * 3 + f + Math.floor(o.now * 0.5 + j)) % 7) fill(p, '#ffffff', bx + (0.44 + i * 0.1) * u, y - 0.03 * u, 0.06 * u, 0.06 * u);
      fill(p, j ? '#5fe0a0' : '#ff6b5e', bx + 1.34 * u, y - 0.03 * u, 0.26 * u, 0.06 * u);
    }
  },
  over(p, z, more, roof, o) {
    const { u, x: X } = z;
    if (more) {
      const h = more * 1.3 * u;
      fill(p, this.frame, X - 0.12 * u, roof - 0.12 * u, (N + 0.24) * u, h + 0.12 * u);
      for (let i = 0; i < more; i += 1) {
        const y = roof + i * 1.3 * u;
        clip(p, X, y + 0.1 * u, N * u, 1.1 * u, () => {
          fill(p, '#1c202b', X, y, N * u, 1.3 * u);
          for (let c = 0; c < N; c += 1) fill(p, '#ffe58a', X + (c + 0.42) * u, y + 0.2 * u, 0.16 * u, 0.06 * u);
          if (i % 2) {
            // ホームの広告とベンチ。字はない
            fill(p, '#d5ddda', X, y + 0.1 * u, N * u, 1.01 * u);
            for (let c = 0; c < 3; c += 1) {
              const ax = X + (c * 2 + 0.35) * u;
              fill(p, '#2f3542', ax, y + 0.26 * u, 1.3 * u, 0.58 * u, 0.04 * u);
              fill(p, ['#6fb7e8', '#f4a15d', '#8fd1a3'][c], ax + 0.05 * u, y + 0.31 * u, 1.2 * u, 0.48 * u);
              oval(p, '#ffffff', ax + [0.35, 0.95, 0.6][c] * u, y + 0.55 * u, 0.14 * u);
              fill(p, '#5b6478', ax + 0.1 * u, y + 0.93 * u, 1.1 * u, 0.07 * u, 0.02 * u);
              for (const d of [0.18, 1.06]) fill(p, '#5b6478', ax + d * u, y + 0.98 * u, 0.05 * u, 0.13 * u);
            }
            fill(p, '#8b93a3', X, y + 1.11 * u, N * u, 0.05 * u);
            return;
          }
          // ときどき電車が通る
          const q = frac(o.now / (9 + i * 3) + 0.4) * 2.2;
          const tx = X + 6 * u - q * 7 * u;
          for (let k = 0; k < 3; k += 1) {
            const cx = tx + k * 2.34 * u;
            fill(p, '#dfe4ec', cx, y + 0.34 * u, 2.28 * u, 0.74 * u, 0.1 * u);
            fill(p, '#ee7f2d', cx, y + 0.82 * u, 2.28 * u, 0.1 * u);
            for (let w = 0; w < 4; w += 1) fill(p, '#3b4a6b', cx + (0.14 + w * 0.53) * u, y + 0.44 * u, 0.4 * u, 0.3 * u, 0.04 * u);
          }
          fill(p, '#8b93a3', X, y + 1.11 * u, N * u, 0.05 * u);
        });
      }
    }
    if (roof > 0.8 * u) {
      roofSign(p, z, roof, this.quiet ? '' : this.name, '#ffffff', '#23262f', '#2f3542');
      fill(p, '#ee7f2d', X + (N / 2 - 1.65) * u, roof - 0.28 * u, 3.3 * u, 0.06 * u);
    }
  },
  outside(p, z) {
    // 土の中の、くだと石
    const { u } = z;
    for (let i = 0; i < 40; i += 1) oval(p, '#4a4e57', frac(i * 0.618) * z.w, frac(i * 0.377 + 0.11) * z.h, (0.05 + (i % 3) * 0.03) * u, (0.035 + (i % 2) * 0.02) * u);
  },
  door(p, x, y, u, out) {
    // 出口は、地上への階段
    fill(p, out ? '#0a8a4a' : '#59657f', x + 0.08 * u, y - 1.2 * u, 0.84 * u, 1.2 * u);
    fill(p, out ? '#1f3a33' : '#3d475c', x + 0.16 * u, y - 1.12 * u, 0.68 * u, 1.12 * u);
    if (out) for (let i = 0; i < 6; i += 1) fill(p, ['#4d6a61', '#66867b', '#84a498', '#a5c3b6', '#c8e2d6', '#eafff4'][i], x + (0.16 + i * 0.07) * u, y - (i + 1) * 0.17 * u, (0.68 - i * 0.07) * u, 0.15 * u);
  },
};

/* 温泉旅館 */
function steam(p, x, y, u, now, seed) {
  p.save();
  for (let i = 0; i < 4; i += 1) {
    const q = frac(now * 0.14 + i * 0.25 + seed);
    p.globalAlpha = Math.min(1, q * 5) * (1 - q * q);
    const cx = x + Math.sin(q * 5 + i) * 0.12 * u;
    const cy = y - q * 0.85 * u;
    const r = (0.08 + q * 0.12) * u;
    oval(p, '#ffffff', cx, cy, r);
    oval(p, '#ffffff', cx + r * 0.9, cy + r * 0.3, r * 0.7);
  }
  p.restore();
}
const ryokan = {
  name: 'となり温泉',
  short: '温泉旅館',
  chrome: '#4a2a1c',
  sky: '#342a66',
  under: '#27180f',
  basement: '#3b2417',
  frame: '#5c361f',
  slab: ['#c1864f', '#f3d9a8'],
  label: '#15203a99',
  mark: INK,
  tint: 0.34,
  glass: ['rgb(125 195 220 / 0.65)', '#24708c'],
  hole() {
    return '#3b2417';
  },
  wall(p, z, f, top, o) {
    const { u, x: X } = z;
    fill(p, '#e9d8b4', X, top, N * u, H * u);
    const waist = top + 1.45 * u;
    fill(p, '#a86d40', X, waist, N * u, top + H * u - waist);
    for (let i = 1; i < N * 3; i += 1) line(p, [[X + (i / 3) * u, waist], [X + (i / 3) * u, top + H * u]], 0.018 * u, '#8a5530');
    fill(p, '#6b4126', X, waist - 0.05 * u, N * u, 0.09 * u);
    // しょうじ
    const sx = X + (f % 2 ? 1.2 : 4.35) * u;
    fill(p, '#6b4126', sx - 0.05 * u, top + 0.55 * u, 1.3 * u, 0.83 * u);
    fill(p, '#fff6da', sx, top + 0.6 * u, 1.2 * u, 0.73 * u);
    for (let i = 1; i < 4; i += 1) line(p, [[sx + i * 0.3 * u, top + 0.6 * u], [sx + i * 0.3 * u, top + 1.33 * u]], 0.02 * u, '#a86d40');
    for (let j = 1; j < 3; j += 1) line(p, [[sx, top + (0.6 + j * 0.243) * u], [sx + 1.2 * u, top + (0.6 + j * 0.243) * u]], 0.02 * u, '#a86d40');
    // のれん
    const nx = X + (f % 2 ? 4.3 : 2.1) * u;
    fill(p, '#6b4126', nx - 0.1 * u, top + 0.3 * u, 1.5 * u, 0.06 * u, 0.03 * u);
    for (let i = 0; i < 4; i += 1) {
      const sway = Math.sin(o.now * 1.3 + i + f) * 0.025 * u;
      poly(p, '#33498f', [[nx + i * 0.33 * u, top + 0.34 * u], [nx + (i * 0.33 + 0.3) * u, top + 0.34 * u], [nx + (i * 0.33 + 0.3) * u + sway, top + 0.98 * u], [nx + i * 0.33 * u + sway, top + 0.98 * u]]);
    }
    p.strokeStyle = '#ffffff';
    p.lineWidth = 0.05 * u;
    p.beginPath();
    p.arc(nx + 0.645 * u, top + 0.65 * u, 0.17 * u, 0, 7);
    p.stroke();
    // 湯のおけと、ゆげ
    const tx = X + 3.3 * u;
    fill(p, '#6b4126', tx - 0.72 * u, waist - 0.3 * u, 1.44 * u, 0.3 * u, 0.04 * u);
    fill(p, '#6cc3cf', tx - 0.64 * u, waist - 0.33 * u, 1.28 * u, 0.1 * u, 0.04 * u);
    for (const [dx, r] of [[-0.66, 0.13], [0.68, 0.1], [0.5, 0.07]]) oval(p, '#8d8578', tx + dx * u, waist - 0.3 * u, r * u, r * 0.75 * u);
    steam(p, tx - 0.3 * u, waist - 0.35 * u, u, o.now, f * 0.3);
    steam(p, tx + 0.25 * u, waist - 0.35 * u, u, o.now, f * 0.3 + 0.13);
    // 柱
    for (const c of [0, 2, 4, 6]) fill(p, '#7a4a2b', X + Math.max(0, Math.min(N - 0.09, c - 0.045)) * u, top, 0.09 * u, H * u);
  },
  over(p, z, more, roof, o) {
    const { u, x: X } = z;
    if (more) {
      fill(p, this.frame, X - 0.12 * u, roof - 0.12 * u, (N + 0.24) * u, more * 1.3 * u + 0.12 * u);
      for (let i = 0; i < more; i += 1) {
        const y = roof + i * 1.3 * u;
        for (let c = 0; c < 3; c += 1) {
          const wx = X + (c * 2 + 0.2) * u;
          const lit = (c + i * 2) % 4 !== 1;
          fill(p, lit ? '#ffe7a8' : '#8d7fa8', wx, y + 0.2 * u, 1.6 * u, 0.82 * u);
          for (let k = 1; k < 4; k += 1) line(p, [[wx + k * 0.4 * u, y + 0.2 * u], [wx + k * 0.4 * u, y + 1.02 * u]], 0.03 * u, this.frame);
          line(p, [[wx, y + 0.61 * u], [wx + 1.6 * u, y + 0.61 * u]], 0.03 * u, this.frame);
        }
        // 各階の小さな屋根
        fill(p, '#1f2347', X - 0.3 * u, y + 1.12 * u, (N + 0.6) * u, 0.16 * u, 0.06 * u);
      }
    }
    // かわらの屋根
    if (roof > 0.45 * u) {
      poly(p, '#1f2347', [[X - 0.45 * u, roof], [X + 0.25 * u, roof - 0.36 * u], [X + (N - 0.25) * u, roof - 0.36 * u], [X + (N + 0.45) * u, roof]]);
      for (let i = 0; i < 16; i += 1) oval(p, '#454b7c', X + (0.08 + i * 0.39) * u, roof - 0.04 * u, 0.09 * u, 0.07 * u);
    }
    if (roof > 1.05 * u) roofSign(p, z, roof - 0.3 * u, this.quiet ? '' : this.name, '#f3d9a8', '#4a2a1c', '#1f2347');
    // 軒のちょうちん
    for (const a of [0.0, N]) {
      const x = X + a * u + (a ? 0.05 : -0.05) * u;
      const swing = Math.sin(o.now * 1.6 + a) * 0.02 * u;
      line(p, [[x, roof], [x + swing, roof + 0.16 * u]], 0.025 * u, '#c1864f');
      oval(p, '#ef5a3c', x + swing, roof + 0.34 * u, 0.14 * u, 0.19 * u);
      for (const d of [0.17, 0.55]) fill(p, '#1f2347', x + swing - 0.09 * u, roof + d * u, 0.18 * u, 0.04 * u);
    }
  },
  outside(p, z) {
    const { u } = z;
    const base = z.floor;
    oval(p, '#fff1bd', z.w * 0.82, Math.max(0.5 * u, z.y - 1.9 * u), 0.34 * u);
    for (let i = 0; i < 14; i += 1) fill(p, '#ffffff', frac(i * 0.618) * z.w, frac(i * 0.29 + 0.05) * base * 0.6, 2, 2, 1);
    poly(p, '#261e50', [[0, base], [0, base - 1.9 * u], [z.w * 0.16, base - 2.7 * u], [z.w * 0.42, base - 0.9 * u], [z.w * 0.78, base - 2.3 * u], [z.w, base - 1.4 * u], [z.w, base]]);
  },
  door(p, x, y, u, out) {
    fill(p, '#6b4126', x + 0.08 * u, y - 1.2 * u, 0.84 * u, 1.2 * u);
    fill(p, out ? '#e9fff2' : '#8d7458', x + 0.16 * u, y - 1.12 * u, 0.68 * u, 1.12 * u);
    for (let i = 1; i < 4; i += 1) line(p, [[x + 0.16 * u, y - i * 0.24 * u], [x + 0.84 * u, y - i * 0.24 * u]], 0.02 * u, out ? '#5cb38a' : '#6b4126');
    line(p, [[x + 0.5 * u, y - 1.1 * u], [x + 0.5 * u, y - 0.02 * u]], 0.035 * u, out ? '#0a8a4a' : '#6b4126');
    for (let i = 0; i < 3; i += 1) fill(p, out ? '#0a8a4a' : '#59657f', x + (0.16 + i * 0.235) * u, y - 1.12 * u, 0.21 * u, 0.38 * u, [0, 0, 0.04 * u, 0.04 * u]);
  },
};

export const PLACES = [depart, aqua, station, ryokan];
