/* 絵はぜんぶキャンバス。上半分は家の断面（帯が進む）、下半分は刃先の大写し（ここを見て、むく）。 */
import { CORE, GOAL, N, START, bowls, hope, metres, reach, show, skinAt } from './logic.js';

const M = 300; // 1m が何目もりか（場面の高さは 360）
const H = 360;
const FLOOR = 304;
export const C = { ink: '#1d2420', leaf: '#1f4a38', leaf2: '#2f6a4c', white: '#f7f4e6', body: '#f1ecd6', shade: '#d9d6b8', red: '#d8432f', steel: '#aebcc0', steel2: '#e6edee', wood: '#a8683c' };

const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const dot = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
const line = (g, pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const shape = (g, d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };

/** 帯の通り道の高さ。物の上にのり、あいだでたるむ */
const WAY = [[0, 214], [0.45, 262], [1, 203], [1.5, 268], [1.86, 92], [2.14, 92], [2.55, 262], [2.95, 196], [3.35, 276], [3.7, 128], [4.15, 276], [4.5, 226], [4.9, 226], [5.25, 280], [5.55, 142], [5.85, 142], [6.2, 276], [6.6, 196], [7.05, 288], [7.45, 196], [7.75, 196], [8.05, 292], [8.4, 206], [8.75, 292], [9.1, 176], [9.35, 250], [9.55, 84], [9.8, 190], [10, 232]];
export function wayY(m) {
  if (m >= 10) return 232;
  const i = Math.max(1, WAY.findIndex(([x]) => x > m));
  const [a, b] = [WAY[i - 1], WAY[i]];
  const u = (m - a[0]) / (b[0] - a[0]);
  return a[1] + (b[1] - a[1]) * (u * u * (3 - 2 * u));
}

/** 顔: 豆のような頭に、線の目と、縦の鼻だけ。look: -1 左を見る、1 右、0 目をとじる */
function head(g, x, y, s, skin, hair, look, o = {}) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  dot(g, 0, 0, 19, 25, skin);
  if (hair) shape(g, hair, o.hair ?? C.ink);
  const e = look * 5;
  if (look) { box(g, -9 + e, -4, 4, o.wide ? 11 : 7, 2, C.ink); box(g, 5 + e, -4, 4, o.wide ? 11 : 7, 2, C.ink); } else { line(g, [[-10, 0], [-4, 1]], 2.4, C.ink); line(g, [[4, 1], [10, 0]], 2.4, C.ink); }
  line(g, [[e * 0.8, 3], [e * 0.8 + (look || 1) * 2, 9]], 2.4, o.nose ?? '#a65a3a');
  if (o.wide) dot(g, e * 0.7, 16, 3, 4, '#7a2f22');
  g.restore();
}
const HAIR = {
  boy: 'M-20 -3C-24 -30 20 -36 20 -4L13 -13L5 -8L-3 -14L-11 -7Z',
  father: 'M-20 -2C-22 -14 -19 -22 -13 -24L-14 -10ZM20 -2C22 -14 19 -22 13 -24L14 -10Z',
  gran: 'M-20 0C-26 -28 26 -28 20 0C12 -12 -12 -12 -20 0ZM-9 -24A9 8 0 1 1 9 -24Z',
  mother: 'M-20 12C-28 -34 28 -34 20 12L16 -6C6 -8 -2 -12 -6 -17C-10 -10 -14 -6 -17 -5Z',
};

/** 部屋の壁と床。[どこから, どこまで, 壁, 床, 腰の色] */
const ROOMS = [
  [-3, 3.7, '#7fb09c', '#c58a52', '#e9e3cb'],
  [3.7, 6.98, '#b4492f', '#b5ad63', null],
  [6.98, 7.98, '#56635f', '#8d8a7c', null],
];
const SKY = '#22345c';

