// The corner of a plastered room, as on the poster: two lamps throw the two shadows of the wooden solid on its two walls.
import { cellOf, index } from './logic.js';
import { THIN } from './moji.js';

const TONES = {
  wood: { top: '#f7bd84', left: '#e8954f', right: '#b8672c', line: '#7a3f17' },
  lit: { top: '#fff6bf', left: '#ffe500', right: '#e3c200', line: '#7a5f00' },
  mate: { top: '#fffbe6', left: '#fbe9ae', right: '#dfc67c', line: '#7a5f00' },
  /** 横の影の線の上。前の影の線は mate */
  cross: { top: '#e9fbff', left: '#b4e6f3', right: '#83bccb', line: '#1f5563' },
  /** ぬくと、いっしょに落ちる木 */
  fall: { top: '#ffb09a', left: '#ec5a35', right: '#b23a1b', line: '#5e1606' },
  glue: { top: '#ffffff', left: '#eee9df', right: '#cfc7b8', line: '#857b6b' },
};
const INK = '#1a1714';
const ROOM = { dark: '#8f877b', wall: '#bdb5a7', light: '#f6efe0', floor: '#655a4d', floorFar: '#4e453b', disc: '#39322b', discRim: '#211d19', paper: '#fbf3e4', hole: '#fffbe0', holeRim: '#f2552c', mark: '#ffe500', side: '#6fd3ee' };
/** どれだけ壁がななめに見えるか。左右の壁は、まん中の角へむかって上がる。 */
const SLANT = 0.17;
const SERIF = 'kage';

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
  const view = { yaw: 0, pitch: 0.5, w: 0, h: 0, faces: [], falling: [], chips: [], lay: null, cap: Infinity, top: 0, bottom: 0 };
  let block = null;

  view.setBlock = (b) => {
    block = b;
    view.cap = Infinity;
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
    const m = Math.max(12, Math.min(26, w * 0.035));
    const label = 34;
    let q;
    let y0;
    let area;
    if (wide) {
      q = Math.min((w * 0.29) / cols, ((h - view.top * 0.62) * 0.52) / rows);
      y0 = Math.max(m, h * 0.09) + view.top * 0.62;
      area = { x: q * cols * 0.98 + m, y: m + view.top * 0.5, w: w - 2 * (q * cols * 0.98 + m), h: h - view.top * 0.5 - m * 1.4 - (view.top || h > 420 ? 0 : 30) };
    } else {
      q = Math.min((w - 3 * m) / 2 / cols, ((h - view.top) * (h - view.top < 470 ? 0.29 : 0.34)) / rows);
      y0 = m + 6 + view.top;
      area = { x: 0, y: y0 + q * rows + label + 6, w, h: h - (y0 + q * rows + label + 6) - (view.top ? 8 : 34) }; // 遊ぶ画面では下のひとことが、台の札にかからないように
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
      floor: y0 + ph + (wide ? 74 : 40),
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

  /** 部屋は、大きさが変わったときだけ描く。 */
  let kept = null;
  function plaster() {
    const { w, h, lay } = view;
    const key = [w, h, lay.floor, lay.left.x, lay.pw, canvas.width].join();
    if (kept?.key === key) return kept.sheet;
    const sheet = document.createElement('canvas');
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    const k = sheet.getContext('2d');
    k.scale(canvas.width / w, canvas.width / w);
    k.fillStyle = ROOM.wall;
    k.fillRect(0, 0, w, h);
    for (const [at, from, to] of [[lay.left, 0, lay.cx], [lay.right, lay.cx, w]]) {
      k.save();
      k.beginPath();
      k.rect(from, 0, to - from, h);
      k.clip();
      const x = at.x + lay.pw / 2;
      const y = at.y + lay.ph * 0.55;
      const r = Math.max(lay.pw, lay.ph) * 1.25;
      const pool = k.createRadialGradient(x, y, r * 0.1, x, y, r);
      pool.addColorStop(0, ROOM.light);
      pool.addColorStop(0.55, '#e2dacb');
      pool.addColorStop(1, 'rgb(189 181 167 / 0)');
      k.fillStyle = pool;
      k.fillRect(from, 0, to - from, h);
      const corner = k.createLinearGradient(lay.cx, 0, from ? lay.cx + 70 : lay.cx - 70, 0);
      corner.addColorStop(0, `rgb(58 48 38 / ${from ? 0.34 : 0.24})`);
      corner.addColorStop(1, 'rgb(58 48 38 / 0)');
      k.fillStyle = corner;
      k.fillRect(from, 0, to - from, h);
      k.restore();
    }
    const top = k.createLinearGradient(0, 0, 0, Math.max(60, h * 0.25));
    top.addColorStop(0, 'rgb(58 48 38 / 0.4)');
    top.addColorStop(1, 'rgb(58 48 38 / 0)');
    k.fillStyle = top;
    k.fillRect(0, 0, w, h);
    // ゆか。角から、左右の手前へ
    const drop = (w / 2) * SLANT * 1.5;
    const floor = k.createLinearGradient(0, lay.floor, 0, h);
    floor.addColorStop(0, ROOM.floorFar);
    floor.addColorStop(1, ROOM.floor);
    k.fillStyle = floor;
    k.beginPath();
    k.moveTo(lay.cx, lay.floor);
    k.lineTo(w, lay.floor + drop);
    k.lineTo(w, h);
    k.lineTo(0, h);
    k.lineTo(0, lay.floor + drop);
    k.fill();
    // しっくいの、こまかい粒
    let n = 7;
    k.fillStyle = 'rgb(40 32 24 / 0.05)';
    for (let i = 0; i < 2600; i++) {
      n = (n * 16807) % 2147483647;
      const x = (n / 2147483647) * w;
      n = (n * 16807) % 2147483647;
      k.fillRect(x, (n / 2147483647) * h, 1.3, 1.3);
    }
    kept = { key, sheet };
    return sheet;
  }
  function room() {
    const { w, h, lay } = view;
    g.drawImage(plaster(), 0, 0, w, h);
    const r = (lay.n * Math.SQRT2 * 0.5 + 0.45) * lay.s;
    const ry = r * Math.sin(view.pitch);
    const t = lay.s * 0.36 * Math.cos(view.pitch);
    g.fillStyle = 'rgb(20 16 12 / 0.28)';
    g.beginPath();
    g.ellipse(lay.cx, lay.cy + t + r * 0.09, r * 1.06, ry * 1.08, 0, 0, Math.PI * 2);
    g.fill();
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
      g.fillStyle = i % 3 ? '#5d5245' : '#d9a06a';
      g.beginPath();
      g.ellipse(lay.cx + X, lay.cy - Y * Math.sin(view.pitch), 2.4, 2.4 * Math.sin(view.pitch) + 0.6, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  /** 「前」「横」の札。台のふちと、影の名前の横に、同じ形で出す。 */
  function tag(x, y, word, ground = ROOM.paper) {
    const r = Math.max(9, Math.min(view.lay.wide ? 15 : 13, view.lay.s * 0.5));
    g.fillStyle = ground;
    g.beginPath();
    g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.55);
    g.fill();
    g.fillStyle = INK;
    g.font = `400 ${r * 1.3}px ${SERIF}, ${FONT}`;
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

  /** 壁にそって、ななめに描く。 */
  function along(at, draw) {
    const left = at === view.lay.left;
    const mid = at.x + view.lay.pw / 2;
    g.save();
    g.transform(1, left ? -SLANT : SLANT, 0, 1, 0, (left ? 1 : -1) * SLANT * mid);
    draw();
    g.restore();
  }
  function screen(at, axis, pic, solid, state) {
    const { q, pw, ph, n } = view.lay;
    const mid = at.x + pw / 2;
    const base = at.y + ph;
    const front = pic.cells === block.front;
    along(at, () => {
      const wide = Math.abs(Math.cos(view.yaw)) + Math.abs(Math.sin(view.yaw));
      // 影は1まいの形にしてから、ふちをぼかして1回で塗る
      g.beginPath();
      const [ax, ay] = axis ? [Math.sin(view.yaw), Math.cos(view.yaw)] : [Math.cos(view.yaw), Math.sin(view.yaw)];
      const shade = (x, y, z, thin) => {
        const p = turn(x + 0.5, y + 0.5)[axis];
        const u = thin ? Math.abs(ax) * (thin === 'x' ? THIN : 1) + Math.abs(ay) * (thin === 'y' ? THIN : 1) : wide;
        g.rect(mid + (p - u / 2) * q - 0.3, base - (z + 1) * q - 0.3, u * q + 0.6, q + 0.6);
      };
      const done = new Set();
      for (let i = 0; i < block.size; i++)
        if (solid[i]) {
          const c = cellOf(block, i);
          const thin = block.thin?.get(i);
          const spot = Math.round(turn(c.x, c.y)[axis] * 20) * 100 + c.z + (thin === 'x' ? 0.3 : thin ? 0.6 : 0);
          if (done.has(spot)) continue;
          done.add(spot);
          shade(c.x, c.y, c.z, thin);
        }
      for (const c of view.falling) if (c.z > -1.5) shade(c.x, c.y, c.z);
      g.fillStyle = INK;
      g.shadowColor = 'rgb(26 23 20 / 0.75)';
      g.shadowBlur = Math.max(4, q * 0.35) * (canvas.width / view.w);
      g.fill();
      g.shadowBlur = 0;
      g.shadowColor = 'transparent';
      const sq = square();
      const cellAt = (c, z) => {
        const col = pic.flip ? pic.w - 1 - c : c;
        return [mid + (col - pic.w / 2) * q, base - (z + 1) * q];
      };
      // 木1個ぶんの目もり
      g.globalAlpha = 0.17 * sq;
      g.strokeStyle = '#8a7a63';
      g.lineWidth = 1;
      g.beginPath();
      for (let k = 0; k <= n; k++) {
        g.moveTo(mid + (k - n / 2) * q, base);
        g.lineTo(mid + (k - n / 2) * q, base - block.h * q);
      }
      for (let k = 0; k <= block.h; k++) {
        g.moveTo(mid - (n / 2) * q, base - k * q);
        g.lineTo(mid + (n / 2) * q, base - k * q);
      }
      g.stroke();
      g.globalAlpha = 1;
      if (sq > 0 && state.holes) {
        const open = front ? state.holes.front : state.holes.side;
        g.globalAlpha = sq * (state.still ? 1 : 0.8 + 0.2 * Math.sin(state.time / 150));
        open.forEach((v, i) => {
          if (!v) return;
          const [x, y] = cellAt(i % pic.w, Math.floor(i / pic.w));
          g.fillStyle = ROOM.hole;
          g.fillRect(x, y, q, q);
          g.strokeStyle = ROOM.holeRim;
          g.lineWidth = Math.max(2.5, q * 0.16);
          g.strokeRect(x, y, q, q);
        });
        g.globalAlpha = 1;
      }
      if (state.aim && sq > 0.5) {
        const c = cellOf(block, state.aim.cell);
        const p = turn(c.x + 0.5, c.y + 0.5)[axis];
        const x = mid + (p - 0.5) * q;
        const y = base - (c.z + 1) * q;
        // 自分の かわりの木はあっても、つながった木が落ちて穴があく影は、×
        const only = state.backed && (!(front ? state.backed.front : state.backed.side) || !!state.holes?.[front ? 'front' : 'side']?.some(Boolean));
        if (state.backed) {
          g.fillStyle = only ? ROOM.holeRim : ROOM.mark;
          g.fillRect(x, y, q, q);
          g.strokeStyle = INK;
          g.lineWidth = Math.max(2, q * 0.14);
          g.lineCap = 'round';
          g.beginPath();
          if (only) {
            g.moveTo(x + q * 0.28, y + q * 0.28);
            g.lineTo(x + q * 0.72, y + q * 0.72);
            g.moveTo(x + q * 0.72, y + q * 0.28);
            g.lineTo(x + q * 0.28, y + q * 0.72);
          } else g.arc(x + q / 2, y + q / 2, q * 0.24, 0, Math.PI * 2);
          g.stroke();
        } else {
          g.strokeStyle = front || !state.rows ? ROOM.mark : ROOM.side;
          g.lineWidth = 3;
          g.strokeRect(x + 0.5, y + 0.5, q - 1, q - 1);
        }
      }
      // 壁に書いた、影の名前
      if (state.sides && sq > 0) {
        const name = state.names?.(pic.id) ?? '';
        const big = view.lay.wide ? 24 : 18;
        g.globalAlpha = sq;
        g.font = `400 ${big}px ${SERIF}, ${FONT}`;
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillStyle = INK;
        g.fillText(`${front ? '前' : '横'}は${name}`, mid, base + big + 6, pw);
        g.globalAlpha = 1;
      }
    });
  }

  const quad = (p) => {
    g.beginPath();
    g.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < 4; i++) g.lineTo(p[i][0], p[i][1]);
    g.closePath();
  };

  /** えらんだ木から、前と横へ1本ずつのびる線。この線の上に木が残っていれば、影はくずれない。 */
  function row(i, axis) {
    const color1 = axis ? ROOM.mark : ROOM.side;
    const c = cellOf(block, i);
    const at = (k) => (axis ? project(c.x + 0.5, k, c.z + 0.5) : project(k, c.y + 0.5, c.z + 0.5));
    const [x0, y0] = at(-0.9);
    const [x1, y1] = at((axis ? block.d : block.w) + 0.9);
    for (const [color, width] of [[INK, 6], [color1, 3]]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    // 手前の端に、どちらの影の線か
    const [x, y] = y0 > y1 ? [x0, y0] : [x1, y1];
    tag(x, y, axis ? '前' : '横', color1);
  }
  /** えらんだ木と、同じ線の上か（前の線なら mate、横の線なら cross の色）。 */
  function inRow(i, c) {
    const a = cellOf(block, i);
    return c.z !== a.z ? null : c.x === a.x ? TONES.mate : c.y === a.y ? TONES.cross : null;
  }

  /** 字の木は、ばらばらで宙にうく。1本ずつ、上から糸でつる。 */
  function threads(cubes) {
    const tops = new Map();
    for (const c of cubes) if (c.i >= 0 && !(tops.get(c.y * 100 + c.x)?.z > c.z)) tops.set(c.y * 100 + c.x, c);
    const far = view.lay.s * 7;
    for (const c of tops.values()) {
      const [x, y] = project(c.x + 0.5, c.y + 0.5, c.z + 1);
      const fade = g.createLinearGradient(0, y, 0, y - far);
      fade.addColorStop(0, 'rgb(26 23 20 / 0.42)');
      fade.addColorStop(1, 'rgb(26 23 20 / 0)');
      g.strokeStyle = fade;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - far);
      g.stroke();
    }
  }

  /** state: { solid, holes, aim, time, still, names, sides, backed, mates, gone, glow, dark } */
  view.draw = (state) => {
    if (!block || !view.lay) return;
    const { solid } = state;
    room();
    if (state.sides) sides();
    const pics = view.screens();
    screen(view.lay.left, 0, pics.left, solid, state);
    screen(view.lay.right, 1, pics.right, solid, state);
    // Faces that look at the viewer, far to near.
    const cy = Math.cos(view.yaw);
    const sy = Math.sin(view.yaw);
    const seen = FACES.map((f) => {
      const X = f.n[0] * cy - f.n[1] * sy;
      const Y = f.n[0] * sy + f.n[1] * cy;
      const toCam = (X - Y) * HALF * Math.cos(view.pitch) + f.n[2] * Math.sin(view.pitch);
      return { ...f, on: toCam > 0.01, tone: f.n[2] ? -1 : ((X + Y) * HALF + 1) / 2 };
    }).filter((f) => f.on);
    // 上からすかした段（cap から上）は、ふちだけ。うしろや下の木が見えて、押せる
    const there = (i) => solid[i] && cellOf(block, i).z < view.cap;
    const cubes = [];
    for (let i = 0; i < block.size; i++) if (there(i)) {
      const c = cellOf(block, i);
      cubes.push({ ...c, i, d: depth(c.x, c.y, c.z), thin: block.thin?.get(i) });
    }
    for (const c of view.falling) cubes.push({ ...c, i: -1, d: depth(c.x, c.y, c.z) });
    cubes.sort((a, b) => a.d - b.d);
    if (state.threads) threads(cubes);
    view.faces = [];
    g.lineJoin = 'round';
    for (const c of cubes) {
      const tones = c.i >= 0 && (state.aim?.cell === c.i || state.glow?.has(c.i)) ? TONES.lit : c.i >= 0 && state.fall?.has(c.i) ? TONES.fall : (c.i >= 0 && state.rows && state.aim && inRow(state.aim.cell, c)) || (state.mates?.has(c.i) ? TONES.mate : TONES.wood);
      for (const f of seen) {
        const nx = c.x + f.n[0];
        const ny = c.y + f.n[1];
        const nz = c.z + f.n[2];
        if (c.i >= 0 && nx >= 0 && ny >= 0 && nz >= 0 && nx < block.w && ny < block.d && nz < block.h && !c.thin && there(index(block, nx, ny, nz)) && !block.thin?.has(index(block, nx, ny, nz))) continue;
        const pts = f.c.map((k) => project(c.x + (c.thin === 'x' ? 0.5 + (k[0] - 0.5) * THIN : k[0]), c.y + (c.thin === 'y' ? 0.5 + (k[1] - 0.5) * THIN : k[1]), c.z + k[2]));
        quad(pts);
        g.fillStyle = paint(tones, f.tone);
        g.fill();
        g.strokeStyle = tones.line;
        g.lineWidth = 1.1;
        g.stroke();
        if (c.i >= 0) view.faces.push({ i: c.i, n: f.n, pts });
      }
    }
    if (view.cap < block.h) {
      g.strokeStyle = 'rgb(251 243 228 / 0.55)';
      g.lineWidth = 1;
      g.beginPath();
      for (let i = 0; i < block.size; i++) {
        if (!solid[i] || there(i)) continue;
        const c = cellOf(block, i);
        for (const f of seen) {
          const [nx, ny, nz] = [c.x + f.n[0], c.y + f.n[1], c.z + f.n[2]];
          if (nx >= 0 && ny >= 0 && nz >= 0 && nx < block.w && ny < block.d && nz < block.h && solid[index(block, nx, ny, nz)]) continue;
          f.c.forEach((k, j) => g[j ? 'lineTo' : 'moveTo'](...project(c.x + k[0], c.y + k[1], c.z + k[2])));
          g.closePath();
        }
      }
      g.stroke();
    }
    // かくれている木も、ふちだけは見える。gone は、いまぬかれた所。fall は、いっしょに落ちる木
    for (const set of [state.mates, state.glow, state.gone, state.fall]) {
      if (!set) continue;
      const dashed = set === state.gone || set === state.fall;
      g.strokeStyle = dashed ? '#fbf3e4' : ROOM.mark;
      g.setLineDash(dashed ? [4, 4] : []);
      g.lineWidth = 2;
      for (const i of set) {
        const c = cellOf(block, i);
        for (const f of seen) {
          quad(f.c.map((k) => project(c.x + k[0], c.y + k[1], c.z + k[2])));
          // 落ちる木は、ほかの木のうしろにあっても、赤くすけて見える
          if (set === state.fall) {
            g.fillStyle = 'rgb(226 60 24 / 0.5)';
            g.fill();
          }
          g.stroke();
        }
      }
      g.setLineDash([]);
    }
    if (state.rows && state.aim) for (const axis of [0, 1]) row(state.aim.cell, axis);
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
    if (state.dark > 0) {
      g.fillStyle = `rgb(10 8 6 / ${state.dark})`;
      g.fillRect(0, 0, view.w, view.h);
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
      view.chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, a, va: (Math.random() - 0.5) * 16, r: view.lay.s * (0.08 + Math.random() * 0.13), f: ['#f7bd84', '#e8954f', '#fbf3e4'][k % 3], t: 0 });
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
