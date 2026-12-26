/* 切り紙の参道。人ごみは紺の紙、まいごは白い紙、係は えりまきだけ むらさき。ポスター（posters/maigo-kakari.html）も同じ人を使う。 */
import { H, HATS, HOLD, LEFT, REST, SNAP, STALLS, TENT, W } from './logic.js';

export const INK = '#1b1d3d';
export const PAPER = '#fff6e2';
export const SCARF = '#a463d8';
export const HOT = '#ff3b30';
const COATS = ['#1f2247', '#272b56', '#2f3465', '#232650'];
/** 参道の色。夕方から、夜中まで。 */
export const GROUND = ['#f5b73c', '#f29a3e', '#ec8048', '#dd6a5c', '#bd5f86', '#8f66b8'];

const P = (c, col, make) => {
  c.fillStyle = col;
  c.beginPath();
  make(c);
  c.fill();
};
const oval = (c, col, x, y, a, b, r = 0) => P(c, col, (q) => q.ellipse(x, y, a, b, r, 0, 7));
const box = (c, col, x, y, w, h, r = 0) => P(c, col, (q) => q.roundRect(x, y, w, h, r));

/** 人ひとり。足もとが (0,0)、上へ 2 くらい。 step で足がうごく。 */
export function walker(c, look, step = 0, up = false, mother = false) {
  const coat = COATS[look % 4];
  const k = Math.sin(step * 4.6);
  const tall = 1 + ((look * 7) % 5) * 0.045;
  c.save();
  c.scale(1, tall);
  for (const s of [-1, 1]) box(c, INK, s * 0.17 - 0.1, -0.42 - Math.max(0, s * k) * 0.13, 0.2, 0.42, 0.07);
  // コート（白いふちは、紙の厚み）
  const body = (q) => {
    if (look % 3 === 1) q.moveTo(-0.3, -1.3), q.lineTo(0.3, -1.3), q.lineTo(0.55, -0.27), q.lineTo(-0.55, -0.27);
    else q.roundRect(-0.43, -1.34, 0.86, 1.07, [0.26, 0.26, 0.08, 0.08]);
    q.closePath();
  };
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(255,246,226,.38)';
  c.lineWidth = 0.09;
  c.beginPath();
  body(c);
  c.stroke();
  P(c, coat, body);
  if (look % 4 === 2) box(c, '#454b86', 0.1, -1.0, 0.2, 0.3, 0.04);
  if (look % 6 === 5) box(c, '#3b4076', 0.3, -0.75, 0.34, 0.38, 0.05); // かばん
  // 頭
  const y = -1.62;
  c.beginPath();
  c.ellipse(0, y, 0.34, 0.36, 0, 0, 7);
  c.stroke();
  oval(c, coat, 0, y, 0.34, 0.36);
  if (look % 5 === 1) P(c, '#4a5192', (q) => (q.ellipse(0, y - 0.08, 0.37, 0.33, 0, Math.PI, 0), q.closePath())), oval(c, '#4a5192', 0, y - 0.43, 0.11, 0.11);
  if (look % 5 === 3) oval(c, coat, 0, y - 0.42, 0.17, 0.16);
  if (look % 5 === 4) box(c, '#4a5192', -0.46, y - 0.2, 0.92, 0.1, 0.05), box(c, '#4a5192', -0.27, y - 0.45, 0.54, 0.3, 0.08);
  if (up) {
    // 0時。みんなが、空を見あげる
    oval(c, '#f3d9b8', 0, y - 0.06, 0.25, 0.25);
    for (const s of [-1, 1]) oval(c, INK, s * 0.1, y - 0.12, 0.035, 0.035);
    oval(c, INK, 0, y + 0.05, 0.05, 0.05);
  }
  if (mother) {
    box(c, SCARF, -0.37, -1.37, 0.74, 0.22, 0.1);
    box(c, SCARF, 0.08, -1.25, 0.2, 0.5, 0.06);
    oval(c, '#dcd8ea', 0, y - 0.13, 0.35, 0.26);
    oval(c, '#dcd8ea', 0, y - 0.42, 0.14, 0.13);
  }
  c.restore();
}

