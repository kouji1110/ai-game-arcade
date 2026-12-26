/*
 * 「ポイ一枚」の絵。ポスターと同じ、水色の水・白い和紙・朱の枠・墨の4色。
 * 金魚の形は logic.js の skin() をそのまま使うので、紙につく跡は、泳いでいたその姿になる。
 */
import { CELL, KINDS, N, R, RIM, rng, skin } from './logic.js';

export const WATER = '#27a5d6';
export const PAPER = '#fcfbf6';
export const RED = '#e2391f';
export const INK = '#1a1a1c';
export const BRUSH = '"PoiBrush","Yuji Syuku","Hiragino Mincho ProN","Noto Serif JP",serif';

export function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/* ---- むら（紙の繊維、ちぎれた縁、水の光） ---- */
/** くり返してもつながる、なめらかなむら。 */
function field(seed, cells) {
  const r = rng(seed);
  const g = new Float32Array(cells * cells * 2);
  for (let i = 0; i < cells * cells; i++) {
    const a = r() * Math.PI * 2;
    g[i * 2] = Math.cos(a);
    g[i * 2 + 1] = Math.sin(a);
  }
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const at = (ix, iy, dx, dy) => {
      const k = ((((iy % cells) + cells) % cells) * cells + (((ix % cells) + cells) % cells)) * 2;
      return g[k] * dx + g[k + 1] * dy;
    };
    const u = fade(fx);
    const v = fade(fy);
    const a = at(x0, y0, fx, fy) * (1 - u) + at(x0 + 1, y0, fx - 1, fy) * u;
    const b = at(x0, y0 + 1, fx, fy - 1) * (1 - u) + at(x0 + 1, y0 + 1, fx - 1, fy - 1) * u;
    return a * (1 - v) + b * v;
  };
}
function layers(seed, cells, oct) {
  const f = Array.from({ length: oct }, (_, i) => field(seed + i * 17, cells * 2 ** i));
  return (x, y) => f.reduce((s, q, i) => s + q(x * 2 ** i, y * 2 ** i) / 2 ** i, 0);
}

/** 水の底にゆれる光の網。24枚で、ひとまわりする。 */
const TILE = 360;
const FRAMES = 24;
let nets = null;
function* spin() {
  const a = field(12, 8);
  const b = field(47, 8);
  const A = new Float32Array(TILE * TILE);
  const B = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const u = (x / TILE) * 8;
      const v = (y / TILE) * 8;
      A[y * TILE + x] = a(u, v);
      B[y * TILE + x] = b(u, v);
    }
    if (y % 60 === 59) yield;
  }
  const list = [];
  for (let k = 0; k < FRAMES; k++) {
    const c = canvasOf(TILE, TILE);
    const p = c.getContext('2d');
    const im = p.createImageData(TILE, TILE);
    const t = (k / FRAMES) * Math.PI * 2;
    // 2つのむらを混ぜる割合だけを変える。網は、ほどけては、むすばれる
    const s = 0.8 + 0.22 * Math.sin(t);
    const q = 0.55 * Math.cos(t);
    for (let i = 0; i < A.length; i++) {
      const v = 1 - Math.abs(A[i] * s + B[i] * q) * 11;
      im.data[i * 4] = 190;
      im.data[i * 4 + 1] = 238;
      im.data[i * 4 + 2] = 255;
      im.data[i * 4 + 3] = v > 0 ? Math.min(1, v * v * 1.25 + v * 0.18) * 215 : 0;
    }
    p.putImageData(im, 0, 0);
    list.push(c);
    yield;
  }
  nets = list;
}
/** 水の面。光の網を、2枚重ねてゆっくり替える。 */
export function water(c, w, h, s, clock, alpha = 0.85) {
  const list = nets ?? done(() => nets);
  const k = (clock * 3.4) % FRAMES;
  const i = Math.floor(k);
  const f = k - i;
  const m = (s * 330) / TILE;
  c.save();
  for (const [n, a] of [[i, 1 - f], [(i + 1) % FRAMES, f]]) {
    if (a < 0.02) continue;
    const pat = c.createPattern(list[n], 'repeat');
    pat.setTransform(new DOMMatrix([m, 0, 0, m, Math.sin(clock * 0.11) * 26 * s, clock * 3 * s]));
    c.globalAlpha = a * alpha;
    c.fillStyle = pat;
    c.fillRect(0, 0, w, h);
  }
  c.restore();
}
/** 画面いっぱいの水は、粗い絵を1秒に15回だけかき直して、引きのばす（遅い機械のため）。 */
export function newWater() {
  const SHARP = 1.5; // 長さ1あたりの点
  let q = null;
  let at = -1;
  return (w, h, clock) => {
    const cw = Math.ceil(w * SHARP);
    const ch = Math.ceil(h * SHARP);
    if (!q || q.width !== cw || q.height !== ch) {
      q = canvasOf(cw, ch);
      at = -1;
    }
    if (at < 0 || clock - at > 0.066 || clock < at) {
      at = clock;
      const c = q.getContext('2d');
      c.fillStyle = WATER;
      c.fillRect(0, 0, cw, ch);
      water(c, cw, ch, SHARP, clock);
    }
    return q;
  };
}

