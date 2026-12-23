/*
 * 筆。ゆっくり動くと太く、はやく動くと細い。墨がへると、かすれる。
 * 線は [x, y, 太さ, かわき] の点のつらなり。空でも、できあがった絵でも、同じ点からかく。
 */
export const INK = '#1c1a1c';
const FINE = 3;
const THICK = 11.5;

/** 決まった並びの、ばらつき（0〜1）。 */
const grain = (i, k = 0) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
/** 道すじ [[x, y, 速さ]…] の i 番めの、太さとかわき。前の太さを受けて、なめらかに変える。 */
export function press(speed, before, went, ink) {
  const want = Math.max(FINE, THICK - Math.min(THICK - FINE, speed / 17));
  const r = before === undefined ? 8.5 : before + (want - before) * 0.11;
  const dry = Math.max(0, Math.min(1, (0.36 - ink) * 2.4)) + Math.max(0, Math.min(0.3, (speed - 125) / 200));
  return [Math.min(r, 6 + went * 0.35), dry];
}
/** 道すじを、ぜんぶ筆の点にする。len: 墨の長さ */
export function strokeOf(path, len) {
  let r;
  let went = 0;
  return path.map(([x, y, v], i) => {
    if (i) went += Math.sqrt((x - path[i - 1][0]) ** 2 + (y - path[i - 1][1]) ** 2);
    const [q, dry] = press(v, r, went + 12, 1 - went / len);
    r = q;
    return [x, y, r, dry];
  });
}
/** 点 from〜to を、筆でかく。at(x, y) は画面の場所、k は太さの倍率。 */
export function ink(c, pts, at, k, { from = 0, to = pts.length, color = INK, dry = true, seed = 1 } = {}) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = Math.max(0, from - 1); i < to; i++) {
    const [x, y] = at(pts[i][0], pts[i][1]);
    const r = Math.max(0.6, pts[i][2] * k * (0.96 + grain(i >> 1, seed) * 0.08));
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, 7);
    if (i > 0) {
      const [u, v] = at(pts[i - 1][0], pts[i - 1][1]);
      const d = Math.hypot(x - u, y - v);
      if (d > r * 0.5) for (let j = 1; j < d / (r * 0.4); j++) c.moveTo(u + ((x - u) * j * r * 0.4) / d + r, v + ((y - v) * j * r * 0.4) / d), c.arc(u + ((x - u) * j * r * 0.4) / d, v + ((y - v) * j * r * 0.4) / d, r, 0, 7);
    }
  }
  c.fill();
  if (!dry) return;
  // かすれ: 毛のすじを、ぬいていく
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.strokeStyle = '#000';
  c.lineCap = 'round';
  const HAIRS = 8;
  let mean = 0;
  for (let i = from; i < to; i++) mean += pts[i][2] / Math.max(1, to - from);
  for (let b = 0; b < HAIRS; b++) {
    const off = ((b + 0.5) / HAIRS) * 2 - 1;
    const bar = 0.16 + grain(b, seed + 5) * 0.75;
    c.beginPath();
    let on = false;
    for (let i = Math.max(1, from); i < to; i++) {
      const go = pts[i][3] * (0.75 + grain(i >> 3, b + seed) * 0.6) > bar;
      const dx = pts[i][0] - pts[i - 1][0];
      const dy = pts[i][1] - pts[i - 1][1];
      const d = Math.sqrt(dx * dx + dy * dy);
      if (!go || d < 0.05) {
        on = false;
        continue;
      }
      const q = pts[i][2] * off * 0.94;
      if (!on) c.moveTo(...at(pts[i - 1][0] - (dy / d) * q, pts[i - 1][1] + (dx / d) * q));
      c.lineTo(...at(pts[i][0] - (dy / d) * q, pts[i][1] + (dx / d) * q));
      on = true;
    }
    c.lineWidth = Math.max(0.4, mean * 0.14 * k);
    c.stroke();
  }
  c.restore();
}
