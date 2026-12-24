/* つく人たち。うすの むこうに立って、こちらを向いている。 */
import { INK, RED } from './draw.js';

export const LOOKS = {
  baa: { skin: '#f1c9a5', hair: '#e9e6e0', coat: '#8a5a86', trim: '#f6eee0', tall: -0.28, wide: 0.92 },
  jii: { skin: '#e9b78f', hair: '#d9dadb', coat: '#4b6a57', trim: '#e8dcc0', tall: 0, wide: 1 },
  mio: { skin: '#f6cfae', hair: '#2b2224', coat: '#e2583e', trim: '#ffe27a', tall: -0.42, wide: 0.8 },
  dai: { skin: '#cf9468', hair: '#24262b', coat: '#22508c', trim: '#f4f1e6', tall: 0.12, wide: 1.2 },
  bucho: { skin: '#7f9a58', hair: '#56743b', coat: '#6b5a34', trim: '#a99a63', tall: -0.46, wide: 1 },
  futaA: { skin: '#f3c8a6', hair: '#3a2a22', coat: '#2f8f88', trim: '#fff', tall: -0.34, wide: 0.74 },
  futaB: { skin: '#f3c8a6', hair: '#3a2a22', coat: '#e0a02c', trim: '#fff', tall: -0.34, wide: 0.74 },
  tomi: { skin: '#f0c4a0', hair: '#6d5a72', coat: '#c0527a', trim: '#f7e9ee', tall: -0.1, wide: 1.08 },
};
const seg = (c, p, w, col) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const blob = (c, x, y, a, b, col, r = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, a, b, r, 0, 7);
  c.fill();
};
/** ひじは、外へ出る。 */
function arm(c, R, s, h, side, look) {
  const mx = (s[0] + h[0]) / 2 + side * R * 0.26;
  const my = (s[1] + h[1]) / 2 + R * 0.1;
  seg(c, [s, [mx, my], [h[0] + side * R * 0.05, h[1] + R * 0.06]], R * 0.25, look.coat);
  seg(c, [[h[0] + side * R * 0.09, h[1] + R * 0.09], h], R * 0.15, look.skin);
  blob(c, h[0], h[1], R * 0.12, R * 0.11, look.skin);
}

