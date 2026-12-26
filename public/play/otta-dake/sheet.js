/*
 * 紙1枚。ひらいた紙を1度だけ裏のキャンバスにかき（字・罫線・絵ぜんぶ）、画面には、見えている所を切ってならべる。
 * よこ書きなら 横の目盛り = 字、縦の目盛り = 行。たて書き（tate）では、横の目盛り = 右からの行、縦の目盛り = 字。
 */
import { BLANK } from './logic.js';

const INK = '#1f2a28';
const RED = '#e2543a';
const BACK = '#c8391f';
const HAND = "'Klee', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
const PRINT = "'Kaku', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
// 字の大きさ（1字の目盛りに対して）と、行の高さ・ふちの幅
const LOOK = {
  memo: { paper: '#fffef8', font: `600 {s}px ${HAND}`, line: 1.42, mx: 0.9, my: 0.75 },
  note: { paper: '#fff1c9', font: `600 {s}px ${HAND}`, line: 1.4, mx: 0.9, my: 0.7 },
  letter: { paper: '#fffdf6', font: `600 {s}px ${HAND}`, line: 1.5, mx: 0.85, my: 0.85 },
  sign: { paper: '#ffffff', font: `900 {s}px ${PRINT}`, line: 1.5, mx: 0.8, my: 0.8, size: 0.9 },
  grid: { paper: '#f7fbf4', font: `600 {s}px ${HAND}`, line: 1.35, mx: 1, my: 0.8, size: 0.84 },
  sea: { paper: '#fffdf6', font: `600 {s}px ${HAND}`, line: 1.5, mx: 0.8, my: 0.45, pic: 5.2, size: 0.86 },
  calendar: { paper: '#ffffff', font: `900 {s}px ${PRINT}`, line: 1.12, mx: 0.35, my: 0.35, size: 0.46 },
  kuji: { paper: '#fffdf6', font: `600 {s}px ${HAND}`, line: 1.35, mx: 0.95, my: 1 },
  masu: { paper: '#fffef8', font: `600 {s}px ${HAND}`, line: 1, mx: 0.8, my: 0.8, size: 0.78 },
  nenga: { paper: '#fffef8', font: `600 {s}px ${HAND}`, line: 1.4, mx: 1, my: 0.9 },
  map: { paper: '#cfe3b4', font: `900 {s}px ${PRINT}`, line: 1, mx: 0.35, my: 0.35 },
};
export const looks = Object.keys(LOOK);
const SMALL = /[ぁぃぅぇぉっゃゅょァィゥェォッャュョ、。]/;

export function sheetOf(stage) {
  const look = LOOK[stage.look];
  const rows = stage.cells.length;
  const cols = stage.cells[0].length;
  const tate = !!stage.tate;
  const unit = (axis, i, size) => ({ axis, i, size });
  const edge = (size) => ({ axis: null, i: -1, size });
  const c = Array.from({ length: cols }, (_, i) => unit('cols', i, tate ? 1.08 : 1));
  const r = Array.from({ length: rows }, (_, i) => unit('rows', i, tate ? 1.55 : look.line));
  const X = [edge(look.mx), ...(tate ? r.reverse() : c), edge(look.mx)];
  // 絵のある紙は、上のふちが絵の高さまでひろい
  const Y = [edge(look.my + (look.pic ?? 0)), ...(tate ? c : r), edge(look.my)];
  const sum = (a) => a.reduce((n, u) => n + u.size, 0);
  return { stage, look, tate, X, Y, w: sum(X), h: sum(Y), pic: null, k: 0 };
}

