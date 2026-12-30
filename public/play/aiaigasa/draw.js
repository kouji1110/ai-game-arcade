/*
 * 絵。うしろから見た2人と、ぬれた通り。長さは計算と同じセンチで、2人の立つ所が奥ゆき 300。
 * 色は人ごとに1組（空・壁・道・明かり・傘）。
 */
import { HIGH, RIM, TOP, along } from './rules.js';

const INK = '#12141f';
export const LOOKS = {
  imouto: { sky: '#8fa9ad', far: '#6f8c93', wall: '#54707a', wall2: '#48626c', road: '#3b525c', walk: '#647f86', light: '#ffe08a', rain: '#e9f4f2', umb: '#f2b91d', umb2: '#d99a0a', coat: '#d5402f' },
  senpai: { sky: '#1f2a4d', far: '#2a3961', wall: '#18213f', wall2: '#121a33', road: '#141b33', walk: '#29355a', light: '#ff9d4d', rain: '#b9c9f2', umb: '#26282f', umb2: '#3d414c', coat: '#5a6d92' },
  baachan: { sky: '#b9a48f', far: '#9a8470', wall: '#7c6350', wall2: '#6c5443', road: '#54453b', walk: '#8a7462', light: '#fff0c2', rain: '#fdf6e6', umb: '#5d3b72', umb2: '#4a2d5d', coat: '#4f7a5b' },
  inu: { sky: '#a8c0a4', far: '#83a286', wall: '#5f8268', wall2: '#527259', road: '#46604f', walk: '#77957a', light: '#fff3b8', rain: '#f3fbef', umb: '#e4573d', umb2: '#c5432b', coat: '#d79a4b' },
  tomodachi: { sky: '#6a7079', far: '#565c66', wall: '#40454f', wall2: '#363b44', road: '#30343c', walk: '#50565f', light: '#cfd6dc', rain: '#dfe5ea', umb: '#8e99a6', umb2: '#74808e', coat: '#2f5fa8' },
  buchou: { sky: '#7fa7a0', far: '#5f8b86', wall: '#3f6b68', wall2: '#355c5a', road: '#2c4c4c', walk: '#517b76', light: '#ffd98a', rain: '#e6f7f1', umb: '#1f5fae', umb2: '#174c8d', coat: '#5d7a35' },
  'ano-hito': { sky: '#4a3560', far: '#5d4474', wall: '#372649', wall2: '#2d1f3d', road: '#271b36', walk: '#4c3a60', light: '#ffb36b', rain: '#e8d7f5', umb: '#e8e2f0', umb2: '#cbbfd8', coat: '#e9a0a0' },
  itoko: { sky: '#d9a79a', far: '#b78489', wall: '#875c6b', wall2: '#744d5d', road: '#4f3848', walk: '#8e6c79', light: '#ffe7a6', rain: '#fff3ee', umb: '#2e8a7a', umb2: '#1f6a5e', coat: '#e8c14a' },
  ani: { sky: '#aebfd4', far: '#8a9dbb', wall: '#62759a', wall2: '#55678a', road: '#3d4b68', walk: '#7688a8', light: '#fff1b5', rain: '#f1f6ff', umb: '#e06a8a', umb2: '#bd4c6c', coat: '#3f9a86' },
  kaeri: { sky: '#35525c', far: '#46666f', wall: '#263f49', wall2: '#1f353e', road: '#1a2d35', walk: '#3d5c65', light: '#ffd27a', rain: '#dcecef', umb: '#c9362c', umb2: '#a72a22', coat: '#c98d4a' },
  saigo: { sky: '#33506b', far: '#43627e', wall: '#263d54', wall2: '#1e3347', road: '#1b2d40', walk: '#38556e', light: '#ffc861', rain: '#d8e8f5', umb: '#c9362c', umb2: '#a72a22', coat: '#f0c23a' },
};
const poly = (c, pts, color) => {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
const shape = (c, d, color) => ((c.fillStyle = color), c.fill(typeof d === 'string' ? new Path2D(d) : d));
const line = (c, d, color, w) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(new Path2D(d));
};

