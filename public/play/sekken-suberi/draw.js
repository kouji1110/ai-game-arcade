/*
 * 銭湯の床と、泡のあとと、音のない部分ぜんぶの絵。
 * view: { s: 1単位の画素, ox, oy: 床の左上, sw: 横長なら true（湯船が左）, w, h: 画面の画素 }
 */
import { L, W, kameAt } from './sim.js';
import { INK, bucho, lying, oke, okeRoll, soak, stand } from './people.js';

const TAU = Math.PI * 2;
/** 床の点 → 絵の点（横長の画面では、床を横に寝かせる） */
export const at = (v, x, y) => (v.sw ? [y, x] : [x, y]);
const rectOf = (v, b) => (v.sw ? [b[1], b[0], b[3], b[2]] : b);

function noise(i, j) {
  const n = ((i * 374761393 + j * 668265263) ^ 0x5bd1e995) >>> 0;
  return (((n ^ (n >>> 13)) >>> 0) % 1000) / 1000;
}

function fuji(c, x, y, w, h, px) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = '#a9e0ee';
  c.fillRect(x, y, w, h);
  c.fillStyle = '#ffffff';
  for (const [fx, fy, r] of [[0.14, 0.4, 15], [0.2, 0.34, 20], [0.27, 0.42, 14], [0.83, 0.3, 14], [0.9, 0.24, 18]]) {
    c.beginPath();
    c.arc(x + w * fx, y + h * fy, r * px, 0, TAU);
    c.fill();
  }
  const cx = x + w * 0.54;
  const top = y + h * 0.16;
  const half = Math.max(w * 0.4, h * 1.2);
  c.fillStyle = '#2f6fb7';
  c.beginPath();
  c.moveTo(cx - half, y + h);
  c.quadraticCurveTo(cx - half * 0.3, y + h * 0.72, cx - 16 * px, top);
  c.lineTo(cx + 16 * px, top);
  c.quadraticCurveTo(cx + half * 0.3, y + h * 0.72, cx + half, y + h);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(cx - half, top - 9);
  c.lineTo(cx + half, top - 9);
  const base = top + h * 0.3;
  c.lineTo(cx + half, base);
  for (let i = 8; i >= -8; i--) c.lineTo(cx + i * 12 * px, base + (i % 2 ? -h * 0.13 : h * 0.05));
  c.fill();
  c.restore();
  c.fillStyle = '#14796f';
  for (let i = 0; i < w / (22 * px) + 1; i++) {
    c.beginPath();
    c.arc(x + i * 22 * px, y + h + 4 * px, (13 + noise(i, 3) * 9) * px, Math.PI, TAU);
    c.fill();
  }
  c.restore();
}

