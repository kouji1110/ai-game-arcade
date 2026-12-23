/*
 * 重箱づめの見た目: 黒と朱の漆、金のふち、そこにぎっしり詰めたおせち（ポスターと同じ）。
 * 札は、大きな数の字のすきまに料理を詰めた1マス。game.js の変数（ctx・C・SUITS など）をそのまま使う。
 */
'use strict';

const URUSHI = { ink: '#140d0c', deep: '#0d0807', red: '#a8161c', shu: '#cf2226', gold: '#d9a441', cream: '#f3e4c3' };
const KAI = "Kai, 'Hiragino Mincho ProN', 'Yu Mincho', serif";

// ---------- 料理 ----------
const URU = {
  dot(c, x, y, r, f) {
    c.fillStyle = f;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  },
  // 紅: えび。頭のほうが太く、しまがあって、しっぽがひらく
  ebi(c, x, y, r, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const n = r > 6 ? 7 : 4;
    const q = r * 0.58;
    c.lineCap = 'butt';
    for (let k = 0; k < n; k++) {
      const u = 0.35 + (k * 4.1) / n;
      const w = r * (0.84 - (0.5 * k) / n);
      c.strokeStyle = '#ffd9c6';
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, q, u - 0.02, u + 4.1 / n + 0.03);
      c.stroke();
      c.strokeStyle = k ? '#d63a2c' : '#c1261f';
      c.beginPath();
      c.arc(0, 0, q, u, u + (4.1 / n) * 0.8);
      c.stroke();
    }
    c.translate(Math.cos(4.5) * q, Math.sin(4.5) * q);
    c.rotate(4.5 + 1.75);
    c.fillStyle = '#c1261f';
    for (const s of [-0.5, 0.5]) {
      c.beginPath();
      c.ellipse(r * 0.3 * Math.cos(s), r * 0.3 * Math.sin(s), r * 0.34, r * 0.14, s, 0, 7);
      c.fill();
    }
    c.restore();
  },
  // 金: 伊達巻
  date(c, x, y, r, a) {
    URU.dot(c, x, y, r, '#eebb52');
    URU.spin(c, x, y, r, a, '#7a4512');
  },
  // 黒: 黒豆
  mame(c, x, y, r) {
    URU.dot(c, x, y, r, '#352629');
    URU.dot(c, x + r * 0.12, y + r * 0.12, r * 0.8, '#1d1214');
    c.strokeStyle = '#f3e4c3';
    c.lineWidth = Math.max(0.8, r * 0.15);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y, r * 0.6, 3.5, 4.5);
    c.stroke();
  },
  // 緑: 昆布巻き
  kobu(c, x, y, r, a) {
    URU.dot(c, x, y, r, '#2f7a4c');
    URU.spin(c, x, y, r, a, '#d8edb8');
  },
  spin(c, x, y, r, a, line) {
    c.strokeStyle = line;
    c.lineWidth = Math.max(0.8, r * 0.14);
    c.lineCap = 'round';
    c.beginPath();
    for (let u = 0; u < 13; u += 0.25) {
      const q = (r * 0.84 * u) / 13;
      c.lineTo(x + Math.cos(a + u) * q, y + Math.sin(a + u) * q);
    }
    c.stroke();
  },
};
// 色ごとの、敷いた所・詰めるもの・いちばん大きいもの・数の字の色
const URU_SUIT = [
  { bed: '#f6dcc4', item: URU.ebi, big: 19, glyph: '#140d0c' },
  { bed: '#6e3f0e', item: URU.date, big: 19, glyph: '#cf2226' },
  { bed: '#0a0606', item: URU.mame, big: 12, glyph: '#dd2f2c' },
  { bed: '#0f2b1a', item: URU.kobu, big: 17, glyph: '#dd2f2c' },
];