function rooms(g, x0, x1) {
  g.fillStyle = SKY;
  g.fillRect(x0, 0, x1 - x0, H);
  g.fillStyle = '#eef2f3';
  g.fillRect(7.98 * M, FLOOR - 4, 8 * M, 80);
  for (const [a, b, wall, floor, tile] of ROOMS) {
    g.fillStyle = wall;
    g.fillRect(a * M, 0, (b - a) * M, FLOOR);
    g.fillStyle = floor;
    g.fillRect(a * M, FLOOR, (b - a) * M, H);
    if (tile) {
      g.fillStyle = tile;
      g.fillRect(a * M, 96, (b - a) * M, 118);
      g.fillStyle = '#cfcdb2';
      for (let x = Math.floor(Math.max(a * M, x0) / 39) * 39; x < Math.min(b * M, x1); x += 39) g.fillRect(x, 96, 2, 118);
      for (const y of [96, 135, 174]) g.fillRect(a * M, y, (b - a) * M, 2);
    }
  }
  // 畳のへり、壁の柱
  for (const x of [4.3, 5.2, 6.1]) box(g, x * M, FLOOR, 7, H - FLOOR, 0, '#39553f');
  for (const x of [3.66, 6.94, 7.94]) box(g, x * M, 0, 24, FLOOR + 6, 0, '#5a3421');
}

