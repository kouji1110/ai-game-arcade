/*
 * 押し入れにしまうの絵: たたんだふとん・ふすま・紺の押し入れ（ポスターと同じ）。
 * 荷物も、ボタンも、結果の1行も、みんなたたんだふとん。game.js の ctx・C・W などをそのまま使う。
 */
'use strict';

// red は、クリームの大きな字をのせるときの朱
const FUTON = { coral: '#ff6c54', red: '#ee523a', cream: '#fdf1dc', blue: '#6f94e6', sky: '#b7cbf8', navy: '#22357f', deep: '#0b1132', line: '#5a70bd' };
const ROCK = 'Rock, "Hiragino Maru Gothic ProN", "Hiragino Sans", "Noto Sans JP", sans-serif';
// ふとんの柄。となりとまざらないように、色と柄の組み合わせで12とおり
const COVERS = [
  { base: FUTON.coral },
  { base: FUTON.cream, pat: 'dots', ink: FUTON.blue },
  { base: FUTON.blue },
  { base: FUTON.sky, pat: 'check', ink: '#6f94e6' },
  { base: FUTON.cream },
  { base: FUTON.coral, pat: 'stripes', ink: '#ffd9c4' },
  { base: FUTON.blue, pat: 'dots', ink: FUTON.cream },
  { base: FUTON.cream, pat: 'stripes', ink: FUTON.coral },
  { base: '#ffb49c' },
  { base: FUTON.sky },
  { base: FUTON.coral, pat: 'dots', ink: FUTON.cream },
  { base: FUTON.blue, pat: 'stripes', ink: '#c4d5fb' },
];

/** 柄を、いま切りぬいてある所いっぱいに */
function coverPattern(c, cover, x, y, w, h, u) {
  if (!cover.pat) return;
  c.fillStyle = cover.ink;
  if (cover.pat === 'stripes') for (let i = u * 0.16; i < w; i += u * 0.5) c.fillRect(x + i, y, u * 0.13, h);
  else if (cover.pat === 'check') {
    c.globalAlpha *= 0.45;
    for (let i = 0; i < w; i += u * 0.5) c.fillRect(x + i, y, u * 0.25, h);
    for (let j = 0; j < h; j += u * 0.5) c.fillRect(x, y + j, w, u * 0.25);
    c.globalAlpha /= 0.45;
  } else {
    for (let j = 0, n = 0; j < h + u; j += u * 0.25, n++) {
      for (let i = n % 2 ? u * 0.25 : 0; i < w + u; i += u * 0.5) {
        c.beginPath();
        c.arc(x + i + u * 0.125, y + j + u * 0.125, u * 0.066, 0, 7);
        c.fill();
      }
    }
  }
}

