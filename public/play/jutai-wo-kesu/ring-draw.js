/** まるい道、真上から。夜の道なので、赤いランプと、黄色い車の前のあいた道だけが光る。 */
import { CAR } from './sim.js';
import { ROUND } from './ring.js';
import { number } from './board.js';
import { FONT, HI, RED, hash, paint } from './draw.js';

const GROUND = '#1c2438';
const ROAD = '#0a0d16';
const TREE = '#141b2d';

/** Where the ring lies in a w×h window, and where a metre is on it. */
export function makeRing(w, h, dpr, foot) {
  const pad = Math.max(26, Math.min(w, h) * 0.075);
  const box = { x: pad, y: 58 + pad * 0.7, w: w - pad * 2, h: h - 58 - foot - pad * 1.5 };
  // Two straights and two half circles, along the longer side.
  const r = Math.min(box.w, box.h) / 2;
  const tall = box.h > box.w;
  const long = Math.min(Math.abs(box.h - box.w), r * 2.4);
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const arc = Math.PI * r;
  const total = (long + arc) * 2;
  const scale = total / ROUND;
  /** Clockwise, from the lower left. */
  const at = (m) => {
    let d = ((((m * scale) % total) + total) % total);
    let x;
    let y;
    let a;
    if (d < long) [x, y, a] = [-r, long / 2 - d, -Math.PI / 2];
    else if ((d -= long) < arc) {
      const u = Math.PI + d / r;
      [x, y, a] = [Math.cos(u) * r, -long / 2 + Math.sin(u) * r, u + Math.PI / 2];
    } else if ((d -= arc) < long) [x, y, a] = [r, -long / 2 + d, Math.PI / 2];
    else {
      const u = (d - long) / r;
      [x, y, a] = [Math.cos(u) * r, long / 2 + Math.sin(u) * r, u + Math.PI / 2];
    }
    return tall ? { x: cx + x, y: cy + y, a } : { x: cx - y, y: cy + x, a: a + Math.PI / 2 };
  };
  const ring = { w, h, dpr, at, scale, cx, cy, r, long, tall, hole: { w: (tall ? r * 2 : r * 2 + long) - scale * 7, h: (tall ? r * 2 + long : r * 2) - scale * 7 } };
  ring.wide = Math.min(ring.hole.w * (tall ? 0.62 : 0.5), 420);
  ring.u = Math.max(0.72, Math.min(1.9, ring.wide / 145, ring.hole.h / 260));
  /** The words stand under the hills, so the hills stand higher where there is room; on a low screen beside them. */
  ring.flat = ring.hole.h < 250;
  ring.lift = ring.flat ? 0 : Math.min(ring.hole.h * 0.12, 60);
  ring.say = ring.flat ? cy : cy - ring.lift + 94 * ring.u;
  ring.sayWide = ring.flat ? 0 : Math.min(ring.hole.w * 0.92, 460);
  ring.base = still(ring);
  return ring;
}

function trace(g, ring) {
  g.beginPath();
  for (let m = 0; m <= ROUND; m += 1.5) {
    const p = ring.at(m);
    if (m) g.lineTo(p.x, p.y);
    else g.moveTo(p.x, p.y);
  }
  g.closePath();
}
/** What does not move: ground, trees, houses, road. */
function still(ring) {
  const { w, h, dpr, at, scale } = ring;
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  g.fillStyle = GROUND;
  g.fillRect(0, 0, w, h);
  const line = Array.from({ length: 120 }, (_, i) => at((i / 120) * ROUND));
  const wide = scale * 6;
  const inside = (x, y) => Math.abs(x - ring.cx) < ring.hole.w / 2 && Math.abs(y - ring.cy) < ring.hole.h / 2;
  const count = Math.round((w * h) / 1500);
  for (let i = 0; i < count; i++) {
    const x = hash(i + 1) * w;
    const y = hash(i + 300) * h;
    const s = 7 + hash(i + 700) * 7;
    if (inside(x, y) || line.some((p) => Math.hypot(p.x - x, p.y - y + s * 0.8) < wide * 0.5 + s * 1.5)) continue;
    if (i % 17 === 0) {
      g.fillStyle = ROAD;
      g.fillRect(x - 10, y - 10, 20, 13);
      g.beginPath();
      g.moveTo(x - 13, y - 9);
      g.lineTo(x, y - 19);
      g.lineTo(x + 13, y - 9);
      g.fill();
      g.fillStyle = '#ffd070';
      g.fillRect(x - 3.5, y - 6, 7, 6);
      continue;
    }
    g.fillStyle = TREE;
    g.beginPath();
    g.moveTo(x, y - s * 2);
    g.lineTo(x + s * 0.8, y);
    g.lineTo(x - s * 0.8, y);
    g.fill();
  }
  g.lineJoin = 'round';
  trace(g, ring);
  g.strokeStyle = '#6d7893';
  g.lineWidth = wide;
  g.stroke();
  g.strokeStyle = ROAD;
  g.lineWidth = wide - 3;
  g.stroke();
  return cv;
}

