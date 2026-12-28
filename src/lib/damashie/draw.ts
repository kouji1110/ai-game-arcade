import { ana } from './ana.ts';
import { kame } from './kame.ts';
import { kao } from './kao.ts';
import { genkan } from './genkan.ts';
import { kawaru } from './kawaru.ts';
import { kazaguruma } from './kazaguruma.ts';
import { kotatsu } from './kotatsu.ts';
import { ROUND, holeSpans, lead, pickLead, voices, whistleHz } from './oto.ts';
import { MARI, mariAt, stripesAt } from './mari.ts';
import { RING, hueAt, turnAt } from './iro.ts';
import { tako } from './tako.ts';
import { TOU, rightAt, street } from './tou.ts';
import { dots } from './walk.ts';
import { joinBase } from '../paths.ts';

/**
 * The flat tricks, drawn on a 1000 × 750 sheet. `k` is the knob (0 fools, 1 tells), `t` seconds. `real` (「目だめし」, hontou.ts): 0 is the
 * trick; above 0 the difference one seems to see is really there, 1 the plainest. Only the ones named in `ASKED` know it.
 */
export const SHEET = { w: 1000, h: 750 };
type C = CanvasRenderingContext2D;
export type Draw = (c: C, k: number, t: number, real?: number) => void;
const { w: W, h: H } = SHEET;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);
const fill = (c: C, color: string) => {
  c.fillStyle = color;
  c.fillRect(0, 0, W, H);
};
const FONT = '"M PLUS 1 Display", "Hiragino Sans", "Noto Sans JP", sans-serif';