/** 子ども。mood: calm / cry / taut / glad */
export function child(c, kid, step = 0, mood = 'calm', face = 1) {
  if (kid.kind === 'otona') return lostMan(c, step, mood);
  const k = Math.sin(step * 5.4);
  const hat = kid.kind === 'futago' ? HATS[0] : HATS[kid.hat % HATS.length];
  for (const s of [-1, 1]) box(c, INK, s * 0.17 - 0.1, -0.3 - Math.max(0, s * k) * 0.13, 0.2, 0.3, 0.07);
  const body = (q) => (q.moveTo(-0.24, -0.92), q.lineTo(0.24, -0.92), q.lineTo(0.5, -0.2), q.lineTo(-0.5, -0.2), q.closePath());
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.17;
  c.beginPath();
  body(c);
  c.stroke();
  const y = -1.24;
  c.beginPath();
  c.ellipse(0, y, 0.46, 0.44, 0, 0, 7);
  c.stroke();
  P(c, PAPER, body);
  for (const b of [-0.68, -0.44]) oval(c, INK, 0, b, 0.045, 0.045);
  oval(c, PAPER, 0, y, 0.46, 0.44);
  const o = face * 0.07;
  // ほっぺ
  for (const s of [-1, 1]) oval(c, '#ffb9a3', s * 0.27 + o, y + 0.12, 0.09, 0.06);
  c.strokeStyle = INK;
  c.lineCap = 'round';
  c.lineWidth = 0.065;
  const doze = kid.kind === 'nemui' && mood !== 'cry' && mood !== 'glad';
  if (doze) {
    // まぶたが おちてくる。ねたら、とじる
    for (const s of [-1, 1]) {
      if (!(kid.nap > 0)) oval(c, INK, s * 0.16 + o, y + 0.05, 0.05, 0.04);
      c.beginPath();
      if (kid.nap > 0) c.arc(s * 0.16 + o, y, 0.08, 0.2, Math.PI - 0.2);
      else (c.moveTo(s * 0.16 + o - 0.09, y + 0.01), c.lineTo(s * 0.16 + o + 0.09, y + 0.01));
      c.stroke();
    }
    oval(c, INK, o, y + 0.2, 0.05, kid.nap > 0 ? 0.07 : 0.035);
  } else if (mood === 'cry' || kid.kind === 'naku') {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(s * 0.17 + o, y - 0.02, 0.08, 0.2, Math.PI - 0.2);
      c.stroke();
      oval(c, '#52b9ee', s * 0.25 + o, y + 0.17, 0.055, 0.1);
    }
    oval(c, INK, o, y + 0.22, 0.11, kid.kind === 'naku' ? 0.13 : 0.06);
  } else if (mood === 'glad') {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(s * 0.17 + o, y + 0.05, 0.08, Math.PI + 0.2, -0.2);
      c.stroke();
    }
    P(c, INK, (q) => (q.arc(o, y + 0.13, 0.12, 0, Math.PI), q.closePath()));
  } else {
    for (const s of [-1, 1]) oval(c, INK, s * 0.16 + o, y + 0.02, 0.05, mood === 'taut' ? 0.085 : 0.06);
    c.beginPath();
    if (mood === 'taut') c.arc(o, y + 0.25, 0.07, Math.PI, 0);
    else c.arc(o, y + 0.12, 0.08, 0.3, Math.PI - 0.3);
    c.stroke();
  }
  // ぼうしの色は、ひとりずつ
  P(c, hat, (q) => (q.ellipse(0, y - 0.1, 0.48, 0.4, 0, Math.PI, 0), q.closePath()));
  c.lineWidth = 0.055;
  c.beginPath();
  c.ellipse(0, y - 0.1, 0.48, 0.4, 0, Math.PI, 0);
  c.closePath();
  c.stroke();
  if (kid.kind === 'hashiru') {
    // はちまき
    box(c, HOT, -0.48, y - 0.22, 0.96, 0.13, 0.03);
    P(c, HOT, (q) => (q.moveTo(-face * 0.46, y - 0.18), q.lineTo(-face * 0.86, y - 0.32), q.lineTo(-face * 0.78, y - 0.06), q.closePath()));
  } else if (kid.kind === 'futago') {
    // おそろいの、耳がふたつの ぼうし
    for (const s of [-1, 1]) {
      oval(c, INK, s * 0.32, y - 0.46, 0.2, 0.2);
      oval(c, HATS[0], s * 0.32, y - 0.46, 0.145, 0.145);
    }
  } else if (kid.kind === 'nemui') {
    // ねるときの、長い ぼうし
    const cap = (q) => (q.moveTo(-0.4, y - 0.26), q.quadraticCurveTo(0, y - 0.86, 0.5, y - 0.62), q.lineTo(0.72, y - 0.2), q.lineTo(0.44, y - 0.36), q.lineTo(0.4, y - 0.24), q.closePath());
    c.beginPath();
    cap(c);
    c.stroke();
    P(c, hat, cap);
    oval(c, INK, 0.73, y - 0.16, 0.14, 0.14);
    oval(c, PAPER, 0.73, y - 0.16, 0.095, 0.095);
  } else {
    oval(c, PAPER, 0, y - 0.52, 0.13, 0.13);
    c.beginPath();
    c.ellipse(0, y - 0.52, 0.13, 0.13, 0, 0, 7);
    c.stroke();
  }
  if (kid.kind === 'ame') {
    c.lineWidth = 0.08;
    c.strokeStyle = INK;
    c.beginPath();
    c.moveTo(face * 0.4, -0.5);
    c.lineTo(face * 0.62, -0.95);
    c.stroke();
    oval(c, INK, face * 0.68, -1.1, 0.27, 0.27);
    oval(c, HOT, face * 0.68, -1.1, 0.21, 0.21);
    oval(c, '#ffd3c9', face * 0.62, -1.17, 0.06, 0.05);
  }
}

