// だれが先に通った？: 雪・足あと・歩く人の絵。足あとは起きた順に塗るので、重なりは絵がそのまま示す。
import { H, SNOWMAN_R, W, along, kindOf, lengthOf, mulberry32, steps } from './logic.js';

const TAU = Math.PI * 2;
const SNOW = '#eef3fa';
const DEEP = '#6f89b5';
const MID = '#a6b9d8';

export const NAMES = {
  nagagutsu: '長ぐつ',
  neko: 'ねこ',
  jitensha: '自転車',
  karasu: 'カラス',
  geta: 'げた',
  inu: 'いぬ',
  sori: 'そり',
  kodomo: '小さい靴',
  yuki: '雪がふった',
  daruma: '雪だるま',
  tebukuro: '手ぶくろ',
};
for (const who of ['nagagutsu', 'neko', 'inu']) {
  NAMES[who + '-iku'] = NAMES[who] + '・行き';
  NAMES[who + '-kaeri'] = NAMES[who] + '・帰り';
}
/** 歩幅、左右のずれ、歩く速さ。 */
const GAIT = {
  nagagutsu: { stride: 24, side: 6.5 },
  kodomo: { stride: 17, side: 5 },
  geta: { stride: 20, side: 6 },
  neko: { stride: 16, side: 2.4 },
  inu: { stride: 20, side: 6 },
  karasu: { stride: 18, side: 4 },
};