const THINGS = [
  // 台所: 流し台と、むいている人
  [0, 1.5, (g, t, on, s) => {
    box(g, -400, 226, 860, 80, 0, '#d6cfae');
    box(g, -400, 218, 860, 12, 3, '#8f979a');
    for (const x of [-130, 40, 210]) { box(g, x, 240, 150, 56, 4, '#c5bd99'); box(g, x + 58, 248, 34, 6, 3, '#8a8467'); }
    // 人
    box(g, -165, 138, 104, 96, 30, '#2e5f84');
    head(g, -112, 108, 1.15, '#efc3a0', HAIR.mother, 1, {});
    line(g, [[-88, 168], [-52, 196], [-34, 196]], 24, '#2e5f84');
    // 大根: 本当の太さで、細くなっていく
    const r = 12 + 30 * ((s.mean - CORE) / (START - CORE));
    dot(g, -8, 192, r + 3, r + 3, '#c9cfa4');
    dot(g, -8, 192, r, r, C.white);
    g.save();
    g.translate(-8, 192);
    g.rotate(-(s.turns * 6.283) % 6.283);
    line(g, [[0, 0], [r * 0.8, 0]], 2, '#cfd3b0');
    line(g, [[0, 0], [-r * 0.4, r * 0.6]], 2, '#cfd3b0');
    g.restore();
    dot(g, -36, 196, 12, 10, '#efc3a0');
  }],
  [1, 0.5, (g, t, on) => {
    box(g, -46, 166, 92, 62, 22, '#e7e2d2');
    box(g, -46, 186, 92, 8, 0, '#b8b29c');
    box(g, -22, 200, 44, 18, 5, '#414c46');
    dot(g, 12, 209, 4, 4, on ? '#ffb13d' : '#d8432f');
    if (on) for (const k of [0, 1, 2]) dot(g, -22 + k * 20 + Math.sin(t * 2 + k) * 4, 142 - ((t * 26 + k * 21) % 52), 10, 7, 'rgba(255,255,255,.4)');
  }],
  [2, 0.6, (g, t, on) => {
    box(g, -58, 92, 116, 214, 8, '#dfe6e0');
    box(g, -58, 164, 116, 4, 0, '#9dada3');
    box(g, -46, 118, 6, 32, 3, '#8b9a92');
    box(g, -46, 180, 6, 46, 3, '#8b9a92');
    box(g, 2, 186, 34, 42, 1, '#f5d36a');
    line(g, [[10, 198], [28, 198]], 3, '#a57d22');
    line(g, [[10, 208], [22, 208]], 3, '#a57d22');
    dot(g, 18, 186, 5, 5, C.red);
    // 弟
    box(g, 66, 226, 46, 62, 18, '#e07f35');
    line(g, [[78, 284], [78, 302]], 12, '#3c4a63');
    line(g, [[98, 284], [98, 302]], 12, '#3c4a63');
    head(g, 89, 202, 0.95, '#f2c9a4', HAIR.boy, -1, { wide: on });
    line(g, [[72, 244], on ? [50, 262] : [62, 222]], 11, '#e07f35');
  }],
  [2.95, 0.4, (g, t, on) => {
    const y = on ? 0 : Math.sin(t * 1.5) * 1;
    line(g, [[40, 296], [66, 290], [64 + Math.sin(t * (on ? 9 : 2)) * 8, 262]], 11, '#39332f');
    shape(g, 'M-36 304C-42 256 -18 236 4 240C34 244 50 276 46 304Z', '#39332f');
    g.save();
    g.translate(0, y);
    shape(g, 'M-34 198L-28 216C-46 246 32 250 24 214L28 196L12 206L-18 207Z', '#39332f');
    if (on) { dot(g, -16, 220, 6, 6, '#f5d36a'); dot(g, 10, 220, 6, 6, '#f5d36a'); dot(g, -16, 218, 2.4, 4, C.ink); dot(g, 10, 218, 2.4, 4, C.ink); } else { line(g, [[-21, 221], [-11, 221]], 2.6, '#f5d36a'); line(g, [[5, 221], [15, 221]], 2.6, '#f5d36a'); }
    g.restore();
  }],
  [3.7, 0.7, (g, t, on) => {
    box(g, -92, 116, 190, 9, 4, '#3a2417');
    for (let i = 0; i < 3; i++) { const sw = Math.sin(t * 1.3 + i) * (on ? 6 : 2); shape(g, `M${-82 + i * 58} 124h54l${sw} 96h-54Z`, '#27496d'); dot(g, -55 + i * 58 + sw / 2, 172, 15, 15, '#e9e3cb'); dot(g, -55 + i * 58 + sw / 2, 172, 8, 8, '#27496d'); }
  }],
  [4.7, 0.8, (g, t, on) => {
    box(g, 62, 196, 72, 104, 30, '#6d7f4b');
    head(g, 94, 168, 1.15, '#e6b18c', HAIR.father, -1, { wide: on });
    shape(g, 'M-122 304L-88 236H92L132 304Z', '#3d6a78');
    for (const x of [-70, -14, 42]) shape(g, `M${x} 236h22l${(x + 10) * 0.25} 68h-26Z`, '#f0d9a8');
    box(g, -98, 228, 200, 11, 4, '#7c4a2a');
    for (const [x, y] of on ? [[-50, 214], [-26, 214], [6, 212]] : [[-50, 214], [-26, 214], [-38, 198]]) { dot(g, x, y, 13, 11, '#ef8a25'); dot(g, x, y - 9, 3, 2, '#4f7a3a'); }
    line(g, [[78, 222], on ? [26, 212] : [62, 228]], 15, '#6d7f4b');
    dot(g, on ? 20 : 58, on ? 212 : 226, 8, 7, '#e6b18c');
  }],
  [5.7, 0.5, (g, t, on) => {
    box(g, -70, 250, 140, 54, 3, '#6a4026');
    box(g, -66, 142, 132, 100, 8, '#1a1d22');
    box(g, -57, 151, 114, 76, 3, '#9fd0dd');
    for (const [x, c] of [[-40, '#f5f2e2'], [-20, '#f5f2e2']]) dot(g, x, 176, 15, 10, c);
    for (let i = 0; i < 4; i++) { const y = 190 + ((t * 26 + i * 9) % 32); dot(g, -46 + i * 11, y, 2.4, 2.4, '#fff'); }
    box(g, 6, 200, 40, 27, 10, '#b9326a');
    head(g, 26, 186, 0.62, '#f0c6a2', HAIR.mother, on ? -1 : 1, { wide: on });
    box(g, -12, 240, 24, 12, 0, '#1a1d22');
  }],
  [6.6, 0.5, (g, t, on) => {
    line(g, [[-62, 300], [64, 300]], 9, '#4b2c1b');
    line(g, [[56, 300], [50, 150]], 11, '#4b2c1b');
    box(g, -34, 196, 84, 92, 32, '#8a6aa0');
    box(g, -58, 244, 92, 46, 16, '#d8b24c');
    for (const x of [-46, -22, 2]) box(g, x, 244, 9, 46, 0, '#b4492f');
    head(g, 8, 172 + Math.sin(t * 1.6) * 2, 1.05, '#ecc4a4', HAIR.gran, 0, { hair: '#e5e3dc' });
  }],
  [7.6, 0.6, (g, t, on) => {
    box(g, -76, 196, 152, 108, 3, '#8a5a36');
    for (const y of [202, 252]) box(g, -70, y, 140, 46, 2, '#3b281b');
    for (const [x, y, c] of [[-56, 248, '#d8432f'], [-20, 248, '#e9e3cb'], [18, 248, '#3d6a78'], [-50, 298, '#e07f35'], [-8, 298, '#6d7f4b']]) { box(g, x, y - 13, 26, 11, 6, c); box(g, x, y - 18, 11, 12, 4, c); }
    shape(g, 'M34 298V262h18v22c16 0 20 4 20 14Z', '#f5d36a');
    box(g, -112, 236, 9, 68, 4, '#27496d');
    shape(g, 'M-118 240h20l-5 56h-10Z', '#27496d');
  }],
  [8.4, 0.5, (g, t, on) => {
    dot(g, 0, 262, 52, 46, '#fdfefe');
    dot(g, 0, 190, 34, 33, '#fdfefe');
    dot(g, -12, 184, 4, 5, C.ink);
    dot(g, 9, 184, 4, 5, C.ink);
    shape(g, 'M-3 192L-40 200L-3 203Z', '#ef8a25');
    line(g, [[44, 248], [82, 218], [92, 222]], 6, '#5a3421');
    line(g, [[-44, 250], on ? [-84, 204] : [-82, 262]], 6, '#5a3421');
    box(g, -28, 140, 56, 26, 4, C.red);
    box(g, -38, 160, 76, 8, 4, C.red);
  }],
  [9.1, 0.4, (g, t, on) => {
    box(g, -30, 176, 60, 130, 12, C.red);
    box(g, -36, 176, 72, 15, 7, '#b93422');
    box(g, -19, 204, 38, 7, 3, C.ink);
    box(g, -17, 222, 34, 26, 2, '#f0e6d0');
    dot(g, 0, 174, 30, 7, '#fff');
  }],
  [9.55, 0.4, (g, t) => {
    box(g, -5, 84, 10, 222, 4, '#4c5a68');
    shape(g, 'M-22 88L-15 54H15L22 88Z', '#ffe08a');
    box(g, -26, 48, 52, 9, 4, '#4c5a68');
    shape(g, 'M-22 90L-88 306H88L22 90Z', 'rgba(255,224,138,.16)');
  }],
  // 向かいの家: 壁を切って、中の鍋が見える
  [10.25, 1.7, (g, t, on, s, m) => {
    shape(g, 'M-150 74L30 -24H420V74Z', '#3a2c33');
    shape(g, 'M-158 78L26 -22L420 -22V-34H20L-164 66Z', '#eef2f3');
    box(g, -126, 74, 560, 232, 0, '#e39a3f');
    box(g, -126, 296, 560, 70, 0, '#a8552b');
    box(g, -126, 74, 15, 116, 0, '#3a2c33');
    box(g, -126, 246, 15, 60, 0, '#3a2c33');
    line(g, [[-18, 74], [-18, 108]], 4, '#3a2c33');
    shape(g, 'M-58 128L-40 106H4L22 128Z', '#fff3c4');
    // 3人
    const eat = bowls(m);
    const nod = on ? Math.sin(t * 7) * 2 : 0;
    box(g, 46, 206, 70, 92, 26, '#37684f');
    head(g, 78, 180 + nod, 1.1, '#e9b893', HAIR.father, -1, { wide: on && !eat });
    box(g, 130, 222, 54, 76, 22, '#c43f5b');
    head(g, 156, 200 - nod, 0.95, '#f2c9a4', HAIR.boy, -1, { wide: on && !eat });
    box(g, 196, 210, 66, 88, 26, '#4a5a94');
    head(g, 226, 184 + nod, 1.05, '#eec3a0', HAIR.mother, -1, { wide: on && !eat });
    box(g, -104, 262, 400, 12, 4, '#6a3519');
    box(g, -88, 272, 10, 32, 0, '#6a3519');
    box(g, 270, 272, 10, 32, 0, '#6a3519');
    // 鍋
    for (const k of [0, 1, 2, 3]) dot(g, -100 + k * 18 + Math.sin(t * 1.7 + k * 2) * 7, 196 - ((t * 30 + k * 24) % 92), 15, 10, 'rgba(255,255,255,.34)');
    shape(g, 'M-122 234H-28C-30 258 -42 264 -52 264H-98C-108 264 -120 258 -122 234Z', '#4b3a36');
    dot(g, -75, 234, 47, 8, '#f0c67a');
    for (const [x, c] of [[-102, '#5f8a4a'], [-50, '#ef8a25'], [-60, '#5f8a4a']]) dot(g, x, 233, 8, 4, c);
    for (let i = 0; i < Math.min(9, eat); i++) { const y = 254 - (i % 3) * 13, x = 20 + Math.floor(i / 3) * 78; shape(g, `M${x - 17} ${y - 6}h34c0 10 -8 14 -11 14h-12c-3 0 -11 -4 -11 -14Z`, i % 2 ? '#f0e6d0' : '#3d6a78'); }
  }],
];

