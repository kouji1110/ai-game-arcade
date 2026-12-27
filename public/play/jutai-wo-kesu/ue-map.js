/** The pass seen from above: one road in hairpins, the queue on it, the animals beside it. Drawing only. */
import { STAND } from './wave.js';
import { HI, RED, hash, paint } from './draw.js';

/** The road as straight rows and half circles, from the foot of the picture to its top. */
export function layRoad(w, h, top, foot, metres, flip = false) {
  const side = Math.max(26, w * 0.05);
  const tall = h - top - foot;
  const rows = Math.max(3, Math.min(8, Math.round(tall / Math.max(74, Math.min(130, w * 0.12))) + 1));
  const pitch = tall / (rows - 0.4);
  const r = pitch / 2;
  const row = w - 2 * side - 2 * r;
  const turn = Math.PI * r;
  const all = rows * row + (rows - 1) * turn + side + r;
  const k = all / metres;
  const y0 = h - foot - pitch * 0.3;
  const plain = (m) => {
    let d = m * k;
    const n = Math.max(0, Math.min(rows - 1, Math.floor(d / (row + turn))));
    d -= n * (row + turn);
    const dir = n % 2 ? -1 : 1;
    const x0 = n % 2 ? w - side - r : side + r;
    const y = y0 - n * pitch;
    if (d <= row || n === rows - 1) return { x: x0 + dir * d, y, a: n % 2 ? Math.PI : 0 };
    const q = (d - row) / r;
    return { x: x0 + dir * (row + Math.sin(q) * r), y: y - r + Math.cos(q) * r, a: dir > 0 ? -q : Math.PI + q };
  };
  // Every other night the pass begins at the other side.
  const at = (m) => {
    const p = plain(m);
    return flip ? { x: w - p.x, y: p.y, a: Math.PI - p.a } : p;
  };
  return { w, h, k, pitch, rows, metres, at, car: Math.max(13, Math.min(30, 23 * k * 0.52)), wide: Math.max(16, Math.min(30, pitch * 0.27)) };
}

/** The night around it, painted once. */
/** Ground, bank, dark tree, light tree of the eight nights. */
const LAND = [['#1d2539', '#27314a', '#141b2d', '#2b3853'], ['#1c3330', '#25433e', '#132522', '#2b4f47'], ['#33233f', '#432f52', '#241830', '#4d385d'], ['#3a4554', '#4a5768', '#2a3442', '#9aa9ba'], ['#46343f', '#5a4450', '#33252f', '#6d525f'], ['#17323f', '#214454', '#0f2430', '#2f5a6b'], ['#2f3524', '#3f4731', '#212617', '#556043'], ['#3b2a2a', '#4e3939', '#2a1c1c', '#614848']];
export function paintLand(lay, dpr, night = 0) {
  const [ground, bank, dark, light] = LAND[night];
  const cv = document.createElement('canvas');
  cv.width = Math.round(lay.w * dpr);
  cv.height = Math.round(lay.h * dpr);
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  g.fillStyle = ground;
  g.fillRect(0, 0, lay.w, lay.h);
  const line = (width, colour, dash = []) => {
    g.beginPath();
    for (let m = -60; m <= lay.metres; m += 4) {
      const p = lay.at(Math.max(m, -60));
      if (m === -60) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    }
    g.setLineDash(dash);
    g.lineWidth = width;
    g.lineJoin = 'round';
    g.strokeStyle = colour;
    g.stroke();
  };
  line(lay.wide + 22, bank);
  const near = [];
  for (let m = 0; m < lay.metres; m += 6) near.push(lay.at(m));
  for (let i = 0; i < (lay.w * lay.h) / 1500; i++) {
    const x = hash(i) * lay.w;
    const y = hash(i + 400) * lay.h;
    const s = 7 + hash(i + 800) * 9;
    if (near.some((p) => Math.abs(p.x - x) < lay.wide / 2 + s && Math.abs(p.y - y) < lay.wide / 2 + s + 5)) continue;
    g.fillStyle = hash(i + 90) > 0.5 ? dark : light;
    g.beginPath();
    g.moveTo(x, y - s * 1.5);
    g.lineTo(x + s * 0.7, y + s * 0.5);
    g.lineTo(x - s * 0.7, y + s * 0.5);
    g.fill();
  }
  line(lay.wide + 4, '#8c97b3');
  line(lay.wide, '#0c0f18');
  line(1.5, '#38425e', [7, 9]);
  // Which way they drive: arrows on the road.
  g.setLineDash([]);
  g.strokeStyle = '#8c97b3';
  g.lineWidth = 2.5;
  const r = lay.wide * 0.24;
  for (let m = 20; m < lay.metres; m += 70) {
    const p = lay.at(m);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.a);
    g.beginPath();
    g.moveTo(-r * 0.5, -r);
    g.lineTo(r * 0.5, 0);
    g.lineTo(-r * 0.5, r);
    g.stroke();
    g.restore();
  }
  return cv;
}

