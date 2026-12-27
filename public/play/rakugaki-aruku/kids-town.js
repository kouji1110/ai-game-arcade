/* 「えが あるくよ」の町。どれも、こどもがクレヨンでかいた絵。100で1m、地面は y=0。 */
import { INKS } from './draw.js';
import { MARKS } from './kids-logic.js';
import { random } from './random.js';

const [KURO, AKA, AO, KIIRO, MIDORI, ORENJI, MIZU] = INKS;
const PAPER = '#fcfbf6';
export const SEA = MARKS.at(-1).m * 100 - 30;

/** クレヨンで、形の中をぬる。outline を null にすると、ふちなし */
function wax(g, d, color, { edge = KURO, wide = 6, step = 8, seed = 1, slope = 0.5, box = [-220, -330, 440, 340] } = {}) {
  const p = new Path2D(d);
  const r = random(seed);
  const [x, y, w, h] = box;
  g.save();
  g.clip(p);
  g.fillStyle = PAPER; // うしろのものが、すけないように
  g.fillRect(x, y, w, h);
  g.fillStyle = color;
  g.globalAlpha = 0.62;
  g.fillRect(x, y, w, h);
  g.globalAlpha = 0.95;
  g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = step * 0.86;
  g.beginPath();
  for (let i = 0, a = x - h * slope; a < x + w; a += step, i++) {
    const [p0, p1] = [[a + r() * 4, y + h], [a + h * slope + r() * 4, y]];
    for (const q of i % 2 ? [p1, p0] : [p0, p1]) g.lineTo(q[0], q[1]);
  }
  g.stroke();
  g.restore();
  if (edge) line(g, d, edge, wide);
}
function line(g, d, color = KURO, wide = 6) {
  g.strokeStyle = color;
  g.lineWidth = wide;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(new Path2D(d));
}
const dot = (g, x, y, r, color = KURO) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const face = (g, x, y, k = 1) => {
  dot(g, x - 15 * k, y, 5 * k);
  dot(g, x + 15 * k, y, 5 * k);
  line(g, `M${x - 13 * k} ${y + 14 * k}q${13 * k} ${15 * k} ${26 * k} 0`, KURO, 5 * k);
};
const ball = (x, y, r, q = r) => `M${x + r} ${y}A${r} ${q} 0 1 1 ${x - r} ${y}A${r} ${q} 0 1 1 ${x + r} ${y}`;

