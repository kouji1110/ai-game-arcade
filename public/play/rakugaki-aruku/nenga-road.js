/*
 * 歩いてとどく年賀状の景色。雪の道が、どこまでも続く。長さは 100 で 1m、地面が y=0、下向き。
 * どこに何があるかは、道の場所だけで決まる（もう一度開いても、同じ所に同じ家がある）。
 */
import { INKS, smooth } from './draw.js';

const INK = INKS[0];
const FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";

/* ---- 光 ---- */
const LIGHTS = {
  yoru: { sky: ['#101a3d', '#18254f', '#233464'], far: '#2c3f74', cap: '#8a9fd0', mid: '#1c2a55', snow: '#a9bbe2', shade: '#8a9ecd', wall: '#3a4a7c', roof: '#c3d1ef', lamp: 1 },
  asa: { sky: ['#8fb3dc', '#f3c9b5', '#ffb38a'], far: '#8a86b5', cap: '#ffe3d2', mid: '#6d7ea6', snow: '#fdeee6', shade: '#e6cfd4', wall: '#c98f79', roof: '#fff6ee', lamp: 0.5 },
  hiru: { sky: ['#8ccbea', '#a9daf0', '#cdeaf4'], far: '#7fa9c9', cap: '#ffffff', mid: '#5d8f86', snow: '#ffffff', shade: '#d5e6ef', wall: '#cf7f5c', roof: '#ffffff', lamp: 0 },
  yuu: { sky: ['#5a5a9c', '#d8737a', '#ff9d5c'], far: '#7b5f93', cap: '#ffc7a6', mid: '#514a78', snow: '#f6d5cb', shade: '#cfa9b5', wall: '#8f5a63', roof: '#ffe3d4', lamp: 0.8 },
  // 元日の朝
  ganjitsu: { sky: ['#fbd9a8', '#fde6bf', '#fff1d3'], far: '#d99a84', cap: '#fff7ea', mid: '#8a9c78', snow: '#fffdf6', shade: '#f0dcc6', wall: '#c4573a', roof: '#fffdf6', lamp: 0 },
};
const HOURS = [[0, 'yoru'], [5.4, 'yoru'], [6.7, 'asa'], [8.2, 'hiru'], [15.2, 'hiru'], [16.7, 'yuu'], [18, 'yoru'], [24, 'yoru']];
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
/** その時刻の光（日本時間）。 */
export function lightAt(ms) {
  const h = ((ms / 3600e3 + 9) % 24 + 24) % 24;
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
const GLOW = '#ffd75e';

/* ---- 道ばたのもの。(0,0) に立つ ---- */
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
  c.fillStyle = L.roof;
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = INK;
  c.stroke();
}
const window1 = (c, x, y, w, h, L, on) => {
  box(c, x, y, w, h, on && L.lamp > 0.3 ? GLOW : L.far, 4);
  c.beginPath();
  c.moveTo(x + w / 2, y);
  c.lineTo(x + w / 2, y + h);
  c.stroke();
};
const THINGS = {
  ie(c, L, r) {
    const w = 250 + r(1) * 110;
    const wall = [L.wall, mix(L.wall, '#f2c14e', 0.35), mix(L.wall, '#3f7cac', 0.45), mix(L.wall, '#e9e2d0', 0.5)][Math.floor(r(2) * 4)];
    box(c, -w / 2, -170, w, 172, wall);
    shape(c, [[-w / 2 - 30, -166], [-w / 2 + 34, -262], [w / 2 - 34, -262], [w / 2 + 30, -166]], mix(wall, INK, 0.45));
    cap(c, -w / 2 + 6, w / 2 - 6, -214, 58, L);
    window1(c, -w / 2 + 30, -124, 78, 62, L, r(3) < 0.75);
    box(c, w / 2 - 92, -112, 54, 114, mix(wall, INK, 0.6));
    if (r(4) < 0.45) {
      box(c, w / 2 - 78, -330, 30, 72, mix(wall, INK, 0.3));
      cap(c, w / 2 - 84, w / 2 - 42, -328, 16, L);
    }
  },
  matsu(c, L, r) {
    const h = 250 + r(1) * 170;
    box(c, -9, -70, 18, 72, mix('#80502f', L.sky[0], L.lamp * 0.5));
    for (let i = 0; i < 3; i++) {
      const [y, w] = [-50 - (h * i) / 3.6, 104 - i * 26];
      shape(c, [[-w, y], [0, y - h / 2.3], [w, y]], L.mid);
      shape(c, [[-w * 0.52, y - h * 0.21], [0, y - h / 2.3], [w * 0.52, y - h * 0.21], [w * 0.18, y - h * 0.16], [0, y - h * 0.22], [-w * 0.2, y - h * 0.16]], L.roof, 3);
    }
  },
  ki(c, L, r) {
    c.lineCap = 'round';
    c.strokeStyle = INK;
    const twig = (x, y, a, len, w) => {
      const [x1, y1] = [x + Math.cos(a) * len, y + Math.sin(a) * len];
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x1, y1);
      c.stroke();
      if (w < 5) return;
      twig(x1, y1, a - 0.42 - r(w) * 0.2, len * 0.7, w * 0.62);
      twig(x1, y1, a + 0.36 + r(w + 1) * 0.25, len * 0.74, w * 0.62);
    };
    twig(0, 4, -Math.PI / 2 + (r(1) - 0.5) * 0.16, 120 + r(2) * 40, 17);
  },
  yuki(c, L, r) {
    // だれかが作った雪だるま
    const s = 0.8 + r(1) * 0.5;
    c.lineWidth = 5;
    c.strokeStyle = INK;
    for (const [y, q] of [[-44, 50], [-118, 36]]) {
      c.beginPath();
      c.arc(0, y * s, q * s, 0, 7);
      c.fillStyle = L.roof;
      c.fill();
      c.stroke();
    }
    c.fillStyle = INK;
    for (const x of [-12, 12]) {
      c.beginPath();
      c.arc(x * s, -124 * s, 4.5 * s, 0, 7);
      c.fill();
    }
    shape(c, [[-26 * s, -146 * s], [26 * s, -146 * s], [20 * s, -180 * s], [-20 * s, -180 * s]], ['#e5482f', '#2f6fde', '#f2b705'][Math.floor(r(2) * 3)], 4);
  },
  torii(c, L) {
    const red = mix('#e0432b', L.sky[1], L.lamp * 0.45);
    box(c, -86, -210, 22, 212, red);
    box(c, 64, -210, 22, 212, red);
    box(c, -100, -168, 200, 18, red);
    shape(c, [[-132, -232], [132, -232], [120, -204], [-120, -204]], red);
    cap(c, -130, 130, -230, 22, L);
  },
  teiryujo(c, L) {
    // となり町のバス停
    box(c, -6, -170, 12, 172, L.shade);
    c.beginPath();
    c.arc(0, -196, 40, 0, 7);
    c.fillStyle = '#ffe500';
    c.fill();
    c.lineWidth = 6;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = INK;
    c.font = `900 46px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('3', 0, -194);
    box(c, -34, -142, 68, 54, '#fffdf6');
    for (const x of [92, 184]) box(c, x, -34, 12, 38, '#80502f');
    box(c, 78, -44, 132, 12, '#80502f');
    cap(c, 74, 214, -44, 18, L);
  },
  kamakura(c, L, r) {
    c.beginPath();
    c.moveTo(-150, 2);
    c.bezierCurveTo(-150, -210, 150, -210, 150, 2);
    c.closePath();
    c.fillStyle = L.roof;
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.stroke();
    c.beginPath();
    c.moveTo(-52, 2);
    c.bezierCurveTo(-52, -116, 52, -116, 52, 2);
    c.closePath();
    c.fillStyle = L.lamp > 0.3 && r(1) < 0.8 ? GLOW : L.mid;
    c.fill();
    c.stroke();
  },
};
const LANDS = [
  ['ie', 'ie', 'ki', 'ie', 'yuki'],
  ['matsu', 'matsu', 'ki', 'matsu'],
  ['ki', 'yuki', '', 'kamakura', ''],
  ['ie', 'torii', 'matsu', 'ie', 'ki'],
  ['matsu', '', 'ki', '', 'teiryujo'],
];

/* ---- 1まい ---- */
/**
 * at: 画面の横 mid の所にうつる、道の場所。w と h は画面の大きさ、scale は1あたりの画素、low は地面の高さ（画面の上から）。
 * flakes は 0〜1 の、雪のふりかた。t は秒。peaks は、遠い山の高さ（横に広い画面で、空を残すとき）。
 */
export function paintRoad(c, { at, w, h, scale, low, mid = w / 2, light: L, flakes = 0, t = 0, sun = null, marks = true, prints = [], peaks = 1 }) {
  const band = (y0, y1, fill) => {
    c.fillStyle = fill;
    c.fillRect(0, y0, w, y1 - y0 + 1);
  };
  const top = low - 150 * scale;
  band(0, top * 0.44, L.sky[0]);
  band(top * 0.44, top * 0.76, L.sky[1]);
  band(top * 0.76, low, L.sky[2]);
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

  // 遠い山
  {
    const x = at * 0.03;
    const step = 340;
    const first = Math.floor((x - half) / step) - 1;
    const last = Math.ceil((x + half) / step) + 1;
    for (let i = first; i <= last; i++) {
      const [px, high, wide] = [i * step + luck(i, 5) * 160 - x, (270 + luck(i, 6) * 300) * peaks, 300 + luck(i, 7) * 160];
      shape(c, [[px - wide, -60], [px, -60 - high], [px + wide, -60]], L.far, 0);
      const f = 0.3;
      const y = -60 - high * (1 - f);
      shape(c, [[px, -60 - high], [px + wide * f, y], [px + wide * f * 0.5, y - high * 0.05], [px + wide * f * 0.2, y + high * 0.07], [px - wide * f * 0.25, y - high * 0.04], [px - wide * f * 0.55, y + high * 0.05], [px - wide * f, y]], L.cap, 0);
    }
  }
  // 中ほどの丘と、家や木
  const hill = (x) => -118 - 26 * Math.sin(x / 410) - 14 * Math.sin(x / 173 + 1);
  {
    const x = at * 0.35;
    c.beginPath();
    c.moveTo(-half - 40, 40);
    for (let u = -half - 40; u <= half + 40; u += 30) c.lineTo(u, hill(x + u));
    c.lineTo(half + 40, 40);
    c.closePath();
    c.fillStyle = L.shade;
    c.fill();
    const gap = 330;
    for (let i = Math.floor((x - half - 300) / gap); i <= Math.ceil((x + half + 300) / gap); i++) {
      const land = LANDS[Math.floor(luck(Math.floor(i / 14), 8) * LANDS.length)];
      const name = land[Math.floor(luck(i, 9) * land.length)];
      if (!name) continue;
      const wx = i * gap + luck(i, 10) * 110;
      c.save();
      c.translate(wx - x, hill(wx) + 6);
      c.scale(0.86, 0.86);
      THINGS[name](c, L, (k) => luck(i, 20 + k));
      c.restore();
    }
  }
  // 歩く道
  c.beginPath();
  c.moveTo(-half - 10, h / scale);
  const edge = (x) => -44 - 9 * Math.sin(x / 260) - 5 * Math.sin(x / 97);
  for (let u = -half - 10; u <= half + 20; u += 20) c.lineTo(u, edge(at + u));
  c.lineTo(half + 20, h / scale);
  c.closePath();
  c.fillStyle = L.snow;
  c.fill();
  // 電柱と電線
  const span = 900;
  const from = Math.floor((at - half) / span) - 1;
  const to = Math.ceil((at + half) / span) + 1;
  const pole = mix('#4a4038', L.sky[0], L.lamp * 0.35);
  c.strokeStyle = pole;
  c.lineCap = 'round';
  for (let i = from; i <= to; i++) {
    const x = (i + 0.5) * span - at;
    c.lineWidth = 3;
    for (const y of [-560, -520]) {
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + span / 2, y + 90, x + span, y);
      c.stroke();
    }
    c.lineWidth = 17;
    c.beginPath();
    c.moveTo(x, -40);
    c.lineTo(x, -590);
    c.stroke();
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(x - 60, -560);
    c.lineTo(x + 60, -560);
    c.moveTo(x - 46, -520);
    c.lineTo(x + 46, -520);
    c.stroke();
    if (L.lamp > 0.3) {
      c.fillStyle = GLOW;
      c.beginPath();
      c.ellipse(x + 62, -424, 26, 13, 0, 0, 7);
      c.fill();
      c.globalAlpha = 0.09 * L.lamp;
      shape(c, [[x + 40, -416], [x + 84, -416], [x + 220, -30], [x - 96, -30]], GLOW, 0);
      c.globalAlpha = 0.3 * L.lamp;
      c.beginPath();
      c.ellipse(x + 62, -28, 158, 17, 0, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    }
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
  const wood = mix('#b5673f', L.sky[0], L.lamp * 0.35);
  box(c, 0, -330, 620, 332, wood, 6);
  shape(c, [[-60, -322], [40, -470], [580, -470], [680, -322]], mix(wood, INK, 0.5), 6);
  cap(c, 0, 620, -396, 96, L);
  // 引き戸
  box(c, 60, -236, 236, 238, mix(wood, INK, 0.62), 6);
  for (const x of [70, 182]) {
    box(c, x, -226, 104, 226, '#f6e3b4', 5);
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
  box(c, 322, -230, 52, 26 + letters.length * step, '#fffdf6', 5);
  c.font = `800 ${Math.min(34, step)}px ${FONT}`;
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // 表札はたて書き。のばす棒は、たてにする
  letters.forEach((ch, i) => c.fillText('ー－-―'.includes(ch) ? '｜' : ch, 348, -200 + i * step));
  box(c, 430, -214, 140, 104, L.lamp > 0.3 ? GLOW : '#f6e3b4', 6);
  c.beginPath();
  c.moveTo(500, -214);
  c.lineTo(500, -110);
  c.moveTo(430, -162);
  c.lineTo(570, -162);
  c.stroke();
  if (kind === 'xmas') {
    c.lineWidth = 17;
    c.strokeStyle = INK;
    c.beginPath();
    c.arc(178, -130, 36, 0, 7);
    c.stroke();
    c.lineWidth = 9;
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
  for (const x of [22, 338]) {
    c.lineCap = 'butt';
    for (const [dx, high] of [[-19, 118], [0, 152], [19, 96]]) shape(c, [[x + dx - 9, -40], [x + dx - 9, -high], [x + dx + 9, -high - 24], [x + dx + 9, -40]], '#5fa05a', 4);
    for (const [dx, y] of [[-34, -74], [34, -78], [-20, -98], [26, -104]]) {
      c.beginPath();
      c.arc(x + dx, y, 16, 0, 7);
      c.fillStyle = '#2f6b4a';
      c.fill();
      c.stroke();
    }
    box(c, x - 34, -52, 68, 54, '#d9b36a', 5);
    c.strokeStyle = '#e0432b';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(x - 32, -28);
    c.lineTo(x + 32, -28);
    c.stroke();
    c.strokeStyle = INK;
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