const shape = (draw) => {
  const p = new Path2D();
  draw((x, y, rx, ry = rx, turn = 0) => {
    p.moveTo(x + Math.cos(turn) * rx, y + Math.sin(turn) * rx);
    p.ellipse(x, y, rx, ry, turn, 0, TAU);
  }, p);
  return p;
};
let prints = null;
function printOf(kind) {
  prints ||= {
    nagagutsu: shape((e, p) => {
      p.roundRect(-1, -4.6, 12, 9.2, [3, 4.6, 4.6, 3]);
      p.roundRect(-11, -3.9, 8.2, 7.8, [3.9, 2, 2, 3.9]);
    }),
    kodomo: shape((e, p) => p.ellipse(0, 0, 6.4, 4.7, 0, 0, TAU)),
    geta: shape((e, p) => {
      p.roundRect(-7, -6.4, 4, 12.8, 1);
      p.roundRect(3, -6.4, 4, 12.8, 1);
    }),
    neko: shape((e) => {
      e(-2, 0, 3.7, 4.3);
      e(2.6, -4.6, 2, 1.7);
      e(4.8, -1.7, 2.1, 1.7);
      e(4.8, 1.7, 2.1, 1.7);
      e(2.6, 4.6, 2, 1.7);
    }),
    inu: shape((e) => {
      e(-3.4, 0, 4.5, 5.4);
      e(2.4, -5.6, 3, 2, 0.5);
      e(5.6, -2.1, 3.2, 2);
      e(5.6, 2.1, 3.2, 2);
      e(2.4, 5.6, 3, 2, -0.5);
      e(10.6, -2.3, 1.5, 0.7);
      e(10.6, 2.3, 1.5, 0.7);
    }),
    karasu: shape((e) => {
      e(4, 0, 6.8, 1.25);
      e(2.4, -3.6, 6.2, 1.2, -0.72);
      e(2.4, 3.6, 6.2, 1.2, 0.72);
      e(-5.6, 0, 4.2, 1.15);
    }),
  };
  return prints[kind];
}
/** くぼみを1つ。まわりの雪が少しもり上がって、下にある足あとを消す。 */
function press(ctx, kind, x, y, turn) {
  const p = printOf(kind);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = SNOW;
  ctx.lineWidth = 3.4;
  ctx.stroke(p);
  ctx.fillStyle = DEEP;
  ctx.fill(p);
  ctx.save();
  ctx.clip(p, 'nonzero');
  ctx.translate(Math.cos(-turn) * 1 - Math.sin(-turn) * 1.3, Math.sin(-turn) * 1 + Math.cos(-turn) * 1.3);
  ctx.fillStyle = MID;
  ctx.fill(p);
  ctx.restore();
  if (kind === 'nagagutsu') {
    ctx.strokeStyle = DEEP;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const k of [1.6, 4.4, 7.2, -5.4, -8.2]) {
      ctx.moveTo(k, -3);
      ctx.lineTo(k, 3);
    }
    ctx.stroke();
  } else if (kind === 'kodomo') {
    ctx.fillStyle = DEEP;
    for (const [k, m] of [[-3, 0], [0, -2.2], [0, 2.2], [3, 0]]) {
      ctx.beginPath();
      ctx.arc(k, m, 1, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
/** タイヤやそりの、切れ目のない跡。 */
function groove(ctx, kind, path, upto) {
  const len = Math.min(upto, lengthOf(path));
  if (len <= 0) return;
  const trace = (dx, dy, from = 0) => {
    ctx.beginPath();
    for (let s = from; s < len; s += 4) {
      const p = along(path, s);
      if (s === from) ctx.moveTo(p.x + dx, p.y + dy);
      else ctx.lineTo(p.x + dx, p.y + dy);
    }
    const e = along(path, len);
    ctx.lineTo(e.x + dx, e.y + dy);
  };
  const w = kind === 'sori' ? 17 : 6.4;
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  const line = (width, colour, dx = 0, dy = 0) => {
    trace(dx, dy);
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
  };
  line(w + 3.4, SNOW);
  line(w, DEEP);
  line(w - 1.6, MID, 0.5, 0.6);
  if (kind === 'sori') {
    line(11, '#c9d6ea');
    line(8.6, '#d8e2f0', 0.4, 0.5);
  } else {
    ctx.setLineDash([1.6, 2.6]);
    line(3.4, DEEP);
  }
  ctx.restore();
}

/** できごと1つを塗る。upto は歩いた道のり（最後までなら省く）。 */
export function paintItem(ctx, puzzle, id, upto = Infinity) {
  if (id === 'yuki') return freshSnow(ctx, puzzle.seed, 1), puzzle.porch && porch(ctx, puzzle.porch);
  if (id === 'daruma') return snowman(ctx, puzzle.man[0], puzzle.man[1], 1, false);
  if (id === 'tebukuro') return mitten(ctx, puzzle.glove.x, puzzle.glove.y, puzzle.glove.turn, 1);
  const w = puzzle.walkers[id];
  id = kindOf(id);
  if (id === 'jitensha' || id === 'sori') return groove(ctx, id, w.path, upto);
  const g = GAIT[id];
  let side = 1;
  for (const st of steps(lengthOf(w.path), w.at, g.stride)) {
    side = -side;
    if (st.s > upto) break;
    const p = along(w.path, st.s);
    const off = side * g.side * (st.pin ? 0.15 : 1);
    press(ctx, id, p.x - Math.sin(p.turn) * off, p.y + Math.cos(p.turn) * off, p.turn);
  }
}
/** 新しい雪が、それまでの足あとをうすくする。 */
export function freshSnow(ctx, seed, k) {
  ctx.save();
  ctx.fillStyle = `rgba(241,245,251,${0.6 * k})`;
  ctx.fillRect(-60, -60, W + 120, H + 120);
  const rnd = mulberry32(seed ^ 0x5a5a);
  ctx.fillStyle = `rgba(255,255,255,${0.75 * k})`;
  for (let i = 0; i < 900; i++) {
    ctx.beginPath();
    ctx.arc(rnd() * (W + 80) - 40, rnd() * (H + 80) - 40, 0.5 + rnd() * 1.3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
function ball(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.7, '#edf2fa');
  g.addColorStop(1, '#b9c9e1');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
export function snowman(ctx, x, y, k, cap) {
  const r = SNOWMAN_R;
  ctx.save();
  ctx.fillStyle = 'rgba(92,120,170,0.32)';
  ctx.beginPath();
  ctx.ellipse(x + 7, y + 7, r * 1.02 * k, r * 0.86 * k, 0.5, 0, TAU);
  ctx.fill();
  ball(ctx, x, y, r * k);
  if (k > 0.6) {
    const q = Math.min(1, (k - 0.6) / 0.4);
    const hy = y - r * 0.95;
    ball(ctx, x, hy, r * 0.68 * q);
    ctx.fillStyle = '#26324c';
    for (const [dx, dy, s] of [[-5, -2, 1.7], [5, -2, 1.7]]) {
      ctx.beginPath();
      ctx.arc(x + dx, hy + dy, s * q, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#e07b2f';
    ctx.beginPath();
    ctx.moveTo(x - 1.6, hy + 1.6);
    ctx.lineTo(x + 9 * q, hy + 3.6);
    ctx.lineTo(x - 1.2, hy + 4.8);
    ctx.fill();
    ctx.strokeStyle = '#c8402f';
    ctx.lineWidth = 5 * q;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, hy + 1, r * 0.66, 0.5, Math.PI - 0.5);
    ctx.stroke();
    if (cap) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x, hy - r * 0.6, r * 0.5, 4, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** 落ちた手ぶくろ。lift は、地面からの高さ（落ちてくるところ）。 */
export function mitten(ctx, x, y, turn, k, lift = 0) {
  ctx.save();
  ctx.translate(x + 2 + lift * 0.4, y + 2.5 + lift * 0.2);
  ctx.rotate(turn);
  ctx.scale(k, k);
  const body = new Path2D();
  body.roundRect(-15, -8, 25, 16, [5, 8, 8, 5]);
  body.ellipse(0, 9, 7, 4.2, 0.5, 0, TAU);
  ctx.fillStyle = 'rgba(70,98,150,0.38)';
  ctx.fill(body);
  ctx.restore();
  ctx.save();
  ctx.translate(x, y - lift);
  ctx.rotate(turn);
  ctx.scale(k, k);
  ctx.fillStyle = '#d3402f';
  ctx.fill(body);
  ctx.fillStyle = '#fbf3e2';
  ctx.beginPath();
  ctx.roundRect(-17, -9, 7, 18, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#fbf3e2';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const q of [-4, 0, 4]) {
    ctx.moveTo(-3, q - 2);
    ctx.lineTo(0, q + 2);
    ctx.lineTo(3, q - 2);
  }
  ctx.stroke();
  ctx.restore();
}

/** 庭の地面と、足あとのじゃまをしない所にある低い木や石。 */
export function ground(ctx, puzzle) {
  const g = ctx.createLinearGradient(0, -20, W * 0.7, H + 20);
  g.addColorStop(0, '#f8fafd');
  g.addColorStop(1, '#e2eaf5');
  ctx.fillStyle = g;
  ctx.fillRect(-60, -60, W + 120, H + 120);
  const rnd = mulberry32(puzzle.seed ^ 0x77);
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [rnd() * W, rnd() * H, 26 + rnd() * 60];
    const s = ctx.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, i % 2 ? 'rgba(255,255,255,0.7)' : 'rgba(186,203,228,0.22)');
    s.addColorStop(1, i % 2 ? 'rgba(255,255,255,0)' : 'rgba(186,203,228,0)');
    ctx.fillStyle = s;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (puzzle.porch) porch(ctx, puzzle.porch);
  const pts = Object.values(puzzle.walkers).flatMap((w) => w.path);
  const set = [];
  for (let i = 0; i < 160 && set.length < 4; i++) {
    const [x, y] = [18 + rnd() * (W - 36), 24 + rnd() * (H - 44)];
    if (pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < 33) || (puzzle.man && Math.hypot(puzzle.man[0] - x, puzzle.man[1] - y) < 80)) continue;
    if (puzzle.porch && y > H - 60 && Math.abs(x - puzzle.porch) < 90) continue;
    if (set.some((q) => Math.hypot(q[0] - x, q[1] - y) < 70)) continue;
    set.push([x, y]);
    prop(ctx, x, y, set.length % 2 ? 'bush' : 'stone', rnd);
  }
}
function prop(ctx, x, y, kind, rnd) {
  const r = kind === 'bush' ? 15 : 11;
  ctx.fillStyle = 'rgba(92,120,170,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 6, r * 1.1, r * 0.8, 0.5, 0, TAU);
  ctx.fill();
  const dot = (dx, dy, s, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, s, s * 0.86, 0, 0, TAU);
    ctx.fill();
  };
  if (kind === 'bush') {
    for (let i = 0; i < 9; i++) dot(Math.cos(i * 0.7) * 9, Math.sin(i * 0.7) * 7, 6, i % 2 ? '#35584a' : '#2b4a40');
    for (let i = 0; i < 5; i++) dot((rnd() - 0.5) * 12, -3 + (rnd() - 0.5) * 7, 5.4, '#f7fafe');
    for (const [dx, dy] of [[-10, 3], [9, 5], [1, 8]]) dot(dx, dy, 1.6, '#c8402f');
  } else {
    dot(0, 1, 11, '#7c8596');
    dot(-1, -3, 9.4, '#f7fafe');
  }
}
/** 縁側と、くつぬぎの石。足あとの行きと帰りは、ここを向いているかで分かる。 */
function porch(ctx, x) {
  ctx.fillStyle = 'rgba(92,120,170,0.3)';
  ctx.fillRect(x - 62, H - 20, 124, 6);
  ctx.fillStyle = '#a9713f';
  ctx.fillRect(x - 62, H - 16, 124, 20);
  ctx.fillStyle = '#c08a55';
  ctx.fillRect(x - 62, H - 16, 124, 3);
  ctx.strokeStyle = '#8a5a30';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = -41; k < 60; k += 21) {
    ctx.moveTo(x + k, H - 13);
    ctx.lineTo(x + k, H);
  }
  ctx.stroke();
}
/** できごとを order の順に、count 個ぶん塗った庭。 */
export function paintYard(ctx, puzzle, order = puzzle.order, count = order.length) {
  ground(ctx, puzzle);
  for (let i = 0; i < count; i++) paintItem(ctx, puzzle, order[i]);
  const done = order.slice(0, count);
  if (done.includes('daruma') && done.indexOf('yuki') > done.indexOf('daruma')) snowman(ctx, puzzle.man[0], puzzle.man[1], 1, true);
}

/** カードの絵: 雪の上の足あと2つ。 */
export function cardArt(ctx, id, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#f8fafd');
  g.addColorStop(1, '#dfe8f4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  if (id === 'daruma') return (ctx.translate(w / 2, h / 2 + 6), ctx.scale(0.52, 0.52), snowman(ctx, 0, 0, 1, false));
  if (id === 'tebukuro') return mitten(ctx, w / 2 + 2, h / 2 - 1, -0.5, 1);
  if (id === 'yuki') {
    ctx.strokeStyle = DEEP;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (const [x, y, r] of [[w * 0.3, h * 0.36, 6.5], [w * 0.68, h * 0.62, 8], [w * 0.74, h * 0.2, 4]]) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI + 0.3;
        ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.stroke();
    }
    return;
  }
  // 行きは縁側をうしろに、帰りは縁側へ向かう
  const [base, way] = id.split('-');
  if (way) {
    ctx.fillStyle = '#a9713f';
    ctx.fillRect(way === 'iku' ? 0 : w - 7, 0, 7, h);
    ctx.fillStyle = '#c08a55';
    ctx.fillRect(way === 'iku' ? 5 : w - 7, 0, 2, h);
    ctx.translate(way === 'iku' ? 3 : -3, 0);
  }
  id = base;
  const path = Array.from({ length: Math.ceil(w / 8) + 6 }, (_, i) => [i * 8 - 16, h / 2]);
  if (id === 'jitensha' || id === 'sori') return groove(ctx, id, path, Infinity);
  const s = GAIT[id];
  press(ctx, id, w * 0.28, h / 2 - s.side, 0);
  press(ctx, id, w * 0.7, h / 2 + s.side, 0);
}

/** 歩いているところ。(x, y) は足もと。 */
export function sprite(ctx, id, x, y, face, t) {
  id = kindOf(id);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(70,98,150,0.3)';
  ctx.beginPath();
  ctx.ellipse(5, 2, id === 'neko' || id === 'karasu' ? 11 : 17, 4.5, 0.12, 0, TAU);
  ctx.fill();
  ctx.scale(face, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const step = Math.sin(t * 11);
  const line = (pts, w, c) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.stroke();
  };
  const oval = (a, b, rx, ry, c, turn = 0) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(a, b, rx, ry, turn, 0, TAU);
    ctx.fill();
  };
  const block = (a, b, w, h, r, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(a, b, w, h, r);
    ctx.fill();
  };
  const beast = (c, dark, k, ear) => {
    const legs = [-9, -6, 6, 9];
    legs.forEach((lx, i) => line([[lx * k, -9 * k], [(lx + (i % 2 ? step : -step) * 3.4) * k, 0]], 3 * k, i % 2 ? c : dark));
    oval(0, -12 * k, 13 * k, 6 * k, c);
    line([[-12 * k, -14 * k], [-18 * k, -20 * k], [-17 * k, -27 * k + step]], 3 * k, c);
    oval(14 * k, -19 * k, 6.4 * k, 5.6 * k, c);
    ear();
    oval(16.4 * k, -20 * k, 0.9, 1.1, '#1d2233');
  };
  if (id === 'neko') {
    beast('#4a4f63', '#34384a', 0.8, () => {
      for (const ex of [8.6, 13.2]) {
        ctx.fillStyle = '#4a4f63';
        ctx.beginPath();
        ctx.moveTo(ex - 2.6, -18);
        ctx.lineTo(ex, -24.5);
        ctx.lineTo(ex + 2.6, -18);
        ctx.fill();
      }
    });
  } else if (id === 'inu') {
    beast('#c58a4c', '#9c6a36', 1.1, () => {
      oval(21.6, -19, 4.4, 3, '#c58a4c');
      oval(25, -20, 1.4, 1.2, '#1d2233');
      oval(11, -22, 3, 5.4, '#8a5a2c', 0.3);
      line([[7, -15], [12, -12]], 3, '#c8402f');
    });
  } else if (id === 'karasu') {
    const hop = Math.abs(step) * 2;
    line([[0, -7], [1 + step * 2, 0]], 1.4, '#20253a');
    line([[-3, -7], [-3 - step * 2, 0]], 1.4, '#20253a');
    oval(-2, -12 - hop, 10, 6, '#20253a', -0.2);
    oval(7, -18 - hop, 4.8, 4.4, '#20253a');
    line([[-10, -10 - hop], [-17, -7 - hop]], 4, '#20253a');
    line([[11, -18 - hop], [16, -17 - hop]], 2.6, '#4b5268');
    oval(8.4, -19 - hop, 1, 1, '#ffffff');
  } else {
    // 人: 足、からだ、うで、頭
    const small = id === 'kodomo' || id === 'sori';
    const k = small ? 0.78 : 1;
    const coat = { nagagutsu: '#3f6b57', geta: '#5a4a78', jitensha: '#2f5f9e', kodomo: '#e0a526', sori: '#c8402f' }[id];
    const boots = { nagagutsu: '#22303f', geta: '#7a5230', jitensha: '#22303f', kodomo: '#c8402f', sori: '#2f5f9e' }[id];
    if (id === 'sori') {
      line([[-9, -14], [-30, -4]], 1.2, '#7a5230');
      block(-52, -7, 25, 5, 2.5, '#2f7f8f');
      line([[-29, -5], [-25, -10]], 3, '#2f7f8f');
    }
    ctx.scale(k, k);
    if (id === 'jitensha') {
      for (const wx of [-17, 17]) {
        ctx.strokeStyle = '#26324c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, -10, 10, 0, TAU);
        ctx.stroke();
        line([[wx - Math.cos(t * 9) * 9, -10 - Math.sin(t * 9) * 9], [wx + Math.cos(t * 9) * 9, -10 + Math.sin(t * 9) * 9]], 0.9, '#8d97ab');
      }
      line([[-17, -10], [-4, -10], [12, -25], [-7, -25], [-4, -10]], 2.4, '#c8402f');
      line([[17, -10], [11, -31], [15, -33]], 2.4, '#c8402f');
      block(12, -33, 12, 9, 2, '#e8e2d2');
      line([[-5, -29], [4, -20 + step * 3], [-2, -10 + step * 4]], 5, '#26324c');
      line([[-5, -29], [2, -44]], 11, coat);
      line([[2, -44], [13, -34]], 4.4, coat);
      oval(5, -53, 6.4, 6.6, '#e9c3a2');
      block(-2.5, -61, 14, 6, 3, '#26324c');
    } else {
      line([[0, -17], [step * 6, -3]], 5, '#3a4258');
      line([[0, -17], [-step * 6, -3]], 5, '#2c3346');
      block(step * 6 - 3.4, -5, 9, 5, 2, boots);
      block(-step * 6 - 3.4, -5, 9, 5, 2, boots);
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.moveTo(-5, -40);
      ctx.lineTo(5, -40);
      ctx.lineTo(9, -14);
      ctx.lineTo(-9, -14);
      ctx.closePath();
      ctx.fill();
      line([[0, -36], [-step * 6 + (id === 'sori' ? -8 : 0), -21]], 4.6, coat);
      oval(1.6, -47, small ? 8 : 6.6, small ? 7.8 : 6.8, '#e9c3a2');
      if (id === 'geta') oval(-0.4, -51, 7, 5, '#c9ccd6');
      else {
        ctx.fillStyle = id === 'nagagutsu' ? '#26324c' : coat;
        ctx.beginPath();
        ctx.arc(1, -49, small ? 8.4 : 7.2, Math.PI, 0);
        ctx.fill();
        if (small) oval(1, -58, 3, 3, '#ffffff');
      }
      line([[-4, -40], [5, -40]], 3.6, id === 'sori' ? '#e0a526' : '#c8402f');
      oval(5.4, -47, 0.9, 1.2, '#1d2233');
    }
  }
  ctx.restore();
}
