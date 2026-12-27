/**
 * Two rice cakes on two trays, one among large mikan, one among small kumquats (the Ebbinghaus illusion). Only 「目だめし」 has it.
 * Sheet of 1000 × 750; see draw.ts. `real`: the one among the small ones is really larger. The knob takes the fruit away and brings the two together.
 */
type C = CanvasRenderingContext2D;
export const MOCHI = { left: [272, 380], right: [738, 380], r: 70 } as const;
/** How large the two are. */
export const sizes = (real: number): [number, number] => [MOCHI.r, MOCHI.r * (1 + real * 0.115)];

const disc = (c: C, color: string, x: number, y: number, r: number, ry = r) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, 7);
  c.fill();
};
function fruit(c: C, x: number, y: number, r: number, color: string, light: string) {
  disc(c, 'rgba(60,10,8,.28)', x + r * 0.08, y + r * 0.12, r);
  disc(c, color, x, y, r);
  disc(c, light, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.22);
  disc(c, '#4d6b2a', x + r * 0.08, y - r * 0.1, r * 0.13);
}
export function mochi(c: C, k: number, _t = 0, real = 0) {
  const e = k * k * (3 - 2 * k);
  c.fillStyle = '#8f2f28';
  c.fillRect(0, 0, 1000, 750);
  c.fillStyle = '#7f2823';
  for (let y = 0; y < 750; y += 50) c.fillRect(0, y, 1000, 4);
  const [a, b] = sizes(real);
  const [lx, rx] = [MOCHI.left[0] + (500 - a - 3 - MOCHI.left[0]) * e, MOCHI.right[0] + (500 + b + 3 - MOCHI.right[0]) * e];
  const y = MOCHI.left[1];
  c.globalAlpha = 1 - e;
  for (let i = 0; i < 6; i++) {
    const at = (i / 6) * Math.PI * 2 + 0.3;
    fruit(c, MOCHI.left[0] + Math.cos(at) * 176, y + Math.sin(at) * 176, 84, '#ee7d18', '#ffb35c');
  }
  for (let i = 0; i < 9; i++) {
    const at = (i / 9) * Math.PI * 2;
    fruit(c, MOCHI.right[0] + Math.cos(at) * 110, y + Math.sin(at) * 110, 25, '#f0a01c', '#ffd070');
  }
  c.globalAlpha = 1;
  for (const [x, r] of [[lx, a], [rx, b]] as const) {
    disc(c, '#fffaf0', x, y, r);
    disc(c, '#f0e6d4', x, y, r * 0.6);
    disc(c, '#fffaf0', x - r * 0.05, y - r * 0.06, r * 0.58);
  }
  if (k <= 0.5) return;
  c.globalAlpha = (k - 0.5) * 2;
  c.fillStyle = '#ffe500';
  // Two lines at the height of the left one
  c.fillRect(300, y - a - 5, 400, 5);
  c.fillRect(300, y + a, 400, 5);
  c.globalAlpha = 1;
}