/** ひらいた紙を、1目盛り k px でかく */
export function print(sheet, k) {
  if (sheet.k === k && sheet.pic) return;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(sheet.w * k);
  cv.height = Math.ceil(sheet.h * k);
  const p = cv.getContext('2d');
  sheet.pic = cv;
  sheet.k = k;
  const at = (units) => {
    let x = 0;
    return units.map((u) => ((x += u.size), x - u.size));
  };
  const [xs, ys] = [at(sheet.X), at(sheet.Y)];
  p.scale(k, k);
  p.fillStyle = sheet.look.paper;
  p.fillRect(0, 0, sheet.w, sheet.h);
  const { stage, tate, look } = sheet;
  const nx = sheet.X.length - 2;
  const ny = sheet.Y.length - 2;
  const line = (x1, y1, x2, y2, col, w) => {
    p.strokeStyle = col;
    p.lineWidth = w;
    p.beginPath();
    p.moveTo(x1, y1);
    p.lineTo(x2, y2);
    p.stroke();
  };
  /* 紙の柄 */
  if (stage.look === 'letter') {
    if (tate) for (let i = 1; i <= nx + 1; i += 1) line(xs[i], ys[1] - 0.25, xs[i], ys[ny + 1] + 0.25, '#e3a493', 0.03);
    else for (let j = 1; j <= ny + 1; j += 1) line(xs[1] - 0.3, ys[j], xs[nx + 1] + 0.3, ys[j], '#e3a493', 0.03);
  }
  if (stage.look === 'memo') for (let j = 1; j <= ny; j += 1) line(xs[1] - 0.2, ys[j + 1] - 0.12, xs[nx + 1] + 0.2, ys[j + 1] - 0.12, '#a9c6d8', 0.035);
  if (stage.look === 'note') {
    p.fillStyle = 'rgba(214,150,40,.2)';
    p.fillRect(0, 0, sheet.w, 0.34);
  }
  if (stage.look === 'grid') {
    for (let x = 0; x <= sheet.w; x += 0.5) line(x, 0, x, sheet.h, '#c5e0cf', 0.02);
    for (let y = 0; y <= sheet.h; y += 0.5) line(0, y, sheet.w, y, '#c5e0cf', 0.02);
  }
  if (stage.look === 'sign') {
    p.strokeStyle = RED;
    p.lineWidth = 0.12;
    p.strokeRect(0.24, 0.24, sheet.w - 0.48, sheet.h - 0.48);
  }
  if (stage.look === 'kuji') {
    // 上下のふちに、朱の帯と、ひも
    p.fillStyle = RED;
    p.fillRect(0, 0, sheet.w, 0.42);
    p.fillRect(0, sheet.h - 0.42, sheet.w, 0.42);
    for (const y of [0.56, sheet.h - 0.62]) p.fillRect(0, y, sheet.w, 0.06);
    for (let i = 1; i <= nx + 1; i += 1) line(xs[i], ys[1], xs[i], ys[ny + 1], '#f3d3c8', 0.025);
  }
  if (stage.look === 'masu') {
    p.fillStyle = INK;
    p.fillRect(xs[1] - 0.09, ys[1] - 0.09, xs[nx + 1] - xs[1] + 0.18, ys[ny + 1] - ys[1] + 0.18);
    p.fillStyle = sheet.look.paper;
    for (let i = 1; i <= nx; i += 1) for (let j = 1; j <= ny; j += 1) p.fillRect(xs[i] + 0.025, ys[j] + 0.025, 0.95, 0.95);
  }
  if (stage.look === 'nenga') {
    // 初日の出。字の下にあるので、折ると日も折れる
    p.fillStyle = '#f7c4b2';
    p.beginPath();
    p.arc(sheet.w * 0.66, sheet.h * 0.6, 2.3, 0, 7);
    p.fill();
    p.fillStyle = RED;
    p.fillRect(0, 0, sheet.w, 0.2);
  }
  if (stage.look === 'sea') sea(p, sheet, xs);
  /* 字 */
  p.textAlign = 'center';
  p.textBaseline = 'alphabetic';
  for (let i = 1; i <= nx; i += 1)
    for (let j = 1; j <= ny; j += 1) {
      const [u, v] = [sheet.X[i], sheet.Y[j]];
      const [r, c] = tate ? [u.i, v.i] : [v.i, u.i];
      const ch = stage.cells[r][c];
      const [cx, cy] = [xs[i] + u.size / 2, ys[j] + v.size / 2];
      if (stage.look === 'calendar') {
        day(p, xs[i], ys[j], u.size, v.size, ch, r * 7 + c + 1, c);
        continue;
      }
      if (stage.look === 'map') {
        tile(p, xs[i], ys[j], ch, r, c);
        continue;
      }
      if (ch === BLANK) continue;
      const s = (look.size ?? 0.94) * (tate ? 0.98 : 1);
      p.font = look.font.replace('{s}', '100');
      p.save();
      p.fillStyle = INK;
      const small = tate && SMALL.test(ch);
      p.translate(cx + (small ? s * 0.12 : 0), cy + s * 0.37 - (small ? s * 0.12 : 0));
      p.scale(s / 100, s / 100);
      const wide = '０１２３４５６７８９';
      p.fillText(stage.sums && ch >= '0' && ch <= '9' ? wide[Number(ch)] : ch, 0, 0);
      p.restore();
    }
}

