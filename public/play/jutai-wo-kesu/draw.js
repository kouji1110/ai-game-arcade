import { CAR, pull } from './sim.js';

/** Flat colours for each hour: sky, far hills, near ground, road, line on the road, snow on the banks. */
export const SKY = {
  evening: { sky: '#e8835a', far: '#7d4a5c', ground: '#4b3a4c', road: '#2c2733', line: '#cdb9ae', tree: '#382c3c', window: '#ffd98a' },
  dusk: { sky: '#46558c', far: '#2e3763', ground: '#262c4b', road: '#181b2e', line: '#99a2c4', tree: '#1c213a', window: '#ffd98a' },
  night: { sky: '#141a2b', far: '#1d2539', ground: '#222b3f', road: '#10141f', line: '#7e8aa6', tree: '#18203a', window: '#ffd070' },
  snow: { sky: '#39424f', far: '#5c6876', ground: '#8c98a6', road: '#3a424e', line: '#c9d1da', tree: '#566272', window: '#ffd98a' },
  dawn: { sky: '#f0b69a', far: '#8f86a6', ground: '#6a6685', road: '#38374c', line: '#dcd3dc', tree: '#545170', window: '#fff0c0' },
};
const PAINT = ['#d9d4c7', '#7d8ba0', '#b4513f', '#4f7a76', '#c9a24a', '#5a5f73', '#e6e6e6', '#8a6f8f', '#68885a', '#3f5f8f'];
export const RED = '#ff3b2a';
export const HI = '#ffe500';
export const FONT = "-apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
export const paint = (no) => (no === 0 ? HI : PAINT[(((no * 7) % 10) + 10) % 10]);
export const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Where the two pictures go in a w×h window: the road from behind the car, and the queue. foot: what the pedal
 * covers, scale: the height of the scale over it. The car stands above both (road.low).
 */
export function layout(w, h, foot, scale) {
  if (w > h) return { road: { x: 0, y: 0, w: w * 0.5, h, low: foot + scale }, board: { x: w * 0.5, y: 0, w: w * 0.5, h } };
  const cut = Math.round((h - foot) * 0.5);
  return { road: { x: 0, y: 0, w, h: cut, low: scale }, board: { x: 0, y: cut, w, h: h - cut - foot } };
}

/* ---------- the road, from a little above and behind your car ---------- */

const EYE = 5.4;
const BACK = 10.5;
/** How much the road bends at metre x, 1/m. */
const bend = (x) => 0.0011 * Math.sin(x / 95) + 0.0007 * Math.sin(x / 41 + 2);

/** Drawn steeper than it is: from a seat a real slope looks steeper too. */
const STEEP = 1.8;
/** Metres of height at every tenth metre of a stage: what the slopes add up to. */
const lands = new WeakMap();
function heightOf(stage, x) {
  if (!stage.slopes?.length) return 0;
  let land = lands.get(stage);
  if (!land) {
    land = [0];
    for (let m = 0; m < 260; m++) land.push(land[m] - (pull(stage, m * 10 + 5) / 9.8) * 10 * STEEP);
    lands.set(stage, land);
  }
  const q = Math.max(0, Math.min(land.length - 1.001, x / 10));
  const i = Math.floor(q);
  return land[i] + (land[i + 1] - land[i]) * (q - i);
}