/* ---- 紙 ---- */
export const P = 440; // 紙の絵の大きさ（1辺）
const PER = P / (2 * R);
let grain = null;
/** 繊維の濃さと、縁のちぎれ方。紙が替わっても同じものを使う。 */
function* weave() {
  const a = layers(21, 16, 3);
  const e1 = layers(5, 16, 3);
  const e2 = layers(11, 16, 3);
  const e3 = layers(43, 16, 3);
  const e4 = layers(57, 16, 3);
  const [line, hx, hy, wx, wy] = Array.from({ length: 5 }, () => new Float32Array(P * P));
  for (let y = 0; y < P; y++) {
    for (let x = 0; x < P; x++) {
      const i = y * P + x;
      const u = x / PER;
      const v = y / PER;
      line[i] = Math.max(0, a(u * 0.046, v * 0.4) * 1.5 - 0.06);
      const X = u / CELL - 0.5;
      const Y = v / CELL - 0.5;
      hx[i] = X + e1(u * 0.23, v * 0.23) * 1.9;
      hy[i] = Y + e2(u * 0.23, v * 0.23) * 1.9;
      wx[i] = X + e3(u * 0.12, v * 0.2) * 5.5;
      wy[i] = Y + e4(u * 0.12, v * 0.2) * 5.5;
    }
    if (y % 12 === 11) yield;
  }
  grain = { line, hx, hy, wx, wy };
}
/** 版のかすれ。跡から抜く。 */
let worn = null;
function* rub() {
  const c = canvasOf(P, P);
  const p = c.getContext('2d');
  const im = p.createImageData(P, P);
  const f = layers(77, 40, 3);
  for (let y = 0; y < P; y++) {
    for (let x = 0; x < P; x++) {
      const v = f((x / P) * 9, (y / P) * 40);
      const w = f((x / P) * 22 + 5, (y / P) * 22);
      im.data[(y * P + x) * 4 + 3] = Math.max(0, Math.min(1, v * 1.7 - 0.16 + Math.max(0, w - 0.32) * 2)) * 200;
    }
    if (y % 30 === 29) yield;
  }
  p.putImageData(im, 0, 0);
  worn = c;
}
/* 用意は、はじめの画面のあいだに少しずつ。間に合わなければ、その場で終わらせる */
const jobs = [spin(), weave(), rub()];
/** 少しだけ進める。終わったら false */
export function prepare(ms = 6) {
  const t = performance.now();
  while (jobs.length && performance.now() - t < ms) if (jobs[0].next().done) jobs.shift();
  return jobs.length > 0;
}
function done(get) {
  while (jobs.length && !get()) if (jobs[0].next().done) jobs.shift();
  return get();
}