/** 大人も、まいごになる。 */
function lostMan(c, step, mood) {
  const k = Math.sin(step * 4);
  for (const s of [-1, 1]) box(c, INK, s * 0.21 - 0.13, -0.5 - Math.max(0, s * k) * 0.13, 0.26, 0.5, 0.07);
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.17;
  const body = (q) => q.roundRect(-0.56, -1.65, 1.12, 1.3, [0.3, 0.3, 0.08, 0.08]);
  c.beginPath();
  body(c);
  c.stroke();
  P(c, PAPER, body);
  P(c, INK, (q) => (q.moveTo(-0.13, -1.62), q.lineTo(0.13, -1.62), q.lineTo(0.09, -0.98), q.lineTo(0, -0.88), q.lineTo(-0.09, -0.98), q.closePath()));
  const y = -1.98;
  c.beginPath();
  c.ellipse(0, y, 0.4, 0.42, 0, 0, 7);
  c.stroke();
  oval(c, PAPER, 0, y, 0.4, 0.42);
  P(c, '#6b6f90', (q) => (q.ellipse(0, y - 0.14, 0.42, 0.3, 0, Math.PI, 0), q.quadraticCurveTo(0.1, y - 0.3, -0.42, y - 0.14), q.closePath()));
  c.lineWidth = 0.06;
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * 0.16, y + 0.04, 0.12, 0.1, 0, 0, 7);
    c.stroke();
    oval(c, INK, s * 0.16, y + 0.04, 0.035, 0.035);
  }
  c.beginPath();
  if (mood === 'glad') c.arc(0, y + 0.18, 0.08, 0.2, Math.PI - 0.2);
  else c.arc(0, y + 0.29, 0.08, Math.PI + 0.2, -0.2);
  c.stroke();
  if (mood === 'cry') oval(c, '#52b9ee', 0.3, y + 0.17, 0.05, 0.09);
}

