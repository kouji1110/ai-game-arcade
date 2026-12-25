/** 断面と、巻く前のごはんを描く。断面は logic.js が巻いたとおりの形 */
import { LONG, NORI, RICE, THINGS, pointAt, radius, roll } from './logic.js';

export const NIGHT = '#1d2420'; // のりの色
const RICE_C = '#fffdf3';
const LINE = '#2a332c';

/** 決まった順の、でたらめな数（ごはんつぶの場所。毎回同じ） */
function grains(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const COLORS = {
  kani: ['#e8432c', '#ffd9cc'], kyuri: ['#3d8a3a', '#cfe8a0'], ume: ['#c8233c', '#e8586a'], tamago: ['#ffc928', '#f0a812'],
  denbu: ['#ff9dbb', '#ffc4d6'], kanpyo: ['#a8662c', '#c98a4c'], konbu: ['#27301f', '#46543a'], mayu: ['#5a3a22', '#7d5636'], horenso: ['#2f7d3c', '#59a653'], me: ['#d99a55', '#fffaf0'], neme: ['#d99a55', '#f6d9a4'],
};
export const colorOf = (id) => COLORS[id][0];

/** ちくわの目。まん中の黒豆が（lx, ly）を見る。shut = 0 開いている、1 閉じている */
export function eye(c, r, lx = 0, ly = 0, shut = 0) {
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = '#c9813c'; c.fill();
  c.beginPath(); c.arc(0, 0, r * 0.9, 0, 7); c.fillStyle = '#f6d9a4'; c.fill();
  c.beginPath(); c.arc(0, 0, r * 0.76, 0, 7); c.fillStyle = '#ffffff'; c.fill();
  if (shut > 0.6) {
    c.beginPath(); c.arc(0, 0, r * 0.77, 0, 7); c.fillStyle = '#f6d9a4'; c.fill();
    c.beginPath(); c.arc(0, -r * 0.25, r * 0.55, 0.35, Math.PI - 0.35); c.lineWidth = r * 0.16; c.lineCap = 'round'; c.strokeStyle = LINE; c.stroke();
    return;
  }
  c.beginPath(); c.arc(lx * r * 0.26, ly * r * 0.26, r * 0.46, 0, 7); c.fillStyle = '#17120f'; c.fill();
  c.beginPath(); c.arc(lx * r * 0.26 + r * 0.16, ly * r * 0.26 - r * 0.17, r * 0.13, 0, 7); c.fillStyle = '#ffffff'; c.fill();
}

/** 具1つを、断面の形に。平たいものは、のりのカーブにそって曲がる */
function piece(c, R, q, k, o) {
  const T = THINGS[q.id];
  const [col, light] = COLORS[q.id];
  const base = NORI + RICE * 0.45;
  if (T.round) {
    const p = pointAt(R, q.s, base + T.h / 2);
    c.save();
    c.translate(p.x * k, p.y * k);
    if (q.id === 'me' || q.id === 'neme') {
      if (o.noeyes) { c.restore(); return; }
      c.rotate(-(o.a ?? 0));
      c.scale(1, -1);
      eye(c, (T.w / 2) * k, o.lx ?? 0, o.ly ?? 0, q.id === 'neme' ? 1 : o.shut ?? 0);
    } else {
      c.beginPath(); c.ellipse(0, 0, (T.w / 2) * k, (T.h / 2) * k, Math.atan2(p.y, p.x) + Math.PI / 2, 0, 7); c.fillStyle = col; c.fill();
      if (q.id === 'kyuri') {
        c.beginPath(); c.arc(0, 0, (T.w / 2) * k * 0.8, 0, 7); c.fillStyle = light; c.fill();
        c.fillStyle = '#f4fbd8';
        for (let i = 0; i < 3; i++) { c.save(); c.rotate((i * Math.PI * 2) / 3); c.beginPath(); c.ellipse(0, -T.w * k * 0.16, T.w * k * 0.07, T.w * k * 0.13, 0, 0, 7); c.fill(); c.restore(); }
      } else {
        c.beginPath(); c.arc(-T.w * k * 0.13, T.h * k * 0.14, T.w * k * 0.12, 0, 7); c.fillStyle = light; c.fill();
      }
    }
    c.restore();
    return;
  }
  const N = 14;
  const rim = (up, from, to) => Array.from({ length: N + 1 }, (_, i) => pointAt(R, q.s + from + ((to - from) * i) / N, up));
  const a = T.w / 2;
  const shape = (lo, hi, w) => {
    const low = rim(base + lo, -w, w);
    const top = rim(base + hi, w * 0.93, -w * 0.93);
    c.beginPath();
    [...low, ...top].forEach((p, i) => (i ? c.lineTo(p.x * k, p.y * k) : c.moveTo(p.x * k, p.y * k)));
    c.closePath();
  };
  c.lineJoin = 'round';
  shape(0, T.h, a - 0.05);
  c.fillStyle = c.strokeStyle = col;
  c.lineWidth = 0.1 * k;
  c.fill();
  c.stroke();
  if (q.id === 'kani') { shape(0.14, T.h - 0.02, a - 0.16); c.fillStyle = light; c.fill(); shape(0.0, 0.1, a - 0.05); c.fillStyle = col; c.fill(); }
  else if (q.id === 'tamago') {
    c.strokeStyle = light; c.lineWidth = 0.06 * k;
    for (const h of [0.24, 0.48, 0.72]) { c.beginPath(); rim(base + h, -a + 0.1, a - 0.1).forEach((p, i) => (i ? c.lineTo(p.x * k, p.y * k) : c.moveTo(p.x * k, p.y * k))); c.stroke(); }
  } else {
    const rnd = grains(q.id.length * 99 + 7);
    c.fillStyle = light;
    for (let i = 0; i < T.w * 9; i++) { const p = pointAt(R, q.s + (rnd() - 0.5) * (T.w - 0.2), base + 0.05 + rnd() * (T.h - 0.1)); c.beginPath(); c.arc(p.x * k, p.y * k, 0.045 * k, 0, 7); c.fill(); }
  }
}

/** 断面。まん中 (x, y)、k = 1cm が何px。a = 向き。o = { lx, ly 目の向き, shut まばたき, mark = 光らせる具の番号 } */
export function slice(c, R, x, y, k, a, o = {}) {
  const n = R.out.length;
  const deg = Math.PI / 180;
  c.save();
  c.translate(x, y);
  c.scale(1, -1);
  c.rotate(a);
  // いちばん外がわの1周
  const outline = (grow) => {
    c.beginPath();
    for (let i = n - 360; i < n; i++) { const r = (R.out[i] + grow) * k; c.lineTo(r * Math.cos(i * deg), r * Math.sin(i * deg)); }
    c.closePath();
  };
  outline(0.03);
  c.fillStyle = NIGHT;
  c.fill();
  outline(-0.06);
  c.fillStyle = RICE_C;
  c.fill();
  // ごはんつぶ
  c.save();
  outline(-0.1);
  c.clip();
  const rnd = grains(4242);
  const big = radius(R);
  for (let i = 0; i < big * big * 26; i++) {
    const r = big * Math.sqrt(rnd()) * k;
    const t = rnd() * 7;
    c.save();
    c.translate(r * Math.cos(t), r * Math.sin(t));
    c.rotate(rnd() * 3.2);
    c.beginPath(); c.ellipse(0, 0, 0.15 * k, 0.075 * k, 0, 0, 7);
    c.fillStyle = i % 3 ? '#ffffff' : '#f3eedb'; c.fill();
    c.lineWidth = Math.max(0.5, 0.014 * k); c.strokeStyle = '#dcd5bd'; c.stroke();
    c.restore();
  }
  c.restore();
  // のりのうずまき
  c.beginPath();
  for (let i = 0; i < n; i += 2) { const r = R.out[i] * k; c.lineTo(r * Math.cos(i * deg), r * Math.sin(i * deg)); }
  c.lineWidth = NORI * k; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = NIGHT;
  c.stroke();
  R.things.forEach((q) => piece(c, R, q, k, { ...o, a }));
  if (o.mark !== undefined && R.things[o.mark]) {
    const q = R.things[o.mark];
    const p = pointAt(R, q.s, NORI + RICE * 0.45 + THINGS[q.id].h / 2);
    c.beginPath(); c.arc(p.x * k, p.y * k, (Math.min(THINGS[q.id].w, 1.6) / 2 + 0.22) * k, 0, 7); c.lineWidth = Math.max(3, 0.1 * k); c.setLineDash([0.22 * k, 0.16 * k]); c.strokeStyle = '#d3301f'; c.stroke();
  }
  c.restore();
}
export { LONG, roll, radius };

/** 目だけ（動くので、毎コマ上から描く） */
export function eyes(c, R, x, y, k, a, o = {}) {
  c.save();
  c.translate(x, y);
  c.scale(1, -1);
  c.rotate(a);
  R.things.forEach((q) => (q.id === 'me' || q.id === 'neme') && piece(c, R, q, k, { ...o, a }));
  c.restore();
}
/** 動かない所を1枚の絵にしておく */
export function print(R, k, a, dpr, o = {}) {
  const size = Math.ceil((radius(R) + 0.35) * 2 * k);
  const cv = Object.assign(document.createElement('canvas'), { width: size * dpr, height: size * dpr });
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  slice(c, R, size / 2, size / 2, k, a, { ...o, noeyes: true });
  return { cv, size, R, k, a };
}
/** その絵と目を置く */
export function show(c, p, x, y, o = {}) {
  const z = o.zoom ?? 1;
  c.save();
  c.translate(x, y);
  c.rotate(o.spin ?? 0);
  c.scale(z * (o.flat ?? 1), z);
  c.drawImage(p.cv, -p.size / 2, -p.size / 2, p.size, p.size);
  eyes(c, p.R, 0, 0, p.k, p.a, o);
  c.restore();
}

/* ---- 巻く前 ---- */
const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

/** 巻きす。竹のすじは横むき、手前（下）から巻く */
export function mat(c, G) {
  const { x, y, w, h } = G.mat;
  c.fillStyle = '#7d9a3c';
  round(c, x, y, w, h, 8);
  c.fill();
  const n = Math.round(h / Math.max(7, G.k * 0.55));
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? '#a9c25a' : '#b9cf6c';
    round(c, x + 2, y + (h * i) / n + 1, w - 4, h / n - 1.6, 3);
    c.fill();
  }
  c.strokeStyle = '#d8432b';
  c.lineWidth = 2;
  for (const f of [0.1, 0.9]) { c.beginPath(); c.moveTo(x + w * f, y + 1); c.lineTo(x + w * f, y + h - 1); c.stroke(); }
}
/** のりとごはん。gone = 手前から巻きとった長さ（cm） */
export function bed(c, G, gone = 0) {
  const { x, w, k, y0 } = G;
  const top = y0 - (LONG + 1) * k;
  c.save();
  c.beginPath();
  c.rect(x - 9, top - 9, w + 18, (LONG + 1 - gone) * k + 9);
  c.clip();
  c.fillStyle = NIGHT;
  round(c, x - 5, top - 4, w + 10, (LONG + 1) * k + 8, 4);
  c.fill();
  c.fillStyle = RICE_C;
  round(c, x, y0 - LONG * k, w, LONG * k, 9);
  c.fill();
  c.save();
  c.clip();
  if (!G.rice) {
    // ごはんつぶは1回だけ描いて、とっておく
    const cv = Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(LONG * k) });
    const q = cv.getContext('2d');
    const rnd = grains(77);
    for (let i = 0; i < (w * LONG * k) / 120; i++) {
      q.save();
      q.translate(rnd() * w, rnd() * LONG * k);
      q.rotate(rnd() * 3.2);
      q.beginPath(); q.ellipse(0, 0, 6, 3, 0, 0, 7);
      q.fillStyle = i % 3 ? '#ffffff' : '#f3eedb'; q.fill();
      q.lineWidth = 0.7; q.strokeStyle = '#e0d9c2'; q.stroke();
      q.restore();
    }
    G.rice = cv;
  }
  c.drawImage(G.rice, x, y0 - LONG * k, w, LONG * k);
  c.restore();
  c.restore();
}
/** 具1本。a と b は左はしと右はしの場所。on = つまんでいる、name = 字を出す */
export function bar(c, G, id, a, b, o = {}) {
  const T = THINGS[id];
  const { x, w, k, y0 } = G;
  const [col, light] = COLORS[id];
  const h = T.w * k;
  const ya = y0 - a * k;
  const yb = y0 - b * k;
  const x0 = x + 7;
  const x1 = x + w - 7;
  const at = (t) => ya + (yb - ya) * t;
  c.save();
  const path = (from, to, grow = 0) => {
    c.beginPath();
    c.moveTo(x0 + grow, at(0) + h * from);
    c.lineTo(x1 - grow, at(1) + h * from);
    c.lineTo(x1 - grow, at(1) + h * to);
    c.lineTo(x0 + grow, at(0) + h * to);
    c.closePath();
  };
  c.lineJoin = 'round';
  if (o.on) { path(-0.5, 0.5); c.lineWidth = 12; c.strokeStyle = '#d3301f'; c.stroke(); }
  path(-0.5, 0.5);
  c.lineWidth = 3;
  c.fillStyle = col;
  c.strokeStyle = o.on ? '#d3301f' : NIGHT;
  c.fill();
  c.stroke();
  if (id === 'me' || id === 'neme') { path(-0.36, -0.1); c.fillStyle = '#f6d9a4'; c.fill(); }
  else if (T.round || id === 'kani') { path(-0.3, id === 'kani' ? 0.22 : -0.08); c.fillStyle = light; c.fill(); }
  else if (id === 'tamago') { c.strokeStyle = light; c.lineWidth = 2; for (const f of [-0.2, 0.1, 0.32]) { path(f, f); c.stroke(); } }
  else {
    const rnd = grains(id.length * 31);
    c.fillStyle = light;
    for (let i = 0; i < w / 7; i++) { const t = rnd(); c.beginPath(); c.arc(x0 + t * (x1 - x0), at(t) + h * (rnd() - 0.5) * 0.8, 1.8, 0, 7); c.fill(); }
  }
  // 名前
  const size = Math.max(13, Math.min(20, h * 0.8));
  c.font = `400 ${size}px 'Nori', 'Hiragino Sans', 'Noto Sans JP', sans-serif`;
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  const word = o.word ?? `${T.name}（${T.part}）`;
  c.translate((x0 + x1) / 2, at(0.5) + 1);
  c.rotate(Math.atan2(yb - ya, x1 - x0));
  c.lineWidth = 5;
  c.strokeStyle = '#fffdf3';
  c.fillStyle = NIGHT;
  c.strokeText(word, 0, 0);
  c.fillText(word, 0, 0);
  c.restore();
  // ななめに置けるときの、両はしのつまみ
  if (o.ends) for (const [q, t] of [[x0 + 9, 0], [x1 - 9, 1]]) {
    c.beginPath(); c.arc(q, at(t), 11, 0, 7); c.fillStyle = '#d3301f'; c.fill();
    c.beginPath(); c.moveTo(q - 4, at(t) - 2.500); c.lineTo(q, at(t) - 7); c.lineTo(q + 4, at(t) - 2.500); c.moveTo(q - 4, at(t) + 2.500); c.lineTo(q, at(t) + 7); c.lineTo(q + 4, at(t) + 2.500); c.lineWidth = 2; c.strokeStyle = '#ffffff'; c.stroke();
  }
}
/** 巻いているとちゅうの、のり巻き。y = 太さのまん中、r = 太さ */
export function log(c, x, y, w, r) {
  c.fillStyle = 'rgba(60,40,0,.22)';
  c.beginPath(); c.roundRect(x - 2, y - r + 7, w + 12, r * 2, r * 0.6); c.fill();
  const g = c.createLinearGradient(0, y - r, 0, y + r);
  g.addColorStop(0, '#2f3b33');
  g.addColorStop(0.28, '#46564b');
  g.addColorStop(0.5, '#1d2420');
  g.addColorStop(1, '#0f1411');
  c.fillStyle = g;
  c.beginPath(); c.roundRect(x, y - r, w, r * 2, Math.min(r * 0.5, 16)); c.fill();
}
/** 包丁。先が (x, y) */
export function knife(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#eef2f3';
  c.strokeStyle = NIGHT;
  c.lineWidth = 4;
  c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-10, 0); c.lineTo(8, 0); c.lineTo(8, -190); c.lineTo(-52, -190); c.quadraticCurveTo(-54, -60, -10, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#8a4f2a';
  c.beginPath(); c.roundRect(-26, -290, 34, 100, 9); c.fill(); c.stroke();
  c.restore();
}