const DRAW = {
  hana(g) {
    for (const [x, h, c, s] of [[-58, 78, KIIRO, 1], [0, 128, AKA, 2], [60, 88, '#ee93b0', 3]]) {
      line(g, `M${x} 0q-6 ${-h / 2} 0 ${-h}`, MIDORI, 9);
      wax(g, `M${x} ${-h * 0.2}q30 -34 38 -6q-14 20 -38 6`, MIDORI, { seed: s, wide: 5 });
      const k = h / 100;
      for (let i = 0; i < 6; i++) wax(g, ball(x + 25 * k * Math.cos(i * 1.047), -h + 25 * k * Math.sin(i * 1.047), 16 * k), c, { seed: s + i, wide: 5 });
      wax(g, ball(x, -h, 20 * k), PAPER, { wide: 5 });
      if (h > 100) face(g, x, -h - 4, 0.72);
    }
  },
  neko(g) {
    line(g, 'M58 -20q50 -4 40 -60q-4 -22 14 -28', ORENJI, 18);
    wax(g, 'M-50 0q-14 -70 20 -92h60q34 22 20 92Z', ORENJI, { seed: 4 });
    wax(g, 'M-62 -128L-66 -196L-30 -170Q0 -180 30 -170L66 -196L62 -128Q56 -84 0 -84Q-56 -84 -62 -128Z', ORENJI, { seed: 5 });
    for (const x of [-14, 0, 14]) line(g, `M${x} -170v18`, '#80502f', 6);
    face(g, 0, -132, 1.25);
    line(g, 'M-34 -118l-52 -8M-34 -110l-50 8M34 -118l52 -8M34 -110l50 8', KURO, 4);
    line(g, 'M-18 0v-30M18 0v-30', KURO, 5);
  },
  posuto(g) {
    wax(g, 'M-34 0h68v-26h-68Z', '#8d8d8d', { seed: 6 });
    wax(g, 'M-50 -26V-176Q-50 -214 0 -214Q50 -214 50 -176V-26Z', AKA, { seed: 7 });
    line(g, 'M-58 -176h116', KURO, 9);
    wax(g, 'M-32 -156h64v16h-64Z', KURO, { edge: null });
    line(g, 'M-20 -112h40M-20 -96h40M0 -96v36', '#fff', 9);
  },
  zou(g) {
    const c = '#86b4d6';
    line(g, 'M150 -170q34 10 26 62', c, 13);
    wax(g, 'M-60 0V-130H-10V0ZM80 0V-130H132V0Z', c, { seed: 8, box: [-260, -330, 480, 340] });
    wax(g, 'M-96 -150Q-90 -262 40 -258Q160 -252 154 -150Q148 -66 30 -66Q-90 -64 -96 -150Z', c, { seed: 9, box: [-260, -330, 480, 340] });
    wax(g, 'M-60 -210Q-64 -286 -134 -284Q-206 -278 -204 -204Q-250 -196 -238 -266Q-236 -286 -254 -284Q-272 -282 -268 -240Q-262 -150 -184 -148Q-166 -128 -124 -130Q-62 -136 -60 -210Z', c, { seed: 10, box: [-290, -330, 480, 340] });
    wax(g, 'M-88 -266Q-20 -290 -14 -214Q-16 -150 -62 -158Q-104 -190 -88 -266Z', '#a9cfe6', { seed: 11 });
    dot(g, -152, -224, 7);
    line(g, 'M-172 -182q18 14 36 2', KURO, 5);
    line(g, 'M-50 -2h1M-32 -2h1M92 -2h1M112 -2h1', PAPER, 9);
  },
  kujira(g) {
    wax(g, 'M-130 0Q-140 -110 -20 -112Q70 -112 120 -40Q150 -60 140 -104Q168 -92 172 -66Q196 -84 216 -66Q206 -26 150 -10L148 0Z', AO, { seed: 12, box: [-240, -330, 480, 340] });
    wax(g, 'M-128 -20Q-60 -44 40 0H-130Z', PAPER, { edge: null, seed: 3 });
    dot(g, -78, -62, 7);
    line(g, 'M-124 -40q26 14 44 -2', KURO, 5);
    line(g, 'M-20 -122v-46M-20 -168q-34 -26 -46 8M-20 -168q34 -26 46 8', MIZU, 9);
  },
  ie(g) {
    wax(g, 'M-90 0V-120H90V0Z', '#f6dfb0', { seed: 13 });
    wax(g, 'M-116 -116L0 -218L116 -116Z', AO, { seed: 14 });
    wax(g, 'M-20 0V-70H24V0Z', '#80502f', { seed: 15 });
    wax(g, 'M-72 -58h36v-36h-36ZM42 -58h36v-36h-36Z', KIIRO, { seed: 16, wide: 5 });
  },
  ki(g) {
    wax(g, 'M-14 0V-90H14V0Z', '#80502f', { seed: 17 });
    wax(g, 'M-6 -86Q-76 -76 -70 -134Q-96 -190 -36 -204Q0 -250 42 -204Q92 -190 72 -136Q80 -80 -6 -86Z', MIDORI, { seed: 18 });
    for (const [x, y] of [[-34, -150], [22, -118], [32, -176], [-10, -196]]) dot(g, x, y, 11, AKA);
  },
  kumo(g) {
    wax(g, 'M-86 0Q-130 -6 -112 -44Q-92 -70 -62 -56Q-40 -104 8 -82Q44 -108 66 -62Q118 -66 112 -22Q104 6 76 0Z', '#cfe6f0', { edge: '#8fbfd4', seed: 19 });
  },
  hi(g) {
    for (let i = 0; i < 12; i++) line(g, `M${74 * Math.cos(i * 0.5236)} ${74 * Math.sin(i * 0.5236)}L${(i % 2 ? 100 : 116) * Math.cos(i * 0.5236)} ${(i % 2 ? 100 : 116) * Math.sin(i * 0.5236)}`, ORENJI, 11);
    wax(g, ball(0, 0, 60), AKA, { seed: 20, edge: null, box: [-70, -70, 140, 140] });
    face(g, 0, -8, 1.1);
  },
};
/** 紙のざらざら: クレヨンがのらなかった所 */
function grain(c, g, seed) {
  const r = random(seed);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  for (let i = 0; i < (c.width * c.height) / 90; i++) {
    g.globalAlpha = 0.12 + r() * 0.3;
    g.fillRect(r() * c.width, r() * c.height, 1 + r() * 2.2, 1 + r() * 1.6);
  }
}
const kept = {};
/** 1つずつ、はじめの1回だけかいて、あとは写す */
function thing(id) {
  if (kept[id]) return kept[id];
  const c = Object.assign(document.createElement('canvas'), { width: 1120, height: 720 });
  const g = c.getContext('2d');
  g.setTransform(2, 0, 0, 2, 600, id === 'hi' ? 360 : 690);
  DRAW[id](g);
  grain(c, g, id.length + id.charCodeAt(0));
  return (kept[id] = c);
}
export function put(g, id, x, y, k = 1, { flip = false, tilt = 0, tall = 1 } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(flip ? -k : k, k * tall);
  g.drawImage(thing(id), -300, id === 'hi' ? -180 : -345, 560, 360);
  g.restore();
}
/** 地面・すな・海の、ぬりつぶし。よこにくり返す */
function tile(color) {
  if (kept[color]) return kept[color];
  const c = Object.assign(document.createElement('canvas'), { width: 960, height: 960 });
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.globalAlpha = 0.6;
  g.fillRect(0, 0, 960, 960);
  g.globalAlpha = 0.9;
  g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 17;
  const r = random(7);
  for (let row = 0; row < 8; row++) {
    g.beginPath();
    // 左はしと右はしがつながるように、同じ高さから
    for (let i = 0; i <= 48; i++) g.lineTo(i * 20, row * 124 + (i % 2 ? 118 : -4) + (i % 48 ? r() * 14 : 0));
    g.stroke();
  }
  grain(c, g, 5);
  return (kept[color] = c);
}
function fill(g, color, x0, x1, y, h) {
  const c = tile(color);
  if (x1 <= x0) return;
  g.save();
  g.beginPath();
  g.rect(x0, y, x1 - x0, h);
  g.clip();
  for (let x = Math.floor(x0 / 480) * 480; x < x1; x += 480) for (let q = 0; q < h; q += 480) g.drawImage(c, x, y + q, 480.5, 480.5);
  g.restore();
}
const waves = (g, x0, x1, y, t, color, wide) => {
  g.strokeStyle = color;
  g.lineWidth = wide;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (let x = x0; x <= x1; x += 14) g.lineTo(x, y + Math.sin(x / 26 + t * 2.4) * 7);
  g.stroke();
};
export const jump = (t) => (t > 0 && t < 1.2 ? Math.abs(Math.sin(t * 7.85)) * 34 * (1 - t / 1.2) : 0);

