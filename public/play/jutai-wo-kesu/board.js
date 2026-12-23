/**
 * The whole queue on one winding road, from above: every car big enough to see. The yellow car always stands on
 * the same spot and the road runs under it. Distances are drawn shorter the longer they are, so that 32 cars fit,
 * but nearer is always nearer: a jam is a bunch, and the room in front of the yellow car is the yellow road.
 */
import { CAR } from './sim.js';
import { FONT, HI, RED, SKY, hash, paint } from './draw.js';

/** From the front of one car to the front of the next, in car lengths, for `gap` metres between them. */
const pitch = (gap) => 1 + 0.34 * Math.sqrt(Math.max(0, gap) / 2.6);
/** Car lengths of road needed behind and ahead of the yellow car. */
const TAIL = 50;
const HEAD = 18.5;

export function makeBoard(box, dpr) {
  const long = TAIL + HEAD;
  // As many bends as make the cars biggest: between them there has to be room for a label.
  let best = null;
  for (let rows = 2; rows <= 9; rows++) {
    const gap = box.h / rows;
    const r = gap / 2;
    const pad = Math.max(10, gap * 0.33);
    const row = box.w - pad * 2 - r * 2;
    if (row < r * 2) continue;
    const total = row * rows + Math.PI * r * (rows - 1) + r;
    const car = Math.min(total / long, gap * 0.62);
    if (!best || car > best.car) best = { rows, gap, r, pad, row, car };
  }
  const { rows, gap, r, pad, row } = best;
  const pts = [];
  const xl = box.x + pad + r;
  const xr = xl + row;
  // From the end of the queue, below, to its front, above.
  for (let k = 0; k < rows; k++) {
    const y = box.y + box.h - gap * (k + 0.42);
    const right = k % 2 === 0;
    for (let i = 0; i <= 24; i++) pts.push([right ? xl + (row * i) / 24 : xr - (row * i) / 24, y]);
    if (k === rows - 1) break;
    for (let i = 1; i < 14; i++) {
      const t = (i / 14) * Math.PI;
      pts.push([(right ? xr : xl) + Math.sin(t) * r * (right ? 1 : -1), y - r + Math.cos(t) * r]);
    }
  }
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len.at(-1);
  const at = (d) => {
    const q = Math.max(0, Math.min(total, d));
    let lo = 0;
    let hi = len.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (len[mid] <= q) lo = mid;
      else hi = mid;
    }
    const f = (q - len[lo]) / (len[hi] - len[lo] || 1);
    return { x: pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f, y: pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f, a: Math.atan2(pts[hi][1] - pts[lo][1], pts[hi][0] - pts[lo][0]), out: d < -1 || d > total + 1 };
  };
  // The yellow car stands on a straight, or its name would lie on the car in front.
  const bend = row + Math.PI * r;
  const want = (total * TAIL) / long;
  const k = Math.min(rows - 1, Math.floor((want + (Math.PI * r) / 2) / bend));
  const room = Math.min(row / 2, best.car * 1.6);
  const me = Math.max(k * bend + room, Math.min(k * bend + row - room, want));
  /** The middle of the free strip next to a height on the board. */
  const strip = (y) => box.y + box.h - gap * (Math.max(0, Math.min(rows - 2, Math.round((box.y + box.h - y) / gap - 0.92))) + 0.92);
  return { box, dpr, pts, at, total, gap, car: best.car, me, strip, bases: new Map() };
}

function base(board, sky) {
  if (board.bases.has(sky)) return board.bases.get(sky);
  const { box, pts, car, dpr } = board;
  const c = SKY[sky];
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(box.w * dpr);
  cv.height = Math.ceil(box.h * dpr);
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  g.translate(-box.x, -box.y);
  g.fillStyle = c.ground;
  g.fillRect(box.x, box.y, box.w, box.h);
  const far = (x, y) => pts.every(([px, py]) => Math.abs(px - x) > car * 0.62 || Math.abs(py - y) > car * 0.62);
  const count = Math.round((box.w * box.h) / 1100);
  for (let i = 0; i < count; i++) {
    const x = box.x + hash(i + 1) * box.w;
    const y = box.y + 12 + hash(i + 300) * (box.h - 12);
    const s = 5 + hash(i + 700) * 5;
    if (!far(x, y) || !far(x, y - s * 1.6)) continue;
    g.fillStyle = c.tree;
    g.beginPath();
    g.moveTo(x, y - s * 2);
    g.lineTo(x + s * 0.8, y);
    g.lineTo(x - s * 0.8, y);
    g.fill();
    if (sky !== 'snow') continue;
    g.fillStyle = '#e8edf2';
    g.beginPath();
    g.moveTo(x, y - s * 2);
    g.lineTo(x + s * 0.4, y - s);
    g.lineTo(x - s * 0.4, y - s);
    g.fill();
  }
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = c.road;
  g.lineWidth = car * 0.86;
  g.stroke();
  board.bases.set(sky, cv);
  return cv;
}

