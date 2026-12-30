import { K, TURN, gap, goal, mod, usable } from './roll.js';
/* テープの絵。筒は横向き。p（cm）が上へ行くほど大きく、y = cy - R sin θ */
export const RCM = TURN / (2 * Math.PI);
export const SHINE_AT = 0.4; // 光のあたる所（θ）
const BAND = 0.15;
const LOOK = {
  clear: { base: [226, 148, 24], light: [255, 236, 176], dark: [126, 66, 8], tape: '255, 214, 118' },
  old: { base: [176, 104, 30], light: [240, 200, 130], dark: [88, 44, 10], tape: '214, 150, 66' },
  brown: { base: [196, 132, 72], light: [250, 222, 178], dark: [104, 60, 26], tape: '222, 168, 108' },
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c) => `rgb(${c.map((v) => Math.round(v)).join(' ')})`;
const noise = (i) => mod(Math.sin(i * 127.1 + 3.7) * 43758.5453, 1);
const BUBBLES = Array.from({ length: 34 }, (_, i) => ({ p: noise(i) * TURN, k: 1 + noise(i + 50) * (K - 2), w: 1 + noise(i + 90) * 5, h: 0.6 + noise(i + 140) * 1.4 }));

export function layout(w, h) {
  const R = Math.min(h * 0.33, w * 0.4, 210);
  const W = Math.min(w * 0.66, R * 1.75);
  return { w, h, R, W, rx: R * 0.2, cx: w / 2 - R * 0.02, cy: Math.max(R + 46, h * 0.43), px: R / RCM };
}
export const yOf = (g, th) => g.cy - g.R * Math.sin(th);
export const xOf = (g, c, th) => g.cx + (c / K - 0.5) * g.W - g.rx * Math.cos(th);
/** 画面の y から、筒の角度。筒の外なら null */
export const angleAt = (g, y) => (Math.abs(g.cy - y) < g.R ? Math.asin((g.cy - y) / g.R) : null);
export const colAt = (g, x, th) => ((x - g.cx + g.rx * Math.cos(th)) / g.W + 0.5) * K;
const angleOf = (p, rot) => gap(p, rot) / RCM;

let base = null;
let baseKey = '';
/** 動かないところ（筒の明るさ、すじ、横の面）は、1回だけ描いておく */
function paintBase(g, look, night, dpr) {
  const key = [g.w, g.h, look, night, dpr].join();
  if (key === baseKey) return base;
  baseKey = key;
  base = Object.assign(document.createElement('canvas'), { width: g.w * dpr, height: g.h * dpr });
  const c = base.getContext('2d');
  c.scale(dpr, dpr);
  const col = LOOK[look];
  const { cx, cy, R, W, rx } = g;
  // 机の上の影
  c.fillStyle = night ? 'rgba(4, 8, 30, 0.5)' : 'rgba(10, 24, 84, 0.42)';
  c.beginPath();
  c.ellipse(cx + 10, cy + R * 0.99, W * 0.56, R * 0.09, 0, 0, 7);
  c.fill();
  const n = 90;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI;
    const b = a + Math.PI / n + 0.012;
    const th = (a + b) / 2;
    const s = Math.exp(-(((th - SHINE_AT) / BAND) ** 2));
    let v = mix(col.dark, col.base, Math.min(1, Math.cos(th - 0.25) * 1.1 + 0.05));
    v = mix(v, col.light, s * 0.62 + 0.18 * Math.exp(-(((th + 0.95) / 0.08) ** 2)));
    if (night) v = mix(v, [16, 22, 58], 0.62 - s * 0.3);
    c.fillStyle = css(v);
    c.beginPath();
    c.moveTo(xOf(g, 0, a), yOf(g, a));
    c.lineTo(xOf(g, K, a), yOf(g, a));
    c.lineTo(xOf(g, K, b), yOf(g, b));
    c.lineTo(xOf(g, 0, b), yOf(g, b));
    c.fill();
  }
  // 横にのびた細いすじ
  for (let i = 0; i < 46; i++) {
    const k = noise(i + 200) * K;
    c.strokeStyle = noise(i + 300) > 0.5 ? `rgba(255, 246, 214, ${0.05 + noise(i + 400) * 0.13})` : `rgba(90, 40, 0, ${0.04 + noise(i + 400) * 0.1})`;
    c.lineWidth = 0.6 + noise(i + 500) * 1.6;
    c.beginPath();
    c.ellipse(xOf(g, k, Math.PI / 2), cy, rx, R, 0, Math.PI / 2, Math.PI * 1.5);
    c.stroke();
  }
  // 横の面: 巻いたテープの層、厚紙の芯、穴
  const X = xOf(g, K, Math.PI / 2);
  const oval = (r, fill, line) => {
    c.beginPath();
    c.ellipse(X, cy, rx * r, R * r, 0, 0, 7);
    if (fill) (c.fillStyle = fill), c.fill();
    if (line) (c.strokeStyle = line), c.stroke();
  };
  const dim = (v) => css(night ? mix(v, [16, 22, 58], 0.6) : v);
  oval(1, dim(mix(col.dark, col.base, 0.45)));
  c.lineWidth = 1;
  for (let i = 0; i < 9; i++) oval(0.97 - i * 0.034, '', `rgba(255, 220, 150, ${i % 2 ? 0.1 : 0.24})`);
  oval(0.67, dim([236, 222, 190]));
  oval(0.58, dim([176, 150, 108]));
  oval(0.55, night ? '#0b1233' : '#16307f');
  return base;
}

