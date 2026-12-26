/*
 * 雪の道の、うしろの景色: 空、山、杉林、となり町の屋根。黒い線を使わず、版画のように色の面だけで描く
 * （前を歩く子は、ペンで描いたらくがき。景色まで同じ線で描くと、どちらも素材集の絵に見える）。
 * 層ごとに、よこ TILE の絵を1度だけ描いて、とっておく。歩いているあいだは、はるだけ。
 */
import { luck, mix } from './nenga-road.js';

const TILE = 640;
const TOP = 620;
const GLOW = '#ffd061';

function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
const rect = (c, x, y, w, h, fill) => {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
};
/** 夜は空の色にしずむ。 */
const dim = (color, L, k = 0) => mix(color, L.sky[0], Math.min(0.9, k + L.lamp * 0.5));

/* ---- 山 ---- */
const SUMMIT = 520;
function mountain(c, L, i) {
  const r = (k) => luck(i, 40 + k);
  const [x, high] = [i * SUMMIT + r(1) * 200, 210 + r(2) * 190];
  const [left, right] = [high * (1.5 + r(3) * 0.5), high * (1.35 + r(4) * 0.6)];
  // 稜線。頂上から、がたがたとおりる
  const side = (wide, dir) => Array.from({ length: 9 }, (_, k) => {
    const u = (k + 1) / 9;
    return [x + dir * wide * u, -high * (1 - u) ** 1.25 + (k < 8 ? (luck(i * 31 + k, dir + 50) - 0.5) * high * 0.07 : 0)];
  });
  const [a, b] = [side(left, -1), side(right, 1)];
  c.save();
  poly(c, [...a.toReversed(), [x, -high], ...b, [x + right, 60], [x - left, 60]], L.cap);
  c.clip();
  // かげになる右の面と、谷のすじ。上は細く、下ほど太い
  const shade = mix(L.far, L.cap, 0.18);
  const spine = Array.from({ length: 7 }, (_, k) => [x - high * 0.1 * (k + 1) * (0.4 + luck(i * 17 + k, 60)) * (k % 2 ? 1 : -0.35), -high * (1 - (k + 1) / 7)]);
  poly(c, [[x, -high], ...b, [x + right, 60], [x, 60], ...spine.toReversed()], shade);
  for (let k = 0; k < 15; k++) {
    const lit = k % 3 !== 0;
    const u = 0.14 + (lit ? 0.8 : 0.3) * luck(i * 13 + k, 70);
    const sx = lit ? x - left * u * 0.9 : x + right * u * 0.8;
    const sy = -high * (1 - u) ** 1.25 + 10;
    const long = high * (0.2 + 0.3 * luck(i * 13 + k, 71));
    const lean = (lit ? -1 : 1) * long * 0.7;
    poly(c, [[sx, sy], [sx + lean * 0.5 + 5, sy + long * 0.5], [sx + lean + long * 0.24, sy + long], [sx + lean * 0.9, sy + long], [sx + lean * 0.5 - 5, sy + long * 0.55]], lit ? shade : L.cap);
  }
  c.restore();
}
/* ---- 杉林 ---- */
const crest = (x) => -88 - 34 * Math.sin(x / 330) - 16 * Math.sin(x / 121 + 2);
function cedar(c, x, y, h, dark, snow, r) {
  const w = h * 0.2;
  const [L, R] = [[], []];
  const n = 6;
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n;
    const q = w * u * (0.85 + 0.3 * r(k));
    L.push([x - q, y - h * (1 - u) + h * 0.03], [x - q * 0.55, y - h * (1 - u) - h * 0.02]);
    R.push([x + q, y - h * (1 - u) + h * 0.03], [x + q * 0.55, y - h * (1 - u) - h * 0.02]);
  }
  poly(c, [[x, y - h], ...R, [x, y + 8], ...L.toReversed()], dark);
  // 枝にのった雪は、左だけ
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n;
    const q = w * u * (0.85 + 0.3 * r(k));
    const yy = y - h * (1 - u) + h * 0.03;
    poly(c, [[x - q, yy], [x - q * 0.5, yy - h * 0.095], [x + q * 0.12, yy - h * 0.1], [x - q * 0.2, yy - h * 0.035]], snow);
  }
}
function forest(c, L, x0, x1) {
  const back = mix(L.mid, L.sky[2], 0.42);
  c.beginPath();
  c.moveTo(x0, 60);
  for (let x = x0; x <= x1; x += 16) c.lineTo(x, crest(x) - 26 * luck(x / 16, 80));
  c.lineTo(x1, 60);
  c.fillStyle = back;
  c.fill();
  for (let i = Math.floor(x0 / 27) - 2; i <= x1 / 27 + 2; i++) {
    if (luck(Math.floor(i / 5), 81) < 0.25) continue;
    const x = i * 27 + luck(i, 82) * 22;
    cedar(c, x, crest(x) + 34, 74 + luck(i, 83) * 62, mix(L.mid, L.sky[2], 0.22), mix(L.cap, L.mid, 0.3), (k) => luck(i, 84 + k));
  }
}

