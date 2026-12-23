import { CAR, LOG } from './sim.js';

/** Flat colours for each hour: sky, far hills, near ground, road, line on the road, snow on the banks. */
const SKY = {
  evening: { sky: '#e8835a', far: '#7d4a5c', ground: '#4b3a4c', road: '#2c2733', line: '#cdb9ae', tree: '#382c3c', window: '#ffd98a' },
  dusk: { sky: '#46558c', far: '#2e3763', ground: '#262c4b', road: '#181b2e', line: '#99a2c4', tree: '#1c213a', window: '#ffd98a' },
  night: { sky: '#141a2b', far: '#1d2539', ground: '#222b3f', road: '#10141f', line: '#7e8aa6', tree: '#18203a', window: '#ffd070' },
  snow: { sky: '#39424f', far: '#5c6876', ground: '#8c98a6', road: '#3a424e', line: '#c9d1da', tree: '#566272', window: '#ffd98a' },
  dawn: { sky: '#f0b69a', far: '#8f86a6', ground: '#6a6685', road: '#38374c', line: '#dcd3dc', tree: '#545170', window: '#fff0c0' },
};
const PAINT = ['#d9d4c7', '#7d8ba0', '#b4513f', '#4f7a76', '#c9a24a', '#5a5f73', '#e6e6e6', '#8a6f8f', '#68885a', '#3f5f8f'];
export const RED = '#ff3b2a';
const HI = '#ffe500';
const FONT = "-apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
export const paint = (no) => (no === 0 ? HI : PAINT[(((no * 7) % 10) + 10) % 10]);
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** The part of the road the map shows, in metres. */
const FROM = 175;
const TO = 1690;

/** Where the two pictures go in a w×h window: the road from behind the car, and the map. */
export function layout(w, h, screen) {
  if (screen === 'title') return w > h ? { road: null, map: { x: w * 0.44, y: 0, w: w * 0.56, h } } : { road: null, map: { x: 0, y: h * 0.3, w, h: h * 0.4 } };
  if (w > h) return { road: { x: 0, y: 0, w: w * 0.54, h }, map: { x: w * 0.54, y: 0, w: w * 0.46, h } };
  const cut = Math.round(h * 0.52);
  return { road: { x: 0, y: 0, w, h: cut }, map: { x: 0, y: cut, w, h: h - cut } };
}

/** A road that climbs the box in switchbacks: points every few px, and where a metre is on it. */
function makePath(box) {
  const pad = Math.max(24, box.w * 0.075);
  const top = box.y + 52;
  const bottom = box.y + box.h - 34;
  const rows = Math.max(4, Math.min(8, Math.round((bottom - top) / 46) + 1));
  const gap = (bottom - top) / (rows - 1);
  const r = gap / 2;
  const xl = box.x + pad + r;
  const xr = box.x + box.w - pad - r;
  const pts = [];
  for (let k = 0; k < rows; k++) {
    const y = bottom - k * gap;
    const right = k % 2 === 0;
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const x = right ? xl + (xr - xl) * u : xr - (xr - xl) * u;
      pts.push([x, y + Math.sin(u * Math.PI * 2 + k * 1.7) * gap * 0.11 * Math.sin(u * Math.PI)]);
    }
    if (k < rows - 1) {
      const cx = right ? xr : xl;
      for (let i = 1; i < 14; i++) {
        const t = (i / 14) * Math.PI;
        pts.push([cx + Math.sin(t) * r * (right ? 1 : -1), y - r + Math.cos(t) * r]);
      }
    }
  }
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len.at(-1);
  const scale = total / (TO - FROM);
  const at = (m) => {
    const d = Math.max(0, Math.min(total, (m - FROM) * scale));
    let lo = 0;
    let hi = len.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (len[mid] <= d) lo = mid;
      else hi = mid;
    }
    const f = (d - len[lo]) / (len[hi] - len[lo] || 1);
    const [ax, ay] = pts[lo];
    const [bx, by] = pts[hi];
    return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, a: Math.atan2(by - ay, bx - ax) };
  };
  return { pts, at, scale, gap, box };
}

export function makeScene(w, h, dpr, screen) {
  const lay = layout(w, h, screen);
  return { w, h, dpr, screen, lay, path: makePath(lay.map), base: new Map() };
}

