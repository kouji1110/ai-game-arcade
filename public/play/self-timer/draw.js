/*
 * 絵。レンズは1つだけ: 遠さ z の物は f/z の大きさになる（at）。だから、はってきた赤ちゃんは、本当に画面いっぱいになる。
 * 人は person() が、体つき・髪・服の数から描く。直っている顔とくずれた顔は、logic.js の bad と kind だけで決まる。
 */
export const INK = '#211c2b';
export const PAPER = '#fff8ea';
export const RED = '#f2452f';
export const SUN = '#ffd02e';
const SKIN = '#ffd2a8';
const EYE = 1.25;
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function frameOf(w, h, px = 1, top = 0) {
  const f = Math.min(w * 1.02, (h - top) * 0.98);
  return { w, h, px, f, cx: w / 2, hy: top + (h - top) * (w > h ? 0.44 : 0.42) };
}
export const at = (v, x, y, z) => [v.cx + (x * v.f) / z, v.hy + ((EYE - y) * v.f) / z, v.f / z];
export const back = (v, X, Y, z) => [((X - v.cx) * z) / v.f, EYE - ((Y - v.hy) * z) / v.f];

/* ---- だれが、どんな人か ----
 * 2行目が顔。sx・sy 頭のはばと高さ、jaw あごの形、eye 目、nose 鼻、lip 口、marks しわ・そばかすなど。
 * だんご鼻（dango）は、じいちゃんの血すじ。家族の外の人には付けない。 */
const LOOKS = {
  じいちゃん: { hair: 'old', col: '#e9e4da', top: '#5b7f5e', low: '#4a4238', extra: 'vest', brow: 1,
    sx: 0.9, sy: 1.12, jaw: 'long', eye: 'line', nose: 'dango', lip: 'one', marks: 'old' },
  ばあちゃん: { hair: 'bun', col: '#dcd5e2', top: '#9a6fb0', low: '#5a4470', extra: 'kimono', brow: 0,
    sx: 0.96, sy: 0.92, jaw: 'round', eye: 'dot', nose: 'bean', lip: 'small', marks: 'smile', skin: '#ffdcc0' },
  弟: { hair: 'spike', col: '#2b2330', top: '#2f9fd0', low: '#2b3d63', extra: 'star',
    sx: 0.94, sy: 0.96, jaw: 'round', eye: 'wide', nose: 'dango', lip: 'gap', marks: 'plaster', skin: '#f3ba86' },
  いとこ: { hair: 'long', col: '#6b3a24', top: '#f4a6b5', low: '#3a3350', extra: 'scarf', two: '#f7f0df',
    sx: 0.86, sy: 1.12, jaw: 'point', eye: 'lash', nose: 'thin', lip: 'side', skin: '#ffdcc0' },
  下のいとこ: { hair: 'bob', col: '#6b3a24', top: '#f7c948', low: '#3a3350', extra: 'scarf', two: '#e8604c',
    sx: 1.02, sy: 0.92, jaw: 'round', eye: 'dot', nose: 'dango', lip: 'gap', marks: 'spots' },
  赤いおばさん: { hair: 'perm', col: '#7a3b2e', top: '#d8323c', low: '#33283b', extra: 'beads', wide: 1.18,
    sx: 1, sy: 0.94, jaw: 'wide', eye: 'lid', nose: 'dango', lip: 'red' },
  青いおばさん: { hair: 'perm', col: '#4a3a52', top: '#2f63c9', low: '#33283b', extra: 'beads', wide: 1.18,
    sx: 0.94, sy: 1.04, jaw: 'long', eye: 'happy', nose: 'dango', lip: 'red', marks: 'mole' },
  お父さん: { hair: 'short', col: '#2b2330', top: '#c98a3a', low: '#46506b', extra: 'coat', hat: '#7a4a2a',
    sx: 1, sy: 1, jaw: 'square', eye: 'dot', nose: 'dango', lip: 'wide', brow: 2, marks: 'beard', skin: '#f0b888' },
  お母さん: { hair: 'long', col: '#2b2330', top: '#3f9a7d', low: '#33405c', extra: 'coat',
    sx: 0.9, sy: 1.02, jaw: 'point', eye: 'happy', nose: 'thin', lip: 'small', skin: '#ffdcc0' },
  赤ちゃん: { hair: 'curl', col: '#6b3a24', top: '#ffe27a',
    sx: 1.03, sy: 0.96, jaw: 'wide', eye: 'far', nose: 'dango', lip: 'tooth' },
  ねこ: {}, 犬: {}, 部長: {},
  社長: { hair: 'side', col: '#3a3038', top: '#4a4f66', low: '#343849', extra: 'tie', two: '#d8323c', wide: 1.15,
    sx: 1.06, sy: 0.98, jaw: 'square', eye: 'lid', nose: 'eagle', lip: 'one', brow: 2, skin: '#eeb48a' },
  山田さん: { hair: 'bob', col: '#2b2330', top: '#e98b2a', low: '#4a3350', extra: 'coat',
    sx: 0.98, sy: 0.96, jaw: 'round', eye: 'happy', nose: 'button', lip: 'wide' },
  田山さん: { hair: 'long', col: '#6b3a24', top: '#7c5bb5', low: '#33283b', extra: 'beads',
    sx: 0.86, sy: 1.14, jaw: 'long', eye: 'happy', nose: 'eagle', lip: 'wide', skin: '#ffdcc0' },
  先生: { hair: 'old', col: '#e9e4da', top: '#8a5a3c', low: '#4a4238', extra: 'tie', two: '#3f7a5c', specs: true, brow: 1,
    sx: 0.86, sy: 1.16, jaw: 'point', eye: 'dot', nose: 'eagle', lip: 'small', marks: 'old' },
  委員長: { hair: 'plait', col: '#2b2330', top: '#2c3e74', low: '#2c3e74', extra: 'sailor', specs: true,
    sx: 0.94, sy: 1, jaw: 'point', eye: 'dot', nose: 'button', lip: 'small' },
  花むこ: { hair: 'side', col: '#2b2330', top: '#f5f1ea', low: '#dfd8cc', extra: 'tie', two: '#c9a14a',
    sx: 0.94, sy: 1.08, jaw: 'square', eye: 'far', nose: 'thin', lip: 'wide', brow: 2, skin: '#f3ba86' },
  花よめ: { hair: 'long', col: '#6b3a24', top: '#ffffff', low: '#ffffff', extra: 'dress', veil: true,
    sx: 0.92, sy: 1, jaw: 'round', eye: 'lash', nose: 'button', lip: 'red', skin: '#ffe2ca' },
  おじさん: { hair: 'old', col: '#4a3a38', top: '#7a3f8f', low: '#3f3a44', extra: 'vest', brow: 1, wide: 1.25,
    sx: 1.1, sy: 0.96, jaw: 'wide', eye: 'line', nose: 'dango', lip: 'gap', marks: 'mustache', skin: '#eeac82' },
  わたし: { hair: 'me', col: '#2b2330', top: RED, low: '#2d3560', extra: 'strap',
    sx: 0.96, sy: 0.98, jaw: 'round', eye: 'dot', nose: 'dango', lip: 'one' },
};

/** 写真の年で着るものが変わる人は dress を持つ */
const lookOf = (p) => (p.dress ? { ...(LOOKS[p.who] ?? LOOKS['弟']), ...p.dress } : LOOKS[p.who]);

/* ---- 小さい道具 ---- */
let c = null;
const path = (fn, fill, line = 0.022) => {
  c.beginPath();
  fn();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.stroke();
  }
};
const oval = (x, y, rx, ry, fill, line, turn = 0) => path(() => c.ellipse(x, y, rx, ry, turn, 0, 7), fill, line);
const box = (x, y, w, h, r, fill, line) => path(() => c.roundRect(x, y, w, h, r), fill, line);
/** 腕や脚: ふちのある太い線 */
function limb(pts, wide, fill) {
  for (const [w, col] of [[wide + 0.044, INK], [wide, fill]]) {
    c.beginPath();
    c.moveTo(...pts[0]);
    if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]);
    else for (const p of pts.slice(1)) c.lineTo(...p);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
}