const pieceCache = new Map();
/** 荷物1つの絵。マスの形にたたんだふとん。折り目の側（右）は丸く、かさなりの線が左から入る */
function pieceImage(shape, cell, cover, r) {
  const key = shape.join(';') + '|' + cell + '|' + COVERS.indexOf(cover) + '|' + r.toFixed(2);
  if (pieceCache.has(key)) return pieceCache.get(key);
  if (pieceCache.size > 240) pieceCache.clear();
  const w = Math.max(...shape.map((q) => q[0])) + 1;
  const h = Math.max(...shape.map((q) => q[1])) + 1;
  const cv = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * cell * r), height: Math.ceil(h * cell * r) });
  const c = cv.getContext('2d');
  c.scale(r, r);
  const set = new Set(shape.map((q) => q.join()));
  const has = (x, y) => set.has(x + ',' + y);
  const union = (inset) => {
    const p = new Path2D();
    for (const [cx, cy] of shape) {
      const [l, rt, up, dn] = [has(cx - 1, cy), has(cx + 1, cy), has(cx, cy + 1), has(cx, cy - 1)];
      const x0 = cx * cell + (l ? -0.5 : inset);
      const x1 = (cx + 1) * cell - (rt ? -0.5 : inset);
      const y0 = (h - 1 - cy) * cell + (up ? -0.5 : inset);
      const y1 = (h - cy) * cell - (dn ? -0.5 : inset);
      const big = cell * 0.36;
      const small = cell * 0.13;
      p.roundRect(x0, y0, x1 - x0, y1 - y0, [!l && !up ? small : 0, !rt && !up ? big : 0, !rt && !dn ? big : 0, !l && !dn ? small : 0]);
    }
    return p;
  };
  const edge = Math.max(1, cell * 0.036);
  c.fillStyle = FUTON.deep;
  c.fill(union(0));
  c.clip(union(edge));
  c.fillStyle = cover.base;
  c.fillRect(0, 0, w * cell, h * cell);
  coverPattern(c, cover, 0, 0, w * cell, h * cell, cell);
  for (const [cx, cy] of shape) {
    const x = cx * cell;
    const y = (h - 1 - cy) * cell;
    // 上のふちはあかるく、下のふちはかげる。1つの荷物は、1枚につながって見えるように
    c.fillStyle = 'rgba(255,255,255,0.34)';
    if (!has(cx, cy + 1)) c.fillRect(x, y, cell + 0.5, cell * 0.12);
    c.fillStyle = 'rgba(30,14,70,0.22)';
    if (!has(cx, cy - 1)) c.fillRect(x, y + cell * 0.85, cell + 0.5, cell * 0.15);
    // マスの数がかぞえられるように、縫い目
    c.fillStyle = 'rgba(11,17,50,0.5)';
    const thin = Math.max(1, cell * 0.026);
    for (let k = 0.1; k < 0.9; k += 0.17) {
      if (has(cx, cy - 1)) c.fillRect(x + cell * k, y + cell - thin / 2, cell * 0.095, thin);
      if (has(cx + 1, cy)) c.fillRect(x + cell - thin / 2, y + cell * k, thin, cell * 0.095);
    }
    // たたんだ、かさなりの線は、左のはしだけ
    if (!has(cx - 1, cy)) c.fillRect(x, y + cell * 0.48, cell * 0.36, thin);
  }
  pieceCache.set(key, cv);
  return cv;
}
/** (ox, oy) は左下のマスの左下 */
function drawPiece(shape, ox, oy, cell, cover, opts) {
  const o = opts || {};
  const r = Math.max(1, ctx.getTransform().a);
  const cv = pieceImage(shape, cell, cover, r);
  ctx.save();
  ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
  ctx.drawImage(cv, ox, oy - cv.height / r, cv.width / r, cv.height / r);
  ctx.restore();
}
/** 形のまわりだけの線。落ちる所のめじるし */
function ghost(shape, ox, oy, cell, color, dashed, thick) {
  const set = new Set(shape.map((q) => q.join()));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = thick ? 5 : 3.5;
  ctx.lineCap = 'round';
  ctx.setLineDash(dashed ? [1, 9] : []);
  ctx.beginPath();
  for (const [cx, cy] of shape) {
    const x = ox + cx * cell;
    const y = oy - (cy + 1) * cell;
    for (const [dx, dy, a, b, c2, d] of [[0, 1, 0, 0, 1, 0], [0, -1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) {
      if (set.has(cx + dx + ',' + (cy + dy))) continue;
      ctx.moveTo(x + a * cell, y + b * cell);
      ctx.lineTo(x + c2 * cell, y + d * cell);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** 横に長い、たたんだふとん1枚。side は折り目のある側（1 が右） */
function futon(x, y, w, h, cover, side = 1, down = false) {
  const f = typeof cover === 'string' ? { base: cover } : cover;
  const s = side;
  const cx = x + w / 2;
  const hw = w / 2;
  const cy = y + h / 2 + (down ? 2 : 0);
  const fold = Math.min(h * 0.46, w * 0.2);
  const shape = (g) => {
    ctx.beginPath();
    ctx.moveTo(cx - s * (hw - 4), cy - h / 2 - g);
    ctx.lineTo(cx + s * (hw - fold), cy - h / 2 - g);
    ctx.bezierCurveTo(cx + s * (hw + fold * 0.32 + g), cy - h / 2 - g, cx + s * (hw + fold * 0.32 + g), cy + h / 2 + g, cx + s * (hw - fold), cy + h / 2 + g);
    ctx.lineTo(cx - s * (hw - 4), cy + h / 2 + g);
    ctx.quadraticCurveTo(cx - s * (hw + 3 + g), cy + h * 0.27, cx - s * (hw - 3), cy);
    ctx.quadraticCurveTo(cx - s * (hw + 3 + g), cy - h * 0.27, cx - s * (hw - 4), cy - h / 2 - g);
    ctx.closePath();
  };
  ctx.save();
  shape(2.5);
  ctx.fillStyle = FUTON.deep;
  ctx.fill();
  shape(0);
  ctx.fillStyle = f.base;
  ctx.fill();
  ctx.clip();
  coverPattern(ctx, f, x - 4, y, w + 8, h, h * 0.8);
  ctx.fillStyle = f.base === FUTON.navy ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.32)';
  ctx.fillRect(x - 20, y, w + 40, h * 0.1);
  ctx.fillStyle = 'rgba(30,14,70,0.2)';
  ctx.fillRect(x - 20, y + h * 0.88 + (down ? 2 : 0), w + 40, h * 0.14);
  ctx.restore();
  // かさなりの線は、はしだけ（字にかからない）
  ctx.strokeStyle = f.base === FUTON.navy ? '#7f95dd' : 'rgba(11,17,50,0.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s * (hw - 4), cy);
  ctx.lineTo(cx - s * (hw - Math.min(17, w * 0.1)), cy);
  ctx.stroke();
}

/** ふすまの絵（クリームの紙に、青い山なみ）。(x, y, w, h) は、2枚をあわせた広さ */
function hills(x, y, w, h) {
  const at = (u, v) => [x + w * u, y + h * v];
  const curve = (list, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(...at(-0.05, list[0][1]));
    for (const [a, b, c2, d, e, f] of list[1]) ctx.bezierCurveTo(...at(a, b), ...at(c2, d), ...at(e, f));
    ctx.lineTo(...at(1.05, 1.05));
    ctx.lineTo(...at(-0.05, 1.05));
    ctx.fill();
  };
  ctx.fillStyle = FUTON.cream;
  ctx.fillRect(x, y, w, h);
  curve([[0, 0.8], [[0.14, 0.62, 0.26, 0.7, 0.4, 0.77], [0.55, 0.7, 0.68, 0.58, 0.8, 0.67], [0.92, 0.77, 0.98, 0.72, 1.05, 0.7]]], '#8ea6e2');
  curve([[0, 0.88], [[0.16, 0.8, 0.26, 0.8, 0.4, 0.9], [0.6, 0.8, 0.82, 0.76, 1.05, 0.87]]], FUTON.navy);
}
/**
 * ふすま1枚。side は -1 が左、1 が右。edge(v) は、まん中がわのふちの x（v は上から 0〜1）。
 * scene は、2枚にまたがる絵の広さ。ふとんに押されて、まん中が開く。
 */
function fusuma(side, outer, y, h, edge, scene, knob) {
  const rim = Math.min(8, h * 0.012 + 2);
  const line = (inset, t0, t1) => {
    for (let i = 0; i <= 24; i++) {
      const v = t0 + ((t1 - t0) * i) / 24;
      ctx.lineTo(edge(v) + side * inset, y + h * v);
    }
  };
  ctx.save();
  ctx.fillStyle = '#070b20';
  ctx.beginPath();
  ctx.moveTo(outer, y);
  line(0, 0, 1);
  ctx.lineTo(outer, y + h);
  ctx.fill();
  const [a, b] = [rim / h, 1 - rim / h];
  ctx.beginPath();
  ctx.moveTo(outer - side * rim, y + rim);
  line(rim, a, b);
  ctx.lineTo(outer - side * rim, y + h - rim);
  ctx.closePath();
  ctx.clip();
  hills(...scene);
  ctx.restore();
  if (!knob) return;
  const kx = edge(0.5) + side * knob * 1.75;
  ctx.fillStyle = '#070b20';
  ctx.strokeStyle = FUTON.line;
  ctx.lineWidth = Math.max(2, knob * 0.16);
  ctx.beginPath();
  ctx.ellipse(kx, y + h * 0.5, knob * 0.8, knob, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
}

/**
 * 詰めこみすぎた押し入れ。ふすま2枚のあいだから、字を書いたふとんがはみ出す（ポスターの形）。
 * rows = [{ t, h, cover, ink }]。half は、まん中のあいだの半分の広さ。bleed は、ふすまが絵の外へはみ出す分
 */
function stuffed(x, y, w, rows, half, bleed) {
  const h = rows.reduce((n, r) => n + r.h, 0) + 12;
  const cx = x + w / 2;
  const k = (v) => Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, v))), 0.9);
  const gap = (v) => half * (0.78 + 0.22 * k(v));
  ctx.fillStyle = FUTON.deep;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = FUTON.navy;
  ctx.fillRect(x, y - 14, w, 14);
  ctx.fillRect(x, y + h, w, 14);
  ctx.fillStyle = FUTON.line;
  ctx.fillRect(x, y - 3, w, 3);
  ctx.fillRect(x, y + h, w, 3);
  const knob = Math.min(24, (w / 2 - half) * 0.22);
  for (const s of [-1, 1]) fusuma(s, cx + s * (w / 2 + bleed), y, h, (v) => cx + s * gap(v), [x, y, w, h], knob);
  let at = y + 6;
  const items = rows.map((r, i) => {
    const m = (at + r.h / 2 - y) / h;
    const q = { r, i, y: at, hw: gap(m) + 10 * k(m), dx: [3, -5, 6, -4, 5, -6][i % 6] * k(m), a: [0, 0.012, -0.012, 0.01, -0.008, 0][i % 6] };
    at += r.h;
    return q;
  });
  // はしから順に。まん中ほど手前に出る
  const mid = (rows.length - 1) / 2;
  items.sort((a, b) => Math.abs(b.i - mid) - Math.abs(a.i - mid)).forEach((q) => {
    ctx.save();
    ctx.translate(cx + q.dx, q.y + q.r.h / 2);
    ctx.rotate(q.a);
    futon(-q.hw, -q.r.h / 2 - 1.5, q.hw * 2, q.r.h + 3, q.r.cover, q.i % 2 ? 1 : -1);
    const want = q.r.h * 0.66;
    ctx.font = '400 ' + want + 'px ' + ROCK;
    const tw = ctx.measureText(q.r.t).width;
    const room = q.hw * 2 - Math.min(q.r.h * 0.9, 74);
    const px = tw > room ? (want * room) / tw : want;
    text(q.r.t, 0, 1, px, q.r.ink, 'center', ROCK, '400');
    ctx.restore();
  });
  return h;
}

/** 知らせの紙。クリームのふとん1枚（中にボタンを置けるように、かどだけ丸い） */
function quilt(x, y, w, h) {
  ctx.fillStyle = FUTON.deep;
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 3, w + 6, h + 6, [12, 44, 44, 12]);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [9, 42, 42, 9]);
  ctx.clip();
  ctx.fillStyle = FUTON.cream;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(30,14,70,0.14)';
  ctx.fillRect(x, y + h - 10, w, 10);
  ctx.restore();
}
