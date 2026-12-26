/*
 * 歩いてとどく年賀状の景色。雪の道が、どこまでも続く。長さは 100 で 1m、地面が y=0、下向き。
 * どこに何があるかは、道の場所だけで決まる（もう一度開いても、同じ所に同じ家がある）。
 */
import { INKS, smooth } from './draw.js';
import { paintView } from './nenga-view.js';

const INK = INKS[0];
const FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";

/* ---- 光 ---- */
const LIGHTS = {
  yoru: { sky: ['#101a3d', '#18254f', '#233464'], far: '#2c3f74', cap: '#8a9fd0', mid: '#1c2a55', snow: '#a9bbe2', shade: '#8a9ecd', wall: '#3a4a7c', roof: '#c3d1ef', lamp: 1 },
  asa: { sky: ['#8fb3dc', '#f3c9b5', '#ffb38a'], far: '#8a86b5', cap: '#ffe3d2', mid: '#6d7ea6', snow: '#f4e0d9', shade: '#dcc3cc', wall: '#c98f79', roof: '#fff6ee', lamp: 0.5 },
  hiru: { sky: ['#8ccbea', '#a9daf0', '#cdeaf4'], far: '#7fa9c9', cap: '#ffffff', mid: '#5d8f86', snow: '#e4ecf4', shade: '#bfd0e0', wall: '#cf7f5c', roof: '#ffffff', lamp: 0 },
  yuu: { sky: ['#5a5a9c', '#d8737a', '#ff9d5c'], far: '#7b5f93', cap: '#ffc7a6', mid: '#514a78', snow: '#f6d5cb', shade: '#cfa9b5', wall: '#8f5a63', roof: '#ffe3d4', lamp: 0.8 },
  // 元日の朝
  ganjitsu: { sky: ['#fbd9a8', '#fde6bf', '#fff1d3'], far: '#d99a84', cap: '#fff7ea', mid: '#8a9c78', snow: '#f8ead5', shade: '#e6cfb4', wall: '#c4573a', roof: '#fffdf6', lamp: 0 },
};
const HOURS = [[0, 'yoru'], [5.4, 'yoru'], [6.7, 'asa'], [8.2, 'hiru'], [15.2, 'hiru'], [16.7, 'yuu'], [18, 'yoru'], [24, 'yoru']];
export const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
/** その時刻の光（日本時間）。 */
export function lightAt(ms) {
  const h = ((Math.floor(ms / 300e3) / 12 + 9) % 24 + 24) % 24; // 5分ごと。うしろの絵を描き直すのも5分に1度
  const k = HOURS.findIndex(([at]) => at > h);
  const [[h0, a], [h1, b]] = [HOURS[k - 1], HOURS[k]];
  const [p, q, t] = [LIGHTS[a], LIGHTS[b], (h - h0) / (h1 - h0)];
  const out = { lamp: p.lamp * (1 - t) + q.lamp * t, sky: p.sky.map((c, i) => mix(c, q.sky[i], t)) };
  for (const key of ['far', 'cap', 'mid', 'snow', 'shade', 'wall', 'roof']) out[key] = mix(p[key], q[key], t);
  return out;
}
export const NEW_YEAR = LIGHTS.ganjitsu;
export const NIGHT = LIGHTS.yoru;

/** 場所の番号から、0〜1 の数。 */
export function luck(n, k = 0) {
  let t = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 11, 0xc2b2ae35);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}
const shape = (c, pts, fill, line = 4) => {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (!line) return;
  c.lineWidth = line;
  c.strokeStyle = INK;
  c.stroke();
};
const box = (c, x, y, w, h, fill, line = 4) => shape(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, line);
/** 雪ののった屋根。はしは、まるくたれる。 */
function cap(c, x0, x1, y, high, L) {
  c.beginPath();
  c.moveTo(x0, y);
  c.quadraticCurveTo(x0 - 6, y - high, x0 + 26, y - high);
  c.lineTo(x1 - 26, y - high);
  c.quadraticCurveTo(x1 + 6, y - high, x1, y);
  const n = Math.max(2, Math.round((x1 - x0) / 46));
  for (let i = 0; i < n; i++) {
    const [a, b] = [x1 - ((x1 - x0) * i) / n, x1 - ((x1 - x0) * (i + 1)) / n];
    c.quadraticCurveTo((a + b) / 2, y + 13, b, y);
  }
  c.closePath();
  c.save();
  c.translate(0, 12);
  c.fillStyle = L.shade;
  c.fill();
  c.restore();
  c.fillStyle = L.roof;
  c.fill();
}
const GLOW = '#ffd75e';