/** The still part of the map: hills, trees, houses, the road and the place at its end. */
function mapBase(scene, stage) {
  const key = stage.id + stage.place;
  if (scene.base.has(key)) return scene.base.get(key);
  scene.base.clear();
  const { box, pts, at, gap } = scene.path;
  const c = SKY[stage.sky];
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(box.w * scene.dpr);
  cv.height = Math.ceil(box.h * scene.dpr);
  const g = cv.getContext('2d');
  g.scale(scene.dpr, scene.dpr);
  g.translate(-box.x, -box.y);
  g.fillStyle = c.ground;
  g.fillRect(box.x, box.y, box.w, box.h);
  const near = (x, y) => pts.some(([px, py]) => Math.abs(px - x) < 17 && Math.abs(py - y) < 17);
  const count = Math.round((box.w * box.h) / 900);
  for (let i = 0; i < count; i++) {
    const x = box.x + hash(i + 1) * box.w;
    const y = box.y + 8 + hash(i + 300) * (box.h - 12);
    if (near(x, y) || near(x, y - 12)) continue;
    const s = 5 + hash(i + 700) * 5;
    if (i % 29 === 0) {
      g.fillStyle = c.road;
      g.fillRect(x - 7, y - 7, 14, 9);
      g.beginPath();
      g.moveTo(x - 9, y - 6);
      g.lineTo(x, y - 13);
      g.lineTo(x + 9, y - 6);
      g.fill();
      g.fillStyle = c.window;
      g.fillRect(x - 2.5, y - 4.5, 5, 4);
      continue;
    }
    g.fillStyle = c.tree;
    g.beginPath();
    g.moveTo(x, y - s * 1.9);
    g.lineTo(x + s * 0.75, y);
    g.lineTo(x - s * 0.75, y);
    g.fill();
    if (stage.sky === 'snow') {
      g.fillStyle = '#e8edf2';
      g.beginPath();
      g.moveTo(x, y - s * 1.9);
      g.lineTo(x + s * 0.4, y - s * 0.9);
      g.lineTo(x - s * 0.4, y - s * 0.9);
      g.fill();
    }
  }
  const trace = () => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  };
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const wide = Math.min(17, gap * 0.42);
  g.strokeStyle = c.road;
  g.lineWidth = wide;
  trace();
  g.stroke();
  // The place everybody is going to.
  const p = at(1650);
  g.fillStyle = '#ffffff';
  g.save();
  g.translate(p.x, p.y);
  g.rotate(p.a);
  g.fillRect(-1.5, -wide / 2, 3, wide);
  g.restore();
  g.font = `800 14px ${FONT}`;
  const tw = g.measureText(stage.place).width + 20;
  const tx = Math.max(box.x + 6, Math.min(box.x + box.w - tw - 6, p.x - tw / 2));
  const ty = Math.max(box.y + 4, p.y - wide / 2 - 29);
  g.beginPath();
  g.roundRect(tx, ty, tw, 24, 12);
  g.fill();
  g.fillStyle = '#0f1014';
  g.textBaseline = 'middle';
  g.fillText(stage.place, tx + 10, ty + 12.5);
  scene.base.set(key, cv);
  return cv;
}

