/* こどもと遊ぶ「えが あるくよ」（index.html?kodomo=1 から来る）。
   すきな絵をかいて、行き先（うみ・ゆきの やま）をえらぶと、足が生えて、歩く練習をして、おでかけする。
   きまりは kids-logic.js、町の絵は kids-town.js、雪の道は kids-snow.js、そりは kids-sled.js。 */
import { said } from './diary.js';
import { INKS, creature, drawn, flag, smooth, stroke } from './draw.js';
import { HANAMARU, drawCheer, hopOf } from './kids-cheer.js';
import { card } from './kids-choose.js';
import { MOST, PLACES, ROAD, RUNS, born, cheer, endRun, filled, open, roadOf, roundOf, school } from './kids-logic.js';
import { drawSled, hop, openSled, stepSled } from './kids-sled.js';
import { SPOTS, chair, flakes, snowTown, still as calm } from './kids-snow.js';
import { sfx } from './kids-sound.js';
import { SEA, jump, sea, town } from './kids-town.js';
import { RIDE, rideAt, whale } from './kids-whale.js';
import { RESIDENTS } from './residents.js';
import { lengthOf } from './rig.js';
import { createSim, geneLength } from './sim.js';

const SLUG = 'rakugaki-aruku';
const $ = (id) => document.getElementById(id);
const app = $('app');
const cv = $('view');
const g = cv.getContext('2d');
const KURO = INKS[0];
const PENS = [1, 5, 3, 4, 2, 7, 8, 0].map((i) => [i, { 0: 'くろ', 1: 'あか', 2: 'あお', 3: 'きいろ', 4: 'みどり', 5: 'おれんじ', 7: 'むらさき', 8: 'ぴんく' }[i]]);
const FRIENDS = 5;
const KEY = `${SLUG}:kids`;
const WENT = `${SLUG}:kids-went`; // 前に行った所

let ph = 'paper'; // paper / choose / born / walk / rest / back / ride / lift / sled / photo
let to = 'umi';
let prints = []; // 雪に残った足あと（地面の上の場所）
let landed = null; // 前のコマで、地面についていた節
let sled = null;
let notes = []; // おうえんへの返事（音符と汗）
let since = 9; // 絵が ぴょんと はねてからの秒
let full = 9; // 7つ たまってからの秒
let t = 0; // その場面になってからの秒
let clock = 0;
let W = 390;
let H = 700;
let dpr = 1;
let K = 1; // 紙の 1 が、画面で何 px か（幅 360）
let color = 1;
let strokes = [];
let pen = null;
let kid = null; // born() の返事
let w = null;
let sim = null;
let gait = [];
let halt = () => {};
let left = 0;
let cam = 0;
let hops = {};
let bursts = [];
let word = null; // [文, いつまで]
let friends = [];
let photo = null;
let going = 0; // さいごのおでかけで、すすんだ長さ
let wasTouching = false;

/* ---- まえに かいた子たち（おうえんに来る） ---- */
function recall() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return (Array.isArray(list) ? list : []).filter((s) => Array.isArray(s) && s.every((q) => Array.isArray(q?.pts) && q.pts.length > 1 && q.pts.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)))).slice(-FRIENDS);
  } catch {
    return [];
  }
}
function remember(raw) {
  try {
    const slim = raw.map((s) => ({ c: s.c, pts: s.pts.map((p) => p.map(Math.round)) }));
    localStorage.setItem(KEY, JSON.stringify([...recall(), slim].slice(-FRIENDS)));
  } catch {
    /* おぼえられなくても、遊べる */
  }
}
/** 紙の色のふちどり。うしろの絵にまざらないように、先にかく */
const halo = (c, pts, _color, closed) => {
  smooth(c, pts, closed);
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = 25;
  c.strokeStyle = '#fcfbf6';
  c.stroke();
};
function actor(c, rig, sim, blink = false) {
  creature(c, rig, sim, { ghost: 'x', as: halo });
  creature(c, rig, sim, { blink, as: drawn });
}
const still = (rig) => createSim(rig, [1, ...Array(geneLength(rig) - 1).fill(0)], ROAD);

