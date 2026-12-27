/* 雪の山の見せ場: かいた絵が、そりで いっきにすべり降りる。押すと、ぴょんととぶ。失敗はない。
   何が起きるかは、時間で決まっている（押しても、速さは変わらない）。 */
import { INKS } from './draw.js';
import { SHADE, SKY, SNOWY, daruma, darumaBody, flakes, mountain, rabbit, still, tree } from './kids-snow.js';
import { line, put } from './kids-town.js';
import { random } from './random.js';

const [KURO, AKA, , KIIRO] = INKS;
const GO = 0.9; // すべりだし
export const CRASH = 9.6;
export const END = 11.6;
const SLOPE = 0.34;
/** t 秒で、どこまで来たか */
export function dist(t) {
  const s = Math.max(0, Math.min(t, CRASH) - GO);
  const up = 2.6; // だんだん速く
  return s < up ? 150 * s + 110 * s * s : 150 * up + 110 * up * up + 722 * (s - up);
}
const FAR = dist(CRASH);
const gy = (x) => SLOPE * Math.max(0, Math.min(x, FAR - 60));
const angle = (x) => (x > 0 && x < FAR - 60 ? Math.atan(SLOPE) : 0);
const RAMPS = [dist(3.3), dist(7.9)];
const SCOOP = dist(5);
const DUMP = dist(6.5);
const PILE = FAR + 40;

/** 絵の大きさ（動かさないときの） */
function sizeOf(k) {
  const xs = k.strokes.flatMap((s) => s.pts.map((p) => p[0]));
  const ys = k.strokes.flatMap((s) => s.pts.map((p) => p[1]));
  return { w: Math.max(...xs) - Math.min(...xs) + 20, h: Math.max(...ys) - Math.min(...ys) + 16 };
}
const fitted = (k, w, h) => {
  const s = sizeOf(k);
  const z = Math.min(w / s.w, h / s.h, 1.1);
  return { k, z, h: s.h * z, w: s.w * z };
};
/**
 * kid と friends は { k: born() の返事, sim: 動かさない体 }。actor(c, rig, sim, blink) は kids.js の絵のかき方。
 */
export function openSled({ kid, friends, actor, sfx, say }) {
  const riders = friends.slice(-2).reverse();
  const seeoff = friends.slice(0, Math.max(0, friends.length - 2));
  return {
    t: 0, h: 0, vy: 0, jumps: 0, air: 0, done: false, events: new Set(), puffs: [],
    me: { ...fitted(kid.k, 270, 260), sim: kid.sim },
    back: riders.map((f, i) => ({ ...fitted(f.k, i ? 130 : 145, 165), sim: f.sim })),
    seeoff: seeoff.map((f) => ({ ...fitted(f.k, 130, 130), sim: f.sim })),
    actor, sfx, say,
  };
}
const once = (s, id, when) => {
  if (!when || s.events.has(id)) return false;
  s.events.add(id);
  return true;
};
export function hop(s) {
  if (s.t < GO || s.t >= CRASH) return;
  if (s.h < 12) s.vy = 700;
  else if (s.air < 1) {
    s.air++;
    s.vy = Math.max(s.vy, 420);
  } else return;
  s.jumps++;
  s.sfx.jump();
  s.puffs.push({ x: dist(s.t), y: 0, t: 0 });
}
export function stepSled(s, dt) {
  const before = dist(s.t);
  s.t += dt;
  const d = dist(s.t);
  if (once(s, 'go', s.t >= GO)) {
    s.sfx.whee();
    s.say('おして ぴょん！', 2.6);
  }
  RAMPS.forEach((x, i) => {
    if (once(s, `ramp${i}`, before < x && d >= x)) {
      s.vy = Math.max(s.vy, 920);
      s.sfx.jump();
      s.say(i ? 'たかーい！' : 'ぴょーん！', 1.2);
    }
  });
  if (s.h > 0 || s.vy > 0) {
    s.vy -= 1700 * dt;
    s.h += s.vy * dt;
    if (s.h <= 0) {
      s.h = s.vy = s.air = 0;
      if (s.t < CRASH) {
        s.sfx.thud();
        s.puffs.push({ x: d, y: 0, t: 0 });
      }
    }
  }
  if (once(s, 'scoop', d >= SCOOP - 90)) {
    s.sfx.scoop();
    s.say('ゆきだるまも のった！', 1.4);
    s.scooped = s.t;
  }
  if (once(s, 'dump', d >= DUMP)) {
    s.sfx.puff();
    s.say('ばさっ！', 1);
    s.snowed = s.t;
  }
  if (once(s, 'crash', s.t >= CRASH)) {
    s.h = s.vy = 0;
    s.sfx.puff();
    s.sfx.thud();
    s.say('ずぼっ！', 1.6);
  }
  if (once(s, 'out', s.t >= CRASH + 0.7)) s.sfx.party();
  s.puffs = s.puffs.filter((p) => (p.t += dt) < 0.7);
  if (s.t >= END) s.done = true;
}

