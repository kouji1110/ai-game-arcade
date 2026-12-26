/*
 * 重箱づめの見た目: 黒と朱の漆、金のふち、そこにぎっしり詰めたおせち（ポスターと同じ）。
 * カードは、数だけ料理の入った1マス（五なら黒豆が5つ、一は大きな1つ）。数と色の字は、左右のすみの漆の板に。game.js の変数（ctx・C・SUITS など）をそのまま使う。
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
    // 鬼すだれで巻いた、ぎざぎざのふち
    c.fillStyle = r > 25 ? '#9a5a17' : '#eebb52';
    c.beginPath();
    for (let k = 0; k <= 56; k++) {
      const q = r * (r > 25 && k % 4 > 1 ? 0.93 : 1.03);
      c.lineTo(x + Math.cos((k * Math.PI) / 28) * q, y + Math.sin((k * Math.PI) / 28) * q);
    }
    c.fill();
    URU.dot(c, x, y, r * 0.92, '#ffd96b');
    URU.spin(c, x, y, r * (r > 25 ? 0.98 : 1), a, '#7a4512');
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
  // ---- 数だけ入れるもの ----
  // 紅: 紅白かまぼこ
  kama(c, x, y, r, a) {
    c.save();
    c.translate(x, y + r * 0.36);
    c.rotate(a);
    const half = (q, f) => {
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(-q, r * 0.34);
      c.bezierCurveTo(-q * 1.04, -q * 1.28, q * 1.04, -q * 1.28, q, r * 0.34);
      c.closePath();
      c.fill();
    };
    c.translate(r * 0.06, r * 0.1);
    half(r, 'rgba(60,5,10,.35)');
    c.translate(-r * 0.06, -r * 0.1);
    half(r, '#f0838c');
    half(r * 0.78, '#fffaf0');
    c.restore();
  },
  // 金: 栗のきんとん
  kuri(c, x, y, r, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const body = (q, f) => {
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(0, -q);
      c.bezierCurveTo(q * 0.22, -q * 0.74, q * 1.2, -q * 0.62, q * 1.08, q * 0.26);
      c.quadraticCurveTo(q * 0.8, q * 0.84, 0, q * 0.84);
      c.quadraticCurveTo(-q * 0.8, q * 0.84, -q * 1.08, q * 0.26);
      c.bezierCurveTo(-q * 1.2, -q * 0.62, -q * 0.22, -q * 0.74, 0, -q);
      c.fill();
    };
    body(r, '#7a4512');
    body(r * 0.87, '#ffd84d');
    c.fillStyle = '#c67a1e';
    c.beginPath();
    c.ellipse(0, r * 0.5, r * 0.74, r * 0.22, 0, 0, 7);
    c.fill();
    c.strokeStyle = '#fff6c9';
    c.lineWidth = r * 0.13;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(r * 0.05, r * 0.05, r * 0.56, 3.5, 4.4);
    c.stroke();
    c.restore();
  },
  // 緑: きぬさや
  saya(c, x, y, r, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a - 0.6);
    const L = r * 1.16;
    const pod = (q, h, f) => {
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(-q, 0);
      c.quadraticCurveTo(-q * 0.2, -h * 1.5, q, -h * 0.1);
      c.quadraticCurveTo(q * 0.1, h * 1.5, -q, 0);
      c.fill();
    };
    pod(L, r * 0.72, '#143d22');
    pod(L * 0.9, r * 0.56, '#b7dd62');
    for (const [q, k] of [[-0.36, 0.15], [0, 0.19], [0.36, 0.15]]) URU.dot(c, q * L, r * 0.02, k * r, '#7fae35');
    c.strokeStyle = '#143d22';
    c.lineWidth = r * 0.14;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-L, 0);
    c.lineTo(-L - r * 0.18, -r * 0.16);
    c.stroke();
    c.restore();
  },
  // 黒の一: 花の切りこみのある しいたけ
  shii(c, x, y, r) {
    URU.dot(c, x + 2, y + 4, r, 'rgba(0,0,0,.35)');
    URU.dot(c, x, y, r, '#5a3524');
    URU.dot(c, x, y - r * 0.04, r * 0.9, '#2c1a17');
    for (let k = 0; k < 3; k++) {
      c.save();
      c.translate(x, y - r * 0.04);
      c.rotate((k * Math.PI) / 3 + 0.26);
      c.fillStyle = '#f3e4c3';
      c.beginPath();
      c.moveTo(-r * 0.72, 0);
      c.quadraticCurveTo(0, -r * 0.24, r * 0.72, 0);
      c.quadraticCurveTo(0, r * 0.24, -r * 0.72, 0);
      c.fill();
      c.restore();
    }
  },
  // 緑の一: 昆布巻き。かんぴょうで結んである
  maki(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.28);
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.beginPath();
    c.roundRect(-r * 1.02, -r * 0.5, r * 2.2, r * 1.16, r * 0.3);
    c.fill();
    c.fillStyle = '#173d25';
    c.beginPath();
    c.roundRect(-r * 1.1, -r * 0.6, r * 2.1, r * 1.16, r * 0.3);
    c.fill();
    c.fillStyle = '#7fae35';
    c.beginPath();
    c.ellipse(r * 0.94, 0, r * 0.3, r * 0.58, 0, 0, 7);
    c.fill();
    c.save();
    c.translate(r * 0.94, 0);
    c.scale(0.5, 1);
    URU.spin(c, 0, 0, r * 0.56, 0, '#173d25');
    c.restore();
    c.fillStyle = '#f6dc8e';
    c.fillRect(-r * 0.32, -r * 0.62, r * 0.34, r * 1.2);
    c.strokeStyle = '#f6dc8e';
    c.lineWidth = r * 0.17;
    c.lineCap = 'round';
    for (const d of [-1, 1]) {
      c.beginPath();
      c.moveTo(-r * 0.15, -r * 0.08);
      c.quadraticCurveTo(-r * 0.15 + d * r * 0.5, -r * 0.6, -r * 0.15 + d * r * 0.52, -r * 0.02);
      c.quadraticCurveTo(-r * 0.15 + d * r * 0.3, r * 0.08, -r * 0.15, -r * 0.08);
      c.stroke();
    }
    URU.dot(c, -r * 0.15, -r * 0.06, r * 0.16, '#d9a441');
    c.restore();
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
// 色ごとの、敷いた所・送る写真に詰めるもの・その大きさ・カードの地・数だけ入れるもの・「一」の大きな1つ・料理の名
const URU_SUIT = [
  { bed: '#f6dcc4', item: URU.ebi, big: 19, card: '#b5181f', some: URU.kama, one: URU.ebi, dish: ['えび', 'かまぼこ'] },
  { bed: '#6e3f0e', item: URU.date, big: 19, card: '#dda032', some: URU.kuri, one: URU.date, dish: ['伊達巻', '栗'] },
  { bed: '#0a0606', item: URU.mame, big: 12, card: '#a59da0', some: URU.mame, one: URU.shii, dish: ['しいたけ', '黒豆'] },
  { bed: '#0f2b1a', item: URU.kobu, big: 17, card: '#2f7a4c', some: URU.saya, one: URU.maki, dish: ['昆布巻き', 'きぬさや'] },
];
const dishOf = (card) => URU_SUIT[card.s].dish[card.n > 1 ? 1 : 0];
/** 数ごとの置き場所: 段ごとの数・あいだ・大きさ・いちばん上の段の高さ・段のあいだ（左上のすみは、数の字の板） */
const URU_LAY = [null, [[1], 0, 42, 80, 0], [[2], 56, 28, 84, 0], [[1, 2], 54, 24, 56, 43], [[2, 2], 52, 22, 60, 43], [[2, 3], 39, 19, 62, 40], [[3, 3], 39, 19, 62, 40], [[3, 4], 30, 14.6, 66, 36], [[4, 4], 30, 14.6, 66, 36], [[3, 3, 3], 34, 13.6, 56, 27]];

