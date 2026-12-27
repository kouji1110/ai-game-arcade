/* 「ゆきの やま」への道。町と同じ、クレヨンの絵。歩く地面は町と同じ平らなまま、景色だけが雪になる。 */
import { INKS } from './draw.js';
import { ball, dot, face, fill, grain, jump, line, put, wax } from './kids-town.js';
import { random } from './random.js';

const [KURO, AKA, , KIIRO, MIDORI, ORENJI] = INKS;
export const SKY = '#cfe3f3';
export const SNOWY = '#fdfeff';
const SHADE = '#9dbcdc';
const WOOD = '#80502f';
export const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const kept = {};
/** はじめの1回だけかいて、あとは写す。(ox, oy) が、絵の中の足もと */
export function sprite(g, key, box, draw, x, y, k = 1, tilt = 0) {
  const [w, h, ox, oy] = box;
  let c = kept[key];
  if (!c) {
    c = kept[key] = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 });
    const d = c.getContext('2d');
    d.setTransform(2, 0, 0, 2, ox * 2, oy * 2);
    draw(d);
    grain(c, d, key.length * 31 + key.charCodeAt(0));
  }
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(k, k);
  g.drawImage(c, -ox, -oy, w, h);
  g.restore();
}
const box = (w, h, ox = w / 2, oy = h - 12) => [w, h, ox, oy];
const snow = (d, path, seed = 1, o = {}) => wax(d, path, SNOWY, { edge: SHADE, seed, wide: 5, box: [-520, -500, 1040, 520], ...o });

/* ---- もの ---- */
const fir = (d, seed) => {
  wax(d, 'M-14 0v-40h28v40Z', WOOD, { seed, box: [-60, -60, 120, 70] });
  for (const [y, w, h] of [[-32, 84, 92], [-86, 66, 84], [-138, 46, 76]]) {
    wax(d, `M${-w} ${y}Q0 ${y + 18} ${w} ${y}L0 ${y - h}Z`, MIDORI, { seed: seed + w, box: [-100, -260, 200, 260] });
  }
  for (const [y, w, h] of [[-32, 84, 92], [-86, 66, 84], [-138, 46, 76]]) {
    const t = y - h;
    const b = t + h * 0.5;
    snow(d, `M0 ${t}L${w * 0.5} ${b}q-${w * 0.17} 14 -${w * 0.33} -2q-${w * 0.17} 16 -${w * 0.34} 2q-${w * 0.17} 14 -${w * 0.33} -4Z`, seed + h);
  }
};
export const tree = (g, x, y, k = 1, tilt = 0) => sprite(g, 'fir', box(190, 250), (d) => fir(d, 3), x, y, k, tilt);
const house = (d) => {
  wax(d, 'M-90 0V-120H90V0Z', '#f6b06a', { seed: 13 });
  wax(d, 'M-20 0V-70H24V0Z', WOOD, { seed: 15 });
  wax(d, 'M-72 -58h36v-36h-36ZM42 -58h36v-36h-36Z', KIIRO, { seed: 16, wide: 5 });
  wax(d, 'M-116 -112L0 -218L116 -112Z', AKA, { seed: 14 });
  wax(d, 'M48 -170v-40h30v66Z', WOOD, { seed: 4 });
  snow(d, 'M-122 -122L0 -234L122 -122q-20 14 -34 -6q-20 20 -40 -8q-20 10 -48 -26q-22 40 -46 30q-10 20 -30 6q-16 18 -36 4Z', 7);
  snow(d, 'M42 -212q20 -20 42 0q-4 10 -20 6q-12 8 -22 -6Z', 8);
};
const lump = (d, x, y, r, seed) => snow(d, ball(x, y, r), seed);
/** 雪だるまの体（頭は、べつ） */
export const darumaBody = (g, x, y, k = 1) =>
  sprite(g, 'darumaBody', box(170, 200), (d) => {
    lump(d, 0, -58, 62, 2);
    wax(d, 'M-44 -112q44 22 88 0l-4 22q-40 18 -80 0Z', AKA, { seed: 9, box: [-70, -130, 140, 60] });
    dot(d, 0, -70, 7);
    dot(d, 0, -42, 7);
    line(d, 'M-52 -84L-84 -112M-72 -102l-4 -18M52 -84L86 -108M74 -100l2 -18', WOOD, 8);
  }, x, y, k);
