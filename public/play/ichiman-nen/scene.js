/* 島の景色。左から、海・草原・林・洞くつ・岩山。平らな色だけで、切り絵のように描く。 */
import { INK } from './draw.js';
import { HOMES, LAND, WIDE, ground, roofAt } from './world.js';

export const PAINT = {
  sky: { warm: '#fbe3b4', plain: '#cfeee6', cool: '#cfdff0', cold: '#c3cfe6' },
  umi: '#d9c08a', hara: '#7dbb57', mori: '#3f9a68', ana: '#4a4066', iwa: '#cf8353', tani: '#7fa3b3',
};
/** 地面の、明るい帯のあつさ。生きものは、この上に、奥から手前へならんで立つ。 */
const BAND = { umi: 90, hara: 236, mori: 236, ana: 46, iwa: 46, tani: 60 };
const DEEP = { umi: '#bfa36c', hara: '#5c9a41', mori: '#2c7b52', ana: '#352d4d', iwa: '#a9643b', tani: '#5d8292' };
export const skyOf = (isle) => (isle.cold < 0 ? PAINT.sky.warm : isle.cold === 0 ? PAINT.sky.plain : isle.cold === 1 ? PAINT.sky.cool : PAINT.sky.cold);
const FAR = { umi: [104, 184, 216], ana: [52, 44, 78] };
/** 遠くの子を近づける色（そこの空気の色）。 */
export const airOf = (home, isle, night = 0) => mixed(FAR[home] || hex(skyOf(isle)), night);
const hex = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
/** 夜の空の色へ。上から黒をかけるのではなく、空の色そのものを変える（生きものの色が、夜もわかるように）。 */
const NIGHT = [44, 54, 106];
const mixed = (from, night) => from.map((v, i) => Math.round(v + (NIGHT[i] - v) * night * 0.86));
const dyed = (color, night) => (night > 0 ? `rgb(${mixed(hex(color), night).join(' ')})` : color);
/** 決まった番号から、いつも同じ「でたらめ」。 */
const jig = (n) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const circle = (c, x, y, r) => {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
function poly(c, pts, color) {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.fill();
}

/** 遠くの景色。画面の座標で描く。 */
/** 昼と夜。0 が昼、1 が真夜中。1日は、およそ80秒。 */
export const nightOf = (time) => {
  const v = Math.sin((time / 80) * Math.PI * 2 - 0.6);
  return v < 0.25 ? 0 : Math.min(1, (v - 0.25) / 0.45);
};
export function backdrop(c, w, h, isle, camX, time, horizon, night = 0) {
  c.fillStyle = dyed(skyOf(isle), night);
  c.fillRect(0, 0, w, h);
  c.fillStyle = isle.cold > 0 ? '#f6f3e6' : '#fff4c9';
  if (night < 0.05) circle(c, w * 0.8 - camX * 0.01, h * 0.17, Math.min(w, h) * 0.075);
  const far = isle.cold > 0 ? '#b3c4dd' : isle.cold < 0 ? '#efd092' : '#b4dfd3';
  c.fillStyle = dyed(far, night * 0.8);
  for (let i = -1; i < 8; i++) {
    const x = i * 260 - ((camX * 0.045) % 260);
    const n = Math.floor((camX * 0.045) / 260) + i;
    const r = 120 + jig(n) * 110;
    c.beginPath();
    c.ellipse(x + 130, horizon + 30, r * 1.25, r * 0.8, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = dyed('#ffffff', night * 0.75);
  for (let i = 0; i < 5; i++) {
    const wide = w + 260;
    const x = ((((i * 331 + time * (5 + i) - camX * 0.02) % wide) + wide) % wide) - 130;
    const y = h * (0.1 + 0.075 * i) + 20;
    const s = 0.55 + jig(i + 3) * 0.5;
    c.globalAlpha = 0.85;
    for (const [dx, dy, r] of [[-34, 4, 17], [-8, -7, 25], [24, 0, 20], [44, 6, 12]]) circle(c, x + dx * s, y + dy * s, r * s);
  }
  c.globalAlpha = 1;
}
/** 空の鳥（目立つ子を、さがしている）。 */
export function birds(c, view, time) {
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const loop = 5000;
    const x = ((i * 1900 + time * (70 + i * 16)) % loop) + 200;
    if (x < view.x0 - 100 || x > view.x1 + 100) continue;
    const y = ground(x, view.isle) * 0.2 - 470 - i * 46 + Math.sin(time * 0.7 + i) * 26;
    const f = Math.sin(time * 6 + i * 2) * 13;
    c.beginPath();
    c.moveTo(x - 32, y - f);
    c.quadraticCurveTo(x - 14, y - 12, x, y);
    c.quadraticCurveTo(x + 14, y - 12, x + 32, y - f);
    c.stroke();
  }
}
const trees = (() => {
  const list = [];
  for (let x = 3490, i = 0; x < 5030; x += 150 + jig(i) * 110, i++) list.push({ x, i });
  return list;
})();
export const fruitsAt = trees;

/** 生きもののうしろに描くもの。view: { x0, x1, y1（下のはし）, isle }。 */
export function behind(c, view, time) {
  const { x0, x1, y1, isle } = view;
  // 水
  if (x0 < 1850) {
    const to = Math.min(x1, 1850);
    c.fillStyle = isle.food.umi > 1.4 ? '#49b8c4' : '#5fb4d6';
    c.beginPath();
    c.moveTo(x0, y1);
    for (let x = x0; x <= to; x += 14) c.lineTo(x, isle.tide + Math.sin(x / 38 + time * 1.6) * 5);
    c.lineTo(to, y1);
    c.fill();
    c.fillStyle = '#3f97bd';
    c.globalAlpha = 0.5;
    c.fillRect(x0, isle.tide + 150, Math.max(0, Math.min(x1, 1700) - x0), 400);
    c.globalAlpha = 1;
  }
  // 林
  for (const { x, i } of trees) {
    if (x < x0 - 240 || x > x1 + 240) continue;
    const g = ground(x, isle);
    const top = -(isle.fruit + 70 + jig(i + 9) * 46);
    c.strokeStyle = '#6b4a36';
    c.lineWidth = 17 + jig(i) * 8;
    c.lineCap = 'round';
    const lean = Math.sin(time * 0.6 + i) * 4;
    c.beginPath();
    c.moveTo(x, g + 10);
    c.quadraticCurveTo(x + (jig(i + 2) - 0.5) * 50, top * 0.5, x + lean, top);
    c.stroke();
    const leaf = isle.cold >= 2 ? '#dfe9ee' : isle.cold === 1 ? '#5d9d7e' : '#2f8a5b';
    c.fillStyle = leaf;
    for (const [dx, dy, r] of [[-50, 4, 46], [6, -30, 62], [56, 2, 44], [4, 14, 48]]) circle(c, x + lean + dx, top + dy, r);
  }
  for (const { x, i } of trees) {
    if (x < x0 - 240 || x > x1 + 240) continue;
    for (const s of [-1, 1]) {
      const fx = x + s * (40 + jig(i * 3 + s) * 26);
      const fy = -isle.fruit - 6 + jig(i + s * 7) * 24;
      c.strokeStyle = '#2c6f4a';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(fx, fy - 42);
      c.lineTo(fx, fy - 10);
      c.stroke();
      c.fillStyle = '#f2683c';
      circle(c, fx, fy, 13);
    }
  }
  // 洞くつの中
  if (x1 > 5100 && x0 < 6700) {
    c.fillStyle = '#2a2340';
    c.fillRect(5180, -isle.roof - 20, 1460, isle.roof + 40);
    const glow = isle.food.ana > 1.5;
    for (let i = 0; i < 13; i++) {
      const x = 5240 + i * 108;
      const s = 0.6 + jig(i) * 0.6;
      c.fillStyle = glow ? '#b9f3a0' : '#6d6190';
      c.fillRect(x - 4 * s, -24 * s, 8 * s, 28 * s);
      c.beginPath();
      c.ellipse(x, -24 * s, 20 * s, 13 * s, 0, Math.PI, 0);
      c.fill();
    }
  }
}

/** 地面。生きものの前に描く部分もふくめて、足もとから下。 */
export function land(c, view, time) {
  const { x0, x1, y1, isle } = view;
  const step = Math.max(6, (x1 - x0) / 240);
  const span = (home, a, b) => {
    const from = Math.max(a, x0 - step);
    const to = Math.min(b, x1 + step);
    if (from >= to) return;
    const pts = [[from, y1]];
    if (a === 6700) {
      // 段は、角のまま
      for (let n = Math.max(0, Math.floor((from - 6700) / 105)); 6700 + n * 105 < to; n++) {
        const [l, r] = [6700 + n * 105, 6700 + (n + 1) * 105];
        const y = ground(l + 1, isle);
        pts.push([Math.max(l, from), y], [Math.min(r, to), y]);
      }
    } else for (let x = from; x < to; x += step) pts.push([x, ground(x, isle)]);
    if (a !== 6700) pts.push([to, ground(to - 0.1, isle)]);
    pts.push([to, y1]);
    poly(c, pts, PAINT[home]);
    // 土の中の帯
    poly(c, pts.map(([x, y], i) => (i === 0 || i === pts.length - 1 ? [x, y] : [x, Math.min(y1, y + BAND[home])])), DEEP[home]);
  };
  for (const h of HOMES) span(h, LAND[h].x0, h === 'tani' ? WIDE + 900 : LAND[h].x1);
  // 海草
  for (let i = 0; i < 16; i++) {
    const x = 60 + i * 92 + jig(i) * 40;
    if (x < x0 - 40 || x > x1 + 40 || x > 1400) continue;
    const g = ground(x, isle);
    const tall = 50 + jig(i + 5) * 90 * Math.min(1.5, isle.food.umi);
    c.strokeStyle = jig(i + 1) > 0.5 ? '#2f8a6b' : '#3aa377';
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, g + 6);
    c.quadraticCurveTo(x + Math.sin(time * 1.2 + i) * 26, g - tall * 0.5, x + Math.sin(time * 1.2 + i + 1) * 20, g - tall);
    c.stroke();
  }
  // 草
  const lush = isle.food.hara;
  c.lineWidth = 4;
  c.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = 1880 + i * 45 + jig(i) * 24;
    if (x < x0 - 30 || x > x1 + 30 || x > 5080 || (lush < 0.7 && x < 3400 && i % 3)) continue;
    const wood = x > 3400;
    const g = ground(x, isle);
    const tall = (wood ? 14 : 16 + jig(i + 4) * 16 * lush) * (lush < 0.7 && !wood ? 0.6 : 1);
    c.strokeStyle = wood ? '#57b07e' : lush < 0.7 ? '#c9b660' : '#a5d873';
    c.beginPath();
    for (const s of [-1, 0, 1]) {
      c.moveTo(x + s * 4, g + 2);
      c.lineTo(x + s * 11 + Math.sin(time * 1.4 + x) * 3, g - tall * (s ? 0.8 : 1));
    }
    c.stroke();
  }
  // 洞くつの上の岩
  if (x1 > 5000 && x0 < 6800) {
    const rock = [[5090, 12], [5110, -170], [5180, -330], [5420, -500], [5800, -560], [6200, -520], [6480, -390], [6640, -230], [6690, -40], [6700, 12]];
    const under = [[6640, 12]];
    for (let x = 6638; x >= 5182; x -= 24) under.push([x, roofAt(x, isle)]);
    under.push([5180, roofAt(5181, isle)], [5180, 12]);
    // 岩は、入口から出口まで: 天井の線で切りぬく
    c.fillStyle = '#75689a';
    c.beginPath();
    rock.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    under.forEach((p) => c.lineTo(p[0], p[1]));
    c.closePath();
    c.fill('evenodd');
    // 左右の入口をあける
    c.fillStyle = '#8b7db1';
    for (const [x, y, r] of [[5420, -330, 46], [5760, -410, 64], [6160, -360, 52], [5950, -250, 30], [6400, -270, 34]]) if (y + r < -isle.roof) circle(c, x, y, r);
    c.fillStyle = '#5a4e7c';
    for (let i = 0; i < 15; i++) {
      const x = 5215 + i * 98;
      const r = roofAt(x, isle);
      poly(c, [[x - 13, r - 3], [x + 13, r - 3], [x + (jig(i) - 0.5) * 8, r + 10 + jig(i + 2) * 12]], '#5a4e7c');
    }
  }
  // 岩山の雪
  if (isle.cold > 0 && x1 > 6700) {
    for (let n = isle.cold > 1 ? 1 : 7; n < 17; n++) {
      const l = 6700 + n * 105;
      if (l > x1 || l + 105 < x0) continue;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.roundRect(l - 3, ground(l + 1, isle) - 5, 111, 13, 6);
      c.fill();
    }
  }
}
/** 吹きあげる風と、空の虫。 */
export function gusts(c, view, time) {
  const { x0, x1, isle } = view;
  if (x1 < 8500) return;
  c.lineCap = 'round';
  const fast = isle.wind / 520;
  for (let i = 0; i < 26; i++) {
    const x = 8640 + ((i * 397) % 1500);
    if (x < x0 - 60 || x > x1 + 60) continue;
    const t = (time * (0.16 + jig(i) * 0.14) * fast + jig(i + 7)) % 1;
    const y = 130 - t * 760;
    c.globalAlpha = Math.sin(t * Math.PI) * 0.75;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 22 * Math.sin(i), y - 46, x + 6 * Math.sin(i * 3), y - 92);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = '#1d2430';
  for (let i = 0; i < 18; i++) {
    const x = 8680 + ((i * 521) % 1420) + Math.sin(time * 1.7 + i) * 30;
    const y = -80 - ((i * 137) % 430) + Math.cos(time * 2.3 + i * 2) * 22;
    circle(c, x, y, 4.5);
  }
}
/** 生きものの手前: 水の色を、うすくかける。 */
export function dusk(c, w, h, night, time) {
  if (night <= 0) return;
  c.fillStyle = `rgb(22 28 74 / ${0.24 * night})`;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i++) {
    c.globalAlpha = night * (0.35 + 0.5 * Math.abs(Math.sin(time * 0.8 + i * 1.7)));
    circle(c, jig(i) * w, jig(i + 50) * h * 0.4, 0.8 + jig(i + 9) * 1.5);
  }
  c.globalAlpha = night;
  c.fillStyle = '#fff6cf';
  circle(c, w * 0.8, h * 0.17, Math.min(w, h) * 0.06);
  c.globalAlpha = 1;
}
export function front(c, view, time) {
  const { x0, x1, y1, isle } = view;
  if (x0 > 1850) return;
  const to = Math.min(x1, 1800);
  c.fillStyle = '#6cc3df';
  c.globalAlpha = 0.28;
  c.beginPath();
  c.moveTo(x0, y1);
  for (let x = x0; x <= to; x += 14) c.lineTo(x, isle.tide + Math.sin(x / 38 + time * 1.6) * 5);
  for (let x = to; x >= x0; x -= 30) c.lineTo(x, ground(x, isle));
  c.fill();
  c.globalAlpha = 0.9;
  c.strokeStyle = '#e9fbff';
  c.lineWidth = 5;
  c.beginPath();
  for (let x = Math.max(x0, -40); x <= to; x += 14) {
    const y = isle.tide + Math.sin(x / 38 + time * 1.6) * 5;
    if (ground(x, isle) < y) break;
    if (x === Math.max(x0, -40)) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
  c.globalAlpha = 1;
}
/** 島ぜんぶの細長い地図。dots: [{ x, y, color, big }]。 */
export function strip(c, w, h, isle, dots, look) {
  const k = w / WIDE;
  c.fillStyle = skyOf(isle);
  c.fillRect(0, 0, w, h);
  const base = h * 0.62;
  const ky = (h * 0.3) / 420;
  const Y = (x) => base + ground(x, isle) * ky;
  c.fillStyle = '#5fb4d6';
  c.fillRect(0, base + isle.tide * ky, 1800 * k, h);
  for (const home of HOMES) {
    const { x0, x1 } = LAND[home];
    const pts = [[x0 * k, h]];
    for (let x = x0; x <= x1; x += 40) pts.push([x * k, Y(Math.min(x, x1 - 1))]);
    pts.push([x1 * k + 0.5, Y(x1 - 1)], [x1 * k + 0.5, h]);
    poly(c, pts, PAINT[home]);
  }
  c.fillStyle = '#75689a';
  c.beginPath();
  c.ellipse(5900 * k, base, 800 * k, h * 0.46, 0, Math.PI, 0);
  c.fill();
  c.fillStyle = '#2a2340';
  c.fillRect(5180 * k, base - 9, 1460 * k, 9);
  for (const { x } of trees) {
    c.fillStyle = '#2f8a5b';
    circle(c, x * k, base - 8 - isle.fruit * ky * 0.9, 4.2);
  }
  for (const d of dots) {
    c.fillStyle = d.color;
    c.strokeStyle = '#fff';
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(d.x * k, Math.min(h - 4, base + d.y * ky - 3), 3.6, 0, 7);
    c.fill();
    c.stroke();
  }
  if (look) {
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(Math.max(1.5, look.x0 * k), 1.5, Math.min(w - 3, (look.x1 - look.x0) * k), h - 3, 8);
    c.stroke();
  }
}
