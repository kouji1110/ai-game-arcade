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

/** Car lengths from the front of a car to a point `s` metres ahead of it: the length of a car, and then pitch(). */
const span = (s) => (s < CAR ? Math.max(0, s) / CAR : pitch(s - CAR));
/**
 * Where every car stands on the board, along the road, and where the goal lies. When the yellow car has reached the
 * goal, the goal stays where it is, and those behind come to it one by one. Who has arrived has no place any more.
 */
function places(board, run) {
  const d = new Array(run.cars.length);
  const { goal } = run.stage;
  if (run.cars[run.me].x >= goal) {
    let i = run.me;
    while (i < run.cars.length && run.cars[i].x >= goal) i++;
    for (let from = null; i < run.cars.length; i++) {
      d[i] = from === null ? board.me - span(goal - run.cars[i].x) * board.car : from - pitch(run.cars[i - 1].x - run.cars[i].x - CAR) * board.car;
      from = d[i];
    }
    return { d, goal: board.me };
  }
  d[run.me] = board.me;
  for (let i = run.me - 1; i >= 0; i--) d[i] = d[i + 1] + pitch(run.cars[i].x - run.cars[i + 1].x - CAR) * board.car;
  for (let i = run.me + 1; i < run.cars.length; i++) d[i] = d[i - 1] - pitch(run.cars[i - 1].x - run.cars[i].x - CAR) * board.car;
  const next = run.cars.findIndex((c) => c.x < goal);
  const line = d[next] + span(goal - run.cars[next].x) * board.car;
  for (let i = 0; i < next; i++) d[i] = undefined;
  return { d, goal: line };
}

/**
 * o: { sky, tag (words over the last car), now (ms), calm, counts: Map(no → n), fresh: Map(no → 0…1),
 *      glow: how many cars from the end are lit, for the introduction, meTag, goal: the name of the place at the goal,
 *      saved: Map(no → { n, u: 0…1 }): the cars that were spared a stop,
 *      room: write the metres on the yellow road, front: the waves coming from ahead (wave.js) }
 */