/** eye: the car from behind which one looks: yours, and when you have arrived the last one. */
export function drawRoad(g, scene, stage, run, now, down, eye = run.me) {
  const b = scene.lay.road;
  const c = SKY[stage.sky];
  const me = run.cars[eye];
  const cx = b.x + b.w * 0.5;
  const see = b.h - b.low;
  const level = b.y + see * 0.42;
  const f = Math.min(b.w * 1.02, see * 1.25, ((see * 0.54) / EYE) * BACK);
  const k = bend(me.x + 40);
  // The car leans with the road: on the slope the far hills sink or rise, and the road ahead stands up or falls away.
  const lean = (-pull(stage, me.x) / 9.8) * STEEP;
  const own = heightOf(stage, me.x);
  const rise = (z) => heightOf(stage, me.x + z) - own - lean * z;
  const hy = level + lean * f;
  const P = (z, side, up = 0) => {
    const d = Math.max(1.6, z + BACK);
    const s = f / d;
    return { x: cx + (side + k * z * z * 0.5) * s, y: level + (EYE - up - rise(z)) * s, s };
  };
  g.save();
  g.beginPath();
  g.rect(b.x, b.y, b.w, b.h);
  g.clip();
  g.fillStyle = c.sky;
  g.fillRect(b.x, b.y, b.w, b.h);
  if (stage.sky === 'dawn') {
    // The sun is up when the last car is due.
    const u = Math.max(0, Math.min(1, run.t / (stage.limit ?? 170)));
    g.fillStyle = '#fff2c9';
    g.beginPath();
    g.arc(cx + b.w * 0.2, hy + b.h * 0.07 - u * b.h * 0.13, b.h * 0.055, 0, 7);
    g.fill();
  }
  if (stage.sky === 'night' || stage.sky === 'dusk') {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) {
      g.globalAlpha = 0.25 + hash(i + 5) * 0.55;
      g.fillRect(b.x + hash(i + 40) * b.w, b.y + hash(i + 80) * (hy - b.y) * 0.9, 1.6, 1.6);
    }
    g.globalAlpha = 1;
  }
  // Hills slide sideways as the road turns.
  const shift = -Math.atan(k * 60) * f * 0.5 - me.x * 0.05;
  g.fillStyle = c.far;
  g.beginPath();
  g.moveTo(b.x, hy + 2);
  for (let x = 0; x <= b.w + 12; x += 12) {
    const q = (x - shift) / b.w;
    g.lineTo(b.x + x, hy - b.h * (0.06 + 0.05 * Math.sin(q * 5.1) + 0.028 * Math.sin(q * 12.7 + 1)));
  }
  g.lineTo(b.x + b.w + 12, hy + 2);
  g.fill();
  g.fillStyle = c.ground;
  g.fillRect(b.x, hy, b.w, b.h);

  const strip = (l, r, color) => {
    g.fillStyle = color;
    g.beginPath();
    const zs = [];
    for (let z = -8.6; z < 420; z = (z + BACK) * 1.17 - BACK) zs.push(z);
    for (const z of zs) {
      const p = P(z, l);
      g.lineTo(p.x, p.y);
    }
    for (const z of zs.reverse()) {
      const p = P(z, r);
      g.lineTo(p.x, p.y);
    }
    g.fill();
  };
  strip(-150, 150, c.ground);
  strip(-2.3, 5.9, c.road);
  strip(-2.05, -1.9, c.line);
  strip(5.5, 5.65, c.line);
  // Centre dashes and posts are nailed to the ground, so they show how fast you go.
  const first = Math.floor((me.x - 8) / 10) * 10;
  for (let m = first; m < me.x + 260; m += 10) {
    const z = m - me.x;
    if (z < -8) continue;
    const a = P(z, 1.72);
    const a2 = P(z, 1.88);
    const d = P(z + 5, 1.72);
    const d2 = P(z + 5, 1.88);
    g.fillStyle = c.line;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(a2.x, a2.y);
    g.lineTo(d2.x, d2.y);
    g.lineTo(d.x, d.y);
    g.fill();
  }
  // Behind the top of a slope nothing is seen of what stands lower.
  const hides = [];
  for (let z = 0, y = Infinity; z < 340; z += 10) hides.push((y = Math.min(y, P(z, 0).y)));
  const hidden = (z) => z > 20 && P(z, 0).y > hides[Math.floor(z / 10) - 1] + 1.5;
  for (const [from, , g9] of stage.slopes ?? []) {
    const z = from - 25 - me.x;
    if (z > -7 && z < 260 && !hidden(z)) slopeSign(g, P(z, -3.7), g9);
  }
  for (let m = first + 250; m >= first; m -= 10) {
    const z = m - me.x;
    if (z < -7.5 || hidden(z)) continue;
    // No tree just before a slope's sign: it would stand in front of it
    const bare = stage.slopes?.some(([from]) => m > from - 70 && m < from - 20);
    if (hash(m) > 0.35 && !bare) tree(g, P(z, -5.5 - hash(m + 1) * 14), 4 + hash(m + 2) * 4, c, stage.sky);
    if (hash(m + 3) > 0.35) tree(g, P(z, 9 + hash(m + 4) * 14), 4 + hash(m + 5) * 4, c, stage.sky);
    if (m % 20 === 0) {
      for (const side of [-3, 6.6]) {
        const p = P(z, side);
        g.fillStyle = '#e9e9e4';
        g.fillRect(p.x - 0.06 * p.s, p.y - 0.95 * p.s, 0.12 * p.s, 0.95 * p.s);
        g.fillStyle = '#ff8a2a';
        g.fillRect(p.x - 0.06 * p.s, p.y - 0.9 * p.s, 0.12 * p.s, 0.2 * p.s);
      }
    }
  }
  for (let i = 0; i < run.cars.length; i++) {
    const o = run.cars[i];
    const z = o.x - me.x;
    if (z < -7 || z > 330 || hidden(z)) continue;
    // Seen from the back, each car stands a little to one side so that the ones ahead show.
    const side = i === eye ? 0 : (hash(o.no + 50) - 0.5) * 0.7;
    back(g, P(z, side), o, i === run.me, c, i === run.cars.length - 1);
  }
  if (run.auto && down && eye === run.me) smoke(g, P(0, 0), run.push, now);
  if (stage.sky === 'snow') {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      const u = (hash(i) + (now / 1000) * (0.12 + hash(i + 9) * 0.1)) % 1;
      const sway = Math.sin(now / 900 + i) * 8;
      const size = 1.5 + hash(i + 20) * 2.4;
      g.fillRect(b.x + ((hash(i + 60) * b.w + sway + b.w) % b.w), b.y + u * b.h, size, size);
    }
  }
  g.restore();
}