/** 雪だるまの頭。look: -1〜1 で、そっちを見る */
export function darumaHead(g, x, y, look = 0, k = 1, tilt = 0) {
  sprite(g, 'head', box(130, 160, 65, 92), (d) => {
    lump(d, 0, 0, 46, 5);
    wax(d, 'M-30 -36l6 -38h48l6 38Z', AKA, { seed: 12, box: [-60, -90, 120, 70] });
  }, x, y, k, tilt);
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(k, k);
  const e = look * 17;
  dot(g, e - 15, -8, 6);
  dot(g, e + 15, -8, 6);
  g.fillStyle = ORENJI;
  g.strokeStyle = KURO;
  g.lineWidth = 4;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(e - 2, 0);
  g.lineTo(e + look * 40 + (look < 0 ? -8 : 8), 8);
  g.lineTo(e - 2, 14);
  g.closePath();
  g.fill();
  g.stroke();
  line(g, `M${e - 16} 24q16 14 32 0`, KURO, 5);
  g.restore();
}
export function daruma(g, x, y, k, look, up = 0, spin = 0) {
  darumaBody(g, x, y, k);
  darumaHead(g, x, y - (150 + up) * k, look, k, spin);
}
export function rabbit(g, x, y, k = 1, flip = false) {
  g.save();
  g.translate(x, y);
  g.scale(flip ? -1 : 1, 1);
  sprite(g, 'usagi', box(170, 210), (d) => {
    const o = { edge: KURO, wide: 6, box: [-90, -220, 180, 230] };
    wax(d, 'M-30 -110Q-58 -200 -28 -196Q-4 -186 -8 -110ZM6 -110Q10 -196 36 -196Q62 -188 30 -108Z', '#f4ece6', { ...o, seed: 3 });
    line(d, 'M-28 -176q4 20 8 40M32 -176q-8 20 -12 40', '#ee93b0', 9);
    wax(d, ball(0, -34, 44, 34), '#f4ece6', { ...o, seed: 4 });
    wax(d, ball(0, -86, 44, 36), '#f4ece6', { ...o, seed: 5 });
    face(d, 0, -92, 0.95);
    dot(d, -28, -76, 8, '#ee93b0');
    dot(d, 28, -76, 8, '#ee93b0');
  }, 0, 0, k);
  g.restore();
}
/** 遠くの大きな山 */
export const mountain = (g, x, y, k = 1) =>
  sprite(g, 'yama', box(1000, 520, 500, 500), (d) => {
    wax(d, 'M-480 0L-290 -250Q-250 -290 -220 -250L-200 -224L-40 -440Q0 -478 40 -440L330 -130Q360 -112 390 -140L480 0Z', '#8fb4de', { edge: '#4f7fb5', wide: 7, seed: 21, step: 11, box: [-500, -500, 1000, 510] });
    snow(d, 'M-40 -440Q0 -478 40 -440L130 -344q-30 30 -56 -6q-30 46 -62 6q-28 30 -50 -8q-26 36 -74 10Z', 6, { box: [-200, -500, 400, 200] });
    snow(d, 'M-290 -250Q-250 -290 -220 -250L-184 -202q-24 20 -36 -4q-18 30 -38 4q-20 20 -46 0Z', 9, { box: [-340, -300, 200, 130] });
  }, x, y, k);
/** 空と、遠くの山。町の town() の、雪の版 */
const cloud = (g, x, y, k) => sprite(g, 'sc', box(280, 150), (d) => snow(d, 'M-86 0Q-130 -6 -112 -44Q-92 -70 -62 -56Q-40 -104 8 -82Q44 -108 66 -62Q118 -66 112 -22Q104 6 76 0Z', 19), x, y, k);
export function sky(g, v, t) {
  g.fillStyle = SKY;
  g.fillRect(v.x0, v.top, v.x1 - v.x0, v.foot - v.top);
  const wide = v.x1 - v.x0;
  const quiet = still();
  for (const [x, y, k] of [[-200, -470, 0.8], [330, -540, 1], [760, -450, 0.8], [1200, -520, 0.9]]) cloud(g, x + (v.x0 + wide * 0.4) * 0.35 + (quiet ? 0 : Math.sin(t * 0.3 + x) * 12), y, k);
  put(g, 'hi', v.x0 + wide * 0.82, Math.max(v.top + 200, -560), 0.75, { tilt: quiet ? 0 : Math.sin(t * 0.7) * 0.12 });
}
/** ふる雪。手前にかく */
export function flakes(g, v, t, n = 60) {
  const wide = v.x1 - v.x0;
  const high = v.foot - v.top;
  const r = random(11);
  const quiet = still();
  g.fillStyle = '#fff';
  g.strokeStyle = SHADE;
  g.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const [a, b, s] = [r(), r(), r()];
    const y = v.top + ((b * high + (quiet ? 0 : t * (34 + s * 40))) % high);
    const x = v.x0 + ((a * wide + (quiet ? 0 : Math.sin(t + i) * 18)) % wide);
    g.beginPath();
    g.arc(x, y, 4 + s * 4, 0, 7);
    g.fill();
    g.stroke();
  }
}
/** 雪の地面。はじめは町のはずれの草で、すぐに雪になる */
export function ground(g, v, prints) {
  const edge = 70;
  if (v.x0 < edge + 60) fill(g, '#7cc05a', v.x0, Math.min(v.x1, edge + 60), -6, v.foot + 6);
  if (v.x1 > edge - 60) {
    // 雪と草の さかいめは、もこもこ
    const x0 = Math.max(v.x0, edge);
    const path = new Path2D();
    path.moveTo(v.x1, -6);
    path.lineTo(x0, -6);
    if (v.x0 < edge + 60) {
      for (let y = -6; y < v.foot; y += 44) path.quadraticCurveTo(edge - 46 + y * 0.16, y + 22, edge + (y + 44) * 0.16, y + 44);
    } else path.lineTo(x0, v.foot + 44);
    path.lineTo(v.x1, v.foot + 44);
    path.closePath();
    g.save();
    g.fillStyle = SNOWY;
    g.fill(path);
    g.clip(path);
    fill(g, '#dbe9f7', Math.max(v.x0, edge - 60), v.x1, 34, v.foot - 34);
    g.restore();
    line(g, `M${x0} -6H${v.x1}`, SHADE, 5);
  }
  g.fillStyle = '#8fb1d6';
  for (const p of prints) {
    if (p < v.x0 - 20 || p > v.x1 + 20) continue;
    g.beginPath();
    g.ellipse(p, 8 + ((Math.round(p) % 3) - 1) * 2, 9, 5, 0, 0, 7);
    g.fill();
  }
}
/** うさぎの足あと: ゆきだるまの先から、うさぎまで */
function tracks(g) {
  g.fillStyle = '#8fb1d6';
  for (let i = 0; i < 6; i++) {
    const x = 385 + i * 24;
    for (const [dx, dy, rx, ry] of [[0, 14, 7, 4], [3, 27, 7, 4], [12, 17, 4, 3], [15, 24, 4, 3]]) {
      g.beginPath();
      g.ellipse(x + dx, dy, rx, ry, 0, 0, 7);
      g.fill();
    }
  }
}
/** 道のもの。押すと動くので、場所をおぼえておく（x は地面の上の場所、top はその高さ） */
export const SPOTS = [
  { id: 'ouchi', x: 160, top: 240 },
  { id: 'daruma', x: 340, top: 230 },
  { id: 'usagi', x: 540, top: 190 },
  { id: 'momi', x: 800, top: 300 },
];
function fall(g, x, y, t, k = 1) {
  if (!(t > 0)) return;
  const q = Math.min(1, t / 0.55);
  const r = random(5);
  g.fillStyle = SNOWY;
  g.strokeStyle = SHADE;
  g.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    const [a, b, s] = [r() - 0.5, r(), 12 + r() * 18];
    g.beginPath();
    g.arc(x + a * 190 * k, y - (170 + b * 90) * k * (1 - q * q) + 4, s * k * (q < 1 ? 1 : 0.8), 0, 7);
    g.fill();
    g.stroke();
  }
}
/**
 * 雪の道ぜんぶ。v: 見える範囲、hops: もの → 通ってからの秒、kx: 歩いている子の場所（雪だるまが そっちを見る）
 */