/** One colour for every ball. */
export const BALL = '#e9c08a';
const BANDS = ['#ff2a3c', '#16c23c', '#3a3cff'];
/** What the bands seem to do to a ball, by the band that stays behind it: greener, pinker, yellower. */
const TINTS = ['#a6c6b4', '#e2a3b0', '#efc254'];
const blend = (a: string, b: string, m: number) => {
  const at = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map((i) => Math.round(mix(at(a, i), at(b, i), m))).join(',')})`;
};
const tama: Draw = (c, k, _t, real = 0) => {
  const step = 6.25;
  const balls = Array.from({ length: 12 }, (_, i) => ({ x: 140 + (i % 4) * 240, y: 135 + Math.floor(i / 4) * 240, r: 92, over: (i * 2 + Math.floor(i / 4)) % 3 }));
  fill(c, '#fff');
  c.globalAlpha = 1 - ease(k);
  for (let i = 0; i * step < H; i++) {
    c.fillStyle = BANDS[i % 3]!;
    c.fillRect(0, i * step, W, step);
  }
  c.globalAlpha = 1;
  for (const b of balls) {
    c.save();
    c.beginPath();
    c.arc(b.x, b.y, b.r, 0, 7);
    c.clip();
    c.fillStyle = real ? blend(BALL, TINTS[b.over]!, real * 0.65) : BALL;
    c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    // Two of the three bands pass in front of the ball; which two differs from ball to ball.
    c.globalAlpha = 1 - ease(k);
    for (let i = 0; i * step < H; i++) {
      if (i % 3 === b.over) continue;
      c.fillStyle = BANDS[i % 3]!;
      c.fillRect(b.x - b.r, i * step, b.r * 2, step);
    }
    c.restore();
  }
};

/** Dark square in the light = light square in the shadow. */
export const DARK = 112;
const LIGHT = 196;
const kage: Draw = (c, k, _t, real = 0) => {
  // With a thinner shadow the light square inside it stays really lighter
  const SHADOW = DARK / LIGHT + real * 0.15;
  const inside = LIGHT * SHADOW;
  fill(c, '#dfe3e8');
  // The floor, seen from above at an angle
  const at = (u: number, v: number): [number, number] => {
    const d = 1.55 - v * 0.115;
    return [500 + ((u - 3) * 176) / d - (v - 3) * 6, 60 + 640 * ((1 / d - 1 / 1.55) / (1 / 0.86 - 1 / 1.55))];
  };
  const shade = (u: number, v: number) => {
    // The shadow of the post: as wide as the post where it starts, a little wider and softer further away
    const far = 5.0 - u;
    const soft = 0.05 + far * 0.055;
    const off = Math.abs(v - 3.5) - (0.60 + far * 0.055);
    const a = far < 0 ? 0 : Math.min(1, Math.max(0, 0.5 - off / soft / 2)) * Math.min(1, Math.max(0, (4.55 - far) / 0.4));
    return 1 - a * (1 - SHADOW);
  };
  const quad = (u: number, v: number, s: number, color: string, grow = 0.6) => {
    const p = [at(u, v), at(u + s, v), at(u + s, v + s), at(u, v + s)];
    c.fillStyle = c.strokeStyle = color;
    c.lineWidth = grow;
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
    c.stroke();
  };
  const grey = (n: number) => `rgb(${Math.round(n)},${Math.round(n)},${Math.round(n)})`;
  const [A, B] = [[2, 0], [2, 3]] as const;
  const S = 16;
  for (let v = 0; v < 6; v++) for (let u = 0; u < 6; u++) {
    const own = (u + v) % 2 ? LIGHT : DARK;
    quad(u, v, 1, grey(own));
    // Small pieces only where the shadow falls, a little too large so that no seams show
    for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) {
      const dark = shade(u + (i + 0.5) / S, v + (j + 0.5) / S);
      if (dark < 0.998) quad(u + i / S, v + j / S, 1 / S, grey(own * dark), 1.6);
    }
  }
  // The post that throws it
  const [px, py] = at(5.0, 3.5);
  const [rx, ry] = [94, 41];
  const side = c.createLinearGradient(px - rx, 0, px + rx, 0);
  side.addColorStop(0, '#2f6e4e');
  side.addColorStop(0.62, '#58b483');
  side.addColorStop(1, '#8fdcb0');
  c.fillStyle = side;
  c.beginPath();
  c.ellipse(px, py, rx, ry, 0, 0, Math.PI);
  c.lineTo(px - rx, py - 270);
  c.ellipse(px, py - 270, rx, ry, 0, Math.PI, 0);
  c.closePath();
  c.fill();
  c.fillStyle = '#a9ecc6';
  c.beginPath();
  c.ellipse(px, py - 270, rx, ry, 0, 0, 7);
  c.fill();
  // Everything around goes under a veil of the background: fading the small pieces themselves would show their seams.
  c.globalAlpha = ease(k);
  fill(c, '#dfe3e8');
  c.globalAlpha = 1;
  // The two squares stay as they are
  quad(...A, 1, grey(DARK), 0);
  quad(...B, 1, grey(inside), 0);
  const [a, b] = [at(A[0] + 0.5, A[1] + 0.5), at(B[0] + 0.5, B[1] + 0.5)];
  if (k > 0.35) {
    c.globalAlpha = Math.min(1, (k - 0.35) / 0.4);
    c.fillStyle = grey(DARK);
    // The bridge from A to B is of the colour of A
    c.fillRect(Math.min(a[0], b[0]) - 26, a[1], 60, b[1] - a[1]);
    c.globalAlpha = 1;
  }
  c.fillStyle = '#fff';
  c.font = `800 34px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('A', ...a);
  c.fillText('B', ...b);
};

const ashi: Draw = (c, k, t, real = 0) => {
  fill(c, '#fff');
  const band = 26;
  c.globalAlpha = 1 - ease(k);
  c.fillStyle = '#000';
  for (let x = 0; x < W; x += band * 2) c.fillRect(x, 0, band, H);
  c.globalAlpha = 1;
  if (k > 0) {
    c.globalAlpha = ease(k);
    fill(c, '#c9ccd6');
    c.globalAlpha = 1;
  }
  const len = band * 4;
  const go = (t * 46) % ((W - len - 80) * 2);
  const x = 40 + (go < W - len - 80 ? go : (W - len - 80) * 2 - go);
  // Really in turn: each slows down where it only seems to otherwise
  const step = real * (band / Math.PI) * Math.cos((x / band) * Math.PI);
  c.fillStyle = '#ffe500';
  c.beginPath();
  c.roundRect(x - step, 230, len, 62, 8);
  c.fill();
  c.fillStyle = '#10107a';
  c.beginPath();
  c.roundRect(x + step, 458, len, 62, 8);
  c.fill();
};

