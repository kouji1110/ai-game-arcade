/* 画面をぜんぶ canvas にかく。u = 1マス（1メートル）の px。森さんは赤い雨がっぱ。顔はフードから出た鼻だけ */
import { AHEAD, jumpTime, shut } from './sim.js';
const INK = '#1d1a2b';
const RED = '#db3127';
const CREAM = '#fff6e3';
const FONT = "'Rock', 'Hiragino Maru Gothic ProN', sans-serif";
const mod = (a, n) => ((a % n) + n) % n;

export function size(W, H) {
  const u = Math.min(W / (AHEAD + 2.3), H / 6.4);
  return { W, H, u, left: 2.1 * u, floor: Math.round(H * 0.76) };
}
function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function stick(c, pts, w, color) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.stroke();
}
const dot = (c, x, y, r, color) => {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = color;
  c.fill();
};

/** 森さん。足もとが (0,0)、1 = 1マス。pose: walk stand jump duck */
export function mori(c, pose, t, { coat = RED, ink = INK, face = '#f0b98f' } = {}) {
  const k = pose === 'duck' ? 0.56 : 1;
  const step = pose === 'walk' ? Math.sin(t * 9) : 0;
  const legs = pose === 'jump' ? [[-0.3, -0.16], [0.36, -0.3]] : pose === 'duck' ? [[-0.22, 0], [0.26, 0]] : [[-0.05 - step * 0.27, -Math.max(0, step) * 0.09], [0.07 + step * 0.27, -Math.max(0, -step) * 0.09]];
  for (const [x, y] of legs) {
    stick(c, [[0.02, -0.62 * k], [x, y - 0.12]], 0.13, ink);
    c.beginPath();
    c.roundRect(x - 0.09, y - 0.2, 0.32, 0.2, [0.05, 0.12, 0.02, 0.02]);
    c.fillStyle = ink;
    c.fill();
  }
  c.save();
  c.translate(0, pose === 'walk' ? -Math.abs(step) * 0.04 : 0);
  if (pose === 'duck') c.rotate(0.12);
  const flare = pose === 'jump' ? 0.16 : 0;
  poly(c, [[-0.2, -1.42 * k], [0.2, -1.42 * k], [0.42 + flare, -0.5 * k], [-0.46 - flare, -0.5 * k + (pose === 'jump' ? -0.1 : 0)]], coat);
  // フード。うしろがとがる
  c.beginPath();
  c.moveTo(-0.42, -1.86 * k - (pose === 'duck' ? 0.16 : 0));
  const hy = pose === 'duck' ? -1.02 : -1.62;
  c.quadraticCurveTo(0.02, hy - 0.44, 0.27, hy - 0.12);
  c.quadraticCurveTo(0.34, hy + 0.2, 0.12, hy + 0.32);
  c.lineTo(-0.22, hy + 0.3);
  c.quadraticCurveTo(-0.36, hy + 0.04, -0.42, -1.86 * k - (pose === 'duck' ? 0.16 : 0));
  c.fillStyle = coat;
  c.fill();
  c.beginPath();
  c.ellipse(0.17, hy + 0.05, 0.13, 0.2, 0.1, 0, 7);
  c.fillStyle = ink;
  c.fill();
  poly(c, [[0.2, hy - 0.03], [0.5, hy + 0.1], [0.2, hy + 0.14]], face);
  // 腕とマイク
  const my = pose === 'jump' ? hy + 0.02 : hy + 0.3;
  stick(c, [[-0.02, -1.18 * k], [0.24, -0.96 * k], [0.52, my + 0.18]], 0.15, coat);
  stick(c, [[0.53, my + 0.24], [0.58, my + 0.04]], 0.1, ink);
  dot(c, 0.6, my - 0.02, 0.12, '#f7c52d');
  c.restore();
}

