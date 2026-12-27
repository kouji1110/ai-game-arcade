/**
 * Two moons behind cloud, seen through the two halves of a window (Anderson and Winawer): the one in the dark cloud seems white, the one in
 * the pale cloud black, and they are one picture. `real`: the left one really is the lighter. The knob takes the cloud away and brings the two together.
 * Every pixel is worked out here (`shade`), at half the sheet's size.
 */
type C = CanvasRenderingContext2D;
export const TSUKI = { left: 250, right: 750, y: 375, r: 165 };
const [W, H] = [500, 375];

const hash = (x: number, y: number) => {
  const n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) % 65536) / 65536;
};
const noise = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const u = (x - i) * (x - i) * (3 - 2 * (x - i));
  const v = (y - j) * (y - j) * (3 - 2 * (y - j));
  const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return a + (b - a) * v;
};
/** The cloud, 0 to 1, by the place as seen from the middle of a moon: the same for both halves. Drawn out sideways. */
export function cloud(dx: number, dy: number): number {
  const x = dx / 165 + 21.7;
  const y = dy / 100 + 4.2;
  const n = noise(x, y) * 0.52 + noise(x * 2.1 + 5, y * 2.1) * 0.27 + noise(x * 4.4, y * 4.4 + 9) * 0.14 + noise(x * 9, y * 9) * 0.07;
  return Math.min(1, Math.max(0, (n - 0.5) * 2.3 + 0.5));
}
/**
 * The grey (0 to 1) of a point: `side` 0 is the left half. `inside` a moon it is the cloud itself; around it the same cloud, only half as
 * strong, towards black on the left and towards white on the right. `k` turns all that is around into one flat grey.
 */
export function shade(side: 0 | 1, inside: boolean, dx: number, dy: number, k = 0, real = 0): number {
  const n = cloud(dx, dy);
  if (inside) return Math.min(1, Math.max(0, n + (side ? -1 : 1) * real * 0.11));
  const around = (side ? 0.5 : 0) + n * 0.5;
  return around + (0.55 - around) * k;
}
let pad: HTMLCanvasElement | null = null;
export function tsuki(c: C, k: number, _t = 0, real = 0) {
  const e = k * k * (3 - 2 * k);
  pad ??= Object.assign(document.createElement('canvas'), { width: W, height: H });
  const p = pad.getContext('2d')!;
  const image = p.createImageData(W, H);
  const { y: cy, r } = TSUKI;
  const at = [TSUKI.left + (500 - r - TSUKI.left) * e, TSUKI.right + (500 + r - TSUKI.right) * e] as const;
  for (let py = 0; py < H; py++) {
    const dy = py * 2 + 1 - cy;
    for (let px = 0; px < W; px++) {
      const x = px * 2 + 1;
      const side = x < 500 ? 0 : 1;
      const home = side ? TSUKI.right : TSUKI.left;
      const dx = x - at[side];
      // How much of this point is moon (a soft pixel at the rim)
      const moon = Math.min(1, Math.max(0, (r - Math.hypot(dx, dy)) / 2 + 0.5));
      let v = shade(side, false, x - home, dy, e);
      if (moon > 0) v += (shade(side, true, dx, dy, e, real) - v) * moon;
      const i = (py * W + px) * 4;
      image.data[i] = v * 250;
      image.data[i + 1] = v * 250;
      image.data[i + 2] = v * 250 + 5;
      image.data[i + 3] = 255;
    }
  }
  p.putImageData(image, 0, 0);
  c.imageSmoothingQuality = 'high';
  c.drawImage(pad, 0, 0, 1000, 750);
  // The window frame between and around them; it goes when the moons come together
  c.globalAlpha = 1 - e;
  c.fillStyle = '#6d4526';
  c.fillRect(478, 0, 44, 750);
  c.fillRect(0, 0, 1000, 22);
  c.fillRect(0, 728, 1000, 22);
  c.fillRect(0, 0, 22, 750);
  c.fillRect(978, 0, 22, 750);
  c.globalAlpha = 1;
}