/** The yellow warning sign at the foot of a slope: its line goes up or down, and so does the arrow. */
function slopeSign(g, p, pulls) {
  const r = 1.05 * p.s;
  if (r < 3) return;
  const y = p.y - 2.9 * p.s;
  g.fillStyle = '#b9bcc2';
  g.fillRect(p.x - 0.06 * p.s, y, 0.12 * p.s, 2.9 * p.s);
  const diamond = (q, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(p.x, y - q);
    g.lineTo(p.x + q, y);
    g.lineTo(p.x, y + q);
    g.lineTo(p.x - q, y);
    g.fill();
  };
  diamond(r, '#0f1014');
  diamond(r * 0.9, HI);
  const up = pulls < 0 ? 1 : -1;
  g.strokeStyle = g.fillStyle = '#0f1014';
  g.beginPath();
  g.moveTo(p.x - r * 0.48, y + r * 0.3);
  g.lineTo(p.x + r * 0.48, y + r * 0.3);
  g.lineTo(p.x + r * 0.48 * up, y - r * 0.12);
  g.fill();
  g.lineWidth = Math.max(1, r * 0.11);
  g.beginPath();
  g.moveTo(p.x - r * 0.4, y - r * (0.12 - 0.2 * up));
  g.lineTo(p.x + r * 0.22, y - r * (0.12 + 0.12 * up));
  g.stroke();
  g.beginPath();
  g.moveTo(p.x + r * 0.42, y - r * (0.12 + 0.24 * up));
  g.lineTo(p.x + r * 0.13, y - r * (0.12 + 0.3 * up));
  g.lineTo(p.x + r * 0.25, y - r * (0.12 - 0.05 * up));
  g.fill();
}

/** Pushing the pedal against the brake: the wheels smoke, more and more. */
function smoke(g, p, hot, now) {
  const n = 5 + Math.round(hot * 3);
  for (let i = 0; i < n; i++) {
    const u = (now / 900 + hash(i + 11)) % 1;
    const side = i % 2 ? 1 : -1;
    const r = (0.16 + u * 0.5) * p.s * (0.7 + hot * 0.09);
    g.fillStyle = `rgba(226,230,238,${(1 - u) * 0.55})`;
    g.beginPath();
    g.arc(p.x + side * (0.72 + u * 0.5 + hash(i) * 0.2) * p.s, p.y - (0.1 + u * 1.5) * p.s, r, 0, 7);
    g.fill();
  }
}

function tree(g, p, tall, c, sky) {
  if (p.s < 1.2) return;
  const h = tall * p.s;
  g.fillStyle = c.tree;
  g.beginPath();
  g.moveTo(p.x, p.y - h);
  g.lineTo(p.x + h * 0.27, p.y);
  g.lineTo(p.x - h * 0.27, p.y);
  g.fill();
  if (sky !== 'snow') return;
  g.fillStyle = '#e8edf2';
  g.beginPath();
  g.moveTo(p.x, p.y - h);
  g.lineTo(p.x + h * 0.13, p.y - h * 0.52);
  g.lineTo(p.x - h * 0.13, p.y - h * 0.52);
  g.fill();
}