function hills(c, z, cam, base, amp, color, k, sharp) {
  c.beginPath();
  c.moveTo(0, z.floor);
  for (let x = 0; x <= z.W + 12; x += 12) {
    const w = (x + cam * k) / z.u;
    const y = sharp ? Math.abs(mod(w, 5) - 2.5) / 2.5 : 0.5 + 0.35 * Math.sin(w * 0.9) + 0.25 * Math.sin(w * 0.37 + 1);
    c.lineTo(x, z.floor - base * z.u - y * amp * z.u);
  }
  c.lineTo(z.W, z.floor);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function backdrop(c, z, spot, cam) {
  const { u, W, floor } = z;
  c.fillStyle = spot.sky;
  c.fillRect(0, 0, W, z.H);
  const far = spot.far;
  if (spot.view === 'moon') {
    for (let i = 0; i < 60; i += 1) dot(c, mod(i * 137.5 * 3 - cam * 0.02, W), mod(i * 89.3, floor * 0.8), i % 7 ? 1.3 : 2.4, '#fff6e3');
    dot(c, W * 0.2, floor * 0.3, u * 0.75, '#5aa7c9');
    poly(c, [[W * 0.2 - u * 0.4, floor * 0.3 - u * 0.2], [W * 0.2 + u * 0.1, floor * 0.3 - u * 0.4], [W * 0.2 + u * 0.3, floor * 0.3 + u * 0.1], [W * 0.2 - u * 0.1, floor * 0.3 + u * 0.3]], '#8fbf6b');
    hills(c, z, cam, 0.1, 1.5, far, 0.25);
    return;
  }
  dot(c, W * 0.18, floor * 0.38, u * 0.85, CREAM);
  if (spot.view === 'valley') {
    hills(c, z, cam, 0.5, 2.1, far, 0.12, true);
  } else if (spot.view === 'ice') {
    // 氷山と、遠くの船
    for (let i = -1; i < 9; i += 1) {
      const x = i * u * 4.6 - ((cam * 0.35) % (u * 9.2));
      const k = i % 2 ? 1 : 0.62;
      poly(c, [[x, floor], [x + u * 0.5, floor - u * 2.3 * k], [x + u * 1.5, floor - u * 3.1 * k], [x + u * 2.3, floor - u * 1.9 * k], [x + u * 3.4, floor - u * 2.2 * k], [x + u * 4.1, floor]], spot.far);
      poly(c, [[x + u * 0.5, floor - u * 2.3 * k], [x + u * 1.5, floor - u * 3.1 * k], [x + u * 1.2, floor], [x, floor]], '#ffffff');
    }
  } else if (spot.view === 'hill') {
    hills(c, z, cam, 0.7, 1.8, far, 0.12);
    for (let i = -1; i < W / (u * 3.4) + 1; i += 1) {
      const x = i * u * 3.4 - mod(cam * 0.35, u * 3.4);
      stick(c, [[x, floor], [x, floor - u * 1.1]], u * 0.1, spot.land);
      dot(c, x, floor - u * 1.4, u * 0.52, spot.land);
    }
  } else if (spot.view === 'sea') {
    c.fillStyle = far;
    c.fillRect(0, floor - u * 1.5, W, u * 1.5);
    for (let i = -1; i < W / (u * 2) + 1; i += 1) {
      const x = i * u * 2 - mod(cam * 0.3, u * 2);
      stick(c, [[x, floor - u * 0.9], [x + u * 0.8, floor - u * 0.9]], u * 0.06, spot.sky);
    }
    const s = W * 0.7 - cam * 0.05;
    poly(c, [[s - u, floor - u * 1.5], [s + u, floor - u * 1.5], [s + u * 0.7, floor - u * 1.15], [s - u * 0.7, floor - u * 1.15]], spot.land);
    poly(c, [[s, floor - u * 2.9], [s + u * 0.8, floor - u * 1.65], [s, floor - u * 1.65]], CREAM);
  } else {
    const n = 2.3 * u;
    const from = Math.floor((cam * 0.3) / n);
    for (let i = from - 1; i < from + W / n + 2; i += 1) {
      const x = i * n - cam * 0.3;
      const q = mod(i * 7, 5);
      const hgt = u * (1.5 + q * 0.42);
      if (spot.view === 'crane' && q % 2) {
        stick(c, [[x + u, floor], [x + u, floor - hgt * 1.5]], u * 0.16, far);
        stick(c, [[x - u * 0.4, floor - hgt * 1.38], [x + u * 2.2, floor - hgt * 1.38]], u * 0.14, far);
        stick(c, [[x + u * 2, floor - hgt * 1.38], [x + u * 2, floor - hgt * 0.8]], u * 0.05, far);
        continue;
      }
      c.fillStyle = far;
      c.fillRect(x, floor - hgt, n - u * 0.18, hgt);
      if (q % 2) poly(c, [[x - u * 0.12, floor - hgt], [x + n / 2, floor - hgt - u * 0.6], [x + n - u * 0.06, floor - hgt]], far);
      c.fillStyle = spot.sky;
      for (let j = 0; j < 3; j += 1) for (let r = 0; r < 2; r += 1) if (mod(i + j * 3 + r, 4)) c.fillRect(x + u * (0.3 + j * 0.62), floor - hgt + u * (0.35 + r * 0.6), u * 0.32, u * 0.34);
    }
  }
}
function things(c, z, s, cam) {
  const { u, floor, W, H } = z;
  const { spot } = s;
  const X = (m) => z.left + (m * u - cam);
  c.fillStyle = spot.land;
  c.fillRect(0, floor, W, H - floor);
  for (const o of spot.things) {
    const x = X(o.x);
    if (x > W + u * 2 || x + (o.w ?? 1) * u < -u * 2) continue;
    if (o.k === 'mud') {
      c.beginPath();
      c.moveTo(x, floor - 1);
      for (let i = 0; i <= o.w * 4; i += 1) c.lineTo(x + (i * u) / 4, floor + u * (0.05 + 0.05 * Math.sin(i * 2 + s.t * 3)));
      c.lineTo(x + o.w * u - u * 0.2, floor + u * 0.42);
      c.lineTo(x + u * 0.2, floor + u * 0.42);
      c.fillStyle = '#b98a55';
      c.fill();
      label(c, 'ぬかるみ', x + (o.w * u) / 2, floor + u * 0.72, u * 0.34, spot.sky);
    }
    if (o.k === 'dog') {
      c.fillStyle = spot.sky;
      for (let i = 0; i < o.w * 1.4; i += 1) {
        const px = x + i * u * 0.7 + u * 0.2;
        const py = floor + u * (i % 2 ? 0.34 : 0.22);
        dot(c, px, py, u * 0.08, spot.sky);
        for (const e of [-1, 0, 1]) dot(c, px + u * 0.12, py + e * u * 0.09, u * 0.035, spot.sky);
      }
      stick(c, [[x, floor], [x, floor - u * 1.2]], u * 0.09, INK);
      c.fillStyle = CREAM;
      c.fillRect(x - u * 0.62, floor - u * 1.75, u * 1.24, u * 0.62);
      label(c, '犬 います', x, floor - u * 1.43, u * 0.28, INK);
    }
  }
  for (const o of spot.things) {
    const x = X(o.x);
    if (x > W + u * 2 || x < -u * 3) continue;
    if (o.k === 'hole') {
      c.fillStyle = spot.view === 'moon' ? '#0b0f26' : '#0d0b16';
      c.fillRect(x, floor - 1, o.w * u, H - floor + 1);
      // ふちを明るく: 暗い地面でも、穴の場所がすぐ分かる
      c.fillStyle = CREAM;
      for (const e of [x - u * 0.12, x + o.w * u]) c.fillRect(e, floor - u * 0.05, u * 0.12, u * 0.55);
    } else if (o.k === 'beam') {
      stick(c, [[x, 0], [x, floor - u * 2.2]], u * 0.05, INK);
      c.save();
      c.translate(x, floor - u * 2.25);
      c.rotate(Math.sin(s.t * 1.6 + o.x) * 0.03);
      c.fillStyle = INK;
      c.fillRect(-u * 0.34, 0, u * 0.68, u * 1.02);
      c.fillStyle = CREAM;
      c.fillRect(-u * 0.27, u * 0.07, u * 0.54, u * 0.88);
      label(c, '低', 0, u * 0.32, u * 0.36, RED);
      label(c, 'い', 0, u * 0.7, u * 0.36, RED);
      c.restore();
    } else if (o.k === 'gate') {
      const closed = shut(o, s.t);
      const at = mod(s.t + (o.from ?? 0), o.every);
      const left = closed ? o.every - at : o.open - at;
      const whole = closed ? o.every - o.open : o.open;
      c.fillStyle = INK;
      for (const e of [0.1, 0.5, 0.9]) c.fillRect(x + u * (e - 0.05), floor - 2, u * 0.1, u * 0.16);
      stick(c, [[x - u * 0.1, floor], [x - u * 0.1, floor - u * 2.5]], u * 0.12, INK);
      // あと何秒で変わるか: 丸がへっていく
      dot(c, x - u * 0.1, floor - u * 2.75, u * 0.36, INK);
      c.beginPath();
      c.moveTo(x - u * 0.1, floor - u * 2.75);
      c.arc(x - u * 0.1, floor - u * 2.75, u * 0.29, -Math.PI / 2, -Math.PI / 2 + (left / whole) * Math.PI * 2);
      c.fillStyle = closed ? RED : '#4fc38a';
      c.fill();
      c.save();
      c.translate(x - u * 0.1, floor - u * 0.95);
      const up = closed ? Math.max(0, 1 - at / 0.01 + o.open / 0.01) : 1;
      c.rotate(-Math.min(1, Math.max(0, closed ? up : Math.min(1, left / 0.35))) * 1.35);
      for (let i = 0; i < 6; i += 1) {
        c.fillStyle = i % 2 ? INK : '#f7c52d';
        c.fillRect((i * u * 1.15) / 6, -u * 0.08, (u * 1.15) / 6 + 0.5, u * 0.16);
      }
      c.restore();
    }
  }
  if (spot.end < 1e6 && spot.say) {
    const x = X(spot.end + 0.6);
    if (x < W + u * 3) {
      // 中継車
      c.fillStyle = CREAM;
      c.beginPath();
      c.roundRect(x, floor - u * 1.5, u * 2.7, u * 1.25, u * 0.16);
      c.fill();
      c.fillStyle = RED;
      c.fillRect(x, floor - u * 0.86, u * 2.7, u * 0.2);
      c.fillStyle = INK;
      c.fillRect(x + u * 0.22, floor - u * 1.32, u * 0.62, u * 0.36);
      label(c, '中継車', x + u * 1.75, floor - u * 1.13, u * 0.36, INK);
      for (const e of [0.6, 2.1]) dot(c, x + u * e, floor - u * 0.24, u * 0.25, INK);
      stick(c, [[x + u * 1.8, floor - u * 1.5], [x + u * 1.8, floor - u * 1.9]], u * 0.08, INK);
      c.beginPath();
      c.arc(x + u * 1.8, floor - u * 2.2, u * 0.42, 0.1, Math.PI + 0.1);
      c.fillStyle = INK;
      c.fill();
    }
  }
}
export function label(c, text, x, y, px, color, align = 'center') {
  c.font = `${px}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y);
}
function bubble(c, z, text, x, y, color, ink, down) {
  const px = Math.max(15, Math.min(24, z.u * 0.5));
  c.font = `${px}px ${FONT}`;
  const w = c.measureText(text).width + px * 1.3;
  const h = px * 2;
  const bx = Math.max(6, Math.min(z.W - w - 6, x - w * 0.3));
  c.beginPath();
  c.roundRect(bx, y - h, w, h, h / 2);
  c.fillStyle = color;
  c.fill();
  if (down) poly(c, [[Math.max(bx + h / 2, x - px * 0.4), y - 2], [Math.max(bx + h / 2 + px * 0.7, x + px * 0.4), y - 2], [x, y + px * 0.75]], color);
  label(c, text, bx + w / 2, y - h / 2 + px * 0.04, px, ink);
}

const WORD = { jump: 'とんで', duck: 'ふせて', stop: 'とまれ', go: 'すすめ', call: '森さーん' };
/** お願いの通り道: 右下のスタジオ → 衛星 → 森さん。p = 0〜1 */
function way(z, p) {
  const dish = [z.W - z.u * 1.1, z.floor - z.u * 3.1];
  const sat = [z.W * 0.6, Math.max(34, z.floor * 0.13)];
  const head = [z.left + z.u * 0.3, z.floor - z.u * 2.5];
  const [a, b, q] = p < 0.45 ? [dish, sat, p / 0.45] : [sat, head, (p - 0.45) / 0.55];
  return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
}
/** やまびこの通り道: 森さんの前 → 山の口 → 森さん */
const mouth = (z) => [z.W * 0.8, z.floor - z.u * 2.05];
function back(z, p) {
  const [mx, my] = mouth(z);
  const [hx, hy] = [z.left + z.u * 0.3, z.floor - z.u * 2.6];
  const q = p < 0.4 ? p / 0.4 : 1 - (p - 0.4) / 0.6;
  return [hx + (mx - hx) * q, hy + (my - hy) * q - Math.sin(q * Math.PI) * z.u * 0.5];
}
/** はねかえす山。声がとどくと、口があく */
function mountain(c, z, s) {
  const { u, floor } = z;
  const [x, y] = mouth(z);
  poly(c, [[x - u * 2.9, floor], [x - u * 0.5, floor - u * 3.9], [x + u * 0.5, floor - u * 3.6], [x + u * 3.2, floor]], '#8c4a3c');
  poly(c, [[x - u * 1.0, floor - u * 3.1], [x - u * 0.5, floor - u * 3.9], [x + u * 0.5, floor - u * 3.6], [x + u * 0.85, floor - u * 3.12], [x + u * 0.3, floor - u * 3.3], [x - u * 0.2, floor - u * 3.02]], CREAM);
  const near = s.queue.some((q) => q.echo && Math.abs((q.at - s.t) / s.spot.echo - 0.6) < 0.13);
  for (const e of [-0.55, 0.55]) stick(c, [[x + (e - 0.16) * u, y - u * 0.62], [x + (e + 0.16) * u, y - u * 0.62]], u * 0.1, INK);
  c.beginPath();
  c.ellipse(x, y, u * (near ? 0.42 : 0.26), u * (near ? 0.42 : 0.06), 0, 0, 7);
  c.fillStyle = INK;
  c.fill();
}
function satellite(c, z) {
  const [x, y] = way(z, 0.45);
  const k = Math.max(13, z.u * 0.36);
  c.save();
  c.setLineDash([3, 7]);
  const dark = z.night ? 'rgba(255,246,227,.5)' : 'rgba(29,26,43,.42)';
  stick(c, [way(z, 0), [x, y], way(z, 1)], 2, dark);
  c.restore();
  c.save();
  c.translate(x, y);
  c.rotate(-0.25);
  const ink = z.night ? CREAM : INK;
  c.fillStyle = ink;
  c.fillRect(-k * 0.45, -k * 0.45, k * 0.9, k * 0.9);
  for (const e of [-1, 1]) c.fillRect(e * k * 1.2 - k * 0.55, -k * 0.3, k * 1.1, k * 0.6);
  dot(c, 0, 0, k * 0.2, RED);
  c.restore();
}

/** v: { said:{text,at}, ghost, call, shake, hop, now } */
export function paint(c, z, s, v) {
  const { u, floor } = z;
  const cam = s.x * u;
  z.night = s.spot.view === 'moon';
  c.save();
  if (v.shake > 0) c.translate(Math.sin(v.now * 70) * v.shake * 8, 0);
  backdrop(c, z, s.spot, cam);
  if (s.spot.echo) mountain(c, z, s);
  things(c, z, s, cam);
  const jt = jumpTime(s.spot);
  const lift = (left) => (left > 0 ? Math.sin((left / jt) * Math.PI) * (s.spot.jump ? 1.7 : 1.05) : 0);
  const man = (q, x, ghost) => {
    c.save();
    let y = floor - lift(q.jump) * u;
    if (q.dead === 'hole') y = ghost ? floor + u * 0.8 : floor + Math.min(5, v.fell * v.fell * 9) * u;
    c.translate(x, y);
    c.scale(u, u);
    if (q.dead && q.dead !== 'hole' && !ghost) c.rotate(-Math.min(1.45, v.fell * 6));
    if (ghost) c.globalAlpha = 0.42;
    const pose = q.jump > 0 || q.dead === 'hole' ? 'jump' : q.duck > 0 ? 'duck' : q.stop || q.done || v.wait ? 'stand' : 'walk';
    mori(c, pose, q.t, ghost ? { coat: z.night ? CREAM : INK, ink: z.night ? CREAM : INK, face: z.night ? CREAM : INK } : {});
    c.restore();
  };
  // 犬
  const dog = s.spot.things.find((o) => o.k === 'dog' && s.x > o.x && s.x < o.x + o.w + 1.4);
  if (dog && !s.dead) {
    const away = Math.max(0, s.x - dog.x - dog.w);
    hound(c, z.left - u * (1.25 + away * 1.6), floor, u, s.t);
  }
  if (s.spot.birds) penguins(c, z, s);
  if (v.ghost) man(v.ghost, z.left + (v.ghost.x - s.x) * u, true);
  c.save();
  if (s.dead === 'hole') {
    c.beginPath();
    c.rect(0, 0, z.W, z.H);
    c.clip();
  }
  man(s, z.left, false);
  c.restore();
  if (!v.plain) satellite(c, z);
  for (const q of v.call ? [v.call] : s.queue) {
    const wait = q.at - (v.call ? v.now : s.t);
    if (q.echo && wait > s.spot.echo) continue;
    const p = Math.min(1, 1 - wait / (q.echo ? s.spot.echo : s.spot.delay));
    const [x, y] = q.echo ? back(z, p) : way(z, p);
    const px = Math.max(13, Math.min(20, u * 0.42));
    c.font = `${px}px ${FONT}`;
    const word = q.echo ? `${WORD[q.k]}…` : WORD[q.say ?? q.k];
    const w = c.measureText(word).width + px;
    const lx = Math.max(4, Math.min(z.W - w - 4, x - w / 2));
    c.fillStyle = CREAM;
    c.beginPath();
    c.roundRect(lx, y - px * 0.9, w, px * 1.8, 4);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.stroke();
    label(c, word, lx + w / 2, y + px * 0.04, px, INK);
  }
  if (v.said) bubble(c, z, v.said.text, z.left + u * 0.3, s.dead === 'hole' ? floor - u * 0.35 : floor - (s.dead ? 3.45 : 2.5 + Math.max(0.95, lift(s.jump))) * u, RED, '#fff', true);
  c.restore();
}
/** 後ろを歩くペンギン。森さんがとんだ所で同じようにとび、穴を1つこえるたびに1羽ふえる。森さんが落ちたら、ふちで止まってのぞく */
function penguins(c, z, s) {
  const holes = s.spot.things.filter((o) => o.k === 'hole');
  const many = Math.min(5, 1 + holes.filter((o) => o.x + o.w < s.x - 0.5).length);
  for (let i = many - 1; i >= 0; i -= 1) {
    let x = s.x - 1.15 - i * 0.62;
    if (x < -2) continue;
    const edge = s.dead === 'hole' && s.hit ? s.hit.x - 0.3 - i * 0.5 : Infinity;
    const peek = x >= edge - 0.1 || Boolean(s.dead);
    x = Math.min(x, edge);
    const hop = (s.hops ?? []).find((o) => x > o.x && x < o.to);
    const lift = hop ? Math.sin(((x - hop.x) / (hop.to - hop.x)) * Math.PI) * 0.95 : 0;
    const sway = peek || s.stop || s.done ? 0 : Math.sin(s.t * 11 + i * 2) * 0.13;
    c.save();
    c.translate(z.left + (x - s.x) * z.u, z.floor - lift * z.u);
    c.scale(z.u, z.u);
    c.rotate(sway + (peek && !i && s.dead === 'hole' ? 0.42 : 0));
    poly(c, [[-0.18, 0], [0.02, 0], [-0.04, -0.09]], '#f0932b');
    poly(c, [[0.04, 0], [0.26, 0], [0.1, -0.09]], '#f0932b');
    c.beginPath();
    c.ellipse(0, -0.4, 0.24, 0.36, 0, 0, 7);
    c.fillStyle = INK;
    c.fill();
    c.beginPath();
    c.ellipse(0.08, -0.35, 0.16, 0.27, 0, 0, 7);
    c.fillStyle = CREAM;
    c.fill();
    dot(c, 0.03, -0.8, 0.17, INK);
    dot(c, 0.09, -0.79, 0.075, CREAM);
    dot(c, 0.1, -0.82, 0.026, INK);
    poly(c, [[0.17, -0.83], [0.36, -0.75], [0.16, -0.72]], '#f0932b');
    stick(c, [[-0.16, -0.58], lift ? [-0.46, -0.72] : [-0.3, -0.24]], 0.09, INK);
    c.restore();
  }
}
function hound(c, x, y, u, t) {
  c.save();
  c.translate(x, y - Math.abs(Math.sin(t * 13)) * u * 0.1);
  c.scale(u, u);
  const g = Math.sin(t * 13) * 0.22;
  for (const [a, e] of [[-0.35, g], [-0.25, -g], [0.25, g], [0.35, -g]]) stick(c, [[a, -0.35], [a + e, 0]], 0.09, CREAM);
  c.beginPath();
  c.roundRect(-0.48, -0.66, 0.95, 0.38, 0.18);
  c.fillStyle = CREAM;
  c.fill();
  stick(c, [[-0.45, -0.58], [-0.68, -0.85 - g * 0.4]], 0.09, CREAM);
  dot(c, 0.52, -0.76, 0.2, CREAM);
  poly(c, [[0.56, -0.86], [0.92, -0.7], [0.58, -0.6]], CREAM);
  poly(c, [[0.36, -0.86], [0.5, -0.9], [0.34, -0.52]], INK);
  dot(c, 0.9, -0.71, 0.05, INK);
  dot(c, 0.62, -0.8, 0.03, INK);
  c.restore();
}
/** 中継が切れたときの花の絵 */
export function flowers(c, W, H) {
  c.fillStyle = '#7fb7c4';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i += 1) {
    const x = (W * (i + 0.5)) / 9;
    const r = Math.min(W, H) * (0.055 + (i % 3) * 0.012);
    const y = H * (0.8 - (i % 2) * 0.09);
    stick(c, [[x, H], [x, y]], r * 0.2, '#2b4a3a');
    for (let k = 0; k < 5; k += 1) dot(c, x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, r * 0.62, i % 2 ? CREAM : '#f6c9b4');
    dot(c, x, y, r * 0.5, '#f7c52d');
  }
}
/** スタジオのドアがあいて、森さんが立っている */
export function doorway(c, z) {
  const { W, H } = z;
  const h = Math.min(H * 0.62, W * 1.1);
  const w = h * 0.52;
  const x = (W - w) / 2;
  const y = H * 0.94 - h;
  c.fillStyle = '#100e1a';
  c.fillRect(0, 0, W, H);
  poly(c, [[x, y + h], [x + w, y + h], [x + w * 1.5, H], [x - w * 0.5, H]], '#6a6458');
  c.fillStyle = CREAM;
  c.fillRect(x, y, w, h);
  c.save();
  c.translate(W / 2 - w * 0.04, y + h);
  c.scale(h / 2.5, h / 2.5);
  mori(c, 'stand', 0);
  c.restore();
}
