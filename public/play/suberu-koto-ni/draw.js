import { H, N, SLAB, cellOf, here, wordsAt } from './sim.js';
import { WORD } from './levels.js';

const INK = '#15203a';
const YEL = '#ffd21f';
const WALLS = [['#f7efe0', '#ecdfc6'], ['#dcefe6', '#c8e2d6'], ['#f9ddd2', '#f0c9ba']];
const FONT = "'Yuka', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
/** 建物の大きさと、置く場所 */
export function size(w, h, floors) {
  const u = Math.min((w - 12) / (N + 0.36), h / (floors * H + 1.5), 150);
  const tall = (floors * H + 1.05) * u;
  return { w, h, u, x: (w - N * u) / 2, y: Math.max(0.35 * u, (h - tall) * 0.62) };
}
/** 画面の点は、どの床か */
export function spotAt(z, level, px, py) {
  const c = Math.floor((px - z.x) / z.u);
  const f = Math.floor((py - z.y) / (H * z.u) - 0.16); // 床の厚みは、上の階のうち
  if (c < 0 || c >= N || f < 0 || f >= level.rows.length) return null;
  return { f, c, side: (px - z.x) / z.u - c < 0.5 ? 0 : 1 };
}
const box = (p, x, y, w, h, r = 0) => {
  p.beginPath();
  p.roundRect(x, y, w, h, r);
  p.fill();
};
const line = (p, pts, w, color) => {
  p.strokeStyle = color;
  p.lineWidth = w;
  p.lineCap = 'round';
  p.lineJoin = 'round';
  p.beginPath();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.stroke();
};
function text(p, s, x, y, px, color, align = 'center') {
  p.fillStyle = color;
  p.font = `900 ${px}px ${FONT}`;
  p.textAlign = align;
  p.textBaseline = 'middle';
  p.fillText(s, x, y);
}

/** 床に立てる看板。x は まん中、y は 足もと */
export function sign(p, x, y, u, word, tilt = 0) {
  const w = 0.4 * u;
  const h = 0.82 * u;
  p.save();
  p.translate(x, y);
  p.rotate(tilt);
  // うしろの脚
  p.fillStyle = '#b98f00';
  p.beginPath();
  p.moveTo(-w * 0.36, -h);
  p.lineTo(w * 0.62, -h * 0.96);
  p.lineTo(w * 0.74, 0);
  p.lineTo(-w * 0.2, 0);
  p.fill();
  p.fillStyle = YEL;
  p.beginPath();
  p.moveTo(-w * 0.4, -h);
  p.lineTo(w * 0.4, -h);
  p.lineTo(w * 0.54, 0);
  p.lineTo(w * 0.36, 0);
  p.lineTo(w * 0.33, -h * 0.07);
  p.lineTo(-w * 0.33, -h * 0.07);
  p.lineTo(-w * 0.36, 0);
  p.lineTo(-w * 0.54, 0);
  p.fill();
  const t = WORD[word].t;
  [...t].forEach((ch, i) => text(p, ch, 0, -h * 0.82 + i * h * 0.285, h * 0.29, INK));
  p.restore();
}