/* ---- 頭 ---- */
const R = 0.25;
function hairBack(k) {
  const h = k.col;
  if (k.hair === 'long') path(() => (c.moveTo(-0.27, -0.02), c.bezierCurveTo(-0.33, 0.2, -0.3, 0.3, -0.27, 0.36), c.lineTo(0.27, 0.36), c.bezierCurveTo(0.3, 0.3, 0.33, 0.2, 0.27, -0.02)), h);
  if (k.hair === 'plait') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) oval(s * (0.27 + i * 0.012), 0.12 + i * 0.1, 0.062, 0.062, h);
  if (k.hair === 'bun') oval(0, -0.31, 0.12, 0.1, h);
  if (k.veil) path(() => (c.moveTo(-0.2, -0.22), c.bezierCurveTo(-0.5, 0.1, -0.5, 0.5, -0.46, 0.8), c.lineTo(0.46, 0.8), c.bezierCurveTo(0.5, 0.5, 0.5, 0.1, 0.2, -0.22)), 'rgba(255,255,255,.82)');
}
function hairFront(k, wind) {
  const h = k.col;
  switch (k.hair) {
    case 'old':
      for (const s of [-1, 1]) path(() => (c.moveTo(s * 0.2, -0.17), c.quadraticCurveTo(s * 0.34, -0.12, s * 0.28, 0.06), c.lineTo(s * 0.23, 0.02), c.closePath()), h);
      path(() => (c.moveTo(-0.05, -0.245), c.quadraticCurveTo(0.02, -0.34, 0.08, -0.235)), null, 0.02);
      break;
    case 'spike':
      path(() => {
        c.moveTo(-0.265, 0.01);
        for (const [x, y] of [[-0.31, -0.17], [-0.2, -0.17], [-0.2, -0.33], [-0.08, -0.24], [0.0, -0.37], [0.08, -0.24], [0.21, -0.32], [0.2, -0.16], [0.31, -0.15], [0.265, 0.01], [0.18, -0.1], [0.08, -0.06], [0, -0.13], [-0.1, -0.06], [-0.18, -0.11]]) c.lineTo(x, y);
        c.closePath();
      }, h);
      break;
    case 'perm':
      for (const [x, y, r] of [[-0.27, 0.02, 0.1], [0.27, 0.02, 0.1], [-0.26, -0.14, 0.12], [0.26, -0.14, 0.12], [-0.13, -0.25, 0.13], [0.13, -0.25, 0.13], [0, -0.29, 0.12]]) oval(x, y, r, r, h);
      path(() => c.ellipse(0, -0.15, 0.2, 0.12, 0, 0, 7), h, 0);
      break;
    case 'curl':
      path(() => c.arc(0.02, -0.27, 0.05, 0.6, 5.6), null, 0.03);
      break;
    case 'side':
      path(() => (c.moveTo(-0.265, 0), c.bezierCurveTo(-0.31, -0.3, 0.2, -0.38, 0.27, -0.02), c.quadraticCurveTo(0.2, -0.14, 0.1, -0.15), c.quadraticCurveTo(-0.1, -0.1, -0.2, -0.13), c.closePath()), h);
      break;
    case 'bun':
      path(() => (c.moveTo(-0.262, 0), c.bezierCurveTo(-0.3, -0.34, 0.3, -0.34, 0.262, 0), c.quadraticCurveTo(0.17, -0.2, 0, -0.2), c.quadraticCurveTo(-0.17, -0.2, -0.262, 0)), h);
      break;
    case 'me':
    case 'short':
      path(() => {
        c.moveTo(-0.265, 0.03);
        c.bezierCurveTo(-0.33, -0.34, 0.33, -0.36, 0.265, 0.03);
        c.lineTo(0.2, -0.08);
        c.lineTo(0.1, -0.12);
        c.lineTo(0.03, -0.06);
        c.lineTo(-0.08, -0.13);
        c.lineTo(-0.2, -0.07);
        c.closePath();
      }, h);
      if (k.hair === 'me') path(() => (c.moveTo(0.02, -0.25), c.quadraticCurveTo(0.03, -0.36, 0.14, -0.34)), null, 0.035);
      break;
    default: // bob, long, plait: ぱっつん
      path(() => {
        c.moveTo(-0.28, k.hair === 'bob' ? 0.14 : 0.03);
        c.bezierCurveTo(-0.34, -0.36, 0.34, -0.36, 0.28, k.hair === 'bob' ? 0.14 : 0.03);
        c.lineTo(0.215, k.hair === 'bob' ? 0.12 : 0);
        c.lineTo(0.2, -0.075);
        c.lineTo(-0.2, -0.075);
        c.lineTo(-0.215, k.hair === 'bob' ? 0.12 : 0);
        c.closePath();
      }, h);
  }
  if (wind) for (let i = -1; i < 2; i++) path(() => (c.moveTo(i * 0.09, -0.24), c.quadraticCurveTo(i * 0.09 + 0.06, -0.4, i * 0.09 + 0.17, -0.38 - i * 0.02)), null, 0.035);
}
function hatOn(col) {
  oval(0, -0.17, 0.4, 0.075, col);
  path(() => (c.moveTo(-0.23, -0.18), c.lineTo(-0.2, -0.4), c.quadraticCurveTo(0, -0.34, 0.2, -0.4), c.lineTo(0.23, -0.18), c.closePath()), col);
  path(() => (c.moveTo(-0.225, -0.2), c.lineTo(0.225, -0.2), c.lineTo(0.215, -0.26), c.lineTo(-0.215, -0.26), c.closePath()), PAPER, 0.015);
}
/* ---- 顔 ---- */
const MOUTH = '#8c2f3a';
const TONGUE = '#ff7d86';
/** あごの線。上は、髪がのる丸のまま */
const JAW = {
  round: [0.25, 0.17, 0.15, 0.255],
  wide: [0.29, 0.2, 0.19, 0.25],
  square: [0.265, 0.24, 0.17, 0.26],
  long: [0.24, 0.2, 0.13, 0.27],
  point: [0.245, 0.12, 0.075, 0.27],
};
function skull([side, low, chin, end], skin) {
  path(() => {
    c.moveTo(-0.255, -0.02);
    c.bezierCurveTo(-0.255, -0.33, 0.255, -0.33, 0.255, -0.02);
    c.bezierCurveTo(side + 0.01, low * 0.8, chin + 0.05, end, 0, end);
    c.bezierCurveTo(-chin - 0.05, end, -side - 0.01, low * 0.8, -0.255, -0.02);
    c.closePath();
  }, skin);
}
const stroke = (w, ...p) => path(() => (c.moveTo(p[0], p[1]), p.length > 4 ? c.quadraticCurveTo(p[2], p[3], p[4], p[5]) : c.lineTo(p[2], p[3])), null, w);
/** 目。白目のある人は少しだけ。黒い点の人は、点ごと動いて、走る人を追う */
function eyeOf(kind, x, q, [dx, dy]) {
  const X = x + dx * 0.022;
  const Y = dy * 0.022;
  if (kind === 'wide') {
    // まんまる。上のまぶたがない
    oval(x, -0.005, 0.056, 0.064, '#fff', 0.017);
    oval(x + dx * 0.024, dy * 0.028, 0.02, 0.022, INK, 0);
  } else if (kind === 'far') oval(X * 1.22, Y + 0.005, 0.024, 0.026, INK, 0);
  else if (kind === 'line') stroke(0.03, X - 0.05, Y + 0.012, X, Y - 0.012, X + 0.05, Y + 0.012);
  else if (kind === 'happy') (stroke(0.026, X - 0.047, Y - 0.03 - q * 0.016, X, Y - 0.062, X + 0.047, Y - 0.03 + q * 0.016), oval(X, Y - 0.002, 0.021, 0.024, INK, 0));
  else if (kind === 'lid') {
    // 重いまぶた
    path(() => (c.moveTo(x - 0.06, -0.012), c.lineTo(x + 0.06, -0.012), c.quadraticCurveTo(x + 0.052, 0.05, x, 0.05), c.quadraticCurveTo(x - 0.052, 0.05, x - 0.06, -0.012)), '#fff', 0.014);
    path(() => c.arc(x + dx * 0.024, 0.013 + dy * 0.01, 0.024, 0, 7), INK, 0);
    stroke(0.03, x - 0.066, -0.014, x + 0.066, -0.014);
    stroke(0.012, x - 0.045, -0.052, x, -0.068, x + 0.045, -0.052);
  } else if (kind === 'lash') {
    oval(X, Y, 0.024, 0.036, INK, 0);
    for (const i of [0, 1]) stroke(0.016, X + q * 0.012, Y - 0.018 + i * 0.012, X + q * 0.055, Y - 0.042 + i * 0.024);
  } else oval(X, Y, 0.027, 0.032, INK, 0);
}
function noseOf(k, dx) {
  const x = dx * 0.018;
  const dark = 'rgba(190,84,50,.55)';
  if (k.nose === 'dango') oval(x, 0.058, 0.053, 0.044, k.skin === SKIN || !k.skin ? '#ffbd8f' : '#e79a68', 0.018);
  else if (k.nose === 'bean') path(() => c.arc(x, 0.05, 0.022, 0.1, Math.PI - 0.1), null, 0.018);
  else if (k.nose === 'button') oval(x, 0.052, 0.017, 0.013, dark, 0);
  else if (k.nose === 'thin') path(() => (c.moveTo(x + 0.004, -0.01), c.lineTo(x + 0.026, 0.066), c.lineTo(x - 0.004, 0.068)), null, 0.017);
  else if (k.nose === 'eagle') path(() => (c.moveTo(x - 0.012, -0.03), c.bezierCurveTo(x + 0.05, -0.01, x + 0.062, 0.05, x + 0.034, 0.078), c.lineTo(x - 0.018, 0.07)), null, 0.02);
}
function lipOf(kind) {
  const half = (w, y, d, fill, line = 0.02) => path(() => (c.moveTo(-w, y), c.quadraticCurveTo(0, y + d, w, y), c.closePath()), fill, line);
  if (kind === 'one') stroke(0.024, -0.075, 0.13, 0, 0.19, 0.075, 0.13);
  else if (kind === 'small') stroke(0.024, -0.036, 0.14, 0, 0.172, 0.036, 0.14);
  else if (kind === 'side') stroke(0.024, -0.05, 0.16, 0.02, 0.178, 0.066, 0.132);
  else if (kind === 'red') (path(() => (c.moveTo(-0.078, 0.137), c.quadraticCurveTo(-0.03, 0.108, 0, 0.126), c.quadraticCurveTo(0.03, 0.108, 0.078, 0.137), c.quadraticCurveTo(0, 0.222, -0.078, 0.137)), '#d8323c', 0.016), half(0.05, 0.14, 0.05, '#fff', 0.01));
  else if (kind === 'wide') (half(0.112, 0.118, 0.15, '#fff', 0.02), stroke(0.01, -0.09, 0.148, 0, 0.17, 0.09, 0.148));
  else if (kind === 'gap') (half(0.088, 0.12, 0.17, MOUTH, 0.02), box(-0.05, 0.122, 0.036, 0.03, 0.006, '#fff', 0), box(0.016, 0.122, 0.036, 0.03, 0.006, '#fff', 0));
  else if (kind === 'tooth') (half(0.07, 0.125, 0.14, MOUTH, 0.02), box(-0.016, 0.127, 0.032, 0.026, 0.008, '#fff', 0));
}
function marksOf(k) {
  const fold = 'rgba(150,74,48,.6)';
  const thin = (...p) => { path(() => (c.moveTo(p[0], p[1]), c.quadraticCurveTo(p[2], p[3], p[4], p[5])), null, 0); c.lineWidth = 0.013; c.strokeStyle = fold; c.stroke(); };
  if (k.marks === 'old') { for (const y of [-0.17, -0.135]) thin(-0.075, y, 0, y - 0.018, 0.075, y); for (const q of [-1, 1]) thin(q * 0.095, 0.085, q * 0.135, 0.125, q * 0.105, 0.175); }
  if (k.marks === 'smile') for (const q of [-1, 1]) { thin(q * 0.165, -0.018, q * 0.19, -0.03, q * 0.212, -0.034); thin(q * 0.165, 0.004, q * 0.19, 0.006, q * 0.212, 0.014); thin(q * 0.08, 0.1, q * 0.11, 0.13, q * 0.09, 0.165); }
  if (k.marks === 'spots') for (const q of [-1, 1]) for (const [x, y] of [[0.115, 0.065], [0.15, 0.08], [0.17, 0.055]]) oval(q * x, y, 0.0085, 0.0085, fold, 0);
  if (k.marks === 'mole') oval(0.108, 0.135, 0.013, 0.013, INK, 0);
  if (k.marks === 'plaster') { c.save(); c.translate(-0.165, 0.09); c.rotate(-0.5); box(-0.05, -0.019, 0.1, 0.038, 0.016, '#fff0d2', 0.012); c.restore(); }
  if (k.marks === 'beard') for (let i = -4; i < 5; i++) stroke(0.011, i * 0.033, 0.214 - i * i * 0.0028, i * 0.033, 0.232 - i * i * 0.0028);
  if (k.marks === 'mustache') path(() => (c.moveTo(0, 0.098), c.quadraticCurveTo(0.07, 0.085, 0.13, 0.13), c.quadraticCurveTo(0.06, 0.14, 0, 0.122), c.quadraticCurveTo(-0.06, 0.14, -0.13, 0.13), c.quadraticCurveTo(-0.07, 0.085, 0, 0.098)), k.col, 0.012);
}
/** mood: ok / sleep / face / phone / chat / warau / gasp。look は目のむき（-1〜1） */
function head(k, mood, look, turn, t) {
  const skin = k.skin ?? SKIN;
  c.save();
  // あごの先は、どの頭でも同じ高さに（首がはなれないように）
  c.translate(0, 0.25 * (1 - k.sy));
  c.scale(k.sx, k.sy);
  hairBack(k);
  oval(-0.262, 0.03, 0.05, 0.06, skin);
  oval(0.262, 0.03, 0.05, 0.06, skin);
  skull(JAW[k.jaw], skin);
  const s = turn * 0.09;
  const eye = (x, y, r, dx, dy) => {
    oval(x, y, r, r * 1.12, '#fff', 0.017);
    path(() => c.arc(x + dx * r * 0.42, y + dy * r * 0.42, r * 0.5, 0, 7), INK, 0);
  };
  const curve = (x, y, r, up) => path(() => (up ? c.arc(x, y + r * 0.4, r, Math.PI * 1.12, Math.PI * 1.88) : c.arc(x, y - r * 0.4, r, Math.PI * 0.12, Math.PI * 0.88)), null, 0.026);
  marksOf(k);
  if (mood === 'sleep') {
    for (const q of [-1, 1]) curve(q * 0.12, 0.005, 0.052, false);
    noseOf(k, 0);
    oval(0, 0.155, 0.034 + 0.012 * Math.sin(t * 2.4), 0.038, MOUTH, 0.017);
    stroke(0.02, 0.036, 0.165, 0.055, 0.2, 0.045, 0.235);
    oval(0.045, 0.25, 0.02, 0.028, '#7fd0ee', 0.012);
  } else if (mood === 'face') {
    eye(-0.115, -0.03, 0.085, 0.95, 0.5);
    eye(0.12, 0.0, 0.05, -0.95, -0.4);
    noseOf(k, 0);
    path(() => (c.moveTo(-0.15, 0.1), c.quadraticCurveTo(0, 0.18, 0.15, 0.1), c.quadraticCurveTo(0.1, 0.2, 0, 0.2), c.quadraticCurveTo(-0.1, 0.2, -0.15, 0.1)), MOUTH, 0.02);
    path(() => (c.moveTo(-0.055, 0.16), c.lineTo(-0.05, 0.28 + 0.015 * Math.sin(t * 9)), c.arc(0, 0.28 + 0.015 * Math.sin(t * 9), 0.05, Math.PI, 0, true), c.lineTo(0.055, 0.16)), TONGUE, 0.02);
  } else if (mood === 'phone') {
    for (const q of [-1, 1]) stroke(0.026, q * 0.12 - 0.045, 0.028, q * 0.12, 0.06, q * 0.12 + 0.045, 0.028);
    noseOf(k, 0);
    stroke(0.024, -0.035, 0.165, 0.035, 0.165);
  } else if (mood === 'chat') {
    for (const q of [-1, 1]) curve(q * 0.09 + s * 1.3, -0.02, 0.052, true);
    noseOf(k, turn * 3);
    oval(s * 1.5, 0.15, 0.058, 0.03 + 0.032 * Math.abs(Math.sin(t * 8)), MOUTH, 0.02);
  } else if (mood === 'yawn') {
    for (const q of [-1, 1]) curve(q * 0.115, -0.05, 0.062, true);
    const m = 0.085 + 0.012 * Math.sin(t * 3);
    oval(0, 0.14, 0.07, m, MOUTH, 0.022);
    oval(0, 0.14 + m * 0.55, 0.045, m * 0.32, TONGUE, 0);
    c.save();
    c.translate(0, -0.035);
    noseOf(k, 0);
    c.restore();
    oval(0.2, 0.0, 0.02, 0.028, '#7fd0ee', 0.012);
  } else if (mood === 'warau') {
    for (const q of [-1, 1]) curve(q * 0.11, -0.03, 0.065, true);
    path(() => (c.moveTo(-0.14, 0.085), c.lineTo(0.14, 0.085), c.bezierCurveTo(0.13, 0.26, -0.13, 0.26, -0.14, 0.085)), MOUTH, 0.024);
    path(() => c.rect(-0.105, 0.092, 0.21, 0.03), '#fff', 0);
    oval(0, 0.19, 0.06, 0.026, TONGUE, 0);
    noseOf(k, 0);
    for (const q of [-1, 1]) oval(q * 0.205, -0.07, 0.018, 0.027, '#7fd0ee', 0.01, -q * 0.6);
  } else if (mood === 'gasp') {
    eye(-0.105, -0.01, 0.072, 0, -0.6);
    eye(0.105, -0.01, 0.072, 0, -0.6);
    noseOf(k, 0);
    oval(0, 0.165, 0.04, 0.045, MOUTH, 0.02);
  } else {
    for (const q of [-1, 1]) eyeOf(k.eye, q * 0.1, q, look);
    lipOf(k.lip);
    noseOf(k, look[0]);
  }
  if (k.brow && mood !== 'face') for (const q of [-1, 1]) for (const [w, col] of k.brow === 2 ? [[0.036, k.col]] : [[0.05, INK], [0.026, k.col]]) path(() => (c.moveTo(q * 0.05, -0.075), c.quadraticCurveTo(q * 0.1, -0.1, q * 0.155, -0.072)), null, 0), (c.lineWidth = w), (c.strokeStyle = col), c.stroke();
  if (k.specs) {
    for (const q of [-1, 1]) path(() => c.roundRect(q * 0.105 - 0.075, -0.065, 0.15, 0.13, 0.05), null, 0.02);
    stroke(0.02, -0.03, 0, 0.03, 0);
  }
  hairFront(k, mood === 'gasp' && k.hat);
  c.restore();
}

