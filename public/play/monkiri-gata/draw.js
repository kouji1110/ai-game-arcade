import { RES, apex, edge, folded } from './logic.js';

/*
 * 紙の絵。扇のマスクから、たたんだ紙と、開いた紋を作る。白い紙と、机の紅の2色だけ。
 */
export const RED = '#c4122f';
export const INK = '#2b060d';
export const PAPER = '#fffdf8';

const soft = (v) => (v <= 0.34 ? 0 : v >= 0.66 ? 1 : ((v - 0.34) / 0.32) ** 2 * (3 - 2 * ((v - 0.34) / 0.32)));
/** ふちがぎざぎざにならないように、マスクをすこしぼかしておく */
function blurred(p) {
  const { w, h, m } = p;
  let a = m;
  for (let n = 0; n < 2; n++) {
    const b = new Float32Array(w * h);
    for (let y = 1; y < h - 1; y++)
      for (let i = y * w + 1; i < y * w + w - 1; i++) b[i] = (a[i] * 4 + (a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) * 2 + a[i - w - 1] + a[i - w + 1] + a[i + w - 1] + a[i + w + 1]) / 16;
    a = b;
  }
  return a;
}
function sampler(p) {
  const a = blurred(p);
  return (x, y) => {
    const u = x * RES + p.ox;
    const v = y * RES + p.oy;
    const i = Math.floor(u);
    const j = Math.floor(v);
    if (i < 0 || j < 0 || i >= p.w - 1 || j >= p.h - 1) return 0;
    const [f, g] = [u - i, v - j];
    const k = j * p.w + i;
    return soft((a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + p.w] * (1 - f) + a[k + p.w + 1] * f) * g);
  };
}
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** たたんだ扇の1枚。R = 紙の半径（画素）。中心は (R, R)、折り目 θ=0 が右 */
export function wedge(p, R, color = PAPER, layer) {
  const get = sampler(p);
  const cv = canvas(R * 2 + 2, R + 4);
  const g = cv.getContext('2d');
  const im = g.createImageData(cv.width, cv.height);
  const [r0, g0, b0] = rgb(color);
  const e = 1.2 / R;
  const [sn, cs] = [Math.sin(p.angle), Math.cos(p.angle)];
  for (let y = 0; y < cv.height; y++)
    for (let x = 0; x < cv.width; x++) {
      const u = (x - R) / R;
      const v = (y - 1) / R;
      if (v < -e || (p.n > 1 && u * sn - v * cs < -e)) continue;
      // 折り目のふちも、なめらかに
      let soften = Math.min(1, v * R + 0.7, p.n > 1 ? (u * sn - v * cs) * R + 0.7 : 1);
      // 1枚ずつ見るときは、その紙のふちまで
      if (layer !== undefined) soften = Math.min(soften, (edge(p, layer, Math.max(0, Math.min(p.angle, Math.atan2(v, u)))) - Math.hypot(u, v)) * R + 0.5);
      if (soften <= 0) continue;
      const a = get(u, v) * soften;
      if (!a) continue;
      const i = (y * cv.width + x) * 4;
      im.data[i] = r0;
      im.data[i + 1] = g0;
      im.data[i + 2] = b0;
      im.data[i + 3] = a * 255;
    }
  g.putImageData(im, 0, 0);
  return { cv, R };
}
/** 重ねたままの紙。先がずれていると、下の紙が1枚ずつちがうだけ はみだす。下ほど少し暗く、上の紙の影が落ちる */
export function stack(p, R, color = PAPER) {
  if (!p.off) return wedge(p, R, color);
  const cv = canvas(R * 2 + 2, R + 4);
  const g = cv.getContext('2d');
  const top = rgb(color);
  const under = [198, 168, 158];
  const last = 2 * p.n - 1;
  for (let k = last; k >= 0; k--) {
    // 一番上の紙のほかは、少しずつ濃く
    const f = k ? 0.3 + (0.7 * k) / last : 0;
    const mix = top.map((v, i) => Math.round(v + (under[i] - v) * f));
    g.shadowColor = 'rgba(70,10,20,.45)';
    g.shadowBlur = R / 90;
    g.drawImage(wedge(p, R, `#${mix.map((v) => v.toString(16).padStart(2, '0')).join('')}`, k).cv, 0, 0);
  }
  return { cv, R };
}
/** 開いた紋。S = 1辺（画素）。crease で、折り目のでこぼこ。turn は、開いた向き */
export function opened(p, S, { color = PAPER, crease = 0.07, turn = 0 } = {}) {
  const get = sampler(p);
  const cv = canvas(S, S);
  const g = cv.getContext('2d');
  const im = g.createImageData(S, S);
  const C = rgb(color);
  const R = S / 2 - 1;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5 - S / 2) / R;
      const v = (y + 0.5 - S / 2) / R;
      const out = Math.hypot(u, v);
      if (out > 1.01) continue;
      const { r, q, back } = folded(p, u, v, turn);
      let a = get(r * Math.cos(q), r * Math.sin(q));
      // 先がずれた紙は、丸いふちがマスクの中にはないので、ここで丸くする
      if (p.off) a *= Math.max(0, Math.min(1, (1 - out) * R + 0.5));
      if (!a) continue;
      const near = Math.min(q, p.angle - q) * r;
      const dark = 1 - (back ? crease : 0) - (near < 0.006 ? crease * 1.3 : 0);
      const i = (y * S + x) * 4;
      for (let k = 0; k < 3; k++) im.data[i + k] = C[k] * (k ? dark * dark : dark);
      im.data[i + 3] = a * 255;
    }
  g.putImageData(im, 0, 0);
  return cv;
}
/** 紋のりんかくだけ（重ねて見る線）。 */
export function rim(p, S, color, turn = 0, wide = 0.011) {
  const get = sampler(p);
  const cv = canvas(S, S);
  const g = cv.getContext('2d');
  const im = g.createImageData(S, S);
  const C = rgb(color);
  const R = S / 2 - 1;
  const look = (u, v) => {
    if (u * u + v * v > 1) return 0;
    const { r, q } = folded(p, u, v, turn);
    return get(r * Math.cos(q), r * Math.sin(q));
  };
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5 - S / 2) / R;
      const v = (y + 0.5 - S / 2) / R;
      const s = wide / 2;
      const n = look(u - s, v) + look(u + s, v) + look(u, v - s) + look(u, v + s);
      if (n < 0.4 || n > 3.6) continue;
      const i = (y * S + x) * 4;
      for (let k = 0; k < 3; k++) im.data[i + k] = C[k];
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return cv;
}