/** 係。はっぴと、旗。 */
export function guide(c, step = 0, face = 1) {
  const k = Math.sin(step * 4.6);
  for (const s of [-1, 1]) box(c, INK, s * 0.19 - 0.12, -0.45 - Math.max(0, s * k) * 0.15, 0.24, 0.45, 0.07);
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.19;
  // 旗
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-face * 0.52, -0.9);
  c.lineTo(-face * 0.66, -3.15);
  c.stroke();
  const flag = (q) => (q.moveTo(-face * 0.66, -3.15), q.lineTo(face * 0.52, -2.98 + k * 0.05), q.lineTo(face * 0.44, -2.33 - k * 0.04), q.lineTo(-face * 0.62, -2.42), q.closePath());
  c.beginPath();
  flag(c);
  c.stroke();
  P(c, '#ffe14d', flag);
  c.fillStyle = INK;
  c.font = "400 0.62px 'Maigo', sans-serif";
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('迷', -face * 0.08, -2.71);
  const body = (q) => (q.moveTo(-0.38, -1.42), q.lineTo(0.38, -1.42), q.lineTo(0.62, -0.38), q.lineTo(-0.62, -0.38), q.closePath());
  c.beginPath();
  body(c);
  c.stroke();
  P(c, '#ffe14d', body);
  box(c, INK, -0.1, -1.4, 0.2, 1.0);
  box(c, PAPER, -0.045, -1.4, 0.09, 1.0);
  const y = -1.75;
  c.beginPath();
  c.ellipse(0, y, 0.38, 0.39, 0, 0, 7);
  c.stroke();
  oval(c, PAPER, 0, y, 0.38, 0.39);
  P(c, INK, (q) => (q.ellipse(0, y - 0.06, 0.4, 0.37, 0, Math.PI, 0), q.quadraticCurveTo(0, y - 0.24, -0.4, y - 0.06), q.closePath()));
  const o = face * 0.08;
  for (const s of [-1, 1]) oval(c, INK, s * 0.14 + o, y + 0.06, 0.045, 0.055);
  box(c, SCARF, -0.4, -1.5, 0.8, 0.24, 0.1);
  box(c, SCARF, -face * 0.28 - 0.11, -1.4, 0.22, 0.55, 0.06);
}

/** たき火と、大だいこ。 */
function post(c, o, flow, t, drum) {
  if (flow === 'drum') {
    const r = o.r * (1 + drum * 0.06 * Math.abs(Math.sin(t * 18)));
    box(c, INK, -r * 1.05, -r * 0.5, r * 0.35, r * 1.5, 0.1);
    box(c, INK, r * 0.7, -r * 0.5, r * 0.35, r * 1.5, 0.1);
    oval(c, INK, 0, -r * 0.45, r * 1.12, r * 1.12);
    oval(c, '#c23b32', 0, -r * 0.45, r * 1.02, r * 1.02);
    oval(c, PAPER, 0, -r * 0.45, r * 0.82, r * 0.82);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(0, -r * 0.45);
      c.rotate((i * Math.PI * 2) / 3 + 0.3);
      P(c, INK, (q) => (q.arc(0, -r * 0.33, r * 0.25, 0, 7), q.moveTo(r * 0.22, -r * 0.3), q.quadraticCurveTo(r * 0.44, r * 0.05, r * 0.05, r * 0.3), q.quadraticCurveTo(r * 0.2, 0, -r * 0.05, -r * 0.1)));
      c.restore();
    }
    return;
  }
  // たき火
  const f = 1 + Math.sin(t * 11) * 0.05;
  oval(c, 'rgba(255,225,110,.32)', 0, -0.3, 2.5 * f, 2.2 * f);
  for (const s of [-1, 1]) {
    c.save();
    c.rotate(s * 0.35);
    box(c, INK, -1.05, -0.1, 2.1, 0.34, 0.14);
    c.restore();
  }
  const flame = (w, h, col) => P(c, col, (q) => (q.moveTo(-w, 0), q.quadraticCurveTo(-w * 1.2, -h * 0.5, -w * 0.2, -h * 0.62), q.quadraticCurveTo(-w * 0.1, -h * 0.85, w * 0.12, -h), q.quadraticCurveTo(w * 1.3, -h * 0.5, w, 0), q.closePath()));
  flame(0.85, 2.2 * f, HOT);
  flame(0.55, 1.45 / f, '#ffc21a');
  flame(0.28, 0.75 * f, PAPER);
}

/** 画面のどこに、どの大きさで。 */
export function frameOf(w, h, top, bottom, px) {
  const wide = w > h;
  const seenW = W - 2.3; // 両がわの屋台は少し外へはみ出す
  const s = wide ? Math.min(w / (H + 0.6), (h - top) / (seenW - 0.5)) : Math.min(w / seenW, (h - top - bottom) / (H - 1.2));
  const long = H * s;
  const cross = W * s;
  const v = wide
    ? { s, wide, x0: (w - long) / 2, y0: top + (h - top - cross) / 2 }
    : { s, wide, x0: (w - cross) / 2, y0: Math.max(top - 0.6 * s, top + (h - top - bottom - long) / 2) };
  return Object.assign(v, { w, h, px });
}
export const at = (v, x, y) => (v.wide ? [v.x0 + y * v.s, v.y0 + x * v.s] : [v.x0 + x * v.s, v.y0 + y * v.s]);
/** 画面の向き → 参道の向き */
export const turn = (v, x, y) => (v.wide ? { x: y, y: x } : { x, y });