/** 看板のある床の、かわりかた */
const TINT = { suberu: '#6fd3f2', hayai: '#8fd18a', haneru: '#ff8f6b', omoi: '#7b5a4a', karui: '#b89cf2' };
function floorOf(p, x, y, u, words, now) {
  const has = (k) => words.includes(k);
  // 効いているのは、この床の上だけ。天井まで、うすく色がつく
  p.save();
  p.globalAlpha = 0.3;
  words.forEach((w, i) => {
    p.fillStyle = TINT[w];
    p.fillRect(x + (i * u) / words.length, y - (H - SLAB) * u, u / words.length, (H - SLAB) * u);
  });
  p.restore();
  const t = SLAB * u;
  p.save();
  p.beginPath();
  p.rect(x, y - 0.5 * u, u, 0.5 * u + t * 1.6);
  p.clip();
  p.fillStyle = has('omoi') && !has('karui') ? '#7b5a4a' : has('suberu') ? '#6fd3f2' : has('karui') && !has('omoi') ? '#d9c6ff' : has('haneru') ? '#ff8f6b' : '#8fd18a';
  box(p, x, y, u, t);
  if (has('suberu')) for (let i = 0; i < 3; i += 1) line(p, [[x + (0.16 + i * 0.3) * u, y + t * 0.28], [x + (0.3 + i * 0.3) * u, y + t * 0.28]], 0.045 * u, '#ffffff');
  if (has('hayai')) for (let i = -1; i < 4; i += 1) {
    const a = x + (((now * 0.9 + i * 0.25) % 1.1) - 0.05) * u;
    line(p, [[a, y + t * 0.25], [a + t * 0.32, y + t * 0.55], [a, y + t * 0.85]], 0.035 * u, INK);
  }
  if (has('haneru')) line(p, Array.from({ length: 13 }, (_, i) => [x + (i / 12) * u, y + t * (i % 2 ? 0.9 : 0.45)]), 0.035 * u, '#ffffff');
  if (has('omoi')) for (const a of [0.2, 0.5, 0.8]) line(p, [[x + (a - 0.05) * u, y + t * 0.5], [x + a * u, y + t * 0.85], [x + (a + 0.05) * u, y + t * 0.5]], 0.04 * u, '#ffffff');
  if (has('karui')) for (let i = 0; i < 4; i += 1) {
    const q = (now * 0.35 + i * 0.27) % 1;
    p.globalAlpha = 1 - q;
    p.fillStyle = '#8f6be0';
    p.beginPath();
    p.arc(x + (0.14 + i * 0.24) * u, y - q * 0.46 * u, 0.03 * u, 0, 7);
    p.fill();
  }
  p.restore();
}

