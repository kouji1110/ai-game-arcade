/* うみまで 歩ききれなかった子には、くじらが 波にのって むかえに来て、しおふきに のせて 帰る。 */
import { INKS } from './draw.js';
import { SEA, put } from './kids-town.js';

const MIZU = INKS[6];
export const RIDE = { come: 1.3, up: 1.7, go: 3.6, end: 4.3 };
const soft = (q) => q * q * (3 - 2 * q);
const part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
/** t 秒の、くじら(wx)と、子(x, y)。kx は、歩いて着いた所 */
export function rideAt(t, kx) {
  const stop = kx + 230;
  const home = SEA + 330;
  const wx = t < RIDE.up ? stop + 800 * (1 - part(t, 0, RIDE.come)) ** 2 : stop + (home - stop) * soft(part(t, RIDE.up, RIDE.go));
  const on = wx + 20;
  const high = -190 + Math.sin(t * 9) * 6;
  const a = part(t, RIDE.come, RIDE.up);
  const b = part(t, RIDE.go, RIDE.end - 0.2);
  let x = kx + (on - kx) * a;
  let y = 8 + (high - 8) * a - Math.sin(a * Math.PI) * 90;
  if (b > 0) [x, y] = [on + (SEA + 60 - on) * b, high + (8 - high) * b - Math.sin(b * Math.PI) * 90];
  const cam = t < RIDE.up ? kx + 60 : t < RIDE.go ? wx - 40 : SEA + 110;
  return { wx, x, y, cam, riding: a >= 1 && b === 0, up: a };
}
/** くじらと波。子より先にかく */
export function whale(g, t, at) {
  const { wx } = at;
  // 岸を のぼってくる波
  if (wx - 220 < SEA) {
    const x0 = wx - 230;
    const p = new Path2D();
    p.moveTo(x0, 6);
    for (let x = x0; x < wx + 290; x += 74) p.quadraticCurveTo(x + 37, -66 + Math.sin(t * 8 + x / 50) * 10, x + 74, -28);
    p.lineTo(wx + 330, 40);
    p.lineTo(x0, 40);
    p.closePath();
    g.fillStyle = '#4d9fe0';
    g.fill(p);
    g.strokeStyle = '#fff';
    g.lineWidth = 9;
    g.lineJoin = 'round';
    g.stroke(p);
  }
  // しおふき: 子を のせる水の柱
  if (at.up > 0) {
    const h = at.riding ? at.y + 6 : -112 - 80 * at.up;
    g.strokeStyle = MIZU;
    g.lineCap = 'round';
    g.lineWidth = 26;
    g.beginPath();
    g.moveTo(at.wx + 20, -90);
    g.lineTo(at.wx + 20, h);
    g.stroke();
    g.lineWidth = 12;
    g.beginPath();
    for (const s of [-1, 1]) {
      g.moveTo(at.wx + 20, h + 8);
      g.quadraticCurveTo(at.wx + 20 + s * 66, h - 26, at.wx + 20 + s * 96, h + 40);
    }
    g.stroke();
  }
  put(g, 'kujira', wx, 6 + Math.sin(t * 7) * 5, 1, { flip: t >= RIDE.up });
}
