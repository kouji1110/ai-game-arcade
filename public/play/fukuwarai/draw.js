/* 部屋の絵: 紫のふろしきの上の台紙と、目かくしの人。人は、すわっている所から 手をのばす。 */
import { FACES, FINGER, PARTS } from './logic.js';
import { BASE, INK, PAPER, cutOf, part } from './faces.js';

export const CLOTH = '#5b2a86';
const SHEET = [184, 222];
/** よこ392 × たて600 が、いつも入る大きさ。top と bottom は、帯とボタンの場所。 */
export function frameOf(W, H, { top = 0, right = 0, bottom = 0 }) {
  const w = W - right;
  const h = H - top - bottom;
  const s = Math.min(w / 392, h / 600);
  return { x: w / 2, y: top + h / 2 + 12 * s, s, w, h };
}
/** 一枚に描いておく所: 布の もよう */
export function cloth(W, H, px) {
  const q = Object.assign(document.createElement('canvas'), { width: Math.round(W * px), height: Math.round(H * px) });
  const c = q.getContext('2d');
  c.scale(px, px);
  c.fillStyle = CLOTH;
  c.fillRect(0, 0, W, H);
  // 小さな 梅の もよう
  c.fillStyle = '#6b3a97';
  for (let j = 0; j * 58 < H + 58; j++) for (let i = 0; i * 66 < W + 66; i++) {
    const x = i * 66 + (j % 2 ? 33 : 0);
    const y = j * 58;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      c.beginPath();
      c.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5.4, 0, 7);
      c.fill();
    }
  }
  return q;
}

