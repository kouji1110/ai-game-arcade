/**
 * Two slices of バウムクーヘン, one above the other (Jastrow): the lower one seems the larger. `real`: it is. The knob lays the upper one on it.
 */
type C = CanvasRenderingContext2D;
export const BAUMU = { x: 500, upper: 672, lower: 882, out: 500, in: 330, half: (38 * Math.PI) / 180 };
/** How large the two are, against each other. */
export const slices = (real: number): [number, number] => [1, 1 + real * 0.14];
/** The middle of a slice (half way between its two curves, at its crown): where the lower one is scaled from. */
const mid = (BAUMU.out + BAUMU.in) / 2;

function outline(c: C, x: number, y: number, s: number) {
  const { out, half } = BAUMU;
  const cy = y - mid + mid * s;
  c.beginPath();
  c.arc(x, cy, out * s, -Math.PI / 2 - half, -Math.PI / 2 + half);
  c.arc(x, cy, BAUMU.in * s, -Math.PI / 2 + half, -Math.PI / 2 - half, true);
  c.closePath();
  return cy;
}
function slice(c: C, y: number, s: number) {
  const { x, out, half } = BAUMU;
  c.save();
  c.translate(8, 14);
  outline(c, x, y, s);
  c.fillStyle = 'rgba(20,30,50,.3)';
  c.fill();
  c.restore();
  const cy = outline(c, x, y, s);
  c.fillStyle = '#f7d27a';
  c.fill();
  const ring = (r: number, width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(x, cy, r * s, -Math.PI / 2 - half, -Math.PI / 2 + half);
    c.stroke();
  };
  c.lineCap = 'butt';
  for (let r = BAUMU.in + 24; r < out - 14; r += 23) ring(r, 6 * s, '#d99a45');
  ring(out - 7, 14 * s, '#8a4a1f');
  ring(BAUMU.in + 6, 12 * s, '#a35b26');
}
export function baumu(c: C, k: number, _t = 0, real = 0) {
  const e = k * k * (3 - 2 * k);
  const [a, b] = slices(real);
  // A blue cloth and a long white plate
  c.fillStyle = '#35507e';
  c.fillRect(0, 0, 1000, 750);
  c.fillStyle = '#3d5a8c';
  for (let x = 25; x < 1000; x += 90) c.fillRect(x, 0, 18, 750);
  c.fillStyle = '#e9edf0';
  c.beginPath();
  c.roundRect(60, 45, 880, 660, 70);
  c.fill();
  c.fillStyle = '#f8f9fa';
  c.beginPath();
  c.roundRect(90, 75, 820, 600, 50);
  c.fill();
  slice(c, BAUMU.upper, a);
  slice(c, BAUMU.lower, b);
  if (k <= 0) return;
  c.globalAlpha = Math.min(1, k / 0.08);
  const { upper: from, lower: to } = BAUMU;
  // A yellow copy of the upper one, carried down and laid on the lower one (their left and right ends and curves meet when they are one size)
  outline(c, BAUMU.x, from + (to - from) * e, a);
  c.fillStyle = 'rgba(255,229,0,.55)';
  c.fill();
  c.strokeStyle = '#0f1014';
  c.lineWidth = 6;
  c.stroke();
  c.globalAlpha = 1;
}