/* ---- 大きさ ---- */
const flat = () => W > H * 1.1;
function fit() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  [W, H] = [app.clientWidth, app.clientHeight];
  cv.width = W * dpr;
  cv.height = H * dpr;
}
/** 紙のある所。よこ長のときは、左がクレヨン */
const sheet = () => (flat() ? { x: 208, y: 0, w: W - 208, h: H } : { x: 0, y: 0, w: W, h: H - 176 });
function scaleOf() {
  const s = sheet();
  K = Math.min(s.w / 360, s.h / 330);
  return s;
}
function at(e) {
  const s = scaleOf();
  const b = cv.getBoundingClientRect();
  const v = (n, max) => Math.max(5, Math.min(max - 5, n));
  return [v((e.clientX - b.left - s.x) / K, s.w / K), v((e.clientY - b.top - s.y) / K, s.h / K)];
}

/* ---- かく ---- */
PENS.forEach(([i, name]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', name);
  b.setAttribute('aria-pressed', String(i === color));
  b.innerHTML = `<svg viewBox="0 0 40 72" preserveAspectRatio="xMidYMin meet" aria-hidden="true"><path d="M13 20 17 5q3-4 6 0l4 15Z" fill="${INKS[i]}" stroke="#1d1b22" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 20h24v60H8Z" fill="${INKS[i]}" stroke="#1d1b22" stroke-width="2.5"/><path d="M8 32h24v5H8ZM8 58h24v5H8Z" fill="#fcfbf6"/></svg>`;
  b.onclick = () => {
    color = i;
    sfx.wake();
    sfx.line();
    [...$('crayons').children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  };
  $('crayons').append(b);
});
function ready() {
  $('undo').disabled = !strokes.length;
  $('go').setAttribute('aria-disabled', String(!strokes.length));
}
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sfx.wake();
  if (ph === 'walk') return poke(e), hurray(e.clientX, e.clientY);
  if (ph === 'sled') return hop(sled);
  if (ph === 'choose') return wiggle();
  if (ph !== 'paper' || pen) return;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* だいじょうぶ */
  }
  pen = { id: e.pointerId, c: color, w: 1, pts: [at(e)] };
});
cv.addEventListener('pointermove', (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  for (const q of e.getCoalescedEvents?.() || [e]) {
    const p = at(q);
    const last = pen.pts.at(-1);
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 3.5) pen.pts.push(p);
  }
});
const lift = (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  const { c, pts } = pen;
  pen = null;
  if (ph !== 'paper') return;
  // ちょんと押しただけなら、目になる点
  const line = lengthOf(pts) < 9 ? [[pts[0][0] - 4.6, pts[0][1]], [pts[0][0] + 4.6, pts[0][1]]] : pts;
  strokes = [...strokes, { c, w: 1, pts: line }].slice(-60);
  sfx.line();
  ready();
};
for (const type of ['pointerup', 'pointercancel']) cv.addEventListener(type, lift);
app.addEventListener('contextmenu', (e) => e.preventDefault());
$('undo').onclick = () => {
  strokes = strokes.slice(0, -1);
  sfx.line();
  ready();
};

