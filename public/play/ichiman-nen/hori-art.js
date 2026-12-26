/* 地面を掘るときの絵: 土の層、骨、紙、根。どれも、島と同じ平らな色と、黒いふち。 */
import { INK, css, stroke } from './draw.js';
import { bodyOf } from './genome.js';
import { PAINT } from './scene.js';
import { eventOf } from './words.js';

const FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
/** 土の色。上から下へ。 */
const EARTH = ['#dcae74', '#cd985f', '#dfb883', '#c78e5c', '#d3a273', '#96604a', '#81503f', '#8d5a4b', '#6f4540', '#5f3b41'];
const ROCK = '#3a2a3b';
const BONE = '#fbf0d8';
/** できごとの層の色と、中にまざるもの。 */
const BAND = {
  takaku: ['#2f8a5b', 'stick'], hikuku: ['#3f7a4a', 'stick'], samuku: ['#e8f3f8', 'dot'], atataka: ['#f2b440', 'dot'], uminosachi: ['#5fb4d6', 'shell'], hideri: ['#f3e2ae', 'crack'], kusa: ['#7dbb57', 'stick'],
  rakuban: ['#7a6f92', 'stone'], kinoko: ['#8fd3c1', 'dot'], jishin: ['#cb3014', 'crack'], kaze: ['#bcd5de', 'stick'], kiba: ['#f0ece2', 'fang'], inseki: ['#1d2430', 'spark'], hashika: ['#a9b34a', 'dot'], hashi: ['#7a5a34', 'stick'],
};
const jig = (n) => {
  const v = Math.sin(n * 91.7 + 47.3) * 43758.5453;
  return v - Math.floor(v);
};
const light = (hex) => [1, 3, 5].reduce((sum, i, n) => sum + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][n], 0);
const mix = (hex, to, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + parseInt(to.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
const wave = (x, n) => 3.4 * Math.sin(x / 71 + n * 2.3) + 2.2 * Math.sin(x / 27 + n * 1.1);

/** 層の切れ目: 1000年ごと（長い島では、もっとあらく）と、できごとの年。上から順に。 */
export function layers(gen, events) {
  const step = [10, 20, 50, 100, 200].find((n) => gen / n <= 11) || 500;
  const cuts = [];
  for (let g = Math.ceil(gen / step) * step - step; g > 0; g -= step) cuts.push(g);
  return { step, cuts, list: [gen, ...cuts, 0].map((g, i) => ({ gen: g, color: EARTH[Math.min(EARTH.length - 1, Math.floor((i * EARTH.length) / (cuts.length + 1)))] })), events };
}
export const colorAt = (lay, gen) => (gen <= 0 ? ROCK : lay.list.filter((l) => l.gen >= gen && l.gen > 0).at(-1).color);

/** 土の切り口。view: { x0, x1, y0, y1 } だけ描く。Y は年から高さへ。 */
export function drawEarth(c, lay, Y, view) {
  const { x0, x1, y1 } = view;
  const edge = (n, y) => {
    c.beginPath();
    c.moveTo(x0, y1 + 9);
    for (let x = Math.floor(x0 / 12) * 12; x <= x1 + 12; x += 12) c.lineTo(x, y + (n ? wave(x, n) : 0));
    c.lineTo(x1 + 12, y1 + 9);
    c.closePath();
  };
  const bits = (n, top, bottom, color) => {
    const tall = bottom - top - 14;
    if (tall < 5) return;
    for (const [k, tone] of [mix(color, '#ffffff', 0.17), mix(color, INK, 0.16)].entries()) {
      c.fillStyle = tone;
      for (let i = Math.floor(x0 / 64) - 1; i < x1 / 64 + 1; i++) {
        const id = i * 13.7 + n * 5.1 + k * 3.3;
        const r = 2 + jig(id) * 4.5;
        c.beginPath();
        c.ellipse((i + jig(id + 1)) * 64, top + 9 + jig(id + 2) * tall, r * 1.5, r, jig(id + 3) * 3, 0, 7);
        c.fill();
      }
    }
  };
  lay.list.forEach((l, i) => {
    if (!l.gen) return;
    c.fillStyle = l.color;
    edge(i, Y(l.gen));
    c.fill();
    bits(i, Y(l.gen), Y(lay.list[i + 1].gen), l.color);
  });
  c.fillStyle = ROCK;
  edge(40, Y(0) + 30);
  c.fill();
  for (const e of lay.events) if (BAND[e.id]) band(c, e, Y(e.gen), x0, x1, lay.list.findIndex((l) => l.gen === e.gen));
}
/** できごとの年に積もった、うすい層。 */
function band(c, e, y, x0, x1, at) {
  const [color, kind] = BAND[e.id];
  const n = at < 0 ? e.gen : at;
  const step = 12;
  c.fillStyle = color;
  c.beginPath();
  const from = Math.floor(x0 / step) * step;
  for (let x = from; x <= x1 + step; x += step) c.lineTo(x, y + wave(x, n) - 3 - 1.6 * Math.sin(x / 19 + n));
  for (let x = Math.ceil((x1 + step) / step) * step; x >= from; x -= step) c.lineTo(x, y + wave(x, n) + 6 + 1.8 * Math.sin(x / 23 + n * 3));
  c.closePath();
  c.fill();
  const deep = light(color) > 110;
  c.fillStyle = c.strokeStyle = kind === 'spark' ? '#f2b440' : mix(color, deep ? INK : '#ffffff', deep ? 0.42 : 0.4);
  c.lineWidth = 2;
  c.lineCap = 'round';
  for (let i = Math.floor(x0 / 22); i < x1 / 22 + 1; i++) {
    const x = (i + jig(i + n) * 0.7) * 22;
    const cy = y + wave(x, n) + 1.6;
    c.beginPath();
    if (kind === 'stick') {
      c.moveTo(x, cy + 1);
      c.lineTo(x + 7 + jig(i) * 5, cy - 1.5);
      c.stroke();
    } else if (kind === 'crack') {
      c.moveTo(x, cy - 3);
      c.lineTo(x + 4, cy);
      c.lineTo(x + 1, cy + 3);
      c.stroke();
    } else if (kind === 'fang') {
      c.moveTo(x, cy - 3);
      c.lineTo(x + 5, cy - 3);
      c.lineTo(x + 2.5, cy + 3);
      c.fill();
    } else if (kind === 'shell') {
      c.arc(x, cy + 1.5, 3.2, Math.PI, 0);
      c.fill();
    } else {
      const r = kind === 'stone' ? 2 + jig(i + 4) * 2 : 1.4 + jig(i + 4);
      c.ellipse(x, cy, r * 1.3, r, 0, 0, 7);
      c.fill();
    }
  }
}
/** 左の、年とできごと。字の大きさは、寄っても変わらない。 */
export function drawLabels(c, lay, sy, { top, bottom, small, left }) {
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  let last = -Infinity;
  for (const [i, l] of lay.list.entries()) {
    if (!i) continue;
    const e = small ? null : lay.events.find((q) => q.gen === l.gen);
    const thin = sy(lay.list[0].gen) - sy(l.gen) > -40 * i;
    const y = sy(l.gen) + (thin ? 15 : 18) + (l.gen ? 0 : 12);
    if (y < top + 8 || y > bottom - 10 || y - last < 20) continue;
    const next = i + 1 < lay.list.length ? sy(lay.list[i + 1].gen) : Infinity;
    last = y + (e && next - y > 16 ? 14 : 0);
    const ink = l.gen && light(l.color) > 125 ? INK : '#fff';
    // 線や穴と重なっても読めるように、土の色でふちどる
    const say = (words, at) => {
      c.lineJoin = 'round';
      c.lineWidth = 6;
      c.strokeStyle = l.gen ? l.color : ROCK;
      c.strokeText(words, left, at);
      c.fillStyle = ink;
      c.fillText(words, left, at);
    };
    c.font = `800 13px ${FONT}`;
    say(`${(l.gen * 100).toLocaleString('ja-JP')}年`, y);
    if (e && next - y > 16) {
      c.font = `700 13px ${FONT}`;
      say(eventOf(e.id).name, y + 14);
    }
  }
}

/** 体を、描くための線に: { parts: [{ pts, ring, w, color }], eye, box }。 */
export function shapeOf(one) {
  const rig = bodyOf(one.strokes, one.face);
  const parts = one.strokes.map((s) => {
    const end = s.pts.at(-1);
    return { pts: s.pts, ring: s.pts.length > 3 && Math.hypot(s.pts[0][0] - end[0], s.pts[0][1] - end[1]) < 1, w: s.w ?? 1, color: css(s) };
  });
  const xs = parts.flatMap((p) => p.pts.map((q) => q[0]));
  const ys = parts.flatMap((p) => p.pts.map((q) => q[1]));
  let eye = null;
  if (rig?.eye) {
    const e = rig.eye;
    if (e.group !== undefined) eye = { x: e.x, y: e.y, r: Math.max(6, e.r) };
    else {
      const [a, b] = [rig.nodes[e.a], rig.nodes[e.b]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      eye = { x: a.x + dx * e.u - dy * e.v, y: a.y + dy * e.u + dx * e.v, r: 7 };
    }
  }
  const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  return { parts, eye, fang: one.fang > 0.35, box };
}
/** 線を、長さ len ごとの短い骨に分ける。 */
function cutUp(pts, len) {
  const all = [];
  let [now, sum] = [[pts[0]], 0];
  for (let i = 1; i < pts.length; i++) {
    let a = now.at(-1);
    const b = pts[i];
    let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (sum + d >= len) {
      const t = (len - sum) / d;
      a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      now.push(a);
      all.push(now);
      now = [a];
      sum = 0;
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    if (d > 0.01) now.push(b);
    sum += d;
  }
  if (now.length > 1 && (sum > len * 0.35 || !all.length)) all.push(now);
  else if (all.length) all.at(-1).push(...now.slice(1));
  return all;
}
/** 1本の線を、骨に。t は太さ。 */
function bone(c, pts, t, ink) {
  const total = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const n = Math.max(1, Math.round(total / (t * 6)));
  const list = cutUp(pts, total / n + 0.01);
  const draw = (grow, color) => {
    c.strokeStyle = c.fillStyle = color;
    c.lineCap = c.lineJoin = 'round';
    for (const p of list) {
      const [a, b] = [p[0], p.at(-1)];
      c.lineWidth = t * 0.74 + grow;
      c.beginPath();
      p.forEach((q) => c.lineTo(q[0], q[1]));
      c.stroke();
      // 両はしの、ふくらみ2つずつ
      for (const [e, o] of [[a, p[1]], [b, p.at(-2)]]) {
        const d = Math.hypot(o[0] - e[0], o[1] - e[1]) || 1;
        const [ux, uy] = [(o[0] - e[0]) / d, (o[1] - e[1]) / d];
        for (const s of [-1, 1]) {
          c.beginPath();
          c.arc(e[0] + ux * t * 0.42 - uy * s * t * 0.38, e[1] + uy * t * 0.42 + ux * s * t * 0.38, t * 0.46 + grow / 2, 0, 7);
          c.fill();
        }
      }
    }
  };
  draw(ink * 2, INK);
  draw(0, BONE);
}
/** 輪は、あばらのある胴。目があれば、頭の骨。 */
function shell(c, pts, t, ink, skull) {
  const path = () => {
    c.beginPath();
    pts.forEach((q) => c.lineTo(q[0], q[1]));
    c.closePath();
  };
  c.lineJoin = c.lineCap = 'round';
  if (skull) {
    path();
    c.fillStyle = BONE;
    c.fill();
    c.lineWidth = ink * 2;
    c.strokeStyle = INK;
    c.stroke();
    return;
  }
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  c.save();
  path();
  c.clip();
  const n = Math.max(2, Math.min(6, Math.round((x1 - x0) / (t * 2.1))));
  for (const [wide, color] of [[t * 0.62 + ink * 2, INK], [t * 0.62, BONE]]) {
    c.lineWidth = wide;
    c.strokeStyle = color;
    for (let i = 1; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / (n + 1);
      c.beginPath();
      c.moveTo(x, y0 - t);
      c.quadraticCurveTo(x - (x1 - x0) * 0.13, (y0 + y1) / 2, x, y1 + t);
      c.stroke();
    }
  }
  c.restore();
  for (const [wide, color] of [[t * 0.8 + ink * 2, INK], [t * 0.8, BONE]]) {
    path();
    c.lineWidth = wide;
    c.strokeStyle = color;
    c.stroke();
  }
}
/** 骨になった1ぴき。c は、体の線の座標。k は、画面での大きさ。 */
export function drawBones(c, shape, k) {
  const ink = 3.4 / k;
  const { eye } = shape;
  const inside = (p) => {
    let hit = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > eye.y !== p[j][1] > eye.y && eye.x < ((p[j][0] - p[i][0]) * (eye.y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
    return hit;
  };
  const area = (p) => p.pts.reduce((s, q, i) => s + q[0] * p.pts[(i + 1) % p.pts.length][1] - q[1] * p.pts[(i + 1) % p.pts.length][0], 0);
  const rings = shape.parts.filter((p) => p.ring);
  const head = eye && rings.filter((p) => inside(p.pts)).sort((a, b) => Math.abs(area(a)) - Math.abs(area(b)))[0];
  const thick = (p) => Math.max(17 / k, 10 * p.w);
  // 胴が1つだけなら、それは頭ではなく、目のある胴。あばらも見せる
  const skull = rings.length > 1 ? head : null;
  for (const p of shape.parts.filter((q) => !q.ring)) bone(c, p.pts, thick(p), ink);
  for (const p of rings) shell(c, p.pts, thick(p), ink, p === skull);
  if (!eye) return;
  const r = Math.max(eye.r * 1.25, 10 / k);
  if (!skull) {
    // 目のまわりだけ、骨の板に
    c.fillStyle = BONE;
    c.strokeStyle = INK;
    c.lineWidth = ink * 2;
    c.beginPath();
    c.ellipse(eye.x, eye.y + r * 0.1, r * 2.7, r * 1.75, 0, 0, 7);
    c.stroke();
    c.fill();
  }
  c.fillStyle = INK;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(eye.x + s * r * 1.12, eye.y, r * 0.86, r, 0, 0, 7);
    c.fill();
  }
  if (!shape.fang) return;
  c.lineWidth = ink;
  c.strokeStyle = INK;
  for (const s of [-1.1, 0, 1.1]) {
    c.beginPath();
    c.moveTo(eye.x + (s - 0.5) * r, eye.y + r * 1.75);
    c.lineTo(eye.x + (s + 0.5) * r, eye.y + r * 1.75);
    c.lineTo(eye.x + s * r, eye.y + r * 3.1);
    c.closePath();
    c.fillStyle = BONE;
    c.fill();
    c.stroke();
  }
}
/** いちばん下の紙。かいた線は、かいたときの色のまま。 */
export function drawPaper(c, shape, w, h, k) {
  c.beginPath();
  c.moveTo(-w / 2, -h / 2 + 6);
  c.lineTo(w / 2 - h * 0.17, -h / 2);
  c.lineTo(w / 2, -h / 2 + h * 0.17);
  c.lineTo(w / 2 - 5, h / 2);
  c.lineTo(-w / 2 + 4, h / 2 - 4);
  c.closePath();
  c.fillStyle = '#fffaf3';
  c.fill();
  c.beginPath();
  c.moveTo(w / 2 - h * 0.17, -h / 2);
  c.lineTo(w / 2 - h * 0.17, -h / 2 + h * 0.17);
  c.lineTo(w / 2, -h / 2 + h * 0.17);
  c.closePath();
  c.fillStyle = '#d9cdb8';
  c.fill();
  c.save();
  c.scale(k, k);
  c.translate(-(shape.box.x0 + shape.box.x1) / 2, -(shape.box.y0 + shape.box.y1) / 2);
  for (const p of shape.parts) stroke(c, p.pts, p.color, p.ring, false, p.w);
  c.restore();
}

/** 島の上: いま生きている種類の、立っている地面。 */
export function drawGrass(c, living, spots, y, x0, x1) {
  living.forEach((l, i) => {
    const a = i ? (spots[i - 1].x + spots[i].x) / 2 : x0;
    const b = i + 1 < living.length ? (spots[i].x + spots[i + 1].x) / 2 : x1;
    c.fillStyle = PAINT[l.home];
    c.fillRect(a, y - 7, b - a + 0.5, 16);
  });
}
/** 骨から、いまの子へのびる線。t は 0〜1。cut なら、とちゅうで終わる。 */
export function drawRoot(c, from, to, t, cut, k = 1) {
  if (t <= 0) return;
  const mid = (from.y + to.y) / 2;
  const at = (u) => {
    const v = 1 - u;
    const [ax, bx, cx, dx] = [from.x, from.x, to.x, to.x];
    const [ay, by, cy, dy] = [from.y, mid, mid, to.y];
    return [v * v * v * ax + 3 * v * v * u * bx + 3 * v * u * u * cx + u * u * u * dx, v * v * v * ay + 3 * v * v * u * by + 3 * v * u * u * cy + u * u * u * dy];
  };
  c.lineCap = c.lineJoin = 'round';
  for (const [wide, color] of [[7, INK], [3.4, '#ffe500']]) {
    c.lineWidth = wide / k;
    c.strokeStyle = color;
    c.beginPath();
    for (let i = 0; i <= 28; i++) c.lineTo(...at((i / 28) * t));
    c.stroke();
  }
  if (!cut || t < 1) return;
  const r = 7 / k;
  for (const [wide, color] of [[9, INK], [4.5, '#fff']]) {
    c.lineWidth = wide / k;
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(to.x - r, to.y - r);
    c.lineTo(to.x + r, to.y + r);
    c.moveTo(to.x + r, to.y - r);
    c.lineTo(to.x - r, to.y + r);
    c.stroke();
  }
}