/** 海をはさんで立つ2人。字の列の 1 と 9 の上 */
function sea(p, sheet, xs) {
  const h = sheet.Y[0].size - 0.1;
  p.fillStyle = '#bfe3e8';
  p.fillRect(0, 0, sheet.w, h);
  p.fillStyle = '#fff6df';
  p.beginPath();
  p.arc(xs[6] + 0.5, 1.35, 0.62, 0, 7);
  p.fill();
  // 海と、波
  p.fillStyle = '#2f7f9c';
  p.fillRect(xs[3], h - 1.5, xs[9] - xs[3], 1.5);
  p.strokeStyle = '#8fd0dc';
  p.lineWidth = 0.09;
  for (let j = 0; j < 3; j += 1)
    for (let x = xs[3] + 0.2 + (j % 2) * 0.4; x < xs[9] - 0.7; x += 1.15) {
      p.beginPath();
      p.arc(x + 0.3, h - 1.12 + j * 0.45, 0.28, 0.35, Math.PI - 0.35);
      p.stroke();
    }
  // 岸
  p.fillStyle = '#f0c987';
  p.fillRect(0, h - 1.62, xs[3], 1.62);
  p.fillRect(xs[9], h - 1.62, sheet.w - xs[9], 1.62);
  p.fillStyle = '#5b9a63';
  p.fillRect(0, h - 1.78, xs[3], 0.24);
  p.fillRect(xs[9], h - 1.78, sheet.w - xs[9], 0.24);
  const man = (x, coat, dir) => {
    p.save();
    p.translate(x, h - 1.76);
    p.scale(dir, 1);
    p.fillStyle = INK;
    p.fillRect(-0.2, -0.75, 0.15, 0.75);
    p.fillRect(0.06, -0.75, 0.15, 0.75);
    p.fillStyle = coat;
    p.beginPath();
    p.moveTo(-0.34, -0.6);
    p.lineTo(0, -1.75);
    p.lineTo(0.34, -0.6);
    p.fill();
    p.strokeStyle = coat;
    p.lineWidth = 0.17;
    p.lineCap = 'round';
    p.beginPath();
    p.moveTo(0.05, -1.42);
    p.lineTo(0.47, -1.32);
    p.stroke();
    p.fillStyle = '#fff3e6';
    p.beginPath();
    p.moveTo(0, -2.35);
    p.lineTo(0.33, -2.02);
    p.lineTo(0, -1.62);
    p.lineTo(-0.33, -2.02);
    p.fill();
    p.fillStyle = INK;
    p.beginPath();
    p.moveTo(0.02, -2.42);
    p.lineTo(-0.38, -2.02);
    p.lineTo(-0.16, -1.98);
    p.lineTo(0.2, -2.18);
    p.fill();
    p.restore();
  };
  man(xs[2] + 0.5, RED, 1);
  man(xs[10] + 0.5, '#2b528d', -1);
  p.fillStyle = sheet.look.paper;
  p.fillRect(0, h, sheet.w, 0.1);
}
function day(p, x, y, w, h, ch, n, c) {
  const rest = ch === '休';
  p.fillStyle = rest ? '#ffe1d8' : '#dfe6ea';
  p.fillRect(x + 0.04, y + 0.04, w - 0.08, h - 0.08);
  p.save();
  p.translate(x, y);
  p.scale(0.01, 0.01);
  p.textAlign = 'left';
  p.font = `900 26px ${PRINT}`;
  p.fillStyle = c === 6 ? '#c23a22' : '#56635f';
  p.fillText(String(n), 10, 31);
  p.textAlign = 'center';
  p.font = `900 ${rest ? 50 : 32}px ${PRINT}`;
  p.fillStyle = rest ? '#c23a22' : '#46535a';
  p.fillText(rest ? '休' : '仕事', w * 50, rest ? 89 : 80);
  p.restore();
}
const BITS = { '┌': 6, '┐': 12, '└': 3, '┘': 9, '─': 10, '│': 5, '├': 7, '┤': 13, '┬': 14, '┴': 11, '┼': 15, 家: 1, 店: 5, 婆: 6 };
function tile(p, x, y, ch, r, c) {
  p.save();
  p.translate(x, y);
  p.fillStyle = (r + c) % 2 ? '#c5dba7' : '#cfe3b4';
  p.fillRect(0, 0, 1, 1);
  if (ch === BLANK) {
    // 林・池・畑
    const kind = (r * 5 + c * 3) % 4;
    if (kind < 2)
      for (const [a, b, s] of [[0.3, 0.72, 0.36], [0.68, 0.86, 0.3]]) {
        p.fillStyle = '#4c9161';
        p.beginPath();
        p.moveTo(a, b - s * 1.7);
        p.lineTo(a + s * 0.62, b);
        p.lineTo(a - s * 0.62, b);
        p.fill();
        p.fillStyle = '#357047';
        p.beginPath();
        p.moveTo(a, b - s * 1.7);
        p.lineTo(a, b);
        p.lineTo(a - s * 0.62, b);
        p.fill();
      }
    else if (kind === 2) {
      p.fillStyle = '#7fc1d3';
      p.beginPath();
      p.moveTo(0.18, 0.55);
      p.lineTo(0.5, 0.25);
      p.lineTo(0.85, 0.42);
      p.lineTo(0.72, 0.76);
      p.lineTo(0.35, 0.8);
      p.fill();
    } else {
      p.strokeStyle = '#a9c188';
      p.lineWidth = 0.07;
      for (let i = 0; i < 4; i += 1) {
        p.beginPath();
        p.moveTo(0.14, 0.2 + i * 0.2);
        p.lineTo(0.86, 0.2 + i * 0.2);
        p.stroke();
      }
    }
    p.restore();
    return;
  }
  const bits = BITS[ch];
  for (const [w, col] of [[0.44, '#8d8a7c'], [0.34, '#fffaf0']]) {
    p.strokeStyle = col;
    p.lineWidth = w;
    p.lineJoin = 'round';
    p.beginPath();
    const ends = [[1, 0.5, 0], [2, 1, 0.5], [4, 0.5, 1], [8, 0, 0.5]].filter(([b]) => bits & b);
    if (ends.length === 1) {
      p.moveTo(ends[0][1], ends[0][2]);
      p.lineTo(0.5, 0.5);
    } else if (ends.length === 2) {
      p.moveTo(ends[0][1], ends[0][2]);
      p.lineTo(0.5, 0.5);
      p.lineTo(ends[1][1], ends[1][2]);
    } else
      for (const [, a, b] of ends) {
        p.moveTo(a, b);
        p.lineTo(0.5, 0.5);
      }
    p.stroke();
  }
  if (!'家店婆'.includes(ch)) return p.restore();
  // 家は、色のちがう屋根と、大きな字
  const col = { 家: '#e2543a', 店: '#e0a52b', 婆: '#7a68b0' }[ch];
  p.fillStyle = '#fffdf6';
  p.fillRect(0.14, 0.42, 0.72, 0.5);
  p.fillStyle = col;
  p.beginPath();
  p.moveTo(0.5, 0.02);
  p.lineTo(0.98, 0.46);
  p.lineTo(0.02, 0.46);
  p.fill();
  p.scale(0.01, 0.01);
  p.fillStyle = INK;
  p.textAlign = 'center';
  p.font = `900 ${ch === '婆' ? 25 : 42}px ${PRINT}`;
  p.fillText({ 家: '家', 店: '店', 婆: 'ばあ' }[ch], 50, ch === '婆' ? 78 : 84);
  p.restore();
}