/** 画面の大きさから、2人の立つ所と縮尺。 */
export function layout(W, H, deck = 0, shift = 0, up = 232) {
  const h = H - deck;
  const s = Math.min(W / (176 + Math.abs(shift) * 0.6), (h * 0.74) / up);
  return { W, H, s, cx: W / 2 - shift * s, gy: h - Math.max(18, h * 0.045), hor: 0 };
}
const DEPTH = 300;
const EYE = 128;
/* ---- 通り ---- */
function street(c, v, k, stage, st) {
  const { W, H, s, cx, gy } = v;
  const hor = gy - EYE * s;
  const at = (x, y, z) => [cx + (x * s * DEPTH) / z, hor + ((EYE - y) * s * DEPTH) / z];
  const [near, end] = [70, 3600];
  c.fillStyle = k.sky;
  c.fillRect(0, 0, W, hor + 2);
  // 遠くの町
  c.fillStyle = k.far;
  for (let i = 0; i < 26; i++) {
    const w = (14 + ((i * 37) % 22)) * s;
    const x = cx + (i - 13) * 17 * s;
    const up = (16 + ((i * 53) % 46) + Math.abs(i - 13) * 2.4) * s;
    c.fillRect(x, hor - up, w, up + 2);
  }
  c.fillStyle = k.road;
  c.fillRect(0, hor, W, H - hor);
  // 歩道
  poly(c, [at(-150, 0, end), at(98, 0, end), at(98, 0, near), at(-150, 0, near)], k.walk);
  poly(c, [at(98, 0, end), at(106, 0, end), at(106, 0, near), at(98, 0, near)], k.far);
  const go = st.t * 105;
  // 敷石の目地
  c.globalAlpha = 0.22;
  for (let i = 0; i < 26; i++) {
    const z = i * 120 + 120 - (go % 120) + 40;
    if (z < near) continue;
    poly(c, [at(-150, 0, z), at(98, 0, z), at(98, 0, z + 7), at(-150, 0, z + 7)], INK);
  }
  c.globalAlpha = 1;
  // 向こう側の家なみと、こっち側の店。奥から
  const GAP = 300;
  const first = Math.floor(go / GAP);
  for (let i = 11; i >= -1; i--) {
    const n = first + i;
    const [z0, z1] = [Math.max(near, n * GAP - go + 60), n * GAP - go + 60 + GAP];
    if (z1 <= near) continue;
    const pick = ((n * 7919) % 5 + 5) % 5;
    const tall = 230 + ((n * 131) % 5) * 46;
    poly(c, [at(430, 0, z0), at(430, 0, z1), at(430, tall * 1.2, z1), at(430, tall * 1.2, z0)], n % 2 ? k.wall : k.wall2);
    for (let q = 0; q < 3; q++) {
      const [a, b] = [z0 + (z1 - z0) * (0.14 + q * 0.3), z0 + (z1 - z0) * (0.3 + q * 0.3)];
      const lit = (n * 5 + q * 3) % 4 === 0;
      poly(c, [at(430, 130, a), at(430, 130, b), at(430, 190, b), at(430, 190, a)], lit ? k.light : k.far);
    }
    const mid = z0 + (z1 - z0) / 2;
    const special = stage.window && Math.abs((n + 0.5) * GAP + 60 - (stage.window[0] + stage.window[1]) * 52.5 - 330) < GAP / 2;
    poly(c, [at(-150, 0, z0), at(-150, 0, z1), at(-150, tall, z1), at(-150, tall, z0)], n % 2 ? k.wall2 : k.wall);
    if (pick < 4 || special) {
      const [a, b] = [z0 + (z1 - z0) * 0.12, z1 - (z1 - z0) * 0.12];
      const lit = pick % 2 === 0 || special;
      poly(c, [at(-150, 22, a), at(-150, 22, b), at(-150, 138, b), at(-150, 138, a)], lit ? k.light : k.far);
      c.globalAlpha = 0.5;
      poly(c, [at(-150, 22, mid - 6), at(-150, 22, mid + 6), at(-150, 138, mid + 6), at(-150, 138, mid - 6)], INK);
      c.globalAlpha = 1;
      // ぬれた歩道にうつる明かり
      if (lit) {
        c.globalAlpha = 0.34;
        poly(c, [at(-148, 0, a), at(-148, 0, b), at(-62, 0, b), at(-62, 0, a)], k.light);
        c.globalAlpha = 1;
      }
      // 日よけ
      if (pick !== 1) poly(c, [at(-150, 158, a), at(-150, 158, b), at(-104, 136, b), at(-104, 136, a)], pick % 2 ? k.umb2 : k.coat);
    }
  }
  // 街灯
  for (let i = 9; i >= 0; i--) {
    const z = i * 460 - (go % 460) + 90;
    if (z < near) continue;
    const [x, y] = at(128, 0, z);
    const [, y2] = at(128, 300, z);
    const w = (4.6 * s * DEPTH) / z;
    c.fillStyle = INK;
    c.fillRect(x - w / 2, y2, w, y - y2);
    const [lx, ly] = at(94, 300, z);
    c.fillRect(lx, y2 - w / 2, x - lx, w);
    shape(c, new Path2D(`M${lx - w * 2} ${ly} h${w * 4} l${-w * 0.8} ${w * 1.7} h${-w * 2.4}z`), k.light);
    c.globalAlpha = 0.3;
    const [px, py] = at(94, 0, z);
    c.fillStyle = k.light;
    c.beginPath();
    c.ellipse(px, py, w * 5, w * 1.3, 0, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }
  // 車。通る時刻に、2人の横を過ぎる
  for (const at0 of stage.cars ?? []) {
    const left = at0 - st.t;
    const z = DEPTH + left * 900;
    if (z < 90 || z > 3000) continue;
    const box = (x0, y0, x1, y1, color) => poly(c, [at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)], color);
    box(142, 6, 300, 74, INK);
    poly(c, [at(158, 74, z), at(284, 74, z), at(266, 128, z), at(176, 128, z)], k.wall2);
    box(142, 42, 300, 52, k.far);
    for (const x of [166, 276]) {
      const [hx, hy] = at(x, 47, z);
      const r = (13 * s * DEPTH) / z;
      c.globalAlpha = 0.25;
      c.fillStyle = k.light;
      c.beginPath(), c.arc(hx, hy, r * 3.4, 0, 7), c.fill();
      c.globalAlpha = 1;
      c.beginPath(), c.arc(hx, hy, r, 0, 7), c.fill();
    }
  }
}