const WHOSE = { 2: '弟', 2.95: 'ねこ', 4.7: '父', 6.6: 'おばあちゃん' };

/** 場面。x,y,w,h は画面の中の場所 */
export function scene(g, w, h, t, st, cam, o = {}) {
  const k = h / H;
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  g.scale(k, k);
  const x0 = cam * M, x1 = x0 + w / k;
  g.translate(-x0, 0);
  rooms(g, x0, x1);
  // 雪
  g.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 46; i++) { const x = 7.99 * M + ((i * 97 + Math.sin(t * 0.6 + i) * 14) % 640); const y = (i * 53 + t * (18 + (i % 5) * 5)) % FLOOR; if (x > 7.99 * M + 10) { g.beginPath(); g.arc(x, y, 1.6 + (i % 3) * 0.7, 0, 7); g.fill(); } }
  const m = o.m ?? metres(st);
  for (const [at, wide, draw] of THINGS) {
    const x = at * M;
    if (x + wide * M < x0 || x - wide * M > x1) continue;
    g.save();
    // 引っぱる人は、手がのびるあいだ前へ、引っぱるときは後ろへ
    const pull = WHOSE[at] && st.pulls ? (st.tug > 0 && st.who === WHOSE[at] ? 9 + Math.sin(t * 50) * 2 : st.pulls[st.next]?.who === WHOSE[at] ? -7 * reach(st) : 0) : 0;
    g.translate(x + pull, 0);
    draw(g, t, m >= (at > 10 ? GOAL : at) && m > 0, st, m);
    g.restore();
  }
  band(g, m, st, o.drop ?? 0, x0, x1, t);
  flag(g, o.best, Math.max(74, 82 / k));
  g.restore();
}
function flag(g, best, y) {
  if (!best || best < 0.3) return;
  const x = Math.min(best, GOAL + 0.5) * M;
  box(g, x - 1.5, y, 3, FLOOR - y, 1, 'rgba(255,255,255,.5)');
  box(g, x, y, 96, 24, 3, C.leaf);
  g.fillStyle = C.white;
  g.font = '700 15px sans-serif';
  g.textAlign = 'center';
  g.fillText(`${show(best)} m`, x + 48, y + 17);
}
function band(g, m, st, drop, x0, x1, t) {
  const to = Math.min(m, 10);
  if (to <= 0.02) return;
  const pts = [];
  const a = Math.max(0.1, x0 / M - 0.1), b = Math.min(to, x1 / M + 0.1);
  for (let x = a; x < b; x += 0.02) pts.push([x * M, wayY(x) - 5 + Math.sin(t * 2.4 + x * 5) * 1.2]);
  pts.push([to * M, wayY(to) - 5]);
  if (pts.length < 2) return;
  g.save();
  g.translate(0, drop);
  line(g, pts.map(([x, y]) => [x + 2, y + 6]), 15, 'rgba(20,30,25,.28)');
  line(g, pts, 15, C.white);
  line(g, pts.map(([x, y]) => [x, y + 4]), 2.5, '#cdd3b4');
  if (to < 10) { const [x, y] = pts.at(-1); dot(g, x, y, 10, 10, C.white); dot(g, x, y, 4, 4, '#cdd3b4'); }
  for (const c of st.tears) if (c > 0.15 && c < to && !(st.torn && st.torn.at === c)) { const x = c * M, y = wayY(c) - 5; line(g, [[x - 15, y - 11], [x + 15, y + 11]], 4, '#b98544'); }
  g.restore();
}