const WHO = {
  otouto: { sleeve: '#f2c21a', hair: INK, band: '#f7efdc', skin: '#f3c79d' },
  haha: { sleeve: '#2f8f83', hair: '#3a2430', band: '#f2a7a0', skin: '#f3c79d' },
  jii: { sleeve: '#8a6a3f', hair: '#d9d4cb', band: '#7fb2c9', skin: '#e9b78b' },
  chichi: { sleeve: '#2c5fa8', hair: INK, band: '#d8322b', skin: '#f0a98a' },
  me: { sleeve: '#f7efdc', skin: '#f3c79d' },
  baa: { sleeve: '#c9618a', hair: '#e8e2da', band: '#b9cf4a', skin: '#efc29b' },
};
const TURN = { otouto: 0, haha: 2, jii: 0, chichi: 0, baa: 1, me: 0 };
/** 頭の まん中 */
export const headOf = (id) => id === 'me' ? [60, 470] : [[-104, 246], [-166, 62], [0, -254]][TURN[id]];
const line = (c, w, col) => {
  c.lineWidth = w;
  c.strokeStyle = col;
  c.lineCap = c.lineJoin = 'round';
  c.stroke();
};
const ball = (c, x, y, rx, ry, col, w = 6) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  c.fillStyle = col;
  c.fill();
  if (w) line(c, w, INK);
};
/** うで。手は、紙の、その人のがわを つまむ */
function arm(c, id, x, y, face, pid) {
  const o = WHO[id];
  const [hx, hy] = headOf(id);
  const [rx, ry] = cutOf(face, pid);
  const t = TURN[id];
  const [gx, gy] = t === 0 ? [x - 4, y + ry * 0.86] : t === 2 ? [x + 4, y - ry * 0.86] : [x - rx * 0.86, y];
  const [sx, sy] = t === 0 ? [hx + 56, hy + 44] : t === 2 ? [hx - 52, hy - 30] : [hx - 10, hy + 62];
  const mx = (sx + gx) / 2 + (t === 1 ? 0 : t === 0 ? 34 : -34);
  const my = (sy + gy) / 2 + (t === 1 ? 34 : 0);
  const way = (a) => [(1 - a) ** 2 * sx + 2 * a * (1 - a) * mx + a * a * gx, (1 - a) ** 2 * sy + 2 * a * (1 - a) * my + a * a * gy];
  const run = (a, b) => {
    c.beginPath();
    for (let i = 0; i <= 14; i++) c.lineTo(...way(a + ((b - a) * i) / 14));
  };
  const far = Math.hypot(gx - sx, gy - sy);
  const cuff = Math.max(0.1, 1 - 34 / Math.max(40, far));
  run(0, 1);
  line(c, 27, INK);
  run(0, 1);
  line(c, 16, o.skin);
  run(0, cuff);
  line(c, 37, INK);
  run(0, cuff);
  line(c, 26, o.sleeve);
  ball(c, gx, gy, 15, 14, o.skin, 5);
  return [gx, gy];
}
/** つまんだ親指は、紙の上 */
function thumb(c, id, [x, y]) {
  const a = [-0.5, Math.PI / 2 - 0.5, Math.PI - 0.5][TURN[id]];
  c.save();
  c.translate(x, y);
  c.rotate(a);
  ball(c, 3, -11, 6.5, 11, WHO[id].skin, 4.5);
  c.restore();
}
/** 頭。off が 1 で、目かくしを はずして わらう */
function head(c, id, off, bob) {
  const o = WHO[id];
  const [x, y] = headOf(id);
  c.save();
  c.translate(x, y + bob);
  const t = TURN[id];
  if (t === 0) {
    // うしろ姿
    c.beginPath();
    c.roundRect(-58, 34, 116, 80, 34);
    c.fillStyle = o.sleeve;
    c.fill();
    line(c, 6, INK);
    ball(c, -43, 4, 9, 12, o.skin);
    ball(c, 43, 4, 9, 12, o.skin);
    ball(c, 0, 0, 42, 45, o.hair);
    if (id === 'jii') ball(c, 0, -14, 28, 26, o.skin, 0);
    if (id === 'otouto') {
      c.beginPath();
      c.moveTo(-8, -40);
      c.quadraticCurveTo(-2, -60, 12, -58);
      line(c, 7, INK);
    }
    if (off < 0.5) {
      c.beginPath();
      c.moveTo(-41, -8);
      c.quadraticCurveTo(0, 8, 41, -8);
      c.lineTo(41, 10);
      c.quadraticCurveTo(0, 26, -41, 10);
      c.closePath();
      c.fillStyle = o.band;
      c.fill();
      line(c, 5, INK);
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, 10);
        c.quadraticCurveTo(s * 22, 14, s * 20, 38);
        c.lineTo(s * 6, 36);
        c.closePath();
        c.fillStyle = o.band;
        c.fill();
        line(c, 5, INK);
      }
      ball(c, 0, 9, 8, 8, o.band, 5);
    }
  } else {
    const side = t === 1;
    c.beginPath();
    c.roundRect(side ? -60 : -62, 34, 124 - (side ? 30 : 0), 74, 32);
    c.fillStyle = o.sleeve;
    if (side) {
      c.fill();
      line(c, 6, INK);
    }
    // かみ
    if (side) ball(c, -24, -34, 21, 20, o.hair);
    else {
      ball(c, 0, -8, 50, 48, o.hair);
      ball(c, 0, -52, 18, 15, o.hair);
    }
    ball(c, side ? 2 : 0, 2, 40, 42, o.skin);
    c.beginPath();
    if (side) c.arc(-4, 0, 43, Math.PI * 0.72, Math.PI * 1.72);
    else c.arc(0, 0, 42, Math.PI * 1.08, Math.PI * 1.92);
    c.closePath();
    c.fillStyle = o.hair;
    c.fill();
    line(c, 5, INK);
    const e = side ? 12 : 0;
    if (off < 0.5) {
      c.beginPath();
      c.roundRect(side ? -38 : -43, -14, side ? 80 : 86, 23, 6);
      c.fillStyle = o.band;
      c.fill();
      line(c, 5, INK);
    } else for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(e + s * 15, 2, 7, Math.PI, 0);
      line(c, 5, INK);
    }
    c.beginPath();
    if (off < 0.5) c.arc(e, 18, 8, 0.2, Math.PI - 0.2);
    else {
      c.arc(e, 15, 13, 0, Math.PI);
      c.closePath();
      c.fillStyle = '#7a1720';
      c.fill();
    }
    line(c, 5, INK);
  }
  c.restore();
}
function piece(c, face, id, x, y, r, lift = 0, open = 0, wink = 1, cut = true) {
  const [rx, ry] = cutOf(face, id);
  c.save();
  c.translate(x, y);
  c.rotate(r);
  if (cut) {
    c.beginPath();
    c.ellipse(lift * 0.6, 3 + lift, rx, ry, 0, 0, 7);
    c.fillStyle = 'rgba(29,20,32,.32)';
    c.fill();
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, 7);
    c.fillStyle = '#fffdf6';
    c.fill();
    line(c, 1.6, 'rgba(29,20,32,.45)');
  }
  part(c, face, id, open, wink);
  c.restore();
}
export function sheet(c) {
  const [w, h] = SHEET;
  c.fillStyle = 'rgba(29,20,32,.35)';
  c.fillRect(-w + 5, -h + 7, w * 2, h * 2);
  c.fillStyle = PAPER;
  c.fillRect(-w, -h, w * 2, h * 2);
}
/** できた顔。talk: 口のあき、wink: 目のあき */
export function faceWith(c, face, put, talk = 0, wink = 1) {
  BASE[face](c);
  for (const id of PARTS) if (put[id]) piece(c, face, id, put[id].x, put[id].y, put[id].r, 0, talk, wink, true);
}
export function sample(c, face, now) {
  BASE[face](c);
  for (const id of PARTS) {
    const [x, y] = FACES[face].at[id];
    if (id === now) {
      const [rx, ry] = cutOf(face, id);
      c.beginPath();
      c.ellipse(x, y, rx + 8, ry + 10, 0, 0, 7);
      c.fillStyle = '#ffd500';
      c.fill();
      line(c, 8, INK);
    }
    c.save();
    c.translate(x, y);
    part(c, face, id);
    c.restore();
  }
}
/** お手本の場所を、できた顔の上に 点線で。置いた紙から、そこへ 線を引く。far は いちばん ずれた部品 */
function answer(c, face, put, far, alpha) {
  c.save();
  c.globalAlpha = alpha;
  for (const id of PARTS) {
    const [x, y] = FACES[face].at[id];
    const q = put[id];
    const d = Math.hypot(q.x - x, q.y - y);
    if (d <= FINGER) continue;
    const [rx, ry] = cutOf(face, id);
    // いちばん ずれた1つだけ、黄色で はっきり。ほかは うすく
    const main = id === far;
    const col = main ? '#ffd500' : '#ffffff';
    c.globalAlpha = alpha * (main ? 1 : 0.75);
    const stroke = () => {
      line(c, main ? 9 : 5, INK);
      line(c, main ? 4.5 : 2, col);
    };
    c.setLineDash([9, 10]);
    c.beginPath();
    c.ellipse(x, y, rx * 0.8, ry * 0.8, 0, 0, 7);
    stroke();
    c.beginPath();
    c.moveTo(q.x, q.y);
    c.lineTo(x, y);
    stroke();
    c.setLineDash([]);
    ball(c, x, y, main ? 7 : 4, main ? 7 : 4, col, main ? 4 : 2);
  }
  c.restore();
}
export function paint(c, g, v, px, { ground, t, off = 0, talk = 0, wink = 1, laugh = 0, pop = null, show = 0, far = null }) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(ground, 0, 0);
  c.setTransform(px * v.s, 0, 0, px * v.s, px * v.x, px * v.y);
  const all = [...new Set(g.turns)];
  const here = (off || g.over ? all : [g.whoId]).filter((id) => id !== 'me');
  const bob = (id) => (laugh ? Math.sin(t * 17 + id.length) * 5 * laugh : g.whoId === 'chichi' && id === 'chichi' ? Math.sin(t * 2.7) * 3 : 0);
  // むかいの人は、台紙の むこう。よこの人は、台紙に 身をのりだす
  for (const id of here) if (TURN[id] === 2) head(c, id, off, bob(id));
  sheet(c);
  const lean = () => here.includes('baa') && head(c, 'baa', off, bob('baa'));
  let held = null;
  if (!g.over) {
    BASE[g.face](c);
    for (const id of PARTS) {
      const q = g.put[id];
      if (!q) continue;
      const k = pop?.id === id ? 1 + 0.22 * Math.max(0, 1 - pop.t * 4) : 1;
      c.save();
      c.translate(q.x, q.y);
      c.scale(k, k);
      piece(c, g.face, id, 0, 0, q.r);
      c.restore();
    }
    lean();
    const id = PARTS[g.i];
    const grip = arm(c, g.whoId, g.x, g.y, g.face, id);
    // 持っている紙は、頭に かくれないよう、あとで描く
    held = () => {
      piece(c, g.face, id, g.x, g.y, g.lean, 9);
      thumb(c, g.whoId, grip);
    };
  } else {
    faceWith(c, g.face, g.put, talk, wink);
    lean();
  }
  for (const id of here) if (!TURN[id]) {
    // となりの人が 何人もいるときは、ならんで すわる
    const row = here.filter((q) => !TURN[q]);
    c.save();
    c.translate(row.indexOf(id) * 104, 0);
    head(c, id, off, bob(id));
    c.restore();
  }
  held?.();
  if (show > 0) answer(c, g.face, g.put, far, show);
}