/** カードの絵を1枚、128×128 の升目で。数だけ料理をならべる（n が 0 なら、送る写真のための、すきまなく詰めた料理）。 */
const uruCache = new Map();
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
  if (card.n) {
    c.fillStyle = su.card;
    c.fillRect(0, 0, N, N);
    const [rows, gap, r, top, step] = URU_LAY[card.n];
    rows.forEach((many, j) => {
      for (let i = 0; i < many; i++) (card.n > 1 ? su.some : su.one)(c, N / 2 + (i - (many - 1) / 2) * gap, top + j * step, r, card.n > 1 ? (rnd() - 0.5) * 0.5 : 0.5);
    });
    uruCache.set(key, cv);
    return cv;
  }
  // 送る写真: 数は見せず、大きいものから、すきまなく
  c.fillStyle = su.bed;
  c.fillRect(0, 0, N, N);
  const put = [];
  for (let r = su.big; r >= 2.6; r *= 0.84) {
    for (let k = 0; k < 260; k++) {
      const x = -4 + rnd() * (N + 8);
      const y = -4 + rnd() * (N + 8);
      if (put.every((o) => Math.hypot(o[0] - x, o[1] - y) > o[2] + r - 0.6)) put.push([x, y, r]);
    }
  }
  for (const [x, y, r] of put) su.item(c, x, y, r, rnd() * 6.28);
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
    if (p === 1) txt('輪ゴムでとめました', x + w - 12, my + 24, 14, '#7a5a2a', 'right', 'bold');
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