/** 動かないもの（壁、富士山、床、湯船のふち、マット）。1回だけ描いて使いまわす。 */
export function room(c, v, bath, px) {
  const FW = v.sw ? L : W;
  const FH = v.sw ? W : L;
  c.fillStyle = '#0f7a70';
  c.fillRect(0, 0, v.w, v.h);
  // 壁のタイル
  c.fillStyle = 'rgba(255,255,255,0.055)';
  const q = 15 * v.s;
  for (let j = 0; j * q < v.h; j++) for (let i = 0; i * q < v.w; i++) if ((i + j) % 2) c.fillRect(i * q + 1, j * q + 1, q - 2, q - 2);
  if (v.oy > 34 * px) fuji(c, 0, 0, v.w, v.oy, px);
  if (v.sw && (bath.tubs || []).length) {
    // 横長の画面では、湯船が左のはしまで続く
    c.fillStyle = '#1f86c9';
    c.fillRect(0, v.oy, v.ox + 1, FH * v.s);
    c.fillStyle = '#2f9ddd';
    c.fillRect(5 * v.s, v.oy + 5 * v.s, v.ox, FH * v.s - 10 * v.s);
  }

  c.save();
  c.translate(v.ox, v.oy);
  c.scale(v.s, v.s);
  c.fillStyle = '#d3efe8';
  c.beginPath();
  c.rect(-3, -3, FW + 6, FH + 6);
  c.fill();
  const T = 30;
  const tone = ['#1db0a4', '#1aa99c', '#21b8ab', '#169e92'];
  for (let j = 0; j < FH / T; j++)
    for (let i = 0; i < FW / T; i++) {
      const n = noise(i + 7, j + 3);
      c.fillStyle = tone[Math.floor(n * 4)];
      c.beginPath();
      c.roundRect(i * T + 0.8, j * T + 0.8, T - 1.6, T - 1.6, 2.6);
      c.fill();
      if (noise(j, i + 11) > 0.62) {
        c.strokeStyle = 'rgba(255,255,255,0.28)';
        c.lineWidth = 1.2;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(i * T + 5, j * T + 12);
        c.quadraticCurveTo(i * T + 5, j * T + 5, i * T + 12, j * T + 5);
        c.lineTo(i * T + 16, j * T + 5);
        c.stroke();
      }
    }
  for (const m of bath.mats || []) {
    const [x, y, w, h] = rectOf(v, m);
    c.fillStyle = '#f7c948';
    c.beginPath();
    c.roundRect(x, y, w, h, 6);
    c.fill();
    c.strokeStyle = '#d99a1f';
    c.lineWidth = 2;
    for (let i = 8; i < w - 4; i += 8) {
      c.beginPath();
      c.moveTo(x + i, y + 6);
      c.lineTo(x + i, y + h - 6);
      c.stroke();
    }
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(x, y, w, h, 6);
    c.stroke();
  }
  for (const m of bath.awa || []) {
    const [x, y] = at(v, m[0], m[1]);
    c.fillStyle = 'rgba(255,190,214,0.75)';
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const r = m[2] * (0.62 + 0.12 * noise(i, m[0]));
      c.moveTo(x + Math.cos(a) * r + m[2] * 0.34, y + Math.sin(a) * r);
      c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, m[2] * 0.34, 0, TAU);
    }
    c.arc(x, y, m[2] * 0.74, 0, TAU);
    c.fill();
    for (let i = 0; i < 34; i++) {
      const a = noise(i, 5) * TAU;
      const r = Math.sqrt(noise(i, 9)) * m[2] * 0.96;
      bubble(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 1.6 + noise(i, 2) * 4.2);
    }
  }
  for (const t of bath.tubs || []) {
    const [x, y, w, h] = rectOf(v, t);
    c.fillStyle = '#f4fbf9';
    if (v.sw) c.fillRect(x - 3, y, w + 6, h);
    else c.fillRect(x - 3, y - 3, w + 6, h + 6);
    c.fillStyle = INK;
    c.globalAlpha = 0.18;
    if (v.sw) c.fillRect(x + w, y - 3, 6, h + 6);
    else c.fillRect(x - 3, y + h, w + 6, 6);
    c.globalAlpha = 1;
    c.fillStyle = '#1f86c9';
    c.fillRect(x - (v.sw ? 4 : 0), y - (v.sw ? 0 : 3), w - (v.sw ? 1 : 0), h - (v.sw ? 0 : 2));
    c.fillStyle = '#2f9ddd';
    c.fillRect(x + (v.sw ? -4 : 5), y + (v.sw ? 5 : -3), w - (v.sw ? 6 : 10), h - (v.sw ? 10 : 7));
  }
  for (const b of bath.shikiri || []) {
    const [x, y, w, h] = rectOf(v, b);
    c.fillStyle = 'rgba(6,50,48,0.25)';
    c.fillRect(x, y + 4, w, h + 2);
    c.fillStyle = '#ffffff';
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(x, y - 5, w, h + 4, 2.5);
    c.fill();
    c.stroke();
    c.fillStyle = '#c9e9f5';
    if (w > h) c.fillRect(x + 4, y - 1.6, w - 8, 3);
    else c.fillRect(x + 2.4, y + 2, w - 5, h - 8);
  }
  c.restore();
}

export function bubble(c, x, y, r) {
  c.fillStyle = '#a9d9d2';
  c.beginPath();
  c.arc(x, y + r * 0.16, r, 0, TAU);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(x, y - r * 0.06, r * 0.96, 0, TAU);
  c.fill();
}

/** すべったあと。帯は1枚の絵にためて、あとから薄く重ねる。 */
export function band(c, v, seg) {
  const [x0, y0] = at(v, seg[0], seg[1]);
  const [x1, y1] = at(v, seg[2], seg[3]);
  c.strokeStyle = '#eafaf6';
  c.lineCap = 'round';
  c.lineWidth = seg[4];
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}