/* ---- 折ったようすを、画面に ---- */
/** 見えている目盛りの、紙の中での場所と、画面での場所 */
export function lay(units, s) {
  let src = 0;
  let dst = 0;
  const out = [];
  units.forEach((u, n) => {
    const gone = u.axis && s[u.axis][u.i];
    if (!gone) {
      out.push({ n, u, src, dst, size: u.size });
      dst += u.size;
    }
    src += u.size;
  });
  out.total = dst;
  return out;
}
/** 続いている目盛りを、1つの切れはしに。pull = { n, d }: n 番の目盛りから先（d<0）、または手前（d>0）が d だけ動く */
function strips(spots, pull) {
  const out = [];
  for (const q of spots) {
    const moves = !!pull && (pull.d < 0 ? q.n >= pull.n : q.n <= pull.n);
    const last = out.at(-1);
    if (last && last.moves === moves && Math.abs(last.src + last.size - q.src) < 1e-6) last.size += q.size;
    else out.push({ src: q.src, dst: q.dst + (moves ? pull.d : 0), size: q.size, moves, n: q.n });
  }
  return out;
}
/**
 * p: 画面のキャンバス（px）。ox, oy: 紙の左上。pull: { axis: 'x' | 'y', n, d }
 * pull.k: いま放すとかくれる目盛りの数（list の近いほうから）。reach: つまんだだけのときの { x, y }（目盛りの番号）
 */