/* ---- 人 ---- */
/** 肩からひろがる、ぬれたしみ。side: -1 左の肩、1 右の肩 */
function stain(c, path, who, wet, side) {
  if (wet < 0.02) return;
  c.save();
  c.clip(path);
  c.globalAlpha = 0.52;
  c.fillStyle = '#0a1026';
  const reach = who.w * 2.3 * Math.pow(wet, 0.8);
  const down = who.h * 0.62 * Math.pow(wet, 0.75);
  const x0 = side * who.w * 1.25;
  c.beginPath();
  c.moveTo(x0, -who.h - 20);
  const edge = x0 - side * reach;
  c.lineTo(edge, -who.h - 20);
  // しずくが垂れたような、でこぼこのふち
  for (let i = 0; i <= 6; i++) {
    const p = i / 6;
    const x = edge + (x0 - edge) * p;
    const y = -who.h + 6 + down * (0.25 + 0.75 * p) + (i % 2 ? 7 : 0) * Math.min(1, wet * 3);
    c.quadraticCurveTo(x - (side * -reach) / 14, y - 4, x, y);
  }
  c.closePath();
  c.fill();
  c.restore();
}
function legs(c, w, top, t, pace, color, shoe) {
  for (const side of [-1, 1]) {
    const lift = Math.max(0, Math.sin(t * pace + (side > 0 ? Math.PI : 0)));
    const x = side * w * 0.42;
    c.fillStyle = color;
    c.fillRect(x - w * 0.24, -top - 4, w * 0.48, top - lift * 9);
    c.fillStyle = shoe;
    c.beginPath();
    c.roundRect(x - w * 0.31, -9 - lift * 11, w * 0.62, 10 + lift * 3, 3);
    c.fill();
  }
}
/** コートの形（足もとが原点、上がマイナス）。 */
const coat = (w, h, hem, flare = 1.12) => new Path2D(`M${-w * 0.34} ${-h - 5} Q${-w * 0.92} ${-h - 2} ${-w} ${-h + 16} L${-w * flare} ${-hem} Q0 ${-hem + 6} ${w * flare} ${-hem} L${w} ${-h + 16} Q${w * 0.92} ${-h - 2} ${w * 0.34} ${-h - 5}Z`);
/** 横顔が出るほうへ、頭が回る。turn 0 = うしろ頭、1 = 横顔（左向き） */
function head(c, y, r, turn, hair, skin, draw) {
  c.save();
  c.translate(0, y);
  // 首
  c.fillStyle = skin;
  c.fillRect(-r * 0.34, r * 0.4, r * 0.68, r * 0.9);
  draw(c, r, turn, hair, skin);
  c.restore();
}
const face = (c, r, turn, skin, { nose = 0.3, eye = 'dot', mouth = 0 } = {}) => {
  // 左へ出てくる横顔
  const k = turn;
  shape(c, `M${-r * 0.1} ${-r * 0.5} L${-r * (0.2 + 0.72 * k)} ${-r * 0.42} L${-r * (0.2 + 0.78 * k)} ${-r * 0.02} L${-r * (0.2 + (0.78 + nose) * k)} ${r * 0.2} L${-r * (0.2 + 0.7 * k)} ${r * 0.32} L${-r * (0.2 + 0.66 * k)} ${r * 0.62} Q${-r * 0.4 * k} ${r * 1.0} ${r * 0.1} ${r * 0.82}Z`, skin);
  if (k > 0.55) {
    if (eye === 'dot') shape(c, `M${-r * 0.7} ${-r * 0.16} h${r * 0.16} v${r * 0.3} h${-r * 0.16}z`, INK);
    if (eye === 'slit') line(c, `M${-r * 0.84} ${r * 0.0} q${r * 0.16} ${-r * 0.14} ${r * 0.34} ${r * 0.02}`, INK, r * 0.12);
    if (eye === 'lash') (line(c, `M${-r * 0.86} ${-r * 0.02} q${r * 0.14} ${-r * 0.16} ${r * 0.32} 0`, INK, r * 0.11), shape(c, `M${-r * 0.72} ${-r * 0.04} h${r * 0.15} v${r * 0.22} h${-r * 0.15}z`, INK));
    line(c, `M${-r * 0.78} ${r * 0.5} l${r * 0.24} ${mouth}`, INK, r * 0.09);
  }
};
const PEOPLE = {
  /** あなた。どの道でも同じコート */
  me(c, p, t) {
    legs(c, 17, 52, t, 9.2, '#262b3c', INK);
    const b = coat(p.w, p.h, 46);
    shape(c, b, '#9a8f7a');
    line(c, `M0 ${-p.h + 6} V-48`, '#7d735f', 2.4);
    line(c, `M${-p.w * 0.9} ${-84} H${p.w * 0.9}`, '#7d735f', 6);
    stain(c, b, p, p.wet, -1);
    // 左を見るときは、頭ごと裏がえす
    if (p.turn < 0) c.scale(-1, 1);
    head(c, -p.h - 20, 14.5, Math.abs(p.turn), '#1b1c26', '#d9a27c', (c, r, k, hair, skin) => {
      if (k > 0.05) c.save(), c.scale(-1, 1), face(c, r, k, skin), c.restore();
      shape(c, `M${-r} ${r * 0.5} Q${-r * 1.25} ${-r * 1.2} 0 ${-r * 1.22} Q${r * 1.25} ${-r * 1.2} ${r * (1 - 0.5 * k)} ${r * 0.5} L${r * 0.55 * (1 - k)} ${r * 0.72} L0 ${r * 0.55} L${-r * 0.6} ${r * 0.74}Z`, hair);
    });
  },
  imouto(c, p, t) {
    legs(c, 13, 30, t, 13, '#f1e7d2', '#e9c53a');
    const b = coat(p.w, p.h, 27, 1.35);
    shape(c, b, '#e9e2d2');
    // ランドセル
    c.fillStyle = '#b8322a';
    c.beginPath(), c.roundRect(-13, -p.h + 5, 26, 34, 5), c.fill();
    c.fillStyle = '#8f231d';
    c.beginPath(), c.roundRect(-13, -p.h + 5, 26, 22, 5), c.fill();
    shape(c, 'M-2.5 -64h5v7h-5z', '#e8d9a8');
    stain(c, b, p, p.wet, 1);
    head(c, -p.h - 15, 14, p.turn, '#3a241c', '#eab48f', (c, r, k, hair, skin) => {
      face(c, r, k, skin, { nose: 0.14 });
      shape(c, `M${-r * (1 - 0.45 * k)} ${r * 0.62} Q${-r * 1.2 * (1 - 0.25 * k)} ${-r * 1.15} 0 ${-r * 1.15} Q${r * 1.2} ${-r * 1.15} ${r} ${r * 0.62} Q0 ${r * 0.9} ${-r * (1 - 0.45 * k)} ${r * 0.62}Z`, hair);
      for (const s of [-1, 1]) {
        if (s < 0 && k > 0.4) continue;
        const sway = Math.sin(t * 13) * 2;
        line(c, `M${s * r * 0.95} ${r * 0.1} q${s * 9} 3 ${s * 8} ${15 + sway}`, hair, 7);
        shape(c, `M${s * r * 0.9 - 3} ${-r * 0.1} h6 v5 h-6z`, '#e9c53a');
      }
    });
  },
  senpai(c, p, t) {
    legs(c, 20, 62, t, 7.6, '#2a2f45', INK);
    const b = coat(p.w, p.h, 58, 1.0);
    shape(c, b, '#6c7ea6');
    line(c, `M0 ${-p.h + 2} V-100 M0 -84 V-60`, '#55658b', 2.4);
    // かばん
    c.fillStyle = '#3b2a22';
    c.beginPath(), c.roundRect(p.w * 0.72, -72, 13, 30, 3), c.fill();
    stain(c, b, p, p.wet, 1);
    head(c, -p.h - 19, 13.5, p.turn, '#2b2622', '#cf9470', (c, r, k, hair, skin) => {
      face(c, r, k, skin, { nose: 0.46, eye: 'slit', mouth: -r * 0.12 });
      shape(c, `M${-r * (0.95 - 0.35 * k)} ${r * 0.1} L${-r * (1 - 0.1 * k)} ${-r * 0.8} L${-r * 0.5} ${-r * 1.35} L${r * 0.5} ${-r * 1.28} L${r} ${-r * 0.75} L${r * 0.95} ${r * 0.2} L${r * 0.6} ${r * 0.5} L${-r * (0.6 - 0.5 * k)} ${r * 0.46}Z`, hair);
      shape(c, `M${r * (0.98 - 0.7 * k)} ${-r * 0.1} a${r * 0.2} ${r * 0.28} 0 1 1 0 ${r * 0.5}z`, skin);
    });
  },
  baachan(c, p, t) {
    legs(c, 17, 34, t, 7, '#5b4a57', '#2f2530');
    const b = new Path2D(`M-8 ${-p.h - 2} Q-26 ${-p.h + 4} -26 ${-p.h + 34} L-25 -30 Q0 -24 25 -30 L26 ${-p.h + 34} Q26 ${-p.h + 4} 8 ${-p.h - 2}Z`);
    shape(c, b, '#7d5a86');
    c.save(), c.clip(b);
    for (let y = -p.h + 8; y < -28; y += 11) for (let x = -26; x < 28; x += 11) shape(c, `M${x + ((y / 11) & 1 ? 5 : 0)} ${y} l3 3 -3 3 -3 -3z`, '#a884ae');
    c.restore();
    // 大根の出た買い物ぶくろ
    shape(c, 'M20 -62 h20 l3 36 h-26z', '#e6d3a4');
    shape(c, 'M25 -60 q-2 -26 5 -30 q8 3 6 30z', '#fbf8ee');
    line(c, 'M30 -88 q-6 -14 -10 -16 M30 -88 q0 -14 2 -19 M30 -88 q6 -10 12 -13', '#3e7a3c', 4);
    stain(c, b, p, p.wet, 1);
    head(c, -p.h - 14, 13.5, p.turn, '#cfc9c4', '#d9a988', (c, r, k, hair, skin) => {
      face(c, r, k, skin, { nose: 0.24, eye: 'slit', mouth: r * 0.06 });
      shape(c, `M${-r * (1 - 0.5 * k)} ${r * 0.5} Q${-r * 1.2 * (1 - 0.2 * k)} ${-r * 1.1} 0 ${-r * 1.1} Q${r * 1.2} ${-r * 1.1} ${r} ${r * 0.5} Q0 ${r * 0.8} ${-r * (1 - 0.5 * k)} ${r * 0.5}Z`, hair);
      c.fillStyle = hair, c.beginPath(), c.arc(r * 0.35 * k, -r * 1.15, r * 0.52, 0, 7), c.fill();
      line(c, `M${-r * 0.7 + r * 0.35 * k} ${-r * 1.3} L${r * 0.8 + r * 0.35 * k} ${-r * 0.98}`, '#b8322a', 3);
    });
  },
  inu(c, p, t) {
    const hop = Math.abs(Math.sin(t * 11)) * 3;
    c.translate(0, -hop);
    for (const [x, q] of [[-13, 0], [-5, 2], [7, 3], [14, 1]]) line(c, `M${x} -20 L${x + Math.sin(t * 11 + q * 1.6) * 5} ${-2 + hop}`, '#b77a3a', 8);
    const b = new Path2D('M-21 -20 Q-27 -48 0 -48 Q27 -48 22 -20 Q0 -10 -21 -20Z');
    shape(c, b, '#d99c4f');
    shape(c, 'M-9 -18 Q0 -34 9 -18 Q0 -12 -9 -18Z', '#f5e3c0');
    // まるまったしっぽ
    line(c, `M0 -44 q${10 + Math.sin(t * 20) * 5} -22 -5 -20 q-11 2 -4 11`, '#e8b878', 8);
    stain(c, b, p, p.wet, 1);
    c.save();
    c.translate(-14, -58);
    c.rotate(-0.12);
    const k = p.turn;
    shape(c, 'M-12 6 Q-15 -13 1 -13 Q15 -12 12 7 Q0 14 -12 6Z', '#d99c4f');
    shape(c, 'M-12 -5 l-1 -15 11 8z M12 -4 l3 -15 -12 7z', '#a9692c');
    if (k > 0.4) shape(c, 'M-9 0 L-24 5 Q-26 11 -14 12 L-2 11Z', '#f5e3c0'), shape(c, 'M-25 3h6v5h-6z M-10 -5h4v5h-4z', INK), shape(c, 'M-17 12 q2 10 6 9 q3 -1 2 -9z', '#e06a6a');
    c.restore();
    line(c, 'M-10 -46 Q0 -40 11 -45', '#c0352b', 4);
  },
  tomodachi(c, p, t) {
    legs(c, 17, 54, t, 9.2, '#33507c', '#e8e4da');
    const b = coat(p.w, p.h, 60, 1.08);
    shape(c, b, '#d9704a');
    // フードをかぶらない人のフード
    shape(c, `M-15 ${-p.h - 3} Q0 ${-p.h + 30} 15 ${-p.h - 3} Q0 ${-p.h + 5} -15 ${-p.h - 3}Z`, '#a94d2c');
    c.fillStyle = '#c25f3b', c.fillRect(-p.w * 1.02, -70, p.w * 2.04, 9);
    stain(c, b, p, p.wet, 1);
    head(c, -p.h - 19, 14, p.turn, '#5a2f1c', '#c98d66', (c, r, k, hair, skin) => {
      face(c, r, k, skin, { nose: 0.2, eye: p.soft ? 'slit' : 'dot', mouth: p.soft ? -r * 0.06 : r * 0.14 });
      shape(c, `M${-r * (1.12 - 0.62 * k)} ${r * 1.05} Q${-r * 1.4 * (1 - 0.3 * k)} ${-r * 1.2} 0 ${-r * 1.2} Q${r * 1.4} ${-r * 1.2} ${r * 1.12} ${r * 1.05} L${r * 0.5} ${r * 0.98} L0 ${r * 1.08} L${-r * (0.5 - 0.5 * k)} ${r * 0.98}Z`, hair);
    });
  },
  buchou(c, p, t) {
    const sway = Math.sin(t * 5) * 0.03;
    c.rotate(sway);
    for (const s of [-1, 1]) shape(c, `M${s * 12} -10 q${s * 14} -4 ${s * 17} ${6 + Math.sin(t * 5 + s) * 3} q${s * -4} 6 ${s * -14} 4z`, '#6f8f52');
    shape(c, 'M-3 -6 l3 12 3 -12z', '#6f8f52');
    const b = new Path2D('M-30 -16 Q-34 -62 0 -64 Q34 -62 30 -16 Q0 -2 -30 -16Z');
    shape(c, b, '#4c5f2b');
    for (const d of ['M0 -56 l11 8 -4 14 h-14 l-4 -14z', 'M-15 -46 l3 12 -7 9 -8 -6 1 -9z', 'M15 -46 l-3 12 7 9 8 -6 -1 -9z', 'M-7 -29 h14 l5 11 q-12 5 -24 0z']) shape(c, d, '#8aa04a');
    if (p.wet > 0.25) {
      // ぬれるほど、つやが出る
      c.globalAlpha = Math.min(0.9, p.wet);
      line(c, 'M-20 -46 Q-12 -58 2 -59', '#f3ffe0', 4);
      line(c, 'M14 -24 q6 -6 6 -12', '#f3ffe0', 3);
      c.globalAlpha = 1;
    }
    // ネクタイを首のうしろまで回した首
    c.save();
    c.translate(0, -62);
    const k = p.turn;
    shape(c, 'M-8 4 Q-8 -14 0 -20 Q8 -14 8 4Z', '#6f8f52');
    shape(c, 'M-9 -1h18v5h-18z', '#b8322a');
    c.translate(-k * 7, -22);
    shape(c, `M${-10 - 9 * k} 2 Q${-11 - 7 * k} -11 0 -12 Q11 -12 11 0 Q10 9 0 9 Q${-9 - 7 * k} 9 ${-10 - 9 * k} 2Z`, '#7fa05e');
    if (k > 0.5) c.fillStyle = INK, c.fillRect(-10, -6, 3.6, 5), line(c, 'M-18 4 L-7 4.6', INK, 1.5);
    c.restore();
  },
  'ano-hito'(c, p, t) {
    legs(c, 15, 48, t, 9.4, '#2b2036', '#7a3b34');
    const b = coat(p.w, p.h, 42, 1.25);
    shape(c, b, '#c96f6a');
    line(c, `M${-p.w * 0.95} -78 H${p.w * 0.95}`, '#a6524f', 4);
    // マフラー
    shape(c, `M-15 ${-p.h - 8} h30 q3 13 -3 14 h-24 q-6 -2 -3 -14z M4 ${-p.h + 2} h11 l3 38 h-12z`, '#f0ddb0');
    stain(c, b, p, p.wet, 1);
    head(c, -p.h - 21, 13.5, p.turn, '#241a2b', '#eabf9f', (c, r, k, hair, skin) => {
      face(c, r, k, skin, { nose: 0.2, eye: 'lash', mouth: -r * 0.05 });
      shape(c, `M${-r * (1 - 0.5 * k)} ${r * 0.6} Q${-r * 1.24 * (1 - 0.24 * k)} ${-r * 1.2} 0 ${-r * 1.2} Q${r * 1.24} ${-r * 1.2} ${r} ${r * 0.6} L${r * 0.8} ${r * 0.72} L${-r * (0.8 - 0.6 * k)} ${r * 0.72}Z`, hair);
    });
  },
  /** 背の高いいとこ。坊主の四角い頭と、横に出た耳。看板の下ではひざを曲げて首をすくめる */
  itoko(c, p, t) {
    const d = p.duck ?? 0;
    legs(c, 21, 100 - d * 14, t, 7, '#23283a', '#f4f1e8');
    const b = coat(p.w, p.h, 92 - d * 14, 0.92);
    shape(c, b, '#2f4f8f');
    line(c, `M${-p.w * 0.86} ${-p.h + 18} L${-p.w * 0.84} ${-96 + d * 14} M${p.w * 0.86} ${-p.h + 18} L${p.w * 0.84} ${-96 + d * 14}`, '#f4f1e8', 4);
    // 肩にかけた長いくつ入れ
    line(c, `M${-p.w * 0.5} ${-p.h + 2} L${p.w * 0.7} ${-108 + d * 14}`, '#f4f1e8', 3);
    c.fillStyle = '#c9402f';
    c.beginPath(), c.roundRect(p.w * 0.45, -112 + d * 14, 15, 30, 7), c.fill();
    stain(c, b, p, p.wet, 1);
    head(c, -p.h - 23 + d * 14, 13, p.turn, '#4a4038', '#c78f68', (c, r, k, hair, skin) => {
      // 耳は大きく、横に出る
      for (const s of [-1, 1]) {
        if (s < 0 && k > 0.5) continue;
        c.fillStyle = skin;
        c.beginPath(), c.ellipse(s * r * (1.02 - (s > 0 ? 0.75 * k : 0)), r * 0.05, r * 0.3, r * 0.46, s * 0.25, 0, 7), c.fill();
      }
      face(c, r, k, skin, { nose: 0.34, eye: 'dot', mouth: -r * 0.04 });
      shape(c, `M${-r * (0.92 - 0.5 * k)} ${r * 0.34} L${-r * (0.96 - 0.3 * k)} ${-r * 0.95} Q${-r * 0.9} ${-r * 1.28} ${-r * 0.5} ${-r * 1.3} L${r * 0.5} ${-r * 1.3} Q${r * 0.96} ${-r * 1.26} ${r * 0.96} ${-r * 0.9} L${r * 0.92} ${r * 0.34} Q0 ${r * 0.62} ${-r * (0.92 - 0.5 * k)} ${r * 0.34}Z`, hair);
      // つむじ
      line(c, `M${r * 0.12} ${-r * 0.95} q${r * 0.2} ${-r * 0.14} ${r * 0.26} ${r * 0.08} q${-r * 0.06} ${r * 0.3} ${-r * 0.38} ${r * 0.16} q${-r * 0.2} ${-r * 0.3} ${r * 0.08} ${-r * 0.46}`, '#8b7a69', r * 0.09);
    });
  },
  ani(c, p, t) {
    legs(c, 18, 58, t, 8.6, '#3a3f4e', '#ffffff');
    const b = coat(p.w, p.h, 56, 1.04);
    shape(c, b, '#2c4a86');
    // 背中のリュックと、買った靴の箱
    c.fillStyle = '#e3b23c';
    c.beginPath(), c.roundRect(-15, -p.h + 8, 30, 44, 9), c.fill();
    c.fillStyle = '#b98a22', c.fillRect(-15, -p.h + 32, 30, 4);
    c.fillStyle = '#f3efe6', c.fillRect(p.w * 0.8, -64, 24, 15);
    c.fillStyle = '#c9362c', c.fillRect(p.w * 0.8, -68, 24, 6);
    stain(c, b, p, p.wet, 1);
    c.save();
    // のぞくときは、横を向かずに下を向く
    c.translate(-p.turn * 5, -p.h - 19 + p.turn * 7);
    c.rotate(-0.34 * p.turn);
    head(c, 0, 14, p.turn * 0.8, '#26201d', '#d6a07a', (c, r, k, hair, skin) => {
      face(c, r, k, skin, { nose: 0.3, eye: 'slit' });
      shape(c, `M${-r * (1 - 0.45 * k)} ${r * 0.5} L${-r * 1.08} ${-r * 0.4} L${-r * 1.18} ${-r * 0.95} L${-r * 0.6} ${-r * 0.95} L${-r * 0.35} ${-r * 1.42} L${r * 0.1} ${-r * 1.08} L${r * 0.62} ${-r * 1.36} L${r * 0.72} ${-r * 0.92} L${r * 1.2} ${-r * 0.7} L${r} ${r * 0.5} Q${r * 0.2} ${r * 0.8} ${-r * (1 - 0.45 * k)} ${r * 0.5}Z`, hair);
    });
    c.restore();
  },
  mother(c, p, t) {
    legs(c, 16, 44, t, 7.4, '#d9a27c', '#2f2530');
    const b = coat(p.w, p.h, 36, 1.2);
    shape(c, b, '#8fb0a8');
    line(c, `M${-p.w} -80 Q0 -74 ${p.w} -80`, '#6d9088', 6);
    stain(c, b, p, p.wet, -1);
    head(c, -p.h - 20, 14, 0, '#3a2a22', '#e0ad86', (c, r, k, hair) => {
      shape(c, `M${-r} ${r * 0.4} Q${-r * 1.2} ${-r * 1.15} 0 ${-r * 1.15} Q${r * 1.2} ${-r * 1.15} ${r} ${r * 0.4} Q0 ${r * 0.8} ${-r} ${r * 0.4}Z`, hair);
      // 上でまとめた髪
      c.fillStyle = hair, c.beginPath(), c.ellipse(0, -r * 1.28, r * 0.56, r * 0.46, 0, 0, 7), c.fill();
      line(c, `M${-r * 0.42} ${-r * 0.98} Q0 ${-r * 0.8} ${r * 0.42} ${-r * 0.98}`, '#f0c23a', 3);
    });
  },
  child(c, p, t) {
    legs(c, 12, 28, t, 13, '#e6b48e', '#2f6fb0');
    const b = coat(p.w, p.h, 24, 1.4);
    shape(c, b, '#e0772f');
    stain(c, b, p, p.wet, 1);
    head(c, -p.h - 15, 14, p.turn, '#1b1c26', '#eab48f', (c, r, k, hair, skin) => {
      face(c, r, k, skin, { nose: 0.14 });
      shape(c, `M${-r * (1 - 0.45 * k)} ${r * 0.5} Q${-r * 1.25 * (1 - 0.25 * k)} ${-r * 1.2} 0 ${-r * 1.2} Q${r * 1.25} ${-r * 1.2} ${r} ${r * 0.5} L${r * 0.5} ${r * 0.7} L0 ${r * 0.52} L${-r * (0.55 - 0.4 * k)} ${r * 0.7}Z`, hair);
    });
  },
};
function person(c, v, kind, p, t) {
  c.save();
  c.translate(v.cx + p.x * v.s, v.gy);
  c.scale(v.s, v.s);
  c.globalAlpha = 0.3;
  c.fillStyle = INK;
  c.beginPath(), c.ellipse(0, 2, p.w * 1.5, 5, 0, 0, 7), c.fill();
  c.globalAlpha = 1;
  c.translate(0, -Math.abs(Math.sin(t * 4.6 + p.x)) * 1.6);
  PEOPLE[kind](c, p, t);
  c.restore();
}