export function drawMap(g, scene, stage, run, now, calm) {
  const { path } = scene;
  const { box } = path;
  g.drawImage(mapBase(scene, stage), box.x, box.y, box.w, box.h);
  g.save();
  g.beginPath();
  g.rect(box.x, box.y, box.w, box.h);
  g.clip();
  const me = run.cars[run.me];
  const front = run.cars[run.me - 1];
  if (run.driving && front && me.x < stage.goal) {
    // The room you keep.
    g.strokeStyle = HI;
    g.globalAlpha = 0.55;
    g.lineWidth = 3;
    g.beginPath();
    for (let m = me.x + CAR; m <= front.x - 1; m += 3) {
      const p = path.at(m);
      g.lineTo(p.x, p.y);
    }
    g.stroke();
    g.globalAlpha = 1;
  }
  const last = run.cars.at(-1);
  // Brake lights first, under all the cars, so a wave reads as one red stretch of road.
  for (const c of run.cars) {
    if (c.brake <= 0 || c.x > TO || c.x < FROM) continue;
    const p = path.at(c.x);
    g.fillStyle = RED;
    g.globalAlpha = c.v < 0.6 ? 0.6 : 0.34;
    g.beginPath();
    g.arc(p.x, p.y, 9.5, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  for (const c of run.cars) {
    if (c.x > TO || c.x < FROM) continue;
    const p = path.at(c.x);
    const mine = run.driving && c === me;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.a);
    const l = mine ? 15 : 10.5;
    const w = mine ? 8.5 : 6;
    if (mine) {
      g.fillStyle = '#0f1014';
      g.fillRect(-l / 2 - 1.5, -w / 2 - 1.5, l + 3, w + 3);
    }
    g.fillStyle = mine || !run.driving || c.no !== 0 ? paint(mine ? 0 : c.no || 3) : paint(3);
    g.fillRect(-l / 2, -w / 2, l, w);
    g.fillStyle = '#fff3c4';
    g.fillRect(l / 2 - 1.8, -w / 2, 1.8, w);
    g.fillStyle = c.brake > 0 ? RED : '#8d2b22';
    g.fillRect(-l / 2, -w / 2, 2.6, w);
    g.restore();
  }
  if (run.driving) {
    flag(g, box, path.at(me.x), 'あなた', HI, '#0f1014', me.x < TO);
    if (last !== me) flag(g, box, path.at(last.x), stage.tag, '#ffffff', '#0f1014', last.x < TO, calm ? 0 : Math.sin(now / 260) * 1.5);
  }
  g.restore();
}

function flag(g, box, p, text, back, ink, show, dy = 0) {
  if (!show) return;
  g.font = `800 13px ${FONT}`;
  g.textBaseline = 'middle';
  const w = g.measureText(text).width + 14;
  const x = Math.max(box.x + 4, Math.min(box.x + box.w - w - 4, p.x - w / 2));
  const y = p.y - 34 + dy;
  g.fillStyle = back;
  g.beginPath();
  g.roundRect(x, y, w, 21, 7);
  g.fill();
  g.beginPath();
  g.moveTo(p.x - 5, y + 20);
  g.lineTo(p.x + 5, y + 20);
  g.lineTo(p.x, y + 27);
  g.fill();
  g.fillStyle = ink;
  g.fillText(text, x + 7, y + 11);
}

/* ---------- the road, from a little above and behind your car ---------- */

const EYE = 5.4;
const BACK = 10.5;
/** How much the road bends at metre x, 1/m. */
const bend = (x) => 0.0011 * Math.sin(x / 95) + 0.0007 * Math.sin(x / 41 + 2);

export function drawRoad(g, scene, stage, run, now) {
  const b = scene.lay.road;
  if (!b) return;
  const c = SKY[stage.sky];
  const me = run.cars[run.me];
  const cx = b.x + b.w * 0.5;
  const hy = b.y + b.h * 0.36;
  const f = Math.min(b.w * 1.02, b.h * 1.25);
  const k = bend(me.x + 40);
  const P = (z, side, up = 0) => {
    const d = Math.max(1.6, z + BACK);
    const s = f / d;
    return { x: cx + (side + k * z * z * 0.5) * s, y: hy + (EYE - up) * s, s };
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
  for (let m = first + 250; m >= first; m -= 10) {
    const z = m - me.x;
    if (z < -7.5) continue;
    if (hash(m) > 0.35) tree(g, P(z, -5.5 - hash(m + 1) * 14), 4 + hash(m + 2) * 4, c, stage.sky);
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
    if (z < -7 || z > 330) continue;
    // Seen from the back, each car stands a little to one side so that the ones ahead show.
    const side = i === run.me ? 0 : (hash(o.no + 50) - 0.5) * 0.7;
    back(g, P(z, side), o, i === run.me, c, stage.sky);
  }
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
function back(g, p, car, mine, c) {
  const s = p.s;
  const tall = mine ? 1.45 : 1.35 + hash(car.no + 9) * 0.55;
  const w = 1.72 * s;
  const x = p.x - w / 2;
  const top = p.y - tall * s;
  const r = Math.min(0.22 * s, 10);
  const body = mine ? HI : paint(car.no || 3);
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

/* ---------- two evenings side by side ---------- */

/**
 * One line per car: time goes right, the road goes up. Where a line lies flat the car stands
 * still, and those parts are red.
 */
export function drawTraces(g, box, stage, run, tMax, colors) {
  const { x, y, w, h } = box;
  const lo = 250;
  const X = (t) => x + (Math.min(t, tMax) / tMax) * w;
  const Y = (m) => y + h - ((Math.max(lo, Math.min(stage.goal, m)) - lo) / (stage.goal - lo)) * h;
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, 10);
  g.fillStyle = colors.back;
  g.fill();
  g.clip();
  const lines = new Map();
  run.log.forEach((row, i) => {
    for (const [no, m, v] of row) {
      if (no < 0 || m < lo) continue;
      if (!lines.has(no)) lines.set(no, []);
      const list = lines.get(no);
      if (list.length && list.at(-1)[1] >= stage.goal) continue;
      list.push([i * LOG, m, v]);
    }
  });
  g.lineJoin = 'round';
  for (const [no, list] of lines) {
    const mine = no === 0;
    g.lineWidth = mine ? 3.4 : 1.3;
    g.strokeStyle = mine ? colors.me : colors.line;
    g.beginPath();
    for (const [t, m] of list) g.lineTo(X(t), Y(m));
    g.stroke();
  }
  g.strokeStyle = RED;
  g.lineWidth = 2.6;
  for (const list of lines.values()) {
    g.beginPath();
    let on = false;
    for (const [t, m, v] of list) {
      if (v < 1.2) {
        if (on) g.lineTo(X(t), Y(m));
        else g.moveTo(X(t), Y(m));
        on = true;
      } else on = false;
    }
    g.stroke();
  }
  g.restore();
}