/** 帯をつかむ手。(0,0) がつかむ所で、上からのびてくる */
const SLEEVE = { 弟: ['#e07f35', '#f2c9a4', 0.85], 父: ['#6d7f4b', '#e6b18c', 1.12], おばあちゃん: ['#8a6aa0', '#ecc4a4', 0.95] };
function hand(g, who, t, tug) {
  if (who === '風') {
    for (let i = 0; i < 5; i++) { const y = -96 + i * 27, x = ((t * 420 + i * 71) % 260) - 130; line(g, [[x - 46, y + 8], [x, y], [x + 40, y - 9]], 4, 'rgba(255,255,255,.75)'); dot(g, x + 60, y + 14, 4, 4, '#fff'); }
    return;
  }
  if (who === '向かいの家') {
    line(g, [[-14, 5], [46, -190]], 8, C.red);
    line(g, [[16, 9], [72, -186]], 8, '#b93422');
    return;
  }
  if (who === 'ねこ') {
    line(g, [[0, -8], [26, -210]], 40, '#39332f');
    dot(g, 0, -4, 27, 23, '#39332f');
    for (const x of [-15, 0, 15]) dot(g, x, 12, 9, 9, '#39332f');
    if (tug) for (const x of [-15, 0, 15]) line(g, [[x, 18], [x - 2, 27]], 3, C.white);
    return;
  }
  const [cloth, skin, s] = SLEEVE[who];
  g.save();
  g.scale(s, s);
  line(g, [[12, -62], [34, -230]], 46, cloth);
  line(g, [[2, -14], [10, -48]], 25, skin);
  box(g, -24, -24, 46, 32, 13, skin);
  for (const y of [-15, -5, 5]) line(g, [[-20, y], [4, y + 2]], 10, skin);
  for (const y of [-10, 0]) line(g, [[-22, y], [2, y + 2]], 2, 'rgba(120,60,30,.55)');
  g.restore();
}
/** 3次の曲線の上の点 */
const on3 = (q, u) => [0, 1].map((k) => (1 - u) ** 3 * q[0][k] + 3 * (1 - u) ** 2 * u * q[1][k] + 3 * (1 - u) * u * u * q[2][k] + u ** 3 * q[3][k]);