export function soapShape(c, x, y, a, k = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(k, k);
  c.fillStyle = 'rgba(6,50,48,0.3)';
  c.beginPath();
  c.roundRect(-11, -4, 22, 14, 6);
  c.fill();
  c.fillStyle = '#d9567a';
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.roundRect(-11, -6, 22, 14, 6);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffa3b8';
  c.beginPath();
  c.roundRect(-10.2, -6, 20.4, 10.6, 5);
  c.fill();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-6, -3.4);
  c.lineTo(2, -3.4);
  c.stroke();
  c.restore();
}

export function word(c, x, y, text, size, tilt, color, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.rotate(tilt);
  c.font = `900 ${size}px "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = size * 0.3;
  c.strokeText(text, 0, 0);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}

/** 人・桶・石けん・波。手前のものほど、あとに描く。 */
export function scene(c, v, w, t, o = {}) {
  const f = (o.frac || 0) / 120;
  const list = [];
  const soapX = o.look ? at(v, o.look.x, o.look.y)[0] : null;
  for (const p of w.people) {
    const [x, y] = at(v, p.x + p.vx * f, p.y + p.vy * f);
    const e = { ...p, x, y };
    if (p.st === 'walk') {
      const h = v.sw ? p.hy : p.hx;
      e.face = Math.abs(h) > 0.3 ? Math.sign(h) : 0;
    } else if (soapX !== null) e.face = Math.max(-1, Math.min(1, (soapX - x) / 50));
    else e.face = Math.round(Math.sin(t * 0.35 + p.id * 2.1));
    if (p.st === 'bath') {
      // 湯のまん中のほうへ、ゆっくり流れていく
      p.dive = Math.min(1, (p.dive || 0) + 0.02);
      const [sx, sy] = at(v, Math.max(20, Math.min(W - 20, p.x)), p.y - p.dive * Math.max(0, p.y - 30 - ((p.id * 7) % 12)));
      e.x = sx;
      e.y = sy;
      list.push([sy - 60, () => soak(c, e, t)]);
    }
    else if (p.st === 'slide' || p.st === 'down') {
      const fly = Math.min(1, (w.t - p.at) / 40);
      list.push([y + (fly < 1 ? 14 : p.st === 'slide' ? 2 : -8), () => lying(c, e, p.va || 0, fly, p.st === 'down', t)]);
    } else list.push([y, () => stand(c, e, t)]);
  }
  for (const q of w.piles) {
    if (q.gone) continue;
    const [x, y] = at(v, q.x, q.y);
    list.push([y + 6, () => {
      c.fillStyle = 'rgba(6,50,48,0.28)';
      c.beginPath();
      c.ellipse(x, y + 8, 21, 7, 0, 0, TAU);
      c.fill();
      for (const [bx, by] of [[-14, 3], [0, 6], [14, 3], [-7.5, -7], [7.5, -7], [0, -17]].slice(0, Math.min(6, q.n))) oke(c, x + bx, y + by, 8.4);
      if (q.n > 6) oke(c, x, y - 26, 8);
    }]);
  }
  for (const q of w.okes) {
    const [x, y] = at(v, q.x + q.vx * f, q.y + q.vy * f);
    if (!q.live) {
      list.push([-99, () => okeRoll(c, x - (v.sw ? 12 : 0), y - (v.sw ? 0 : 12) + Math.sin(t * 2 + q.x) * 1.4, q.r * 0.96, 0)]);
      continue;
    }
    q.a = (q.a || 0) + (q.vx + q.vy) * 0.0012;
    list.push([y, () => okeRoll(c, x, y, q.r, q.a)]);
  }
  for (const p of w.bath.posts || []) {
    const [x, y] = at(v, p[0], p[1]);
    list.push([y, () => {
      c.fillStyle = 'rgba(6,50,48,0.28)';
      c.beginPath();
      c.ellipse(x, y + 3, p[2] + 3, p[2] * 0.7, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff';
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x - p[2] * 0.86, y - 46);
      c.lineTo(x - p[2] * 0.86, y);
      c.ellipse(x, y, p[2] * 0.86, p[2] * 0.5, 0, Math.PI, 0, true);
      c.lineTo(x + p[2] * 0.86, y - 46);
      c.ellipse(x, y - 46, p[2] * 0.86, p[2] * 0.42, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = '#c9e9f5';
      c.fillRect(x - p[2] * 0.6, y - 34, p[2] * 0.3, 30);
    }]);
  }
  const k = kameAt(w);
  if (k) {
    const [x, y] = at(v, k[0], k[1]);
    list.push([y, () => bucho(c, x, y, t)]);
  }
  for (const s of w.soaps) {
    if (!s.live) continue;
    const [x, y] = at(v, s.x + s.vx * f, s.y + s.vy * f);
    s.a = (s.a || 0) + Math.sqrt(s.vx * s.vx + s.vy * s.vy) * 0.0007;
    list.push([y + 1, () => soapShape(c, x, y, s.a)]);
  }
  list.sort((a, b) => a[0] - b[0]);
  // 波は床の上、人の下
  for (const q of w.waves) {
    const [x, y] = at(v, q.x, q.y);
    c.save();
    c.beginPath();
    const more = v.sw ? v.ox / v.s : 0; // 横長では湯船が左のはしまである
    c.rect(-more, 0, (v.sw ? L : W) + more, v.sw ? W : L);
    c.clip();
    const a = Math.max(0, 1 - q.r / q.max);
    c.strokeStyle = `rgba(190,232,255,${0.35 + a * 0.6})`;
    c.lineWidth = 6 + a * 16;
    c.beginPath();
    c.arc(x, y, q.r, 0, TAU);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(x, y, q.r + 3 + a * 7, 0, TAU);
    c.stroke();
    c.restore();
  }
  for (const e of list) e[1]();
}

/** ねらいの線。いま立っている人に、はじめに当たる所まで（当たる人に、輪がつく）。だれにも当たらなければ、力の届くだけ。 */
export function aimLine(c, v, bath, dx, dy, pull, t, people = []) {
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  let ux = -dx / len;
  let uy = -dy / len;
  let x = bath.start[0];
  let y = bath.start[1];
  const full = 90 + pull * 3.6;
  const fine = 2.75;
  const gap = 4; // 点と点のあいだは、fine の4つぶん
  const off = Math.floor((t * 11) % gap);
  let hit = null;
  for (let n = 0; n * fine < full && !hit; n++) {
    x += ux * fine;
    y += uy * fine;
    if (x < 7 || x > W - 7) {
      ux = -ux;
      x = x < 7 ? 14 - x : 2 * (W - 7) - x;
    }
    if (y < 7 || y > L - 7) {
      uy = -uy;
      y = y < 7 ? 14 - y : 2 * (L - 7) - y;
    }
    for (const s of bath.shikiri || []) {
      if (x < s[0] - 7 || x > s[0] + s[2] + 7 || y < s[1] - 7 || y > s[1] + s[3] + 7) continue;
      if (s[2] > s[3]) uy = -uy;
      else ux = -ux;
      x += ux * fine * 2;
      y += uy * fine * 2;
    }
    if ((bath.tubs || []).some((q) => x > q[0] && x < q[0] + q[2] && y > q[1] && y < q[1] + q[3])) break;
    hit = people.find((p) => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < (p.r + 7) * (p.r + 7)) ?? null;
    if (n % gap !== off || n < 4) continue;
    const [px, py] = at(v, x, y);
    const k = Math.max(0.42, 1 - (n * fine) / full);
    c.fillStyle = INK;
    c.beginPath();
    c.arc(px, py, 3.6 * k + 1.2, 0, TAU);
    c.fill();
    c.fillStyle = '#ffe500';
    c.beginPath();
    c.arc(px, py, 3.6 * k, 0, TAU);
    c.fill();
  }
  if (!hit) return;
  const [hx, hy] = at(v, hit.x, hit.y);
  for (const [w, color] of [[6, INK], [3, '#ffe500']]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.ellipse(hx, hy + 2, hit.r + 7, (hit.r + 7) * 0.55, 0, 0, TAU);
    c.stroke();
  }
}
/** 前の1個の道と、止まった所。つぎにねらうとき、床にうすく残っている */
export function slideTo(c, v, path, k = 1) {
  const pts = path.map(([x, y]) => at(v, x, y));
  const [ex, ey] = pts.at(-1);
  const [bx, by] = pts[Math.max(0, pts.length - 6)];
  const d = Math.sqrt((ex - bx) ** 2 + (ey - by) ** 2) || 1;
  const [ux, uy] = [(ex - bx) / d, (ey - by) / d];
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [w, color] of [[10 * k, INK], [6 * k, '#ff8fab']]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.moveTo(ex - ux * 11 - uy * 10, ey - uy * 11 + ux * 10);
    c.lineTo(ex, ey);
    c.lineTo(ex - ux * 11 + uy * 10, ey - uy * 11 - ux * 10);
    c.stroke();
  }
}
export function ghost(c, v, g, alpha) {
  if (g.path.length < 2) return;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // 長い道は、あとになるほど、うすく
  const n = g.path.length;
  for (let i = 1; i < n; i++) {
    c.globalAlpha = alpha * Math.max(0.16, 1 - (i / n) * 0.9);
    c.strokeStyle = '#ffd3dd';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(...at(v, ...g.path[i - 1]));
    c.lineTo(...at(v, ...g.path[i]));
    c.stroke();
  }
  c.globalAlpha = alpha;
  const [x, y] = at(v, ...g.path[n - 1]);
  c.strokeStyle = '#ffd3dd';
  c.lineWidth = 2.4;
  c.setLineDash([4, 3]);
  c.beginPath();
  c.roundRect(x - 11, y - 7, 22, 14, 6);
  c.stroke();
  c.restore();
}
/** つながりが切れた所: いちばん近くまで行った人と、立ったままの人のあいだ */
export function broke(c, v, q, alpha, text) {
  const a = at(v, q.x, q.y);
  const b = at(v, q.tx, q.ty);
  c.save();
  c.globalAlpha = alpha;
  c.lineCap = 'round';
  for (const [w, color] of [[7, INK], [3.6, '#ff5a3c']]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.setLineDash([1, 8]);
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.ellipse(b[0], b[1] + 2, q.r + 6, (q.r + 6) * 0.55, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
  // 赤い丸だけでは、何の印か分からなかった
  const half = text.length * 7.5;
  word(c, Math.max(half, Math.min(innerWidth - half, b[0])), b[1] + q.r * 0.55 + 20, text, 15, 0, '#ffffff', alpha);
}
/** 番台のとき、石けんが通る道。落とす前に見える分だけ */
export function soapWay(c, v, path, t) {
  let run = -((t * 26) % 11);
  c.fillStyle = '#ffd3dd';
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    run += Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
    if (run < 11) continue;
    run -= 11;
    const [x, y] = at(v, ...b);
    c.beginPath();
    c.arc(x, y, 3, 0, TAU);
    c.fill();
    c.stroke();
  }
}
/** 番台のとき、足もとの輪。move＝動かせる人、keep＝すべらせない人、left＝さっき立ったままだった人、no＝立てない所、here＝答えの所 */
export function ring(c, v, px, py, r, kind, t) {
  const [x, y] = at(v, px, py);
  const beat = kind === 'move' && t ? Math.sin(t * 5) * 2 : 0;
  const color = { move: '#ffe500', keep: '#7ec8ff', left: '#ffffff', no: '#ff5a3c', here: '#ffe500' }[kind];
  c.save();
  if (kind === 'left' || kind === 'here') c.setLineDash([6, 6]);
  if (kind === 'move') {
    c.fillStyle = 'rgba(255,229,0,0.4)';
    c.beginPath();
    c.ellipse(x, y + 2, r + 9 + beat, (r + 9 + beat) * 0.6, 0, 0, TAU);
    c.fill();
  }
  for (const [w, k] of kind === 'left' ? [[2.4, color]] : [[6.4, INK], [3.4, color]]) {
    c.strokeStyle = k;
    c.lineWidth = w;
    c.beginPath();
    c.ellipse(x, y + 2, r + 9 + beat, (r + 9 + beat) * 0.6, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
  if (kind === 'here') word(c, x, y + r + 20, 'ここ', 18, 0, '#ffe500');
  if (kind === 'left') word(c, x, y - 60, 'まだ', 17, 0, '#ffffff');
  if (kind === 'move') {
    // 前後左右の三角: どこへでも引いて動かせる
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const tx = x + dx * (r + 14 + beat);
      const ty = y + 2 + dy * ((r + 9) * 0.6 + 5 + beat);
      c.fillStyle = color;
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(tx - dy * 7, ty - dx * 7);
      c.lineTo(tx + dx * 9, ty + dy * 9);
      c.lineTo(tx + dy * 7, ty + dx * 7);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
}