function sample(a, x, y) {
  const x0 = x | 0;
  const y0 = y | 0;
  if (x < 0 || y < 0 || x0 >= N - 1 || y0 >= N - 1) return 0;
  const fx = x - x0;
  const fy = y - y0;
  const i = y0 * N + x0;
  return (a[i] * (1 - fx) + a[i + 1] * fx) * (1 - fy) + (a[i + N] * (1 - fx) + a[i + N + 1] * fx) * fy;
}
/** 1枚の紙の絵。ぬれ・穴（計算どおり）と、金魚の跡。 */
/** 紙ごとの、かわいた色とぬれた色 [赤, 緑, 青]、それと、刷ってあるもの（0〜1 のこさ）。 */
const LOOK = {
  washi: { dry: [254, 252, 246], wet: [158, 199, 216] },
  shinbun: { dry: [238, 233, 220], wet: [146, 176, 184], ink: news },
  monaka: { dry: [235, 196, 128], wet: [160, 106, 58], ink: wafer },
  mushi: { dry: [246, 232, 190], wet: [158, 188, 190] },
  tissue: { dry: [255, 205, 212], wet: [168, 170, 206], ink: emboss },
};
const inks = new Map();
/** 1度だけかいて、こさの表にする。 */
function inkOf(kind) {
  const paint = LOOK[kind].ink;
  if (!paint) return null;
  if (!inks.has(kind)) {
    const q = canvasOf(P, P);
    const c = q.getContext('2d', { willReadFrequently: true });
    paint(c);
    const { data } = c.getImageData(0, 0, P, P);
    inks.set(kind, Uint8Array.from({ length: P * P }, (_, i) => data[i * 4 + 3]));
  }
  return inks.get(kind);
}
/** となり町日報の、きのうの分。たて書きで。 */
function news(c) {
  c.fillStyle = 'rgba(0,0,0,0.72)';
  const column = (text, x, y, size, bottom) => {
    c.font = `${size > 20 ? 800 : 500} ${size}px "Hiragino Mincho ProN","Noto Serif JP",serif`;
    c.textAlign = 'center';
    for (let i = 0, v = y; v < bottom; i++, v += size * 1.08) c.fillText(text[i % text.length], x, v);
  };
  column('右の長ぐつ見つかる', 330, 62, 40, 400);
  column('左はまだ', 276, 80, 27, 180);
  const body = '町内をひと回りした右の長ぐつは水たまりのそばで見つかった持ち主は左をはいたまま待っているという';
  for (let k = 0; k < 24; k++) {
    const x = 432 - k * 17;
    if (x > 300 && x < 356) continue;
    if (x > 258 && x < 294) column(body.slice(k), x, 210, 11, 440);
    else for (const [a, b] of [[10, 140], [156, 290], [306, 440]]) column(body.slice((k * 7) % 30), x, a + 8, 11, b);
  }
  c.fillRect(0, 146, 256, 1.5);
  c.fillRect(0, 296, 256, 1.5);
}
/** ティッシュの、押したもよう。小さい点のならび。 */
function emboss(c) {
  c.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = 0, k = 0; y < P; y += 15, k++)
    for (let x = (k % 2) * 8; x < P; x += 16) {
      if ((Math.floor(x / 64) + Math.floor(y / 60)) % 2) continue;
      c.beginPath();
      c.arc(x, y, 2.6, 0, 7);
      c.fill();
    }
  // 箱に入っていたときの折り目
  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.fillRect(0, P * 0.34, P, 3);
  c.fillRect(0, P * 0.67, P, 3);
  c.fillRect(P * 0.5, 0, 3, P);
}
/** もなかの皮。焼き型のます目と、まるい花。 */
function wafer(c) {
  c.strokeStyle = 'rgba(0,0,0,0.42)';
  c.lineWidth = 5;
  for (let i = -P; i < P * 2; i += 44) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i + P, P);
    c.moveTo(i, P);
    c.lineTo(i + P, 0);
    c.stroke();
  }
  c.save();
  c.translate(P / 2, P / 2);
  c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  c.arc(0, 0, 92, 0, 7);
  c.fill();
  c.globalCompositeOperation = 'source-over';
  c.lineWidth = 7;
  c.beginPath();
  c.arc(0, 0, 92, 0, 7);
  c.stroke();
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4);
    c.beginPath();
    c.ellipse(0, -48, 17, 32, 0, 0, 7);
    c.stroke();
  }
  c.restore();
}

