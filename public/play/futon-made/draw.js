/*
 * 絵。布をはぎ合わせた夜。道のまん中の点線も、ふとんのぬい目も、同じ糸。
 * scene: 車の中（幅 390〜、高さ 300）。road: 息でできる道。
 */
export const C = {
  night: '#131a3f', deep: '#1c2555', sky: '#26347a', cloth: ['#2f3f8c', '#3d4fa0', '#26337a', '#4a5cae', '#35459a'],
  thread: '#f7ecd2', lamp: '#ffcf3a', coral: '#ff8270', tear: '#a5d8f7', skin: '#f7cda8', cheek: '#f0987e', hair: '#241a30', grey: '#c9c6cf',
};
export const TINT = { un: C.lamp, fu: C.coral, gu: C.tear };
const UPHILL = { un: true, fu: false, gu: false };
const TAU = Math.PI * 2;
const FONT = "'Drop','Hiragino Maru Gothic ProN','Hiragino Sans','Noto Sans JP',sans-serif";
export const word = (c, text, x, y, size, color, align = 'center') => {
  c.font = `${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y);
};
const blob = (c, x, y, rx, ry, color, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, TAU);
  c.fill();
};
const box = (c, x, y, w, h, r, color) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (color) {
    c.fillStyle = color;
    c.fill();
  }
};
const line = (c, color, width, dash = []) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.setLineDash(dash);
  c.stroke();
  c.setLineDash([]);
};

/** 走っている外。x0〜x1 の窓の中だけに描く */
function outside(c, x0, x1, y0, y1, t, mood) {
  c.fillStyle = C.sky;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  // 月は、ついてくる
  if (mood) {
    const mx = mood.moon + Math.sin(t * 0.13) * 8;
    blob(c, mx, y0 + 40, 19, 19, C.thread);
    if (mood.age % 2 === 0) blob(c, mx - (mood.age === 6 ? 9 : 15), y0 + 36, 17, 17, C.sky);
  }
  for (let i = 0; i < 9 + (x1 - x0) / 40; i++) blob(c, x0 + (((Math.sin(i * 12.9 + 1) * 4375.8) % 1) + 1) % 1 * (x1 - x0), y0 + 10 + ((((Math.sin(i * 78.2 + 2) * 1758.5) % 1) + 1) % 1) * 72, 1 + (i % 3) * 0.3, 1 + (i % 3) * 0.3, C.thread);
  const hill = (speed, base, high, color, step) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x0, y1);
    for (let x = x0; x <= x1 + 6; x += 6) {
      const q = (x + t * speed) / step;
      c.lineTo(x, base - high * (0.5 + 0.5 * Math.sin(q) * Math.cos(q * 0.43 + 1)));
    }
    c.lineTo(x1, y1);
    c.fill();
  };
  hill(9, y0 + 118, 46, '#1f2b66', 52);
  // 家の明かり
  for (let i = 0; i < 7; i++) {
    const gap = (x1 - x0) + 120;
    const x = x1 + 60 - ((t * 24 + i * (gap / 7) + ((i * 53) % 40)) % gap);
    box(c, x, y0 + 106 + ((i * 29) % 16), 7, 7, 1.5, i % 3 ? C.lamp : C.coral);
  }
  hill(34, y0 + 146, 26, '#172050', 34);
}
/** 街灯の光が通る位相 0〜1。0.5 のとき、顔の上 */
const lampAt = (t) => (t / 3.1) % 1;

function face(c, x, y, r, { age = 5, hair = C.hair, b = 0, mouth = '', lit = 0, open = false, small = false } = {}) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.16);
  // 髪のうしろ
  blob(c, -r * 0.1, -r * 0.14, r * 1.1, r * 1.06, hair);
  if (!small && age >= 8) blob(c, -r * 0.75, r * 0.35, r * 0.42, r * 0.6, hair);
  blob(c, 0, r * 0.08, r, r * 0.92, C.skin);
  if (lit > 0) {
    c.save();
    c.beginPath();
    c.ellipse(0, r * 0.08, r, r * 0.92, 0, 0, TAU);
    c.clip();
    c.globalAlpha = lit * 0.5;
    c.fillStyle = '#ffe9a0';
    c.fillRect(-r + lit * 6, -r, r * 2, r * 2);
    c.restore();
  }
  // 前がみ
  c.fillStyle = hair;
  c.beginPath();
  c.moveTo(-r * 1.02, r * 0.05);
  c.bezierCurveTo(-r * 0.98, -r * 1.1, r * 0.98, -r * 1.1, r * 1.0, r * 0.02);
  if (age <= 6) c.bezierCurveTo(r * 0.7, -r * 0.36, -r * 0.6, -r * 0.4, -r * 1.02, r * 0.05);
  else {
    c.bezierCurveTo(r * 0.75, -r * 0.2, r * 0.45, -r * 0.42, r * 0.1, -r * 0.5);
    c.bezierCurveTo(-r * 0.2, -r * 0.2, -r * 0.7, -r * 0.16, -r * 1.02, r * 0.05);
  }
  c.fill();
  blob(c, -r * 0.52, r * 0.42, r * 0.21, r * 0.14, C.cheek);
  blob(c, r * 0.6, r * 0.4, r * 0.19, r * 0.13, C.cheek);
  const eye = (ex, w) => {
    c.beginPath();
    if (open) {
      blob(c, ex, r * 0.14, r * 0.1, r * 0.13, C.hair);
      return;
    }
    c.moveTo(ex - w, r * 0.14);
    c.quadraticCurveTo(ex, r * 0.31, ex + w, r * 0.14);
    line(c, C.hair, r * 0.065);
    c.beginPath();
    for (const k of [-0.75, 0, 0.75]) {
      c.moveTo(ex + k * w, r * (0.24 - Math.abs(k) * 0.07));
      c.lineTo(ex + k * w * 1.25, r * (0.34 - Math.abs(k) * 0.07));
    }
    line(c, C.hair, r * 0.04);
  };
  eye(-r * 0.32, r * 0.19);
  eye(r * 0.42, r * 0.18);
  // 口: 吐くとき、少しあく。がまんのときは、への字
  const my = r * 0.56;
  if (mouth === 'burst') blob(c, r * 0.05, my, r * 0.2, r * 0.17, '#8c2f35');
  else if (mouth === 'hold') {
    c.beginPath();
    c.moveTo(-r * 0.12, my + r * 0.04);
    c.quadraticCurveTo(r * 0.0, my - r * 0.06, r * 0.08, my + r * 0.02);
    c.quadraticCurveTo(r * 0.14, my + r * 0.06, r * 0.22, my);
    line(c, C.hair, r * 0.05);
  } else blob(c, r * 0.05, my, r * (0.07 + 0.03 * b), r * (0.035 + 0.05 * (1 - b)), '#a8494a');
  c.restore();
}
/** 前の席の頭。turn 1 で、うしろの子を見る */
function grownup(c, x, y, r, { hair, bun = false, turn = 0, eyes = 1, far = false, glass = false, flat = false }) {
  c.save();
  c.translate(x, y);
  if (bun) blob(c, -r * 1.02, -r * 0.35, r * 0.42, r * 0.42, hair);
  blob(c, 0, 0, r, r * 1.05, hair);
  // 顔: ふだんは右（前）を向く。turn で左へ回る
  const fx = r * (0.52 - 1.0 * turn);
  c.beginPath();
  c.ellipse(0, 0, r, r * 1.05, 0, 0, TAU);
  c.clip();
  blob(c, fx, r * 0.22, r * (0.6 + 0.12 * turn), r * 0.76, C.skin);
  c.restore();
  if (turn < 0.35) {
    // 鼻
    c.fillStyle = C.skin;
    c.beginPath();
    c.moveTo(x + r * 0.9, y + r * 0.05);
    c.lineTo(x + r * 1.17, y + r * 0.3);
    c.lineTo(x + r * 0.9, y + r * 0.42);
    c.fill();
    if (!flat) {
      c.beginPath();
      c.moveTo(x + r * 0.62, y + r * 0.08);
      c.lineTo(x + r * 0.62, y + r * 0.2);
      line(c, C.hair, 3);
    }
  } else {
    for (const ex of [-0.78, -0.2]) {
      blob(c, x + r * ex, y + r * 0.12, r * 0.15, r * 0.15 * eyes, '#fff');
      blob(c, x + r * ex - 2, y + r * 0.12, r * 0.07, r * 0.09 * eyes, C.hair);
    }
    c.beginPath();
    c.moveTo(x - r * 0.62, y + r * 0.58);
    c.lineTo(x - r * 0.34, y + r * 0.55);
    line(c, '#a8494a', 2.5);
  }
  if (glass) {
    c.beginPath();
    c.arc(x + r * 0.62, y + r * 0.14, r * 0.24, 0, TAU);
    c.moveTo(x + r * 0.36, y + r * 0.1);
    c.lineTo(x - r * 0.3, y);
    line(c, C.hair, 2);
  }
  if (far) {
    c.globalAlpha = 0.28;
    blob(c, x, y, r * 1.05, r * 1.1, C.deep);
    c.globalAlpha = 1;
  }
}
/** 車の中。W は幅（390 以上）。o: age small b mouth look（0〜1 母がふりむく） doubt after */
export function scene(c, W, t, o) {
  const H = 300;
  const L = (W - 390) / 2; // 左右の余り
  c.fillStyle = C.night;
  c.fillRect(0, 0, W, H);
  const lamp = lampAt(t);
  const lit = Math.max(0, 1 - Math.abs(lamp - 0.5) * 6);
  // 窓は2つ
  const panes = [[Math.max(12, L - 420), L + 226], [L + 246, Math.min(W - 12, L + 800)]];
  for (const [x0, x1] of panes) {
    c.save();
    box(c, x0, 14, x1 - x0, 168, 26);
    c.clip();
    outside(c, x0, x1, 14, 182, t, x0 < L + 100 ? { age: o.age, moon: L + 176 } : null);
    // 街灯
    const lx = x1 + 60 - lamp * (x1 - x0 + 160);
    c.fillStyle = 'rgba(255, 207, 58, 0.2)';
    c.beginPath();
    c.moveTo(lx - 4, 44);
    c.lineTo(lx - 70, 190);
    c.lineTo(lx + 62, 190);
    c.fill();
    c.beginPath();
    c.moveTo(lx + 24, 190);
    c.lineTo(lx + 24, 40);
    c.quadraticCurveTo(lx + 22, 32, lx + 6, 34);
    line(c, '#0f1535', 5);
    blob(c, lx - 2, 38, 11, 6, C.lamp);
    // 息で、窓がくもる
    if (x0 < L + 100) {
      c.globalAlpha = 0.3 * (1 - o.b);
      blob(c, L + 146, 158, 34, 22, C.thread);
      c.globalAlpha = 1;
    }
    c.restore();
    box(c, x0 - 5, 9, x1 - x0 + 10, 178, 30);
    line(c, C.thread, 2, [7, 7]);
  }
  // うしろの席
  box(c, L - 34, 150, 78, 170, 26, '#5a3f5e');
  box(c, L - 24, 160, 58, 150, 20);
  line(c, '#8a6a8c', 1.6, [5, 6]);
  c.fillStyle = '#4d3552';
  c.fillRect(0, 262, W, 40);
  if (o.small) {
    // 下の子。ほんとうに寝ている
    const sb = 0.5 + 0.5 * Math.sin(t * 1.5);
    face(c, L + 40, 172, 25 + (o.age - 8) * 1.2, { age: 6, b: sb, small: true, hair: '#3a2436' });
    blob(c, L + 55, 186, 3 + sb * 6, 3 + sb * 6, 'rgba(220, 240, 255, 0.55)');
  }
  const r = 41 + Math.min(4, (o.age - 5) * 0.6);
  const cx = L + 106 + (o.small ? 12 : 0);
  const sway = Math.sin(t * 0.7) * 2 + (o.jolt ?? 0) * Math.sin(t * 50) * 3;
  // 体の毛布: 息でふくらむ。足のさきは、年でのびる
  const foot = cx + 92 + (o.age - 5) * 15;
  const top = 228 - o.b * 25;
  const quilt = () => {
    c.beginPath();
    c.moveTo(cx - 62, 306);
    c.bezierCurveTo(cx - 60, 236, cx - 22, top + 6, cx + 22, top);
    c.bezierCurveTo(cx + 62, top - 2, cx + 70, 240, foot, 244);
    c.bezierCurveTo(foot + 26, 244, foot + 24, 290, foot + 26, 306);
    c.closePath();
  };
  face(c, cx + sway, 176, r, { age: o.age, b: o.b, mouth: o.mouth, lit, open: o.open, hair: o.hair });
  if (o.age >= 10) {
    // くつ下が、はみ出している
    blob(c, foot + 22, 262, 17, 11, C.thread, -0.3);
    blob(c, foot + 34, 257, 7, 9, C.coral, -0.3);
  }
  quilt();
  c.fillStyle = C.cloth[1];
  c.fill();
  c.save();
  quilt();
  c.clip();
  for (let i = 0; i < 9; i++) {
    c.fillStyle = C.cloth[(i * 2) % 5];
    c.fillRect(cx - 66 + i * 34, 180, 34, 130);
    if (i % 3 === 1) for (let k = 0; k < 8; k++) blob(c, cx - 58 + i * 34 + (k % 2) * 17, 206 + k * 13, 2.6, 2.6, C.thread);
    c.beginPath();
    c.moveTo(cx - 66 + i * 34, 180);
    c.lineTo(cx - 66 + i * 34, 310);
    line(c, C.thread, 1.5, [4, 5]);
  }
  c.restore();
  quilt();
  line(c, C.thread, 2.4, [8, 7]);
  // 前の席
  const m = o.look ?? 0;
  const A = o.after;
  grownup(c, L + 352, 108, 31, { hair: A ? '#3a2a36' : '#1d1828', far: true, glass: !A });
  box(c, L + 318, 142, 84, 170, 24, '#46304b');
  grownup(c, L + 296, 128, 33, { hair: A ? C.grey : '#4a2c2b', bun: true, turn: m, eyes: o.doubt > 1 ? 1.25 : 0.8 });
  box(c, L + 254, 168, 88, 150, 26, '#5a3f5e');
  box(c, L + 264, 178, 68, 140, 20);
  line(c, '#8a6a8c', 1.6, [5, 6]);
  if (foot > L + 240 || o.age >= 10) {
    // 足は、前の席の手前
    blob(c, Math.min(foot + 22, L + 330), 268, 17, 11, C.thread, -0.3);
    blob(c, Math.min(foot + 34, L + 342), 263, 7, 9, C.coral, -0.3);
  }
  // 光がなでる
  if (lit > 0) {
    c.globalAlpha = lit * 0.13;
    c.fillStyle = C.lamp;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
  }
}

/** 息の道。w: { t, road, b, marks }。now は車の位置（0〜1）。sec は画面に入る秒 */
export function road(c, W, H, w, o = {}) {
  const pps = o.pps ?? Math.max(47, Math.min(84, W / 7.6));
  const nx = o.nx ?? Math.min(W * (W < 600 ? 0.26 : 0.3), 300);
  const hi = 74;
  const lo = H - 34;
  const yOf = (b) => lo - b * (lo - hi);
  const xOf = (t) => nx + (t - w.t) * pps;
  c.fillStyle = C.deep;
  c.fillRect(0, 0, W, H);
  // 先の夜空に、ぬい目の星
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const x = ((i * 137 - w.t * 6) % (W + 40) + W + 40) % (W + 40) - 20;
    const y = 12 + ((i * 61) % Math.max(20, H - 60));
    c.moveTo(x - 3, y);
    c.lineTo(x + 3, y);
    c.moveTo(x, y - 3);
    c.lineTo(x, y + 3);
  }
  line(c, 'rgba(247, 236, 210, 0.16)', 1.4);
  // 来るもの: 坂の向きの帯
  for (const m of w.marks) {
    const x0 = xOf(m.t - m.w / 2) - 5;
    const x1 = xOf(m.t + m.w / 2) + 5;
    if (x1 < -80 || x0 > W + 60) continue;
    const up = m.k === 'un';
    const gone = m.r !== 0;
    const inside = w.t >= m.t - m.w / 2 && !gone;
    const right = up ? o.rising : o.falling;
    c.save();
    c.globalAlpha = gone ? (m.r > 0 ? 0.55 : 0.3) : 1;
    const color = TINT[m.k];
    box(c, x0, hi - 14, x1 - x0, lo - hi + 28, 12);
    c.save();
    c.globalAlpha *= inside && right ? 0.5 : 0.17;
    c.fillStyle = color;
    c.fill();
    c.restore();
    c.save();
    c.clip();
    c.beginPath();
    const lean = (x1 - x0) * (up ? -1 : 1) * 1.05;
    for (let y = hi - 80; y < lo + 90; y += 24) {
      c.moveTo(x0, y);
      c.lineTo(x1, y + lean);
    }
    line(c, color, 3, [9, 7]);
    c.restore();
    // 札のかわりに、ふき出し
    const text = o.hideLabels ? '' : m.l;
    c.font = `19px ${FONT}`;
    const tw = Math.max(40, c.measureText(text).width + 44);
    const bx = (x0 + x1) / 2;
    box(c, bx - tw / 2, 14, tw, 34, 17, color);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(bx - 7, 46);
    c.lineTo(bx, 56);
    c.lineTo(bx + 7, 46);
    c.fill();
    word(c, text, bx + 11, 32, 19, C.night);
    // 坂の矢印
    c.beginPath();
    const ax = bx - tw / 2 + 17;
    const s = up ? -1 : 1;
    c.moveTo(ax - 7, 31 - s * 6);
    c.lineTo(ax + 7, 31 + s * 6);
    c.moveTo(ax + 0, 31 + s * 7);
    c.lineTo(ax + 7, 31 + s * 6);
    c.lineTo(ax + 6.5, 31 - s * 1);
    line(c, C.night, 3);
    c.restore();
  }
  // いっぱいと、からっぽ。近づくと、はっきり見える
  if (o.rails) for (const [edge, text, near] of [[1, 'いっぱい', w.b - 0.8], [0, 'からっぽ', 0.2 - w.b]]) {
    c.globalAlpha = 0.3 + Math.max(0, Math.min(1, near * 5)) * 0.7;
    c.beginPath();
    c.moveTo(0, yOf(edge));
    c.lineTo(W, yOf(edge));
    line(c, C.thread, 1.5, [3, 9]);
    word(c, text, W - 10, yOf(edge) + (edge ? -11 : 13), 13, C.thread, 'right');
    c.globalAlpha = 1;
  }
  // 手本の点線
  if (o.guide) {
    const { road: g, see } = o.guide;
    c.beginPath();
    const to = Math.min(g.length - 1, Math.floor((w.t + see) * 20));
    for (let i = Math.max(0, Math.floor((w.t - 1.4) * 20)); i <= to; i++) c.lineTo(xOf(i / 20), yOf(g[i]) - 3);
    c.lineDashOffset = w.t * pps;
    line(c, C.lamp, 5, [3, 13]);
    c.lineDashOffset = 0;
  }
  // 通ってきた道
  const first = Math.max(0, Math.floor((w.t - (nx + 20) / pps) * 20));
  const pts = [];
  for (let i = first; i < w.road.length; i++) pts.push([xOf(i / 20), yOf(w.road[i])]);
  pts.push([nx, yOf(w.b)]);
  cloth(c, pts, H, (x) => (x - nx) / pps + w.t, pps);
  // いま: 小さい車
  const y = yOf(w.b);
  const tilt = Math.max(-0.5, Math.min(0.5, -Math.atan2(w.v * (lo - hi), pps)));
  c.save();
  c.translate(nx, y - 3);
  c.rotate(tilt);
  c.fillStyle = 'rgba(255, 219, 110, 0.5)';
  c.beginPath();
  c.moveTo(16, -9);
  c.lineTo(84, -24);
  c.quadraticCurveTo(92, -7, 84, 10);
  c.fill();
  car(c);
  c.restore();
  if (o.gasp > 0.3 && !w.auto) word(c, w.hold ? 'はなして' : '押して', nx + 6, y - 46, 20, C.lamp);
  // どうして、うたがわれたか。その場所に、しばらく残す
  const q = o.why;
  if (q && w.t - q.t < 2.2) {
    const m = q.mark;
    const text = !m ? (q.why === 'hasty' ? '息が、はやすぎた' : '息が、とまった') : m.flat > m.all / 2 ? '帯の中で、坂がとぎれた' : UPHILL[m.k] ? '黄色い帯は、のぼりで通る' : `${m.k === 'fu' ? '赤い' : '水色の'}帯は、くだりで通る`;
    c.font = `18px ${FONT}`;
    const tw = c.measureText(text).width + 26;
    const x = Math.max(tw / 2 + 6, nx);
    const up = y - 78 > 52 ? y - 78 : y + 26;
    box(c, x - tw / 2, up, tw, 32, 16, m ? TINT[m.k] : C.thread);
    word(c, text, x, up + 17, 18, C.night);
  } else if (w.auto && o.rails) word(c, '体が、かってに息をした', Math.max(112, nx), y - 46, 18, C.lamp);
}
export function car(c) {
  box(c, -19, -17, 37, 13, 5, C.thread);
  c.fillStyle = C.thread;
  c.beginPath();
  c.moveTo(-14, -16);
  c.quadraticCurveTo(-11, -29, -3, -29);
  c.quadraticCurveTo(7, -29, 11, -16);
  c.fill();
  box(c, -9, -25, 7, 8, 2, C.deep);
  box(c, 0, -25, 7, 8, 2, C.deep);
  blob(c, 17, -11, 3, 3, C.lamp);
  blob(c, -10, -4, 5, 5, C.night);
  blob(c, 9, -4, 5, 5, C.night);
  blob(c, -10, -4, 1.8, 1.8, C.thread);
  blob(c, 9, -4, 1.8, 1.8, C.thread);
}
/** はぎ合わせの布の丘。2秒ごとに、ちがう布 */
export function cloth(c, pts, H, timeOf, pps, span = 2) {
  if (pts.length < 2) return;
  const shape = () => {
    c.beginPath();
    c.moveTo(pts[0][0], H + 10);
    for (const [x, y] of pts) c.lineTo(x, y);
    c.lineTo(pts.at(-1)[0], H + 10);
    c.closePath();
  };
  c.save();
  shape();
  c.clip();
  const x0 = pts[0][0];
  const x1 = pts.at(-1)[0];
  const from = Math.floor(timeOf(x0) / span);
  const xAt = (k) => x0 + (k * span - timeOf(x0)) * pps;
  for (let k = from; xAt(k) < x1; k++) {
    const x = xAt(k);
    const wide = span * pps;
    const kind = ((k % 5) + 5) % 5;
    c.fillStyle = C.cloth[kind];
    c.fillRect(x, 0, wide + 1, H + 10);
    if (kind === 1) for (let a = 0; a * 20 < wide; a++) for (let b = 0; b * 20 < H; b++) blob(c, x + 10 + a * 20, 8 + b * 20 + (a % 2) * 10, 2.4, 2.4, 'rgba(247,236,210,.55)');
    if (kind === 3) {
      c.beginPath();
      for (let b = 0; b * 18 < H; b++) {
        c.moveTo(x, 8 + b * 18);
        c.lineTo(x + wide, 8 + b * 18);
      }
      line(c, 'rgba(247,236,210,.22)', 5);
    }
    if (kind === 4) {
      c.beginPath();
      for (let b = -8; b * 22 < H + wide; b++) {
        c.moveTo(x, b * 22);
        c.lineTo(x + wide, b * 22 - wide);
      }
      line(c, 'rgba(165,216,247,.25)', 3);
    }
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, H + 10);
    line(c, 'rgba(247,236,210,.5)', 1.6, [5, 6]);
  }
  c.restore();
  const path = (dy) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy)));
  };
  path(0);
  line(c, C.thread, 4);
  c.lineDashOffset = timeOf(x0) * pps;
  path(12);
  line(c, C.thread, 2.4, [10, 9]);
  c.lineDashOffset = 0;
}

/** 着いたあと。kind: carry おんぶ / side ならんで歩く / alone はだしで歩く */
export function home(c, W, H, t, { kind, age, small, after }) {
  c.fillStyle = C.night;
  c.fillRect(0, 0, W, H);
  const s = Math.min(W / 330, H / 300);
  c.save();
  c.translate(W / 2, H - 30 * s);
  c.scale(s, s);
  blob(c, 96, -216, 25, 25, C.thread);
  for (let i = 0; i < 12; i++) blob(c, -190 + ((i * 97) % 380), -260 + ((i * 53) % 110), 1.6, 1.6, C.thread);
  // 家
  const roof = () => {
    c.beginPath();
    c.moveTo(-196, -128);
    c.lineTo(-118, -190);
    c.lineTo(-34, -128);
    c.closePath();
  };
  box(c, -180, -130, 132, 134, 4, C.cloth[2]);
  roof();
  c.fillStyle = C.cloth[1];
  c.fill();
  roof();
  line(c, C.thread, 2, [6, 6]);
  box(c, -160, -104, 42, 38, 4, C.lamp);
  box(c, -100, -78, 38, 82, 4, C.lamp);
  c.beginPath();
  c.moveTo(-139, -104);
  c.lineTo(-139, -66);
  c.moveTo(-160, -85);
  c.lineTo(-118, -85);
  line(c, C.cloth[2], 3);
  c.fillStyle = 'rgba(255,207,58,.16)';
  c.beginPath();
  c.moveTo(-100, 4);
  c.lineTo(-62, 4);
  c.lineTo(90, 34);
  c.lineTo(-60, 34);
  c.fill();
  c.beginPath();
  c.moveTo(-400, 5);
  c.lineTo(400, 5);
  line(c, C.thread, 2.4, [10, 9]);
  const step = Math.sin(t * 5);
  const x = 60 - Math.min(1, t / 7) * 74;
  const coat = after ? '#8c4a5a' : '#46608f';
  const tall = 1 + (age - 5) * 0.045;
  const legs = (lx, high, w, color, k = 1) => {
    c.beginPath();
    c.moveTo(lx - w * 0.5, -high);
    c.lineTo(lx - w * 0.5 - step * 7 * k, 0);
    c.moveTo(lx + w * 0.5, -high);
    c.lineTo(lx + w * 0.5 + step * 7 * k, 0);
    line(c, color, w * 0.62);
  };
  const adult = (ax, color, hair) => {
    legs(ax, 46, 15, '#222b52');
    box(c, ax - 21, -104, 42, 66, 17, color);
    blob(c, ax, -122 + Math.abs(step), 18, 19, hair);
  };
  const child = (kx, k, hair, feet) => {
    legs(kx, 20 * k, 9 * k, feet ?? C.skin, 0.8);
    box(c, kx - 12 * k, -54 * k, 24 * k, 38 * k, 10 * k, C.lamp);
    blob(c, kx, -66 * k + Math.abs(step), 15 * Math.sqrt(k), 15 * Math.sqrt(k), hair);
  };
  if (kind === 'carry') {
    adult(x, coat, after ? '#3a2a36' : '#1d1828');
    const dy = Math.abs(step) * 1.5;
    c.save();
    c.translate(x + 20, -88 + dy);
    c.scale(tall, tall);
    // 背中の子
    c.beginPath();
    c.moveTo(6, 22);
    c.lineTo(-8, 40);
    line(c, '#35459a', 12);
    blob(c, -14, 45, 8, 5, C.thread);
    box(c, -6, -14, 27, 42, 13, C.lamp);
    c.beginPath();
    c.moveTo(4, -4);
    c.lineTo(-20, 4);
    line(c, C.lamp, 10);
    blob(c, 1, -25, 17, 17, C.hair);
    blob(c, -5, -21, 12, 12, C.skin);
    c.beginPath();
    c.moveTo(-13, -21);
    c.quadraticCurveTo(-10, -17, -7, -21);
    line(c, C.hair, 2);
    c.restore();
  } else {
    if (!after) adult(x + 64, coat, '#1d1828');
    child(x - 6, kind === 'alone' ? tall : 1.45, C.hair, kind === 'alone' ? C.skin : '#222b52');
    if (kind === 'alone') word(c, 'つめたい', x - 6, -118 * Math.max(0.9, tall * 0.85), 17, C.tear);
    if (after) adult(x + 64, coat, '#3a2a36');
  }
  if (small && kind !== 'alone') {
    blob(c, x + 116, -122, 17, 18, '#4a2c2b');
    blob(c, x + 131, -128, 8, 8, '#4a2c2b');
    legs(x + 116, 44, 14, '#222b52', -1);
    box(c, x + 97, -104, 38, 64, 16, '#7a4460');
    blob(c, x + 100, -92, 12, 12, '#3a2436');
  }
  c.restore();
}

/** ひと晩の道を、1枚に。何段かに折りかえす */
export function whole(c, W, H, data, { rows = 3 } = {}) {
  c.fillStyle = C.deep;
  c.fillRect(0, 0, W, H);
  const n = data.length;
  const rh = H / rows;
  const per = Math.ceil(n / rows);
  const pps = (W / per) * 20;
  for (let r = 0; r < rows; r++) {
    c.save();
    c.beginPath();
    c.rect(0, r * rh, W, rh + 2);
    c.clip();
    c.translate(0, r * rh);
    c.fillStyle = r % 2 ? C.night : C.deep;
    c.fillRect(0, 0, W, rh + 2);
    const pts = [];
    for (let i = r * per; i <= Math.min(n - 1, (r + 1) * per); i++) pts.push([((i - r * per) * W) / per, rh * 0.8 - data[i] * rh * 0.6]);
    cloth(c, pts, rh, (x) => (x / W) * (per / 20) + (r * per) / 20, pps, 3);
    if (r === rows - 1 && pts.length) {
      c.translate(Math.min(W - 24, pts.at(-1)[0]), pts.at(-1)[1] - 2);
      c.scale(Math.max(1, rh / 120), Math.max(1, rh / 120));
      car(c);
    }
    c.restore();
  }
}