/* ---- 体 ---- */
/** 足もとが (0,0)、上が負。tall は背、sit なら いすの上。 */
function body(k, tall, sit, walk, side) {
  const w = k.wide ?? 1;
  const neck = -(tall - 2 * R - 0.02);
  const hem = sit ? -0.42 : -tall * 0.34;
  if (sit) {
    box(-0.27 * w, -0.44, 0.54 * w, 0.1, 0.03, '#a8713f');
    for (const q of [-1, 1]) limb([[q * 0.2, -0.35], [q * 0.22, 0]], 0.03, '#a8713f');
    for (const q of [-1, 1]) (limb([[q * 0.12, -0.42], [q * 0.13, -0.06]], 0.13, k.low), oval(q * 0.14, -0.025, 0.085, 0.045, INK, 0));
  } else {
    const a = walk ? Math.sin(walk) : 0;
    for (const q of [-1, 1]) {
      const dx = walk ? q * a * 0.24 : 0;
      const up = walk ? Math.max(0, q * Math.cos(walk)) * 0.13 : 0;
      limb([[q * 0.095, hem - 0.02], [q * 0.1 + dx * 0.4 + side * up * 0.6, hem * 0.5], [q * 0.105 + dx, -0.05 - up]], 0.13, k.low);
      oval(q * 0.115 + dx + side * 0.03, -0.028 - up, 0.09, 0.045, INK, 0);
    }
  }
  const flare = k.extra === 'dress' ? 0.44 : k.extra === 'coat' ? 0.27 : 0.235;
  path(() => {
    c.moveTo(-0.1, neck);
    c.quadraticCurveTo(-0.22 * w, neck + 0.02, -0.235 * w, neck + 0.14);
    c.lineTo(-flare * w, k.extra === 'dress' ? -0.02 : hem + 0.03);
    c.quadraticCurveTo(0, (k.extra === 'dress' ? -0.02 : hem + 0.03) + 0.05, flare * w, k.extra === 'dress' ? -0.02 : hem + 0.03);
    c.lineTo(0.235 * w, neck + 0.14);
    c.quadraticCurveTo(0.22 * w, neck + 0.02, 0.1, neck);
    c.closePath();
  }, k.top);
  return { neck, hem, w };
}
function wear(k, neck, hem) {
  const l = (pts, col, w) => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  if (k.extra === 'coat') { l([[0, neck + 0.06], [0, hem + 0.04]], INK, 0.018); for (let i = 0; i < 3; i++) oval(0.055, neck + 0.16 + i * 0.12, 0.018, 0.018, PAPER, 0.012); }
  if (k.extra === 'vest') { path(() => (c.moveTo(-0.09, neck), c.lineTo(0, neck + 0.2), c.lineTo(0.09, neck), c.closePath()), PAPER, 0.018); l([[0, neck + 0.2], [0, hem + 0.05]], INK, 0.018); }
  if (k.extra === 'kimono') { path(() => (c.moveTo(-0.1, neck), c.lineTo(0.02, neck + 0.2), c.lineTo(0.1, neck), c.closePath()), PAPER, 0.018); box(-0.225, neck + 0.27, 0.45, 0.13, 0.02, SUN, 0.018); }
  if (k.extra === 'tie') { path(() => (c.moveTo(-0.09, neck), c.lineTo(0, neck + 0.26), c.lineTo(0.09, neck), c.closePath()), '#fff', 0.018); path(() => (c.moveTo(-0.025, neck + 0.03), c.lineTo(0.025, neck + 0.03), c.lineTo(0.035, neck + 0.2), c.lineTo(0, neck + 0.25), c.lineTo(-0.035, neck + 0.2), c.closePath()), k.two, 0.014); }
  if (k.extra === 'scarf') { box(-0.17, neck - 0.03, 0.34, 0.12, 0.055, k.two, 0.02); box(0.04, neck + 0.05, 0.1, 0.22, 0.03, k.two, 0.02); }
  if (k.extra === 'beads') for (let i = -3; i < 4; i++) oval(i * 0.038, neck + 0.1 - i * i * 0.008, 0.024, 0.024, PAPER, 0.012);
  if (k.extra === 'sailor') path(() => (c.moveTo(-0.15, neck + 0.01), c.lineTo(0, neck + 0.18), c.lineTo(0.15, neck + 0.01), c.lineTo(0.09, neck - 0.01), c.lineTo(0, neck + 0.09), c.lineTo(-0.09, neck - 0.01), c.closePath()), PAPER, 0.018), path(() => (c.moveTo(0, neck + 0.18), c.lineTo(0.08, neck + 0.29), c.lineTo(-0.08, neck + 0.29), c.closePath()), RED, 0.018);
  if (k.extra === 'star') { oval(0, neck + 0.22, 0.1, 0.1, PAPER, 0.018); path(() => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 0.032 : 0.075; c.lineTo(Math.cos(a) * r, neck + 0.222 + Math.sin(a) * r); } c.closePath(); }, RED, 0.012); }
  if (k.extra === 'strap') { l([[-0.1, neck + 0.01], [0.12, neck + 0.3]], INK, 0.03); }
  if (k.extra === 'dress') { l([[-0.19, neck + 0.3], [0.19, neck + 0.3]], '#d9cfe0', 0.03); for (const q of [-1, 0, 1]) l([[q * 0.12, neck + 0.34], [q * 0.25, -0.08]], '#d9cfe0', 0.016); }
}
const hand = (x, y, k) => oval(x, y, 0.052, 0.052, k?.skin ?? SKIN, 0.02);

