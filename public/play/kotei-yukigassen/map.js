/* 校庭を上から見た絵。まんなかの雪が、着せて帰したぶんだけ、外がわから小さくなる。下の門から、帰る子。 */
import { BLUE, NAVY, WHITE, LOOKS, blob, kid } from './draw.js';
import { rng } from './logic.js';

/* まんなかから順に、ひまわりの種のように並べる。外がわから持っていくと、丸いまま小さくなる */
const LUMPS = (() => {
  const r = rng(8);
  return Array.from({ length: 64 }, (_, i) => {
    const d = Math.sqrt((i + 0.5) / 64) * (0.94 + r() * 0.12);
    return { x: Math.cos(i * 2.39996) * d, y: Math.sin(i * 2.39996) * d };
  });
})();

/** now・was: いま・前の試合までに、へった割合（0〜1）。kids: 帰る子（logic.js の子ども） */
export function lunchMap(c, W, H, { now, was, kids }) {
  c.fillStyle = BLUE;
  c.fillRect(0, 0, W, H);
  const foot = kids.length ? H * 0.34 : 0;
  const [cx, cy, rx, ry] = [W / 2, (H - foot) * 0.54, W * 0.4, (H - foot) * 0.36];
  // 校舎（上から）と、トラックの白線
  c.fillStyle = NAVY;
  c.fillRect(W * 0.2, 0, W * 0.6, H * 0.08);
  c.strokeStyle = 'rgba(250,252,255,.55)';
  c.lineWidth = Math.max(2, W / 180);
  c.setLineDash([]);
  c.beginPath();
  c.roundRect(cx - rx * 1.12, cy - ry * 1.2, rx * 2.24, ry * 2.4, ry * 1.2);
  c.stroke();
  const n = Math.round((1 - now) * LUMPS.length);
  const before = Math.round((1 - was) * LUMPS.length);
  const R = Math.min(rx / 6, ry / 4);
  // いまの試合で持っていかれた所は、点線の輪
  c.strokeStyle = WHITE;
  c.setLineDash([R * 0.45, R * 0.35]);
  for (const q of n ? LUMPS.slice(n, before) : []) {
    c.beginPath();
    c.arc(cx + q.x * rx * 0.84, cy + q.y * ry * 0.8, R * 0.7, 0, 7);
    c.stroke();
  }
  c.setLineDash([]);
  // 持っていった足あと
  c.fillStyle = 'rgba(250,252,255,.45)';
  for (let i = 0; i < Math.round(now * 26); i++) {
    const u = (i % 13) / 13;
    const side = i < 13 ? -1 : 1;
    c.beginPath();
    c.ellipse(cx + side * (rx * 0.25 + rx * 0.62 * u) + (i % 2 ? R * 0.3 : -R * 0.3), cy + ry * (0.35 + 0.8 * u), R * 0.16, R * 0.11, 0, 0, 7);
    c.fill();
  }
  for (const q of LUMPS.slice(0, n).sort((a, b) => a.y - b.y)) blob(c, cx + q.x * rx * 0.84, cy + q.y * ry * 0.8, R * 1.35);
  if (!foot) return;
  // 帰る子。ついた雪を着たまま
  c.fillStyle = '#cbd8fb';
  c.fillRect(0, H - foot * 0.4, W, foot * 0.4);
  const s = (foot * 0.9) / 62;
  kids.forEach((k, i) => {
    const x = W / 2 + (i - (kids.length - 1) / 2) * Math.min(W / kids.length, 46 * s);
    const g = { ...k, up: k.out ? k.up : 1, stand: false, hold: 0, swing: 0, dizzy: 0, run: null, carry: 0, glad: k.out ? 0 : 1, snow: new Float64Array(k.snow.length) };
    kid(c, x, H - foot * 0.14, s, g, LOOKS[k.name] ?? LOOKS['けんた'], 0.4, {});
  });
}