/* ---- 水たまり ---- */
/** 歩道の水たまり。のぞく時刻に、2人のすぐ前へ来る。のぞいているあいだだけ、傘と2人がさかさにうつる。 */
function puddles(c, v, st, stage, k, you) {
  const { s, cx, gy } = v;
  const hor = gy - EYE * s;
  for (const [i, t0] of (stage.puddles ?? []).entries()) {
    const z = DEPTH + 62 + (t0 - st.t) * 105;
    if (z < 150 || z > 2600) continue;
    const edge = new Path2D();
    for (let a = 0; a < 40; a++) {
      const q = (a / 40) * Math.PI * 2;
      const r = 1 + 0.09 * Math.sin(q * 3 + i * 2) + 0.06 * Math.sin(q * 5 + i);
      const d = Math.max(70, z + Math.sin(q) * 62 * r);
      edge[a ? 'lineTo' : 'moveTo'](cx + ((Math.cos(q) * 88 * r + 4) * s * DEPTH) / d, hor + (EYE * s * DEPTH) / d);
    }
    edge.closePath();
    c.globalAlpha = 0.95;
    shape(c, edge, k.sky);
    c.globalAlpha = 1;
    line2(c, edge, k.rain, Math.max(1, (2.4 * s * DEPTH) / z));
    const near = st.warn > 0 || st.looking;
    if (!near || Math.abs(st.t - t0) > 1.5) continue;
    // うつった2人と傘
    const y = hor + (EYE * s * DEPTH) / (z + 44);
    c.save();
    c.clip(edge);
    c.globalAlpha = st.looking ? 0.9 : 0.45;
    c.translate(cx, y);
    c.scale(s, s * 0.34);
    for (const [who, color] of [[stage.me, '#9a8f7a'], [you, '#2c4a86']]) {
      c.fillStyle = color, c.fillRect(who.x - who.w * 0.8, -40, who.w * 1.6, 60);
      c.fillStyle = INK, c.beginPath(), c.arc(who.x, 34, 14, 0, 7), c.fill();
    }
    shape(c, `M${st.u - RIM} 58 Q${st.u} 128 ${st.u + RIM} 58Z`, k.umb);
    c.restore();
  }
}
const line2 = (c, path, color, w) => ((c.strokeStyle = color), (c.lineWidth = w), c.stroke(path));