const SHOPS = ['りんごあめ', 'たこやき', 'わたあめ', 'お面', '焼きそば', '甘酒'];
/** 動かない所は、1枚に描いておく。 */
export function street(v, n) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(v.w * v.px);
  cv.height = Math.round(v.h * v.px);
  const c = cv.getContext('2d');
  c.scale(v.px, v.px);
  const col = GROUND[n];
  c.fillStyle = col;
  c.fillRect(0, 0, v.w, v.h);
  // 屋台のうらは、暗い林
  const far = 40;
  const strip = (x0, x1, y0, y1, fill) => {
    const [a, b] = at(v, x0, y0);
    const [d, e] = at(v, x1, y1);
    c.fillStyle = fill;
    c.fillRect(Math.min(a, d), Math.min(b, e), Math.abs(d - a), Math.abs(e - b));
  };
  // 石だたみ
  const q = (i) => ((Math.sin(i * 127.1 + n) * 43758.5) % 1 + 1) % 1;
  for (let y = -3; y < H + 3; y += 2) {
    for (let x = 0; x < 4; x++) {
      const shift = (Math.round(y / 2) % 2) * 1.6;
      const [a, b] = at(v, 7 + x * 2 - 1 + shift * 0.6, y);
      c.fillStyle = q(y * 9 + x) > 0.5 ? 'rgba(255,246,226,.16)' : 'rgba(255,246,226,.09)';
      c.beginPath();
      if (v.wide) c.roundRect(a, b, 1.86 * v.s, 1.86 * v.s, 0.2 * v.s);
      else c.roundRect(a, b, 1.86 * v.s, 1.86 * v.s, 0.2 * v.s);
      c.fill();
    }
  }
  strip(-far, 1.5, -far, H + far, INK);
  strip(W - 1.5, W + far, -far, H + far, INK);
  // 拝殿への段（奥）
  for (let i = 0; i < 3; i++) strip(1.5, W - 1.5, -far, 0.9 - i * 0.75, ['rgba(27,29,61,.22)', 'rgba(27,29,61,.4)', INK][i]);
  // 屋台
  STALLS.forEach((st, i) => {
    const [x, y] = at(v, st.side < 0 ? 0.55 : W - 0.55, st.y);
    const long = 4.6 * v.s;
    const deep = 2.7 * v.s;
    c.save();
    c.translate(x, y);
    // 屋根は、道のほうへ ひさしを出す
    const out = st.side < 0 ? 1 : -1;
    const stripes = 6;
    const w = v.wide ? long : deep;
    const h = v.wide ? deep : long;
    c.fillStyle = PAPER;
    c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = [HOT, '#2b8f86', '#e2688c', '#3f58b5', '#d9822b', '#7a4fae'][i];
    for (let k = 0; k < stripes; k += 2) {
      if (v.wide) c.fillRect(-w / 2 + (k * w) / stripes, -h / 2, w / stripes, h);
      else c.fillRect(-w / 2, -h / 2 + (k * h) / stripes, w, h / stripes);
    }
    for (let k = 0; k < stripes; k++) {
      c.fillStyle = k % 2 ? PAPER : [HOT, '#2b8f86', '#e2688c', '#3f58b5', '#d9822b', '#7a4fae'][i];
      c.beginPath();
      if (v.wide) c.arc(-w / 2 + ((k + 0.5) * w) / stripes, (out * h) / 2, w / stripes / 2, 0, 7);
      else c.arc((out * w) / 2, -h / 2 + ((k + 0.5) * h) / stripes, h / stripes / 2, 0, 7);
      c.fill();
    }
    // 名まえ
    const name = [...SHOPS[i]];
    const size = Math.min(v.s * (v.wide ? 0.92 : 0.66), (long * 0.86) / name.length);
    const tag = size * 1.3;
    c.fillStyle = INK;
    c.beginPath();
    const inner = v.wide ? 0 : out * 0.92 * v.s;
    if (v.wide) c.roundRect((-name.length * size) / 2 - size * 0.25, (out * h) / 2 - out * tag * 0.62 - tag / 2, name.length * size + size * 0.5, tag, size * 0.3);
    else c.roundRect(inner - tag / 2, (-name.length * size) / 2 - size * 0.25, tag, name.length * size + size * 0.5, size * 0.3);
    c.fill();
    c.fillStyle = '#ffe14d';
    c.font = `400 ${size}px 'Maigo', sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    name.forEach((ch, k) => {
      const d = (k - (name.length - 1) / 2) * size;
      if (v.wide) c.fillText(ch, d, (out * h) / 2 - out * tag * 0.62 + size * 0.04);
      else if (ch === 'ー') {
        c.save();
        c.translate(inner, d);
        c.rotate(Math.PI / 2);
        c.fillText(ch, 0, 0);
        c.restore();
      } else c.fillText(ch, inner, d + size * 0.04);
    });
    c.restore();
  });
  // ちょうちん
  for (let i = 0; i < 16; i++) {
    for (const s of [0, 1]) {
      const [x, y] = at(v, s ? W - 1.75 : 1.75, i * 2.1 + 0.4);
      if (STALLS.some((st) => Math.abs(st.y - (i * 2.1 + 0.4)) < 2.7)) continue;
      const r = v.s * 0.42;
      oval(c, INK, x, y, r * 1.02, r * 1.2);
      oval(c, '#ffe14d', x, y, r * 0.8, r);
    }
  }
  return cv;
}

function tent(c, v, home, t) {
  const [x, y] = at(v, TENT.x, TENT.y);
  const s = v.s;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  // 着く所
  c.strokeStyle = PAPER;
  c.lineWidth = 0.13;
  c.setLineDash([0.5, 0.36]);
  c.lineDashOffset = -t * 0.5;
  c.beginPath();
  c.arc(0, 0, TENT.r, 0, 7);
  c.stroke();
  c.setLineDash([]);
  box(c, INK, -1.75, -1.35, 0.17, 1.9);
  box(c, INK, 1.58, -1.35, 0.17, 1.9);
  box(c, '#fff', -1.6, -1.3, 3.2, 1.3);
  // 中で待っている子の、ぼうし
  for (let i = 0; i < Math.min(home, 14); i++) {
    const row = i < 7 ? 0 : 1;
    oval(c, INK, -1.26 + (i % 7) * 0.42, -0.32 - row * 0.4, 0.25, 0.25);
    oval(c, HATS[i % 6], -1.26 + (i % 7) * 0.42, -0.32 - row * 0.4, 0.18, 0.18);
  }
  box(c, INK, -1.9, -0.12, 3.8, 0.62, 0.08);
  box(c, PAPER, -1.8, -0.04, 3.6, 0.45, 0.05);
  P(c, INK, (q) => (q.moveTo(-2.25, -1.12), q.lineTo(-1.45, -2.5), q.lineTo(1.45, -2.5), q.lineTo(2.25, -1.12), q.closePath()));
  P(c, '#ffe14d', (q) => (q.moveTo(-2.05, -1.22), q.lineTo(-1.37, -2.38), q.lineTo(1.37, -2.38), q.lineTo(2.05, -1.22), q.closePath()));
  c.fillStyle = INK;
  c.font = "400 0.95px 'Maigo', sans-serif";
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('まいご', 0, -1.76);
  c.restore();
}

/** 手と手。はりつめるほど、細く、赤く。 */
function arm(c, v, a, b, t, grace) {
  const [ax, ay] = at(v, a.x, a.y);
  const [bx, by] = at(v, b.x, b.y);
  const s = v.s;
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  const k = grace > 0 ? 0 : Math.max(0, Math.min(1, (d - HOLD) / (SNAP - HOLD)));
  const lift = 0.72 * s;
  const slack = Math.max(0, REST * 1.25 - d) * s * 0.35;
  const shake = k > 0.35 ? Math.sin(t * 60) * k * 0.06 * s : 0;
  const mx = (ax + bx) / 2 + shake;
  const my = (ay + by) / 2 - lift + slack - shake;
  const draw = (w, col) => {
    c.strokeStyle = col;
    c.lineWidth = w * s;
    c.beginPath();
    c.moveTo(ax, ay - lift);
    c.quadraticCurveTo(mx, my, bx, by - lift);
    c.stroke();
  };
  c.lineCap = 'round';
  const w = 0.24 - k * 0.1;
  draw(w + 0.15, INK);
  draw(w, k > 0.3 ? HOT : PAPER);
  c.fillStyle = k > 0.3 ? HOT : PAPER;
  c.beginPath();
  c.arc(mx, my, (w * 0.9 + 0.02) * s, 0, 7);
  c.fill();
  if (k > 0.45) {
    // もうすぐ はなれる
    const r = s * (0.62 + 0.14 * Math.sin(t * 22));
    oval(c, INK, mx, my - s * 1.1, r * 1.2, r * 1.2);
    oval(c, HOT, mx, my - s * 1.1, r, r);
    box(c, '#fff', mx - r * 0.13, my - s * 1.1 - r * 0.6, r * 0.26, r * 0.72, r * 0.1);
    oval(c, '#fff', mx, my - s * 1.1 + r * 0.42, r * 0.16, r * 0.16);
  }
  return k;
}

/** 1こま。 */
export function paint(c, g, v, back, t) {
  const px = v.px;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(back, 0, 0);
  c.setTransform(px, 0, 0, px, 0, 0);
  const s = v.s;
  const put = (p, fn) => {
    const [x, y] = at(v, p.x, p.y);
    c.save();
    c.translate(x, y + 0.25 * s);
    c.scale(s, s);
    fn();
    c.restore();
  };
  const loose = g.lost.flat();
  // 係の足もとには、黄色い輪
  const [yx, yy] = at(v, g.you.x, g.you.y);
  c.strokeStyle = '#ffe14d';
  c.lineWidth = Math.max(2, s * 0.14);
  c.beginPath();
  c.ellipse(yx, yy + 0.27 * s, 0.85 * s, 0.42 * s, 0, 0, 7);
  c.stroke();
  // 足もとの影と、はなれた子の輪
  for (const p of [...g.folk, ...g.line, ...g.going, ...loose, g.you]) {
    const [x, y] = at(v, p.x, p.y);
    oval(c, 'rgba(27,29,61,.22)', x, y + 0.27 * s, 0.52 * s, 0.2 * s);
  }
  for (const [k] of g.lost) {
    const [x, y] = at(v, k.x, k.y);
    const r = (0.95 + 0.28 * Math.sin(t * 5 + k.id)) * s;
    oval(c, 'rgba(255,255,255,.55)', x, y, r, r * 0.8);
  }
  const things = [
    ...g.folk.map((p) => [p, () => walker(c, p.look, p.step, g.frozen, p.mother)]),
    ...g.posts.map((o) => [o, () => post(c, o, g.st.flow, t, g.drum)]),
    ...loose.map((k) => [k, () => child(c, k, k.step, 'cry', k.face)]),
    ...g.line.map((k) => [k, () => child(c, k, k.step, k.grace <= 0 && k.pull > HOLD ? 'taut' : 'glad', k.face)]),
    ...g.going.map((k) => [k, () => child(c, k, k.step, 'glad', k.face)]),
    [{ x: TENT.x, y: TENT.y }, null],
    [g.you, () => guide(c, g.you.step, g.you.face)],
  ];
  things.sort((a, b) => (v.wide ? a[0].x - b[0].x : a[0].y - b[0].y));
  // 係と列の手前に立つ人は、うすくする。黒い人のかげで見失った
  const mine = [g.you, ...g.line].map((p) => at(v, p.x, p.y));
  const hides = (p) => {
    const [x, y] = at(v, p.x, p.y);
    return mine.some(([mx, my]) => y > my && y - my < 2.2 * s && Math.abs(x - mx) < 0.95 * s);
  };
  const folk = new Set(g.folk);
  for (const [p, fn] of things) {
    c.globalAlpha = folk.has(p) && hides(p) ? 0.3 : 1;
    fn ? put(p, fn) : tent(c, v, g.home, t);
  }
  c.globalAlpha = 1;
  let a = g.you;
  for (const k of g.line) arm(c, v, a, k, t, k.grace), (a = k);
  for (const group of g.lost) for (let i = 1; i < group.length; i++) arm(c, v, group[i - 1], group[i], t, 1);
  // 人ごみに かくれていても、泣いている子は見つかる
  for (const group of g.lost) {
    const k = group[0];
    const [x, y] = at(v, k.x, k.y);
    const z = k.torn ? 1.45 : 1;
    const h = (k.kind === 'otona' ? 3.1 : 2.4) * (k.torn ? 1.15 : 1) + Math.abs(Math.sin(t * 3 + k.id)) * 0.16;
    c.save();
    c.translate(x, Math.max(s * 3.1, y - h * s));
    c.scale(s * z, s * z);
    P(c, INK, (q) => (q.arc(0, 0, 0.62, 0, 7), q.moveTo(-0.28, 0.4), q.lineTo(0, 1.02), q.lineTo(0.28, 0.4)));
    P(c, k.torn ? HOT : '#fff', (q) => (q.arc(0, 0, 0.5, 0, 7), q.moveTo(-0.17, 0.4), q.lineTo(0, 0.8), q.lineTo(0.17, 0.4)));
    if (k.torn && group.length > 1) {
      // はなれた列は、赤い ふきだしに 人数（数字だけだと、のこり時間に見えた）
      c.fillStyle = '#fff';
      c.font = "400 0.46px 'Maigo', sans-serif";
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(`${group.length}人`, 0, 0.03);
    } else P(c, k.torn ? '#fff' : '#3aa8e6', (q) => (q.moveTo(0, -0.34), q.quadraticCurveTo(0.32, 0.05, 0.2, 0.2), q.arc(0, 0.12, 0.22, 0.3, Math.PI - 0.3), q.quadraticCurveTo(-0.32, 0.05, 0, -0.34)));
    c.restore();
  }
  if (g.frozen) {
    // 紙ふぶき
    const T = g.t - g.st.time;
    for (let i = 0; i < 70; i++) {
      const x = ((i * 137.5) % 100) / 100;
      const y = (((i * 61.8) % 100) / 100 + T * 0.09 * (1 + (i % 3) * 0.3)) % 1;
      c.save();
      c.translate(x * v.w + Math.sin(T * 2 + i) * 12, y * v.h);
      c.rotate(T * 2 + i);
      c.fillStyle = [PAPER, '#ffe14d', '#ff9db8', '#ffffff'][i % 4];
      c.fillRect(-4, -2.5 * Math.cos(T * 4 + i), 8, 5 * Math.cos(T * 4 + i));
      c.restore();
    }
  }
}

/** 着いた子ぜんぶが、手をつないだ紙の輪かざり。終わりの画面と、送る絵。 */
export function garland(c, list, x, y, w, size, most = 99) {
  const each = size * 1.3;
  const row = Math.max(1, Math.floor(w / each));
  const shown = list.slice(0, most);
  const rows = Math.ceil(shown.length / row);
  shown.forEach((k, i) => {
    const r = Math.floor(i / row);
    const n = Math.min(row, shown.length - r * row);
    const cx = x + w / 2 + ((i % row) - (n - 1) / 2) * each;
    const cy = y + (r + 1) * size * 2.15 + Math.sin((i % row) * 1.3) * size * 0.07;
    if ((i % row) + 1 < n) {
      for (const [lw, col] of [[0.32, INK], [0.17, PAPER]]) {
        c.strokeStyle = col;
        c.lineWidth = lw * size;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(cx + size * 0.3, cy - size * 0.72);
        c.quadraticCurveTo(cx + each / 2, cy - size * 0.5, cx + each - size * 0.3, cy - size * 0.72);
        c.stroke();
      }
    }
  });
  shown.forEach((k, i) => {
    const r = Math.floor(i / row);
    const n = Math.min(row, shown.length - r * row);
    c.save();
    c.translate(x + w / 2 + ((i % row) - (n - 1) / 2) * each, y + (r + 1) * size * 2.15 + Math.sin((i % row) * 1.3) * size * 0.07);
    const z = k.kind === 'otona' ? 0.82 : 1;
    c.scale(size * z, size * z);
    child(c, k, 0, 'glad', i % 2 ? 1 : -1);
    c.restore();
  });
  return rows * size * 2.15;
}
export { LEFT };
