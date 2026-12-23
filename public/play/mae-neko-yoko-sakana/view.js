// The room: two paper screens, a turntable, and the wooden solid on it.
import { cellOf, index } from './logic.js';

const TONES = {
  wood: { top: '#f0c886', left: '#d69c58', right: '#b27a3f', line: '#8c5c2d' },
  lit: { top: '#fff2a0', left: '#ffe500', right: '#e3c200', line: '#8c7400' },
  glue: { top: '#ffffff', left: '#ece8f2', right: '#cfc9dc', line: '#857d99' },
};
const ROOM = { wall: '#332f3f', wallLow: '#2a2734', floor: '#5b463b', plank: '#4d3a31', disc: '#83583c', discRim: '#60402c', frame: '#20161a', paper: '#fbeccb', bars: '#d9bd8d', shadow: '#2c2230', hole: '#ff7043', mark: '#ffe500' };

const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], c: [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]] },
  { n: [0, 1, 0], c: [[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
];
const HALF = Math.SQRT1_2;
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
/** Top faces are the lightest; the rest darken as they turn to the right. */
function paint(tones, t) {
  if (t < 0) return tones.top;
  const a = rgb(tones.left);
  const b = rgb(tones.right);
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(' ')})`;
}

export function createView(canvas, biggest = 58) {
  const g = canvas.getContext('2d');
  const view = { yaw: 0, pitch: 0.5, w: 0, h: 0, faces: [], falling: [], chips: [], lay: null, top: 0, bottom: 0 };
  let block = null;

  view.setBlock = (b) => {
    block = b;
    view.falling = [];
    view.chips = [];
    layout();
  };

  view.resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    view.w = r.width;
    view.h = r.height;
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
  };

  function layout() {
    if (!block || !view.w) return;
    const n = Math.max(block.w, block.d);
    const cols = n + 2;
    const rows = block.h + 1;
    const { w } = view;
    const wide = w > view.h * 1.12;
    // The first page keeps room above and below for its words.
    const h = view.h - view.bottom;
    const m = Math.max(10, Math.min(22, w * 0.03));
    const label = 32;
    let q;
    let y0;
    let area;
    if (wide) {
      q = Math.min((w * 0.29) / cols, (h * 0.52) / rows);
      y0 = Math.max(m, h * 0.09);
      area = { x: q * cols * 0.98 + m, y: m + view.top * 0.5, w: w - 2 * (q * cols * 0.98 + m), h: h - view.top * 0.5 - m * 1.4 - (view.top || h > 420 ? 0 : 30) };
    } else {
      q = Math.min((w - 3 * m) / 2 / cols, ((h - view.top) * (h - view.top < 470 ? 0.29 : 0.34)) / rows);
      y0 = m + view.top;
      area = { x: 0, y: y0 + q * rows + label + 6, w, h: h - (y0 + q * rows + label + 6) - (view.top ? 8 : 34) }; // 遊ぶ画面では、下のひとことが、台の札にかからないように
    }
    const pw = q * cols;
    const ph = q * rows;
    const gap = wide ? m * 1.3 : (w - pw * 2) / 3;
    const tall = block.h * Math.cos(0.5) + n * Math.SQRT2 * Math.sin(0.5);
    const s = Math.min(area.w / (n * Math.SQRT2 + 1.4), area.h / (tall + 1.7), biggest);
    view.lay = {
      q, pw, ph, wide, label, s, n,
      left: { x: gap, y: y0 },
      right: { x: w - gap - pw, y: y0 },
      cx: w / 2,
      // Middle of the turntable's top.
      cy: area.y + area.h / 2 + (block.h * Math.cos(0.5) * s) / 2 - 2,
      floor: area.y + area.h * (wide ? 0.6 : 0.42),
    };
  }

  const turn = (x, y) => {
    const X = x - block.w / 2;
    const Y = y - block.d / 2;
    const c = Math.cos(view.yaw);
    const s = Math.sin(view.yaw);
    return [X * c - Y * s, X * s + Y * c];
  };
  function project(x, y, z) {
    const [X, Y] = turn(x, y);
    const { cx, cy, s } = view.lay;
    return [cx + (X + Y) * HALF * s, cy - (z * Math.cos(view.pitch) + (Y - X) * HALF * Math.sin(view.pitch)) * s];
  }
  const depth = (x, y, z) => {
    const [X, Y] = turn(x + 0.5, y + 0.5);
    return (X - Y) * HALF * Math.cos(view.pitch) + (z + 0.5) * Math.sin(view.pitch);
  };

  /** How square the pictures stand to the screens: 1 at a quarter turn, 0 in between. */
  const square = () => {
    const q = view.yaw / (Math.PI / 2);
    return Math.max(0, 1 - Math.abs(q - Math.round(q)) * 9);
  };
  /** Which picture each screen shows at the nearest quarter turn, and whether it is mirrored. */
  view.screens = () => {
    const k = ((Math.round(view.yaw / (Math.PI / 2)) % 4) + 4) % 4;
    const F = { id: block.frontId, cells: block.front, w: block.w };
    const S = { id: block.sideId, cells: block.side, w: block.d };
    return [
      { left: { ...F, flip: false }, right: { ...S, flip: false } },
      { left: { ...S, flip: true }, right: { ...F, flip: false } },
      { left: { ...F, flip: true }, right: { ...S, flip: true } },
      { left: { ...S, flip: false }, right: { ...F, flip: true } },
    ][k];
  };

  function room() {
    const { w, h, lay } = view;
    g.fillStyle = ROOM.wall;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ROOM.wallLow;
    g.fillRect(0, lay.floor - 10, w, 10);
    g.fillStyle = ROOM.floor;
    g.fillRect(0, lay.floor, w, h - lay.floor);
    g.strokeStyle = ROOM.plank;
    g.lineWidth = 2;
    for (let y = lay.floor + 22, d = 26; y < h; y += d, d *= 1.22) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    const r = (lay.n * Math.SQRT2 * 0.5 + 0.45) * lay.s;
    const ry = r * Math.sin(view.pitch);
    const t = lay.s * 0.36 * Math.cos(view.pitch);
    g.fillStyle = ROOM.discRim;
    g.beginPath();
    g.ellipse(lay.cx, lay.cy + t, r, ry, 0, 0, Math.PI);
    g.lineTo(lay.cx - r, lay.cy);
    g.ellipse(lay.cx, lay.cy, r, ry, 0, Math.PI, 0, true);
    g.fill();
    g.fillStyle = ROOM.disc;
    g.beginPath();
    g.ellipse(lay.cx, lay.cy, r, ry, 0, 0, Math.PI * 2);
    g.fill();
    // A notch on the rim shows that the table turns.
    for (let i = 0; i < 12; i++) {
      const a = view.yaw + (i * Math.PI) / 6;
      const X = Math.cos(a) * r * 0.93;
      const Y = Math.sin(a) * r * 0.93;
      g.fillStyle = i % 3 ? ROOM.discRim : '#c99a6b';
      g.beginPath();
      g.ellipse(lay.cx + X, lay.cy - Y * Math.sin(view.pitch), 2.4, 2.4 * Math.sin(view.pitch) + 0.6, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  /** 「前」「横」の札。台のふちと、影の名前の横に、同じ形で出す。 */
  function tag(x, y, word) {
    const r = view.lay.wide ? 15 : 13;
    g.fillStyle = ROOM.paper;
    g.beginPath();
    g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.55);
    g.fill();
    g.fillStyle = '#20161a';
    g.font = `800 ${r * 1.2}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(word, x, y + 1);
  }
  /** 台のどちらが前で、どちらが横か。札は、台といっしょに回る。 */
  function sides() {
    const { lay } = view;
    const r = (lay.n * Math.SQRT2 * 0.5 + 0.45) * lay.s;
    const c = Math.cos(view.yaw);
    const s = Math.sin(view.yaw);
    for (const [word, X, Y] of [['前', s, -c], ['横', c, s]]) tag(lay.cx + (X + Y) * HALF * r, lay.cy - (Y - X) * HALF * Math.sin(view.pitch) * r, word);
  }

  function screen(at, axis, pic, solid, state) {
    const { q, pw, ph, n } = view.lay;
    const f = Math.max(5, q * 0.34);
    g.fillStyle = ROOM.frame;
    g.fillRect(at.x - f, at.y - f, pw + f * 2, ph + f * 2);
    g.fillStyle = ROOM.paper;
    g.fillRect(at.x, at.y, pw, ph);
    const mid = at.x + pw / 2;
    const base = at.y + ph;
    g.save();
    g.beginPath();
    g.rect(at.x, at.y, pw, ph);
    g.clip();
    const wide = Math.abs(Math.cos(view.yaw)) + Math.abs(Math.sin(view.yaw));
    const shade = (x, y, z) => {
      const p = turn(x + 0.5, y + 0.5)[axis];
      g.fillRect(mid + (p - wide / 2) * q - 0.3, base - (z + 1) * q - 0.3, wide * q + 0.6, q + 0.6);
    };
    g.fillStyle = ROOM.shadow;
    for (let i = 0; i < block.size; i++)
      if (solid[i]) {
        const c = cellOf(block, i);
        shade(c.x, c.y, c.z);
      }
    for (const c of view.falling) shade(c.x, c.y, c.z);
    const sq = square();
    const cellAt = (c, z) => {
      const col = pic.flip ? pic.w - 1 - c : c;
      return [mid + (col - pic.w / 2) * q, base - (z + 1) * q];
    };
    if (sq > 0 && state.holes) {
      const open = pic.id === block.frontId && pic.cells === block.front ? state.holes.front : state.holes.side;
      g.globalAlpha = sq * (state.still ? 1 : 0.72 + 0.28 * Math.sin(state.time / 130));
      g.fillStyle = ROOM.hole;
      open.forEach((v, i) => {
        if (!v) return;
        const [x, y] = cellAt(i % pic.w, Math.floor(i / pic.w));
        g.fillRect(x + 1, y + 1, q - 2, q - 2);
      });
      g.globalAlpha = 1;
    }
    // The wooden bars of the screen, one square to a cube.
    g.strokeStyle = ROOM.bars;
    g.globalAlpha = 0.55;
    g.lineWidth = 1;
    const x0 = mid - (n / 2) * q;
    g.beginPath();
    for (let x = x0 - q; x <= at.x + pw + 1; x += q) {
      g.moveTo(x, at.y);
      g.lineTo(x, base);
    }
    for (let y = base; y >= at.y - 1; y -= q) {
      g.moveTo(at.x, y);
      g.lineTo(at.x + pw, y);
    }
    g.stroke();
    g.globalAlpha = 1;
    if (state.aim && sq > 0.5) {
      const c = cellOf(block, state.aim.cell);
      const p = turn(c.x + 0.5, c.y + 0.5)[axis];
      g.strokeStyle = ROOM.mark;
      g.lineWidth = 3;
      g.strokeRect(mid + (p - 0.5) * q + 0.5, base - (c.z + 1) * q + 0.5, q - 1, q - 1);
    }
    g.restore();
  }

  const quad = (p) => {
    g.beginPath();
    g.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(p[i][0], p[i][1]);
    g.closePath();
  };

  /** state: { solid, holes, aim, time, still, names, sides } */
  view.draw = (state) => {
    if (!block || !view.lay) return;
    const { solid } = state;
    room();
    if (state.sides) sides();
    const pics = view.screens();
    screen(view.lay.left, 0, pics.left, solid, state);
    screen(view.lay.right, 1, pics.right, solid, state);
    if (state.sides) {
      g.globalAlpha = square();
      for (const [at, pic] of [[view.lay.left, pics.left], [view.lay.right, pics.right]]) {
        const name = state.names?.(pic.id) ?? '';
        const [x, y] = [at.x + view.lay.pw / 2, at.y + view.lay.ph + (view.lay.wide ? 31 : 26)];
        g.font = `800 ${view.lay.wide ? 17 : 15}px ${FONT}`;
        const w = name ? g.measureText(name).width + 8 : 0;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillStyle = '#fbeccb';
        const r = view.lay.wide ? 15 : 13;
        g.fillText(name, x - (w + r * 2) / 2 + r * 2 + 8, y + 1);
        tag(x - w / 2, y, pic.cells === block.front ? '前' : '横');
      }
      g.globalAlpha = 1;
    }

    // Faces that look at the viewer, far to near.
    const cy = Math.cos(view.yaw);
    const sy = Math.sin(view.yaw);
    const seen = FACES.map((f) => {
      const X = f.n[0] * cy - f.n[1] * sy;
      const Y = f.n[0] * sy + f.n[1] * cy;
      const toCam = (X - Y) * HALF * Math.cos(view.pitch) + f.n[2] * Math.sin(view.pitch);
      return { ...f, on: toCam > 0.01, tone: f.n[2] ? -1 : ((X + Y) * HALF + 1) / 2 };
    }).filter((f) => f.on);
    const cubes = [];
    for (let i = 0; i < block.size; i++) if (solid[i]) {
      const c = cellOf(block, i);
      cubes.push({ ...c, i, d: depth(c.x, c.y, c.z) });
    }
    for (const c of view.falling) cubes.push({ ...c, i: -1, d: depth(c.x, c.y, c.z) });
    cubes.sort((a, b) => a.d - b.d);
    view.faces = [];
    g.lineJoin = 'round';
    for (const c of cubes) {
      const tones = c.i >= 0 && state.aim?.cell === c.i ? TONES.lit : TONES.wood;
      for (const f of seen) {
        const nx = c.x + f.n[0];
        const ny = c.y + f.n[1];
        const nz = c.z + f.n[2];
        if (c.i >= 0 && nx >= 0 && ny >= 0 && nz >= 0 && nx < block.w && ny < block.d && nz < block.h && solid[index(block, nx, ny, nz)]) continue;
        const pts = f.c.map((k) => project(c.x + k[0], c.y + k[1], c.z + k[2]));
        quad(pts);
        g.fillStyle = paint(tones, f.tone);
        g.fill();
        g.strokeStyle = tones.line;
        g.lineWidth = 1.1;
        g.stroke();
        if (c.i >= 0) view.faces.push({ i: c.i, n: f.n, pts });
      }
    }
    if (state.aim?.glue !== undefined && state.aim.glue >= 0) {
      const c = cellOf(block, state.aim.glue);
      g.globalAlpha = 0.85;
      for (const f of seen) {
        quad(f.c.map((k) => project(c.x + k[0], c.y + k[1], c.z + k[2])));
        g.fillStyle = paint(TONES.glue, f.tone);
        g.fill();
        g.strokeStyle = TONES.glue.line;
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    for (const p of view.chips) {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      g.fillStyle = p.f;
      g.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
      g.restore();
    }
  };

  /** The nearest face under a point of the canvas. */
  view.pick = (px, py) => {
    for (let k = view.faces.length - 1; k >= 0; k--) {
      const p = view.faces[k].pts;
      let sign = 0;
      let inside = true;
      for (let i = 0; i < 4 && inside; i++) {
        const [ax, ay] = p[i];
        const [bx, by] = p[(i + 1) % 4];
        const z = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
        if (z !== 0) {
          if (sign && Math.sign(z) !== sign) inside = false;
          sign ||= Math.sign(z);
        }
      }
      if (inside) return view.faces[k];
    }
    return null;
  };
  view.middle = (f) => [(f.pts[0][0] + f.pts[2][0]) / 2, (f.pts[0][1] + f.pts[2][1]) / 2];

  view.burst = (i, big) => {
    const c = cellOf(block, i);
    const [x, y] = project(c.x + 0.5, c.y + 0.5, c.z + 0.5);
    const n = big ? 4 : 9;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 170;
      view.chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, a, va: (Math.random() - 0.5) * 16, r: view.lay.s * (0.08 + Math.random() * 0.13), f: ['#f0c886', '#d69c58', '#fbeccb'][k % 3], t: 0 });
    }
  };
  view.drop = (cells) => {
    const all = cells.map((i) => cellOf(block, i));
    const mx = all.reduce((n, c) => n + c.x, 0) / all.length - (block.w - 1) / 2;
    const my = all.reduce((n, c) => n + c.y, 0) / all.length - (block.d - 1) / 2;
    const len = Math.hypot(mx, my) || 1;
    for (const c of all) view.falling.push({ ...c, vx: (mx / len) * 2.6, vy: (my / len) * 2.6, vz: 2.2 });
  };
  /** Moves what is in the air; true while anything still moves. */
  view.step = (dt) => {
    for (const p of view.chips) {
      p.t += dt;
      p.vy += 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.va * dt;
    }
    view.chips = view.chips.filter((p) => p.t < 0.7);
    for (const c of view.falling) {
      c.vz -= 26 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
    }
    view.falling = view.falling.filter((c) => c.z > -9);
    return view.chips.length + view.falling.length > 0;
  };
  return view;
}
export const FONT = "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