/* ---- 低い看板 ---- */
/** 道の上にさがった看板。通る時刻に、2人の頭の高さを過ぎる。 */
function signs(c, v, st, stage, front) {
  const { s, cx, gy } = v;
  const hor = gy - EYE * s;
  const at = (x, y, z) => [cx + (x * s * DEPTH) / z, hor + ((EYE - y) * s * DEPTH) / z];
  for (let i = (stage.signs?.length ?? 0) - 1; i >= 0; i--) {
    const z = DEPTH + (stage.signs[i] - st.t) * 300;
    if (z < 238 || z > 2400 || z < DEPTH !== front) continue;
    const q = (s * DEPTH) / z;
    const [color, ink] = [['#f4ead6', '#c9362c'], ['#c9362c', '#fff6e6'], ['#1f6a5e', '#fff6e6']][i % 3];
    // 通りすぎたら、うすくして2人をかくさない
    c.globalAlpha = front ? ((z - 238) / (DEPTH - 238)) * 0.85 : 1;
    const [x0, y0] = at(-160, 246, z);
    const [x1, y1] = at(108, 206, z);
    c.fillStyle = INK;
    for (const x of [-130, -20, 80]) c.fillRect(at(x, 0, z)[0] - 1.4 * q, y0 - 70 * q, 2.8 * q, 72 * q);
    c.fillStyle = color;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.fillStyle = INK;
    c.fillRect(x0, y1 - 4 * q, x1 - x0, 4 * q);
    c.fillStyle = ink;
    c.font = `700 ${26 * q}px Kasa, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(stage.boards[i % 3], at(-52, 0, z)[0], (y0 + y1) / 2 - 2 * q);
    c.globalAlpha = 1;
  }
}

/* ---- 傘 ---- */
function umbrella(c, v, u, holder, k, side, bob, rim = TOP) {
  const { s, cx, gy } = v;
  const tilt = Math.max(-0.2, Math.min(0.2, (u - holder.x) * 0.0022 * side));
  const hand = { x: holder.x + side * (holder.w - 3), y: 106 + (rim - TOP) };
  c.save();
  c.translate(cx, gy - bob);
  c.scale(s, s);
  // 柄と、持っている手
  line(c, `M${hand.x} ${-hand.y + 9} L${u} ${-rim - 20}`, '#2a2b33', 3);
  line(c, `M${holder.x + side * (holder.w - 5)} ${-holder.h + 14} Q${holder.x + side * (holder.w + 6)} ${-holder.h + 28} ${hand.x} ${-hand.y}`, holder.sleeve, 11);
  c.fillStyle = '#d9a27c';
  c.beginPath(), c.arc(hand.x + side, -hand.y, 6, 0, 7), c.fill();
  c.translate(u, -rim);
  c.rotate(tilt);
  const R = RIM;
  // 内がわ
  shape(c, `M${-R + 3} -3 H${R - 3} Q0 9 ${-R + 3} -3Z`, k.umb2);
  shape(c, `M${-R} 0 C${-R + 5} -28 -16 -35 0 -35 C16 -35 ${R - 5} -28 ${R} 0 Q${R * 0.75} -7 ${R * 0.5} -1 Q${R * 0.25} -8 0 -2 Q${-R * 0.25} -8 ${-R * 0.5} -1 Q${-R * 0.75} -7 ${-R} 0Z`, k.umb);
  line(c, `M0 -35 Q${-R * 0.42} -25 ${-R * 0.5} -1 M0 -35 V-2 M0 -35 Q${R * 0.42} -25 ${R * 0.5} -1`, k.umb2, 1.6);
  line(c, 'M0 -35 V-41', '#2a2b33', 3);
  c.restore();
}

/* ---- 雨 ---- */
export function makeRain(n = 190) {
  return { drops: Array.from({ length: n }, () => ({ x: (Math.random() - 0.5) * 420, y: Math.random() * 330, v: 560 + Math.random() * 190, far: Math.random() < 0.4 })), bits: [], last: 0 };
}
export function rainStep(r, dt, wind, u, bodies, half, high, rim = TOP) {
  const drop = (d) => ((d.y = high + Math.random() * 40), (d.x = (Math.random() - 0.5) * 2 * (half + 60) - wind * high * 0.5));
  let onUmb = 0;
  for (const d of r.drops) {
    const y0 = d.y;
    d.y -= d.v * dt;
    d.x += wind * d.v * dt;
    if (d.far) {
      if (d.y < 0) drop(d);
      continue;
    }
    const dx = Math.abs(d.x - u);
    const roof = rim + 32 * (1 - (dx / RIM) ** 2);
    if (dx < RIM && y0 >= roof && d.y < roof) {
      onUmb++;
      if (Math.random() < 0.5) r.bits.push({ x: d.x, y: roof + 1, vx: (d.x - u) * 1.4 + (Math.random() - 0.5) * 40, vy: 55, life: 0.22 });
      drop(d);
      continue;
    }
    const hit = bodies.find((b) => Math.abs(d.x - b.x) < b.w && d.y < b.h + 6 && y0 >= b.h * 0.4);
    if (hit || d.y < 0) {
      r.bits.push({ x: d.x, y: hit ? d.y : 1, vx: (Math.random() - 0.5) * 90, vy: 70 + Math.random() * 40, life: 0.2, hit: !!hit });
      drop(d);
    }
  }
  // 傘のふちから落ちるしずく
  if (Math.random() < dt * 9) r.bits.push({ x: u + (Math.random() < 0.5 ? -1 : 1) * (RIM + 1), y: rim - 2, vx: 0, vy: -20, life: 0.75, fat: true });
  for (const b of r.bits) (b.x += b.vx * dt), (b.y += b.vy * dt), (b.vy -= 620 * dt), (b.life -= dt);
  r.bits = r.bits.filter((b) => b.life > 0 && b.y > -2).slice(-160);
  return onUmb;
}
function rain(c, v, r, wind, k, dry = () => false) {
  const { s, cx, gy } = v;
  c.lineCap = 'butt';
  for (const far of [true, false]) {
    c.strokeStyle = k.rain;
    c.globalAlpha = far ? 0.3 : 0.75;
    c.lineWidth = far ? 1 : Math.max(1.4, s * 0.62);
    c.beginPath();
    for (const d of r.drops) {
      if (d.far !== far || dry(cx + d.x * s, gy - d.y * s)) continue;
      const l = far ? 12 : 17;
      c.moveTo(cx + d.x * s, gy - d.y * s);
      c.lineTo(cx + (d.x - wind * l) * s, gy - (d.y + l) * s);
    }
    c.stroke();
  }
  c.fillStyle = k.rain;
  c.globalAlpha = 0.9;
  for (const b of r.bits) {
    const q = (b.fat ? 1.7 : b.hit ? 1.5 : 1) * Math.max(1, s * 0.6);
    c.fillRect(cx + b.x * s - q, gy - b.y * s - q, q * 2, q * 2);
  }
  c.globalAlpha = 1;
}

/** 相手がどこまで離れるかで、画面のまん中をずらす。 */
export const shiftOf = (stage) => (stage.last ? 0 : Math.max(0, (Math.max(...stage.x.map(([, x]) => x)) + stage.w - 56) / 2));

/** ケーキ屋の窓。うつった影で、傘がどこにあるかと、だれの肩がぬれているかだけが見える。 */
function shopWindow(c, v, st, stage, k) {
  const { W, H, gy } = v;
  const s = v.s * 0.92;
  const top = Math.max(120, H * 0.16);
  c.fillStyle = k.wall2, c.fillRect(0, 0, W, H);
  c.fillStyle = k.umb2;
  for (let x = 0, i = 0; x < W; x += 34 * s, i++) if (i % 2 === 0) c.fillRect(x, 0, 34 * s, top - 14 * s);
  c.fillStyle = k.light, c.fillRect(0, top, W, H - top);
  const g = document.createElement('canvas');
  [g.width, g.height] = [Math.ceil(W), Math.ceil(H)];
  const x = g.getContext('2d');
  const m = { ...v, s, cx: W / 2, gy: gy + 6 * s };
  const t = st.found;
  umbrella(x, m, st.show, { ...stage.mother, sleeve: INK }, k, 1, 0);
  person(x, m, 'mother', { ...stage.mother, wet: 0, turn: 0 }, t);
  person(x, m, 'child', { ...stage.child, wet: 0, turn: 0 }, t);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#c08a3c', x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'source-over';
  x.translate(m.cx + stage.mother.x * s, m.gy);
  x.scale(s, s);
  x.translate(0, -Math.abs(Math.sin(t * 4.6 + stage.mother.x)) * 1.6);
  stain(x, coat(stage.mother.w, stage.mother.h, 36, 1.2), stage.mother, Math.max(0.5, st.me), -1);
  // うつすので、左右は逆
  c.save(), c.translate(W, 0), c.scale(-1, 1), c.drawImage(g, 0, 0, W, H), c.restore();
  // 窓の中の棚
  const n = Math.ceil(W / (62 * s));
  c.fillStyle = '#8a4b2a', c.fillRect(0, gy - 6 * s, W, H);
  for (let i = 0; i < n; i++) {
    const [q, z] = [(i + 0.5) * (W / n) - 21 * s, gy - 6 * s];
    c.fillStyle = '#fffaf0', c.fillRect(q, z - 21 * s, 42 * s, 21 * s);
    c.fillStyle = '#f2b8a8', c.fillRect(q, z - 12 * s, 42 * s, 4 * s);
    c.fillStyle = '#c9362c';
    for (const e of [9, 21, 33]) c.beginPath(), c.arc(q + e * s, z - 24 * s, 4.4 * s, 0, 7), c.fill();
  }
  c.fillStyle = k.wall2;
  for (const q of [W / 2 - 92 * s, W / 2 + 86 * s]) c.fillRect(q, top, 6 * s, H - top);
}

/** 1こま。me / you の wet は 0〜1 */
export function scene(c, v, stage, st, r, wind, { you }) {
  const k = LOOKS[stage.id];
  if (stage.last && st.found !== null && st.t < st.found + 2.8) return shopWindow(c, v, st, stage, k);
  street(c, v, k, stage, st);
  const bob = Math.abs(Math.sin(st.t * 4.6)) * 1.6 * v.s;
  if (stage.last) {
    person(c, v, 'mother', { ...stage.mother, wet: st.me, turn: 0 }, st.t);
    person(c, v, 'child', { ...stage.child, wet: st.you, turn: st.turn }, st.t);
    umbrella(c, v, st.u, { ...stage.mother, sleeve: '#7d9f97' }, k, 1, bob);
  } else {
    puddles(c, v, st, stage, k, you);
    signs(c, v, st, stage, false);
    person(c, v, 'me', { ...stage.me, wet: st.me, turn: 0 }, st.t);
    person(c, v, stage.id, { ...you, wet: st.you, turn: st.turn, soft: st.made !== null, duck: st.duck }, st.t);
    umbrella(c, v, st.u, { ...stage.me, sleeve: '#857a66' }, k, 1, bob, st.rim);
    signs(c, v, st, stage, true);
    if (stage.eyes === 'quarrel' && st.warn > 0) breath(c, v, you, st.warn);
  }
  if (r) rain(c, v, r, wind, k);
  for (const at of stage.cars ?? []) wave(c, v, st, at, k);
}
function breath(c, v, p, q) {
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    c.globalAlpha = 0.75 * (1 - q) + 0.15;
    c.beginPath(), c.arc(v.cx + (p.x - 20 - i * 8 - q * 20) * v.s, v.gy - (p.h + 14 + q * 14 + (i % 2) * 6) * v.s, (4 + i * 1.6 + q * 5) * v.s, 0, 7), c.fill();
  }
  c.globalAlpha = 1;
}
/** 車がはねた水。右から、2人の腰の高さまで。傘を出してあれば、そこで止まる。 */
function wave(c, v, st, at, k) {
  const p = (st.t - at + 0.06) / 0.6;
  if (p < 0 || p > 1) return;
  const { s, cx, gy } = v;
  const reach = st.u >= 36 ? 62 : 6;
  c.fillStyle = k.rain;
  for (let i = 0; i < 46; i++) {
    const a = (i * 0.618) % 1;
    const x = 128 - (128 - reach) * Math.min(1, p * 1.5) * (0.35 + 0.65 * a);
    const y = (20 + a * 150) * Math.sin(Math.min(1, p * 1.15) * Math.PI) * (0.4 + ((i * 37) % 60) / 100);
    const q = (2 + (i % 4) * 1.5) * s * (1 - p * 0.5);
    c.globalAlpha = 0.85 * (1 - p);
    c.beginPath(), c.arc(cx + x * s, gy - y * s, q, 0, 7), c.fill();
  }
  c.globalAlpha = 1;
}
export const xAt = (stage, t) => along(stage.x, t);

/* ---- 10人の傘 ---- */
/** kaeri.js の1こま。人は { kind, x, h, w, row, came 0〜1, lean 0〜1, wet, rim }。奥の列（row 1）は小さく、すこし上に。 */
export const rowOf = (v, row) => (row ? { ...v, s: v.s * 0.84, gy: v.gy - 60 * v.s } : v);
export const roofAt = (p) => p.x * (1 - (p.row ? 0.42 : 0.3) * p.lean);
export function crowd(c, v, all, me, r, t) {
  const k = LOOKS.kaeri;
  street(c, v, k, {}, { t: 0 });
  const roofs = [];
  const put = (p) => {
    if (!p.came) return;
    const q = rowOf(v, p.row);
    // 来るときは、横から歩いてくる
    const x = p.x + Math.sign(p.x) * (1 - p.came) * 190;
    const step = p.came < 1 ? t : 0;
    // しみは外がわの肩に。左に立つ人は、裏がえしてこっちを向かせる
    c.save();
    if (x < 0) c.translate(q.cx * 2, 0), c.scale(-1, 1);
    person(c, q, p.kind, { ...p, x: Math.abs(x), turn: p.came < 1 ? 0 : 0.8, soft: true }, step);
    c.restore();
    const y = q.gy;
    if (p.kind === 'inu') {
      // くわえてきた傘。ひらき方は知らない
      const [hx, hy] = [q.cx + (x + 30) * q.s, y - 50 * q.s];
      c.save(), c.translate(hx, hy), c.scale(q.s, q.s), c.rotate(-0.1);
      shape(c, 'M-26 -3 L22 -6 L30 0 L22 6 L-26 3Z', '#c9362c');
      line(c, 'M-26 0 H-38 q-7 0 -6 7', '#f4ead6', 3);
      c.restore();
      return;
    }
    const u = x === p.x ? roofAt(p) : x;
    const look = LOOKS[p.kind === 'mother' ? 'saigo' : p.kind];
    umbrella(c, q, u, { ...p, x, sleeve: SLEEVES[p.kind] }, look, x < 0 ? 1 : -1, 0, p.rim);
    roofs.push([q.cx + (u - RIM) * q.s, q.cx + (u + RIM) * q.s, y - p.rim * q.s]);
  };
  for (const p of all) if (p.row) put(p);
  person(c, v, 'me', { ...me, x: 0 }, 0);
  for (const p of all) if (!p.row) put(p);
  rain(c, v, r, 0.08, k, (x, y) => roofs.some(([a, b, top]) => x > a && x < b && y > top - 24 * v.s));
  // 傘と傘のすき間から、左の肩へ
  if (me.drip !== null) {
    const [x, y] = [v.cx - 15 * v.s, v.gy - (TOP + 6 - (TOP - me.h + 6) * Math.min(1, me.drip * 1.25) ** 2) * v.s];
    const q = 3.4 * v.s;
    if (me.drip < 0.8) shape(c, `M${x} ${y - q * 2.6} Q${x + q * 1.5} ${y - q * 0.2} ${x} ${y + q} Q${x - q * 1.5} ${y - q * 0.2} ${x} ${y - q * 2.6}Z`, '#8fd0f2');
    // 肩ではねる
    else line(c, `M${x - q} ${y - q} l${-q * 2} ${-q * 2} M${x} ${y - q * 1.6} v${-q * 2.4} M${x + q} ${y - q} l${q * 2} ${-q * 2}`, '#8fd0f2', q * 0.6);
  }
}
const SLEEVES = { imouto: '#d8cfba', senpai: '#5b6c93', baachan: '#6b4a74', tomodachi: '#c25f3b', buchou: '#6f8f52', 'ano-hito': '#b55f5b', itoko: '#284478', ani: '#253f74', mother: '#7d9f97' };