/** Where every car stands on the board, along the road. */
function places(board, run) {
  const d = new Array(run.cars.length);
  d[run.me] = board.me;
  for (let i = run.me - 1; i >= 0; i--) d[i] = d[i + 1] + pitch(run.cars[i].x - run.cars[i + 1].x - CAR) * board.car;
  for (let i = run.me + 1; i < run.cars.length; i++) d[i] = d[i - 1] - pitch(run.cars[i - 1].x - run.cars[i].x - CAR) * board.car;
  return d;
}

/**
 * o: { sky, tag (words over the last car), now (ms), calm, counts: Map(no → n), pops: [{ no, n, u }],
 *      glow: how many cars from the end are lit, for the introduction, meTag, goal: false to leave the bar out }
 */
export function drawBoard(g, board, run, o) {
  const { box, car, at } = board;
  const c = SKY[o.sky];
  g.save();
  g.beginPath();
  g.rect(box.x, box.y, box.w, box.h);
  g.clip();
  g.drawImage(base(board, o.sky), box.x, box.y, box.w, box.h);
  const d = places(board, run);
  const me = run.cars[run.me];
  // The dashes run backwards under the cars: that is how fast the yellow car goes.
  g.strokeStyle = c.line;
  g.globalAlpha = 0.5;
  g.lineWidth = Math.max(1, car * 0.05);
  const dash = car * 1.6;
  for (let q = -((me.x / CAR) * car * 0.5) % dash; q < board.total; q += dash) {
    if (q < 0) continue;
    const a = at(q);
    const b = at(q + dash * 0.4);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.globalAlpha = 1;
  // The room in front of the yellow car.
  if (run.me > 0) {
    g.lineWidth = car * 0.6;
    g.strokeStyle = `color-mix(in srgb, ${HI} 62%, ${c.road})`;
    g.beginPath();
    for (let q = d[run.me] + car * 0.5; q <= d[run.me - 1] - car * 0.5; q += 3) {
      const p = at(q);
      g.lineTo(p.x, p.y);
    }
    g.stroke();
  }
  // Brake lamps first, under all the cars: a wave reads as one red stretch that walks.
  run.cars.forEach((q, i) => {
    if (q.brake <= 0) return;
    const p = at(d[i] - car * 0.3);
    if (p.out) return;
    const r = car * (q.v < 1 ? 1.15 : 0.85);
    const glow = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    glow.addColorStop(0, 'rgba(255,59,42,.95)');
    glow.addColorStop(0.5, 'rgba(255,59,42,.5)');
    glow.addColorStop(1, 'rgba(255,59,42,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(p.x, p.y, r, 0, 7);
    g.fill();
  });
  const last = run.cars.length - 1;
  run.cars.forEach((q, i) => {
    const p = at(d[i]);
    if (p.out) return;
    const lit = o.glow !== undefined && i > run.me && i >= run.cars.length - o.glow;
    body(g, p, car, q, i === run.me ? HI : i === last ? '#ffffff' : paint(q.no || 3), i === run.me || i === last || lit, c.road, lit);
  });
  // How many already stand, each on its own car.
  if (o.counts) {
    run.cars.forEach((q, i) => {
      const n = o.counts.get(q.no);
      if (n) number(g, at(d[i]), car, String(n), o.fresh?.get(q.no) ?? 1, q.v < 2);
    });
  }
  if (o.meTag) flag(g, board, at(d[run.me]), o.meTag, HI);
  const p = at(d[last]);
  if (o.tag && !p.out) flag(g, board, p, o.tag, '#ffffff', o.calm ? 0 : Math.sin((o.now ?? 0) / 260) * 1.5);
  g.restore();
}

function body(g, p, car, c, color, edge, road, lit) {
  const l = car * 0.94;
  const w = car * 0.47;
  g.save();
  g.translate(p.x, p.y);
  g.rotate(p.a);
  g.fillStyle = lit ? HI : edge ? '#0f1014' : road;
  const e = lit ? 3 : edge ? 2 : 1;
  g.beginPath();
  g.roundRect(-l / 2 - e, -w / 2 - e, l + e * 2, w + e * 2, car * 0.16);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(-l / 2, -w / 2, l, w, car * 0.13);
  g.fill();
  if (car > 13) {
    g.fillStyle = 'rgba(15,20,32,.82)';
    g.fillRect(l * 0.1, -w * 0.36, l * 0.15, w * 0.72);
    g.fillRect(-l * 0.33, -w * 0.34, l * 0.1, w * 0.68);
  }
  g.fillStyle = '#fff3c4';
  g.fillRect(l / 2 - car * 0.07, -w * 0.42, car * 0.07, w * 0.24);
  g.fillRect(l / 2 - car * 0.07, w * 0.18, car * 0.07, w * 0.24);
  g.fillStyle = c.brake > 0 ? RED : '#8d2b22';
  g.fillRect(-l / 2, -w * 0.46, car * 0.11, w * 0.32);
  g.fillRect(-l / 2, w * 0.14, car * 0.11, w * 0.32);
  g.restore();
}

/** Which one it was to come to stand, red while it stands. u: 0 just now, 1 and more some time ago. */
export function number(g, p, car, text, u, stands) {
  if (p.out) return;
  const r = Math.max(8, car * 0.4) * (u < 1 ? 1.7 - 0.7 * u : 1);
  g.fillStyle = stands ? RED : '#ffffff';
  g.beginPath();
  g.arc(p.x, p.y, r, 0, 7);
  g.fill();
  g.fillStyle = stands ? '#ffffff' : '#0f1014';
  g.font = `900 ${r * (text.length > 1 ? 1.05 : 1.3)}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, p.x, p.y + r * 0.06);
  g.textAlign = 'left';
}

/** A label in the free strip between two bends, never on a car. */
function flag(g, board, p, text, back, dy = 0) {
  const { box, gap, car } = board;
  const size = Math.max(12, Math.min(20, (gap - car) * 0.46));
  g.font = `800 ${size}px ${FONT}`;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const w = g.measureText(text).width + size;
  const h = size * 1.45;
  if (Math.abs(Math.sin(p.a)) > 0.4) {
    // In a bend the road is above and below the car: the free ground is beside it, inside the bend.
    const s = p.x > box.x + box.w / 2 ? -1 : 1;
    const edge = p.x + s * (car * 0.5 + 9);
    const y = board.strip(p.y);
    g.fillStyle = back;
    g.beginPath();
    g.roundRect(s < 0 ? edge - w : edge, y - h / 2, w, h, size * 0.4);
    g.fill();
    g.beginPath();
    g.moveTo(edge, y - 5);
    g.lineTo(edge, y + 5);
    g.lineTo(edge - s * 7, y + Math.max(-6, Math.min(6, p.y - y)));
    g.fill();
    g.fillStyle = '#0f1014';
    g.fillText(text, (s < 0 ? edge - w : edge) + size / 2, y + 0.5);
    return;
  }
  const x = Math.max(box.x + 3, Math.min(box.x + box.w - w - 3, p.x - w / 2));
  const top = p.y - car * 0.42 - h - 5;
  const up = top > box.y + 1;
  const y = (up ? top : p.y + car * 0.42 + 6) + dy * 0.6;
  g.fillStyle = back;
  g.beginPath();
  g.roundRect(x, y, w, h, size * 0.4);
  g.fill();
  g.beginPath();
  const s = up ? 1 : -1;
  const edge = up ? y + h - 1 : y + 1;
  g.moveTo(p.x - 5, edge);
  g.lineTo(p.x + 5, edge);
  g.lineTo(p.x, edge + 6 * s);
  g.fill();
  g.fillStyle = '#0f1014';
  g.fillText(text, x + size / 2, y + h / 2 + 0.5);
}