/** s = { roll, rot, strip, peel（はがれている所の角度）, dx（指の横のずれ px）, night, look, shine, glow, nail, drop } */
export function draw(ctx, g, s, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, g.w, g.h);
  ctx.drawImage(paintBase(g, s.look, s.night, dpr), 0, 0, g.w, g.h);
  const { roll, rot } = s;
  const seen = (th) => Math.min(1, (s.shine * (0.12 + 0.95 * Math.exp(-(((th - SHINE_AT) / (BAND * 1.15)) ** 2)))));
  ctx.save();
  // 泡。回っているのが分かる
  for (const b of BUBBLES) {
    const th = angleOf(b.p, rot);
    if (Math.abs(th) > 1.45) continue;
    ctx.fillStyle = `rgba(255, 250, 228, ${0.1 + 0.3 * Math.exp(-(((th - SHINE_AT) / 0.3) ** 2))})`;
    ctx.beginPath();
    ctx.ellipse(xOf(g, b.k, th), yOf(g, th), b.w, b.h * Math.max(0.3, Math.cos(th)), 0, 0, 7);
    ctx.fill();
  }
  // 1枚ぶん、うすくなっている所
  const low = Math.min(...roll.e);
  for (let k = 0; k < K; k++) {
    const more = roll.e[k] - low;
    if (more < 0.4) continue;
    ctx.fillStyle = `rgba(80, 34, 0, ${0.13 * Math.min(1, s.shine + 0.4)})`;
    const n = Math.max(2, Math.ceil(Math.min(more, TURN) / 0.6));
    ctx.beginPath();
    let on = false;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const th = angleOf(low + (Math.min(more, TURN - 0.01) * i) / n, rot);
      if (Math.abs(th) < 1.55) pts.push(th);
    }
    pts.sort((a, b) => a - b).forEach((th) => (on ? ctx.lineTo(xOf(g, k, th), yOf(g, th)) : ctx.moveTo(xOf(g, k, th), yOf(g, th)), (on = true)));
    pts.reverse().forEach((th) => ctx.lineTo(xOf(g, k + 1.04, th), yOf(g, th)));
    ctx.fill();
  }
  const line = (x0, y0, x1, y1, a, w = 1.5) => {
    ctx.lineWidth = w;
    ctx.strokeStyle = `rgba(74, 30, 0, ${a * 0.7})`;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + 1.6);
    ctx.lineTo(x1, y1 + 1.6);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 253, 240, ${a})`;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  // つめのあと
  for (const m of roll.marks) {
    const th = angleOf(m.p, rot);
    if (Math.abs(th) > 1.45) continue;
    const y = yOf(g, th);
    line(xOf(g, m.a, th), y + ((m.a * 7) % 3) - 1, xOf(g, m.b, th), y - ((m.b * 5) % 3) + 1, seen(th) * 0.62, 1.2);
  }
  // はし。段になった所は、たての線でつなぐ
  const T = s.strip;
  // 「はしを光らせる」で光るのは、goal のはしだけ
  const far = s.glow ? goal(roll) : 0;
  const lit = (k) => (s.glow && Math.abs(roll.e[k] - far) < 0.6 ? s.glow : 0);
  for (let k = 0; k < K; k++) {
    const mid = k + 0.5;
    const th = angleOf(roll.e[k], rot);
    const live = T && mid > T.a && mid < T.b;
    if (Math.abs(th) < 1.5 && !live) {
      const next = k + 1 < K && Math.abs(roll.e[k + 1] - roll.e[k]) < 0.9 && !(T && mid + 1 > T.a && mid + 1 < T.b) ? angleOf((roll.e[k + 1] + roll.e[k]) / 2, rot) : th;
      const prev = k > 0 && Math.abs(roll.e[k - 1] - roll.e[k]) < 0.9 && !(T && mid - 1 > T.a && mid - 1 < T.b) ? angleOf((roll.e[k - 1] + roll.e[k]) / 2, rot) : th;
      if (Math.abs(next) < 1.5 && Math.abs(prev) < 1.5) {
        const folded = roll.fold && k >= roll.fold[0] && k < roll.fold[1];
        const a = folded ? 1 : Math.max(seen(th), lit(k), roll.lift[k] * 0.9);
        ctx.lineCap = 'butt';
        line(xOf(g, k, prev), yOf(g, prev), xOf(g, mid, th), yOf(g, th), a);
        line(xOf(g, mid, th), yOf(g, th), xOf(g, k + 1, next), yOf(g, next), a);
        const up = folded ? 0.62 * g.px : roll.lift[k] * 0.36 * g.px;
        if (up) {
          // 折ってあるはしと、起きたはし
          ctx.fillStyle = folded ? 'rgba(255, 244, 206, 0.92)' : `rgba(255, 250, 232, ${0.35 + roll.lift[k] * 0.5})`;
          ctx.beginPath();
          ctx.moveTo(xOf(g, k, th) - 0.4, yOf(g, prev));
          ctx.lineTo(xOf(g, k + 1, th) + 0.4, yOf(g, next));
          ctx.lineTo(xOf(g, k + 1, th) + 0.4, yOf(g, next) + up * (folded ? 1 : 0.8 + noise(k) * 0.4));
          ctx.lineTo(xOf(g, k, th) - 0.4, yOf(g, prev) + up * (folded ? 1 : 0.8 + noise(k) * 0.4));
          ctx.fill();
        }
      }
    }
    if (k + 1 < K && Math.abs(roll.e[k + 1] - roll.e[k]) >= 0.9) {
      const [p0, p1] = [Math.min(roll.e[k], roll.e[k + 1]), Math.max(roll.e[k], roll.e[k + 1])];
      const far = Math.min(p1 - p0, TURN);
      const n = Math.ceil(far / 0.5);
      for (let i = 0; i < n; i++) {
        const [a, b] = [angleOf(p0 + (far * i) / n, rot), angleOf(p0 + (far * (i + 1)) / n, rot)];
        if (Math.abs(a) > 1.5 || Math.abs(b) > 1.5) continue;
        line(xOf(g, k + 1, a), yOf(g, a) - 1.6, xOf(g, k + 1, b), yOf(g, b) - 1.6, Math.max(seen(a) * 0.75, s.shine * 0.28), 1.3);
      }
    }
  }
  if (T) strip(ctx, g, s);
  if (s.nail) nail(ctx, s.nail);
  ctx.restore();
}

/** 引き出したテープ。つかえる所は明るく、細い所はくすんで見える */
function strip(ctx, g, s) {
  const t = s.strip;
  const y0 = yOf(g, s.peel);
  const n = t.cut.length;
  const len = (n - 1) * 0.1 * g.px;
  const good = usable(t) * 10;
  const every = Math.max(1, Math.floor(n / 160));
  const at = (i, side) => {
    const d = (n - 1 - i) * 0.1 * g.px;
    const lean = len > 4 ? (s.dx * d) / Math.max(len, 60) : 0;
    return [xOf(g, t.cut[i][side], s.peel) + lean, y0 + d + (s.fall ?? 0)];
  };
  const part = (from, to, fill) => {
    if (to <= from) return;
    ctx.beginPath();
    const is = [];
    for (let i = from; i < to; i += every) is.push(i);
    is.push(to);
    is.forEach((i, j) => (j ? ctx.lineTo(...at(i, 0)) : ctx.moveTo(...at(i, 0))));
    is.reverse().forEach((i) => ctx.lineTo(...at(i, 1)));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = t.worn > 0.3 ? '#ff5a4a' : 'rgba(255, 252, 236, 0.95)'; // さけそうなとき、ふちが赤くなる
    if (t.worn > 0.3) ctx.lineWidth = 4;
    for (const side of [0, 1]) {
      ctx.beginPath();
      is.forEach((i, j) => (j ? ctx.lineTo(...at(i, side)) : ctx.moveTo(...at(i, side))));
      ctx.stroke();
    }
  };
  const tape = LOOK[s.look].tape;
  const cut = Math.max(0, Math.round(n - 1 - good));
  part(0, cut, `rgba(${s.night ? '120, 104, 104' : '196, 160, 110'}, 0.62)`);
  part(cut, n - 1, `rgba(${tape}, ${s.night ? 0.72 : 0.9})`);
  // 1センチごとの目もり
  ctx.fillStyle = 'rgba(74, 30, 0, 0.75)';
  for (let c = 1; c * 10 <= good; c++) {
    const [x, y] = at(n - 1 - c * 10, 1);
    ctx.fillRect(x - (c % 5 ? 12 : 20), y, c % 5 ? 12 : 20, 1.8);
  }
  // はがれている所の白い線
  const [a, b] = [at(n - 1, 0), at(n - 1, 1)];
  ctx.strokeStyle = '#fffdf0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(a[0], y0);
  ctx.lineTo(b[0], y0);
  ctx.stroke();
}
/** マウスとキーボードのときだけ出る、赤いつめの指 */
function nail(ctx, { x, y, rub, skin = '#f2b48c', tip = '#e5352b' }) {
  ctx.save();
  ctx.translate(x, y + (rub ? 0 : 3));
  ctx.rotate(-0.16);
  ctx.beginPath();
  ctx.moveTo(-25, 1500);
  ctx.lineTo(-27, 34);
  ctx.quadraticCurveTo(-27, 8, 0, 6);
  ctx.quadraticCurveTo(27, 8, 27, 34);
  ctx.lineTo(29, 1500);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#17142b';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-18, 34);
  ctx.quadraticCurveTo(-19, 1, 0, 0);
  ctx.quadraticCurveTo(19, 1, 18, 34);
  ctx.quadraticCurveTo(0, 48, -18, 34);
  ctx.fillStyle = tip;
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ffd9cc';
  ctx.beginPath();
  ctx.moveTo(-9, 30);
  ctx.quadraticCurveTo(-10, 13, -3, 9);
  ctx.stroke();
  ctx.restore();
}