const POINTS = Array.from({ length: 240 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 240;
  const r = Math.sqrt(1 - y * y);
  return { y, r, a: i * 2.399963 };
});
const mawaru: Draw = (c, k, t) => {
  fill(c, '#0f1014');
  const e = ease(k);
  const dots = POINTS.map((p) => {
    const a = p.a + t * 0.9;
    const z = Math.sin(a) * p.r;
    const far = 1 + z * 0.42 * e;
    return { x: 500 + (Math.cos(a) * p.r * 290) * far, y: 375 + p.y * 290 * far, z };
  }).sort((p, q) => p.z - q.z);
  for (const d of dots) {
    c.globalAlpha = mix(1, 0.18 + 0.82 * ((d.z + 1) / 2) ** 1.6, e);
    c.fillStyle = '#ffe500';
    c.beginPath();
    c.arc(d.x, d.y, 6.5 * (1 + d.z * 0.75 * e), 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
};

const WEDGE = 9;
const kabe: Draw = (c, k, _t, real = 0) => {
  fill(c, '#fff');
  const [rows, tile] = [9, 84];
  const h = H / rows;
  const shift = [0, 0.25, 0.5, 0.25, 0, 0.25, 0.5, 0.25, 0, 0.25];
  c.globalAlpha = 1 - ease(k);
  c.fillStyle = '#0f1014';
  // How far line r goes down from its middle to its right end
  const lean = (r: number) => (r % rows ? Math.sign(shift[r]! - shift[r - 1]!) * real * WEDGE : 0);
  const lineAt = (r: number, x: number) => r * h + lean(r) * ((x - W / 2) / (W / 2));
  for (let r = 0; r < rows; r++) for (let i = -2; i * tile * 2 < W; i++) {
    const x = (i * 2 + shift[r]! * 2) * tile;
    c.beginPath();
    c.moveTo(x, lineAt(r, x));
    c.lineTo(x + tile, lineAt(r, x + tile));
    c.lineTo(x + tile, lineAt(r + 1, x + tile));
    c.lineTo(x, lineAt(r + 1, x));
    c.fill();
  }
  c.globalAlpha = 1;
  c.strokeStyle = '#8a8d99';
  c.lineWidth = 5;
  for (let r = 0; r <= rows; r++) {
    c.beginPath();
    c.moveTo(0, lineAt(r, 0));
    c.lineTo(W, lineAt(r, W));
    c.stroke();
  }
};

/** One line of squares that really winds outwards from the smallest circle to the largest; both of its ends lie close along the next turn. */
function coil(c: C, k: number, lean: number) {
  const r = (a: number) => 88 + 52 * Math.min(5, Math.max(0, a / (Math.PI * 2)));
  const at = (a: number): [number, number] => [500 + Math.cos(a) * r(a), 375 + Math.sin(a) * r(a)];
  const [from, to] = [-Math.PI, Math.PI * 11];
  for (let a = from, i = 0; a < to; a += 30 / r(a), i++) {
    c.save();
    c.translate(...at(a));
    c.rotate(a + lean);
    c.strokeStyle = i % 2 ? '#0f1014' : '#fff';
    c.lineWidth = 4;
    c.strokeRect(-10.5, -10.5, 21, 21);
    c.restore();
  }
  if (k <= 0.02) return;
  c.beginPath();
  for (let a = from; a < from + (to - from) * Math.min(1, k * 1.05); a += 0.06) c.lineTo(...at(a));
  c.strokeStyle = '#ffe500';
  c.lineWidth = 5;
  c.stroke();
}
const uzu: Draw = (c, k, _t, real = 0) => {
  fill(c, '#8a8d99');
  const lean = 0.36 * (1 - ease(k));
  if (real) return coil(c, k, lean);
  [88, 140, 192, 244, 296, 348].forEach((r) => {
    const n = Math.round((r * Math.PI * 2) / 30);
    const even = n + (n % 2);
    for (let i = 0; i < even; i++) {
      const a = (i / even) * Math.PI * 2;
      c.save();
      c.translate(500 + Math.cos(a) * r, 375 + Math.sin(a) * r);
      c.rotate(a + lean);
      c.strokeStyle = i % 2 ? '#0f1014' : '#fff';
      c.lineWidth = 4;
      c.strokeRect(-10.5, -10.5, 21, 21);
      c.restore();
    }
    if (k > 0.02) {
      c.globalAlpha = Math.min(1, k * 2.5);
      c.beginPath();
      c.arc(500, 375, r, 0, 7);
      c.strokeStyle = '#ffe500';
      c.lineWidth = 3;
      c.stroke();
      c.globalAlpha = 1;
    }
  });
};

const ugoku: Draw = (c, k) => {
  fill(c, '#e4ecb8');
  // Dark → blue → light → yellow, always the same way round: that order is what moves. The knob turns every other piece back to front.
  const PARTS = [['rgb(8,8,18)', 0.20], ['rgb(46,78,196)', 0.32], ['rgb(255,255,255)', 0.18], ['rgb(226,190,40)', 0.30]] as const;
  const wheel = (x: number, y: number, R: number, way: number) => {
    for (let ring = 0; ring < 6; ring++) {
      const [r1, r0] = [R * 0.80 ** ring, R * 0.80 ** (ring + 1)];
      const n = 22;
      for (let i = 0; i < n; i++) {
        let from = 0;
        const back = i % 2 === 1 && ((i * 7 + ring * 5) % n) / n < k * 1.05;
        (back ? PARTS.toReversed() : PARTS).forEach(([color, part]) => {
          const turn = (ring % 2) * (Math.PI / n);
          const a = way * ((((i + from) / n) * Math.PI * 2) + turn);
          const b = way * ((((i + from + part) / n) * Math.PI * 2) + turn + 0.004);
          c.beginPath();
          c.arc(x, y, r1, a, b, way < 0);
          c.arc(x, y, r0, b, a, way > 0);
          c.closePath();
          c.fillStyle = color;
          c.fill();
          from += part;
        });
      }
    }
    c.beginPath();
    c.arc(x, y, R * 0.80 ** 6, 0, 7);
    c.fillStyle = '#0f1014';
    c.fill();
  };
  for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) wheel(167 + x * 333, 188 + y * 375, 160, (x + y) % 2 ? 1 : -1);
};

const kieru: Draw = (c, k, t) => {
  fill(c, '#c6c8cc');
  const gap = Math.floor(t / mix(0.1, 0.9, k)) % 12;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const [x, y] = [500 + Math.cos(a) * 265, 375 + Math.sin(a) * 265];
    if (i === gap) {
      c.globalAlpha = Math.max(0, k * 2 - 1);
      c.beginPath();
      c.arc(x, y, 40, 0, 7);
      c.lineWidth = 3;
      c.strokeStyle = '#0f1014';
      c.stroke();
      c.globalAlpha = 1;
      continue;
    }
    const g = c.createRadialGradient(x, y, 0, x, y, 62);
    g.addColorStop(0, 'rgba(236,120,214,0.95)');
    g.addColorStop(0.35, 'rgba(228,140,212,0.72)');
    g.addColorStop(1, 'rgba(198,200,204,0)');
    c.fillStyle = g;
    c.fillRect(x - 62, y - 62, 124, 124);
  }
  c.fillStyle = '#0f1014';
  c.fillRect(484, 372, 32, 6);
  c.fillRect(497, 359, 6, 32);
};