/**
 * 町ぜんぶ。g は、y=0 が地面、1で1cm になるようにしておく。v: { x0, x1, top, foot }、hops: もの → 通ってからの秒
 * front は、海のように手前にかぶさるもの（歩く子のあとで呼ぶ）。
 */
export function town(g, v, t, hops = {}, whaleAway = false) {
  g.fillStyle = PAPER;
  g.fillRect(v.x0, v.top, v.x1 - v.x0, v.foot - v.top);
  const wide = v.x1 - v.x0;
  const far = (x, p) => x + (v.x0 + wide * 0.4) * p;
  for (const [x, y, k] of [[-200, -430, 0.8], [330, -500, 1], [760, -410, 0.8], [1200, -480, 0.9]]) put(g, 'kumo', far(x, 0.35) + Math.sin(t * 0.3 + x) * 12, y, k);
  put(g, 'hi', v.x0 + wide * 0.82, Math.max(v.top + 200, -520), 0.92, { tilt: Math.sin(t * 0.7) * 0.12 });
  for (const [id, x, k] of [['ie', -420, 0.9], ['ki', -190, 0.9], ['ki', 250, 0.72], ['ie', 480, 0.72], ['ki', 640, 0.85]]) if (x > v.x0 * 0.8 - 300) put(g, id, far(x, 0.2), -4, k);
  fill(g, '#7cc05a', v.x0, Math.min(v.x1, SEA - 120), -6, v.foot + 6);
  fill(g, '#f3cf73', Math.max(v.x0, SEA - 120), Math.min(v.x1, SEA + 4), -6, v.foot + 6);
  for (const q of MARKS) {
    if (q.id === 'umi') continue;
    const h = jump(hops[q.id] ?? 0);
    put(g, q.id, q.m * 100 + { hana: 0, neko: 20, posuto: 30, zou: 60 }[q.id], -16 - h, { hana: 0.95, neko: 0.95, posuto: 1, zou: 1 }[q.id], { tall: 1 + Math.sin(t * 3 + q.m) * 0.012 });
  }
  if (v.x1 > SEA && !whaleAway) put(g, 'kujira', SEA + 330 + Math.sin(t * 0.5) * 20, 30 + Math.sin(t * 1.4) * 8 - jump(hops.umi ?? 0), 1);
}
export function sea(g, v, t) {
  if (v.x1 < SEA) return;
  const x0 = Math.max(v.x0, SEA);
  g.save();
  g.globalAlpha = 0.94;
  fill(g, '#4d9fe0', x0, v.x1, -18, v.foot + 18);
  g.restore();
  waves(g, x0, v.x1, -18, t, '#fff', 9);
  waves(g, x0, v.x1, 34, -t, '#a9d6f2', 6);
  waves(g, x0, v.x1, 86, t + 2, '#a9d6f2', 6);
}
export { PAPER, ball, dot, face, fill, grain, line, wax };