export function newSheet(paper) {
  const look = LOOK[paper.kind];
  const ink = inkOf(paper.kind);
  const [dr, dg, db] = look.dry;
  const [wr, wg, wb] = look.wet;
  let soft = 0; // かいたときの、ふやけぐあい
  const base = canvasOf(P, P);
  const bc = base.getContext('2d', { willReadFrequently: true });
  const im = bc.createImageData(P, P);
  const prints = canvasOf(P, P);
  const off = new Uint8Array(N * N);
  const marks = canvasOf(P, P);
  const full = canvasOf(P, P);
  const shade = canvasOf(P, P);
  let row = 0;
  const bake = (from, to) => {
    const g = grain ?? done(() => grain);
    const d = im.data;
    for (let y = from; y < to; y++) {
      const v = (y + 0.5) / PER - R;
      for (let x = 0; x < P; x++) {
        const i = y * P + x;
        const o = i * 4;
        const u = (x + 0.5) / PER - R;
        if (u * u + v * v > (R + 2) * (R + 2)) {
          d[o + 3] = 0;
          continue;
        }
        const h = sample(paper.hole, g.hx[i], g.hy[i]);
        if (h > 0.52) {
          d[o + 3] = 0;
          continue;
        }
        const w = sample(paper.wet, g.wx[i], g.wy[i]);
        const l = g.line[i];
        // かわいた紙。まっ白に近く
        // もなかは、ふやけるほど色がこくなる
        const k0 = 1 - soft * 0.95;
        const dark = (1 - (ink ? ink[i] / 255 : 0) * (ink && paper.kind === 'monaka' ? 0.42 : 0.62)) * k0;
        let r = (dr - l * 58) * dark;
        let gg = (dg - l * 52) * dark;
        let b = (db - l * 44) * dark;
        let a = 255;
        // 上の1枚がはがれた所は、もようのないクリーム色。さかい目は、めくれた紙の白いふち
        const u1 = paper.bare ? sample(paper.bare, g.hx[i], g.hy[i]) : 0;
        if (u1 > 0.5) {
          // かわいているので、水色にはしない（ぬれた所と見まちがえる）
          r = 255 - l * 40;
          gg = 252 - l * 38;
          b = 232 - l * 34;
          a = 240;
        }
        const m = Math.max(0, Math.min(1, (w - 0.035) * 22));
        if (m > 0) {
          // ぬれた紙は弱い。ひと目でかわいた所と見分けられる、くすんだ水色（穴の水色より灰色）
          const deep = Math.min(1, Math.max(0, w - 0.3) * 1.5);
          const t = ink ? 0.72 + dark * 0.28 : 1;
          r += ((wr - deep * 22 + l * 34) * t - r) * m;
          gg += ((wg - deep * 14 + l * 20) * t - gg) * m;
          b += ((wb - deep * 6 + l * 12) * t - b) * m;
          a -= (34 + deep * 22 - l * 40) * m;
          // 水の先は、輪じみ
          if (w < 0.17) {
            const k = 1 - Math.abs(w - 0.09) / 0.08;
            if (k > 0) {
              r -= 74 * k;
              gg -= 44 * k;
              b -= 22 * k;
              a = Math.min(255, a + 50 * k);
            }
          }
        }
        if (u1 > 0.06 && u1 < 0.94) {
          const k = 1 - Math.abs(u1 - 0.5) / 0.44;
          const t = u1 < 0.5 ? 255 : 118; // 外は白いふち、内はその影
          r += (t - r) * k;
          gg += (t - gg) * k;
          b += (t + (u1 < 0.5 ? 0 : 30) - b) * k;
          a += (255 - a) * k;
        }
        if (h > 0.06) {
          // やぶれ目の、毛ばだち
          const k = Math.min(1, (h - 0.06) * 5);
          r += (226 - r) * k;
          gg += (242 - gg) * k;
          b += (247 - b) * k;
          a += (200 - a) * k;
        }
        d[o] = r;
        d[o + 1] = gg;
        d[o + 2] = b;
        d[o + 3] = a;
      }
    }
  };
  const join = () => {
    bc.putImageData(im, 0, 0);
    // 穴だけを抜いた、すけない形
    const q = shade.getContext('2d');
    q.globalCompositeOperation = 'copy';
    q.drawImage(base, 0, 0);
    q.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 4; i++) q.drawImage(shade, 0, 0);
    // はがれた所の跡は、上の1枚といっしょになくなる
    if (paper.bare) {
      const one = prints.getContext('2d');
      const s = P / N;
      paper.bare.forEach((b, i) => {
        if (!b || off[i]) return;
        off[i] = 1;
        one.clearRect((i % N) * s - 1, Math.floor(i / N) * s - 1, s + 2, s + 2);
      });
    }
    const k = marks.getContext('2d');
    k.globalCompositeOperation = 'copy';
    k.drawImage(prints, 0, 0);
    k.globalCompositeOperation = 'destination-in';
    k.drawImage(shade, 0, 0);
    const c = full.getContext('2d');
    c.globalCompositeOperation = 'copy';
    c.drawImage(base, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.9;
    c.drawImage(marks, 0, 0);
    c.globalAlpha = 1;
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = '#0a4a6e';
    q.fillRect(0, 0, P, P);
  };
  const all = () => {
    soft = paper.soft;
    bake(0, P);
    join();
    row = 0;
  };
  all();
  return {
    full,
    shade,
    prints,
    all,
    /** 1コマに少しずつ、かき直す。 */
    tick() {
      if (!paper.moving && !row && paper.soft - soft < 0.012) return;
      if (!row) soft = paper.soft;
      const to = Math.min(P, row + 56);
      bake(row, to);
      row = to;
      if (row < P) return;
      row = 0;
      join();
    },
    /** 金魚の跡を、魚拓のように1色で押す。x,y は紙のまんなかから。 */
    print(f, x, y, color = SUMI) {
      const one = canvasOf(P, P);
      const c = one.getContext('2d');
      c.translate(P / 2, P / 2);
      c.scale(PER, PER);
      rubbing(c, { ...f, x, y }, color);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'destination-out';
      c.drawImage(worn ?? done(() => worn), ((f.look % 97) / 97 - 0.5) * 60, ((f.look % 53) / 53 - 0.5) * 60, P * 1.2, P * 1.2);
      prints.getContext('2d').drawImage(one, 0, 0);
    },
  };
}
/** こども向けの跡は、色ちがいの1色ずつ。 */
export const STAMP = { koaka: '#e8604a', sarasa: '#f08a78', ryukin: '#f5924e', demekin: '#5a6274', kin: '#efb93a' };
/** 魚拓: 墨1色。うろことひれのすじは、墨のつかなかった所。目は白いまま。 */
export const SUMI = '#33424f';
function rubbing(c, f, color) {
  const s = skin(f);
  const k = KINDS[f.kind];
  c.fillStyle = color;
  c.beginPath();
  trace(c, s.body);
  c.fill();
  c.globalAlpha = 0.72;
  for (const q of [s.tail, ...s.fins]) {
    c.beginPath();
    trace(c, q);
    c.fill();
  }
  c.globalAlpha = 1;
  if (k.eyes)
    for (const e of s.eyes) {
      c.beginPath();
      c.arc(e.x, e.y, e.r, 0, 7);
      c.fill();
    }
  c.globalCompositeOperation = 'destination-out';
  c.lineCap = 'round';
  const cut = (pts, w) => {
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(...pts[0]);
    c.quadraticCurveTo(...pts[1], ...pts[2]);
    c.stroke();
  };
  for (const v of [-0.8, -0.55, -0.3, 0.3, 0.55, 0.8]) cut([s.ray(0.05, v * 0.2), s.ray(0.45, v * 0.72), s.ray(0.9, v * 0.96)], 1.5);
  for (let i = 0; i < 6; i++) {
    const u = 0.36 + i * 0.09;
    for (const v of i % 2 ? [-0.5, 0, 0.5] : [-0.25, 0.25, -0.72, 0.72]) {
      const z = 1 - Math.max(0, u - 0.5) * 1.3;
      cut([s.put(u, (v - 0.2) * z), s.put(u + 0.08, v * z), s.put(u, (v + 0.2) * z)], 1.3);
    }
  }
  for (const q of [-1, 1]) cut([s.put(0.3, q), s.put(0.34, q * 0.6), s.put(0.29, q * 0.25)], 1.8);
  for (const e of s.eyes) {
    c.beginPath();
    c.arc(e.x, e.y, e.r * (k.eyes ? 0.62 : 1.15), 0, 7);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}

/* ---- 金魚 ---- */
const TONES = {
  koaka: { body: '#e2391f', dark: '#a81d0d', tail: '#ee6a4c', ray: '#c42c15', cut: '#fff1e4' },
  sarasa: { body: '#fdf7ea', dark: '#d8c6b0', tail: '#fdf7ea', ray: '#e2705a', cut: '#ffffff', patch: '#e2391f' },
  ryukin: { body: '#f05a22', dark: '#b5330d', tail: '#ff9a5e', ray: '#d8491a', cut: '#fff3e0', patch: '#fdf7ea' },
  demekin: { body: '#1f2026', dark: '#050507', tail: '#3c4150', ray: '#15161b', cut: '#8d97ad' },
  kin: { body: '#f4b51d', dark: '#b87a05', tail: '#ffd564', ray: '#d6940c', cut: '#fffbe6' },
};
const trace = (c, pts) => {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
};
/** 形だけ（影や、ふちどりに使う）。 */
export function outline(c, s) {
  c.beginPath();
  trace(c, s.body);
  trace(c, s.tail);
  s.fins.forEach((p) => trace(c, p));
}
export function fish(c, f, { s = skin(f) } = {}) {
  const t = TONES[f.kind];
  const k = KINDS[f.kind];
  const line = (pts, w, color, alpha = 1) => {
    c.globalAlpha = alpha;
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 3) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    else for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
    c.stroke();
    c.globalAlpha = 1;
  };
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // 尾: すけた2枚のひれに、すじ
  c.fillStyle = t.tail;
  c.globalAlpha = 0.94;
  c.beginPath();
  trace(c, s.tail);
  c.fill();
  c.globalAlpha = 1;
  const rays = k.lobes > 2 ? [-0.86, -0.64, -0.42, -0.2, 0.2, 0.42, 0.64, 0.86] : [-0.78, -0.52, -0.26, 0.26, 0.52, 0.78];
  for (const v of rays) line([s.ray(0.02, v * 0.16), s.ray(0.45, v * 0.72), s.ray(0.66 + Math.abs(v) * 0.24, v * 0.94)], 0.9, t.ray, 0.7);
  if (t.patch && f.kind === 'sarasa') {
    c.save();
    c.beginPath();
    trace(c, s.tail);
    c.clip();
    c.fillStyle = t.patch;
    c.globalAlpha = 0.85;
    const [x, y] = s.ray(1, f.look % 2 ? 0.8 : -0.8);
    c.beginPath();
    c.arc(x, y, s.fat * 1.05, 0, 7);
    c.fill();
    c.restore();
  }
  // 胸びれ
  for (const p of s.fins) {
    c.fillStyle = f.kind === 'sarasa' ? '#ffe3d6' : t.tail;
    c.globalAlpha = 0.92;
    c.beginPath();
    trace(c, p);
    c.fill();
  }
  c.globalAlpha = 1;
  // 出目金の目の玉
  if (k.eyes)
    for (const e of s.eyes) {
      c.fillStyle = t.body;
      c.beginPath();
      c.arc(e.x, e.y, e.r, 0, 7);
      c.fill();
    }
  // 胴
  c.fillStyle = t.body;
  c.beginPath();
  trace(c, s.body);
  c.fill();
  c.save();
  c.beginPath();
  trace(c, s.body);
  c.clip();
  if (t.patch) {
    c.fillStyle = t.patch;
    const r = rng(f.look + 3);
    const spots = f.kind === 'sarasa' ? [[0.1, 0, 0.72], [0.45, (r() - 0.5) * 1.1, 0.62], [0.78, (r() - 0.5) * 0.7, 0.5]] : [[0.32, r() < 0.5 ? -0.95 : 0.95, 0.62], [0.72, (r() - 0.5) * 1.6, 0.42]];
    for (const [u, v, q] of spots) {
      const [x, y] = s.put(u + (r() - 0.5) * 0.12, v);
      c.beginPath();
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * 6.283;
        const d = s.fat * q * (0.85 + 0.22 * Math.sin(a * 3 + f.look));
        c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      c.fill();
    }
  }
  // 片側だけ、版をずらして影
  c.fillStyle = t.dark;
  c.globalAlpha = f.kind === 'sarasa' ? 0.4 : 0.36;
  c.beginPath();
  c.moveTo(...s.put(0.02, 0.62));
  for (let u = 0.1; u <= 1.01; u += 0.1) c.lineTo(...s.put(u, 0.42 + 0.12 * Math.sin(u * 3)));
  for (let u = 1; u >= 0; u -= 0.1) c.lineTo(...s.put(u, 1.3));
  c.fill();
  c.globalAlpha = 1;
  // うろこ: 彫りあとの弧を、互いちがいに
  const cols = k.len > 90 ? 6 : 5;
  for (let i = 0; i < cols; i++) {
    const u = 0.36 + (i / cols) * 0.52;
    for (const v of i % 2 ? [-0.5, 0, 0.5] : [-0.25, 0.25, -0.72, 0.72]) {
      const taper = 1 - Math.max(0, u - 0.5) * 1.3;
      line([s.put(u, (v - 0.2) * taper), s.put(u + 0.075, v * taper), s.put(u, (v + 0.2) * taper)], 0.8, t.cut, f.kind === 'sarasa' ? 0 : 0.5);
    }
  }
  if (f.kind === 'sarasa')
    for (let i = 0; i < 4; i++) {
      const u = 0.4 + i * 0.12;
      for (const v of i % 2 ? [-0.4, 0.1, 0.5] : [-0.15, 0.35]) line([s.put(u, v - 0.18), s.put(u + 0.07, v), s.put(u, v + 0.18)], 0.7, '#b9624c', 0.45);
    }
  c.restore();
  // えら
  for (const q of [-1, 1]) line([s.put(0.3, q * 0.95), s.put(0.335, q * 0.62), s.put(0.29, q * 0.3)], 1.1, f.kind === 'sarasa' ? '#c98a78' : t.cut, 0.85);
  // 背のひと彫り
  line([s.put(0.36, -0.04), s.put(0.6, -0.1), s.put(0.9, 0)], 1.3, f.kind === 'sarasa' ? '#e2705a' : t.cut, 0.75);
  // 目
  for (const e of s.eyes) {
    c.fillStyle = k.eyes ? '#5a6274' : '#fffdf4';
    c.beginPath();
    c.arc(e.x, e.y, k.eyes ? e.r * 0.66 : e.r * 1.25, 0, 7);
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.arc(e.x, e.y, k.eyes ? e.r * 0.42 : e.r * 0.8, 0, 7);
    c.fill();
    if (!k.eyes) continue;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(e.x - e.r * 0.16, e.y - e.r * 0.18, e.r * 0.14, 0, 7);
    c.fill();
  }
  c.restore();
}