/** 13 dots and nothing else: no line, no outline (walk.ts). */
const ten: Draw = (c, k, t) => {
  fill(c, '#0f1014');
  c.fillStyle = '#f4f5f7';
  for (const [x, y] of dots(k, t)) {
    c.beginPath();
    c.arc(x, y, 13, 0, 7);
    c.fill();
  }
};

/** Fine lines of one word over the blur of another. Worked out once, without canvas filters (Safari has none). */
let hybrid: HTMLCanvasElement | null = null;
function makeHybrid(): HTMLCanvasElement {
  const [w, h] = [500, 375];
  const pad = document.createElement('canvas');
  pad.width = w;
  pad.height = h;
  const c = pad.getContext('2d', { willReadFrequently: true })!;
  const word = (text: string, size: number, weight: number) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#000';
    c.font = `${weight} ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 8);
    const { data } = c.getImageData(0, 0, w, h);
    return Float32Array.from({ length: w * h }, (_, i) => data[i * 4]! / 255);
  };
  const blur = (src: Float32Array, r: number) => {
    let from = src;
    for (let pass = 0; pass < 3; pass++) for (const [step, line, n, m] of [[1, w, w, h], [w, 1, h, w]] as const) {
      const to = new Float32Array(from.length);
      for (let j = 0; j < m; j++) {
        const at = (i: number) => from[j * line + Math.min(n - 1, Math.max(0, i)) * step]!;
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += at(i);
        for (let i = 0; i < n; i++) {
          to[j * line + i * step] = sum / (2 * r + 1);
          sum += at(i + r + 1) - at(i - r);
        }
      }
      from = to;
    }
    return from;
  };
  const near = word('いぬ', 215, 900);
  const soft = blur(near, 2);
  const far = blur(word('ねこ', 215, 900), 12);
  const image = c.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = Math.max(0, Math.min(1, 0.60 + (far[i]! - 0.75) * 0.55 + (near[i]! - soft[i]!) * 1.15)) * 255;
    image.data.set([v, v, v, 255], i * 4);
  }
  c.putImageData(image, 0, 0);
  return pad;
}
const tooku: Draw = (c, k) => {
  hybrid ??= makeHybrid();
  fill(c, '#9a9ca3');
  const s = mix(1, 0.10, ease(k));
  c.imageSmoothingQuality = 'high';
  c.drawImage(hybrid, 500 - 500 * s, 375 - 375 * s, 1000 * s, 750 * s);
};

function cat(c: C, x: number, y: number, s: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-30, 0);
  c.bezierCurveTo(-44, -44, -30, -74, -22, -86);
  c.bezierCurveTo(-34, -100, -34, -118, -30, -146);
  c.lineTo(-12, -128);
  c.quadraticCurveTo(0, -132, 12, -128);
  c.lineTo(30, -146);
  c.bezierCurveTo(34, -118, 34, -100, 22, -86);
  c.bezierCurveTo(30, -74, 44, -44, 30, 0);
  c.closePath();
  c.fill();
  c.lineWidth = 11;
  c.lineCap = 'round';
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(28, -8);
  c.bezierCurveTo(78, -6, 74, -52, 58, -62);
  c.stroke();
  c.fillStyle = '#ffe500';
  for (const dx of [-11, 11]) {
    c.beginPath();
    c.ellipse(dx, -106, 5.5, 7, 0, 0, 7);
    c.fill();
  }
  c.restore();
}
const rouka: Draw = (c, k, _t, real = 0) => {
  const e = ease(k);
  fill(c, '#f3f4f6');
  c.globalAlpha = 1 - e;
  const [vx, vy] = [600, 150];
  const poly = (pts: [number, number][], color: string) => {
    c.fillStyle = color;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  // depth d: 1 at the front edge, larger further in
  const at = (x: number, y: number, d: number): [number, number] => [vx + (x - vx) / d, vy + (y - vy) / d];
  poly([at(-260, -420, 1), at(1260, -420, 1), at(1260, -420, 9), at(-260, -420, 9)], '#cfd3dc');
  poly([at(-260, -420, 1), at(-260, 900, 1), at(-260, 900, 9), at(-260, -420, 9)], '#aab0bd');
  poly([at(1260, -420, 1), at(1260, 900, 1), at(1260, 900, 9), at(1260, -420, 9)], '#bfc4cf');
  poly([at(-260, 900, 1), at(1260, 900, 1), at(1260, 900, 9), at(-260, 900, 9)], '#d8c3a0');
  for (let i = 0; i < 14; i++) {
    const [d0, d1] = [1 + i * 0.57, 1 + (i + 1) * 0.57];
    for (let j = 0; j < 8; j++) if ((i + j) % 2) {
      const [x0, x1] = [-260 + j * 190, -260 + (j + 1) * 190];
      poly([at(x0, 900, d0), at(x1, 900, d0), at(x1, 900, d1), at(x0, 900, d1)], '#a9855a');
    }
  }
  for (const d of [1.35, 2.1, 3.3, 5.4]) for (const x of [-260, 1260]) poly([at(x, -60, d), at(x, 900, d), at(x, 900, d * 1.28), at(x, -60, d * 1.28)], '#5b6070');
  poly([at(-260, -420, 9), at(1260, -420, 9), at(1260, 900, 9), at(-260, 900, 9)], '#fff8d6');
  c.globalAlpha = 1;
  const S = 1.25;
  const [x1, y1] = [mix(262, 400, e), mix(700, 480, e)];
  const [x2, y2] = [mix(620, 600, e), mix(312, 480, e)];
  cat(c, x2, y2, S * (1 + real * 0.14), '#23262f');
  cat(c, x1, y1, S, '#23262f');
  if (k > 0.5) {
    c.globalAlpha = (k - 0.5) * 2;
    c.fillStyle = '#0f1014';
    c.fillRect(330, y1 + 4, 340, 3);
    c.fillRect(330, y1 - 146 * S - 4, 340, 3);
    c.globalAlpha = 1;
  }
};
/** An escalator that never arrives; behind it, the nine voices as they really go. */
const agari: Draw = (c, k, t) => {
  const e = ease(k);
  if (k < 0.05) pickLead(t);
  fill(c, '#1f6f78');
  // The wall goes down past us: one floor every 5.5 seconds
  const floor = 300;
  const down = (t / 5.5) * floor;
  const first = Math.floor(down / floor);
  for (let f = first - 1; f < first + 4; f++) {
    const y = 610 - (f * floor - down);
    c.fillStyle = '#185a62';
    c.fillRect(0, y, W, 26);
    for (const x of [70, 330, 590, 850]) {
      c.fillStyle = (f * 7 + x) % 3 ? '#f6d9a8' : '#174f56';
      c.beginPath();
      c.roundRect(x, y - 190, 120, 130, 10);
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.font = `800 46px ${FONT}`;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(`${f + 31}階`, 208, y - 214);
  }
  // The stairs and the cat stay with us
  c.fillStyle = '#0e3a40';
  c.beginPath();
  c.moveTo(0, H);
  c.lineTo(0, 706);
  for (let i = 0; i < 10; i++) {
    c.lineTo(i * 110 + 50, 706 - i * 62);
    c.lineTo(i * 110 + 50, 706 - (i + 1) * 62);
  }
  c.lineTo(W, 706 - 10 * 62);
  c.lineTo(W, H);
  c.closePath();
  c.fill();
  c.strokeStyle = '#ffe500';
  c.lineWidth = 10;
  c.lineCap = 'butt';
  for (let i = 0; i < 10; i++) {
    c.beginPath();
    c.moveTo(i * 110 + 48, 706 - (i + 1) * 62 + 5);
    c.lineTo(i * 110 + 162, 706 - (i + 1) * 62 + 5);
    c.stroke();
  }
  cat(c, 550, 706 - 5 * 62, 1.25, '#f4f1ea');
  if (e <= 0) return;
  c.globalAlpha = Math.min(1, e * 1.4);
  fill(c, '#0f1014');
  c.fillStyle = '#5d6470';
  c.font = `700 26px ${FONT}`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText('高い音', 40, 60);
  c.fillText('低い音', 40, 690);
  voices(t).forEach((v, i) => {
    const y = 690 - v.height * 630;
    const left = i === lead.is;
    c.globalAlpha = Math.min(1, e * 1.4) * (0.10 + 0.90 * v.loud) * (left ? 1 : 1 - 0.72 * e);
    c.fillStyle = left ? '#ffe500' : '#e9eaee';
    const wide = 90 + 560 * v.loud;
    c.beginPath();
    c.roundRect(560 - wide / 2, y - 13, wide, 26, 13);
    c.fill();
  });
  c.globalAlpha = 1;
};
/** The whistle as a line, the hiss as posts in front of it. The eye joins the line just as the ear does. */
const kuchibue: Draw = (c, k, t) => {
  fill(c, '#bfe3ee');
  const [left, wide] = [50, W - 100];
  const at = (u: number): [number, number] => [left + u * wide, 375 - 460 * Math.log2(whistleHz(u * ROUND) / 1080)];
  const holes = holeSpans();
  const silent = (u: number) => holes.some(([a, b]) => (u >= a && u < b) || u + 1 < b);
  c.strokeStyle = '#0f1014';
  c.lineWidth = 22;
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  c.beginPath();
  let on = false;
  for (let i = 0; i <= 600; i++) {
    const u = i / 600;
    if (silent(u)) {
      on = false;
      continue;
    }
    const p = at(u);
    if (on) c.lineTo(...p);
    else c.moveTo(...p);
    on = true;
  }
  c.stroke();
  c.globalAlpha = 1 - ease(k);
  for (const [a, b] of [...holes, [0, holes.at(-1)![1] - 1] as const]) {
    const x0 = left + Math.max(0, a) * wide - 9;
    const x1 = left + Math.min(1, b) * wide + 9;
    c.fillStyle = '#d9483b';
    c.beginPath();
    c.roundRect(x0, 60, x1 - x0, H - 120, 10);
    c.fill();
  }
  c.globalAlpha = 1;
  // The bird that whistles
  const u = (t % ROUND) / ROUND;
  const [x, y] = at(u);
  const open = !silent(u) || k < 0.5;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(x, y - 6, 34, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(x - 26, y - 14);
  c.lineTo(x - 66, y - 34);
  c.lineTo(x - 26, y + 14);
  c.fill();
  c.fillStyle = '#ee7a2f';
  c.beginPath();
  c.moveTo(x + 28, y - 16);
  c.lineTo(x + 58, y - (open ? 18 : 6));
  c.lineTo(x + 30, y - 4);
  if (open) {
    c.lineTo(x + 54, y + 6);
    c.lineTo(x + 28, y + 6);
  }
  c.fill();
  c.fillStyle = '#0f1014';
  c.beginPath();
  c.arc(x + 11, y - 16, 5.5, 0, 7);
  c.fill();
};
/** Eight balls, each on a straight road of its own through the middle: where ball `i` is at `t` seconds. */
export const ROAD = { n: 8, r: 262, lap: 4.6 };
export function onRoad(i: number, t: number): [number, number] {
  const a = (i / ROAD.n) * Math.PI;
  const d = ROAD.r * Math.cos((t / ROAD.lap) * Math.PI * 2 - a);
  return [500 + d * Math.cos(a), 375 + d * Math.sin(a)];
}
const korogaru: Draw = (c, k, t) => {
  fill(c, '#1f4a43');
  c.fillStyle = '#2b6157';
  c.beginPath();
  c.arc(500, 375, ROAD.r + 48, 0, 7);
  c.fill();
  c.lineCap = 'round';
  c.globalAlpha = ease(k);
  for (let i = 0; i < ROAD.n; i++) {
    const a = (i / ROAD.n) * Math.PI;
    const [x, y] = [Math.cos(a) * ROAD.r, Math.sin(a) * ROAD.r];
    c.strokeStyle = i === 0 ? '#ffe500' : '#8fc4b4';
    c.lineWidth = i === 0 ? 9 : 5;
    c.beginPath();
    c.moveTo(500 - x, 375 - y);
    c.lineTo(500 + x, 375 + y);
    c.stroke();
  }
  c.globalAlpha = 1;
  for (let i = ROAD.n - 1; i >= 0; i--) {
    const [x, y] = onRoad(i, t);
    c.fillStyle = '#fff6e0';
    c.beginPath();
    c.arc(x, y, 27, 0, 7);
    c.fill();
    if (i) continue;
    c.globalAlpha = ease(k);
    c.fillStyle = '#ffe500';
    c.beginPath();
    c.arc(x, y, 27, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }
};
/** たこ焼き器: a finished picture (worked out by scripts/takoyaki-pan.mts from takoyaki.ts). The knob only turns it round, and shows where the lamp was. */
export const PAN_FILE = 'damashie/takoyaki-pan.jpg';
let pan: HTMLImageElement | null = null;
let waiting: [C, number] | null = null;
const takoyaki: Draw = (c, k) => {
  if (!pan) {
    pan = new Image();
    pan.onload = () => {
      if (waiting) takoyaki(...waiting, 0);
    };
    pan.onerror = () => (pan = null);
    pan.src = joinBase(import.meta.env.BASE_URL, PAN_FILE);
  }
  // Until it is here there is only the dark ground; then it is drawn where the knob stands by now.
  const here = pan.complete && pan.naturalWidth > 0;
  waiting = here ? null : [c, k];
  fill(c, '#0f1014');
  if (!here) return;
  const turn = ease(k) * Math.PI;
  // Turned on its side the sheet is taller than the room: it draws back a little on the way round.
  const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  const s = Math.min(1, W / (W * cos + H * sin), H / (W * sin + H * cos));
  c.save();
  c.translate(W / 2, H / 2);
  c.rotate(turn);
  c.scale(s, s);
  c.drawImage(pan, -W / 2, -H / 2, W, H);
  const lit = Math.min(1, Math.max(0, (k - 0.55) / 0.35));
  if (lit > 0) {
    // The lamp: at the foot of the picture from the start, so after turning it is overhead
    c.globalAlpha = lit;
    c.translate(0, H / 2 - 27);
    c.fillStyle = '#ffe500';
    c.strokeStyle = '#ffe500';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, 11, 0, 7);
    c.fill();
    for (let n = 0; n < 8; n++) {
      const [x, y] = [Math.cos((n * Math.PI) / 4), Math.sin((n * Math.PI) / 4)];
      c.beginPath();
      c.moveTo(x * 17, y * 17);
      c.lineTo(x * 24, y * 24);
      c.stroke();
    }
  }
  c.restore();
};
const iro: Draw = (c, k, t) => {
  fill(c, '#3b3e46');
  const turn = turnAt(ease(k), t);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  RING.forEach(({ x, y }, i) => {
    c.fillStyle = `hsl(${hueAt(i, t).toFixed(1)}, 78%, 62%)`;
    c.beginPath();
    c.arc(500 + x * cos - y * sin, 375 + x * sin + y * cos, 18, 0, 7);
    c.fill();
  });
  c.fillStyle = '#fff';
  c.fillRect(482, 372, 36, 6);
  c.fillRect(497, 357, 6, 36);
};
const mari: Draw = (c, k, t) => {
  const GROUND = '#7a8794';
  fill(c, GROUND);
  if (k > 0) {
    // The plumb line, and the shadow the ball falls on.
    c.globalAlpha = ease(k);
    c.fillStyle = '#ffe500';
    c.fillRect(MARI.x - 2, MARI.top - 70, 4, MARI.bottom - MARI.top + 140);
    c.globalAlpha = 1;
  }
  // At the very start (the still picture) the ball is half way down.
  const at = mariAt(t + MARI.fall * 0.45);
  if (at) {
    const [x, y] = at;
    const { r, stripe } = MARI;
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.clip();
    const run = stripesAt(ease(k), t);
    for (let d = -r; d < r; d += 3) {
      const v = Math.sin(((d - run) / stripe) * Math.PI * 2);
      c.fillStyle = v > 0 ? `rgba(255,244,214,${v.toFixed(3)})` : `rgba(176,24,48,${(-v).toFixed(3)})`;
      c.fillRect(x + d, y - r, 3.4, r * 2);
    }
    // Its edge melts into the ground: the less there is to hold on to, the stronger it is.
    const soft = c.createRadialGradient(x, y, r * 0.35, x, y, r - 1);
    soft.addColorStop(0, 'rgba(122,135,148,0)');
    soft.addColorStop(1, GROUND);
    c.restore();
    c.fillStyle = soft;
    c.beginPath();
    c.arc(x, y, r + 2, 0, 7);
    c.fill();
  }
  c.fillStyle = '#14181a';
  c.fillRect(172, 371, 44, 8);
  c.fillRect(190, 353, 8, 44);
};
const tou: Draw = (c, k, _t, real = 0) => {
  fill(c, '#f4f1ea');
  street(c, TOU.x, FONT);
  // Thin on top, so that what differs shows as two
  if (real) c.globalAlpha = 1 - 0.5 * ease(k);
  street(c, rightAt(k), FONT, real * -0.05);
  c.globalAlpha = 1;
};
export const DRAW: Record<string, Draw> = { genkan, kawaru, kazaguruma, kame, tako: (c, k, _t, real) => tako(c, k, FONT, !!real), tou, mari, kao, iro, takoyaki, tama, kage, ashi, mawaru, kabe, uzu, ugoku, kieru, tooku, rouka, ten, agari, kuchibue, korogaru, kotatsu, ana };