/** 1人。view: front / back / run。 */
function person(k, o, t) {
  const { tall = 1.55, sit = false, mood = 'ok', look = [0, 0], turn = 0, walk = 0, side = 0, view = 'front', hat = false, reach = false, v = false } = o;
  const bob = walk ? Math.abs(Math.cos(walk)) * 0.045 : 0;
  c.save();
  c.translate(0, -bob);
  if (walk) c.rotate(side * 0.09);
  const T = sit ? tall * 0.72 + 0.12 : tall;
  const { neck, hem, w } = body(k, T, sit, walk, side);
  if (view === 'front') wear(k, neck, hem);
  else if (k.extra === 'strap') path(() => (c.moveTo(-0.12, neck + 0.02), c.lineTo(0.16, neck + 0.32)), null, 0.03);
  const sh = 0.205 * w;
  const arm = (q, ex, ey, hx, hy) => (limb([[q * sh, neck + 0.12], [ex, ey], [hx, hy]], 0.105, k.top), hand(hx, hy, k));
  const headAt = [0, neck - R + 0.035];
  let tilt = 0;
  if (mood === 'sleep') (tilt = 0.42 + 0.05 * Math.sin(t * 2.4)), (headAt[0] = 0.09), (headAt[1] += 0.06);
  if (mood === 'chat') (tilt = turn * 0.12), (headAt[0] = turn * 0.05);
  if (mood === 'warau') {
    // 肩をゆすって笑う。動きを少なくしている人には、止めた絵
    const s = still ? 0 : Math.sin(t * 17);
    tilt = -0.14 + s * 0.05;
    headAt[1] += s * 0.022 - 0.01;
  }
  if (mood === 'phone') (tilt = 0.1), (headAt[1] += 0.035);
  // うしろになる腕
  if (walk) {
    const a = Math.sin(walk);
    arm(-1, -0.33, neck + 0.26, -0.3 - a * 0.1, neck + 0.36 + a * 0.12);
    arm(1, 0.33, neck + 0.26, 0.3 - a * 0.1, neck + 0.36 - a * 0.12);
  } else if (reach) {
    arm(-1, -0.3, neck + 0.28, -0.24, neck + 0.42);
    const pat = Math.sin(t * 22) * 0.04;
    arm(1, 0.36, neck + 0.02, 0.32 + pat, neck - 0.2);
  } else if (mood === 'ok' || mood === 'sleep') {
    if (sit) for (const q of [-1, 1]) arm(q, q * 0.3, neck + 0.28, q * 0.09, hem + 0.01);
    else {
      arm(-1, -0.27 * w, neck + 0.3, -0.235 * w, hem);
      if (!v) arm(1, 0.27 * w, neck + 0.3, 0.235 * w, hem);
    }
  } else if (mood === 'warau') (arm(-1, -0.36 * w, neck + 0.24, -0.1, neck + 0.34), arm(1, 0.36 * w, neck + 0.24, 0.1, neck + 0.34));
  else if (mood === 'yawn') (arm(-1, -0.42, neck - 0.02, -0.33, neck - 0.42), arm(1, 0.42, neck - 0.02, 0.33, neck - 0.42));
  else if (mood === 'gasp') for (const q of [-1, 1]) arm(q, q * 0.42, neck + 0.02, q * 0.31, neck - 0.32);
  c.save();
  c.translate(...headAt);
  c.rotate(tilt);
  if (view === 'back') {
    oval(-0.262, 0.03, 0.05, 0.06, k.skin ?? SKIN);
    oval(0.262, 0.03, 0.05, 0.06, k.skin ?? SKIN);
    oval(0, 0, R + 0.012, R, k.skin ?? SKIN);
    path(() => (c.ellipse(0, -0.02, 0.275, 0.262, 0, Math.PI * 0.94, Math.PI * 2.06), c.lineTo(0.2, 0.15), c.lineTo(0.1, 0.1), c.lineTo(0.02, 0.17), c.lineTo(-0.09, 0.1), c.lineTo(-0.19, 0.15), c.closePath()), k.col);
    if (['long', 'bob'].includes(k.hair)) box(-0.28, -0.06, 0.56, k.hair === 'long' ? 0.42 : 0.24, 0.1, k.col), box(-0.262, -0.12, 0.524, 0.2, 0.05, k.col, 0);
    if (k.extra === 'scarf') box(-0.19, 0.24, 0.38, 0.12, 0.055, k.two, 0.02);
    for (const q of [-1, 0, 1]) path(() => (c.moveTo(q * 0.05, -0.2), c.quadraticCurveTo(q * 0.15, -0.12, q * 0.15, 0.02)), null, 0), (c.lineWidth = 0.012), (c.strokeStyle = '#6a6078'), c.stroke();
    path(() => (c.moveTo(0.02, -0.25), c.quadraticCurveTo(0.03, -0.38, 0.14, -0.36)), null, 0.035);
  } else head(k, mood, look, turn, t);
  if (hat) hatOn(k.hat);
  c.restore();
  // 顔の前に来る手
  if (mood === 'face') for (const q of [-1, 1]) arm(q, q * 0.42, neck + 0.16, q * 0.215, headAt[1] + 0.09);
  if (mood === 'phone') {
    arm(-1, -0.3, neck + 0.25, -0.05, neck + 0.2);
    box(-0.085, neck + 0.0, 0.15, 0.25, 0.025, INK);
    arm(1, 0.3, neck + 0.25, 0.06, neck + 0.22);
  }
  if (mood === 'chat') {
    arm(-turn, -turn * 0.28, neck + 0.3, -turn * 0.235, hem);
    arm(turn, turn * 0.4, neck + 0.12, turn * (0.33 + 0.03 * Math.sin(t * 8)), neck - 0.06);
  }
  if (v && !walk && mood === 'ok') {
    arm(1, 0.44, neck + 0.16, 0.36, neck - 0.1);
    for (const q of [-1, 1]) limb([[0.36, neck - 0.12], [0.36 + q * 0.035, neck - 0.23]], 0.03, SKIN);
  }
  c.restore();
}

