/*
 * 写っている人と物。どれも、足もとを (0,0)、1メートルを 1 として描く（空の物は th.size ピクセルを 1 として）。
 * 線でふちどらない。面と、左下のかげだけ。t はその物の時計、at は logic.js の place。
 */
const TAU = Math.PI * 2;
const SKIN = '#f3bf98';
const SKIN2 = '#d98f6c';
const HAIR = '#3a2a2c';

const P = (d) => new Path2D(d);
/** 面を1枚。dark があれば、左下にかげ */
function face(c, path, fill, dark, dx = 0.03, dy = -0.02) {
  c.fillStyle = fill;
  c.fill(path);
  if (!dark) return;
  c.save();
  c.clip(path);
  const out = new Path2D();
  out.rect(-9, -9, 18, 18);
  out.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  c.fillStyle = dark;
  c.fill(out, 'evenodd');
  c.restore();
}
const ball = (x, y, r, ry = r, a = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, r, ry, a, 0, TAU);
  return p;
};
function dot(c, x, y, r, fill, ry = r, a = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, r, ry, a, 0, TAU);
  c.fill();
}
/** 太い線（腕、指、茎）。pts は [x,y] の列。なめらかに通す */
function limb(c, pts, w, color, cap = 'round') {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = cap;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(...pts[0]);
  if (pts.length === 2) c.lineTo(...pts[1]);
  else {
    for (let i = 1; i < pts.length - 1; i += 1) {
      const [x, y] = pts[i];
      const [nx, ny] = pts[i + 1];
      if (i === pts.length - 2) c.quadraticCurveTo(x, y, nx, ny);
      else c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
  }
  c.stroke();
}
/** 腕: かげのついた2本がさね */
function arm(c, pts, w, color, dark) {
  limb(c, pts, w, dark);
  c.save();
  c.translate(w * 0.13, -w * 0.13);
  limb(c, pts, w * 0.76, color);
  c.restore();
}
/** 顔。turn は -1〜1（右をむくと +）。口と目の形 */
function head(c, x, y, r, { turn = 0, up = 0, eyes = 'dot', mouth = 'smile', skin = SKIN, dark = SKIN2, cheek = '#ee9279', brow = HAIR, t = 0, ear = true, long = 1.1 } = {}) {
  c.save();
  c.translate(x, y);
  if (ear) {
    if (turn < 0.75) dot(c, r * (0.96 - Math.max(0, turn) * 0.7), r * 0.12, r * 0.2, dark, r * 0.26);
    if (turn > -0.75) dot(c, -r * (0.96 + Math.min(0, turn) * 0.7) + (turn > 0 ? r * turn * 0.45 : 0), r * 0.12, r * 0.2, turn > 0 ? skin : dark, r * 0.26);
  }
  face(c, ball(0, 0, r, r * long), skin, dark, r * 0.16, -r * 0.1);
  if (Math.abs(turn) > 0.5) dot(c, Math.sign(turn) * r * 1.0, r * (0.16 - up * 0.3), r * 0.15, skin, r * 0.12);
  const fx = turn * r * 0.46;
  const fy = -up * r * 0.36;
  const gap = r * (0.4 - Math.abs(turn) * 0.1);
  dot(c, fx - gap * 1.45, r * 0.42 + fy, r * 0.2, cheek, r * 0.14);
  dot(c, fx + gap * 1.45, r * 0.42 + fy, r * (0.2 - Math.max(0, turn) * 0.08), cheek, r * 0.14);
  const shut = eyes === 'dot' && t % 3.1 > 2.95;
  for (const k of [-1, 1]) {
    const ex = fx + k * gap;
    const ey = r * 0.08 + fy;
    if (eyes === 'happy' || eyes === 'shut' || shut) {
      c.strokeStyle = brow;
      c.lineWidth = r * 0.085;
      c.lineCap = 'round';
      c.beginPath();
      if (eyes === 'happy') c.arc(ex, ey + r * 0.07, r * 0.14, Math.PI * 1.12, Math.PI * 1.88);
      else c.arc(ex, ey - r * 0.07, r * 0.14, Math.PI * 0.12, Math.PI * 0.88);
      c.stroke();
    } else dot(c, ex, ey, r * 0.085, '#2b1f22', r * 0.125);
  }
  const my = r * 0.52 + fy;
  if (mouth === 'smile') {
    c.strokeStyle = '#a5483c';
    c.lineWidth = r * 0.075;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(fx * 1.1, my - r * 0.14, r * 0.24, Math.PI * 0.18, Math.PI * 0.82);
    c.stroke();
  } else if (mouth === 'open') {
    dot(c, fx * 1.25, my + r * 0.05, r * 0.2, '#8a2f2c', r * 0.24);
    dot(c, fx * 1.25, my + r * 0.17, r * 0.13, '#e8786c', r * 0.09);
  } else if (mouth === 'o') dot(c, fx * 1.7 + (turn > 0 ? r * 0.12 : 0), my, r * 0.1, '#a5483c', r * 0.11);
  else if (mouth === 'flat') limb(c, [[fx - r * 0.16, my], [fx + r * 0.16, my]], r * 0.075, '#a5483c');
  c.restore();
}

/* ---- 空の物 ---- */
function moon(c, t, at, st) {
  const day = st.back === 'aki' || st.back === 'umebayashi';
  const g = c.createRadialGradient(0.3, -0.3, 0.1, 0, 0, 1);
  g.addColorStop(0, '#fffdf0');
  g.addColorStop(1, day ? '#f3f1ea' : '#fff4d2');
  dot(c, 0, 0, 1, g);
  c.save();
  c.clip(ball(0, 0, 1));
  c.globalAlpha = day ? 0.16 : 0.22;
  for (const [x, y, r] of [[-0.35, -0.25, 0.28], [0.05, -0.45, 0.2], [0.3, 0.1, 0.24], [-0.2, 0.35, 0.18], [0.45, 0.5, 0.12]]) dot(c, x, y, r, '#b89a63', r * 0.86);
  c.restore();
}
/** ソフトクリームの形をした雲。下のまん中が (0,0) */
function soft(c) {
  const puff = (dx, dy, color) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y, rx, ry] of [[0, -0.32, 1.02, 0.38], [-0.62, -0.42, 0.42, 0.32], [0.66, -0.44, 0.4, 0.3], [0.04, -0.86, 0.78, 0.36], [-0.44, -0.92, 0.34, 0.27], [0.5, -0.92, 0.3, 0.25], [0.02, -1.34, 0.52, 0.32], [-0.2, -1.42, 0.27, 0.24], [0.04, -1.74, 0.29, 0.26], [0.12, -2.0, 0.15, 0.16], [0.21, -2.12, 0.08, 0.07]]) {
      c.moveTo(x + dx + rx, y + dy);
      c.ellipse(x + dx, y + dy, rx, ry, 0, 0, TAU);
    }
    c.fill();
  };
  puff(0, 0, '#c9dcea');
  c.save();
  c.globalAlpha = 0.96;
  puff(0.07, -0.08, '#ffffff');
  c.restore();
  c.strokeStyle = 'rgba(150,185,210,.5)';
  c.lineWidth = 0.05;
  c.lineCap = 'round';
  for (const [x, y, w] of [[0, -0.56, 0.72], [0.02, -1.08, 0.5], [0.05, -1.52, 0.3]]) {
    c.beginPath();
    c.ellipse(x, y - 0.1, w, 0.2, 0, 0.35, 2.5);
    c.stroke();
  }
}
/** 羽を広げてすべるつばめ。ひげに見える */
function tsubame(c, t) {
  c.scale(0.112, 0.112);
  const f = Math.sin(t * 5.2) * 0.1;
  c.fillStyle = '#1d1a22';
  c.beginPath();
  c.moveTo(0, -0.2);
  c.bezierCurveTo(-0.34, -0.42 - f, -0.8, -0.34 - f, -1.28, 0.24 + f);
  c.bezierCurveTo(-1.06, 0.16, -0.98, 0.3, -0.84, 0.2);
  c.bezierCurveTo(-0.72, 0.36, -0.58, 0.3, -0.44, 0.2);
  c.bezierCurveTo(-0.3, 0.34, -0.14, 0.24, 0, 0.18);
  c.bezierCurveTo(0.14, 0.24, 0.3, 0.34, 0.44, 0.2);
  c.bezierCurveTo(0.58, 0.3, 0.72, 0.36, 0.84, 0.2);
  c.bezierCurveTo(0.98, 0.3, 1.06, 0.16, 1.28, 0.24 + f);
  c.bezierCurveTo(0.8, -0.34 - f, 0.34, -0.42 - f, 0, -0.2);
  c.fill();
  dot(c, 0, -0.02, 0.15, '#1d1a22', 0.24);
  dot(c, 0, -0.22, 0.12, '#1d1a22');
  c.fillStyle = '#4a4552';
  c.beginPath();
  c.moveTo(-0.05, -0.24);
  c.lineTo(0.05, -0.24);
  c.lineTo(0, -0.08);
  c.fill();
}
/** 白い鳥。羽のつけ根のまん中が (0,0)。おじいちゃんのうしろで羽だけが見える */
function sagi(c, t) {
  const f = Math.sin(t * 2.6) * 0.05;
  for (const k of [-1, 1]) {
    c.save();
    c.scale(k, 1);
    const w = new Path2D();
    w.moveTo(0, 0.1);
    w.bezierCurveTo(0.2, -0.32 - f, 0.52, -0.62 - f * 2, 1.0, -0.56 - f * 3);
    w.bezierCurveTo(0.98, -0.44, 0.96, -0.4, 0.9, -0.36);
    w.bezierCurveTo(0.93, -0.28, 0.88, -0.22, 0.8, -0.2);
    w.bezierCurveTo(0.82, -0.1, 0.75, -0.05, 0.67, -0.05);
    w.bezierCurveTo(0.66, 0.05, 0.58, 0.09, 0.5, 0.08);
    w.bezierCurveTo(0.46, 0.18, 0.36, 0.2, 0.3, 0.17);
    w.bezierCurveTo(0.2, 0.26, 0.08, 0.24, 0, 0.2);
    w.closePath();
    face(c, w, '#ffffff', '#c8d6e4', 0.03, -0.06);
    c.strokeStyle = 'rgba(150,175,200,.7)';
    c.lineWidth = 0.012;
    for (const [x, y, x2, y2] of [[0.3, -0.12, 0.86, -0.36], [0.27, -0.06, 0.76, -0.2], [0.24, 0, 0.64, -0.05], [0.2, 0.06, 0.48, 0.07]]) {
      c.beginPath();
      c.moveTo(x, y - f);
      c.lineTo(x2, y2);
      c.stroke();
    }
    c.restore();
  }
  face(c, ball(0, 0.1, 0.09, 0.2), '#ffffff', '#c8d6e4');
  limb(c, [[0, -0.02], [0.05, -0.13], [0, -0.22]], 0.05, '#ffffff');
  dot(c, 0, -0.23, 0.045, '#ffffff');
  c.fillStyle = '#f2b02c';
  c.beginPath();
  c.moveTo(-0.02, -0.24);
  c.lineTo(0.02, -0.24);
  c.lineTo(0.0, -0.13);
  c.fill();
}
/** 花火。at.p で、上がる → 開く → 散る */
function hanabi(c, t, at) {
  const p = at.p;
  if (p < 0.3) {
    const q = p / 0.3;
    const y = (1 - q) * (1 - q) * 4.4;
    c.globalAlpha = 0.9;
    limb(c, [[0, y + 0.35], [0, y]], 0.035, 'rgba(255,214,140,.6)');
    dot(c, 0, y, 0.045, '#fff3c8');
    return;
  }
  const q = Math.min(1, (p - 0.3) / 0.14);
  const open = 1 - (1 - q) ** 3;
  const fade = p > 0.76 ? 1 - (p - 0.76) / 0.24 : 1;
  const fall = p > 0.7 ? (p - 0.7) ** 2 * 5 : 0;
  c.save();
  c.globalAlpha = Math.max(0, fade);
  const hue = ['#fff6dc', '#ffe3ea', '#e6f3ff', '#fff6dc'][((at.n % 4) + 4) % 4];
  c.globalAlpha = Math.max(0, fade) * 0.14;
  dot(c, 0, fall * 0.5, open * 1.02, '#fff');
  for (let i = 0; i < 84; i += 1) {
    const a = i * 2.39996;
    const far = Math.sqrt((i + 6) / 90) * open;
    const x = Math.cos(a) * far;
    const y = Math.sin(a) * far + fall * far;
    c.strokeStyle = hue;
    c.globalAlpha = Math.max(0, fade) * 0.5;
    c.lineWidth = 0.012;
    c.beginPath();
    c.moveTo(x * 0.1, y * 0.1);
    c.lineTo(x * 0.94, y * 0.94);
    c.stroke();
    c.globalAlpha = Math.max(0, fade);
    c.lineWidth = 0.01;
    c.beginPath();
    for (let k = -2; k <= 2; k += 1) {
      c.moveTo(x * 0.94, y * 0.94);
      c.lineTo(x * 0.94 + Math.cos(a + k * 0.42) * 0.12 * open, y * 0.94 + Math.sin(a + k * 0.42) * 0.12 * open);
    }
    c.stroke();
    dot(c, x + Math.cos(a) * 0.07, y + Math.sin(a) * 0.07, 0.018, '#ffffff');
  }
  dot(c, 0, 0, 0.09 * open, '#fff');
  c.restore();
}
/** 橋の上を行くバス。タイヤの下が 0 */
function bus(c, t, at) {
  const body = new Path2D();
  body.roundRect(-1.28, -1.02, 2.56, 0.86, 0.12);
  face(c, body, '#e9502f', '#b8341f', 0.03, -0.1);
  c.fillStyle = '#fff2d8';
  c.fillRect(-1.28, -0.5, 2.56, 0.13);
  c.fillStyle = '#26394a';
  for (let i = 0; i < 6; i += 1) {
    c.beginPath();
    c.roundRect(-1.16 + i * 0.385, -0.91, 0.33, 0.32, 0.03);
    c.fill();
  }
  c.fillStyle = '#8fb7c9';
  for (let i = 0; i < 6; i += 1) c.fillRect(-1.13 + i * 0.385, -0.88, 0.12, 0.26);
  for (const x of [-0.78, 0.78]) {
    dot(c, x, -0.16, 0.18, '#231f26');
    dot(c, x, -0.16, 0.08, '#b9b4ae');
    limb(c, [[x - Math.cos(at.x / 18) * 0.06, -0.16 - Math.sin(at.x / 18) * 0.06], [x + Math.cos(at.x / 18) * 0.06, -0.16 + Math.sin(at.x / 18) * 0.06]], 0.03, '#6b6660');
  }
  dot(c, -1.24, -0.27, 0.05, '#ffe9a0');
}