/* ---- 練習の計算 ---- */
function learn() {
  halt();
  gait = [];
  const mine = kid;
  const seed = 1 + Math.floor(Math.random() * 9999);
  const slow = () => {
    const gen = school(mine.strokes, seed);
    const go = () => {
      if (kid !== mine) return;
      const until = performance.now() + 6;
      while (performance.now() < until) {
        const r = gen.next();
        if (r.done) return;
        if (r.value) gait.push(r.value);
      }
      setTimeout(go, 0);
    };
    go();
  };
  let worker = null;
  try {
    worker = new Worker(new URL('kids-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      if (kid === mine) gait.push(e.data);
      if (gait.length >= MOST) worker.terminate();
    };
    worker.onerror = () => {
      worker.terminate();
      if (kid === mine && !gait.length) slow();
    };
    worker.postMessage({ strokes: mine.strokes, seed });
  } catch {
    slow();
  }
  halt = () => worker?.terminate();
}

/* ---- 場面 ---- */
function go(name) {
  ph = name;
  t = 0;
  app.dataset.ph = name;
}
$('go').onclick = () => {
  if (!strokes.length) {
    // まだ何もかいていない: 上の文をゆらす
    $('say').getAnimations().forEach((a) => a.cancel());
    $('say').animate([{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 420, iterations: 2 });
    return;
  }
  kid = born(strokes);
  if (!kid) return;
  sfx.wake();
  friends = recall().map((s) => born(s)).filter(Boolean).map((k, i) => ({ k, sim: still(k.rig), x: [205, 412, 628, 905, 60][i], n: i }));
  learn();
  choose();
};
/* ---- どこへ いく？ ---- */
const cards = [...$('choose').querySelectorAll('button')];
function choose() {
  go('choose');
  let went = null;
  try {
    went = localStorage.getItem(WENT);
  } catch {
    /* おぼえられなくても、遊べる */
  }
  for (const b of cards) b.classList.toggle('new', PLACES.includes(went) && b.dataset.to !== went);
  $('choose').hidden = false;
  say('どこへ いく？', Infinity);
}
function wiggle() {
  for (const b of cards) {
    b.classList.remove('wiggle');
    void b.offsetWidth;
    b.classList.add('wiggle');
  }
}
for (const b of cards) {
  b.addEventListener('animationend', () => b.classList.remove('wiggle'));
  b.onclick = () => {
    // 「あるかせる」を2回押した指で、えらんでしまわないように
    if (ph !== 'choose' || t < 0.4) return;
    to = b.dataset.to;
    try {
      localStorage.setItem(WENT, to);
    } catch {
      /* おぼえられなくても、遊べる */
    }
    $('choose').hidden = true;
    start();
  };
}
function start() {
  sfx.wake();
  w = open();
  sim = still(kid.rig);
  cam = -40;
  hops = {};
  bursts = [];
  prints = [];
  notes = [];
  since = full = 9;
  kid.grown.forEach((_, i) => setTimeout(() => sfx.leg(i), 700));
  setTimeout(sfx.eyes, 1500);
  go('born');
  say(kid.grown.length ? 'あれ？ あれ？' : 'もぞ もぞ', 0.7);
  cv.focus({ preventScroll: true });
}
function say(text, secs = 1.6) {
  word = [text, clock + secs];
  $('live').textContent = text;
}
/** 画面の大きさと、歩く所のカメラ */
function lens() {
  const U = flat() ? Math.min(H / 640, W / 760) : Math.min(W / 460, H / 800);
  // 背の低い よこ長では、おうえんボタンが 足にかからないように、道を上げる
  const gy = flat() ? H * (H < 520 ? 0.66 : 0.74) : Math.min(H * 0.71, H - 160);
  return { U, gy, view: { x0: cam - (W / U) * 0.38, x1: cam + (W / U) * 0.62, top: -gy / U, foot: (H - gy) / U } };
}
/** 雪の道のものを押すと、何か起きる（おうえんも、する） */
function poke(e) {
  if (to !== 'yuki') return;
  const { U, gy, view } = lens();
  const x = view.x0 + e.clientX / U;
  const y = (e.clientY - gy) / U;
  const q = SPOTS.find((q) => Math.abs(q.x - x) < 90 && y > -q.top && y < 30);
  if (!q || (hops[q.id] > 0 && hops[q.id] < 1.2)) return;
  hops[q.id] = 0.001;
  sfx.mark(q.id);
}
function startRun() {
  const r = gait[roundOf(w, gait.length) - 1];
  if (!r) return false;
  sim = createSim(kid.rig, r.genes, ROAD);
  left = 0;
  hops = {};
  go('walk');
  const last = w.run === RUNS - 1;
  $('cheer').hidden = last;
  $('cheer').classList.toggle('call', w.run > 0 && w.taps !== true);
  say(last ? 'さあ、おでかけ！' : w.run ? 'おして おうえん！' : 'あるいて みるよ', last ? 2 : 1.8);
  dots();
  return true;
}
function dots() {
  $('cheer').querySelector('b').textContent = filled(w) ? 'できた！' : 'がんばれ！';
  $('dots').innerHTML = Array.from({ length: 7 }, (_, i) => `<i class="${i < w.inRun ? 'on' : ''}"></i>`).join('');
}
function hurray(x, y) {
  if (ph !== 'walk' || !cheer(w)) return;
  w.taps = true;
  sfx.cheer(w.inRun - 1);
  if (since >= 0.3) since = 0;
  notes = [...notes, { kind: w.cheers % 3 === 2 ? 'ase' : 'onpu', t: 0, side: w.cheers % 2 ? 1 : -1, n: w.cheers }].slice(-6);
  $('cheer').classList.remove('call');
  $('cheer').classList.add('hit');
  setTimeout(() => $('cheer').classList.remove('hit'), 90);
  bursts.push({ x: x ?? W * (0.2 + Math.random() * 0.6), y: y ?? H * 0.3 + Math.random() * 60, t: 0, c: INKS[[1, 3, 4, 2, 8, 5, 7][w.cheers % 7]], a: Math.random() * 6 });
  friends.forEach((f) => (f.up = 0.001));
  dots();
  if (w.inRun === 7) {
    sfx.full();
    full = 0;
    say('じょうずに なった！', 1.8);
  }
}
$('cheer').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sfx.wake();
  hurray();
});
$('cheer').addEventListener('click', (e) => {
  if (e.detail === 0) hurray(); // キーボードと読み上げから
});
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || !(e.key === 'Enter' || e.key === ' ')) return;
  if (e.target.closest?.('button')) return;
  e.preventDefault();
  if (ph === 'walk' && !e.repeat) hurray();
  else if (ph === 'sled' && !e.repeat) hop(sled);
  // 指でかけない人には、ぼくじょうの先輩の絵を1つ
  else if (ph === 'paper' && !strokes.length) {
    strokes = RESIDENTS[Math.floor(Math.random() * 6)].strokes.map((s) => ({ c: s.c, w: 1, pts: s.pts }));
    ready();
  }
});
function finish() {
  halt();
  going = w.last;
  const kids = said({ m: going, grown: kid.grown.length > 0, to, jumps: sled?.jumps ?? 0 });
  photo = Object.assign(document.createElement('canvas'), { width: 960, height: 720 });
  if (to === 'yuki') drawSled(photo.getContext('2d'), sled, 960, 720, 1, clock, true);
  else portrait(photo.getContext('2d'));
  remember(strokes);
  go('photo');
  $('cheer').hidden = true;
  $('live').textContent = kids;
  word = [to === 'yuki' ? 'そりに のったよ！' : 'うみまで いった！', Infinity];
  sfx.party();
  setTimeout(() => ph === 'photo' && ($('again').hidden = false), 900);
  if (parent === window) return;
  let image;
  try {
    image = photo.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: kids, kids, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
$('again').onclick = () => {
  $('again').hidden = true;
  strokes = [];
  kid = null;
  sled = null;
  word = null;
  ready();
  go('paper');
};

/* ---- 絵 ---- */
/** 生えてくるとちゅうの子。k: 足ののびぐあい */
function sprout(k) {
  const grown = kid.grown.length;
  const raw = kid.strokes.slice(grown);
  const feet = kid.grown.map((s) => ({ ...s, pts: s.pts.map((p) => [s.pts[0][0] + (p[0] - s.pts[0][0]) * k, s.pts[0][1] + (p[1] - s.pts[0][1]) * k]) }));
  const low = Math.max(...raw.flatMap((s) => s.pts.map((p) => p[1])), ...feet.flatMap((s) => s.pts.map((p) => p[1])));
  g.save();
  g.translate(-sim.mid, -low + Math.sin(t * 22) * 2.5 * (k < 1 ? 1 : 0) - 5);
  const all = [...(k > 0 ? feet.map((s) => [s, { closed: false, deco: false }]) : []), ...raw.map((s, i) => [s, kid.flat[i + grown]])];
  const rank = ([, f]) => (f.deco ? 2 : f.closed ? 1 : 0);
  all.sort((a, b) => rank(a) - rank(b)).forEach(([s, f]) => drawn(g, s.pts, INKS[s.c], f.closed));
  g.restore();
}
function world(c, view, draw, whaleAway = ph === 'ride') {
  if (to === 'yuki') snowTown(c, view, clock, hops, sim && ph !== 'born' ? sim.center() : 0, prints, ph === 'lift');
  else town(c, view, clock, hops, whaleAway);
  draw();
  if (to !== 'yuki') sea(c, view, clock);
  // まえに かいた子たちは、手前の草の上から
  for (const f of friends) {
    c.save();
    c.translate(f.x, 88 - jump(f.up ?? 0) * 0.8);
    c.scale(0.42, 0.42);
    actor(c, f.k.rig, f.sim, (clock + f.n) % 3.4 < 0.12);
    c.restore();
  }
  if (to === 'yuki') flakes(c, view, clock);
}
/** えにっきの1枚。ことばは入れない */
function portrait(c) {
  const x = SEA + 60;
  const u = 1.45;
  const x0 = x - 960 / u * 0.33;
  hops = {};
  const top = -560 / u;
  c.setTransform(u, 0, 0, u, -x0 * u, 560);
  world(c, { x0, x1: x0 + 960 / u, top, foot: 160 / u }, () => {
    c.save();
    c.translate(x, 8);
    c.scale(1.12, 1.12);
    actor(c, kid.rig, still(kid.rig));
    c.restore();
  }, false); // くじらは、写真には いつもいる
}
function paper() {
  const s = scaleOf();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#fcfbf6';
  g.fillRect(0, 0, W, H);
  g.translate(s.x, s.y);
  g.scale(K, K);
  if (!strokes.length && !pen) {
    // クレヨンが、ひとりでかいている
    const u = clock * 0.42 % 1.25;
    const [cx, cy] = [s.w / K / 2, s.h / K / 2];
    const p = (v) => [cx + Math.sin(v * 6.283 * 2) * 74 * (0.4 + v * 0.6), cy + 12 - Math.cos(v * 6.283) * 74 * (0.5 + v * 0.5)];
    const n = Math.floor(Math.min(1, u) * 70);
    g.globalAlpha = 0.28 * Math.min(1, (1.25 - u) * 5);
    if (n > 2) stroke(g, Array.from({ length: n }, (_, i) => p(i / 70)), INKS[color], false, false);
    g.globalAlpha = Math.min(1, (1.25 - u) * 5);
    const [x, y] = p(n / 70);
    g.save();
    g.translate(x, y);
    g.rotate(-0.5);
    g.scale(1.05, 1.05);
    g.fillStyle = INKS[color];
    g.strokeStyle = KURO;
    g.lineWidth = 3;
    g.lineJoin = 'round';
    for (const d of ['M-7 -16 -3 -3q3 4 6 0l4 -13Z', 'M-12 -16h24v-62h-24Z']) {
      g.fill(new Path2D(d));
      g.stroke(new Path2D(d));
    }
    g.fillStyle = '#fcfbf6';
    g.fillRect(-10.5, -30, 21, 5);
    g.fillRect(-10.5, -66, 21, 5);
    g.restore();
    g.globalAlpha = 1;
  }
  for (const q of strokes) stroke(g, q.pts, INKS[q.c], false, false);
  if (pen) stroke(g, pen.pts.length > 1 ? pen.pts : [pen.pts[0], [pen.pts[0][0] + 0.1, pen.pts[0][1]]], INKS[pen.c], false, false);
}
/** どこへ いく？ の間、かいた絵が上で まっている */
function waiting() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#fcfbf6';
  g.fillRect(0, 0, W, H);
  const top = 70;
  const room = Math.max(60, $('choose').offsetTop - top - 12);
  const pts = kid.strokes.slice(kid.grown.length).flatMap((s) => s.pts);
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const u = Math.min(1, (room - 12) / (y1 - y0 + 12), (W - 40) / (x1 - x0 + 12));
  g.translate(W / 2, top + room / 2 + (calm() ? 0 : Math.sin(clock * 3) * 4));
  g.scale(u, u);
  g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  kid.strokes.slice(kid.grown.length).forEach((s, i) => drawn(g, s.pts, INKS[s.c], kid.flat[i + kid.grown.length].closed));
}
/** 着いた子を、りふとが山の上へ はこぶ。いまの t で、いすが どこにあるか */
const LIFT = { come: 1.1, up: 1.6, end: 3.3 };
function lifting() {
  const { U, view } = lens();
  const kx = sim.center();
  const k = Math.min(1, 1.1 * (W / U / 460));
  const seat = -26; // すわる所の高さ
  const grab = seat - 190;
  const along = t < LIFT.come ? (1 - t / LIFT.come) ** 1.6 : t < LIFT.up ? 0 : ((t - LIFT.up) / (LIFT.end - LIFT.up)) ** 1.7;
  const [hx, hy] = [kx + along * (W / U) * 0.8 * k, grab - along * (W / U) * 0.55 * k];
  g.setTransform(dpr * U, 0, 0, dpr * U, -view.x0 * U * dpr, lens().gy * dpr);
  world(g, view, () => {
    g.lineWidth = 5;
    g.strokeStyle = KURO;
    g.beginPath();
    g.moveTo(kx - 900, grab + 900 * 0.69);
    g.lineTo(kx + 1200, grab - 1200 * 0.69);
    g.stroke();
    const on = t >= LIFT.come + 0.2;
    const hopUp = Math.min(1, Math.max(0, (t - LIFT.come) / 0.2));
    chair(g, hx, hy);
    g.save();
    if (on) g.translate(hx, hy + 182);
    else g.translate(kx, 8 - Math.sin(hopUp * Math.PI) * 60 - hopUp * 34);
    actor(g, kid.rig, still(kid.rig), clock % 3.1 < 0.12);
    g.restore();
  });
  // 雪で、まっ白になって、山の上へ
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.globalAlpha = Math.max(0, Math.min(1, (t - LIFT.end + 0.4) / 0.4));
  g.fillStyle = '#fdfeff';
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
}
/** うみまで とどかなかった子を、くじらが むかえに来る */
function riding() {
  const { U, gy, view } = lens();
  const at = rideAt(t, sim.center());
  g.setTransform(dpr * U, 0, 0, dpr * U, -view.x0 * U * dpr, gy * dpr);
  world(g, view, () => {
    whale(g, t, at);
    g.save();
    g.translate(at.x, at.y);
    if (flat()) g.scale(0.82, 0.82);
    actor(g, kid.rig, still(kid.rig), clock % 3.1 < 0.12);
    g.restore();
  });
}
function walk() {
  const { U, gy, view } = lens();
  g.setTransform(dpr * U, 0, 0, dpr * U, -view.x0 * U * dpr, gy * dpr);
  world(g, view, () => {
    if (w.best > 0.3 && ph !== 'born') flag(g, w.best * 100, 0, '#ffe500');
    const k = ph === 'born' ? Math.min(1, Math.max(0, (t - 0.7) / 0.6)) : 1;
    if (ph === 'born' && t < 1.5) sprout(kid.grown.length ? (k < 1 ? k * k * (3 - 2 * k) * 1.08 : 1) : 0);
    else {
      g.save();
      if (!calm()) g.translate(0, -hopOf(since));
      actor(g, kid.rig, sim, clock % 3.1 < 0.12);
      g.restore();
      drawCheer(g, sim, notes, full, view.top);
    }
  });
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.lineCap = 'round';
  g.lineWidth = 8;
  for (const b of bursts) {
    g.strokeStyle = b.c;
    g.globalAlpha = Math.min(1, (0.55 - b.t) * 5);
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = b.a + (i / 7) * 6.283;
      const [p, q] = [14 + b.t * 70, 26 + b.t * 110];
      g.moveTo(b.x + Math.cos(a) * p, b.y + Math.sin(a) * p);
      g.lineTo(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
}
function frameOf() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#f2b705';
  g.fillRect(0, 0, W, H);
  const pw = Math.min(W - 44, 720, (H - 230) / 0.75);
  const [x, y] = [W / 2, 92 + (pw * 0.75) / 2 + Math.max(0, (H - 230 - pw * 0.75) * 0.35)];
  const k = 1 + Math.max(0, 0.14 - t * 0.5);
  g.save();
  g.translate(x, y);
  g.rotate(-0.018);
  g.scale(k, k);
  g.fillStyle = '#fff';
  g.fillRect(-pw / 2 - 9, -pw * 0.375 - 9, pw + 18, pw * 0.75 + 18);
  g.drawImage(photo, -pw / 2, -pw * 0.375, pw, pw * 0.75);
  g.restore();
}

/* ---- 動かす ---- */
function tick(dt) {
  clock += dt;
  t += dt;
  bursts = bursts.filter((b) => (b.t += dt) < 0.55);
  notes = notes.filter((q) => (q.t += dt) < 0.8);
  since += dt;
  full = full < HANAMARU ? full + dt : 9;
  for (const id of Object.keys(hops)) hops[id] += dt;
  for (const f of friends) if (f.up) f.up = f.up > 1.2 ? 0 : f.up + dt;
  const aim = ph === 'born' || ph === 'back' ? -40 : sim ? Math.max(-120, sim.center()) : 0;
  if (ph === 'ride') cam += (rideAt(t, sim.center()).cam - cam) * Math.min(1, dt * 9);
  else cam += (aim - cam) * Math.min(1, dt * (ph === 'back' ? 7 : 4));
  if (ph === 'choose') {
    // まよっていたら、ときどき ゆれる
    if (t > 5 && Math.floor((t - 5) / 4) !== Math.floor((t - dt - 5) / 4)) wiggle();
  } else if (ph === 'born') {
    if (t > 1.3 && t - dt <= 1.3) say(kid.grown.length ? 'あしが はえた！' : 'めが さめた！', 1.5);
    if (t > 2.9) startRun();
  } else if (ph === 'walk') {
    left += dt * (w.run === RUNS - 1 ? 60 : 72);
    for (; left >= 1; left--) {
      sim.step();
      if (to === 'yuki') step();
    }
    const m = sim.distance() / 100;
    let on = false;
    for (const v of sim.touching) if (v) on = true;
    if (on && !wasTouching) sfx.step(kid.rig.nodes.length > 14);
    wasTouching = on;
    const road = roadOf(to);
    for (const q of road) if (m >= q.m && hops[q.id] === undefined) {
      hops[q.id] = 0.001;
      sfx.mark(q.id);
      if (!filled(w)) say(`${q.name}！`, 1.1);
    }
    const sec = sim.frame / 60;
    const last = w.run === RUNS - 1;
    if (m >= road.at(-1).m + 0.7 || sec >= (last ? 10 : 9) || (!last && filled(w) && sec > 3.2) || (!last && m < 0.7 && sec > 4.5)) {
      endRun(w, m);
      if (!word || word[1] < clock) say(m < 0.7 ? 'すってん！' : 'ここまで いけた！', 1.1);
      go('rest');
    }
  } else if (ph === 'rest') {
    if (t > (w.over ? 1.3 : 0.9)) {
      if (w.over) {
        $('cheer').hidden = true;
        full = 9;
        notes = [];
        if (to !== 'yuki') {
          if (w.last >= roadOf(to).at(-1).m) return finish();
          go('ride');
          sfx.mark('umi');
          say('おむかえが きた！', 3);
          return;
        }
        go('lift');
        sfx.lift();
        say(w.last >= roadOf(to).at(-1).m ? 'りふとだ！' : 'おむかえが きた！', 2.6);
        return;
      }
      sim = still(kid.rig);
      go('back');
    }
  } else if (ph === 'back' && t > 0.7) startRun();
  else if (ph === 'ride' && t >= RIDE.end) finish();
  else if (ph === 'lift' && t >= LIFT.end) {
    sled = openSled({ kid: { k: kid, sim: still(kid.rig) }, friends, actor, sfx, say });
    word = null;
    go('sled');
  } else if (ph === 'sled') {
    stepSled(sled, dt);
    if (sled.done) finish();
  }
}
/** 地面についた所に、足あとを残す */
function step() {
  const now = sim.touching;
  for (let i = 0; i < now.length; i++) {
    const x = sim.x[i];
    if (now[i] && !landed?.[i] && x > 70 && !prints.some((p) => Math.abs(p - x) < 13)) prints.push(x);
  }
  landed = Uint8Array.from(now);
  if (prints.length > 200) prints.shift();
}
let before = 0;
let shown = '';
function frame(now) {
  const dt = Math.min(0.05, (now - before) / 1000 || 0);
  before = now;
  tick(dt);
  if (ph === 'paper') paper();
  else if (ph === 'choose') {
    waiting();
    for (const b of cards) card(b.firstElementChild, b.dataset.to, calm() ? 0 : clock);
  } else if (ph === 'lift') lifting();
  else if (ph === 'ride') riding();
  else if (ph === 'sled') {
    drawSled(g, sled, W, H, dpr, clock);
  } else if (ph === 'photo') frameOf();
  else walk();
  const text = ph === 'paper' ? (strokes.length || pen ? '' : 'すきな えを かいてね') : word && word[1] > clock ? word[0] : '';
  if (text !== shown) $('say').textContent = shown = text;
  requestAnimationFrame(frame);
}
addEventListener('resize', fit);
fit();
ready();

document.fonts?.load("20px 'Kana'").catch(() => {});
requestAnimationFrame(frame);