const LOOK = {
  hito: { coat: '#2d4fd0', leg: '#1d2f7d', shoe: '#15203a', skin: '#f3bd95', w: 0.25, h: 0.36 },
  baba: { coat: '#8c4fa8', leg: '#d9c9b8', shoe: '#c23b3b', skin: '#eab48d', w: 0.29, h: 0.32 },
  sumo: { coat: '#eab48d', leg: '#eab48d', shoe: '#eab48d', skin: '#eab48d', w: 0.52, h: 0.42 },
  ko: { coat: '#f0592b', leg: '#2a8a6c', shoe: '#ffffff', skin: '#f3bd95', w: 0.21, h: 0.24 },
  doro: { coat: '#2f3b36', leg: '#2f3b36', shoe: '#15203a', skin: '#e2a77f', w: 0.25, h: 0.36 },
};
/** 人。足もとが原点。大きなくつと、まゆと、鼻だけの顔 */
export function person(p, k, x, y, u, o = {}) {
  const L = LOOK[k];
  const { dir = 1, step = 0, sit = false, air = false, stop = false, vy = 0, m = 1, spin = 0 } = o;
  const w = L.w * u;
  const h = L.h * u;
  const small = k === 'ko' ? 0.8 : k === 'baba' ? 0.9 : 1;
  const leg = 0.2 * u * small;
  p.save();
  p.translate(x, y);
  p.scale(dir * (m > 1.5 ? 1.14 : m < 0.6 ? 0.92 : 1), m > 1.5 ? 0.88 : m < 0.6 ? 1.05 : 1);
  if (spin) {
    p.translate(0, -0.4 * u);
    p.rotate(spin);
    p.translate(0, 0.4 * u);
  }
  if (sit) {
    p.translate(0.02 * u, leg * 0.72);
    p.rotate(-0.42);
  }
  const swing = Math.sin(step);
  const lw = (k === 'sumo' ? 0.16 : 0.085) * u * small;
  const foot = (a, back) => {
    // a: 足が前へ出ているぐあい -1〜1
    let fx = a * 0.17 * u * small;
    let fy = -Math.max(0, back) * 0.08 * u;
    if (sit) {
      fx = (back > 0 ? 0.36 : 0.3) * u * small;
      fy = (back > 0 ? -0.22 : -0.1) * u;
    } else if (air) {
      fx = (back > 0 ? 0.22 : -0.2) * u * small;
      fy = (vy < 0 ? -0.08 : back > 0 ? -0.12 : -0.02) * u;
    } else if (stop) {
      fx = (back > 0 ? 0.1 : -0.08) * u;
      fy = 0;
    }
    const hipX = (back > 0 ? 0.03 : -0.03) * u + (k === 'sumo' ? (back > 0 ? 0.08 : -0.08) * u : 0);
    line(p, [[hipX, -leg], [fx, fy - 0.05 * u]], lw, L.leg);
    p.fillStyle = L.shoe;
    p.save();
    p.translate(fx, fy);
    if (sit) p.rotate(-1);
    p.beginPath();
    p.moveTo(-0.07 * u, 0);
    p.lineTo(-0.07 * u, -0.08 * u);
    p.quadraticCurveTo(0.05 * u, -0.1 * u, 0.14 * u, -0.03 * u);
    p.quadraticCurveTo(0.16 * u, 0, 0.12 * u, 0);
    p.fill();
    if (k === 'ko') line(p, [[-0.05 * u, 0], [0.12 * u, 0]], 0.02 * u, INK);
    p.restore();
  };
  const arm = (front) => {
    const sh = -leg - h * 0.82;
    let ax = (front ? -swing : swing) * 0.13 * u;
    let ay = sh + 0.24 * u * small;
    if (air || sit) {
      ax = (front ? 0.2 : -0.22) * u;
      ay = sh - 0.13 * u;
    } else if (stop) {
      ax = (front ? 0.19 : -0.17) * u;
      ay = sh + 0.02 * u;
    } else if (k === 'doro') {
      ax = front ? 0.2 * u : 0.12 * u;
      ay = sh + 0.09 * u;
    }
    const sx = (front ? 0.3 : -0.3) * w;
    line(p, [[sx, sh + 0.05 * u], [(sx + ax) / 2 + 0.02 * u, (sh + ay) / 2 + 0.03 * u], [sx + ax, ay]], lw * 0.95, front ? L.coat : L.leg);
    p.fillStyle = L.skin;
    p.beginPath();
    p.arc(sx + ax, ay, lw * 0.55, 0, 7);
    p.fill();
    return [sx + ax, ay];
  };
  const far = arm(false);
  if (k === 'doro') {
    // 大きなふくろ
    p.fillStyle = '#cfc4a5';
    p.beginPath();
    p.ellipse(-0.24 * u, -leg - h * 0.62, 0.2 * u, 0.23 * u, 0.3, 0, 7);
    p.fill();
    line(p, [[-0.18 * u, -leg - h * 1.02], [0.1 * u, -leg - h * 0.86]], 0.05 * u, '#cfc4a5');
  }
  if (k === 'hito') {
    p.fillStyle = '#a5552d';
    box(p, far[0] - 0.09 * u, far[1] + 0.01 * u, 0.19 * u, 0.14 * u, 0.02 * u);
  }
  foot(-swing, -swing || -0.1);
  foot(swing, swing || 0.1);
  // 胴
  p.fillStyle = L.coat;
  if (k === 'sumo') {
    p.beginPath();
    p.ellipse(0.02 * u, -leg - h * 0.44, w * 0.52, h * 0.56, 0, 0, 7);
    p.fill();
    p.fillStyle = '#263a9c';
    box(p, -w * 0.45, -leg - h * 0.17, w * 0.95, 0.11 * u, 0.04 * u);
    box(p, w * 0.1, -leg - h * 0.08, 0.1 * u, 0.16 * u, 0.02 * u);
  } else {
    p.beginPath();
    p.moveTo(-w * 0.42, -leg - h);
    p.quadraticCurveTo(w * 0.5, -leg - h * 1.05, w * 0.5, -leg - h * 0.5);
    p.lineTo(w * 0.56, -leg + 0.03 * u);
    p.lineTo(-w * 0.56, -leg + 0.03 * u);
    p.closePath();
    p.fill();
  }
  if (k === 'hito') {
    p.fillStyle = '#ffffff';
    p.beginPath();
    p.moveTo(w * 0.1, -leg - h);
    p.lineTo(w * 0.48, -leg - h * 0.9);
    p.lineTo(w * 0.44, -leg - h * 0.52);
    p.fill();
    line(p, [[w * 0.34, -leg - h * 0.92], air || sit ? [-w * 0.3, -leg - h * 1.16] : [w * 0.42, -leg - h * 0.45]], 0.04 * u, '#e8362d');
  }
  if (k === 'ko') {
    p.fillStyle = '#e02c50';
    box(p, -w * 0.95, -leg - h * 0.95, w * 0.62, h * 0.8, 0.04 * u);
  }
  if (k === 'doro') for (const a of [0.3, 0.55, 0.8]) line(p, [[-w * 0.4, -leg - h * a], [w * 0.44, -leg - h * a]], 0.035 * u, '#e9efe6');
  // 頭
  const hx = 0.05 * u;
  const hy = -leg - h - 0.09 * u * small;
  const r = 0.115 * u * (k === 'sumo' ? 1.12 : small);
  p.fillStyle = L.skin;
  p.beginPath();
  p.ellipse(hx, hy, r, r * 1.12, 0, 0, 7);
  p.fill();
  p.beginPath();
  p.ellipse(hx + r * 1.02, hy + r * 0.12, r * 0.4, r * 0.28, 0, 0, 7);
  p.fill();
  const scared = air || stop || sit;
  line(p, [[hx + r * 0.3, hy - r * (scared ? 0.62 : 0.3)], [hx + r * 0.78, hy - r * (scared ? 0.45 : 0.34)]], 0.024 * u, k === 'baba' ? '#ffffff' : INK);
  if (scared) {
    p.fillStyle = INK;
    p.beginPath();
    p.ellipse(hx + r * 0.62, hy + r * 0.62, r * 0.17, r * 0.24, 0, 0, 7);
    p.fill();
  } else line(p, [[hx + r * 0.45, hy + r * 0.62], [hx + r * 0.78, hy + r * 0.56]], 0.022 * u, INK);
  const cap = (color, up = 1.12) => {
    p.fillStyle = color;
    p.beginPath();
    p.ellipse(hx - r * 0.12, hy - r * 0.3, r * 1.05, r * up, 0, Math.PI * 0.94, Math.PI * 1.96);
    p.fill();
  };
  if (k === 'hito') cap(INK, 0.95);
  if (k === 'baba') {
    cap('#e8e4ee', 1);
    p.fillStyle = '#e8e4ee';
    p.beginPath();
    p.arc(hx - r * 0.95, hy - r * 0.75, r * 0.5, 0, 7);
    p.fill();
  }
  if (k === 'sumo') {
    cap(INK, 0.95);
    p.fillStyle = INK;
    box(p, hx - r * 0.5, hy - r * 1.6, r * 1.1, r * 0.42, r * 0.2);
  }
  if (k === 'ko') {
    cap(YEL, 1.2);
    p.fillStyle = YEL;
    box(p, hx + r * 0.5, hy - r * 0.52, r * 1.05, r * 0.24, r * 0.1);
  }
  if (k === 'doro') {
    cap('#ffffff', 1.05);
    line(p, [[hx - r * 0.9, hy - r * 0.45], [hx + r * 0.75, hy - r * 0.6]], 0.03 * u, '#3a63c9');
    line(p, [[hx + r * 0.2, hy + r * 1.02], [hx - r * 0.95, hy - r * 0.1]], 0.05 * u, '#ffffff');
    p.fillStyle = '#ffffff';
    p.beginPath();
    p.ellipse(hx + r * 0.3, hy + r * 1.1, r * 0.4, r * 0.2, 0.4, 0, 7);
    p.fill();
  }
  const near = arm(true);
  if (k === 'baba') {
    const down = air ? near[1] + 0.3 * u : -0.005 * u;
    line(p, [[near[0] - 0.03 * u, near[1] - 0.03 * u], [near[0] + 0.03 * u, near[1] - 0.04 * u], [near[0] + 0.06 * u, down]], 0.035 * u, '#6b4226');
  }
  p.restore();
}