/* ---- 1まい ---- */
/**
 * at: 画面の横 mid の所にうつる、道の場所。w と h は画面の大きさ、scale は1あたりの画素、low は地面の高さ（画面の上から）。
 * flakes は 0〜1 の、雪のふりかた。t は秒。peaks は、遠い山の高さ（横に広い画面で、空を残すとき）。lift は、町の家と電柱が地面からういている高さ。
 */
export function paintRoad(c, { at, w, h, scale, low, mid = w / 2, light: L, flakes = 0, t = 0, sun = null, marks = true, prints = [], peaks = 1, lift = 0 }) {
  const band = (y0, y1, fill) => {
    c.fillStyle = fill;
    c.fillRect(0, y0, w, y1 - y0 + 1);
  };
  const top = low - 150 * scale;
  // 版画のぼかしのように、上がいちばん濃い
  const sky = c.createLinearGradient(0, 0, 0, low);
  sky.addColorStop(0, L.sky[0]);
  sky.addColorStop(0.42, L.sky[1]);
  sky.addColorStop(0.78, L.sky[2]);
  band(0, low, sky);
  if (sun) {
    c.beginPath();
    c.arc(w * sun.x, top * sun.y, Math.min(w, h) * sun.r, 0, 7);
    c.fillStyle = sun.color;
    c.fill();
  }
  if (L.lamp > 0.6) {
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      const [x, y] = [luck(i, 1) * w, luck(i, 2) * top * 0.8];
      const s = luck(i, 3) < 0.12 ? 2.4 : 1.2;
      c.globalAlpha = (L.lamp - 0.6) * 2.5 * (0.5 + 0.5 * luck(i, 4));
      c.fillRect(x, y, s, s);
    }
    c.globalAlpha = 1;
  }
  c.save();
  c.translate(mid, low);
  c.scale(scale, scale);
  c.lineJoin = 'round';
  const half = Math.max(mid, w - mid) / scale;

  paintView(c, { at, half, scale, light: L, peaks, lift });
  // 歩く道
  c.beginPath();
  c.moveTo(-half - 10, h / scale);
  const edge = (x) => -44 - 9 * Math.sin(x / 260) - 5 * Math.sin(x / 97);
  for (let u = -half - 10; u <= half + 20; u += 20) c.lineTo(u, edge(at + u));
  c.lineTo(half + 20, h / scale);
  c.closePath();
  c.fillStyle = L.snow;
  c.fill();
  // 雪の道のうねり
  c.strokeStyle = L.shade;
  c.lineCap = 'round';
  for (let i = Math.floor((at - half) / 190) - 1; i <= (at + half) / 190 + 1; i++) {
    const [x, y, long] = [i * 190 + luck(i, 15) * 120 - at, -20 + luck(i, 16) * 62, 40 + luck(i, 17) * 110];
    c.lineWidth = 3 + luck(i, 18) * 3;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + long * 0.5, y - 9, x + long, y + 2);
    c.stroke();
  }
  // 電柱と電線。灯りは、まるくにじむ
  const span = 900;
  const from = Math.floor((at - half) / span) - 1;
  const to = Math.ceil((at + half) / span) + 1;
  const pole = mix('#54433f', L.sky[0], L.lamp * 0.45);
  for (let i = from; i <= to; i++) {
    const x = (i + 0.5) * span - at;
    c.save();
    c.translate(0, -lift);
    c.strokeStyle = pole;
    c.lineWidth = 2;
    for (const y of [-390, -366]) {
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + span / 2, y + 96, x + span, y);
      c.stroke();
    }
    shape(c, [[x - 7, -30], [x - 5, -412], [x + 5, -412], [x + 7, -30]], pole, 0);
    shape(c, [[x - 7, -30], [x - 5, -412], [x - 1, -412], [x - 2, -30]], L.roof, 0);
    for (const [y, q] of [[-390, 42], [-366, 32]]) {
      box(c, x - q, y, q * 2, 6, pole, 0);
      box(c, x - q, y - 5, q * 2, 6, L.roof, 0);
    }
    if (!lift) {
      c.beginPath();
      c.ellipse(x, -30, 34, 13, 0, 0, 7);
      c.fillStyle = L.snow;
      c.fill();
    }
    box(c, x + 4, -292, 40, 5, pole, 0);
    shape(c, [[x + 26, -276], [x + 34, -292], [x + 50, -292], [x + 58, -276]], pole, 0);
    if (L.lamp > 0.3) {
      const glow = c.createRadialGradient(x + 42, -270, 0, x + 42, -270, 190);
      glow.addColorStop(0, `rgba(255,214,110,${0.62 * L.lamp})`);
      glow.addColorStop(0.25, `rgba(255,205,100,${0.24 * L.lamp})`);
      glow.addColorStop(1, 'rgba(255,205,100,0)');
      c.fillStyle = glow;
      c.fillRect(x - 150, -462, 384, 384);
      c.fillStyle = '#fff3c4';
      c.beginPath();
      c.arc(x + 42, -272, 9, 0, 7);
      c.fill();
      c.save();
      c.translate(x + 42, lift);
      c.scale(1, 0.14);
      const pool = c.createRadialGradient(0, 0, 0, 0, 0, 210);
      pool.addColorStop(0, `rgba(255,226,150,${0.75 * L.lamp})`);
      pool.addColorStop(1, 'rgba(255,226,150,0)');
      c.fillStyle = pool;
      c.fillRect(-210, -210, 420, 420);
      c.restore();
    }
    c.restore();
  }
  // 足あと
  c.fillStyle = L.shade;
  for (const p of prints) {
    c.beginPath();
    c.ellipse(p - at, 4, 13, 5.5, 0, 0, 7);
    c.fill();
  }
  // 雪の深さをはかる、赤白の棒と、25m ごとの札
  if (marks) for (let i = Math.max(0, Math.floor((at - half) / 500)); i <= Math.ceil((at + half) / 500); i++) {
    const x = i * 500 - at;
    if (i % 5) {
      for (let k = 0; k < 4; k++) {
        c.fillStyle = k % 2 ? '#fffdf6' : '#e5482f';
        c.fillRect(x - 5, 92 - 30 * (k + 1), 10, 30);
      }
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.strokeRect(x - 5, -28, 10, 120);
      continue;
    }
    const m = i * 5;
    const text = m < 1000 ? `${m}m` : `${(m / 1000).toFixed(3)}km`;
    c.font = `800 34px ${FONT}`;
    const wide = c.measureText(text).width + 40;
    box(c, x - 6, 40, 12, 110, pole, 0);
    box(c, x - wide / 2, 34, wide, 56, '#ffe500', 5);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, 63);
  }
  c.restore();
  if (flakes > 0) {
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 90 * flakes; i++) {
      const deep = 0.4 + luck(i, 12);
      const x = ((((luck(i, 13) * w * 1.3 - at * scale * 0.4 * deep + Math.sin(t * 0.8 + i) * 12) % (w * 1.1)) + w * 1.1) % (w * 1.1)) - w * 0.05;
      const y = (luck(i, 14) * h + t * 46 * deep) % h;
      c.beginPath();
      c.arc(x, y, 1.3 + deep * 1.7, 0, 7);
      c.fill();
    }
  }
}