export function drawBoard(g, board, run, o) {
  const { box, car, at } = board;
  const c = SKY[o.sky];
  g.save();
  g.beginPath();
  g.rect(box.x, box.y, box.w, box.h);
  g.clip();
  g.drawImage(base(board, o.sky), box.x, box.y, box.w, box.h);
  const { d, goal } = places(board, run);
  const me = run.cars[run.me];
  const home = me.x >= run.stage.goal;
  // The dashes run backwards under the cars: that is how fast the yellow car goes.
  g.strokeStyle = c.line;
  g.globalAlpha = 0.5;
  g.lineWidth = Math.max(1, car * 0.05);
  const dash = car * 1.6;
  for (let q = -((Math.min(me.x, run.stage.goal) / CAR) * car * 0.5) % dash; q < board.total; q += dash) {
    if (q < 0) continue;
    const a = at(q);
    const b = at(q + dash * 0.4);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.globalAlpha = 1;
  slopes(g, board, run, d, c);
  // The room in front of the yellow car.
  const end = d[run.me - 1] === undefined ? goal : d[run.me - 1] - car * 0.5;
  if (run.me > 0 && !home) {
    g.lineWidth = car * 0.6;
    g.strokeStyle = `color-mix(in srgb, ${HI} 62%, ${c.road})`;
    g.beginPath();
    for (let q = d[run.me] + car * 0.5; q <= end; q += 3) {
      const p = at(q);
      g.lineTo(p.x, p.y);
    }
    g.stroke();
  }
  // From the start it would only stand in the way: it comes when the road is nearly over.
  const soon = o.goal && (home || run.stage.goal - me.x < 450) && goal < board.total;
  if (soon) finish(g, at(goal), car);
  // Brake lamps first, under all the cars: a wave reads as one red stretch that walks.
  run.cars.forEach((q, i) => {
    if (q.brake <= 0 || d[i] === undefined) return;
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
  for (const w of o.front ?? []) spark(g, board, w, d, run, o);
  run.cars.forEach((q, i) => {
    if (d[i] === undefined) return;
    const p = at(d[i]);
    if (p.out) return;
    const lit = o.glow !== undefined && i > run.me && i >= run.cars.length - o.glow;
    body(g, p, car, q, i === run.me ? HI : i === last ? '#ffffff' : paint(q.no || 3), i === run.me || i === last || lit, c.road, lit);
  });
  // Who stands, and the how manieth it was. Rolling again, the number goes: what stays red is the jam.
  if (o.counts) {
    run.cars.forEach((q, i) => {
      const n = o.counts.get(q.no);
      if (n && q.v < 2 && d[i] !== undefined) number(g, at(d[i]), car, String(n), o.fresh?.get(q.no) ?? 1);
    });
  }
  // Who rolled on where an ordinary driver would have made them stand: counted in yellow.
  if (o.saved?.size) {
    run.cars.forEach((q, i) => {
      const s = o.saved.get(q.no);
      if (s && d[i] !== undefined) number(g, at(d[i]), car, String(s.n), s.u, HI, '#0f1014');
    });
  }
  if (o.room && !home && end - d[run.me] > car * 1.7) metres(g, at((d[run.me] + car * 0.5 + end) / 2), car, `${Math.round((run.cars[run.me - 1]?.x ?? run.stage.goal) - me.x - CAR)}m`);
  if (soon) {
    // The names of the two cars go first: where they would lie on it, the line alone says enough.
    const q = at(goal);
    const near = [home ? null : d[run.me], d[last]].some((e) => e !== null && e !== undefined && Math.abs(at(e).x - q.x) < car * 4 && at(e).y > q.y + board.gap * 0.5 && at(e).y < q.y + board.gap * 1.5);
    if (!near) flag(g, board, q, o.goal, '#05060a', 0, true);
  }
  if (o.meTag && !home) flag(g, board, at(d[run.me]), o.meTag, HI);
  if (d[last] === undefined) return g.restore();
  const p = at(d[last]);
  if (o.tag && !p.out) flag(g, board, p, o.tag, '#ffffff', o.calm ? 0 : Math.sin((o.now ?? 0) / 260) * 1.5);
  g.restore();
}

/** Where on the board metre x of the road lies, between the cars as they stand; undefined when nobody is near it. */
function along(run, d, x) {
  const { cars } = run;
  for (let i = 1; i < cars.length; i++) {
    if (d[i] === undefined || d[i - 1] === undefined || cars[i].x > x || cars[i - 1].x < x) continue;
    return d[i] + ((d[i - 1] - d[i]) * (x - cars[i].x)) / (cars[i - 1].x - cars[i].x || 1);
  }
}
/** A slope on the board: arrow heads that point the way it falls, so that up and down are told apart without a word. */
function slopes(g, board, run, d, c) {
  const { car, at } = board;
  const w = car * 0.3;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = Math.max(1.5, car * 0.09);
  g.strokeStyle = '#ffb52e';
  for (const [from, to, pulls] of run.stage.slopes ?? []) {
    for (let x = from + 6; x < to; x += 9) {
      const q = along(run, d, x);
      if (q === undefined || q < 0 || q > board.total) continue;
      const p = at(q);
      const s = pulls > 0 ? 1 : -1;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      g.beginPath();
      g.moveTo(-w * 0.35 * s, -w);
      g.lineTo(w * 0.35 * s, 0);
      g.lineTo(-w * 0.35 * s, w);
      g.stroke();
      g.restore();
    }
  }
  g.lineCap = 'butt';
  g.lineJoin = 'miter';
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

/** The line at the goal: black and white squares across the road. */
function finish(g, p, car) {
  g.save();
  g.translate(p.x, p.y);
  g.rotate(p.a);
  const s = (car * 0.86) / 4;
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 2; k++) {
      g.fillStyle = (i + k) % 2 ? '#0f1014' : '#ffffff';
      g.fillRect((k - 1) * s, (i - 2) * s, s, s);
    }
  g.restore();
}

/**
 * A wave on its way to the yellow car: a spark that runs back along the road from car to car, as on a fuse. Where it
 * finds room it goes out in a yellow ring; else the yellow car brakes, and it runs on behind as red numbers.
 */
function spark(g, board, w, d, run, o) {
  const { car, at } = board;
  if (w.out !== null) {
    if (d[run.me] === undefined) return;
    const u = Math.min(1, w.out);
    const p = at(d[run.me] + car * 0.9);
    g.strokeStyle = HI;
    g.globalAlpha = 1 - u;
    g.lineWidth = car * 0.3 * (1 - u) + 1;
    g.beginPath();
    g.arc(p.x, p.y, car * (0.5 + u * 2.2), 0, 7);
    g.stroke();
    g.globalAlpha = 1;
    return;
  }
  const [a, b] = [Math.max(0, Math.floor(w.pos)), Math.min(run.me - 1, Math.ceil(w.pos))];
  if (d[a] === undefined || d[b] === undefined) return;
  const q = d[a] + (d[b] - d[a]) * (w.pos - a) - car * 0.55;
  const p = at(q);
  if (p.out) return;
  // What it has run through still glows.
  g.lineWidth = car * 0.5;
  g.lineCap = 'round';
  const tail = Math.min(board.total, q + car * 3.2);
  for (let m = q; m < tail; m += car * 0.25) {
    const [f, t] = [at(m), at(m + car * 0.27)];
    g.strokeStyle = `rgba(255,59,42,${(0.85 * (1 - (m - q) / (car * 3.2))).toFixed(2)})`;
    g.beginPath();
    g.moveTo(f.x, f.y);
    g.lineTo(t.x, t.y);
    g.stroke();
  }
  g.lineCap = 'butt';
  const r = car * (0.42 + (o.calm ? 0 : 0.1 * Math.sin((o.now ?? 0) / 55)));
  g.fillStyle = RED;
  g.beginPath();
  g.arc(p.x, p.y, r * 1.45, 0, 7);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(p.x, p.y, r * 0.72, 0, 7);
  g.fill();
}

/** How much room there is, on the room itself: the same in the round road and in the replay. */
export function metres(g, p, car, text, road = '#0a0d16') {
  const size = Math.max(14, car * 0.62);
  g.font = `900 ${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.3;
  g.strokeStyle = road;
  g.strokeText(text, p.x, p.y);
  g.fillStyle = '#ffffff';
  g.fillText(text, p.x, p.y);
  g.textAlign = 'left';
}

/** The how manieth it was to come to stand. u: 0 just now, 1 and more some time ago. */
export function number(g, p, car, text, u, back = RED, ink = '#ffffff') {
  if (p.out) return;
  const r = Math.max(8, car * 0.4) * (u < 1 ? 1.7 - 0.7 * u : 1);
  g.fillStyle = back;
  g.beginPath();
  g.arc(p.x, p.y, r, 0, 7);
  g.fill();
  g.fillStyle = ink;
  g.font = `900 ${r * (text.length > 1 ? 1.05 : 1.3)}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, p.x, p.y + r * 0.06);
  g.textAlign = 'left';
}

/** A label in the free strip between two bends, never on a car. */
function flag(g, board, p, text, back, dy = 0, below = false) {
  const ink = back === '#05060a' ? '#ffb52e' : '#0f1014';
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
    g.fillStyle = ink;
    g.fillText(text, (s < 0 ? edge - w : edge) + size / 2, y + 0.5);
    return;
  }
  const x = Math.max(box.x + 3, Math.min(box.x + box.w - w - 3, p.x - w / 2));
  const top = p.y - car * 0.42 - h - 5;
  const up = !below && top > box.y + 1;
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
  g.fillStyle = ink;
  g.fillText(text, x + size / 2, y + h / 2 + 0.5);
}