function thing(p, z, t, now) {
  const { u } = z;
  const x = z.x + (t.c + 0.5) * u;
  const y = z.y + (t.f + 1) * H * u;
  if (t.gone) {
    const q = now - t.at;
    if (q > 0.9) {
      // かけらが、床にのこる
      for (let i = 0; i < 5; i += 1) {
        p.fillStyle = t.k === 'glass' ? '#a7dcea' : '#c99a5b';
        box(p, x + (i * 0.16 - 0.36) * u, y - 0.035 * u, 0.1 * u, 0.035 * u);
      }
      return;
    }
    for (let i = 0; i < 11; i += 1) {
      p.save();
      p.translate(x + t.dir * q * (0.5 + (i % 4) * 0.42) * u, Math.min(y - 0.03 * u, y - (0.15 + i * 0.12) * u + (q * q * 2.6 - q * (i % 3)) * u));
      p.rotate(q * (i + 3));
      p.fillStyle = t.k === 'glass' ? '#a7dcea' : i % 2 ? '#c99a5b' : '#a87a40';
      box(p, -0.06 * u, -0.05 * u, 0.13 * u, 0.1 * u);
      p.restore();
    }
    return;
  }
  if (t.k === 'box') {
    p.fillStyle = '#c99a5b';
    box(p, x - 0.3 * u, y - 0.6 * u, 0.6 * u, 0.6 * u);
    p.fillStyle = '#e8d3a4';
    box(p, x - 0.05 * u, y - 0.6 * u, 0.1 * u, 0.6 * u);
    line(p, [[x - 0.29 * u, y - 0.36 * u], [x + 0.29 * u, y - 0.36 * u]], 0.02 * u, '#96692f');
  } else {
    const top = y - (H - SLAB) * u;
    p.fillStyle = 'rgb(150 215 232 / 0.6)';
    box(p, x - 0.07 * u, top, 0.14 * u, (H - SLAB) * u);
    line(p, [[x - 0.07 * u, top], [x - 0.07 * u, y]], 0.03 * u, '#3c8ea6');
    line(p, [[x + 0.07 * u, top], [x + 0.07 * u, y]], 0.03 * u, '#3c8ea6');
    p.fillStyle = INK;
    box(p, x - 0.12 * u, y - 0.62 * u, 0.24 * u, 0.05 * u, 0.02 * u);
    line(p, [[x - 0.03 * u, y - 1.35 * u], [x + 0.04 * u, y - 1.55 * u]], 0.02 * u, '#ffffff');
  }
}