/* ---- 手 ---- */
const FIN = 0.046;
/** 月をつまむ手。すきまのまん中が (0,0) */
function pinch(c) {
  c.strokeStyle = SKIN;
  limb(c, [[-0.012, 0.2], [0.004, 0.13]], 0.085, SKIN2);
  face(c, ball(0.004, 0.125, 0.058, 0.055), SKIN, SKIN2, 0.012, -0.01);
  limb(c, [[0.035, 0.12], [0.115, 0.085], [0.118, 0.0], [0.092, -0.04]], FIN, SKIN2);
  limb(c, [[0.039, 0.115], [0.118, 0.082], [0.121, -0.002], [0.094, -0.041]], FIN * 0.8, SKIN);
  limb(c, [[-0.03, 0.125], [-0.105, 0.105], [-0.112, 0.035], [-0.094, 0.0]], FIN * 1.18, SKIN2);
  limb(c, [[-0.027, 0.12], [-0.101, 0.101], [-0.108, 0.033], [-0.091, -0.002]], FIN * 0.95, SKIN);
  for (const [i, y] of [[0, 0.096], [1, 0.125], [2, 0.152]]) {
    limb(c, [[0.045, y], [-0.004, y + 0.006]], FIN * 0.92, SKIN2);
    limb(c, [[0.046, y - 0.004], [0.002, y + 0.001]], FIN * 0.7, SKIN);
    void i;
  }
  dot(c, 0.098, -0.047, 0.011, '#ffe0cc', 0.014, -0.5);
  dot(c, -0.096, -0.004, 0.012, '#ffe0cc', 0.015, 0.4);
}
/** 上にむけた手のひら。立つ所が (0,0) */
function palm(c) {
  limb(c, [[-0.13, 0.05], [-0.06, 0.03]], 0.075, SKIN2);
  const p = P('M-.11 .012C-.07 -.004 .02 -.006 .07 .002C.1 .03 .07 .062 .0 .066C-.06 .07 -.11 .06 -.13 .04Z');
  face(c, p, SKIN, SKIN2, 0.01, -0.016);
  for (const [x, y] of [[0.155, 0.018], [0.165, 0.004], [0.16, -0.01], [0.145, -0.024]]) {
    limb(c, [[0.05, 0.03], [x * 0.7, 0.018 + y * 0.4], [x, y]], 0.027, SKIN2);
    limb(c, [[0.05, 0.026], [x * 0.7, 0.014 + y * 0.4], [x, y - 0.002]], 0.021, SKIN);
  }
  limb(c, [[-0.06, 0.03], [-0.045, -0.02], [-0.02, -0.05]], 0.03, SKIN2);
  limb(c, [[-0.058, 0.028], [-0.042, -0.022], [-0.018, -0.051]], 0.023, SKIN);
}
/** にぎった手。まん中が (0,0) */
function fist(c, a = 0, k = 1) {
  c.save();
  c.rotate(a);
  c.scale(k, k);
  face(c, ball(0, 0, 0.056, 0.05), SKIN, SKIN2, 0.012, -0.01);
  for (const y of [-0.032, -0.011, 0.01, 0.031]) {
    limb(c, [[-0.012, y], [0.042, y]], 0.022, SKIN2);
    limb(c, [[-0.008, y - 0.002], [0.044, y - 0.002]], 0.016, SKIN);
  }
  c.restore();
}