/* ---- 動物と赤ちゃん ---- */
function cat(side, moving, t, sleepy) {
  const f = '#f39a3d';
  c.save();
  if (moving) {
    c.scale(side, 1);
    for (const [x, p] of [[-0.17, 0], [-0.1, 2], [0.12, 3], [0.19, 1]]) limb([[x, -0.13], [x + Math.sin(t * 9 + p) * 0.05, -0.02]], 0.05, f);
    limb([[-0.22, -0.22], [-0.36, -0.28], [-0.33, -0.45 + Math.sin(t * 4) * 0.02]], 0.045, f);
    oval(0, -0.2, 0.25, 0.1, f);
    for (const x of [-0.08, 0, 0.08]) path(() => (c.moveTo(x, -0.295), c.lineTo(x, -0.23)), null, 0.022);
    c.translate(0.24, -0.29);
  } else {
    limb([[0.12, -0.05], [0.33, -0.02], [0.29, -0.17]], 0.045, f);
    path(() => (c.moveTo(-0.15, 0), c.bezierCurveTo(-0.2, -0.2, -0.1, -0.28, 0, -0.28), c.bezierCurveTo(0.1, -0.28, 0.2, -0.2, 0.15, 0), c.closePath()), f);
    oval(0, -0.09, 0.075, 0.085, PAPER, 0);
    for (const q of [-1, 1]) oval(q * 0.06, -0.015, 0.045, 0.03, PAPER, 0.016);
    c.translate(0, -0.33);
  }
  for (const q of [-1, 1]) path(() => (c.moveTo(q * 0.12, -0.04), c.lineTo(q * 0.115, -0.18), c.lineTo(q * 0.03, -0.1), c.closePath()), f, 0.018);
  oval(0, 0, 0.14, 0.115, f);
  for (const q of [-1, 1]) sleepy ? path(() => c.arc(q * 0.055, -0.01, 0.025, 0.2, 2.9), null, 0.016) : (oval(q * 0.055, -0.01, 0.028, 0.034, '#e9f27a', 0.012), path(() => c.ellipse(q * 0.055, -0.01, 0.009, 0.026, 0, 0, 7), INK, 0));
  path(() => (c.moveTo(-0.03, 0.045), c.quadraticCurveTo(-0.015, 0.065, 0, 0.045), c.quadraticCurveTo(0.015, 0.065, 0.03, 0.045)), null, 0.014);
  c.restore();
}
function dog(side, moving, t) {
  const f = '#f7ead2';
  const b = '#b5733c';
  c.save();
  if (moving) {
    c.scale(side, 1);
    for (const [x, p] of [[-0.2, 0], [-0.13, 3], [0.14, 3], [0.21, 0]]) limb([[x, -0.2], [x + Math.sin(t * 17 + p) * 0.12, -0.03]], 0.06, f);
    limb([[-0.25, -0.32], [-0.37, -0.4], [-0.32 + Math.sin(t * 20) * 0.04, -0.52]], 0.05, b);
    oval(0, -0.3, 0.28, 0.13, f);
    oval(-0.07, -0.34, 0.12, 0.08, b, 0);
    c.translate(0.29, -0.46);
  } else {
    limb([[0.13, -0.08], [0.3, -0.08], [0.3 + Math.sin(t * 18) * 0.05, -0.24]], 0.05, b);
    path(() => (c.moveTo(-0.17, 0), c.bezierCurveTo(-0.22, -0.24, -0.12, -0.36, 0, -0.36), c.bezierCurveTo(0.12, -0.36, 0.22, -0.24, 0.17, 0), c.closePath()), f);
    for (const q of [-1, 1]) oval(q * 0.07, -0.02, 0.06, 0.036, f, 0.018);
    c.translate(0, -0.43);
  }
  oval(0, 0, 0.165, 0.145, f);
  for (const q of [-1, 1]) (path(() => (c.moveTo(q * 0.1, -0.11), c.quadraticCurveTo(q * 0.26, -0.12, q * 0.21, 0.08), c.quadraticCurveTo(q * 0.14, 0.06, q * 0.1, -0.11)), b, 0.02), path(() => c.arc(q * 0.062, -0.015, 0.02, 0, 7), INK, 0));
  oval(0, 0.035, 0.033, 0.024, INK, 0);
  path(() => (c.moveTo(-0.045, 0.075), c.quadraticCurveTo(0, 0.1, 0.045, 0.075)), null, 0.016);
  path(() => (c.moveTo(-0.022, 0.09), c.lineTo(-0.02, 0.14), c.arc(0, 0.14, 0.02, Math.PI, 0, true), c.lineTo(0.022, 0.09)), '#ff7d86', 0.012);
  box(-0.1, 0.12, 0.2, 0.045, 0.02, RED, 0.016);
  c.restore();
}
function baby(k, crawl, look, t, up) {
  c.save();
  if (up) {
    // カメラにつかまって、のぞきこむ
    limb([[-0.1, -0.42], [-0.11, -0.04]], 0.13, k.top);
    limb([[0.1, -0.42], [0.11, -0.04]], 0.13, k.top);
    path(() => c.roundRect(-0.21, -0.8, 0.42, 0.46, 0.14), k.top);
    c.translate(0, -0.97 + Math.sin(t * 5) * 0.012);
    head(k, 'ok', look, 0, t);
    for (const q of [-1, 1]) oval(q * 0.3, 0.17, 0.095, 0.095, SKIN, 0.024);
    c.restore();
    return;
  }
  if (crawl) {
    // こちらを向いて はいはい
    const a = Math.sin(t * 8) * 0.05;
    for (const q of [-1, 1]) oval(q * 0.2, -0.08, 0.1, 0.08, k.top);
    oval(0, -0.2, 0.22, 0.17, k.top);
    for (const q of [-1, 1]) (limb([[q * 0.15, -0.2], [q * 0.2, -0.06 + q * a * 0.5]], 0.1, k.top), hand(q * 0.2, -0.03 + q * a * 0.5));
    c.translate(0, -0.33);
    c.scale(0.86, 0.86);
  } else {
    path(() => (c.moveTo(-0.2, 0), c.bezierCurveTo(-0.22, -0.24, -0.1, -0.3, 0, -0.3), c.bezierCurveTo(0.1, -0.3, 0.22, -0.24, 0.2, 0), c.closePath()), k.top);
    for (const q of [-1, 1]) (oval(q * 0.15, -0.03, 0.08, 0.05, k.top), hand(q * 0.18, -0.17));
    c.translate(0, -0.42);
    c.scale(0.86, 0.86);
  }
  head(k, 'ok', look, 0, t);
  c.restore();
}
function tortoise(side = 1) {
  c.save();
  c.scale(side, 1);
  for (const x of [-0.16, 0.14]) oval(x, -0.035, 0.055, 0.04, '#8fae5a', 0.016);
  oval(0.3, -0.15, 0.075, 0.062, '#8fae5a', 0.018);
  oval(0.325, -0.165, 0.012, 0.014, INK, 0);
  path(() => (c.moveTo(-0.25, -0.06), c.bezierCurveTo(-0.24, -0.34, 0.24, -0.34, 0.25, -0.06), c.closePath()), '#4f7350');
  for (const x of [-0.1, 0.02, 0.13]) path(() => (c.moveTo(x - 0.05, -0.08), c.lineTo(x, -0.23)), null, 0.014);
  c.restore();
}
function hatAlone(col, spin) {
  c.save();
  c.translate(0, -0.1);
  c.rotate(spin);
  c.translate(0, 0.17);
  hatOn(col);
  c.restore();
}

/** 柿の木。1枚めは苗、7枚めは屋根より高い */
function kaki(age) {
  const h = 0.5 + age * 0.5;
  limb([[0, 0], [0.05, -h * 0.5], [0, -h]], 0.035 + age * 0.018, '#7a5238');
  const twigs = [[0.3, -0.72], [-0.32, -0.6], [0.2, -1], [-0.2, -0.94], [0, -1.12]].slice(0, 2 + Math.min(3, age));
  for (const [x, y] of twigs) limb([[0, y * h * 0.72], [x * h * 0.5, y * h]], 0.022 + age * 0.006, '#7a5238');
  for (const [x, y] of twigs) oval(x * h * 0.5, y * h, 0.1 + age * 0.045, 0.085 + age * 0.036, '#5f8f4a', 0.022);
  for (const [i, [x, y]] of twigs.entries()) if (age > 1 && i < age - 1) oval(x * h * 0.5 + 0.05, y * h + 0.07 + age * 0.02, 0.075, 0.068, '#ff7a22', 0.018);
}