function animal(g, kind, s) {
  const dot = (x, y, rx, ry = rx, c) => {
    if (c) g.fillStyle = c;
    g.beginPath();
    g.ellipse(x * s, y * s, rx * s, ry * s, 0, 0, 7);
    g.fill();
  };
  const leg = (x, c) => {
    g.fillStyle = c;
    g.fillRect((x - 0.07) * s, 0.2 * s, 0.14 * s, 0.42 * s);
  };
  if (kind === 'kamo') {
    for (const [x, q] of [[-0.2, 1], [0.55, 0.55], [0.98, 0.55], [1.4, 0.55]]) {
      dot(x, 0.62 - 0.32 * q, 0.42 * q, 0.27 * q, '#e9d9b0');
      dot(x - 0.36 * q, 0.62 - 0.72 * q, 0.2 * q, 0.2 * q, q === 1 ? '#3f8f6a' : '#e9d9b0');
      dot(x - 0.58 * q, 0.62 - 0.68 * q, 0.13 * q, 0.06 * q, '#f0a030');
    }
  } else if (kind === 'shika') {
    for (const x of [-0.35, -0.18, 0.28, 0.42]) leg(x, '#a9713f');
    dot(0.05, 0.05, 0.52, 0.27, '#c58a52');
    dot(0.5, -0.05, 0.12, 0.1, '#fff');
    g.fillStyle = '#c58a52';
    g.fillRect(-0.5 * s, -0.55 * s, 0.17 * s, 0.6 * s);
    dot(-0.55, -0.6, 0.22, 0.14);
    g.strokeStyle = '#f0dcc0';
    g.lineWidth = 0.07 * s;
    g.beginPath();
    for (const d of [-1, 1]) {
      g.moveTo(-0.45 * s, -0.7 * s);
      g.lineTo((-0.45 + d * 0.2) * s, -1.15 * s);
      g.moveTo((-0.45 + d * 0.12) * s, -0.95 * s);
      g.lineTo((-0.45 + d * 0.32) * s, -0.98 * s);
    }
    g.stroke();
  } else {
    const boar = kind === 'inoshishi';
    const fur = boar ? '#8d6a55' : '#b08d6b';
    for (const x of [-0.3, -0.12, 0.25, 0.42]) leg(x, '#4a3a33');
    dot(0.08, 0, 0.55, 0.38, fur);
    if (!boar) dot(0.68, 0.05, 0.27, 0.15, '#7a5c46');
    dot(-0.48, -0.15, 0.32, 0.3, fur);
    dot(-0.6, -0.43, 0.09, 0.12);
    dot(-0.3, -0.43, 0.09, 0.12);
    if (boar) {
      dot(-0.8, -0.08, 0.13, 0.14, '#e0a99a');
      dot(-0.72, 0.08, 0.05, 0.1, '#fff');
    } else {
      dot(-0.6, -0.15, 0.13, 0.1, '#3b2c26');
      dot(-0.36, -0.15, 0.13, 0.1, '#3b2c26');
      dot(-0.6, -0.16, 0.04, 0.04, '#fff');
      dot(-0.36, -0.16, 0.04, 0.04, '#fff');
    }
  }
}