/* ---- 町の家 ---- */
/** 屋根の雪: 上はなだらか、下のふちは、ぽってりたれる。 */
function snowRoof(c, [x0, x1, y], [r0, r1, ry], thick, L) {
  const lip = (dy, fill) => {
    c.beginPath();
    c.moveTo(r0, ry);
    c.lineTo(r1, ry);
    c.quadraticCurveTo(r1 + 9, ry + 2, r1 + 10, ry + 10);
    c.lineTo(x1, y - 4);
    c.quadraticCurveTo(x1 + 5, y + dy, x1 - 8, y + dy);
    const n = Math.max(2, Math.round((x1 - x0) / 62));
    for (let i = 0; i < n; i++) {
      const [a, b] = [x1 - 8 - ((x1 - x0 - 16) * i) / n, x1 - 8 - ((x1 - x0 - 16) * (i + 1)) / n];
      c.quadraticCurveTo((a + b) / 2, y + dy + (i % 2 ? 7 : -3), b, y + dy);
    }
    c.quadraticCurveTo(x0 - 5, y + dy, x0, y - 4);
    c.lineTo(r0 - 10, ry + 10);
    c.quadraticCurveTo(r0 - 9, ry + 2, r0, ry);
    c.fillStyle = fill;
    c.fill();
  };
  lip(thick, mix(L.shade, L.far, 0.22));
  lip(thick * 0.3, L.roof);
}
function panes(c, x, y, w, h, L, on, wood) {
  const lit = on && L.lamp > 0.3;
  rect(c, x - 4, y - 4, w + 8, h + 8, mix(wood, '#000000', 0.3));
  rect(c, x, y, w, h, lit ? GLOW : mix(L.far, '#22304a', 0.45));
  // 障子の下がわは、すこし明るい
  if (lit) rect(c, x, y + h * 0.55, w, h * 0.45, '#ffe49a');
  c.fillStyle = mix(wood, '#000000', 0.3);
  const n = Math.max(2, Math.round(w / 22));
  for (let i = 1; i < n; i++) c.fillRect(x + (w * i) / n - 1.5, y, 3, h);
  c.fillRect(x, y + h * 0.5 - 1.5, w, 3);
}
const WOODS = ['#5a3a30', '#6e4a38', '#4a3b42', '#8a5540', '#8d8070'];
const CLOTHS = ['#d8412f', '#2d5f9e', '#e0a32a'];
function house(c, L, r) {
  const wood = dim(WOODS[Math.floor(r(1) * WOODS.length)], L);
  const deep = mix(wood, '#000000', 0.28);
  const [w, wall] = [170 + r(2) * 110, 76 + r(3) * 26];
  const rise = 74 + r(4) * 26;
  const on = r(5) < 0.8;
  if (r(6) < 0.42) {
    // 三角の壁が、こちらを向く家
    const half = w * 0.4;
    poly(c, [[-half, 6], [-half, -wall], [0, -wall - rise], [half, -wall], [half, 6]], wood);
    c.fillStyle = deep;
    for (let x = -half + 14; x < half; x += 20) c.fillRect(x, -wall, 2.5, wall + 4);
    rect(c, -half, -wall - 3, half * 2, 5, deep);
    panes(c, -19, -wall - rise * 0.52, 38, 28, L, on && r(7) < 0.5, wood);
    panes(c, -half + 20, -wall + 24, half * 0.8, 36, L, on, wood);
    rect(c, half * 0.3, -wall + 20, half * 0.46, wall - 16, deep);
    const t = 20 + r(8) * 8;
    for (const [grow, fill] of [[10, mix(L.shade, L.far, 0.22)], [0, L.roof]]) {
      c.beginPath();
      c.moveTo(-half - 32, -wall + 20 + grow);
      c.quadraticCurveTo(-half - 40, -wall + 6, -half - 26, -wall - 10);
      c.lineTo(-12, -wall - rise - t);
      c.quadraticCurveTo(0, -wall - rise - t - 9, 12, -wall - rise - t);
      c.lineTo(half + 26, -wall - 10);
      c.quadraticCurveTo(half + 40, -wall + 6, half + 32, -wall + 20 + grow);
      c.lineTo(0, -wall - rise + 6 + grow);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
  } else {
    rect(c, -w / 2, -wall, w, wall + 6, wood);
    c.fillStyle = deep;
    for (let x = -w / 2 + 16; x < w / 2; x += 22) c.fillRect(x, -wall, 2.5, wall + 4);
    rect(c, -w / 2, -wall, w, 20, deep);
    panes(c, -w / 2 + 22, -wall + 30, w * 0.36, 34, L, on, wood);
    const dx = w * 0.1;
    rect(c, dx, -wall + 26, w * 0.3, wall - 20, L.lamp > 0.3 && on ? '#f3b54a' : deep);
    // のれん
    if (r(9) < 0.42) for (let i = 0; i < 3; i++) rect(c, dx + (w * 0.3 * i) / 3 + 1, -wall + 24, w * 0.1 - 2, 26, dim(CLOTHS[Math.floor(r(10) * 3)], L, -0.12));
    const skew = (r(11) - 0.5) * 30;
    snowRoof(c, [-w / 2 - 26, w / 2 + 26, -wall], [-w / 2 + 22 + skew, w / 2 - 22 + skew, -wall - rise], 18, L);
    if (r(12) < 0.4) {
      const cx = w * 0.22 + skew;
      rect(c, cx, -wall - rise - 26, 20, 44, deep);
      rect(c, cx - 4, -wall - rise - 38, 28, 14, L.roof);
    }
  }
  // 軒の下にたまった雪
  c.beginPath();
  c.moveTo(-w / 2 - 34, 10);
  c.quadraticCurveTo(-w * 0.34, -20 - r(13) * 12, -w * 0.12, 0);
  c.quadraticCurveTo(w * 0.1, 6, w * 0.3, -6 - r(14) * 14);
  c.quadraticCurveTo(w * 0.5, -10, w / 2 + 30, 12);
  c.closePath();
  c.fillStyle = L.roof;
  c.fill();
}
const LANDMARKS = [
  // 銭湯のえんとつ
  (c, L) => {
    const wall = dim('#b0a596', L);
    poly(c, [[-17, 4], [-12, -372], [12, -372], [17, 4]], wall);
    poly(c, [[2, 4], [2, -372], [12, -372], [17, 4]], mix(wall, '#000000', 0.16));
    for (const y of [-352, -300]) rect(c, -13, y, 26, 7, dim('#c23a2c', L));
    c.fillStyle = L.roof;
    c.beginPath();
    c.ellipse(0, -374, 16, 8, 0, 0, 7);
    c.fill();
    c.fillStyle = L.lamp > 0.3 ? '#fff0bd' : mix(wall, '#000000', 0.7);
    c.font = "800 26px 'Hiragino Sans','Noto Sans JP',sans-serif";
    c.textAlign = 'center';
    c.fillText('ゆ', 0, -222);
  },
  // 火の見やぐら
  (c, L) => {
    const iron = dim('#5c4a4a', L);
    c.strokeStyle = iron;
    c.lineWidth = 6;
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(s * 34, 4);
      c.lineTo(s * 13, -290);
    }
    for (let i = 0; i < 5; i++) {
      const [a, b] = [34 - 4.2 * i, 34 - 4.2 * (i + 1)];
      const [y, z] = [-i * 56, -(i + 1) * 56];
      c.moveTo(-a, y);
      c.lineTo(b, z);
      c.moveTo(a, y);
      c.lineTo(-b, z);
      c.moveTo(-b, z);
      c.lineTo(b, z);
    }
    c.stroke();
    rect(c, -28, -300, 56, 9, iron);
    for (const x of [-22, 17]) rect(c, x, -338, 5, 40, iron);
    poly(c, [[-5, -330], [5, -330], [8, -312], [-8, -312]], dim('#d9a441', L));
    poly(c, [[-38, -334], [0, -372], [38, -334]], iron);
    c.beginPath();
    c.moveTo(-40, -334);
    c.quadraticCurveTo(-8, -356, -5, -378);
    c.quadraticCurveTo(0, -386, 5, -378);
    c.quadraticCurveTo(8, -356, 40, -334);
    c.quadraticCurveTo(0, -346, -40, -334);
    c.fillStyle = L.roof;
    c.fill();
  },
  // 神社
  (c, L) => {
    const red = dim('#d33a28', L, -0.1);
    for (const x of [-66, 50]) rect(c, x, -176, 16, 182, red);
    rect(c, -74, -140, 148, 12, red);
    poly(c, [[-104, -198], [104, -198], [92, -172], [-92, -172]], red);
    c.beginPath();
    c.moveTo(-110, -196);
    c.quadraticCurveTo(-104, -216, -84, -212);
    c.quadraticCurveTo(0, -200, 84, -212);
    c.quadraticCurveTo(104, -216, 110, -196);
    c.closePath();
    c.fillStyle = L.roof;
    c.fill();
  },
];
/** 雪をかぶった、はだかの木。 */
function bare(c, L, r) {
  const twig = (x, y, a, len, w) => {
    const [x1, y1] = [x + Math.cos(a) * len, y + Math.sin(a) * len];
    for (const [d, color] of [[0, dim('#4a3a3a', L)], [-w * 0.42, L.roof]]) {
      c.strokeStyle = color;
      c.lineWidth = d ? w * 0.45 : w;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x, y + d);
      c.lineTo(x1, y1 + d);
      if (!d || Math.abs(Math.cos(a)) > 0.3) c.stroke();
    }
    if (w < 3) return;
    twig(x1, y1, a - 0.5 - r(w) * 0.25, len * 0.72, w * 0.62);
    twig(x1, y1, a + 0.42 + r(w + 1) * 0.3, len * 0.76, w * 0.62);
  };
  twig(0, 6, -Math.PI / 2 + (r(1) - 0.5) * 0.2, 62 + r(2) * 24, 11);
}
/** 家なみの1列。奥の列と手前の列で、同じ描き方の大きさをかえる。 */
function street(size, gap, slope, seed, open) {
  /** 町の立つ雪。1まいの紙には入れない（年が変わる瞬間に、家だけが跳ぶ）。 */
  const ground = (c, L, x0, x1) => {
    c.beginPath();
    c.moveTo(x0, 200);
    for (let x = x0; x <= x1 + 16; x += 16) c.lineTo(x, slope(x));
    c.lineTo(x1 + 16, 200);
    c.closePath();
    c.fillStyle = mix(L.shade, L.snow, open);
    c.fill();
  };
  const paint = (c, L, x0, x1) => {
    const reach = 260 * size;
    for (let i = Math.floor((x0 - reach) / gap); i <= (x1 + reach) / gap; i++) {
      const r = (k) => luck(i, seed + k);
      const x = i * gap + r(20) * gap * 0.35;
      c.save();
      c.translate(x, slope(x) + 6);
      c.scale(size, size);
      const pick = r(21);
      if (((i % 9) + 9) % 9 === 4) LANDMARKS[(((Math.floor(i / 9) + seed) % 3) + 3) % 3](c, L);
      else if (pick < 0.66 - open * 0.3) house(c, L, r);
      else if (pick < 0.84) cedar(c, 0, 8, 210 + r(22) * 90, dim('#2f5a50', L, 0.05), L.roof, (k) => r(30 + k));
      else if (pick < 0.94) bare(c, L, r);
      c.restore();
    }
  };
  return { paint, ground };
}
const LAYERS = [
  { p: 0.03, paint: (c, L, x0, x1) => { for (let i = Math.floor(x0 / SUMMIT) - 2; i <= x1 / SUMMIT + 2; i++) mountain(c, L, i); } },
  { p: 0.1, paint: forest },
  { p: 0.24, mist: true, high: 0.6, ...street(0.5, 88, (x) => -96 - 15 * Math.sin(x / 240 + 1), 200, 0) },
  { p: 0.42, high: 1, ...street(0.86, 205, (x) => -64 - 12 * Math.sin(x / 300), 400, 0.5) },
];