/** x0 = 立つ所。hands = 手のある所（1つか2つ）。mood: '' | 'go' | 'oh' | 'talk' | 'smile' */
export function person(c, G, id, x0, hands, mood = '', t = 0) {
  const { R, cy } = G;
  const k = LOOKS[id];
  const w = k.wide;
  const hipY = cy - R * 0.72;
  const neck = cy - R * (1.62 + k.tall);
  const [h1, h2] = [hands[0], hands[1] ?? hands[0]];
  const headY = neck - R * 0.42;
  const bend = (h1[1] - neck) / R; // 手が下なら、すこし前へ
  const dip = Math.max(0, Math.min(1, bend)) * R * 0.14;
  if (id === 'bucho') return tortoise(c, G, x0, h1, h2, mood, t);
  // からだ
  c.fillStyle = k.coat;
  c.beginPath();
  c.moveTo(x0 - R * 0.2 * w, neck + dip);
  c.quadraticCurveTo(x0 - R * 0.55 * w, neck + dip + R * 0.02, x0 - R * 0.58 * w, neck + R * 0.4);
  c.lineTo(x0 - R * 0.6 * w, hipY + R * 0.3);
  c.lineTo(x0 + R * 0.6 * w, hipY + R * 0.3);
  c.lineTo(x0 + R * 0.58 * w, neck + R * 0.4);
  c.quadraticCurveTo(x0 + R * 0.55 * w, neck + dip + R * 0.02, x0 + R * 0.2 * w, neck + dip);
  c.fill();
  coat(c, R, id, k, x0, neck + dip, hipY, w);
  const up = h1[1] < neck;
  const sh = (s) => [x0 + s * R * 0.44 * w, neck + dip + R * 0.2];
  if (up) {
    arm(c, R, sh(-1), [h1[0] - R * 0.08, h1[1]], -1, k);
    arm(c, R, sh(1), [h2[0] + R * 0.08, h2[1]], 1, k);
  }
  head(c, R, id, k, x0, headY + dip * 1.5, mood, t);
  if (!up) {
    arm(c, R, sh(-1), [h1[0] - R * 0.08, h1[1]], -1, k);
    arm(c, R, sh(1), [h2[0] + R * 0.08, h2[1]], 1, k);
  }
}
function coat(c, R, id, k, x, y, hip, w) {
  if (id === 'dai') {
    // はんてん
    seg(c, [[x - R * 0.15, y], [x - R * 0.02, hip], [x - R * 0.02, hip + R * 0.3]], R * 0.09, k.trim);
    seg(c, [[x + R * 0.15, y], [x + R * 0.02, hip], [x + R * 0.02, hip + R * 0.3]], R * 0.09, k.trim);
    seg(c, [[x - R * 0.68, hip - R * 0.04], [x + R * 0.68, hip - R * 0.04]], R * 0.12, INK);
  } else if (id === 'baa' || id === 'tomi') {
    // かっぽう着
    c.fillStyle = k.trim;
    c.beginPath();
    c.moveTo(x - R * 0.26 * w, y + R * 0.2);
    c.lineTo(x + R * 0.26 * w, y + R * 0.2);
    c.lineTo(x + R * 0.5 * w, hip + R * 0.3);
    c.lineTo(x - R * 0.5 * w, hip + R * 0.3);
    c.fill();
    seg(c, [[x - R * 0.26 * w, y + R * 0.22], [x - R * 0.2 * w, y]], R * 0.06, k.trim);
    seg(c, [[x + R * 0.26 * w, y + R * 0.22], [x + R * 0.2 * w, y]], R * 0.06, k.trim);
  } else if (id === 'mio') {
    seg(c, [[x - R * 0.25, y + R * 0.02], [x + R * 0.25, y + R * 0.02]], R * 0.19, k.trim);
    seg(c, [[x + R * 0.14, y + R * 0.05], [x + R * 0.2, y + R * 0.5]], R * 0.16, k.trim);
  } else if (id === 'jii') {
    seg(c, [[x, y + R * 0.1], [x, hip + R * 0.3]], R * 0.03, 'rgba(20,30,20,.45)');
    seg(c, [[x - R * 0.2, y - R * 0.01], [x, y + R * 0.13], [x + R * 0.2, y - R * 0.01]], R * 0.13, k.trim);
  } else {
    // ふたごの、よこじま
    for (const q of [0.28, 0.5, 0.72]) seg(c, [[x - R * 0.42 * w, y + R * q], [x + R * 0.42 * w, y + R * q]], R * 0.07, k.trim);
  }
}
function head(c, R, id, k, x, y, mood, t) {
  const r = R * 0.35;
  const eye = (s) => [x + s * r * 0.4, y + r * 0.02];
  // うしろの かみ
  if (id === 'mio') blob(c, x, y - r * 0.02, r * 1.18, r * 1.14, k.hair);
  if (id === 'tomi') {
    blob(c, x, y - r * 0.35, r * 1.16, r * 0.98, k.hair);
    blob(c, x, y - r * 1.32, r * 0.5, r * 0.42, k.hair);
  }
  if (id === 'baa') {
    blob(c, x, y - r * 0.3, r * 1.1, r * 0.92, k.hair);
    blob(c, x + r * 0.3, y - r * 1.2, r * 0.36, r * 0.32, k.hair);
  }
  if (id !== 'mio') for (const s of [-1, 1]) blob(c, x + s * r * 0.98, y + r * 0.1, r * 0.17, r * 0.24, k.skin);
  blob(c, x, y, r, r * 1.04, k.skin);
  c.save();
  c.beginPath();
  c.ellipse(x, y, r * 1.02, r * 1.06, 0, 0, 7);
  c.clip();
  if (id === 'mio') {
    c.fillStyle = k.hair;
    c.fillRect(x - r * 1.1, y - r * 1.2, r * 2.2, r * 0.92);
  } else if (id === 'baa' || id === 'tomi') {
    c.fillStyle = k.hair;
    c.beginPath();
    c.moveTo(x - r * 1.2, y - r * 0.1);
    c.quadraticCurveTo(x - r * 0.3, y - r * 0.35, x + r * 0.1, y - r * 0.86);
    c.quadraticCurveTo(x + r * 0.5, y - r * 0.4, x + r * 1.2, y - r * 0.1);
    c.lineTo(x + r * 1.2, y - r * 1.4);
    c.lineTo(x - r * 1.2, y - r * 1.4);
    c.fill();
  } else if (id === 'jii') {
    // 横だけの かみと、てぬぐい
    c.fillStyle = k.hair;
    c.fillRect(x - r * 1.1, y - r * 0.35, r * 0.26, r * 0.6);
    c.fillRect(x + r * 0.84, y - r * 0.35, r * 0.26, r * 0.6);
  } else {
    c.fillStyle = k.hair;
    c.beginPath();
    c.moveTo(x - r * 1.2, y - r * 0.25);
    for (let i = 0; i <= 6; i++) c.lineTo(x - r * 1.05 + (i * r * 2.1) / 6, y - r * (i % 2 ? 0.62 : 0.36));
    c.lineTo(x + r * 1.2, y - r * 1.3);
    c.lineTo(x - r * 1.2, y - r * 1.3);
    c.fill();
  }
  if (id === 'dai' || id === 'jii') {
    c.fillStyle = '#fffdf6';
    c.fillRect(x - r * 1.2, y - r * 0.72, r * 2.4, r * 0.32);
    c.fillStyle = id === 'dai' ? RED : '#3b6ea5';
    for (let i = -3; i <= 3; i++) c.fillRect(x + i * r * 0.34 - r * 0.05, y - r * 0.72, r * 0.1, r * 0.32);
  }
  c.restore();
  if (id === 'dai') {
    // ねじった手ぬぐいの、むすび目
    seg(c, [[x + r * 0.92, y - r * 0.58], [x + r * 1.28, y - r * 0.86]], r * 0.2, '#fffdf6');
    seg(c, [[x + r * 0.92, y - r * 0.58], [x + r * 1.34, y - r * 0.5]], r * 0.2, '#fffdf6');
  }
  // かお
  const shut = mood === 'smile' || (t % 3.7 < 0.12 && mood === '');
  for (const s of [-1, 1]) {
    const [ex, ey] = eye(s);
    if (shut || id === 'baa') {
      c.strokeStyle = INK;
      c.lineWidth = r * 0.085;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(ex, ey + r * 0.06, r * 0.15, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else if (mood === 'oh') {
      blob(c, ex, ey, r * 0.17, r * 0.19, '#fff');
      blob(c, ex, ey, r * 0.07, r * 0.08, INK);
    } else blob(c, ex, ey, r * 0.09, r * 0.12, INK);
    const lift = mood === 'oh' ? 0.18 : mood === 'go' ? -0.02 : 0.06;
    const bw = id === 'jii' ? 0.13 : id === 'dai' ? 0.12 : 0.06;
    seg(c, [[ex - r * 0.17, ey - r * (0.26 + lift + (mood === 'go' && s > 0 ? -0.1 : 0))], [ex + r * 0.17, ey - r * (0.26 + lift + (mood === 'go' && s < 0 ? -0.1 : 0))]], r * bw, id === 'jii' || id === 'baa' ? '#c9c6c0' : k.hair);
  }
  if (id === 'tomi') {
    c.strokeStyle = '#6b2136';
    c.lineWidth = r * 0.075;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(x + s * r * 0.42, y + r * 0.03, r * 0.31, r * 0.26, 0, 0, 7);
      c.stroke();
    }
    seg(c, [[x - r * 0.12, y], [x + r * 0.12, y]], r * 0.07, '#6b2136');
  }
  for (const s of [-1, 1]) blob(c, x + s * r * 0.58, y + r * 0.34, r * 0.17, r * 0.11, 'rgba(220,90,70,.32)');
  seg(c, [[x, y + r * 0.14], [x + r * 0.07, y + r * 0.27], [x - r * 0.02, y + r * 0.28]], r * 0.055, 'rgba(140,70,40,.55)');
  const my = y + r * 0.56;
  if (mood === 'go' || mood === 'oh') blob(c, x, my, r * (mood === 'oh' ? 0.17 : 0.24), r * 0.19, '#7a2322');
  else if (mood === 'talk') blob(c, x, my, r * (0.12 + 0.1 * Math.abs(Math.sin(t * 13))), r * (0.05 + 0.13 * Math.abs(Math.sin(t * 17))), '#7a2322');
  else {
    c.strokeStyle = '#7a2322';
    c.lineWidth = r * 0.075;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, my - r * 0.16, r * 0.24, 0.5, Math.PI - 0.5);
    c.stroke();
  }
  if (id === 'jii') {
    seg(c, [[x - r * 0.24, y + r * 0.42], [x, y + r * 0.36], [x + r * 0.24, y + r * 0.42]], r * 0.12, '#d9dadb');
  }
}
/** 部長。みかん箱の上。 */
function tortoise(c, G, x, h1, h2, mood, t) {
  const { R, cy } = G;
  const y = cy - R * 0.98;
  c.fillStyle = '#c98f4c';
  c.fillRect(x - R * 0.72, cy - R * 0.9, R * 1.44, R * 0.4);
  // こうら
  blob(c, x, y - R * 0.12, R * 0.72, R * 0.66, '#5a4a2a');
  blob(c, x, y - R * 0.12, R * 0.62, R * 0.56, '#7a6638');
  // おなか
  blob(c, x, y - R * 0.02, R * 0.47, R * 0.52, '#d8c486');
  for (const q of [-0.24, 0, 0.22]) seg(c, [[x - R * 0.36, y + R * q], [x + R * 0.36, y + R * q]], R * 0.022, 'rgba(110,86,40,.55)');
  const k = LOOKS.bucho;
  for (const [h, s] of [[h1, -1], [h2, 1]]) {
    const p = [h[0] + s * R * 0.08, h[1]];
    seg(c, [[x + s * R * 0.46, y - R * 0.34], [(x + p[0]) / 2 + s * R * 0.4, (y + p[1]) / 2 - R * 0.05], p], R * 0.2, k.skin);
    blob(c, p[0], p[1], R * 0.12, R * 0.11, k.skin);
  }
  seg(c, [[x, y - R * 0.5], [x, y - R * 0.86]], R * 0.27, k.skin);
  blob(c, x, y - R * 1.02, R * 0.29, R * 0.25, k.skin);
  blob(c, x, y - R * 1.2, R * 0.2, R * 0.07, k.hair);
  for (const s of [-1, 1]) {
    blob(c, x + s * R * 0.14, y - R * 1.05, R * 0.05, R * 0.06, '#fff');
    blob(c, x + s * R * 0.14, y - R * 1.045, R * 0.03, R * 0.036, INK);
    seg(c, [[x + s * R * 0.08, y - R * 1.105], [x + s * R * 0.2, y - R * 1.11]], R * 0.045, k.hair);
  }
  seg(c, [[x - R * 0.11, y - R * 0.9], [x + R * 0.11, y - R * 0.9]], R * 0.024, '#33451f');
  // ネクタイ
  c.fillStyle = RED;
  c.beginPath();
  c.moveTo(x - R * 0.06, y - R * 0.58);
  c.lineTo(x + R * 0.06, y - R * 0.58);
  c.lineTo(x + R * 0.1, y - R * 0.16);
  c.lineTo(x, y - R * 0.05);
  c.lineTo(x - R * 0.1, y - R * 0.16);
  c.fill();
}