export function snowTown(g, v, t, hops, kx, prints, lifting = false) {
  sky(g, v, t);
  const wide = v.x1 - v.x0;
  const far = (x, p) => x + (v.x0 + wide * 0.4) * p;
  mountain(g, far(560, 0.55), 0, 0.92);
  for (const [x, k] of [[-430, 0.8], [-200, 0.6], [330, 0.6], [520, 0.75], [700, 0.55], [950, 0.7]]) tree(g, far(x, 0.2), -4, k);
  // ふもと（リフトの乗り場のまわり）は、木が多い
  for (const [x, k] of [[900, 0.75], [1010, 1], [1420, 0.9], [1560, 0.7]]) if (x > v.x0 - 200 && x < v.x1 + 200) tree(g, x, -10, k);
  ground(g, v, prints);
  const calm = still();
  const hop = (id) => (calm ? 0 : jump(hops[id] ?? 0));
  tracks(g);
  sprite(g, 'ouchi', box(280, 270), house, 160, -14 - hop('ouchi'), 0.88);
  const look = Math.max(-1, Math.min(1, (kx - 340) / 140));
  const d = hops.daruma ?? 9;
  daruma(g, 340, -14, 0.95, look, hop('daruma') * 1.6, d < 1 && !calm ? Math.sin(d * 9) * 0.35 * (1 - d) : 0);
  rabbit(g, 545, -14 - hop('usagi') * 2.2, 0.95, kx < 545);
  const s = hops.momi;
  tree(g, 800, -12, 1.3, s < 0.6 && !calm ? Math.sin(s * 40) * 0.04 * (1 - s / 0.6) : 0);
  fall(g, 800, -10, s, 1.1);
  // はこんでいる間は、つなと いすを kids.js がかく
  if (!lifting) station(g, 1270, -10);
}
/** 山のふもとの、リフトの乗り場 */
function station(g, x, y) {
  line(g, `M${x} ${y}V${y - 360}M${x - 34} ${y - 360}h68`, '#5a6470', 16);
  line(g, `M${x - 420} ${y - 80}L${x + 700} ${y - 864}`, KURO, 5);
  line(g, `M${x} ${y - 374}h0`, KURO, 30);
  chair(g, x - 130, y - 283, 0.8);
}
/** リフトのいす。(x, y) は、つなをつかむ所。下の 190 が、すわる所 */
export function chair(g, x, y, k = 1) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  line(g, 'M0 0v34L92 62V190M-92 190V62L0 34', '#5a6470', 9);
  line(g, 'M-96 190H96', KIIRO, 18);
  line(g, 'M-96 190H96', KURO, 4);
  dot(g, 0, 0, 13);
  g.restore();
}
export { SHADE };