/* ---- ポイ ---- */
/** 柄。紙の下から、右下へ。 */
function handle(c, a = 1.02) {
  c.save();
  c.rotate(a);
  c.fillStyle = '#a81d0d';
  c.beginPath();
  c.roundRect(R + 5, -9.5, 116, 21, 9);
  c.fill();
  c.fillStyle = RED;
  c.beginPath();
  c.moveTo(R + 2, -15);
  c.quadraticCurveTo(R + 16, -9.5, R + 30, -9.5);
  c.lineTo(R + 112, -8);
  c.quadraticCurveTo(R + 120, 0, R + 112, 8);
  c.lineTo(R + 30, 9.5);
  c.quadraticCurveTo(R + 16, 9.5, R + 2, 15);
  c.fill();
  c.strokeStyle = '#ff8a6c';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(R + 26, -4.5);
  c.lineTo(R + 106, -3.5);
  c.stroke();
  c.restore();
}
function hoop(c) {
  c.lineWidth = RIM + 2;
  c.strokeStyle = '#a81d0d';
  c.beginPath();
  c.arc(1.4, 2.4, R + RIM / 2, 0, 7);
  c.stroke();
  c.lineWidth = RIM;
  c.strokeStyle = RED;
  c.beginPath();
  c.arc(0, 0, R + RIM / 2, 0, 7);
  c.stroke();
  c.lineWidth = 1.8;
  c.strokeStyle = '#ff8a6c';
  c.beginPath();
  c.arc(0, 0, R + RIM * 0.72, 2.7, 4.9);
  c.stroke();
}
/** 舟の底に落ちる影。lift が大きいほど、はなれる。 */
export function poiShade(c, sheet, x, y, lift, grip = true) {
  const d = 9 + lift * 15;
  c.save();
  c.translate(x + d * 0.7, y + d);
  c.globalAlpha = 0.34 - lift * 0.08;
  c.drawImage(sheet.shade, -R, -R, 2 * R, 2 * R);
  c.strokeStyle = '#0a4a6e';
  c.lineWidth = RIM;
  c.beginPath();
  c.arc(0, 0, R + RIM / 2, 0, 7);
  c.stroke();
  if (grip) {
    c.rotate(1.02);
    c.fillStyle = '#0a4a6e';
    c.fillRect(R + 8, -9, 110, 18);
  }
  c.restore();
}
export function poi(c, sheet, x, y, lift, { grip = true, net = null, w = 0, h = 0 } = {}) {
  c.save();
  c.translate(x, y);
  const s = 1 + lift * 0.055;
  c.scale(s, s);
  c.translate(0, -lift * 7);
  if (grip) handle(c);
  c.drawImage(sheet.full, -R, -R, 2 * R, 2 * R);
  if (net && lift < 0.95) {
    // 水の中にあるあいだは、水の光が紙の上にもゆれる
    c.save();
    c.beginPath();
    c.arc(0, 0, R, 0, 7);
    c.clip();
    c.globalAlpha = 0.17 * (1 - lift);
    c.drawImage(net, -x, -y, w, h);
    c.restore();
  }
  hoop(c);
  c.restore();
}