/**
 * o: { calm, free, counts: Map(no → n) and fresh: Map(no → 0…1) for the cars that stand because of the last brake,
 *      me: words at the yellow car, red: they are about a brake, room: write the metres on the yellow road }
 */
export function drawRing(g, ring, run, now, o) {
  const { at, scale } = ring;
  g.drawImage(ring.base, 0, 0, ring.w, ring.h);
  const [me] = run.cars;
  const room = run.cars.at(-1).x + ROUND - me.x - CAR;
  g.lineCap = 'butt';
  // The room in front of the yellow car, lit by its own lamps, as on the poster.
  // Opaque mixtures of yellow and road, or the seams between the pieces would show.
  g.lineWidth = scale * 3.6;
  for (let m = 0; m < room; m += 1) {
    const p = at(me.x + CAR / 2 + m);
    const q = at(me.x + CAR / 2 + m + 1.4);
    const u = 0.66 * (1 - m / Math.max(46, room * 1.15));
    g.strokeStyle = `rgb(${10 + 245 * u} ${13 + 216 * u} ${22 - 22 * u})`;
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(q.x, q.y);
    g.stroke();
  }
  // Red light first, under all the cars, so that a jam reads as one red stretch.
  for (const c of run.cars) {
    if (c.brake <= 0) continue;
    const p = at(c.x - CAR * 0.55);
    const r = scale * (c.v < 1 ? 7 : 5.4);
    const glow = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    glow.addColorStop(0, 'rgba(255,59,42,.95)');
    glow.addColorStop(0.45, 'rgba(255,59,42,.42)');
    glow.addColorStop(1, 'rgba(255,59,42,0)');
    g.globalAlpha = 1;
    g.fillStyle = glow;
    g.beginPath();
    g.arc(p.x, p.y, r, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  run.cars.forEach((c, i) => car(g, at(c.x), scale, i ? paint(i + 2) : HI, c, !i));
  for (const c of run.cars) if (o.counts?.has(c.no)) number(g, at(c.x), scale * CAR, String(o.counts.get(c.no)), o.fresh.get(c.no) ?? 1, c.v < 2);
  if (o.room && room > 14) {
    // How much room is left, on the room itself.
    const p = at(me.x + CAR / 2 + room / 2);
    const size = Math.max(14, scale * 2.4);
    g.font = `900 ${size}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = size * 0.3;
    g.strokeStyle = ROAD;
    g.strokeText(`${Math.round(room)}m`, p.x, p.y);
    g.fillStyle = '#ffffff';
    g.fillText(`${Math.round(room)}m`, p.x, p.y);
  }
  if (o.me) tag(g, ring, at(me.x), o.me, o.red);
  middle(g, ring, run, now, o);
}

function car(g, p, k, color, c, mine) {
  const l = CAR * k * (mine ? 1.1 : 1);
  const w = (mine ? 2.75 : 2.5) * k;
  g.save();
  g.translate(p.x, p.y);
  g.rotate(p.a);
  if (!mine) {
    // Head lamps
    const beam = g.createLinearGradient(l / 2, 0, l / 2 + k * 5, 0);
    beam.addColorStop(0, 'rgba(255,240,190,.5)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(l / 2, -w * 0.4);
    g.lineTo(l / 2 + k * 5, -w * 0.75);
    g.lineTo(l / 2 + k * 5, w * 0.75);
    g.lineTo(l / 2, w * 0.4);
    g.fill();
  }
  g.fillStyle = '#05070c';
  g.beginPath();
  g.roundRect(-l / 2 - 1.5, -w / 2 - 1.5, l + 3, w + 3, k * 0.9);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(-l / 2, -w / 2, l, w, k * 0.8);
  g.fill();
  g.fillStyle = '#1a2130';
  g.beginPath();
  g.roundRect(l * 0.08, -w * 0.38, l * 0.17, w * 0.76, k * 0.3);
  g.roundRect(-l * 0.36, -w * 0.36, l * 0.12, w * 0.72, k * 0.3);
  g.fill();
  g.fillStyle = '#fff3c4';
  g.fillRect(l / 2 - k * 0.5, -w * 0.44, k * 0.5, w * 0.22);
  g.fillRect(l / 2 - k * 0.5, w * 0.22, k * 0.5, w * 0.22);
  g.fillStyle = c.brake > 0 ? RED : '#8d2b22';
  g.fillRect(-l / 2, -w * 0.46, k * 0.6, w * 0.3);
  g.fillRect(-l / 2, w * 0.16, k * 0.6, w * 0.3);
  if (c.brake > 0) {
    g.fillStyle = '#ffd9d2';
    g.fillRect(-l / 2, -w * 0.38, k * 0.3, w * 0.14);
    g.fillRect(-l / 2, w * 0.24, k * 0.3, w * 0.14);
  }
  g.restore();
}

function tag(g, ring, p, text, red) {
  // On the inner side of the road: outside are the buttons.
  const size = Math.max(13, Math.min(18, ring.scale * 1.9));
  g.font = `800 ${size}px ${FONT}`;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const w = g.measureText(text).width + size;
  const h = size * 1.65;
  const nx = Math.cos(p.a + Math.PI / 2);
  const ny = Math.sin(p.a + Math.PI / 2);
  const away = ring.scale * 3.4 + 6;
  const x = Math.max(w / 2 + 4, Math.min(ring.w - w / 2 - 4, p.x + nx * (away + w / 2)));
  const y = p.y + ny * (away + h / 2);
  g.fillStyle = red ? RED : HI;
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  g.fill();
  g.fillStyle = red ? '#ffffff' : '#0f1014';
  g.fillText(text, x, y + 0.5);
}

/** How many stand, and how many stood until now: a red range of hills that sinks into the plain. */
function middle(g, ring, run, now, { calm }) {
  const n = run.cars.filter((c) => c.v < 1).length;
  const wide = ring.wide;
  const u = ring.u;
  const { cx } = ring;
  const cy = ring.cy - ring.lift;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#c9d1e2';
  g.font = `800 ${15 * u}px ${FONT}`;
  g.fillText('とまっている車', cx, cy - 58 * u);
  const beat = n && !calm ? 1 + Math.max(0, Math.sin(now / 260)) * 0.03 : 1;
  g.fillStyle = n ? '#ff6a58' : HI;
  g.font = `900 ${66 * u * beat}px ${FONT}`;
  const num = String(n);
  const nw = g.measureText(num).width;
  g.fillText(num, cx - 12 * u, cy + 6 * u);
  g.font = `800 ${20 * u}px ${FONT}`;
  g.fillText('台', cx - 12 * u + nw / 2 + 15 * u, cy + 6 * u);
  // Two marks a second of the road's time.
  const log = run.log;
  const cols = 72;
  const cw = wide / cols;
  const sq = 8 * u;
  const y0 = cy + 76 * u;
  g.fillStyle = '#56617d';
  g.fillRect(cx - wide / 2, y0 + 1, wide, 2);
  const list = log.length > cols ? log.slice(-cols) : log;
  list.forEach((k, i) => {
    g.fillStyle = RED;
    for (let j = 0; j < k; j++) g.fillRect(cx - wide / 2 + i * cw, y0 - (j + 1) * (sq + 1.5) + 1, cw - 0.5, sq);
  });
  if (list.length) {
    g.fillStyle = HI;
    g.fillRect(cx - wide / 2 + (list.length - 1) * cw, y0 - 1, Math.max(5, cw), 7);
  }
}