/* ---- 絵 ---- */
const blob = (g, x, y, rx, ry, fill = SNOWY, wide = 5) => {
  g.fillStyle = fill;
  g.strokeStyle = SHADE;
  g.lineWidth = wide;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 7);
  g.fill();
  g.stroke();
};
/** かいた子。(x, y) が足もと。snowy なら、頭に雪 */
function rider(g, s, r, x, y, snowy, tilt = 0, blink = false) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.save();
  g.scale(r.z, r.z);
  s.actor(g, r.k.rig, r.sim, blink);
  g.restore();
  if (snowy) {
    // ひらたい子は、かくれないように小さく
    const w = Math.max(16, Math.min(58, r.w * 0.28, r.h * 0.36));
    g.translate(0, -r.h + 14);
    for (const [dx, dy, k] of [[-0.6, 4, 0.55], [0.6, 4, 0.55], [0, -6, 0.8]]) blob(g, dx * w, dy, w * k, w * k * 0.55);
  }
  g.restore();
}
/** そり。(0,0) が、すべる面 */
const seat = (r) => (r.h < 90 ? -58 : -44); // ひらたい子は、そりの上に すっかり出す
function sledBack(g) {
  line(g, 'M-254 -34H170', '#b23a25', 16);
}
function sledFront(g) {
  line(g, 'M-260 -4H158q48 0 48 -38q0 -22 -22 -20', KURO, 14);
  line(g, 'M-260 -4H158q48 0 48 -38q0 -22 -22 -20', '#c9ced4', 6);
  line(g, 'M-200 -6v-24M-60 -6v-24M120 -6v-24', KURO, 10);
  line(g, 'M-258 -36H174', KURO, 30);
  line(g, 'M-258 -36H174', AKA, 20);
  line(g, 'M-240 -40H156', '#fff', 4);
}
/** 前にかいた子が、雪だるまの体になって、手をふる */
function snowFriend(g, s, f, x, y, i) {
  darumaBody(g, x, y, 0.9);
  const bob = still() ? 0 : Math.abs(Math.sin(s.t * 7 + i)) * 16;
  rider(g, s, f, x, y - 100 - bob, false);
}
function firs(g, v) {
  const r = random(4);
  for (let x = Math.floor(v.x0 / 260) * 260; x < v.x1 + 260; x += 260) {
    const q = random(Math.abs(x) + 17);
    const [dx, k] = [q() * 140, 0.45 + q() * 0.45];
    if (Math.abs(x + dx - DUMP) > 240 && x + dx < PILE - 260) tree(g, x + dx, gy(x + dx) - 12 - r() * 8, k);
  }
}
function slope(g, v) {
  g.beginPath();
  g.moveTo(v.x0, v.foot);
  for (let x = v.x0; x <= v.x1 + 30; x += 30) g.lineTo(x, gy(x));
  g.lineTo(v.x1 + 30, v.foot);
  g.closePath();
  g.fillStyle = SNOWY;
  g.fill();
  g.strokeStyle = SHADE;
  g.lineWidth = 6;
  g.beginPath();
  for (let x = v.x0; x <= v.x1 + 30; x += 30) g.lineTo(x, gy(x));
  g.stroke();
  // クレヨンの すじ
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.strokeStyle = '#d3e4f6';
  g.beginPath();
  for (let x = Math.floor(v.x0 / 90) * 90; x < v.x1; x += 90) {
    for (let j = 0; j < 7; j++) {
      const q = random(Math.abs(x * 7 + j) + 3);
      const px = x + q() * 80;
      const py = gy(px) + 40 + j * 95 + q() * 50;
      g.moveTo(px, py);
      g.lineTo(px + 46, py + 46 * angle(px) * 1.05);
    }
  }
  g.stroke();
}
/** 斜面の 下のほうの 木や はた。手前ほど 大きい */
function near(g, v) {
  for (let x = Math.floor(v.x0 / 330) * 330 - 330; x < v.x1 + 330; x += 330) {
    const q = random(Math.abs(x) + 71);
    const px = x + q() * 200;
    const down = 230 + q() * 260;
    if (Math.abs(px - PILE) < 460) continue;
    if (q() < 0.62) tree(g, px, gy(px) + down, 0.55 + down / 700);
    else {
      const pole = gy(px) + down;
      line(g, `M${px} ${pole}v-90`, KURO, 7);
      line(g, `M${px} ${pole - 88}l52 16l-52 18`, q() < 0.5 ? AKA : KIIRO, 14);
    }
  }
}
function ramp(g, x) {
  g.fillStyle = SNOWY;
  g.strokeStyle = SHADE;
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x - 170, gy(x - 170));
  g.quadraticCurveTo(x - 20, gy(x - 20), x + 40, gy(x) - 62);
  g.lineTo(x + 46, gy(x + 46) + 6);
  g.fill();
  g.stroke();
  line(g, `M${x + 40} ${gy(x) - 62}v-86`, KURO, 6);
  g.fillStyle = KIIRO;
  g.strokeStyle = KURO;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x + 40, gy(x) - 148);
  g.lineTo(x + 100, gy(x) - 128);
  g.lineTo(x + 40, gy(x) - 108);
  g.closePath();
  g.fill();
  g.stroke();
}
/** そりと、みんな */
function team(g, s) {
  const d = dist(s.t);
  const calm = still();
  const shake = s.h || calm || s.t < GO ? 0 : Math.sin(s.t * 37) * 2.5;
  g.save();
  g.translate(d, gy(d) - s.h + shake);
  g.rotate(angle(d) - (calm ? 0 : Math.max(-0.2, Math.min(0.3, s.vy / 2400))));
  sledBack(g);
  const snowy = s.snowed !== undefined;
  const lean = s.h > 20 && !calm ? -0.1 : 0;
  const lift = s.h > 40 ? Math.min(34, (s.h - 40) * 0.25) : 0; // とんでいる間は、おしりが うく
  // ゆきだるまは、とんできて、いちばん後ろに乗る
  const tail = s.back.length > 1 ? -222 : s.back.length ? -160 : -130;
  if (s.scooped !== undefined) {
    const q = Math.min(1, (s.t - s.scooped) / 0.7);
    const x = 250 + (tail - 250) * q;
    const y = -36 - Math.sin(q * Math.PI) * 240;
    daruma(g, x, y - lift, 0.8, 1, 0, q < 1 ? q * -6.283 : 0);
  }
  if (s.back.length > 1) rider(g, s, s.back[1], -130, seat(s.back[1]) - lift * 1.4, snowy, lean, (s.t + 1) % 2.7 < 0.12);
  if (s.back.length) rider(g, s, s.back[0], -45, seat(s.back[0]) - lift * 1.2, snowy, lean, (s.t + 2) % 3.3 < 0.12);
  else rabbit(g, -40, -38 - lift * 1.4, 0.8);
  rider(g, s, s.me, 92, seat(s.me) - lift, snowy, lean, s.t % 3 < 0.1);
  sledFront(g);
  g.restore();
}
/** ぶつかったあと: 雪の山から、みんなが顔を出す。(PILE の所) */
function heap(g, s) {
  const q = Math.min(1, (s.t - CRASH) / 0.7);
  const up = still() ? 0 : Math.sin(q * Math.PI) * 190;
  const x = PILE;
  const y = gy(x);
  // ささった そり
  g.save();
  g.translate(x + 195, y - 96);
  g.rotate(1.15);
  sledFront(g);
  g.restore();
  mound(g, x, y + 16, 260, 120);
  const spot = [[-180, -30], [185, -32]];
  s.back.forEach((r, i) => rider(g, s, r, x + spot[i][0] * (0.3 + 0.7 * q), y + spot[i][1] - up * 0.8, true, (i ? 0.16 : -0.16) * q));
  if (!s.back.length) rabbit(g, x - 180 * q, y - 46 - up * 0.8, 0.9);
  daruma(g, x + (s.back.length ? 40 : 190) * q, y - 20 - up * 0.5, 0.55, -1, 0, 0);
  rider(g, s, s.me, x - 30, y - (s.me.h < 90 ? 98 : 30) - up, true, -0.04);
  mound(g, x - 30, y + 62, 220, 92);
  if (q < 1) burst(g, x, y - 90, q);
}
/** もこもこの 雪の山。(x, y) が 底 */
function mound(g, x, y, w, h) {
  const p = new Path2D(
    `M${x - w} ${y}Q${x - w} ${y - h * 0.6} ${x - w * 0.6} ${y - h * 0.55}Q${x - w * 0.45} ${y - h * 1.05} ${x - w * 0.05} ${y - h * 0.82}Q${x + w * 0.3} ${y - h * 1.1} ${x + w * 0.56} ${y - h * 0.6}Q${x + w} ${y - h * 0.66} ${x + w} ${y}Q${x} ${y + h * 0.16} ${x - w} ${y}Z`,
  );
  g.fillStyle = SNOWY;
  g.fill(p);
  g.strokeStyle = SHADE;
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.stroke(p);
}
function burst(g, x, y, q) {
  const r = random(9);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    const far = (120 + r() * 190) * q + 60;
    blob(g, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.8, (12 + r() * 16) * (1 - q), (12 + r() * 16) * (1 - q), SNOWY, 4);
  }
}
/** photo は、えにっきの1枚。W, H は画面の大きさ */
export function drawSled(g, s, W, H, dpr, clock, photo = false) {
  const flat = W > H * 1.1;
  const U = photo ? 1.4 : flat ? Math.min(H / 560, W / 860) : Math.min(W / 540, H / 760);
  const d = dist(s.t);
  const crashed = s.t >= CRASH;
  const q = crashed ? Math.min(1, (s.t - CRASH) / 0.5) : 0;
  // 写真は、そりに ちゃんと乗った形で（雪の山に うもれた所は とらない）
  const cx = photo ? FAR - 25 : d + (PILE - d) * q;
  const ax = W * (photo || crashed ? 0.5 : 0.46);
  const ay = H * (photo ? 0.77 : flat ? 0.72 : 0.6);
  const cy = gy(cx) - (photo ? 0 : Math.min(s.h, 260) * 0.55);
  const v = { x0: cx - ax / U, x1: cx + (W - ax) / U, top: cy - ay / U, foot: cy + (H - ay) / U };
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = SKY;
  g.fillRect(0, 0, W, H);
  // 遠くの景色: ゆっくり流れる
  g.setTransform(dpr * U, 0, 0, dpr * U, 0, 0);
  const sw = W / U;
  const base = ay / U + 40;
  const slide = photo ? 0 : d;
  put(g, 'hi', sw * 0.8, Math.max(230, base - 620), 0.75, { tilt: still() ? 0 : Math.sin(clock * 0.7) * 0.12 });
  for (let i = -1; i < 4; i++) {
    const x = i * 760 - ((slide * 0.07) % 760) + 200;
    mountain(g, x, base + (i % 2 ? 40 : -10), i % 2 ? 0.6 : 0.82);
  }
  g.setTransform(dpr * U, 0, 0, dpr * U, (ax - cx * U) * dpr, (ay - cy * U) * dpr);
  firs(g, v);
  slope(g, v);
  for (const x of RAMPS) if (x > v.x0 - 200 && x < v.x1 + 200) ramp(g, x);
  s.seeoff.forEach((f, i) => snowFriend(g, s, f, dist(1.9 + i * 0.45) + 130, gy(dist(1.9 + i * 0.45) + 130) - 30, i));
  if (!s.seeoff.length) for (const t of [2, 2.6]) daruma(g, dist(t) + 140, gy(dist(t) + 140) - 26, 0.8, -1, still() ? 0 : Math.abs(Math.sin(s.t * 7 + t)) * 18);
  if (s.scooped === undefined) daruma(g, SCOOP + 80, gy(SCOOP + 80) - 6, 0.7, -1);
  // ばさっと雪を落とす木
  tree(g, DUMP + 40, gy(DUMP + 40) - 14, 1.7);
  near(g, v);
  if (photo) team(g, s);
  else if (crashed) heap(g, s);
  else {
    mound(g, PILE, gy(PILE) + 16, 260, 120);
    team(g, s);
  }
  if (s.snowed !== undefined && s.t - s.snowed < 0.6 && !crashed) burst(g, d, gy(d) - 250, (s.t - s.snowed) / 0.6);
  for (const p of s.puffs) burst(g, p.x - 120, gy(p.x - 120) - p.y - 10, p.t / 0.7);
  flakes(g, v, clock, 44);
  // はやい ときの線
  if (!photo && !crashed && !still() && s.t > 2) {
    g.strokeStyle = '#fff';
    g.lineCap = 'round';
    g.lineWidth = 8;
    g.beginPath();
    const r = random(2);
    for (let i = 0; i < 9; i++) {
      const [a, b] = [r(), r()];
      const x = v.x1 - ((a * sw + clock * 1500) % (sw + 200));
      const y = v.top + b * (ay / U) * 0.9;
      g.moveTo(x, y);
      g.lineTo(x + 90, y + 30);
    }
    g.stroke();
  }
}