/* ---- 近くの人 ---- */
function torso(c, w, top, color, dark, hem = 0) {
  const p = new Path2D();
  p.moveTo(-w * 0.5, top + 0.04);
  p.quadraticCurveTo(-w * 0.45, top - 0.02, -w * 0.18, top - 0.03);
  p.lineTo(w * 0.18, top - 0.03);
  p.quadraticCurveTo(w * 0.45, top - 0.02, w * 0.5, top + 0.04);
  p.lineTo(w * 0.58, hem);
  p.lineTo(-w * 0.58, hem);
  p.closePath();
  face(c, p, color, dark, w * 0.13, -0.02);
}
const neck = (c, x, y, w) => limb(c, [[x, y], [x, y + 0.08]], w, SKIN2);

/** おかっぱの女の子（妹）。look: turn, up, mouth… */
function girl(c, t, { shirt = '#f2c14b', shirt2 = '#d79a2c', turn = 0.8, up = 0.4, mouth = 'open', eyes = 'dot' } = {}) {
  const x = 0;
  const y = -1.08;
  const r = 0.122;
  // うしろの髪
  dot(c, x - 0.022, y - 0.005, r * 1.17, HAIR, r * 1.2);
  c.fillStyle = HAIR;
  c.beginPath();
  c.roundRect(x - r * 1.35, y - 0.01, r * 1.7, r * 1.28, 0.03);
  c.fill();
  neck(c, x, y + r * 0.9, 0.07);
  torso(c, 0.3, -0.91, shirt, shirt2);
  // えり
  c.fillStyle = '#fff6e6';
  c.beginPath();
  c.moveTo(-0.07, -0.945);
  c.quadraticCurveTo(0, -0.9, 0.07, -0.945);
  c.lineTo(0.06, -0.89);
  c.quadraticCurveTo(0, -0.865, -0.06, -0.89);
  c.fill();
  head(c, x, y, r, { turn, up, mouth, eyes, t });
  // 前髪
  const f = new Path2D();
  f.moveTo(x - r * 1.12, y + 0.02);
  f.bezierCurveTo(x - r * 1.2, y - r * 1.2, x + r * 0.3, y - r * 1.62, x + r * 1.0, y - r * 0.55 - up * 0.02);
  f.quadraticCurveTo(x + r * 0.45, y - r * 0.34 - up * 0.03, x - r * 0.12, y - r * 0.32 - up * 0.02);
  f.quadraticCurveTo(x - r * 0.35, y + r * 0.1, x - r * 0.5, y + r * 0.6);
  f.lineTo(x - r * 1.1, y + r * 0.8);
  f.closePath();
  face(c, f, HAIR, '#261a1d', 0.02, -0.03);
  dot(c, x - r * 0.5, y - r * 0.75, 0.018, '#e84a3a');
  dot(c, x - r * 0.38, y - r * 0.86, 0.018, '#e84a3a');
}
function imoutoPinch(c, t) {
  girl(c, t, { up: 0.6 });
  arm(c, [[0.1, -0.83], [0.32, -0.8], [0.395, -1.0], [0.408, -1.18]], 0.075, SKIN, SKIN2);
  arm(c, [[0.09, -0.84], [0.2, -0.825], [0.265, -0.85]], 0.115, '#f2c14b', '#d79a2c');
  c.save();
  c.translate(0.42, -1.375);
  pinch(c);
  c.restore();
}
function imoutoPalm(c, t) {
  arm(c, [[0.02, -0.82], [0.1, -0.68], [0.3, -0.82]], 0.07, SKIN, SKIN2);
  girl(c, t, { shirt: '#5aa8a0', shirt2: '#3b7f7c', up: 0, turn: 0.75, mouth: 'open' });
  arm(c, [[0.05, -0.8], [0.14, -0.64], [0.315, -0.83]], 0.07, SKIN, SKIN2);
  arm(c, [[0.06, -0.83], [0.075, -0.76], [0.13, -0.71]], 0.115, '#5aa8a0', '#3b7f7c');
  c.save();
  c.translate(0.432, -0.876);
  palm(c);
  c.restore();
}
function imoutoDango(c, t) {
  girl(c, t, { shirt: '#c8503c', shirt2: '#963226', up: 0.32, turn: 0.9, mouth: 'open' });
  // くし。だんごにかくれる3つの所は、はじめから切れている
  for (const [a, b] of [[0.135, 0.192], [0.302, 0.357], [0.467, 0.522], [0.632, 0.8]]) limb(c, [[a, -1.247], [b, -1.247]], 0.016, '#b9803f', 'butt');
  c.fillStyle = '#c79a5e';
  c.beginPath();
  c.moveTo(0.13, -1.253);
  c.lineTo(0.1, -1.247);
  c.lineTo(0.13, -1.241);
  c.fill();
  arm(c, [[0.1, -0.83], [0.4, -0.82], [0.62, -0.98], [0.755, -1.2]], 0.072, SKIN, SKIN2);
  arm(c, [[0.08, -0.84], [0.28, -0.8], [0.48, -0.87]], 0.12, '#c8503c', '#963226');
  c.save();
  c.translate(0.79, -1.243);
  fist(c, -1.2);
  c.restore();
}
function baaba(c, t) {
  const y = -1.24;
  const r = 0.125;
  dot(c, -0.1, y - 0.07, 0.075, '#d9d4d2');
  neck(c, 0, y + 0.1, 0.075);
  torso(c, 0.36, -1.06, '#8b6fb0', '#65508a');
  c.save();
  c.globalAlpha = 0.55;
  for (const [x, yy] of [[-0.1, -0.95], [0.02, -0.88], [0.12, -0.97], [-0.04, -0.75], [0.1, -0.72], [-0.13, -0.62], [0.03, -0.55]]) for (let k = 0; k < 5; k += 1) dot(c, x + Math.cos(k * 1.257) * 0.018, yy + Math.sin(k * 1.257) * 0.018, 0.012, '#f4e6f8');
  c.restore();
  head(c, 0, y, r, { turn: 0.7, up: 0.5, mouth: 'open', eyes: 'happy', brow: '#6b5b58', t });
  const f = new Path2D();
  f.moveTo(-r * 1.1, y + 0.05);
  f.bezierCurveTo(-r * 1.3, y - r * 1.3, r * 0.4, y - r * 1.55, r * 0.95, y - r * 0.6);
  f.bezierCurveTo(r * 0.4, y - r * 0.85, -r * 0.4, y - r * 0.6, -r * 0.62, y + 0.04);
  f.closePath();
  face(c, f, '#e9e5e2', '#bdb5b4', 0.015, -0.03);
  arm(c, [[0.12, -0.96], [0.33, -0.92], [0.31, -1.16], [0.3, -1.34]], 0.075, SKIN, SKIN2);
  arm(c, [[0.11, -0.97], [0.26, -0.93], [0.3, -1.02]], 0.12, '#8b6fb0', '#65508a');
  // コーン。口が -1.695
  const cone = P('M.205 -1.695L.395 -1.695L.31 -1.38Q.3 -1.36 .29 -1.38Z');
  face(c, cone, '#e2a357', '#b87633', 0.03, 0);
  c.save();
  c.clip(cone);
  c.strokeStyle = 'rgba(140,82,30,.65)';
  c.lineWidth = 0.007;
  for (let i = -3; i < 8; i += 1) {
    c.beginPath();
    c.moveTo(0.14 + i * 0.042, -1.71);
    c.lineTo(0.28 + i * 0.042, -1.35);
    c.moveTo(0.46 - i * 0.042, -1.71);
    c.lineTo(0.32 - i * 0.042, -1.35);
    c.stroke();
  }
  c.restore();
  const rim = new Path2D();
  rim.roundRect(0.19, -1.712, 0.22, 0.036, 0.014);
  face(c, rim, '#f0b86c', '#c98a43', 0, -0.012);
  c.save();
  c.translate(0.3, -1.42);
  fist(c, 0);
  c.restore();
}
/** 正面をむいた、大きなおじさん */
function oji(c, t) {
  const y = -1.6;
  const r = 0.175;
  neck(c, 0, y + 0.15, 0.15);
  torso(c, 0.62, -1.36, '#2f8f9d', '#1f6672');
  c.fillStyle = '#ffdf6b';
  for (const [x, yy] of [[-0.2, -1.2], [0.17, -1.14], [-0.02, -0.98], [-0.24, -0.86], [0.22, -0.8], [0.0, -0.62]]) {
    for (let k = 0; k < 5; k += 1) dot(c, x + Math.cos(k * 1.257 + x) * 0.035, yy + Math.sin(k * 1.257 + x) * 0.035, 0.024, '#ffdf6b');
    dot(c, x, yy, 0.016, '#f2784b');
  }
  c.fillStyle = SKIN2;
  c.beginPath();
  c.moveTo(-0.1, -1.4);
  c.lineTo(0.1, -1.4);
  c.lineTo(0, -1.22);
  c.fill();
  arm(c, [[-0.27, -1.26], [-0.38, -1.02], [-0.36, -0.74]], 0.12, SKIN, SKIN2);
  arm(c, [[0.27, -1.26], [0.4, -1.02], [0.36, -0.74]], 0.12, SKIN, SKIN2);
  arm(c, [[-0.26, -1.28], [-0.34, -1.14]], 0.17, '#2f8f9d', '#1f6672');
  arm(c, [[0.26, -1.28], [0.35, -1.14]], 0.17, '#2f8f9d', '#1f6672');
  head(c, 0, y, r, { mouth: 'none', t, long: 1.14 });
  // 大きな鼻、太いまゆ、うすい頭
  face(c, ball(0, y + 0.03, 0.036, 0.034), '#eaa582', '#cf7f62', 0.01, -0.012);
  limb(c, [[-0.115, y - 0.055], [-0.07, y - 0.075], [-0.03, y - 0.06]], 0.022, HAIR);
  limb(c, [[0.115, y - 0.055], [0.07, y - 0.075], [0.03, y - 0.06]], 0.022, HAIR);
  c.strokeStyle = '#a5483c';
  c.lineWidth = 0.013;
  c.beginPath();
  c.arc(0, y + 0.098, 0.05, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  for (const k of [-1, 1]) dot(c, k * r * 0.95, y - 0.07, 0.036, HAIR, 0.07, k * 0.25);
  for (const a of [-0.35, 0, 0.35]) limb(c, [[a * 0.12, y - r * 1.1], [a * 0.2 + 0.03, y - r * 1.27], [a * 0.3 + 0.07, y - r * 1.2]], 0.008, HAIR);
}
function kasa(c, t, at) {
  const k = Math.sin(at.x * 9) * 0.012;
  torso(c, 0.4, -1.02 + k, '#f3efe6', '#c9c1b4');
  face(c, ball(0, -1.17 + k, 0.12, 0.13), HAIR, '#241a1c', 0.02, -0.02);
  arm(c, [[-0.17, -0.94 + k], [-0.24, -0.8 + k], [-0.09, -0.92 + k]], 0.09, '#f3efe6', '#c9c1b4');
  limb(c, [[-0.07, -0.86 + k], [-0.05, -1.72 + k]], 0.014, '#6b4b36');
  const p = new Path2D();
  p.moveTo(-0.58, -1.28 + k);
  p.bezierCurveTo(-0.5, -1.86 + k, 0.4, -1.92 + k, 0.5, -1.3 + k);
  p.quadraticCurveTo(0.4, -1.36 + k, 0.31, -1.28 + k);
  p.quadraticCurveTo(0.2, -1.36 + k, 0.08, -1.26 + k);
  p.quadraticCurveTo(-0.05, -1.35 + k, -0.18, -1.26 + k);
  p.quadraticCurveTo(-0.28, -1.35 + k, -0.38, -1.27 + k);
  p.quadraticCurveTo(-0.48, -1.35 + k, -0.58, -1.28 + k);
  face(c, p, '#f59aa8', '#d06a80', 0.06, -0.08);
  c.strokeStyle = 'rgba(255,255,255,.65)';
  c.lineWidth = 0.012;
  for (const [x, m] of [[-0.38, -0.3], [-0.18, -0.14], [0.08, 0.04], [0.31, 0.22]]) {
    c.beginPath();
    c.moveTo(-0.04, -1.74 + k);
    c.quadraticCurveTo(m, -1.62 + k, x, -1.28 + k);
    c.stroke();
  }
  limb(c, [[-0.045, -1.75 + k], [-0.05, -1.82 + k]], 0.018, '#6b4b36');
}
/** 歩いて行くお父さん。はなれるときは背中、もどるときは顔 */
function father(c, t, at, up) {
  const back = at.turn > 0;
  const w = Math.sin(t * 7) * (up ? 0.6 : 1);
  const lift = Math.abs(Math.cos(t * 7)) * 0.02 * (up ? 0 : 1);
  c.save();
  c.translate(0, -lift);
  arm(c, [[-0.09, -0.82], [-0.1, -0.42 - Math.max(0, w) * 0.05], [-0.1, -0.03 - Math.max(0, w) * 0.14]], 0.15, '#4a5670', '#313a50');
  arm(c, [[0.09, -0.82], [0.1, -0.42 - Math.max(0, -w) * 0.05], [0.1, -0.03 - Math.max(0, -w) * 0.14]], 0.15, '#4a5670', '#313a50');
  for (const [x, s] of [[-0.11, w], [0.11, -w]]) dot(c, x, -0.02 - Math.max(0, s) * 0.14, 0.09, '#2a2024', 0.045);
  torso(c, 0.42, -1.38, '#e9e2cf', '#beb39a', -0.76);
  c.fillStyle = '#313a50';
  c.fillRect(-0.24, -0.82, 0.48, 0.07);
  if (up) {
    arm(c, [[-0.19, -1.32], [-0.3, -1.62], [-0.13, -2.02]], 0.1, SKIN, SKIN2);
    arm(c, [[0.19, -1.32], [0.3, -1.62], [0.13, -2.02]], 0.1, SKIN, SKIN2);
    arm(c, [[-0.18, -1.31], [-0.27, -1.5]], 0.14, '#e9e2cf', '#beb39a');
    arm(c, [[0.18, -1.31], [0.27, -1.5]], 0.14, '#e9e2cf', '#beb39a');
    dot(c, -0.11, -2.05, 0.055, SKIN);
    dot(c, 0.11, -2.05, 0.055, SKIN);
  } else {
    arm(c, [[-0.2, -1.32], [-0.29, -1.08], [-0.28 - w * 0.03, -0.84 - w * 0.04]], 0.1, SKIN, SKIN2);
    arm(c, [[0.2, -1.32], [0.29, -1.08], [0.28 - w * 0.03, -0.84 + w * 0.04]], 0.1, SKIN, SKIN2);
    arm(c, [[-0.19, -1.31], [-0.27, -1.14]], 0.14, '#e9e2cf', '#beb39a');
    arm(c, [[0.19, -1.31], [0.27, -1.14]], 0.14, '#e9e2cf', '#beb39a');
  }
  neck(c, 0, -1.47, 0.1);
  if (back) {
    dot(c, -0.125, -1.56, 0.03, SKIN2, 0.04);
    dot(c, 0.125, -1.56, 0.03, SKIN2, 0.04);
    face(c, ball(0, -1.58, 0.125, 0.145), HAIR, '#241a1c', 0.02, -0.02);
  } else {
    head(c, 0, -1.57, 0.125, { mouth: 'smile', eyes: up ? 'happy' : 'dot', t, long: 1.16 });
    c.strokeStyle = '#2a2024';
    c.lineWidth = 0.012;
    for (const k of [-1, 1]) {
      c.beginPath();
      c.ellipse(k * 0.05, -1.56, 0.038, 0.034, 0, 0, TAU);
      c.stroke();
    }
    const f = P('M-.13 -1.56C-.15 -1.76 .15 -1.76 .13 -1.56C.1 -1.66 .02 -1.68 -.04 -1.66C-.09 -1.65 -.12 -1.62 -.13 -1.56Z');
    face(c, f, HAIR, '#241a1c', 0.02, -0.02);
  }
  c.restore();
}
function haha(c, t) {
  const y = -1.36;
  const r = 0.122;
  dot(c, -0.13, y - 0.02, 0.085, '#2c2126', 0.09);
  dot(c, -0.02, y - 0.02, r * 1.14, '#2c2126', r * 1.18);
  neck(c, 0, y + 0.1, 0.07);
  torso(c, 0.34, -1.17, '#34477c', '#212f58');
  // ゆかたのえりと柄
  limb(c, [[-0.08, -1.2], [0.03, -1.08], [0.05, -0.9]], 0.03, '#fff6e6');
  c.save();
  c.globalAlpha = 0.75;
  for (const [x, yy, k] of [[-0.12, -1.02, 1], [0.12, -0.94, 0.8], [-0.05, -0.86, 0.9]]) for (let i = 0; i < 5; i += 1) dot(c, x + Math.cos(i * 1.257) * 0.022 * k, yy + Math.sin(i * 1.257) * 0.022 * k, 0.015 * k, '#f6a9b8');
  c.restore();
  const obi = new Path2D();
  obi.rect(-0.2, -0.78, 0.4, 0.14);
  face(c, obi, '#d9473c', '#a32d27', 0, -0.03);
  head(c, 0, y, r, { turn: 0.92, up: 0.35, mouth: 'o', eyes: 'shut', t });
  const f = new Path2D();
  f.moveTo(-r * 1.1, y + 0.05);
  f.bezierCurveTo(-r * 1.25, y - r * 1.3, r * 0.5, y - r * 1.55, r * 1.0, y - r * 0.5);
  f.bezierCurveTo(r * 0.5, y - r * 0.75, -r * 0.35, y - r * 0.55, -r * 0.55, y + 0.06);
  f.closePath();
  face(c, f, '#2c2126', '#1c1418', 0.02, -0.03);
  dot(c, -0.1, y - 0.12, 0.022, '#ffcf4d');
  arm(c, [[0.1, -1.06], [0.36, -1.0], [0.43, -1.2]], 0.07, SKIN, SKIN2);
  const sleeve = P('M.05 -1.15C.17 -1.17 .27 -1.12 .35 -1.05L.31 -.8C.23 -.82 .15 -.85 .07 -.95Z');
  face(c, sleeve, '#34477c', '#212f58', 0.03, -0.04);
  // 茎。先が (0.45, -1.77)
  limb(c, [[0.44, -1.1], [0.435, -1.45], [0.45, -1.765]], 0.02, '#7fa05a');
  dot(c, 0.45, -1.765, 0.022, '#a9c97a');
  c.save();
  c.translate(0.44, -1.24);
  fist(c, 0);
  c.restore();
}
/** 部長 */
function kame(c, t, at) {
  const k = at.turn;
  const w = Math.sin(t * 6);
  c.save();
  c.scale(k, 1);
  for (const [x, s] of [[-0.12, w], [0.11, -w]]) arm(c, [[x, -0.05], [x + s * 0.022, -0.012]], 0.05, '#8aa05a', '#5f7440');
  arm(c, [[0.12, -0.07], [0.19, -0.085], [0.225, -0.13]], 0.055, '#9cb268', '#6b8147');
  face(c, ball(0.24, -0.142, 0.042, 0.036), '#9cb268', '#6b8147', 0.008, -0.008);
  dot(c, 0.255, -0.152, 0.0065, '#1f2416', 0.008);
  limb(c, [[0.262, -0.128], [0.28, -0.13]], 0.005, '#4e5f33');
  limb(c, [[-0.16, -0.045], [-0.2, -0.03]], 0.02, '#8aa05a');
  const s = P('M-.175 -.055C-.17 -.17 -.09 -.203 0 -.203C.09 -.203 .165 -.16 .165 -.055Q0 -.03 -.175 -.055Z');
  face(c, s, '#8a5f3a', '#5e3d25', 0.02, -0.025);
  c.save();
  c.clip(s);
  c.strokeStyle = '#4d3120';
  c.lineWidth = 0.007;
  c.beginPath();
  for (const d of ['-.1']) void d;
  c.moveTo(-0.06, -0.21);
  c.lineTo(-0.045, -0.13);
  c.lineTo(0.045, -0.13);
  c.lineTo(0.06, -0.21);
  c.moveTo(-0.045, -0.13);
  c.lineTo(-0.085, -0.05);
  c.moveTo(0.045, -0.13);
  c.lineTo(0.085, -0.05);
  c.moveTo(-0.045, -0.13);
  c.lineTo(-0.17, -0.11);
  c.moveTo(0.045, -0.13);
  c.lineTo(0.17, -0.11);
  c.stroke();
  c.restore();
  limb(c, [[-0.172, -0.056], [0, -0.04], [0.162, -0.056]], 0.016, '#c99a5e');
  c.restore();
}
function fuusen(c) {
  limb(c, [[0, 0.15], [0.02, 0.3], [-0.01, 0.46]], 0.006, '#e9dccb');
  face(c, ball(0, 0, 0.115, 0.125), '#f79ab4', '#dd6f90', 0.03, -0.03);
  dot(c, 0.045, -0.055, 0.02, 'rgba(255,255,255,.7)', 0.032, 0.6);
  c.fillStyle = '#dd6f90';
  c.beginPath();
  c.moveTo(-0.014, 0.146);
  c.lineTo(0.014, 0.146);
  c.lineTo(0, 0.118);
  c.fill();
}
function ballGreen(c, t) {
  const b = ball(0, 0, 0.235);
  face(c, b, '#86b84e', '#5b8a34', 0.05, -0.05);
  c.save();
  c.clip(b);
  c.rotate(t * 3);
  c.strokeStyle = 'rgba(255,255,255,.6)';
  c.lineWidth = 0.018;
  c.beginPath();
  c.ellipse(-0.2, 0, 0.14, 0.24, 0, 0, TAU);
  c.moveTo(0.34, 0);
  c.ellipse(0.2, 0, 0.14, 0.24, 0, 0, TAU);
  c.stroke();
  c.restore();
}
/** 輪投げの輪。少し上から見た形 */
function wa(c, t) {
  c.save();
  c.rotate(Math.sin(t * 5) * 0.12);
  c.lineWidth = 0.1;
  c.strokeStyle = '#c98d12';
  c.beginPath();
  c.ellipse(0, 0.012, 0.4, 0.11, 0, 0, TAU);
  c.stroke();
  c.lineWidth = 0.075;
  c.strokeStyle = '#ffd23f';
  c.beginPath();
  c.ellipse(0.006, -0.004, 0.4, 0.11, 0, 0, TAU);
  c.stroke();
  c.lineWidth = 0.02;
  c.strokeStyle = '#fff3b8';
  c.beginPath();
  c.ellipse(0.006, -0.02, 0.4, 0.108, 0, 3.5, 5.6);
  c.stroke();
  c.restore();
}
function jiji(c, t) {
  const y = -1.42;
  const r = 0.148;
  neck(c, 0, y + 0.13, 0.11);
  torso(c, 0.5, -1.21, '#5d6b58', '#404c3d');
  const v = P('M-.09 -1.25L.09 -1.25L0 -.98Z');
  c.fillStyle = '#e9e2d4';
  c.fill(v);
  limb(c, [[-0.1, -1.26], [-0.02, -1.0], [-0.02, -0.5]], 0.045, '#7d8c76');
  limb(c, [[0.1, -1.26], [0.02, -1.0], [0.02, -0.5]], 0.045, '#7d8c76');
  arm(c, [[-0.21, -1.12], [-0.31, -0.86], [-0.08, -0.74]], 0.15, '#5d6b58', '#404c3d');
  arm(c, [[0.21, -1.12], [0.31, -0.86], [0.08, -0.74]], 0.15, '#5d6b58', '#404c3d');
  dot(c, -0.045, -0.75, 0.055, SKIN);
  dot(c, 0.045, -0.755, 0.055, SKIN);
  head(c, 0, y, r, { mouth: 'smile', eyes: 'happy', brow: '#5b4c4a', t, long: 1.12 });
  for (const k of [-1, 1]) {
    dot(c, k * r * 0.98, y - 0.02, 0.04, '#f1eeec', 0.065, k * -0.2);
    limb(c, [[k * 0.1, y - 0.058], [k * 0.065, y - 0.075], [k * 0.03, y - 0.062]], 0.018, '#f1eeec');
  }
  dot(c, 0.04, y - 0.11, 0.03, 'rgba(255,255,255,.55)', 0.014, 0.4);
}
function boushi(c, t, at) {
  const y = -0.98 - Math.abs(Math.sin(t * 6)) * 0.03;
  const k = at.turn;
  c.save();
  c.scale(k, 1);
  torso(c, 0.34, y + 0.2, '#d8403a', '#9f2826');
  arm(c, [[0.12, y + 0.26], [0.26, y + 0.36], [0.33, y + 0.22 + Math.sin(t * 9) * 0.05]], 0.1, '#d8403a', '#9f2826');
  dot(c, 0.34, y + 0.18 + Math.sin(t * 9) * 0.05, 0.055, '#f6e7c8');
  limb(c, [[-0.12, y + 0.16], [0, y + 0.19], [0.12, y + 0.16]], 0.075, '#f6e7c8');
  limb(c, [[-0.1, y + 0.17], [-0.26, y + 0.14], [-0.38, y + 0.2 + Math.sin(t * 8) * 0.04]], 0.07, '#f6e7c8');
  head(c, 0, y, 0.13, { turn: 0.8, mouth: 'open', t });
  const p = new Path2D();
  p.moveTo(-0.15, y - 0.02);
  p.bezierCurveTo(-0.17, y - 0.24, 0.16, y - 0.24, 0.145, y - 0.04);
  p.closePath();
  face(c, p, '#2f5fa8', '#1f4179', 0.02, -0.03);
  limb(c, [[-0.145, y - 0.02], [0.145, y - 0.04]], 0.05, '#f6e7c8');
  dot(c, -0.01, y - 0.2, 0.04, '#f6e7c8');
  c.restore();
}
function miokuri(c, t) {
  const w = Math.sin(t * 5);
  torso(c, 0.46, -1.32, '#c9b48e', '#9c8862');
  arm(c, [[0.19, -1.24], [0.34, -1.5], [0.28 + w * 0.08, -1.84]], 0.11, '#c9b48e', '#9c8862');
  dot(c, 0.28 + w * 0.09, -1.92, 0.055, SKIN);
  for (const a of [-0.5, -0.17, 0.17, 0.5]) limb(c, [[0.28 + w * 0.09, -1.93], [0.28 + w * 0.09 + Math.sin(a + w * 0.2) * 0.1, -1.93 - Math.cos(a) * 0.1]], 0.026, SKIN);
  neck(c, 0, -1.42, 0.1);
  dot(c, 0.128, -1.52, 0.028, SKIN2, 0.04);
  dot(c, -0.128, -1.52, 0.028, SKIN2, 0.04);
  face(c, ball(0, -1.55, 0.13, 0.15), '#4a3a34', '#33261f', 0.02, -0.02);
  const h = P('M-.24 -1.6C-.2 -1.65 -.15 -1.65 -.14 -1.68C-.13 -1.84 .13 -1.84 .14 -1.68C.15 -1.65 .2 -1.65 .24 -1.6C.12 -1.56 -.12 -1.56 -.24 -1.6Z');
  face(c, h, '#e9dcc0', '#bfae8a', 0.02, -0.03);
  limb(c, [[-0.142, -1.655], [0, -1.63], [0.142, -1.655]], 0.035, '#7b3b32');
}
/** 船のうしろ。海の面が 0。手すりにお兄ちゃん */
function fune(c, t) {
  c.save();
  c.translate(0, Math.sin(t * 1.4) * 0.02);
  const hull = P('M-2 -1.5L2 -1.5L1.7 .05Q0 .16 -1.7 .05Z');
  face(c, hull, '#f7f3e8', '#c5cbd0', 0.2, -0.1);
  c.save();
  c.clip(hull);
  c.fillStyle = '#1f4f7a';
  c.fillRect(-2.2, -0.55, 4.4, 0.8);
  c.fillStyle = '#d8453a';
  c.fillRect(-2.2, -0.64, 4.4, 0.09);
  c.restore();
  // うしろの船室と煙突
  const cab = new Path2D();
  cab.roundRect(-1.45, -3.1, 1.75, 1.65, 0.08);
  face(c, cab, '#ffffff', '#cfd6da', 0.1, -0.06);
  c.fillStyle = '#7fa9bf';
  for (const x of [-1.25, -0.72, -0.19]) {
    c.beginPath();
    c.roundRect(x, -2.8, 0.38, 0.42, 0.06);
    c.fill();
  }
  const fun = P('M-1.05 -3.1L-.98 -3.95L-.42 -3.95L-.4 -3.1Z');
  face(c, fun, '#d8453a', '#a52f27', 0.06, 0);
  c.fillStyle = '#26333d';
  c.fillRect(-0.99, -3.96, 0.57, 0.17);
  // お兄ちゃん
  c.save();
  c.translate(0.62, -1.38);
  c.scale(-1, 1);
  const y = -1.36;
  torso(c, 0.4, -1.17, '#3d4f8a', '#29375f', 0.1);
  neck(c, 0, y + 0.1, 0.09);
  head(c, 0, y, 0.13, { mouth: 'open', turn: -0.3, up: 0.1, t });
  face(c, P('M-.14 -1.33C-.17 -1.56 .17 -1.56 .14 -1.31C.12 -1.42 .06 -1.45 -.02 -1.43C-.08 -1.42 -.12 -1.4 -.14 -1.33Z'), HAIR, '#241a1c', 0.02, -0.02);
  arm(c, [[-0.17, -1.09], [-0.24, -1.0], [-0.25, -1.13]], 0.11, '#3d4f8a', '#29375f');
  c.restore();
  arm(c, [[0.8, -2.42], [0.9, -2.34], [0.93, -2.52]], 0.09, SKIN, SKIN2);
  dot(c, 0.935, -2.57, 0.05, SKIN);
  for (const a of [-0.55, -0.2, 0.15, 0.5]) limb(c, [[0.935, -2.58], [0.935 + Math.sin(a) * 0.1, -2.58 - Math.cos(a) * 0.1]], 0.026, SKIN);
  // 手すり
  c.strokeStyle = '#ffffff';
  c.lineWidth = 0.045;
  c.beginPath();
  c.moveTo(-2, -2.05);
  c.lineTo(2, -2.05);
  c.moveTo(-2, -1.78);
  c.lineTo(2, -1.78);
  for (let x = -2; x <= 2.01; x += 0.5) {
    c.moveTo(x, -2.05);
    c.lineTo(x, -1.48);
  }
  c.stroke();
  // 紙テープ
  for (const [x, col, l] of [[-1.5, '#f2c14b', 0.9], [-0.6, '#f79ab4', 0.7], [0.3, '#5aa8a0', 0.8], [1.5, '#e84a3a', 1]]) limb(c, [[x, -2.02], [x - 0.12, -1.5], [x + 0.14, -1.0 + l * 0.2], [x - 0.05, -0.6 + l * 0.4]], 0.028, col);
  c.restore();
  c.globalAlpha = 0.85;
  for (const [x, w] of [[-1.3, 0.7], [0, 0.95], [1.3, 0.7]]) dot(c, x, 0.12 + Math.sin(t * 3 + x) * 0.02, w, '#eef7fa', 0.09);
}
/** レンズの前にのばした、自分の手。指先が (-0.055, -0.1) */
function te(c) {
  arm(c, [[0.7, 1.0], [0.36, 0.52], [0.13, 0.19]], 0.125, '#f2c14b', '#d79a2c');
  arm(c, [[0.2, 0.27], [0.07, 0.11]], 0.075, SKIN, SKIN2);
  face(c, ball(0.035, 0.05, 0.062, 0.07, -0.6), SKIN, SKIN2, 0.012, -0.012);
  for (const [a, b, d] of [[[0.062, 0.0], [0.05, -0.05], [0.03, -0.098]], [[0.035, -0.005], [0.01, -0.06], [-0.02, -0.112]], [[0.008, 0.008], [-0.025, -0.05], [-0.055, -0.1]], [[-0.012, 0.035], [-0.05, -0.012], [-0.08, -0.052]]]) {
    limb(c, [a, b, d], 0.034, SKIN2);
    limb(c, [[a[0] + 0.003, a[1]], [b[0] + 0.003, b[1]], [d[0] + 0.002, d[1]]], 0.026, SKIN);
  }
  limb(c, [[-0.005, 0.085], [-0.05, 0.085], [-0.085, 0.055]], 0.036, SKIN2);
  limb(c, [[-0.003, 0.082], [-0.048, 0.081], [-0.083, 0.052]], 0.028, SKIN);
}

/* ---- 11枚めから ---- */
/** こいのぼり。口が (0,0)、長さ 3（下へ）。風に尾がゆれる */
function koi(c, t, body, dark, belly) {
  const w = Math.sin(t * 5) * 0.12;
  const p = P(`M0 0C.42 .06 .6 .6 .52 1.3C.46 2 .24 2.3 ${0.2 + w} 2.55L${0.62 + w * 1.6} 3.15L${w * 1.4} 2.86L${-0.6 + w * 1.6} 3.15L${-0.2 + w} 2.55C-.24 2.3 -.46 2 -.52 1.3C-.6 .6 -.42 .06 0 0Z`);
  face(c, p, body, dark, 0.16, -0.08);
  c.save();
  c.clip(p);
  dot(c, 0, 1.6, 0.27, belly, 0.85);
  c.strokeStyle = 'rgba(255,255,255,.55)';
  c.lineWidth = 0.055;
  for (let row = 0; row < 4; row += 1) {
    for (let i = -1; i <= 1; i += 1) {
      c.beginPath();
      c.arc(i * 0.34 + (row % 2) * 0.17 - 0.08, 0.98 + row * 0.32, 0.17, 0.1 * Math.PI, 0.9 * Math.PI);
      c.stroke();
    }
  }
  c.restore();
  // 口の輪と、大きな目
  c.strokeStyle = '#f2c14b';
  c.lineWidth = 0.11;
  c.beginPath();
  c.ellipse(0, 0.07, 0.19, 0.07, 0, 0, TAU);
  c.stroke();
  for (const k of [-1, 1]) {
    dot(c, k * 0.23, 0.46, 0.19, '#fff8e8');
    dot(c, k * 0.23, 0.44, 0.1, '#14181a');
  }
}
/** つりざおを持ったお父さん。針は (0.9,-1.8) と (0.5,-1.3) */
function tsuri(c, t) {
  for (const k of [-1, 1]) {
    arm(c, [[k * 0.09, -0.82], [k * 0.14, -0.42], [k * 0.17, -0.03]], 0.15, '#4a5670', '#313a50');
    dot(c, k * 0.19, -0.02, 0.09, '#2a2024', 0.045);
  }
  torso(c, 0.42, -1.38, '#5aa8a0', '#3b7f7c', -0.76);
  neck(c, 0, -1.47, 0.1);
  head(c, 0, -1.57, 0.125, { turn: 0.6, up: 0.3, mouth: 'open', t, long: 1.16 });
  c.strokeStyle = '#2a2024';
  c.lineWidth = 0.012;
  for (const x of [-0.005, 0.085]) {
    c.beginPath();
    c.ellipse(x, -1.575, 0.036, 0.033, 0, 0, TAU);
    c.stroke();
  }
  face(c, P('M-.13 -1.56C-.15 -1.76 .15 -1.76 .13 -1.62C.08 -1.68 .02 -1.68 -.04 -1.66C-.09 -1.65 -.12 -1.62 -.13 -1.56Z'), HAIR, '#241a1c', 0.02, -0.02);
  // さおと、2本の糸と針
  limb(c, [[0.05, -0.9], [0.5, -1.55], [0.96, -2.04]], 0.028, '#8a5a34');
  for (const [x, y0, y1] of [[0.9, -1.98, -1.8], [0.5, -1.55, -1.3]]) {
    limb(c, [[x, y0], [x, y1]], 0.008, '#14181a');
    c.strokeStyle = '#14181a';
    c.lineWidth = 0.013;
    c.beginPath();
    c.arc(x - 0.028, y1, 0.028, 0, Math.PI * 0.95);
    c.stroke();
  }
  arm(c, [[-0.18, -1.28], [-0.26, -1.0], [0.04, -0.9]], 0.1, SKIN, SKIN2);
  arm(c, [[-0.17, -1.3], [-0.24, -1.12]], 0.14, '#5aa8a0', '#3b7f7c');
  arm(c, [[0.18, -1.28], [0.34, -1.1], [0.22, -1.13]], 0.1, SKIN, SKIN2);
  arm(c, [[0.17, -1.3], [0.28, -1.17]], 0.14, '#5aa8a0', '#3b7f7c');
  dot(c, 0.06, -0.92, 0.055, SKIN);
  dot(c, 0.22, -1.14, 0.055, SKIN);
}
/** 朝の太陽。ちょうど黄身の色 */
function taiyou(c) {
  dot(c, 0, 0, 1, '#f39a1e');
  dot(c, 0.06, -0.08, 0.88, '#ffbc2b');
  dot(c, 0.34, -0.38, 0.22, 'rgba(255,255,255,.75)', 0.13, 0.7);
}
/** 平たい雲。白身の形 */
function shiromi(c) {
  c.scale(1.1, 0.6);
  const shape = 'M-1.7 .08C-1.85 -.3 -1.2 -.34 -1 -.44C-.6 -.66 -.2 -.42 .1 -.52C.6 -.68 .9 -.36 1.25 -.34C1.85 -.3 1.9 .16 1.45 .3C1.1 .62 .5 .46 .1 .56C-.4 .7 -.8 .42 -1.2 .42C-1.6 .42 -1.64 .24 -1.7 .08Z';
  face(c, P(shape), '#fffdf6', '#e8dfc8', 0.12, -0.1);
}
/** フライパンを出すお母さん。フライパンのふちは y = -1.0、まん中が x = 0.52 */
function pan(c, t) {
  const y = -1.36;
  const r = 0.122;
  dot(c, -0.13, y - 0.02, 0.085, '#2c2126', 0.09);
  dot(c, -0.02, y - 0.02, r * 1.14, '#2c2126', r * 1.18);
  neck(c, 0, y + 0.1, 0.07);
  torso(c, 0.34, -1.17, '#c8503c', '#963226');
  face(c, P('M-.11 -1.08L.11 -1.08L.12 -.86L.19 -.82L.2 0L-.2 0L-.19 -.82L-.12 -.86Z'), '#fff6e6', '#dccfb8', 0.04, -0.02);
  head(c, 0, y, r, { turn: 0.75, up: 0, mouth: 'smile', t });
  const f = new Path2D();
  f.moveTo(-r * 1.1, y + 0.05);
  f.bezierCurveTo(-r * 1.25, y - r * 1.3, r * 0.5, y - r * 1.55, r * 1.0, y - r * 0.5);
  f.bezierCurveTo(r * 0.5, y - r * 0.75, -r * 0.35, y - r * 0.55, -r * 0.55, y + 0.06);
  f.closePath();
  face(c, f, '#2c2126', '#1c1418', 0.02, -0.03);
  limb(c, [[0.13, -0.962], [0.3, -0.968]], 0.055, '#22242b');
  // 浅いなべを、横から
  face(c, P('M.27 -1H.77L.72 -.925Q.52 -.9 .32 -.925Z'), '#3a3d46', '#22242b', 0.05, -0.02);
  limb(c, [[0.272, -1], [0.768, -1]], 0.016, '#8d919c');
  arm(c, [[0.11, -1.08], [0.14, -0.86], [0.2, -0.955]], 0.07, SKIN, SKIN2);
  arm(c, [[0.11, -1.09], [0.14, -0.95]], 0.11, '#c8503c', '#963226');
  dot(c, 0.205, -0.958, 0.045, SKIN);
}
/** クジラ。背中の穴の下が (0,0)。3.1秒ごとに、しおをふく（拍子は stages.js の beat） */
function kujira(c, t) {
  const q = (((t / 3.1) % 1) + 1) % 1;
  const up = Math.max(0, Math.min(1, (q - 0.3) / 0.12)) * (q > 0.8 ? Math.max(0, 1 - (q - 0.8) / 0.12) : 1);
  if (up > 0.02) {
    const top = -0.3 - 3.5 * up;
    c.save();
    limb(c, [[0, -0.25], [0, top]], 0.24, '#e9f7ff');
    for (const k of [-1, 1]) {
      limb(c, [[0, top + 0.1], [k * 0.55 * up, top - 0.45 * up], [k * 1.15 * up, top + 0.25]], 0.22, '#ffffff');
      limb(c, [[0, top + 0.3], [k * 0.45 * up, top + 0.15], [k * 0.7 * up, top + 0.8 * up]], 0.13, '#e9f7ff');
      for (const [x, y, r] of [[1.35, 0.6, 0.13], [0.95, 1.1, 0.09], [1.5, 0.05, 0.08], [0.45, -0.7, 0.11]]) dot(c, k * x * up, top + y, r, '#ffffff');
    }
    c.restore();
  }
  const body = P('M-1 .08C-1 -.3 -.45 -.42 .15 -.4C.7 -.36 .95 -.08 1.15 -.16C1.2 -.34 1.34 -.5 1.55 -.52C1.5 -.34 1.5 -.3 1.52 -.24C1.6 -.3 1.74 -.28 1.82 -.2C1.62 -.14 1.46 0 1.3 .14C.9 .44 -.9 .5 -1 .08Z');
  c.save();
  c.scale(0.82, 0.9);
  c.translate(-0.36, 0);
  face(c, body, '#2f4a6b', '#1f3350', 0.08, -0.08);
  limb(c, [[-0.72, 0.02], [-0.6, -0.04], [-0.48, 0.02]], 0.05, '#14181a');
  c.restore();
  for (const [x, w] of [[-0.55, 0.45], [0.35, 0.6]]) dot(c, x, 0.36 + Math.sin(t * 3 + x) * 0.02, w, '#dff1f6', 0.07);
}
/** ふうせんガムをふくらます女の子。口の先は (0.12,-1.025) */
function imoutoGum(c, t) {
  arm(c, [[-0.1, -0.83], [-0.22, -0.66], [-0.16, -0.48]], 0.07, SKIN, SKIN2);
  girl(c, t, { shirt: '#f2c14b', shirt2: '#d79a2c', up: 0.05, turn: 0.9, mouth: 'o', eyes: 'shut' });
  arm(c, [[0.1, -0.83], [0.2, -0.66], [0.13, -0.5]], 0.07, SKIN, SKIN2);
  for (const k of [-1, 1]) arm(c, [[k * 0.1, -0.84], [k * 0.17, -0.74]], 0.11, '#f2c14b', '#d79a2c');
}
/** ももいろの気球。まん中が (0,0)、半径 0.7 */
function kikyu(c) {
  const skin = ball(0, 0, 0.7);
  face(c, skin, '#f79ab4', '#e2769a', 0.14, -0.12);
  c.save();
  c.clip(skin);
  c.strokeStyle = 'rgba(214,96,135,.4)';
  c.lineWidth = 0.018;
  for (const w of [0.24, 0.52]) {
    c.beginPath();
    c.ellipse(0, 0.06, w, 0.74, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
  dot(c, 0.28, -0.36, 0.09, 'rgba(255,255,255,.75)', 0.17, 0.7);
  dot(c, 0.43, -0.1, 0.035, 'rgba(255,255,255,.75)');
  face(c, P('M-.13 .68L.13 .68L.09 .78L-.09 .78Z'), '#e2769a');
  limb(c, [[-0.08, 0.78], [-0.1, 0.98]], 0.012, '#6b4b36');
  limb(c, [[0.08, 0.78], [0.1, 0.98]], 0.012, '#6b4b36');
  face(c, P('M-.13 .96H.13L.11 1.14H-.11Z'), '#b9803f', '#8a5a2a', 0.03, -0.02);
}

/** ツール「手のひらに乗る写真の撮り方」も、この絵を使う */
export const LOOKS = {
  moon, soft, tsubame, sagi, hanabi, bus, baaba, oji, kasa, haha, kame, jiji, boushi, miokuri, fune, te, fuusen,
  ball: ballGreen, wa, pinch: imoutoPinch, palm: imoutoPalm, dango: imoutoDango,
  magoi: (c, t) => koi(c, t, '#2b3148', '#161a2a', '#8fa0c4'),
  higoi: (c, t) => koi(c, t, '#e2452f', '#b02c1c', '#ffd9b0'),
  tsuri, taiyou, shiromi, pan, kujira, kikyu, gum: imoutoGum,
  chichi: (c, t, at) => father(c, t, at, false),
  banzai: (c, t, at) => father(c, t, at, true),
};
export const drawThing = (c, th, t, at, st) => {
  c.save();
  LOOKS[th.look](c, t, at, st);
  c.restore();
};