/** 1枚の絵。o: { hand 持っている言葉, over 指のある所, trail 前の人の通ったあと, said ふきだし, now, bad 警備室か } */
export function paint(p, z, s, o) {
  const { u, x: X, y: Y } = z;
  const { now } = o;
  const F = s.rows.length;
  const L = s.level;
  // 空と地面
  p.fillStyle = '#2458e6';
  p.fillRect(0, 0, z.w, z.h);
  const base = Y + F * H * u;
  p.fillStyle = '#15203a';
  p.fillRect(0, base, z.w, z.h - base);
  // 建物
  p.fillStyle = '#ffffff';
  box(p, X - 0.12 * u, Y - 0.12 * u, (N + 0.24) * u, F * H * u + 0.12 * u);
  // 上の階は、もうしまっている。空いた高さのぶんだけ、建物がのびる
  const more = o.plain ? 0 : Math.max(0, Math.min(3, Math.floor((Y / u - 0.85) / 1.3)));
  const roof = Y - more * 1.3 * u;
  if (more) {
    p.fillStyle = '#ffffff';
    p.fillRect(X - 0.12 * u, roof - 0.12 * u, (N + 0.24) * u, more * 1.3 * u + 0.12 * u);
    for (let i = 0; i < more; i += 1) for (let c = 0; c < N; c += 1) {
      const wx = X + (c + 0.1) * u;
      const wy = roof + (i * 1.3 + 0.18) * u;
      p.fillStyle = '#b9c8ee';
      p.fillRect(wx, wy, 0.8 * u, 0.9 * u);
      // 半分だけ下りたブラインド
      p.fillStyle = '#dfe7fa';
      p.fillRect(wx, wy, 0.8 * u, ((c * 7 + i * 5) % 4) * 0.2 * u + 0.15 * u);
    }
  }
  if (roof > 0.8 * u && !o.plain) {
    const bw = 3.3 * u;
    p.fillStyle = '#ffffff';
    box(p, X + N * u * 0.5 - bw / 2, roof - 0.72 * u, bw, 0.52 * u, 0.06 * u);
    for (const a of [-1.2, 1.2]) line(p, [[X + (N / 2 + a) * u, roof - 0.22 * u], [X + (N / 2 + a) * u, roof - 0.08 * u]], 0.06 * u, '#ffffff');
    text(p, 'となり百貨店', X + (N * u) / 2, roof - 0.45 * u, 0.34 * u, '#2458e6');
  }
  for (let f = 0; f < F; f += 1) {
    const [a, b] = WALLS[(f + (o.tone ?? 0)) % WALLS.length];
    const top = Y + f * H * u;
    const y = top + H * u;
    p.fillStyle = a;
    p.fillRect(X, top, N * u, H * u);
    p.fillStyle = b;
    p.fillRect(X, y - 0.5 * u, N * u, 0.5 * u);
    if (F > 1) text(p, `${F - f}階`, X + 1.16 * u, top + (SLAB + 0.2) * u, 0.24 * u, '#15203a99', 'left');
  }
  // 入口と出口
  const door = (f, c, word, color) => {
    const x = X + c * u;
    const y = Y + (f + 1) * H * u;
    p.fillStyle = color;
    box(p, x + 0.12 * u, y - 1.18 * u, 0.76 * u, 1.18 * u);
    p.fillStyle = word === '出口' ? '#c9f3da' : '#59657f';
    box(p, x + 0.2 * u, y - 1.1 * u, 0.6 * u, 1.1 * u);
    p.fillStyle = color;
    box(p, x + 0.08 * u, y - 1.56 * u, 0.84 * u, 0.36 * u, 0.04 * u);
    text(p, word, x + 0.5 * u, y - 1.37 * u, 0.27 * u, '#ffffff');
  };
  door(L.from[0], L.from[1], '入口', '#59657f');
  door(L.to[0], L.to[1], '出口', '#0a8a4a');
  // 地下
  p.fillStyle = '#26324f';
  p.fillRect(X, base, N * u, 1.05 * u);
  if (s.rows[F - 1].includes(' ') || s.rows[F - 1].includes('~')) {
    if (o.bad) {
      // 警備室。おまわりさんが、お茶をのんでいる
      text(p, '地下　警備室', X + 0.2 * u, base + 0.42 * u, 0.24 * u, '#ffffff', 'left');
    } else text(p, '地下', X + 0.2 * u, base + 0.42 * u, 0.24 * u, '#ffffff', 'left');
  }
  // 床
  for (let f = 0; f < F; f += 1) {
    const y = Y + (f + 1) * H * u;
    for (let c = 0; c < N; c += 1) {
      const x = X + c * u;
      const ch = s.rows[f][c];
      const words = wordsAt(s, f, c);
      if (ch !== ' ') {
        p.fillStyle = '#8a93a8';
        p.fillRect(x, y, u + 0.6, SLAB * u);
        p.fillStyle = '#c3cad8';
        p.fillRect(x, y, u + 0.6, SLAB * 0.3 * u);
        if (words.length) floorOf(p, x, y, u, words, now);
        if (ch === '~') line(p, [[x + 0.12 * u, y], [x + 0.26 * u, y + 0.12 * u], [x + 0.4 * u, y + 0.03 * u], [x + 0.52 * u, y + 0.17 * u], [x + 0.68 * u, y + 0.04 * u], [x + 0.86 * u, y + 0.15 * u]], 0.045 * u, INK);
      } else {
        // 穴のふち。しましまの札で、あぶない所だと分かるように
        p.fillStyle = f === F - 1 ? '#26324f' : WALLS[(f + 1 + (o.tone ?? 0)) % WALLS.length][0];
        p.fillRect(x, y, u, SLAB * u);
        for (const e of [c > 0 && s.rows[f][c - 1] !== ' ' ? x : null, c < N - 1 && s.rows[f][c + 1] !== ' ' ? x + u : null]) {
          if (e === null) continue;
          p.fillStyle = '#e8362d';
          p.fillRect(e - 0.03 * u, y, 0.06 * u, SLAB * u);
        }
      }
      // 持っているあいだ、置ける所が点線で出る
      if (o.hand && ch !== ' ' && !(L.to[0] === f && L.to[1] === c) && words.length < 2 && !words.includes(o.hand)) {
        const on = o.over && o.over.f === f && o.over.c === c;
        p.save();
        p.strokeStyle = on ? '#e8362d' : INK;
        p.lineWidth = on ? 0.06 * u : 2;
        p.setLineDash(on ? [] : [6, 5]);
        p.beginPath();
        p.roundRect(x + 0.07 * u, y - 0.92 * u, 0.86 * u, 0.88 * u, 6);
        p.stroke();
        p.restore();
      }
    }
  }
  if (o.trail) {
    p.fillStyle = '#e8362d';
    for (const [tx, ty] of o.trail) {
      p.beginPath();
      p.arc(X + tx * u, Y + (ty - 0.34) * u, Math.max(1.6, 0.034 * u), 0, 7);
      p.fill();
    }
    const [ex, ey] = o.trail.at(-1) ?? [0, 0];
    if (o.cross) {
      const a = X + ex * u;
      const b = Y + (ey - 0.34) * u;
      const r = 0.13 * u;
      line(p, [[a - r, b - r], [a + r, b + r]], 0.07 * u, '#e8362d');
      line(p, [[a + r, b - r], [a - r, b + r]], 0.07 * u, '#e8362d');
    }
  }
  for (const t of s.things) thing(p, z, t, o.clock ?? s.t);
  const boards = () => {
    for (const [key, words] of Object.entries(s.signs)) {
      const [f, c] = key.split(':').map(Number);
      if (s.rows[f][c] === ' ') continue; // 床といっしょに落ちた
      const y = Y + (f + 1) * H * u;
      words.forEach((w, i) => sign(p, X + (c + (words.length > 1 ? 0.27 + i * 0.46 : 0.5)) * u, y - 0.01 * u, u, w, words.length > 1 ? (i ? 0.03 : -0.03) : 0));
    }
  };
  // 開店前は、看板がいちばん手前。歩いているあいだは、人が手前
  if (!o.still) boards();
  // 人
  const q = s.p;
  if (o.show !== false && !(s.over && s.over !== 'lost')) {
    const c = cellOf(q.x);
    const f = Math.max(0, Math.min(F - 1, Math.ceil(q.y / H - 0.001) - 1));
    const now2 = here(q, wordsAt(s, f, c));
    p.save();
    // 地下に入ったら、床の下にかくれる
    person(p, q.k, X + q.x * u, Y + q.y * u, u, { dir: q.dir, step: (q.x + q.y) * 7.5, sit: q.sit && !q.air, air: q.air, vy: q.vy, stop: q.wait > 0 && q.turn, m: now2.m / q.m, spin: q.air && q.y > F * H + 0.1 ? 0.5 : 0 });
    p.restore();
    if (o.said) bubble(p, z, X + q.x * u, Y + (q.y - 1.02) * u, o.said);
  }
  if (o.still) boards();
}
function bubble(p, z, x, y, s) {
  const px = Math.max(14, 0.21 * z.u);
  p.font = `900 ${px}px ${FONT}`;
  const w = p.measureText(s).width + px * 1.1;
  const h = px * 1.75;
  const a = Math.max(4, Math.min(z.w - w - 4, x - w / 2));
  const b = Math.max(4, y - h);
  p.fillStyle = INK;
  box(p, a, b, w, h, h * 0.3);
  p.beginPath();
  p.moveTo(x - 6, b + h - 1);
  p.lineTo(x + 6, b + h - 1);
  p.lineTo(x, b + h + 8);
  p.fill();
  text(p, s, a + w / 2, b + h * 0.53, px, '#ffffff');
}