/* ---- とどけ先の家 ---- */
/** 左はしが (0,0) に立つ。name は表札、kind が nenga なら門松、xmas ならリースを出す。 */
export function paintHome(c, L, name, kind) {
  // うしろの町と同じく、黒い線は使わない
  const wood = mix('#b5673f', L.sky[0], L.lamp * 0.35);
  c.strokeStyle = mix(wood, INK, 0.45);
  box(c, 0, -330, 620, 332, wood, 0);
  shape(c, [[-60, -322], [40, -470], [580, -470], [680, -322]], mix(wood, INK, 0.5), 0);
  cap(c, 0, 620, -396, 96, L);
  // 引き戸
  box(c, 60, -236, 236, 238, mix(wood, INK, 0.62), 0);
  for (const x of [70, 182]) {
    box(c, x, -226, 104, 226, '#f6e3b4', 0);
    c.lineWidth = 4;
    c.beginPath();
    for (const y of [-170, -114, -58]) {
      c.moveTo(x, y);
      c.lineTo(x + 104, y);
    }
    c.moveTo(x + 52, -226);
    c.lineTo(x + 52, 0);
    c.stroke();
  }
  // 表札
  const letters = [...(name || 'うち')].slice(0, 6);
  const step = Math.min(37, 184 / letters.length);
  box(c, 376, -230, 52, 26 + letters.length * step, '#fffdf6', 0);
  c.font = `800 ${Math.min(34, step)}px ${FONT}`;
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // 表札はたて書き。のばす棒は、たてにする
  letters.forEach((ch, i) => c.fillText('ー－-―'.includes(ch) ? '｜' : ch, 402, -200 + i * step));
  box(c, 452, -214, 140, 104, L.lamp > 0.3 ? GLOW : '#f6e3b4', 0);
  c.beginPath();
  c.moveTo(522, -214);
  c.lineTo(522, -110);
  c.moveTo(452, -162);
  c.lineTo(592, -162);
  c.stroke();
  if (kind === 'xmas') {
    c.lineWidth = 17;
    c.beginPath();
    c.arc(178, -130, 36, 0, 7);
    c.strokeStyle = '#2f8a5b';
    c.stroke();
    c.fillStyle = '#e0432b';
    for (const [x, y] of [[178, -92], [148, -148], [208, -148]]) {
      c.beginPath();
      c.arc(x, y, 7, 0, 7);
      c.fill();
    }
  }
  if (kind !== 'nenga') return;
  for (const x of [22, 328]) {
    c.lineCap = 'butt';
    for (const [dx, high] of [[-19, 118], [0, 152], [19, 96]]) shape(c, [[x + dx - 9, -40], [x + dx - 9, -high], [x + dx + 9, -high - 24], [x + dx + 9, -40]], ['#5fa05a', '#4d8c4b', '#71ae62'][(dx + 19) % 3], 0);
    for (const [dx, y] of [[-34, -74], [34, -78], [-20, -98], [26, -104]]) {
      c.beginPath();
      c.arc(x + dx, y, 16, 0, 7);
      c.fillStyle = '#2f6b4a';
      c.fill();
    }
    box(c, x - 34, -52, 68, 54, '#d9b36a', 0);
    c.strokeStyle = '#e0432b';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(x - 32, -28);
    c.lineTo(x + 32, -28);
    c.stroke();
  }
}