/** Twice as long as a car: a cab and a white box. */
function lorry(g, L, B, lit) {
  g.fillStyle = lit || '#f4f1e8';
  g.fillRect(-L * 0.95, -B * 0.6, L * 1.3, B * 1.2);
  g.fillStyle = lit || '#5f86c9';
  g.beginPath();
  g.roundRect(L * 0.42, -B * 0.55, L * 0.53, B * 1.1, B * 0.25);
  g.fill();
  g.fillStyle = 'rgba(12,15,24,.55)';
  g.fillRect(L * 0.66, -B * 0.42, L * 0.14, B * 0.84);
}
/** A name that stays with a car, beside the road. */
function plate(g, p, lay, text, bad) {
  g.font = "800 13px -apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(text).width + 14;
  const x = Math.max(w / 2 + 4, Math.min(lay.w - w / 2 - 4, p.x));
  const y = p.y + lay.wide / 2 + 14;
  g.fillStyle = bad ? RED : '#fff';
  g.beginPath();
  g.roundRect(x - w / 2, y - 10, w, 20, 7);
  g.moveTo(p.x - 5, y - 9);
  g.lineTo(p.x + 5, y - 9);
  g.lineTo(p.x, y - 16);
  g.fill();
  g.fillStyle = bad ? '#fff' : '#0f1014';
  g.fillText(text, x, y + 1);
}

/** Seconds before it steps out that an animal can be seen. */
export const LOOK = 9;