/** 札の絵を1枚、128×128 の升目で。数の字を大きくおき、そのすきまに、大きいものから詰める（n が 0 なら料理だけ）。 */
const uruCache = new Map();
// 字の形がとどいたら、描きなおす
if (document.fonts) document.fonts.load('800 92px Kai', '一').then(() => uruCache.clear(), () => {});
function uruPicture(card, seed = 0) {
  const key = card.s * 10 + card.n + seed * 100;
  if (uruCache.has(key)) return uruCache.get(key);
  const N = 128;
  const K = 2.4;
  const su = URU_SUIT[card.s];
  const cv = Object.assign(document.createElement('canvas'), { width: N * K, height: N * K });
  const c = cv.getContext('2d');
  c.scale(K, K);
  const rnd = mulberry32(hash(key + 11));
  const font = `800 92px ${KAI}`;
  const ch = NUM[card.n];
  const place = (g) => {
    g.font = font;
    g.textAlign = 'center';
    const m = g.measureText(ch);
    return [N / 2, N / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2];
  };
  // 字の形をはかる
  const mask = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
  mask.lineJoin = 'round';
  mask.lineWidth = 9;
  const at = place(mask);
  mask.strokeText(ch, ...at);
  mask.fillText(ch, ...at);
  const d = mask.getImageData(0, 0, N, N).data;
  // 字からの近さ（4近傍をくり返して広げる、おおまかな距離）
  const far = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) far[i] = d[i * 4 + 3] > 40 ? 0 : 99;
  const pass = (from, to, step) => {
    for (let i = from; i !== to; i += step) {
      const x = i % N;
      const look = (j, w, ok) => ok && far[j] + w < far[i] && (far[i] = far[j] + w);
      look(i - step, 1, step > 0 ? x > 0 : x < N - 1);
      look(i - N * step, 1, i - N * step >= 0 && i - N * step < N * N);
      look(i - N * step - step, 1.41, i - N * step - step >= 0 && i - N * step - step < N * N && (step > 0 ? x > 0 : x < N - 1));
      look(i - N * step + step, 1.41, i - N * step + step >= 0 && i - N * step + step < N * N && (step > 0 ? x < N - 1 : x > 0));
    }
  };
  pass(0, N * N, 1);
  pass(N * N - 1, -1, -1);
  c.fillStyle = su.bed;
  c.fillRect(0, 0, N, N);
  const put = [];
  for (let r = su.big; r >= 2.6; r *= 0.84) {
    for (let k = 0; k < 260; k++) {
      const x = -4 + rnd() * (N + 8);
      const y = -4 + rnd() * (N + 8);
      const i = Math.min(N - 1, Math.max(0, y | 0)) * N + Math.min(N - 1, Math.max(0, x | 0));
      if (far[i] < r) continue;
      if (put.every((o) => Math.hypot(o[0] - x, o[1] - y) > o[2] + r - 0.6)) put.push([x, y, r]);
    }
  }
  for (const [x, y, r] of put) su.item(c, x, y, r, rnd() * 6.28);
  // 字: 黒いふち、金、漆
  place(c);
  c.lineJoin = 'round';
  for (const [w, color] of [[13, '#0d0807'], [6.6, card.s === 0 ? '#c98d27' : '#e9bb5a']]) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.strokeText(ch, ...at);
  }
  c.fillStyle = su.glyph;
  c.fillText(ch, ...at);
  uruCache.set(key, cv);
  return cv;
}

// ---------- 道具 ----------
function kai(str, x, y, size, color, align, maxW) {
  ctx.font = `800 ${size}px ${KAI}`;
  if (maxW) {
    const w = ctx.measureText(str).width;
    if (w > maxW) ctx.font = `800 ${(size * maxW) / w}px ${KAI}`;
  }
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
/** 金の細い2本線でふちどった、漆の面 */
function lacquer(c, x, y, w, h, r, fill, inset) {
  c.fillStyle = fill;
  sub(c, x, y, w, h, r);
  c.fill();
  c.strokeStyle = URUSHI.gold;
  c.lineWidth = 2;
  sub(c, x + 1, y + 1, w - 2, h - 2, Math.max(1, r - 1));
  c.stroke();
  if (!inset) return;
  c.lineWidth = 0.9;
  sub(c, x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(1, r - inset));
  c.stroke();
}

/** 終わりの、のし紙。格がのぼるほど、結ぶものがりっぱになる: 輪ゴム → 紅白 → 金 */
function drawNoshi(x, y, w, h, rank, p, at = 0.56) {
  ctx.fillStyle = '#fbf4e4';
  ctx.fillRect(x, y, w, h);
  const my = y + h * at;
  const cord = (dy, color, thick) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(x, my + dy);
    ctx.lineTo(x + w * p, my + dy);
    ctx.stroke();
  };
  if (rank === 0) {
    cord(0, '#c79a4e', 5);
    return my;
  }
  const n = [0, 3, 5, 5, 7][rank];
  const mix = rank >= 3 ? [URUSHI.gold, URUSHI.shu] : ['#c8c0b0', URUSHI.shu];
  for (let i = 0; i < n; i++) cord((i - (n - 1) / 2) * 4.2, mix[i < n / 2 ? 0 : 1], 3);
  if (p < 1) return my;
  // 結び目
  ctx.lineWidth = 3;
  const cx = x + w / 2;
  for (let i = 0; i < Math.min(4, n); i++) {
    for (const s of [-1, 1]) {
      ctx.strokeStyle = mix[s < 0 ? 0 : 1];
      ctx.beginPath();
      ctx.ellipse(cx + s * (15 + i * 1.5), my - 9 - i * 1.5, 13 + i * 3.4, 8 + i * 2.6, s * 0.5, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, my);
      ctx.quadraticCurveTo(cx + s * (16 + i * 2), my + 8, cx + s * (26 + i * 5), my + 20 + i);
      ctx.stroke();
    }
  }
  URU.dot(ctx, cx, my - 1, 6, mix[1]);
  return my;
}