/* ---- はる ---- */
const held = new WeakMap();
/**
 * 空より前、歩く道よりうしろ。c は、地面が y=0 になるように動かしてある。half は、画面の左右の広さ。
 * 光は5分ごとの色にまとめるので、絵を描き直すのは、5分に1度と、新しい所へ来たときだけ。
 */
export function paintView(c, { at, half, scale, light: L, peaks = 1, lift = 0 }) {
  const dense = scale * Math.min(2, c.getTransform().a / scale || 1);
  const key = [dense.toFixed(4), ...L.sky, L.snow, L.cap].join();
  let box = held.get(c.canvas);
  if (box?.key !== key) held.set(c.canvas, (box = { key, tiles: new Map() }));
  LAYERS.forEach(({ p, mist, paint, ground, high = 0 }, n) => {
    const x = at * p;
    const [a, b] = [Math.floor((x - half) / TILE), Math.floor((x + half) / TILE)];
    if (mist) {
      const g = c.createLinearGradient(0, -230, 0, -80);
      g.addColorStop(0, `${L.sky[2]}00`);
      g.addColorStop(1, `${L.sky[2]}d0`);
      c.fillStyle = g;
      c.fillRect(-half - 10, -230, half * 2 + 20, 190);
    }
    if (ground) {
      c.save();
      c.translate(-x, 0);
      ground(c, L, Math.floor((x - half) / 16) * 16, x + half);
      c.restore();
    }
    for (let i = a; i <= b; i++) {
      const id = `${n}:${i}`;
      let tile = box.tiles.get(id);
      if (!tile) {
        tile = document.createElement('canvas');
        tile.width = Math.ceil((TILE + 2) * dense);
        tile.height = Math.ceil((TOP + 60) * dense);
        const d = tile.getContext('2d');
        d.scale(dense, dense);
        d.translate(-i * TILE, TOP);
        paint(d, L, i * TILE, (i + 1) * TILE + 18);
        box.tiles.set(id, tile);
      }
      const tall = n === 0 ? peaks : 1;
      c.drawImage(tile, i * TILE - x, -60 * (n === 0 ? 1 : 0) - TOP * tall - lift * high, tile.width / dense, (tile.height / dense) * tall);
    }
    for (const id of box.tiles.keys()) {
      const [m, i] = id.split(':').map(Number);
      if (m === n && (i < a - 1 || i > b + 1)) box.tiles.delete(id);
    }
  });
}