/* ---- せなかの年賀状 ---- */
/** どこにのせるか: いちばん大きいかたい体の上。なければ、いちばん高い線のまん中。 */
const homes = new WeakMap();
function homeOf(rig) {
  if (homes.has(rig)) return homes.get(rig);
  const bodies = rig.ink.filter((s) => s.closed && !s.deco && s.group !== undefined);
  const wide = (s) => Math.max(...s.pts.map((p) => p[0])) - Math.min(...s.pts.map((p) => p[0]));
  const big = bodies.sort((a, b) => wide(b) - wide(a))[0];
  const home = big ? { group: big.group, x: (Math.max(...big.pts.map((p) => p[0])) + Math.min(...big.pts.map((p) => p[0]))) / 2, y: Math.min(...big.pts.map((p) => p[1])) } : { node: rig.nodes.reduce((best, p, i) => (p.y < rig.nodes[best].y ? i : best), 0) };
  homes.set(rig, home);
  return home;
}
export function parcel(c, rig, sim, color = '#e5482f') {
  const q = homeOf(rig);
  c.save();
  if (q.group !== undefined) {
    const b = sim.bodies[q.group];
    c.translate(b.cx, b.cy);
    c.rotate(Math.atan2(b.sin, b.cos));
    c.translate(q.x - b.x0, q.y - b.y0);
  } else c.translate(sim.x[q.node], sim.y[q.node]);
  c.rotate(-0.1);
  box(c, -40, -50, 80, 56, '#fffdf6', 5);
  c.fillStyle = color;
  c.beginPath();
  c.arc(-12, -22, 15, 0, 7);
  c.fill();
  c.strokeStyle = '#c9c0b2';
  c.lineWidth = 4;
  c.beginPath();
  for (const y of [-36, -25, -14]) {
    c.moveTo(12, y);
    c.lineTo(30, y);
  }
  c.stroke();
  c.strokeStyle = '#e5482f';
  c.lineWidth = 6;
  smooth(c, [[-44, 8], [0, 14], [44, 8]], false);
  c.stroke();
  c.restore();
}