/** 枠に貼った紙の札。いま、はなすとどうなるか: 「2匹」か、「やぶれる」。 */
export function tag(c, x, y, n, bad, beat) {
  const text = bad ? 'やぶれる' : `${n}匹`;
  const w = bad ? 92 : 52;
  c.save();
  c.translate(x, y - R - 13);
  c.rotate(-0.04 + beat * (bad ? 0.035 : 0));
  const slip = () => {
    // 手でちぎった紙。角ばった、まっすぐでない形
    c.beginPath();
    c.moveTo(-w / 2, -14);
    c.lineTo(-w * 0.1, -16);
    c.lineTo(w / 2 + 2, -13.5);
    c.lineTo(w / 2 - 1.5, 1);
    c.lineTo(w / 2 + 1, 15);
    c.lineTo(w * 0.12, 13.5);
    c.lineTo(-w / 2 - 2, 15.5);
    c.lineTo(-w / 2 + 1.5, 2);
    c.closePath();
  };
  c.save();
  c.translate(2, 4);
  c.fillStyle = 'rgba(10,54,84,0.3)';
  slip();
  c.fill();
  c.restore();
  c.fillStyle = bad ? RED : PAPER;
  slip();
  c.fill();
  c.fillStyle = bad ? PAPER : INK;
  c.font = `400 ${bad ? 21 : 24}px ${BRUSH}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 1);
  c.restore();
}
/** 手本の矢印。a から b へ。 */
export function arrow(c, a, b) {
  const t = Math.atan2(b.y - a.y, b.x - a.x);
  const d = Math.max(30, Math.hypot(b.x - a.x, b.y - a.y) - 6);
  c.save();
  c.translate(a.x, a.y);
  c.rotate(t);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [w, color] of [[11, INK], [6, PAPER]]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(18, 0);
    c.lineTo(d, 0);
    c.moveTo(d - 17, -14);
    c.lineTo(d, 0);
    c.lineTo(d - 17, 14);
    c.stroke();
  }
  c.restore();
}
/** ぬれた所にいる金魚の下に、ぎざぎざの裂け目。 */
export function burst(c, f, grow = 1) {
  const k = KINDS[f.kind];
  const a = k.len * f.size * 0.62 * grow;
  const b = (k.fan * 0.75 + 14) * f.size * grow;
  c.save();
  c.translate(f.x - Math.cos(f.a) * k.len * 0.08, f.y - Math.sin(f.a) * k.len * 0.08);
  c.rotate(f.a);
  c.beginPath();
  const n = 22;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const q = i % 2 ? 0.8 : 1.06 + ((i * 7 + f.look) % 5) * 0.045;
    c.lineTo(Math.cos(t) * a * q, Math.sin(t) * b * q);
  }
  c.closePath();
  c.fillStyle = RED;
  c.fill();
  c.restore();
}
/** みしっ: 金魚の下から走る、ひび。u: 0〜1 */
export function cracks(c, f, u) {
  const r = rng(f.look + 11);
  c.save();
  c.strokeStyle = INK;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {
    let a = (i / 9) * 6.283 + r() * 0.5;
    let x = f.x + Math.cos(a) * 9;
    let y = f.y + Math.sin(a) * 9;
    c.beginPath();
    c.moveTo(x, y);
    const n = Math.ceil(7 * Math.min(1, u * 1.3));
    for (let k = 0; k < n; k++) {
      a += (r() - 0.5) * 1.5;
      const d = 5 + r() * 6;
      x += Math.cos(a) * d;
      y += Math.sin(a) * d;
      c.lineTo(x, y);
    }
    c.lineWidth = 1 + (i % 3) * 0.7;
    c.stroke();
  }
  c.restore();
}

/* ---- おわん ---- */
export function bowl(c, x, y, r, got, clock) {
  c.save();
  c.translate(x, y);
  c.fillStyle = 'rgba(10,74,110,0.3)';
  c.beginPath();
  c.arc(r * 0.12, r * 0.18, r * 1.06, 0, 7);
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(0, 0, r * 1.06, 0, 7);
  c.fill();
  c.fillStyle = '#b3260f';
  c.beginPath();
  c.arc(0, 0, r * 0.95, 0, 7);
  c.fill();
  c.fillStyle = '#7fcbe8';
  c.beginPath();
  c.arc(0, 0, r * 0.84, 0, 7);
  c.fill();
  c.beginPath();
  c.arc(0, 0, r * 0.84, 0, 7);
  c.clip();
  got.slice(-12).forEach((q, i) => {
    const a = clock * (0.5 + (i % 3) * 0.16) * (i % 2 ? 1 : -1) + i * 2.4;
    const d = r * (0.24 + (i % 4) * 0.13);
    c.save();
    c.translate(Math.cos(a) * d, Math.sin(a) * d);
    const k = r / 100;
    c.scale(k, k);
    fish(c, { kind: q.kind, size: 0.95, x: 0, y: 0, a: a + (i % 2 ? 1.57 : -1.57), wag: 0.16, bend: i % 2 ? 0.2 : -0.2, phase: clock * 7 + i, look: q.look ?? i });
    c.restore();
  });
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = r * 0.05;
  c.beginPath();
  c.arc(0, 0, r * 0.72, 3.6, 4.5);
  c.stroke();
  c.restore();
}