/** 目かくしの布の織り目。毎回引くと重いので、1枚に描いておく */
export function weave(W, H, px) {
  const q = Object.assign(document.createElement('canvas'), { width: Math.round(W * px), height: Math.round(H * px) });
  const c = q.getContext('2d');
  c.scale(px, px);
  c.fillStyle = '#17101c';
  c.fillRect(0, 0, W, H);
  c.strokeStyle = '#241a2c';
  c.lineWidth = 2;
  c.beginPath();
  for (let x = -H; x < W; x += 11) {
    c.moveTo(x, 0);
    c.lineTo(x + H, H);
    c.moveTo(x, H);
    c.lineTo(x + H, 0);
  }
  c.stroke();
  return q;
}
/** 目かくしの中: 布の織り目と、自分の手と、持っている紙だけ。台紙も、もう置いた紙も見えない */
export function dark(c, g, v, px, open = 0) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(v.weave, 0, 0);
  if (open) return;
  const [ox, oy] = v.off;
  c.setTransform(px * v.s, 0, 0, px * v.s, px * (v.x + ox * v.s), px * (v.y + oy * v.s));
  const id = PARTS[g.i];
  const grip = arm(c, 'me', g.x, g.y, g.face, id);
  piece(c, g.face, id, g.x, g.y, g.lean, 0);
  thumb(c, 'me', grip);
}
