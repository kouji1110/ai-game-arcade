/* 「がんばれ！」への返事。絵の上に、音符と汗。7つめで はなまる。描くだけで、体の動き（sim）は変えない。 */
import { INKS } from './draw.js';

const [KURO, AKA, AO, , MIDORI, ORENJI] = INKS;
export const HOP = 0.3;
export const HANAMARU = 2.6;
/** おうえん直後の、ぴょん。t は押してからの秒 */
export const hopOf = (t) => (t < HOP ? Math.sin((t / HOP) * Math.PI) * 42 : 0);

function mark(g, kind, c) {
  g.lineCap = g.lineJoin = 'round';
  if (kind === 'ase') {
    const p = new Path2D('M0 -20Q14 0 12 8A12 12 0 1 1 -12 8Q-14 0 0 -20Z');
    g.fillStyle = '#8fd0f0';
    g.fill(p);
    g.strokeStyle = AO;
    g.lineWidth = 4;
    g.stroke(p);
    return;
  }
  g.strokeStyle = g.fillStyle = c;
  g.lineWidth = 7;
  g.beginPath();
  g.ellipse(-7, 14, 11, 8, -0.4, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(3, 12);
  g.lineTo(3, -22);
  g.quadraticCurveTo(22, -16, 18, -4);
  g.stroke();
}
/** はなまる。k: かけたところ（0〜1） */
function flower(g, k) {
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  const n = Math.floor(Math.min(1, k / 0.6) * 90);
  for (let i = 0; i <= n; i++) {
    const a = (i / 90) * Math.PI * 6 - Math.PI / 2;
    const r = 8 + (i / 90) * 40;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const m = Math.floor(Math.max(0, Math.min(1, (k - 0.55) / 0.45)) * 8);
  for (let i = 0; i < m; i++) {
    const [a, b] = [(i / 8) * 6.283, ((i + 1) / 8) * 6.283];
    g.moveTo(Math.cos(a) * 55, Math.sin(a) * 55);
    g.quadraticCurveTo(Math.cos((a + b) / 2) * 92, Math.sin((a + b) / 2) * 92, Math.cos(b) * 55, Math.sin(b) * 55);
  }
  g.strokeStyle = '#fcfbf6';
  g.lineWidth = 19;
  g.stroke();
  g.strokeStyle = AKA;
  g.lineWidth = 10;
  g.stroke();
}
/** items: { kind, t, side }、full: 7つめからの秒（まだなら 9）、ceil: 画面の上の端 */
export function drawCheer(g, sim, items, full, ceil) {
  const x = sim.center();
  const top = Math.min(...sim.y);
  for (const q of items) {
    g.save();
    g.globalAlpha = Math.min(1, (0.8 - q.t) * 4);
    g.translate(x + q.side * (68 + q.t * 60), top + 14 - q.t * 80);
    g.rotate(q.side * 0.25);
    mark(g, q.kind, [KURO, MIDORI, ORENJI][q.n % 3]);
    g.restore();
  }
  if (full < HANAMARU) {
    g.save();
    // 背の低い画面では、小さくして 横に（上の ことばに かからないように）
    const low = ceil > -500;
    g.translate(x + (low ? 150 : 0), Math.max(ceil + (low ? 170 : 200), top - 112));
    g.scale(low ? 0.75 : 1, low ? 0.75 : 1);
    g.rotate(-0.06);
    flower(g, full / 0.7);
    g.restore();
  }
}
