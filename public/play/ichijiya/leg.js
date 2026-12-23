/** たこの足（ポスターと同じ描き方）。先へ細くなり、吸盤が片側に並ぶ。手の字の札を、うしろから巻いて持つ。 */
const RED = '#d5432a';
const DARK = '#7d2012';
const CREAM = '#f3e7cf';

const bez = (p, t) => {
  const n = (p.length - 1) / 3;
  const i = Math.min(n - 1, Math.floor(t * n));
  const k = t * n - i;
  const q = p.slice(i * 3, i * 3 + 4);
  const m = 1 - k;
  return [0, 1].map((j) => m * m * m * q[0][j] + 3 * m * m * k * q[1][j] + 3 * m * k * k * q[2][j] + k * k * k * q[3][j]);
};
/** p は3次の曲線をつないだ点、w はつけ根の半分の太さ、side は吸盤の側（0 はなし） */
export function leg(c, p, w, side) {
  const S = 220;
  const a = Array.from({ length: S + 1 }, (_, i) => bez(p, i / S));
  const W = (i) => w * (1 - Math.pow(i / S, 1.25) * 0.86);
  for (const [k, f] of [[w * 0.1, DARK], [0, RED]]) {
    c.fillStyle = f;
    for (let i = 0; i <= S; i++) {
      c.beginPath();
      c.arc(a[i][0], a[i][1] + k * 0.6, W(i) + k * 0.6, 0, 7);
      c.fill();
    }
  }
  if (!side) return;
  let i = 10;
  while (i < S - 4) {
    const b = a[Math.min(S, i + 2)];
    const o = a[i - 2];
    const d = Math.atan2(b[1] - o[1], b[0] - o[0]);
    const q = W(i);
    c.save();
    c.translate(a[i][0] - Math.sin(d) * q * 0.62 * side, a[i][1] + Math.cos(d) * q * 0.62 * side);
    c.rotate(d);
    for (const [f, rx, ry] of [[CREAM, 0.36, 0.26], [RED, 0.14, 0.1]]) {
      c.fillStyle = f;
      c.beginPath();
      c.ellipse(0, 0, q * rx, q * ry, 0, 0, 7);
      c.fill();
    }
    c.restore();
    let g = 0;
    while (g < q * 0.95 && i < S) {
      g += Math.hypot(a[Math.min(S, i + 1)][0] - a[i][0], a[Math.min(S, i + 1)][1] - a[i][1]);
      i++;
    }
  }
}
/** 札（(x, y) から一辺 s）を持つ足。back がうしろ、front が札をおさえる先。floor は画面の下のはし */
export function grip(back, front, x, y, s, floor) {
  const at = (u, v) => [x + s * u, y + s * v];
  const low = (floor - y) / s + 0.4;
  leg(back, [at(1.75, low), at(1.7, 1.3), at(1.5, 1.1), at(1.2, 0.98), at(0.8, 0.8), at(0.2, 1.2), at(-0.2, 0.86), at(-0.42, 0.62), at(-0.3, 0.2), at(-0.02, 0.24)], s * 0.3, 1);
  leg(front, [at(-0.24, 0.42), at(-0.24, 0.16), at(0, 0.06), at(0.2, 0.2)], s * 0.12, 0);
}