export function show(p, sheet, s, { ox, oy, pull = null, grip = null, reach = null }) {
  const k = sheet.k;
  const px = strips(lay(sheet.X, s), pull?.axis === 'x' ? pull : null);
  const py = strips(lay(sheet.Y, s), pull?.axis === 'y' ? pull : null);
  const round = Math.round;
  const box = (list) => [Math.min(...list.map((q) => q.dst)), Math.max(...list.map((q) => q.dst + q.size))];
  const slab = (xs, ys) => {
    if (!xs.length || !ys.length) return;
    const [x0, x1] = box(xs);
    const [y0, y1] = box(ys);
    p.save();
    p.shadowColor = 'rgba(20,34,30,.42)';
    p.shadowBlur = k * 0.28;
    p.shadowOffsetY = k * 0.09;
    p.fillStyle = sheet.look.paper;
    p.fillRect(ox + x0 * k + 1, oy + y0 * k + 1, (x1 - x0) * k - 2, (y1 - y0) * k - 2);
    p.restore();
    xs.forEach((a, i) =>
      ys.forEach((b, j) => {
        const x = round(ox + a.dst * k);
        const y = round(oy + b.dst * k);
        const w = round(ox + (a.dst + a.size) * k) - x;
        const h = round(oy + (b.dst + b.size) * k) - y;
        // 折ったあとの紙のはしは、少しだけずれる
        p.drawImage(sheet.pic, a.src * k, b.src * k, a.size * k, b.size * k, x + (j % 2) * k * 0.035, y + (i % 2) * k * 0.05, w, h);
      }),
    );
    crease(xs, y0, y1, true);
    crease(ys, x0, x1, false);
  };
  const crease = (list, from, to, upright) => {
    for (let i = 1; i < list.length; i += 1) {
      const at = (upright ? ox : oy) + list[i].dst * k;
      const wide = k * 0.3;
      const g = upright ? p.createLinearGradient(at - wide, 0, at, 0) : p.createLinearGradient(0, at - wide, 0, at);
      g.addColorStop(0, 'rgba(30,44,40,0)');
      g.addColorStop(1, 'rgba(30,44,40,.34)');
      p.fillStyle = g;
      const a = (upright ? oy : ox) + from * k;
      const len = (to - from) * k;
      if (upright) p.fillRect(at - wide, a, wide, len + k * 0.05);
      else p.fillRect(a, at - wide, len + k * 0.035, wide);
      // 裏の色が、ほんの少しのぞく
      p.fillStyle = BACK;
      if (upright) p.fillRect(at - 1.5, a - k * 0.04, 3, len + k * 0.12);
      else p.fillRect(a - k * 0.04, at - 1.5, len + k * 0.1, 3);
    }
  };
  const still = (l) => l.filter((q) => !q.moves);
  const moving = (l) => l.filter((q) => q.moves);
  /** 引いている紙の先に残っている、これから下にかくれる紙は、うすく: 折りあがりの形が、とちゅうで見えるように */
  const rest = (still, moving) => {
    if (!still.length || !moving.length) return null;
    const [a, b] = [box(still), box(moving)];
    return pull.d < 0 ? [Math.max(a[0], b[1]), a[1]] : [a[0], Math.min(a[1], b[0])];
  };
  /** いま放すとかくれる行（列）に、朱をひく。半分だけ見えている行が、かくれるのか残るのかが分かるように */
  const doomed = () => {
    const spots = lay(pull.axis === 'x' ? sheet.X : sheet.Y, s);
    const o = box(pull.axis === 'x' ? py : px);
    p.fillStyle = 'rgba(226,84,58,.42)';
    for (const m of pull.list?.slice(0, pull.k) ?? []) {
      const q = spots.find((a) => a.n === m.n);
      if (pull.axis === 'x') p.fillRect(ox + q.dst * k, oy + o[0] * k, q.size * k, (o[1] - o[0]) * k);
      else p.fillRect(ox + o[0] * k, oy + q.dst * k, (o[1] - o[0]) * k, q.size * k);
    }
  };
  if (!pull) slab(px, py);
  else {
    const flat = pull.axis === 'x';
    const list = flat ? px : py;
    if (flat) slab(still(list), py);
    else slab(px, still(list));
    const r = rest(still(list), moving(list));
    if (r && r[1] > r[0]) {
      const pad = k * 0.5; // 影の分も
      const o = box(flat ? py : px);
      p.globalAlpha = 0.78;
      p.fillStyle = '#8fae9f';
      const [a, len] = [(r[0] - (pull.d > 0 ? 0.5 : 0)) * k, (r[1] - r[0] + 0.5) * k];
      const [b, wide] = [o[0] * k - pad, (o[1] - o[0]) * k + pad * 2];
      if (flat) p.fillRect(ox + a, oy + b, len, wide);
      else p.fillRect(ox + b, oy + a, wide, len);
      p.globalAlpha = 1;
    }
    if (grip) doomed();
    if (flat) slab(moving(list), py);
    else slab(px, moving(list));
  }
  // つまんでいる列は、行の全部がいっしょに動く
  if (grip) {
    const spots = lay(grip.axis === 'x' ? sheet.X : sheet.Y, s);
    const other = lay(grip.axis === 'x' ? sheet.Y : sheet.X, s);
    const q = spots.find((a) => a.n === grip.n);
    if (q) {
      const d = pull?.d ?? 0;
      p.strokeStyle = RED;
      p.lineWidth = Math.max(3, k * 0.09);
      const len = other.total * k;
      if (grip.axis === 'x') p.strokeRect(ox + (q.dst + d) * k, oy - 2, q.size * k, len + 4);
      else p.strokeRect(ox - 2, oy + (q.dst + d) * k, len + 4, q.size * k);
    }
  }
  if (reach) {
    const [X, Y] = [lay(sheet.X, s), lay(sheet.Y, s)];
    const [a, b] = [X.find((q) => q.n === reach.x), Y.find((q) => q.n === reach.y)];
    const [w, h] = [X.total * k, Y.total * k];
    if (!a || !b) return;
    p.fillStyle = 'rgba(224,165,43,.3)';
    if (reach.up) p.fillRect(ox, oy + b.dst * k, w, b.size * k);
    if (reach.side) p.fillRect(ox + a.dst * k, oy, a.size * k, h);
    const t = Math.min(k * 0.2, 9 * sheet.view);
    // 引ける向きの三角。行のはしに上下、列のはしに左右
    const tip = (x, y, dx, dy) => {
      p.beginPath();
      p.moveTo(x + dx * t * 1.7, y + dy * t * 1.7);
      p.lineTo(x + dx * t * 0.4 - dy * t, y + dy * t * 0.4 + dx * t);
      p.lineTo(x + dx * t * 0.4 + dy * t, y + dy * t * 0.4 - dx * t);
      p.fill();
    };
    p.fillStyle = BACK;
    const [cx, cy] = [ox + (a.dst + a.size / 2) * k, oy + (b.dst + b.size / 2) * k];
    if (reach.up) for (const x of [ox + t * 1.6, ox + w - t * 1.6]) for (const d of [-1, 1]) tip(x, cy, 0, d);
    if (reach.side) for (const y of [oy + t * 1.6, oy + h - t * 1.6]) for (const d of [-1, 1]) tip(cx, y, d, 0);
  }
}