/** look: { pick, now, calm, pops: [{ no, text, u }] , waves } */
export function drawMap(g, lay, land, run, look) {
  g.drawImage(land, 0, 0, lay.w, lay.h);
  const L = lay.car;
  const B = Math.max(8, L * 0.56);
  // The room in front of a car that was rung: the light of the poster.
  run.cars.forEach((c, i) => {
    if (c.ease <= 0 || c.home) return;
    const to = i ? Math.min(run.cars[i - 1].x - 5, c.x + 75) : c.x + 75;
    g.beginPath();
    for (let m = c.x; m <= to; m += 3) {
      const p = lay.at(m);
      if (m === c.x) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    }
    g.lineWidth = lay.wide - 3;
    g.strokeStyle = 'rgba(255,229,0,.5)';
    g.stroke();
  });
  for (const a of run.animals) {
    const wait = a.t - run.t;
    if (wait > LOOK || a.state === 'gone') continue;
    const p = lay.at(a.at);
    const s = Math.max(17, Math.min(26, lay.pitch * 0.27));
    const from = lay.wide / 2 + s * 0.75;
    const u = a.state === 'cross' ? a.u : 0;
    const y = p.y + from - u * from * 2 - (a.state === 'cross' && !look.calm ? Math.abs(Math.sin(a.u * 14)) * 3 : 0);
    if (a.state !== 'cross') {
      // How long until it steps out.
      const left = Math.max(0, wait / LOOK);
      g.lineWidth = 4;
      g.strokeStyle = '#46527a';
      g.beginPath();
      g.arc(p.x, y - 2, s * 1.25, 0, 7);
      g.stroke();
      g.strokeStyle = '#fff';
      g.beginPath();
      g.arc(p.x, y - 2, s * 1.25, -Math.PI / 2, -Math.PI / 2 + (1 - left) * 6.283);
      g.stroke();
    }
    g.save();
    g.translate(p.x, y);
    animal(g, a.kind, s * 0.8);
    g.restore();
  }
  for (const c of run.cars) {
    if (c.x > lay.metres + 40) continue;
    const p = lay.at(c.x);
    const stands = c.v < STAND;
    if (c.brake > 0 || stands) {
      g.fillStyle = stands ? 'rgba(255,59,42,.55)' : 'rgba(255,59,42,.32)';
      g.beginPath();
      g.arc(p.x, p.y, L * (stands ? 0.6 : 0.8), 0, 7);
      g.fill();
    }
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.a);
    const lit = c.ease > 0 ? HI : c.brake > 0 || stands ? RED : '';
    const own = paint(c.no + 1) === HI ? '#d9d4c7' : paint(c.no + 1);
    if (c.lorry) lorry(g, L, B, lit);
    else {
      g.fillStyle = lit || (c.keep ? '#fff' : own);
      g.beginPath();
      g.roundRect(-L / 2, -B / 2, L, B, B * 0.32);
      g.fill();
      g.fillStyle = 'rgba(12,15,24,.55)';
      g.fillRect(L * 0.06, -B * 0.34, L * 0.17, B * 0.68);
      g.fillRect(-L * 0.32, -B * 0.34, L * 0.1, B * 0.68);
      if (c.keep) {
        // The light on its roof.
        g.fillStyle = lit === RED ? '#fff' : RED;
        g.fillRect(-L * 0.13, -B * 0.36, L * 0.13, B * 0.72);
      }
    }
    g.restore();
    if (c.no === look.pick || c.no === look.hint) {
      g.lineWidth = 3.5;
      g.strokeStyle = HI;
      g.beginPath();
      g.arc(p.x, p.y, L * 0.95 + (look.calm ? 0 : Math.sin(look.now / 130) * 2.5), 0, 7);
      g.stroke();
    }
  }
  // Over all cars: a red one behind it hid the word.
  const sick = run.cars.find((c) => c.keep && !c.home && c.x <= lay.metres);
  if (sick) plate(g, lay.at(sick.x), lay, '救急車', sick.stood);
  for (const q of look.pops) {
    const c = run.cars[q.no];
    if (!c || c.x > lay.metres) continue;
    const p = lay.at(c.x);
    g.font = "800 15px -apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const w = g.measureText(q.text).width + 20;
    const x = Math.max(w / 2 + 6, Math.min(lay.w - w / 2 - 6, p.x));
    const y = p.y - L * 0.6 - 24;
    g.fillStyle = q.dark ? '#ffe500' : '#fff';
    g.beginPath();
    g.roundRect(x - w / 2, y - 15, w, 30, 11);
    g.moveTo(p.x - 6, y + 14);
    g.lineTo(p.x + 6, y + 14);
    g.lineTo(p.x, y + 23);
    g.fill();
    g.fillStyle = '#0f1014';
    g.fillText(q.text, x, y + 1);
  }
}

/** The two evenings as two rows of cars: red ones stood. keep: the ambulance, marked with a cross. */
export function drawRows(g, w, h, rows, keep = -1) {
  g.clearRect(0, 0, w, h);
  const step = w / 17;
  rows.forEach(({ name, cars }, n) => {
    const y = (h / rows.length) * n;
    g.fillStyle = '#fff';
    g.font = "800 15px -apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(name, 0, y + 2);
    cars.forEach((red, i) => {
      g.fillStyle = red ? RED : '#e4e7ee';
      g.beginPath();
      g.roundRect((i % 17) * step + step * 0.1, y + 26 + Math.floor(i / 17) * 17, step * 0.8, 10, 3);
      g.fill();
      if (i !== keep) return;
      const x = ((i % 17) + 0.5) * step;
      const y0 = y + 31 + Math.floor(i / 17) * 17;
      g.fillStyle = red ? '#fff' : RED;
      g.fillRect(x - 4, y0 - 1.5, 8, 3);
      g.fillRect(x - 1.5, y0 - 4, 3, 8);
    });
  });
}