/* ---- うしろの景色 ---- */
const GROUND = { genkan: '#d9cbb0', engawa: '#b8ad86', eki: '#c5c3cf', kouen: '#c9b27a', umi: '#ead9ad', gakkou: '#c78f52', kekkon: '#a8323e', hashi: '#3b3560', hinode: '#c9a184', ima: '#b9b56a', homu: '#c9c6cf' };
const SKYC = { genkan: '#f4b63f', engawa: '#8ecbd6', eki: '#f7a98b', kouen: '#9fd8e8', umi: '#bfe3ea', gakkou: '#f1dcae', kekkon: '#e9b94c', hashi: '#1d1a3f', hinode: '#ffb48a', ima: '#e7d3a4', homu: '#a9bdf0' };
/** その場面で、上の大きな数字の色 */
export const NUMBER = { genkan: '#fff3cf', engawa: '#ffffff', eki: '#fff1e6', kouen: '#ffffff', umi: '#ffffff', gakkou: '#fff8e6', kekkon: '#fff3cf', hashi: '#ffd02e', hinode: '#fff6e0', ima: '#fff8e6', homu: '#ffffff' };
/** age: 「4年に1枚」の何枚めか。家の前の柿の木が、写真ごとに大きくなる */
export function scenery(v, bg, pad = 0, age) {
  const el = document.createElement('canvas');
  el.width = Math.ceil((v.w + pad * 2) * v.px);
  el.height = Math.ceil((v.h + pad * 2) * v.px);
  const old = c;
  c = el.getContext('2d');
  c.setTransform(v.px, 0, 0, v.px, pad * v.px, pad * v.px);
  c.lineJoin = c.lineCap = 'round';
  const W = v.w + pad;
  const Z = 6.4;
  const [, floor, s] = at(v, 0, 0, Z);
  const rect = (x, y0, w, h, fill, line = 2) => {
    const [X, Y] = at(v, x, y0 + h, Z);
    c.fillStyle = fill;
    c.fillRect(X, Y, w * s, h * s);
    if (line) (c.lineWidth = line), (c.strokeStyle = INK), c.strokeRect(X, Y, w * s, h * s);
  };
  const place = (x, y, fn, z = Z, k = 1) => {
    const [X, Y, S] = at(v, x, y, z);
    c.save();
    c.translate(X, Y);
    c.scale(S * k, S * k);
    fn();
    c.restore();
  };
  c.fillStyle = SKYC[bg];
  c.fillRect(-pad, -pad, v.w + pad * 2, v.h + pad * 2);
  if (bg === 'genkan') {
    // 家の前: 格子戸
    rect(-9, 0, 18, 3.4, '#e79a35', 0);
    for (let x = -9; x < 9; x += 0.75) rect(x, 0, 0.03, 3.4, '#cf8026', 0);
    rect(-9, 0, 18, 0.35, '#8a8577');
    rect(-1.6, 0, 3.2, 2.35, '#6b3f27');
    for (const x of [-1.45, 0.05]) {
      rect(x, 0.12, 1.4, 2.05, '#fff1d0');
      for (let i = 1; i < 6; i++) rect(x + i * 0.233, 0.12, 0.035, 2.05, '#6b3f27', 0);
      rect(x, 0.75, 1.4, 0.05, '#6b3f27', 0);
    }
    rect(-9, 2.75, 18, 0.28, '#3f4a63');
    for (let x = -9; x < 9; x += 0.42) place(x, 2.75, () => oval(0.2, 0, 0.2, 0.11, '#56637f', 0.02));
    if (age !== undefined) place(-1.95, 0, () => kaki(age));
    // 表札、ポスト、植木ばち
    rect(1.75, 1.35, 0.16, 0.5, '#fff8ea');
    place(-2.35, 1.05, () => { box(-0.24, -0.3, 0.48, 0.42, 0.06, '#f2452f', 0.03); box(-0.15, -0.2, 0.3, 0.06, 0.02, INK, 0); });
    for (const [x, k, col] of [[-2.35, 0.8, '#ff9fb0'], [2.3, 1.1, '#fff'], [2.95, 0.75, '#f7c948']]) place(x, 0, () => {
      for (const [dx, dy] of [[-0.24, -0.62], [0.22, -0.7], [0, -0.9], [-0.1, -0.55], [0.12, -0.5]]) (limb([[0, -0.3], [dx, dy]], 0.03, '#3f8a4f'), oval(dx, dy, 0.13, 0.12, col, 0.025), oval(dx, dy, 0.045, 0.04, SUN, 0.012));
      path(() => (c.moveTo(-0.27, -0.42), c.lineTo(0.27, -0.42), c.lineTo(0.2, 0), c.lineTo(-0.2, 0), c.closePath()), '#b5562f', 0.03);
    }, Z, k);
  } else if (bg === 'engawa') {
    rect(-9, 0, 18, 3.6, '#c08a4e', 0);
    for (let i = -5; i < 5; i++) {
      rect(i * 1.3, 0.55, 1.24, 2.1, '#fffaf0');
      for (const u of [0.31, 0.62, 0.93]) rect(i * 1.3 + u, 0.55, 0.02, 2.1, '#a8713f', 0);
      for (const u of [0.42, 0.84, 1.26, 1.68]) rect(i * 1.3, 0.55 + u, 1.24, 0.02, '#a8713f', 0);
    }
    rect(-9, 2.65, 18, 0.2, '#8a5530');
    rect(-9, 2.85, 18, 2, '#d9a766', 0);
    rect(-9, 0.36, 18, 0.2, '#e0ab68');
    rect(-9, 0, 18, 0.36, '#4a3a33', 0);
    for (let i = -4; i < 5; i++) rect(i * 1.9, 0, 0.14, 0.36, '#8a5530');
    place(-2.35, 3.0, () => {
      limb([[-1.4, 0.2], [-0.2, 0.1], [0.75, 0.75]], 0.1, '#6b4a35');
      limb([[-0.4, 0.12], [-0.1, 0.5], [0, 0.95]], 0.06, '#6b4a35');
      for (const [x, y] of [[0.75, 0.88], [0.35, 0.62], [0, 1.08], [-0.55, 0.42]]) (oval(x, y, 0.14, 0.125, '#ff7a22', 0.025), path(() => (c.moveTo(x - 0.07, y - 0.1), c.lineTo(x + 0.07, y - 0.1), c.lineTo(x, y - 0.03), c.closePath()), '#4d7a3a', 0.016));
    });
  } else if (bg === 'eki') {
    rect(-9, 0, 18, 3.05, '#e8604c', 0);
    for (let y = 0; y < 3; y += 0.2) for (let x = -9; x < 9; x += 0.5) rect(x + ((y * 5) % 2 ? 0.25 : 0), y, 0.48, 0.18, '#f0755f', 0);
    rect(-3.3, 2.5, 6.6, 0.62, '#2f4f7a');
    place(0, 2.62, () => { c.fillStyle = PAPER; c.font = "400 0.42px 'Rock', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('となり町駅', 0, 0); });
    for (const x of [-2.6, -0.85, 0.9]) (rect(x, 0, 1.7, 1.95, '#4a3f56'), rect(x + 0.12, 0, 0.62, 1.8, '#ffdf8a'), rect(x + 0.95, 0, 0.62, 1.8, '#ffdf8a'));
    rect(-9, 0, 18, 0.12, '#7c7788', 0);
    place(3.0, 1.75, () => { oval(0, 0, 0.42, 0.42, PAPER, 0.04); path(() => (c.moveTo(0, 0.03), c.lineTo(0, -0.31)), null, 0.04); path(() => (c.moveTo(0, 0), c.lineTo(0.2, 0.09)), null, 0.05); });
    place(-3.2, 0, () => { box(-0.28, -1.15, 0.56, 1.15, 0.12, RED, 0.03); box(-0.17, -0.95, 0.34, 0.09, 0.02, INK, 0); });
  } else if (bg === 'kouen') {
    place(-2.9, 0, () => oval(0, -0.1, 3.4, 0.95, '#79b86a', 0.02), 9);
    place(3.6, 0, () => oval(0, -0.05, 3.2, 0.7, '#5fa35c', 0.02), 9);
    for (const [x, q, k] of [[-3.1, 1, 1.2], [3.2, -1, 1]]) place(x, 0, () => {
      limb([[0, 0], [0.04 * q, -1.1], [0.1 * q, -2]], 0.17, '#7a5238');
      for (const [y, dx, dy] of [[-1.0, 0.6, -0.5], [-1.3, -0.55, -0.55], [-1.65, 0.45, -0.6]]) limb([[0.05 * q, y], [dx * q * 0.6, y + dy * 0.4], [dx * q, y + dy]], 0.07, '#7a5238');
      for (const [a, b] of [[0.6, -1.5], [-0.55, -1.85], [0.45, -2.25]]) oval(a * q, b, 0.1, 0.07, '#e8604c', 0.02);
    }, Z, k);
    // すべり台
    place(-0.3, 0, () => {
      limb([[-0.55, -1.55], [-0.75, 0]], 0.07, '#f7c948');
      limb([[-0.15, -1.55], [-0.35, 0]], 0.07, '#f7c948');
      for (let i = 1; i < 6; i++) limb([[-0.74 + i * 0.03, -i * 0.26], [-0.36 + i * 0.03, -i * 0.26]], 0.03, '#f7c948');
      path(() => (c.moveTo(-0.6, -1.62), c.lineTo(0.0, -1.62), c.quadraticCurveTo(0.7, -0.35, 1.7, -0.16), c.lineTo(1.7, 0), c.quadraticCurveTo(0.55, -0.2, -0.1, -1.45), c.lineTo(-0.6, -1.45), c.closePath()), '#e8604c', 0.025);
      limb([[-0.6, -1.6], [-0.6, -2.05], [-0.02, -2.05], [-0.02, -1.6]], 0.045, '#f7c948');
    });
  } else if (bg === 'umi') {
    const y = v.hy + 2;
    c.fillStyle = '#2e86a8';
    c.fillRect(-pad, y, v.w + pad * 2, floor - y + 3);
    c.lineWidth = 2.5;
    c.strokeStyle = '#bfe3ea';
    for (let i = 0; i < 26; i++) {
      const Y = y + 6 + ((i * 37) % 100) / 100 * (floor - y - 14);
      const X = ((i * 197) % 1000) / 1000 * (W + pad) - pad;
      const L = 9 + ((i * 53) % 26);
      c.beginPath();
      c.moveTo(X, Y);
      c.quadraticCurveTo(X + L / 2, Y - 5, X + L, Y);
      c.stroke();
    }
    place(1.95, 1.25, () => {
      path(() => (c.moveTo(-1.6, 0.02), c.quadraticCurveTo(-0.6, -0.42, 0.2, -0.34), c.quadraticCurveTo(1.2, -0.3, 1.9, 0.02), c.closePath()), '#4f8a63', 0.02);
      path(() => (c.moveTo(-0.16, -0.34), c.lineTo(-0.11, -1.2), c.lineTo(0.11, -1.2), c.lineTo(0.16, -0.34), c.closePath()), PAPER, 0.02);
      box(-0.145, -0.72, 0.29, 0.17, 0, RED, 0.018);
      box(-0.12, -1.4, 0.24, 0.2, 0.02, SUN, 0.02);
      path(() => (c.moveTo(-0.17, -1.4), c.lineTo(0, -1.56), c.lineTo(0.17, -1.4), c.closePath()), RED, 0.02);
    });
    place(-2.6, 2.4, () => { for (const [x, d] of [[0, 0], [0.5, -0.2], [0.95, 0.06]]) path(() => (c.moveTo(x - 0.17, d - 0.05), c.quadraticCurveTo(x - 0.06, d - 0.12, x, d), c.quadraticCurveTo(x + 0.06, d - 0.12, x + 0.17, d - 0.05)), null, 0.03); });
    c.fillStyle = PAPER;
    c.beginPath();
    c.moveTo(-pad, floor - 4);
    for (let x = -pad; x <= W; x += 24) c.quadraticCurveTo(x + 12, floor + 7, x + 24, floor - 3 + ((x / 24) & 1) * 3);
    c.lineTo(W, floor + 14);
    c.lineTo(-pad, floor + 14);
    c.fill();
  } else if (bg === 'gakkou') {
    rect(-9, 0, 18, 0.8, '#d9a35f');
    rect(-2.3, 0.95, 4.6, 1.75, '#2e6b57', 4);
    rect(-2.36, 0.86, 4.72, 0.09, '#a8713f');
    place(0, 2.02, () => {
      c.fillStyle = '#fff3cf';
      c.textAlign = 'center';
      c.font = "400 0.56px 'Rock', sans-serif";
      c.fillText('30年ぶり', 0, 0.06);
      c.font = "400 0.2px 'Rock', sans-serif";
      c.fillStyle = '#ffb3a7';
      c.fillText('ろうかは 走らない', 0, 0.42);
    });
    for (const x of [-4.7, 2.75]) (rect(x, 0.95, 1.95, 1.75, '#9fd8e8', 4), rect(x + 0.95, 0.95, 0.05, 1.75, PAPER, 0), rect(x, 1.8, 1.95, 0.05, PAPER, 0));
    place(0, 3.05, () => { oval(0, 0, 0.23, 0.23, PAPER, 0.03); path(() => (c.moveTo(0, -0.14), c.lineTo(0, 0), c.lineTo(0.09, 0.05)), null, 0.03); });
  } else if (bg === 'kekkon') {
    for (let x = -9; x < 9; x += 0.6) rect(x, 0, 0.3, 6, '#dba63a', 0);
    // 金びょうぶ
    for (let i = -3; i < 3; i++) {
      const [X, Y] = at(v, i * 0.95, 2.35 + (i & 1 ? 0.07 : 0), Z);
      const [, Y1] = at(v, 0, 0, Z);
      c.fillStyle = i & 1 ? '#ffd95a' : '#ffe58a';
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.rect(X, Y, 0.95 * s, Y1 - Y);
      c.fill();
      c.stroke();
    }
    for (const x of [-3.5, 3.5]) place(x, 0, () => {
      box(-0.26, -0.75, 0.52, 0.75, 0.05, PAPER, 0.03);
      for (const [a, b, col] of [[-0.3, -0.95, RED], [0.3, -0.95, '#ff9fb0'], [0, -1.3, '#fff'], [-0.18, -1.12, '#ff9fb0'], [0.2, -1.2, RED], [0, -0.9, '#fff']]) (oval(a, b, 0.17, 0.16, col, 0.025), oval(a, b, 0.06, 0.055, SUN, 0.015));
    });
  } else if (bg === 'hinode') {
    for (const [h, col] of [[3.2, '#ffc79a'], [1.9, '#ffd9a8'], [0.9, '#ffe9bf']]) rect(-20, 1.25, 40, h, col, 0);
    const y = v.hy;
    c.fillStyle = '#3d6f9c';
    c.fillRect(-pad, y, v.w + pad * 2, floor - y + 12);
    c.lineWidth = 2.5;
    c.strokeStyle = '#ffd9a8';
    for (let i = 0; i < 30; i++) {
      const Y = y + 5 + ((i * 37) % 100) / 100 * (floor - y - 8);
      const X = ((i * 197) % 1000) / 1000 * (W + pad) - pad;
      c.beginPath();
      c.moveTo(X, Y);
      c.lineTo(X + 10 + ((i * 53) % 30), Y);
      c.stroke();
    }
    // 沖の岩と鳥居
    place(-2.3, 1.2, () => {
      path(() => (c.moveTo(-0.95, 0.04), c.lineTo(-0.7, -0.3), c.lineTo(-0.3, -0.42), c.lineTo(0.25, -0.36), c.lineTo(0.6, -0.16), c.lineTo(0.95, 0.04), c.closePath()), '#4a4560', 0.02);
      for (const x of [-0.3, 0.12]) box(x, -1.02, 0.07, 0.64, 0, RED, 0.018);
      box(-0.36, -0.88, 0.62, 0.06, 0, RED, 0.018);
      path(() => (c.moveTo(-0.5, -1.12), c.quadraticCurveTo(-0.05, -1.02, 0.4, -1.12), c.lineTo(0.36, -0.99), c.lineTo(-0.46, -0.99), c.closePath()), RED, 0.02);
    });
  } else if (bg === 'homu') {
    // 帰る日のホーム: とまっている緑の特急（どこの会社でもない）と、屋根と柱
    const cloud = (x, y) => place(x, y, () => { for (const [dx, r] of [[-0.3, 0.17], [0, 0.26], [0.32, 0.19]]) oval(dx, -r * 0.4, r, r * 0.8, '#eef2ff', 0); });
    cloud(-1.7, 3.5);
    cloud(2.1, 3.05);
    // 車体。左のはしは、丸い鼻
    place(0, 0, () => {
      path(() => (c.moveTo(-3.9, -0.3), c.bezierCurveTo(-3.8, -1.25, -3.0, -2.45, -1.9, -2.45), c.lineTo(9, -2.45), c.lineTo(9, -0.3), c.closePath()), '#1f7468', 0.03);
      path(() => (c.moveTo(-3.3, -1.5), c.quadraticCurveTo(-2.9, -2.1, -2.35, -2.17), c.lineTo(-2.35, -1.5), c.closePath()), '#23324f', 0.025);
    });
    rect(-3.72, 0.78, 13, 0.16, '#fff3cf', 0);
    rect(-3.77, 0.66, 13, 0.07, '#f08a3c', 0);
    for (let x = -1.95; x < 9; x += 0.78) {
      if (Math.abs(x - 1.17) < 0.1) continue;
      const [X, Y] = at(v, x, 2.02, Z);
      c.fillStyle = '#ffe7a6';
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(X, Y, 0.56 * s, 0.82 * s, 0.14 * s);
      c.fill();
      c.stroke();
    }
    rect(1.14, 0.34, 0.66, 1.78, '#175a51');
    rect(1.3, 1.25, 0.34, 0.62, '#ffe7a6');
    rect(-9, 0, 18, 0.3, '#4b4658', 0);
    for (const x of [-2.5, -1.7, 2.4, 3.2]) place(x, 0.2, () => oval(0, 0, 0.19, 0.19, '#2c2838', 0.03));
    // 屋根の柱と、ぶら下がる札
    rect(-9, 3.95, 18, 1.4, '#5d5a70');
    for (const x of [-2.95, 2.95]) rect(x, 0, 0.14, 3.95, '#8d899c');
  } else if (bg === 'ima') {
    // 元日の居間: 障子、床の間のかけじく、鏡もち、こたつは おくに
    for (let i = -5; i < 5; i++) {
      if (i === 1) continue;
      rect(i * 1.3, 0.1, 1.26, 2.3, '#fffaf0');
      for (const u of [0.31, 0.62, 0.93]) rect(i * 1.3 + u, 0.1, 0.02, 2.3, '#a8713f', 0);
      for (const u of [0.46, 0.92, 1.38, 1.84]) rect(i * 1.3, 0.1 + u, 1.26, 0.02, '#a8713f', 0);
    }
    rect(1.3, 0.1, 1.3, 2.3, '#7f9468');
    rect(1.62, 0.95, 0.66, 1.3, PAPER);
    place(1.95, 1.6, () => {
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = "400 0.46px 'Rock', sans-serif";
      c.fillText('元', 0, -0.3);
      c.fillText('日', 0, 0.24);
    });
    rect(-9, 2.4, 18, 0.18, '#8a5530');
    rect(-9, 2.58, 18, 0.62, '#d9a766', 0);
    rect(-9, 3.2, 18, 0.12, '#8a5530');
    rect(-9, 3.32, 18, 2, '#e7d3a4', 0);
    place(-2.7, 0, () => {
      box(-0.42, -0.5, 0.84, 0.5, 0.03, '#a8713f', 0.03);
      oval(0, -0.62, 0.32, 0.13, PAPER, 0.025);
      oval(0, -0.82, 0.22, 0.11, PAPER, 0.025);
      oval(0, -0.99, 0.1, 0.09, '#ff7a22', 0.025);
      path(() => (c.moveTo(0, -1.08), c.lineTo(0.09, -1.15)), '#4d7a3a', 0.025);
    });
  } else {
    // 大みそかの橋: 半分が緑、半分が青
    let q = 5;
    for (let i = 0; i < 60; i++) {
      q = (q * 16807) % 2147483647;
      const X = ((q % 1000) / 1000) * (W + pad) - pad;
      const Y = (((q >> 10) % 1000) / 1000) * (v.hy + pad) - pad;
      c.fillStyle = i % 5 ? '#8f88c9' : SUN;
      c.beginPath();
      c.arc(X, Y, i % 5 ? 1.4 : 2.2, 0, 7);
      c.fill();
    }
    for (let i = -7; i < 8; i++) {
      const h = 0.5 + ((i * i * 7) % 5) * 0.2;
      place(i * 1.25, 0.8, () => {
        path(() => (c.moveTo(-0.5, 0), c.lineTo(-0.5, -h), c.lineTo(0, -h - 0.35), c.lineTo(0.5, -h), c.lineTo(0.5, 0), c.closePath()), '#2c2758', 0);
        if (i % 3) box(-0.13, -h * 0.75, 0.24, 0.24, 0.02, '#ffcf5a', 0);
      }, 9);
    }
    for (const side of [-1, 1]) {
      const col = side < 0 ? '#3f9a6a' : '#3f78c9';
      const x0 = side < 0 ? -9 : 0;
      rect(x0, 1.05, 9, 0.14, col);
      rect(x0, 0.55, 9, 0.07, col);
      rect(x0, 0.12, 9, 0.1, col);
      for (let x = 0.35; x < 9; x += 0.7) rect(side < 0 ? -x - 0.09 : x, 0.12, 0.09, 1, col);
    }
    rect(-0.14, 0, 0.28, 1.45, '#d9d2c0');
    place(0, 1.45, () => oval(0, -0.13, 0.17, 0.15, SUN, 0.03));
  }
  // 地面
  const sea = bg === 'umi' || bg === 'hinode';
  c.fillStyle = GROUND[bg];
  c.fillRect(-pad, floor + (sea ? 8 : 0), v.w + pad * 2, v.h + pad * 2);
  if (!sea) {
    c.fillStyle = INK;
    c.fillRect(-pad, floor - 1.5, v.w + pad * 2, 3);
  }
  if (bg === 'homu') rect(-9, -0.2, 18, 0.13, SUN, 1.5);
  c.save();
  c.globalAlpha = 0.16;
  c.strokeStyle = INK;
  if (['engawa', 'kouen', 'umi', 'hinode'].includes(bg)) {
    c.fillStyle = INK;
    for (let i = 0; i < 90; i++) {
      const z = 1.2 + ((i * 61) % 100) / 100 * 5;
      const [X, Y, S] = at(v, (((i * 383) % 1000) / 1000 - 0.5) * 9, 0, z);
      c.beginPath();
      c.ellipse(X, Y, 0.03 * S, 0.011 * S, 0, 0, 7);
      c.fill();
    }
  } else {
    c.lineWidth = 2;
    for (const z of [1.2, 1.7, 2.3, 3, 3.8, 4.7, 5.6]) { const [, Y] = at(v, 0, 0, z); c.beginPath(); c.moveTo(-pad, Y); c.lineTo(W, Y); c.stroke(); }
    for (let x = -10; x <= 10; x++) { const [X0, Y0] = at(v, x * 0.8, 0, Z); const [X1, Y1] = at(v, x * 0.8, 0, 0.5); c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke(); }
  }
  c.restore();
  // いつも、どこかにいる
  const T = { genkan: [2.9, 6, -1], engawa: [-2.5, 5.7, 1], eki: [2.4, 5.6, -1], kouen: [-2.25, 5.4, 1], umi: [2.15, 5.2, -1], gakkou: [-2.05, 5.05, 1], kekkon: [2.1, 4.9, -1], homu: [-2.0, 5.0, 1] }[bg];
  if (T) place(T[0], 0, () => tortoise(T[2]), T[1]);
  c = old;
  return { el, pad };
}

/** 海から出てくる太陽。みんなの頭の上に、少しだけ見える所まで */
function sunrise(v, late) {
  if (late < 0) return;
  const [X, , s] = at(v, 0.95, 0, 6.4);
  const r = 0.95 * s;
  const Y = v.hy + r - (1 - (1 - Math.min(1, late / 6)) ** 1.6) * r * 1.75;
  c.save();
  c.beginPath();
  c.rect(-v.w, -v.h, v.w * 3, v.h + v.hy);
  c.clip();
  c.beginPath();
  c.arc(X, Y, r, 0, 7);
  c.fillStyle = RED;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = INK;
  c.stroke();
  c.restore();
}

/* ---- 1まいの場面 ---- */
/** o: { eyes: カメラを見る, ghost: 自分の場所を点線で, blur } */
export function paint(ctx, g, v, sc, t, o = {}) {
  c = ctx;
  c.setTransform(v.px, 0, 0, v.px, 0, 0);
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = INK;
  c.fillRect(0, 0, v.w, v.h);
  c.save();
  const tilt = g.cam.tilt;
  if (tilt) {
    c.translate(v.w / 2, v.h / 2);
    c.rotate(-tilt);
    c.translate(-v.w / 2, -v.h / 2 + tilt * v.h * 0.05);
  }
  c.drawImage(sc.el, -sc.pad, -sc.pad, sc.el.width / v.px, sc.el.height / v.px);
  if (g.st.sun !== undefined) sunrise(v, g.t - g.st.sun);
  o.sky?.();
  const y = g.you;
  const eye = [y.x / y.z, (EYE - 1.3) / y.z];
  const list = g.all.map((q) => ({ z: q.z, q }));
  for (const q of g.all) if (q.hat && !q.hat.on && y.hat !== q.i) list.push({ z: q.hat.z + 0.01, hat: q });
  list.push({ z: y.z, me: true });
  if (!y.there && !o.shot) list.push({ z: g.st.me.z + 0.02, ghost: true });
  list.sort((a, b) => b.z - a.z);
  for (const it of list) {
    const p = it.q ?? it.hat?.hat ?? (it.me ? y : g.st.me);
    const [X, Y, S] = at(v, p.x, 0, p.z);
    c.save();
    c.translate(X, Y);
    c.scale(S, S);
    if (!it.ghost && !it.hat && !(it.q?.held)) {
      c.globalAlpha = 0.22;
      c.fillStyle = INK;
      c.beginPath();
      c.ellipse(0, 0, it.q && ['cat', 'dog', 'baby'].includes(it.q.kind) ? 0.22 : 0.3, 0.05, 0, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    }
    if (it.ghost) ghost(t);
    else if (it.hat) {
      const u = it.hat.hat.fly;
      c.translate(0, -Math.sin(u * Math.PI) * 1.5 - u * 1.2);
      hatAlone(LOOKS[it.hat.p.who].hat, u * 9);
    } else if (it.me) {
      // 10秒のあいだは、うしろの人が見えるように
      if (!y.there && !o.shot && o.busy) thin(() => me(g, t, o), v);
      else me(g, t, o);
    }
    else one(g, it.q, t, o, eye);
    c.restore();
  }
  o.over?.();
  c.restore();
}
/** ひとり分をべつの紙に描いてから、薄く重ねる（1つずつ薄くすると、体の中の線まで透ける） */
let sheet = null;
function thin(draw, v) {
  const [w, h] = [Math.round(v.w * v.px), Math.round(v.h * v.px)];
  if (!sheet || sheet.width !== w || sheet.height !== h) sheet = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const q = sheet.getContext('2d');
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.clearRect(0, 0, w, h);
  q.setTransform(c.getTransform());
  q.lineJoin = q.lineCap = 'round';
  const old = c;
  c = q;
  draw();
  c = old;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 0.6;
  c.drawImage(sheet, 0, 0);
  c.restore();
}
function ghost(t) {
  c.save();
  c.globalAlpha = 0.95;
  c.setLineDash([0.09, 0.06]);
  c.lineDashOffset = -t * 0.12;
  c.beginPath();
  c.ellipse(0, -1.32, 0.25, 0.25, 0, 0, 7);
  c.moveTo(-0.24, -0.02);
  c.lineTo(-0.24, -0.95);
  c.quadraticCurveTo(-0.22, -1.06, -0.1, -1.08);
  c.lineTo(0.1, -1.08);
  c.quadraticCurveTo(0.22, -1.06, 0.24, -0.95);
  c.lineTo(0.24, -0.02);
  c.closePath();
  c.fillStyle = 'rgba(33,28,43,.34)';
  c.fill();
  c.lineCap = 'butt';
  c.lineWidth = 0.035;
  c.strokeStyle = '#fff';
  c.stroke();
  c.restore();
}
function me(g, t, o) {
  const y = g.you;
  const k = lookOf(g.st.by ?? { who: 'わたし' });
  const job = y.job;
  const toCam = y.run && job && (job.id === 'cam' || (job.id !== 'me' && g.all[job.id].z < y.z - 0.2) || (job.id !== 'me' && g.all[job.id].hat && !g.all[job.id].hat.on && job.step === 'go' && g.all[job.id].hat.z < y.z));
  const idle = !y.there && !y.run;
  const pose = { walk: y.run ? t * 15 : 0, side: y.run ? y.dir : 0, view: y.there || toCam ? 'front' : 'back', reach: !!(idle && job?.work > 0), v: y.there, mood: y.run && toCam ? 'gasp' : 'ok' };
  if (pose.walk && toCam) pose.mood = 'ok';
  if (o.shot && y.run) for (const [i, a] of [[3, 0.18], [2, 0.25], [1, 0.35]]) (c.save(), (c.globalAlpha = a), c.translate(-y.dir * i * 0.1, 0), person(k, pose, t), c.restore());
  person(k, pose, t);
  if (y.hat >= 0) (c.save(), c.translate(0.32, -0.95), c.scale(0.8, 0.8), hatAlone(LOOKS[g.all[y.hat].p.who].hat, 0.3), c.restore());
}
function one(g, q, t, o, eye) {
  const k = lookOf(q.p);
  // 走る人を、みんなの目が追う。さいごだけカメラを見る
  const face = [q.x / q.z, (EYE - 1.3) / q.z];
  const d = [eye[0] - face[0], (eye[1] - face[1]) * 1.5 + 0.12];
  const m = Math.hypot(...d) || 1;
  const look = o.eyes || g.you.there ? [0, 0.1] : [d[0] / Math.max(m, 0.35), d[1] / Math.max(m, 0.35)];
  if (q.held) c.translate(0.02, -0.72);
  if (q.kind === 'cat') return cat(q.side, q.moving && !q.held && !(o.shot && !q.bad), t, false);
  if (q.kind === 'dog') return dog(q.side, q.moving, t);
  if (q.p.who === '部長') return tortoise(-1);
  if (q.kind === 'baby') return baby(k, q.away && !q.held && !(o.shot && !q.bad), q.up ? [0, 0.1] : look, t, q.up);
  const mood = !q.bad || q.kind === 'sun' ? 'ok' : q.kind === 'hat' ? 'gasp' : q.kind;
  const turn = q.kind === 'chat' ? Math.sign(g.all[q.p.with].x - q.x) : 0;
  person(k, { tall: q.p.tall, sit: q.p.sit, mood, view: q.bad && q.kind === 'sun' ? 'back' : 'front', look, turn: q.bad ? turn : 0, hat: !!q.hat?.on, v: q.p.who === '弟' && !q.bad }, t + q.i);
}
/** ポスターや見本に、1人だけ描く */
export function draw1(ctx, who, o, t = 0) {
  c = ctx;
  c.lineJoin = c.lineCap = 'round';
  who === 'ねこ' ? cat(1, o.moving, t) : who === '犬' ? dog(1, o.moving, t) : who === '部長' ? tortoise(1) : who === '赤ちゃん' ? baby(LOOKS[who], o.crawl, o.look ?? [0, 0], t, o.up) : person(LOOKS[who], o, t);
}
/** 顔のあたり（画面の px）。押す所と、吹き出しに使う */
export function boxOf(v, q, tall) {
  const [X, Y, S] = at(v, q.x, 0, q.z);
  return { x: X, top: Y - (tall + 0.03) * S, bottom: Y, half: Math.max(24, 0.3 * S), s: S };
}