/** 刃先の大写し */
export function lens(g, w, h, t, st, look) {
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  g.fillStyle = C.leaf;
  g.fillRect(0, 0, w, h);
  const big = Math.min(1.5, Math.max(1, Math.sqrt(w / 390)));
  const sx = 1.25 * big, sy = h / 36;
  const kx = Math.min(w * 0.34, 420), mid = h * 0.44;
  const Y = (r) => mid - (r - look) * sy;
  const perPx = N / (2 * Math.PI * st.mean) / sx;
  // 身（刃の右は、これからむく所。左は、いまむいた所）
  const top = [];
  // 1周より先は、つぎの1周の形になる（そのままだと、広い画面で段になって見える）
  const fall = skinAt(st, st.at + 1) - st.knife;
  for (let x = 0; x <= w + 6; x += 5) top.push([x, Y(x < kx ? skinAt(st, st.at + (x - kx) * perPx - 1) : skinAt(st, st.at + 1 + (x - kx) * perPx) - fall * Math.floor((1 + (x - kx) * perPx) / N))]);
  const ky = Y(st.knife);
  const body = (dy, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (const [x, y] of top) g.lineTo(x, y + dy); g.lineTo(w, h); g.fill(); };
  body(0, '#c8d09c');
  body(3.5, C.body);
  body(26, C.white);
  // 1周前に引っぱられた跡が、だれのだったか
  g.font = '800 15px sans-serif';
  g.textAlign = 'center';
  for (const k of st.marks ?? []) {
    const gone = st.turns - k.turns;
    const x = kx + (1 - gone) * N / perPx;
    if (gone < 0.15 || x < kx + 30 || x > w + 40) continue;
    const y = Y(skinAt(st, st.at + (x - kx) * perPx)) - 22;
    const label = k.who === '風' ? '風の跡' : `${k.who}の跡`;
    const wide = g.measureText(label).width + 16;
    box(g, x - wide / 2, y - 17, wide, 24, 4, C.ink);
    shape(g, `M${x - 6} ${y + 6}h12l-6 9Z`, C.ink);
    g.fillStyle = C.white;
    g.fillText(label, x, y);
  }
  // 身のすじ。むく速さで流れる
  g.strokeStyle = 'rgba(190,190,140,.4)';
  g.lineWidth = 2;
  const run = (st.mm * sx) % 9000;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 - run) % (w + 160) + w + 160) % (w + 160) - 80;
    const y = mid + 50 + ((i * 67) % Math.max(60, h * 0.5));
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 26, y + 5, x + 52, y);
    g.stroke();
  }
  const pxT = Math.max(1.5, (st.now ?? 4) * sy);
  // むけた帯: 刃の上から左上へ
  if (!st.torn) {
    const e = [kx - 30, ky - pxT / 2 - 8];
    const tug = st.tug > 0;
    const shake = tug ? Math.sin(t * 60) * 2.5 : 0;
    const q = tug ? [[kx + 3, ky - pxT / 2], [kx - 22, ky - 30], [kx - 46 + shake, ky - 74], [kx - 62 + shake, -40]] : [[kx + 3, ky - pxT / 2], e, [kx - 104, ky - 66], [kx - 130, -40]];
    const ribbon = (wd, c) => { g.strokeStyle = c; g.lineWidth = wd; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...q[0]); g.bezierCurveTo(...q[1], ...q[2], ...q[3]); g.stroke(); };
    const clear = Math.max(0, Math.min(1, (4.5 - (st.now ?? 4)) / 3.5));
    ribbon(pxT + 4, (st.now ?? 4) < 1.3 ? C.red : 'rgba(200,208,156,.9)');
    ribbon(pxT, `rgba(247,244,230,${1 - clear * 0.42})`);
    const r = tug ? 1 : reach(st);
    if (r > 0) {
      const [x, y] = on3(q, 0.55);
      g.save();
      g.translate(x, y - (tug ? 8 : 0) - (1 - r) * (y + 40));
      hand(g, tug ? st.who : st.pulls[st.next].who, t, tug);
      g.restore();
    }
  } else {
    // 切れたはし
    g.strokeStyle = C.white;
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(kx - 64, ky - 70);
    g.bezierCurveTo(kx - 88, ky - 58, kx - 122, ky - 100, kx - 130, -40);
    g.stroke();
  }
  // 包丁
  g.fillStyle = C.steel;
  g.beginPath();
  g.moveTo(kx + 7, ky);
  g.lineTo(kx - 34, ky - 7);
  g.lineTo(-10, ky - 17);
  g.lineTo(-10, ky + 22);
  g.lineTo(kx - 40, ky + 9);
  g.fill();
  g.fillStyle = C.steel2;
  g.beginPath();
  g.moveTo(kx + 7, ky);
  g.lineTo(kx - 40, ky + 9);
  g.lineTo(-10, ky + 22);
  g.lineTo(-10, ky + 10);
  g.fill();
  // いまの厚さ。うすくなりすぎる前に赤くなる
  if (st.now && !st.torn) {
    const risky = st.now < 1.3;
    g.font = `800 ${risky ? 21 : 18}px sans-serif`;
    g.textAlign = 'left';
    g.fillStyle = risky ? '#ffb4a6' : C.white;
    g.fillText(`${st.now.toFixed(1)}mm`, kx + 16, Math.min(ky, Y(skinAt(st, st.at + 1))) - 46);
  }
  // のこりの大根と、いまのうすさでむききったときの長さ
  if (st.mm > 300) {
    const R = Math.min(34, h * 0.1), x = w - R - 18, y = R + 16;
    dot(g, x, y, R, R, C.leaf2);
    dot(g, x, y, R * (st.mean / START), R * (st.mean / START), C.white);
    dot(g, x, y, R * (CORE / START), R * (CORE / START), C.shade);
    const far = hope(st);
    g.textAlign = 'right';
    g.fillStyle = C.white;
    g.font = '700 14px sans-serif';
    g.fillText('このうすさなら', x - R - 10, y - 6);
    g.font = '800 24px sans-serif';
    g.fillStyle = far >= GOAL ? '#ffe08a' : C.white;
    g.fillText(`${Math.min(30, far).toFixed(1)}m`, x - R - 10, y + 20);
  }
  g.restore();
}
export const camFor = (m, w, h) => { const see = (w * H) / h / M; return Math.max(-0.5, Math.min(m, 10.3) - see * 0.6); };