/** A car from behind. p is where its back wheels stand. */
function back(g, p, car, mine, c, last) {
  const s = p.s;
  const tall = mine ? 1.45 : 1.35 + hash(car.no + 9) * 0.55;
  const w = 1.72 * s;
  const x = p.x - w / 2;
  const top = p.y - tall * s;
  const r = Math.min(0.22 * s, 10);
  const body = mine ? HI : last ? '#ffffff' : paint(car.no || 3);
  const on = car.brake > 0;
  if (on) {
    g.fillStyle = RED;
    g.globalAlpha = 0.28;
    g.beginPath();
    g.ellipse(p.x, p.y - 0.75 * s, 1.75 * s + 3, 0.72 * s + 3, 0, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  }
  g.fillStyle = '#08090c';
  g.fillRect(x + 0.1 * s, p.y - 0.34 * s, 0.26 * s, 0.34 * s);
  g.fillRect(x + w - 0.36 * s, p.y - 0.34 * s, 0.26 * s, 0.34 * s);
  g.fillStyle = body;
  g.beginPath();
  g.roundRect(x + 0.13 * s, top, w - 0.26 * s, tall * s * 0.7, r);
  g.fill();
  g.beginPath();
  g.roundRect(x, p.y - 0.95 * s, w, 0.75 * s, r * 0.7);
  g.fill();
  if (s > 6) {
    g.fillStyle = '#1a2130';
    g.beginPath();
    g.roundRect(x + 0.25 * s, top + 0.12 * s, w - 0.5 * s, (tall - 0.95) * s - 0.04 * s, r * 0.5);
    g.fill();
    if (s > 14) {
      // Heads in the back window: one to three people going home.
      g.fillStyle = '#4a546b';
      const heads = mine ? 1 : 1 + Math.floor(hash(car.no + 77) * 3);
      for (let i = 0; i < heads; i++) {
        const hx = p.x + (mine ? 0.36 : (i - (heads - 1) / 2) * 0.42) * s;
        g.beginPath();
        g.arc(hx, top + (tall - 0.95) * s * 0.72 + 0.02 * s, 0.125 * s, 0, 7);
        g.fill();
      }
    }
    g.fillStyle = '#f2f2ee';
    g.fillRect(p.x - 0.23 * s, p.y - 0.52 * s, 0.46 * s, 0.2 * s);
  }
  g.fillStyle = on ? RED : '#8d2b22';
  const lw = Math.max(1.6, 0.32 * s);
  const lh = Math.max(1.6, 0.24 * s);
  g.fillRect(x + 0.05 * s, p.y - 0.84 * s, lw, lh);
  g.fillRect(x + w - 0.05 * s - lw, p.y - 0.84 * s, lw, lh);
  if (on) {
    // The third lamp, up in the window: what lets you see past the car in front.
    g.fillRect(p.x - Math.max(1.5, 0.22 * s), top + 0.03 * s, Math.max(3, 0.44 * s), Math.max(1.5, 0.08 * s));
    g.fillStyle = '#ffd9d2';
    g.fillRect(x + 0.05 * s + lw * 0.3, p.y - 0.84 * s + lh * 0.3, lw * 0.4, lh * 0.4);
    g.fillRect(x + w - 0.05 * s - lw * 0.7, p.y - 0.84 * s + lh * 0.3, lw * 0.4, lh * 0.4);
  }
}

/* ---------- the queue behind one car, from the side of the road (遊び方) ---------- */

export function drawQueue(g, box, run, name, ink) {
  const { x, y, w, h } = box;
  const me = run.cars[run.me];
  const road = y + 24;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = ink;
  g.font = `800 13px ${FONT}`;
  g.fillText(name, x, y + 11);
  g.textAlign = 'right';
  g.fillText(`うしろで止まった車 ${run.stops}台`, x + w, y + 11);
  g.textAlign = 'left';
  g.save();
  g.beginPath();
  g.roundRect(x, road, w, h - 24, 10);
  g.clip();
  g.fillStyle = '#2c2733';
  g.fillRect(x, road, w, h - 24);
  // 230 m behind the yellow car and 70 m ahead of it.
  const k = w / 300;
  const X = (m) => x + (m - me.x + 230) * k;
  const cy = road + (h - 24) / 2;
  g.fillStyle = '#6a6272';
  for (let m = Math.floor((me.x - 240) / 12) * 12; m < me.x + 80; m += 12) g.fillRect(X(m), road + h - 30, 5 * k, 2);
  for (const c of run.cars) {
    if (c.x < me.x - 245 || c.x > me.x + 80) continue;
    const l = Math.max(9, 7 * k);
    if (c.brake > 0) {
      g.fillStyle = RED;
      g.globalAlpha = 0.55;
      g.beginPath();
      g.arc(X(c.x), cy, l * 0.95, 0, 7);
      g.fill();
      g.globalAlpha = 1;
    }
    g.fillStyle = c === me ? HI : paint(c.no || 3);
    g.fillRect(X(c.x) - l / 2, cy - l * 0.3, l, l * 0.6);
    if (c.brake > 0) {
      g.fillStyle = RED;
      g.fillRect(X(c.x) - l / 2, cy - l * 0.3, 2.5, l * 0.6);
    }
  }
  g.restore();
}
