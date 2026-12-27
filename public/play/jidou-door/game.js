'use strict';
/* わたしは自動ドア。勤務先のちがいは places.js、正面の絵は front.js、上から見た動物は above.js、5か所目だけのしくみは anoyo.js、はじめての人への言葉は first.js。 */

const SLUG = 'jidou-door';
const app = document.getElementById('app');
const sheet = document.getElementById('sheet');
const card = document.getElementById('card');
const W = 540;
const H = 960;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let scale = 1;
let offsetX = 0;
let offsetY = 0;

// 画面に見えている範囲（論理座標）。世界は 540×960 で、足りない分は背景を広げる
let VH = H; // 見えている高さ
let VX = 0; // 左の端（横に広い画面では負の数）
let VW = W;
let OY = 0; // 縦に長い画面で店から下を下げて、上に看板と夜空を入れる
let TALL = false;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  TALL = window.innerHeight / Math.max(1, window.innerWidth) > 1.45;
  scale = Math.min(canvas.width / W, canvas.height / (TALL ? 860 : H));
  VW = canvas.width / scale;
  VH = canvas.height / scale;
  VX = -(VW - W) / 2;
  offsetX = -VX * scale;
  offsetY = 0;
  OY = TALL ? Math.max(0, Math.round((VH - H) * 0.85)) : 0;
}
window.addEventListener('resize', resize);
resize();
const noHover = matchMedia('(hover: none) and (pointer: coarse)').matches; // 指の画面ではキーの案内を出さない

// ---- Storage ----
function load(key, fallback) {
  try {
    const v = localStorage.getItem(SLUG + ':' + key);
    return v === null ? fallback : JSON.parse(v);
  } catch (e) {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(SLUG + ':' + key, JSON.stringify(value));
  } catch (e) {
    /* storage blocked */
  }
}
function publishRecord(label) {
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label, updatedAt: Date.now() }));
  } catch (e) {
    /* storage blocked */
  }
}
// 履歴書: 勤務先ごとの、最高点とそのときの一言
const career = load('career', {});
const oldBest = load('best', 0);
if (!career.mart && oldBest > 0) career.mart = { best: oldBest, word: '' };
let place = PLACES.find((p) => p.id === load('place', 'mart') && isOpen(p)) || PLACES[0];
/* 前の勤務先で1回でも終わりまで働けば（クビになっても）、次へ転勤できる */
function isOpen(p) {
  const i = PLACES.indexOf(p);
  return i === 0 || !!career[PLACES[i - 1].id];
}
const bestHere = () => (career[place.id] ? career[place.id].best : 0);
function careerLabel() {
  const done = PLACES.filter((p) => career[p.id]);
  if (done.length < 2) return 'さいこう ' + (career.mart ? career.mart.best : 0) + '点';
  return '勤務先' + done.length + 'か所・合計' + done.reduce((n, p) => n + career[p.id].best, 0) + '点';
}
let soundOn = load('sound', true);

// ---- Sound ----
let actx = null;
function audio() {
  if (!soundOn) return null;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) {
    return null;
  }
  return actx;
}
function tone(freq, start, dur, type, vol) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type || 'sine';
  o.frequency.value = freq;
  const t = a.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
const sfx = {
  hello() {
    tone(784, 0, 0.5, 'sine', 0.08);
    tone(659, 0.18, 0.7, 'sine', 0.08);
  },
  good() {
    tone(1046, 0, 0.18, 'triangle', 0.07);
  },
  bump() {
    tone(110, 0, 0.25, 'square', 0.12);
    tone(70, 0.03, 0.3, 'sine', 0.2);
  },
  coo() {
    tone(420, 0, 0.12, 'sine', 0.08);
    tone(380, 0.14, 0.2, 'sine', 0.08);
  },
  scream() {
    tone(880, 0, 0.35, 'triangle', 0.08);
    tone(1180, 0.06, 0.4, 'triangle', 0.07);
  },
  sad() {
    tone(440, 0, 0.25, 'sine', 0.1);
    tone(330, 0.2, 0.45, 'sine', 0.1);
  },
  cat() {
    tone(700, 0, 0.2, 'triangle', 0.09);
    tone(520, 0.16, 0.35, 'triangle', 0.09);
  },
  end() {
    tone(523, 0, 0.3, 'triangle', 0.08);
    tone(659, 0.15, 0.3, 'triangle', 0.08);
    tone(784, 0.3, 0.6, 'triangle', 0.08);
  },
};

// ---- Input: hold to open ----
let holding = false;
let keyHeld = new Set();
let needRelease = false;
const HOLD_KEYS = ['Space', 'Enter', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyF', 'KeyD', 'KeyK'];
let tryHold = false; // はじめの画面でドアを試している
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !sheet.hidden) {
    closeSheet();
    return;
  }
  // ボタンや札の上では、Space と Enter はそのボタンを押す
  const onButton = e.target instanceof HTMLElement && e.target.closest('button');
  if (!sheet.hidden || (onButton && (e.code === 'Space' || e.code === 'Enter'))) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code)) e.preventDefault();
  if (!sheet.hidden) return;
  if (e.code === 'KeyM') {
    toggleSound();
    return;
  }
  if (e.code === 'Escape') {
    toTitle();
    return;
  }
  if (e.repeat) return;
  if (state === 'title' && HOLD_KEYS.includes(e.code) && e.code !== 'Space' && e.code !== 'Enter') {
    keyHeld.add(e.code);
    audio();
    tryHold = true;
    return;
  }
  if (HOLD_KEYS.includes(e.code)) {
    keyHeld.add(e.code);
    byKey = true;
    press();
  }
});
window.addEventListener('keyup', (e) => {
  keyHeld.delete(e.code);
  if (keyHeld.size === 0 && !pointerDown) release();
});
let pointerDown = false;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  byKey = false;
  pointerDown = true;
  const p = toLogical(e);
  if (state === 'over') {
    if (inRect(p, soundRect())) toggleSound();
    else if (inRect(p, retryRect())) press();
    else if (stateTime > 0.6 && inRect(p, careerRect())) openCareer();
    return;
  }
  press();
});
function toggleSound() {
  soundOn = !soundOn;
  save('sound', soundOn);
  paintSound();
}
function inRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}
function retryRect() {
  return { x: 60, y: VH - 184, w: 420, h: 92 };
}
function soundRect() {
  return { x: 330, y: VH - 80, w: 150, h: 68 };
}
function careerRect() {
  return { x: 60, y: VH - 80, w: 262, h: 68 };
}
function up() {
  pointerDown = false;
  if (keyHeld.size === 0) release();
}
window.addEventListener('pointerup', up);
window.addEventListener('pointercancel', up);
window.addEventListener('blur', () => {
  keyHeld.clear();
  up();
});
function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  const dpr = canvas.width / rect.width;
  return {
    x: ((e.clientX - rect.left) * dpr - offsetX) / scale,
    y: ((e.clientY - rect.top) * dpr - offsetY) / scale,
  };
}
function press() {
  audio();
  if (state === 'title') {
    begin();
    return;
  }
  if (state === 'over') {
    if (stateTime > 1.0) {
      startGame();
      needRelease = true;
    }
    return;
  }
  if (!needRelease) holding = true;
}
function release() {
  holding = false;
  tryHold = false;
  needRelease = false;
}

// ---- World layout ----
const DOOR_X = 270;
const DOOR_Y = 406; // the glass line
const GAP = 46; // half width of the opening when fully open
const TEMP_START = 22;
const TEMP_MIN = 15;
const WARM = 0.32; // 閉めていると、1秒にこれだけもどる

// ---- State ----
let state = 'title';
let stateTime = 0;
let t = 0;
let door = 0;
let lastOpenAt = -9; // time the door last reached "open enough"
let wasOpen = false;
let temp = TEMP_START;
let score = 0;
let bumps = 0;
let perfect = 0;
let passes = 0;
let pigeonsIn = 0;
let waste = 0;
let ended = '';
let newBest = false;
let entities = [];
let floaters = [];
let wisps = [];
let cars = [];
let schedule = [];
let bubble = null; // manager's speech
let bumped = []; // ぶつかった人（待たせた長さは e.blocked）
let lastGuest = null; // さいごに通った人
let sendPhoto = null; // 防犯カメラの1枚

const COATS = ['#3b5b7a', '#7a3b3b', '#4c6b47', '#6b5a3e', '#2f2f36', '#8a6d9a', '#a2643a', '#356d70', '#5d5f66'];
const HAIRS = ['#1d1a18', '#2b2420', '#4a3a2c', '#8c8780', '#1d1a18'];
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function person(kind, opts) {
  return Object.assign(
    {
      kind, // 'enter' | 'pass' | 'exit' | 'loiter' | 'drunk' | 'runner' | 'boxes' | 'pigeon' | 'slow'
      x: 0,
      y: 0,
      path: [],
      idx: 0,
      speed: 85,
      wait: 0,
      need: 0.75,
      willCross: false,
      crossed: false,
      blocked: 0,
      bumped: false,
      angry: 0,
      look: null, // point the head turns to
      coat: pick(COATS),
      hair: pick(HAIRS),
      size: 1,
      heading: 0,
      walk: Math.random() * 6,
      inside: false,
      dead: false,
      age: 0,
    },
    opts,
  );
}

function laneY() {
  return rnd(560, 720);
}

function spawn(kind) {
  const fromLeft = Math.random() < 0.5;
  const sx = fromLeft ? -30 : W + 30;
  const ex = fromLeft ? W + 40 : -40;
  const ly = laneY();
  const dir = fromLeft ? 1 : -1;
  const shelf = { x: pick([120, 170, 220, 330]), y: rnd(170, 250) };
  if (kind === 'enter' || kind === 'runner' || kind === 'slow' || kind === 'boxes') {
    const speed = { enter: rnd(80, 100), runner: 210, slow: 52, boxes: 58 }[kind];
    const p = person(kind, {
      x: sx,
      y: ly,
      speed,
      willCross: true,
      need: kind === 'boxes' ? 0.95 : 0.75,
      path: [
        { x: DOOR_X - dir * 70, y: ly },
        { x: DOOR_X - dir * 8, y: ly - 60 },
        { x: DOOR_X, y: Math.min(ly - 120, 480) },
        { x: DOOR_X, y: 330 },
        shelf,
      ],
      size: kind === 'slow' ? 0.95 : 1,
    });
    if (kind === 'slow') p.coat = pick(['#6b5a3e', '#5d5f66', '#7a6a55']);
    if (kind === 'slow') p.hair = '#c9c4bb';
    if (kind === 'runner') p.coat = pick(['#c9542b', '#2f7a8a', '#d0a23a']);
    return p;
  }
  if (kind === 'pass') {
    const feint = Math.random() < 0.45;
    return person('pass', { x: sx, y: ly, speed: rnd(75, 110), path: [{ x: ex, y: ly + rnd(-20, 20) }], feint, phone: !feint && Math.random() < 0.4 });
  }
  if (kind === 'loiter') {
    const px = DOOR_X + (fromLeft ? -62 : 62);
    return person('loiter', {
      x: sx,
      y: ly,
      speed: 80,
      path: [
        { x: px, y: 520 },
        { x: px, y: 452, wait: rnd(2.6, 3.6), look: { x: px, y: 380 } },
        { x: px + dir * 30, y: 540 },
        { x: ex, y: ly },
      ],
    });
  }
  if (kind === 'drunk') {
    return person('drunk', {
      x: sx,
      y: ly,
      speed: 70,
      willCross: true,
      coat: '#5a4a3a',
      path: [
        { x: DOOR_X - dir * 40, y: ly - 30 },
        { x: DOOR_X + dir * 10, y: 452, wait: 1.1, look: { x: DOOR_X, y: 300 } },
        { x: DOOR_X - dir * 50, y: 540, wait: 0.7 },
        { x: DOOR_X, y: 470 },
        { x: DOOR_X, y: 330 },
        shelf,
      ],
    });
  }
  if (kind === 'exit') {
    const p = person('exit', {
      x: 370,
      y: 235,
      speed: rnd(80, 95),
      willCross: true,
      inside: true,
      bag: true,
      path: [
        { x: 380, y: 300 },
        { x: DOOR_X, y: 360 },
        { x: DOOR_X, y: 480 },
        { x: DOOR_X + dir * 60, y: ly },
        { x: ex, y: ly },
      ],
    });
    return p;
  }
  if (kind === 'pigeon') {
    return person('pigeon', {
      x: sx,
      y: rnd(470, 640),
      speed: 46,
      coat: '#8b8f98',
      path: [
        { x: DOOR_X - dir * rnd(30, 90), y: rnd(460, 560) },
        { x: DOOR_X + rnd(-40, 40), y: 432, wait: rnd(1.0, 1.8) },
        { x: DOOR_X + dir * rnd(10, 60), y: rnd(440, 500), wait: rnd(0.8, 1.6) },
        { x: DOOR_X + rnd(-30, 30), y: 430, wait: rnd(0.8, 1.4) },
        { x: ex, y: rnd(500, 700) },
      ],
    });
  }
  return person('pass', { x: sx, y: ly, path: [{ x: ex, y: ly }] });
}

// Night plan: [time, kind]. Fixed teaching moments first, then a weighted mix.
function buildSchedule() {
  const m = MIXES[place.id];
  if (m) {
    const s = m.first.map((x) => x.slice());
    for (let time = m.from; time < place.len - 4; time += rnd(m.gap[0], m.gap[1])) {
      if (!m.skip || !m.skip(time)) s.push([time, pick(m.mix(time / place.len))]);
    }
    return s.sort((a, b) => a[0] - b[0]);
  }
  const s = [
    [1.2, 'enter'],
    [5.5, 'pass'],
    [9.0, 'exit'],
    [12.5, 'enter'],
    [14.0, 'pass'],
    [18.0, 'pigeon'],
  ];
  let time = 21;
  while (time < place.len - 3) {
    const h = time / place.len; // 0 = 22:00, 1 = 6:00
    let mix;
    if (h < 0.25) mix = ['enter', 'enter', 'pass', 'pass', 'exit', 'loiter', 'pigeon'];
    else if (h < 0.5) mix = ['enter', 'pass', 'pass', 'drunk', 'runner', 'exit', 'loiter', 'enter', 'pigeon'];
    else if (h < 0.72) mix = ['enter', 'pass', 'drunk', 'pigeon', 'runner', 'loiter', 'exit'];
    else mix = ['slow', 'enter', 'pass', 'runner', 'pigeon', 'pass', 'slow'];
    s.push([time, pick(mix)]);
    const busy = h > 0.2 && h < 0.55 ? 2.1 : 2.4; // 1.6 では、2時ごろ人が重なって、見分けるより押しつづけるだけになった
    time += rnd(busy * 0.7, busy * 1.4);
  }
  // the 4 a.m. delivery: boxes in, boxes in again
  s.push([place.len * 0.74, 'boxes']);
  s.push([place.len * 0.74 + 9, 'boxes']);
  s.sort((a, b) => a[0] - b[0]);
  return s;
}

function startGame() {
  show('play');
  state = 'playing';
  stateTime = 0;
  t = 0;
  door = 0;
  lastOpenAt = -9;
  wasOpen = false;
  temp = TEMP_START;
  score = 0;
  bumps = 0;
  perfect = 0;
  passes = 0;
  pigeonsIn = 0;
  waste = 0;
  ended = '';
  newBest = false;
  entities = [];
  floaters = [];
  wisps = [];
  bubble = null;
  guide = null;
  note = null;
  bumped = [];
  lastGuest = null;
  sendPhoto = null;
  if (isHere()) resetAnoyo();
  schedule = buildSchedule();
}

function say(text, time) {
  bubble = { text, time: time || 2.2 };
}
function float(x, y, text, color) {
  // ドアのわきに出る言葉は、重ねずに、下へならべる
  const side = (q, h) => Math.abs(q - DOOR_X) < 120 && h > 330 && h < 520;
  if (side(x, y)) for (const f of floaters) if (side(f.x, f.y) && Math.abs(f.y - y) < 32) y = f.y + 34;
  floaters.push({ x, y, text, color: color || '#fff', life: 1.2 });
}

function clockText() {
  if (place.clock) return place.clock(Math.min(t, place.len) / place.len);
  const minutes = Math.floor((Math.min(t, place.len) / place.len) * place.minutes) + place.open;
  const hh = Math.floor(minutes / 60) % 24;
  const mm = minutes % 60;
  return hh + ':' + String(mm).padStart(2, '0');
}

function endGame(why) {
  state = 'over';
  stateTime = 0;
  ended = why;
  holding = false;
  if (why === 'morning') score += 50 + Math.round((temp - TEMP_MIN) * 5);
  score = Math.max(0, Math.round(score));
  const firstHere = !career[place.id];
  if (firstHere || score > career[place.id].best) {
    // はじめての点は、くらべる前の点がないので「さいこう」とは言わない
    newBest = score > 0 && !firstHere;
    career[place.id] = { best: score, word: managerWord() };
    save('career', career);
    if (place.id === 'mart') save('best', score);
    publishRecord(careerLabel());
  }
  const nextPlace = PLACES[PLACES.indexOf(place) + 1];
  // あとから勤務先が増えたとき、もう最後まで働いていた人にも、1度は辞令を出す
  // とちゅうで止められた回には出さない（はじめの画面の「辞令あり」から見られる）
  if (why === 'morning' && nextPlace && !career[nextPlace.id] && (firstHere || load('order', '') !== nextPlace.id)) setTimeout(() => state === 'over' && sheet.hidden && openOrder(nextPlace), 5200);
  sfx.end();
  const where = why === 'morning' ? place.until + '勤めた' : clockText() + 'で止められた';
  const text =
    '「わたしは自動ドア」' + place.name + ' ' + score + '点（' + where + '）\n' +
    'ぴったり ' + perfect + '回・' + bumpWord() + ' ' + bumps + '回・' + place.count(pigeonsIn) + '\n' +
    speaker() + '「' + managerWord() + '」';
  const message = { type: 'arcade:result', slug: SLUG, text };
  try {
    sendPhoto = makePhoto();
    const image = sendPhoto.toDataURL('image/jpeg', 0.85);
    if (image.length < 800000) message.image = image;
  } catch (e) {
    /* 絵が作れなくても、文は送る */
  }
  try {
    if (window.parent !== window) window.parent.postMessage(message, location.origin);
  } catch (e) {
    /* not embedded on the site */
  }
}

const bumpWord = () => place.bumpWord || 'ぶつけた';
function managerWord() {
  if (isHere()) return anoyoWord();
  const w = place.words;
  if (ended === 'cold') return w.cold;
  if (ended === 'bumps') return w.bumps;
  if (pigeonsIn >= 3) return w.many;
  if (waste > 14) return w.waste;
  if (bumps === 0 && pigeonsIn === 0 && waste < 4 && perfect >= passes * 0.6) return w.perfect;
  if (bumps === 0 && pigeonsIn === 0) return w.clean;
  if (pigeonsIn > 0) return w.some;
  return w.plain;
}

// ---- Update ----
function update(dt) {
  stateTime += dt;
  if (state === 'title') {
    updateTitle(dt);
    return;
  }
  if (!FAR[place.id]) updateCars(dt);
  if (state !== 'playing') {
    door = Math.max(0, door - dt * 2.2);
    return;
  }
  t += dt;

  // door motion
  if (holding) door = Math.min(1, door + dt * 3.4);
  else door = Math.max(0, door - dt * 2.3);
  if (door >= 0.75 && !wasOpen) lastOpenAt = t;
  wasOpen = door >= 0.75;

  // schedule
  while (schedule.length && schedule[0][0] <= t) {
    const kind = schedule.shift()[1];
    const came = [].concat(spawnHere(kind));
    meetFirst(kind, came[0]);
    entities.push(...came);
  }

  // entities
  let needed = false;
  for (const e of entities) {
    stepEntity(e, dt);
    const dx = e.x - DOOR_X;
    const dy = e.y - DOOR_Y;
    const d = Math.hypot(dx, dy);
    if (!isSneak(e) && !isEarly(e) && e.kind !== 'ghost' && e.willCross && !e.crossed && d < 95) needed = true;
    if (e.group && e.group.n > 0 && e.group.n < e.group.all) needed = true;
    if (isBird(e) && e.inside && e.willCross && d < 60) needed = true;
    if (e.kind !== 'ghost' && Math.abs(dy) < 26 && Math.abs(dx) < GAP) needed = true;
  }
  entities = entities.filter((e) => !e.dead);

  // warmth
  if (door > 0.05) {
    const rate = needed ? 0.12 : place.rate;
    temp -= door * rate * dt;
    if (!needed) waste += door * dt;
    if (Math.random() < door * dt * 30) wisps.push({ x: DOOR_X + rnd(-GAP, GAP) * door, y: DOOR_Y + 4, vy: rnd(30, 60), vx: rnd(-14, 14), life: 1 });
  } else {
    temp = Math.min(TEMP_START, temp + (place.warm ?? WARM) * dt);
  }
  if (!needed && door > 0.6 && !bubble && temp < 18.5) say(place.low, 1.6);

  // pigeon inside costs a little every second
  for (const e of entities) if (isBird(e) && e.inside) {
    score -= dt * 1.5;
    if ((e.cost = (e.cost ?? 0) + dt) > 2) {
      e.cost = 0;
      float(e.x, e.y - 24, '−3', '#ff8a6a');
    }
  }

  for (const w of wisps) {
    w.y += w.vy * dt;
    w.x += w.vx * dt;
    w.life -= dt * 0.9;
  }
  wisps = wisps.filter((w) => w.life > 0);
  for (const f of floaters) {
    f.y -= 30 * dt;
    f.life -= dt;
  }
  floaters = floaters.filter((f) => f.life > 0);
  if (bubble) {
    bubble.time -= dt;
    if (bubble.time <= 0) bubble = null;
  }
  if (isHere()) updateAnoyo(dt);
  if (isWaiting()) t -= dt; // はじめのお客さんが入るまで、時計は動かない
  updateHints(dt);

  if (temp <= TEMP_MIN) endGame('cold');
  else if (bumps >= 3) endGame('bumps');
  else if (t >= place.len && !entities.some((e) => e.willCross && !e.crossed && !isSneak(e) && !isEarly(e)) && !isMeeting()) endGame('morning');
}

const isBird = (e) => e.kind === 'pigeon' || e.kind === 'gull';
const isSneak = (e) => isBird(e) || e.kind === 'cat';

/* よなかマート以外で来るもの。2人以上の組は配列で返す */
function spawnHere(kind) {
  const dir = Math.random() < 0.5 ? 1 : -1;
  const sx = dir > 0 ? -30 : W + 30;
  const ex = dir > 0 ? W + 40 : -40;
  const ly = laneY();
  const shelf = { x: pick([90, 170, 330]), y: rnd(170, 240) };
  const wayIn = [{ x: DOOR_X - dir * 70, y: ly }, { x: DOOR_X - dir * 8, y: ly - 60 }, { x: DOOR_X, y: Math.min(ly - 120, 480) }, { x: DOOR_X, y: 330 }, shelf];
  const wayOut = [{ x: DOOR_X, y: 352 }, { x: DOOR_X, y: 480 }, { x: DOOR_X + dir * 60, y: ly }, { x: ex, y: ly }];
  const copy = (path) => path.map((p) => ({ ...p }));

  if (isHere()) return spawnAnoyo(kind, { dir, sx, ex, ly, shelf, wayIn, wayOut });
  if (kind === 'dog' || kind === 'nodog') {
    const path = kind === 'dog' ? wayIn : [
      { x: DOOR_X - dir * 70, y: ly },
      { x: DOOR_X, y: 458 },
      { x: DOOR_X - dir * 90, y: 560, wait: 0.5 },
      { x: DOOR_X, y: 462 },
      ...(Math.random() < 0.5 ? [{ x: DOOR_X + dir * 80, y: 570, wait: 0.6 }] : []),
      { x: DOOR_X, y: 470 },
      { x: DOOR_X, y: 330 },
      shelf,
    ];
    const speed = kind === 'dog' ? rnd(76, 94) : 88;
    const dog = person('dog', { x: sx + dir * 54, y: ly, speed, willCross: true, need: 0.5, path: copy(path), coat: pick(['#d99a4e', '#f0e6d4', '#6b4a35', '#3a3a42']), heading: dir > 0 ? 0 : Math.PI });
    const owner = person(kind === 'dog' ? 'owner' : 'nodog', { x: sx, y: ly, speed, willCross: true, path: copy(path), leash: dog });
    return [owner, dog];
  }
  if (kind === 'cat') {
    const home = { x: 60, y: 210 };
    const near = () => DOOR_X + rnd(-30, 30);
    return person('cat', { x: home.x, y: home.y, speed: 78, inside: true, need: 0.3, path: [{ x: near(), y: 372, wait: rnd(1.8, 2.8) }, { x: DOOR_X + pick([-100, 90]), y: 344, wait: rnd(0.6, 1.4) }, { x: near(), y: 372, wait: rnd(1.4, 2.4) }, home] });
  }
  if (kind === 'finder') return person('finder', { x: sx, y: ly, speed: 80, willCross: true, path: wayIn });
  if (kind === 'ghost') return person('ghost', { x: sx, y: ly, speed: 72, willCross: true, need: 0, path: wayIn });
  if (kind === 'ghostout') return person('ghost', { x: 90, y: 200, speed: 72, willCross: true, need: 0, inside: true, path: wayOut });
  if (kind === 'sheet') return person('sheet', { x: sx, y: ly, speed: 78, willCross: true, path: wayIn });
  if (kind === 'sheetout') return person('sheet', { x: 90, y: 200, speed: 78, willCross: true, inside: true, path: wayOut });
  if (kind === 'scream') {
    say('キャー！', 1.4);
    sfx.scream();
    return person('scream', { x: 60, y: 130, speed: 205, willCross: true, inside: true, path: wayOut, coat: pick(['#c9542b', '#2f7a8a', '#d0a23a', '#c2557d']) });
  }
  if (kind === 'scaredy') {
    return person('scaredy', { x: sx, y: ly, speed: 66, willCross: true, path: [{ x: DOOR_X - dir * 70, y: ly }, { x: DOOR_X, y: 468, wait: 0.9 }, { x: DOOR_X - dir * 60, y: 560, wait: 0.6 }, { x: DOOR_X, y: 470 }, { x: DOOR_X, y: 330 }, shelf] });
  }
  if (kind === 'parade' || kind === 'paradein') {
    const out = kind === 'parade';
    const group = { n: 0, all: 8, late: false };
    const list = [];
    for (let i = 0; i < group.all; i++) {
      list.push(person(i ? 'penguin' : 'keeper', {
        x: out ? -34 : sx,
        y: out ? 330 : 610,
        speed: 58,
        willCross: true,
        inside: out,
        need: i ? 0.45 : 0.75,
        wait: i * 0.66 + (i === 7 ? 2.6 : 0),
        lost: i === 7,
        group,
        coat: '#1f6fa8',
        path: out ? copy(wayOut) : [{ x: DOOR_X - dir * 60, y: 610 }, { x: DOOR_X, y: 500 }, { x: DOOR_X, y: 330 }, { x: -40, y: 300 }],
      }));
    }
    return list;
  }
  if (kind === 'gull') return Object.assign(spawn('pigeon'), { kind: 'gull' });
  return spawn(kind);
}

/* ねこ: ドアの前にいるときに開くと、外へ走る */
function stepCat(e) {
  if (e.crossed) return;
  if (!e.willCross && door > 0.45 && Math.abs(e.x - DOOR_X) < 46 && e.y > 345) {
    e.willCross = true;
    e.wait = 0;
    e.speed = 250;
    e.path = [{ x: DOOR_X, y: 470 }, { x: pick([-50, W + 50]), y: rnd(560, 700) }];
    e.idx = 0;
  }
  const near = entities.find((o) => o !== e && !isSneak(o) && o.y < DOOR_Y && Math.hypot(o.x - e.x, o.y - e.y) < 58);
  if ((near && !e.willCross && e.speed < 200) || (e.willCross && e.blocked > 0.5)) {
    e.willCross = false;
    e.wait = 0;
    e.blocked = 0;
    e.speed = 210;
    e.path = [{ x: 60, y: 210 }];
    e.idx = 0;
  }
}

function stepEntity(e, dt) {
  e.age += dt;
  e.angry = Math.max(0, e.angry - dt);
  if (e.kind === 'cat') stepCat(e);
  if (isHere() && stepAnoyo(e)) return;
  if (e.leash && !e.leash.dead && e.leash.held && Math.hypot(e.leash.x - e.x, e.leash.y - e.y) < 40) return;
  if (e.wait > 0) {
    e.wait -= dt;
    return;
  }
  // pigeons outside: a person walking close scares them off for a moment
  if (isBird(e) && !e.inside && !e.willCross) {
    e.scared = Math.max(0, (e.scared || 0) - dt);
    if (e.scared === 0) {
      const near = entities.find((o) => !isSneak(o) && o.kind !== 'penguin' && o.kind !== 'ghost' && Math.hypot(o.x - e.x, o.y - e.y) < 60);
      if (near) {
        const a = Math.atan2(e.y - near.y, e.x - near.x);
        e.path.splice(e.idx, 0, { x: Math.max(20, Math.min(W - 20, e.x + Math.cos(a) * 90)), y: Math.max(440, Math.min(800, e.y + Math.abs(Math.sin(a)) * 90 + 30)) });
        e.wait = 0;
        e.scared = 2;
        e.speed = 120;
        sfx.coo();
      } else if (e.speed > 46) e.speed = 46;
    }
  }
  // pigeons outside: walk in when the door is open right next to them
  if (isBird(e) && !e.inside && !e.willCross && door > 0.5 && Math.abs(e.x - DOOR_X) < 36 && e.y < 452) {
    e.willCross = true;
    e.path = [{ x: DOOR_X + rnd(-10, 10), y: 330 }, { x: rnd(120, 420), y: rnd(150, 300) }];
    e.idx = 0;
    e.speed = 70;
    e.need = 0.4;
  }
  const target = e.path[e.idx];
  if (!target) {
    finishPath(e);
    return;
  }
  let speed = e.speed;
  if (e.kind === 'pass' && e.feint && Math.abs(e.x - DOOR_X) < 110) speed *= 0.6;
  const dx = target.x - e.x;
  const dy = target.y - e.y;
  const d = Math.hypot(dx, dy);
  const step = speed * dt;
  let nx, ny;
  if (d <= step) {
    nx = target.x;
    ny = target.y;
  } else {
    nx = e.x + (dx / d) * step;
    ny = e.y + (dy / d) * step;
  }
  if (d > 0.5) e.heading = Math.atan2(dy, dx);
  if (e.kind === 'drunk') nx += Math.sin(e.age * 3.1) * 18 * dt;

  // door crossing
  const before = e.y - DOOR_Y;
  const after = ny - DOOR_Y;
  const front = isSneak(e) ? 6 : e.kind === 'dog' || e.kind === 'penguin' ? 12 : 16;
  e.held = false;
  if (e.willCross && !e.crossed && Math.abs(e.x - DOOR_X) < GAP) {
    const goingUp = dy < 0;
    const edge = goingUp ? DOOR_Y + front : DOOR_Y - front;
    const reachesEdge = goingUp ? e.y > DOOR_Y && ny <= edge : e.y < DOOR_Y && ny >= edge;
    if (reachesEdge) {
      const need = e.need;
      if (door < need && isEarly(e)) {
        wakeUp(e);
        return;
      }
      if (door < need && e.patient) {
        e.held = true;
        e.x = nx;
        e.y = edge;
        return;
      }
      if (door < need) {
        ny = edge;
        e.blocked += dt;
        e.held = true;
        if (e.kind === 'dog' || e.kind === 'penguin') patient(e);
        else if (isHere() && e.bumped && e.blocked > 4) {
          // 開けるまで、うしろの人も待っている。4秒ごとに、もう1回「しめ出した」に数える（その日が終わらなくなるため）
          e.bumped = false;
          e.blocked = 0;
        } else if (!e.bumped && !isSneak(e)) {
          e.bumped = true;
          e.angry = 2;
          bumps++;
          e.bumpClock = clockText();
          if (!bumped.includes(e)) bumped.push(e);
          score -= 5;
          sfx.bump();
          float(e.x, e.y - 30, 'ゴン', '#ff8a6a');
          say(place.sorry || (bumps >= 3 ? 'またぶつかった！' : 'すみません！'), 1.6);
        }
        if (isBird(e) && !e.inside && e.blocked > 1.2) {
          // gives up and wanders off
          e.willCross = false;
          e.path = [{ x: pick([-40, W + 40]), y: rnd(520, 700) }];
          e.idx = 0;
          e.blocked = 0;
        }
        e.x = nx;
        e.y = ny;
        e.walk += dt * 2;
        return;
      }
    }
    if (Math.sign(before) !== Math.sign(after) && after !== 0) {
      crossDoor(e);
    }
  }
  e.walk += step * 0.12;
  e.x = nx;
  e.y = ny;
  if (d <= step) {
    if (target.wait) e.wait = target.wait;
    e.look = target.look || null;
    e.idx++;
  }
  // where the head looks
  if (!e.look) {
    if (e.kind === 'pass' && e.feint && Math.abs(e.x - DOOR_X) < 140) e.lookAt = { x: DOOR_X, y: 360 };
    else if ((e.kind === 'enter' || e.kind === 'slow' || e.kind === 'boxes' || e.kind === 'owner' || e.kind === 'finder' || e.from) && !e.woke && e.idx === 0 && Math.abs(e.x - DOOR_X) < 200) e.lookAt = { x: DOOR_X, y: 360 };
    else e.lookAt = null;
  } else e.lookAt = e.look;
}

const birdName = () => (place.id === 'suizoku' ? 'カモメ' : 'ハト');
/* 犬とペンギンは、ぶつかっても3秒は待っている（少しだけ点が減る） */
function patient(e) {
  // 待たせすぎは、ぶつけたのと同じ（ずっと開けないと、その日が終わらなくなるため）
  if (e.blocked > 3) {
    e.blocked = 0;
    e.angry = 2;
    bumps++;
    score -= 5;
    sfx.bump();
    float(e.x, e.y - 26, '待たせすぎ', '#ff8a6a');
  }
  if (e.kind === 'dog') {
    if (!e.bumped && e.blocked > 0.5) {
      e.bumped = true;
      score -= 2;
      float(e.x, e.y - 24, 'くぅん', '#fff');
    }
  } else if (!e.group.late) {
    e.group.late = true;
    score -= 5;
    sfx.bump();
    float(e.x, e.y - 26, 'ペタッ', '#ff8a6a');
    say('まだいます！', 1.6);
  }
}

function crossDoor(e) {
  e.crossed = true;
  if (isHere() && crossAnoyo(e)) return;
  if (e.kind === 'ghost') {
    if (door > 0.3) {
      e.sad = true;
      e.speed = 40;
      pigeonsIn++;
      score -= 15;
      sfx.sad();
      float(e.x, DOOR_Y - 34, 'きずついた', '#bfe3ff');
      say('本物だよ……', 1.8);
    } else {
      score += 10;
      float(e.x, DOOR_Y - 34, 'すうっ', '#ffe08a');
      sfx.good();
    }
    e.inside = !e.inside;
    return;
  }
  if (e.kind === 'cat') {
    pigeonsIn++;
    score -= 15;
    e.inside = false;
    sfx.cat();
    float(DOOR_X, DOOR_Y + 40, 'ねこが出た', '#ffd27a');
    say('ねこー！', 2);
    if (t + 9 < place.len - 5) {
      schedule.push([t + 9, 'finder']);
      schedule.sort((a, b) => a[0] - b[0]);
    }
    return;
  }
  if (e.kind === 'dog') {
    e.inside = !e.inside;
    score += 5;
    return;
  }
  if (e.group) {
    e.group.n++;
    if (e.kind === 'penguin') {
      const all = e.group.n === e.group.all;
      score += all ? 20 : 3;
      float(e.x + 34, DOOR_Y - 20, all ? '全員！' : e.group.n - 1 + '羽', '#ffe08a');
      tone(520 + e.group.n * 60, 0, 0.12, 'triangle', 0.06);
      e.inside = !e.inside;
      return;
    }
  }
  if (e.kind === 'finder' && !e.bumped) {
    pigeonsIn = Math.max(0, pigeonsIn - 1);
    float(DOOR_X, DOOR_Y - 60, 'ねこが帰ってきた', '#ffd27a');
  }
  if (isBird(e)) {
    if (!e.inside) {
      e.inside = true;
      pigeonsIn++;
      score -= 15;
      sfx.coo();
      float(DOOR_X, DOOR_Y - 40, birdName() + 'が入った', '#ffd27a');
      say(birdName() + '！', 2);
      // it will want to leave later
      e.path.push({ x: rnd(140, 400), y: rnd(150, 300), wait: rnd(3, 5) });
      e.path.push({ x: DOOR_X, y: 360, wait: 0.3 });
      e.path.push({ x: DOOR_X, y: 470 });
      e.path.push({ x: pick([-40, W + 40]), y: rnd(520, 700) });
      e.willCross = false;
      e.reenterLater = true;
    } else {
      e.inside = false;
      score += 5;
      float(DOOR_X, DOOR_Y + 30, birdName() + 'が出ていった', '#ffd27a');
      say('助かった', 1.4);
    }
    return;
  }
  passes++;
  let gain = 10;
  const late = t - lastOpenAt;
  if (!e.bumped && late < 0.75) {
    gain += 10;
    perfect++;
    float(e.x + 30, e.y, 'ぴったり', '#ffe08a');
    sfx.good();
  }
  if (e.kind === 'runner') gain += 5;
  if (e.kind === 'boxes') gain += 10;
  if (!e.inside) {
    sfx.hello();
    if (!bubble && (e.patient || Math.random() < 0.5)) say(place.hello, 1.6);
  } else if (!bubble && Math.random() < 0.4) say(place.bye, 1.6);
  score += e.bumped ? 3 : gain;
  e.inside = !e.inside;
  if (!e.bumped) lastGuest = { coat: e.coat, hair: e.hair, kind: e.kind, clock: clockText() };
}

function finishPath(e) {
  if (isHere()) {
    finishAnoyo(e);
    return;
  }
  if (isBird(e) && e.reenterLater && e.inside) {
    // walked to the door from inside: now it waits to be let out
    return;
  }
  if (['dog', 'cat', 'ghost', 'penguin', 'keeper', 'finder', 'nodog'].includes(e.kind)) {
    e.dead = true;
    return;
  }
  if (e.inside && !isBird(e)) {
    // shopping, then later leaves through the door
    e.dead = true;
    if (e.kind === 'boxes') return;
    const delay = e.kind === 'drunk' ? rnd(6, 9) : rnd(5, 11);
    if (t + delay < place.len - 2) schedule.push([t + delay, place.id !== 'obake' ? 'exit' : e.kind === 'sheet' ? 'sheetout' : 'scream']);
    schedule.sort((a, b) => a[0] - b[0]);
    return;
  }
  e.dead = true;
}

// when a pigeon inside reaches the door it needs to cross again
function pigeonWantsOut() {
  for (const e of entities) {
    if (isBird(e) && e.inside && e.idx >= 3 && !e.willCross) {
      e.willCross = true;
      e.crossed = false;
      e.need = 0.5;
    }
  }
}

function updateCars(dt) {
  if (Math.random() < dt * 0.25) {
    const left = Math.random() < 0.5;
    const low = VH - OY > 925;
    cars.push({ x: left ? VX - 120 : VX + VW + 120, y: left && low ? 905 : 864, v: (left ? 1 : -1) * rnd(260, 380), color: pick(['#2b3440', '#5a2626', '#e2e2e2', '#3c4a3a']) });
  }
  for (const c of cars) c.x += c.v * dt;
  cars = cars.filter((c) => c.x > VX - 200 && c.x < VX + VW + 200);
}

// ---- Draw ----
const SANS = 'system-ui, sans-serif';
function write(g, s, x, y, size, color, align, weight) {
  g.font = (weight || 800) + ' ' + size + 'px ' + SANS;
  g.textAlign = align || 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = color;
  g.fillText(s, x, y);
}
function fit(g, s, x, y, size, max, color) {
  g.font = '800 ' + size + 'px ' + SANS;
  while (size > 20 && g.measureText(s).width > max) g.font = '800 ' + --size + 'px ' + SANS;
  g.textAlign = 'center';
  g.fillStyle = color;
  g.fillText(s, x, y);
}
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (state === 'title') {
    drawTip();
    drawFront();
    return;
  }
  ctx.fillStyle = place.colors.sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  ctx.save();
  ctx.translate(0, OY);
  drawWorld();
  ctx.restore();
  if (state === 'over') drawOver();
  else drawHud();
  drawTip();
}

function drawSky(g, x, y, w, h) {
  g.fillStyle = place.colors.sky;
  g.fillRect(x, y, w, h);
  if (!place.colors.night) return;
  for (let i = 0; i < 60; i++) {
    const sx = x + ((i * 137.5) % w);
    const sy = y + ((i * 71.3) % h);
    g.fillStyle = i % 7 ? '#59607e' : '#c9cce0';
    g.fillRect(sx, sy, i % 7 ? 2 : 3, i % 7 ? 2 : 3);
  }
}
// 看板
function drawSign(g, x, y, w, h) {
  const c = place.colors;
  g.fillStyle = c.sign;
  g.fillRect(x, y, w, h);
  g.fillStyle = c.stripe;
  g.fillRect(x, y + h - h * 0.14, w, h * 0.14);
  const size = Math.min(34, h * 0.5);
  write(g, place.name, x + w / 2, y + h * 0.43 + size * 0.36, size, c.signInk);
}

function drawMart(L, R) {
  ctx.strokeStyle = 'rgba(0,0,0,0.05)';
  for (let x = -Math.ceil(-L / 36) * 36; x < R; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 84);
    ctx.lineTo(x, 400);
    ctx.stroke();
  }
  // shelves
  const shelfColors = ['#d24a3a', '#e7b83f', '#4f8a5b', '#3e6fa3', '#f0ede5', '#a65b9b'];
  const shelves = [
    { x: 70, y: 140, w: 34, h: 170 },
    { x: 150, y: 140, w: 34, h: 170 },
    { x: 230, y: 140, w: 34, h: 130 },
  ];
  for (let x = -60; x > L - 34; x -= 80) shelves.push({ x, y: 140, w: 34, h: 170 });
  for (let x = 570; x < R; x += 80) shelves.push({ x, y: 140, w: 34, h: 170 });
  for (const s of shelves) {
    ctx.fillStyle = '#b9b2a2';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    for (let i = 0; i < s.h / 14 - 1; i++) {
      const k = Math.abs(s.x);
      ctx.fillStyle = shelfColors[(i + k) % shelfColors.length];
      ctx.fillRect(s.x + 3, s.y + 4 + i * 14, 12, 9);
      ctx.fillStyle = shelfColors[(i * 3 + k + 2) % shelfColors.length];
      ctx.fillRect(s.x + 19, s.y + 4 + i * 14, 12, 9);
    }
  }
  // drink coolers along the top
  ctx.fillStyle = '#cfd8dc';
  ctx.fillRect(20, 92, 300, 26);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = shelfColors[i % shelfColors.length];
    ctx.fillRect(28 + i * 24, 98, 12, 14);
  }
  // counter and manager
  ctx.fillStyle = '#7b6a52';
  ctx.fillRect(400, 150, 30, 150);
  ctx.fillStyle = '#2d2a26';
  ctx.fillRect(404, 190, 22, 16);
}

function drawWorld() {
  const L = VX;
  const R = VX + VW;
  const bottom = Math.max(H, VH - OY);
  // outside: sidewalk
  const C = place.colors;
  ctx.fillStyle = C.out;
  ctx.fillRect(L, 412, VW, 418);
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  for (let y = 470; y < 830; y += 60) {
    ctx.beginPath();
    ctx.moveTo(L, y);
    ctx.lineTo(R, y);
    ctx.stroke();
  }
  for (let x = 30 - Math.ceil((30 - L) / 60) * 60; x < R; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 412);
    ctx.lineTo(x, 830);
    ctx.stroke();
  }
  // curb and road
  ctx.fillStyle = C.edge;
  ctx.fillRect(L, 822, VW, 12);
  ctx.fillStyle = C.far;
  ctx.fillRect(L, 834, VW, bottom - 834);
  if (FAR[place.id]) FAR[place.id](ctx, L, R, 834, bottom);
  else {
    ctx.fillStyle = C.night ? '#4a4a3a' : '#d9d6c4';
    for (let x = -20 - Math.ceil(-L / 80) * 80; x < R; x += 80) ctx.fillRect(x, 884, 40, 4);
    for (const c of cars) drawCar(c);
  }

  // light from the store window
  const glow = C.night ? 0.55 + door * 0.45 : 0;
  const g = ctx.createLinearGradient(0, 412, 0, 640);
  g.addColorStop(0, 'rgba(255,236,190,' + 0.22 * glow + ')');
  g.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(L, 412, VW, 228);
  if (door > 0 && C.night) {
    const rg = ctx.createRadialGradient(DOOR_X, 412, 10, DOOR_X, 412, 120 + 120 * door);
    rg.addColorStop(0, 'rgba(255,230,170,' + 0.35 * door + ')');
    rg.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(L, 412, VW, 320);
  }
  // door mat
  ctx.fillStyle = C.mat;
  ctx.fillRect(DOOR_X - 60, 414, 120, 40);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(DOOR_X - 60, 414, 120, 40);
  drawBeam();

  // 上: 夜空と看板
  if (OY > 0) {
    drawSky(ctx, L, -OY, VW, OY + 84);
    const top = Math.max(84 - OY, 20);
    if (84 - top >= 30) drawSign(ctx, L, top, VW, 84 - top);
  }
  // inside
  ctx.fillStyle = C.floor;
  ctx.fillRect(L, 84, VW, 316);
  if (INSIDE[place.id]) INSIDE[place.id](ctx, L, R);
  else drawMart(L, R);
  drawEntity({ x: 470, y: 220, heading: Math.PI, ...place.staff, size: 1.05, walk: 0, lookAt: bubble ? { x: DOOR_X, y: DOOR_Y } : null, kind: 'staff' });
  if (isHere()) {
    drawBench(ctx);
    for (const e of entities) if (e.line) drawLifeLine(ctx, e);
  }
  // センサー。人の下にかくれてよい（顔の上に出さない）
  disc(ctx, DOOR_X, 380, 13, 13, '#14181d');
  disc(ctx, DOOR_X, 380, 7.5, 7.5, holding ? '#ff4b32' : '#7a2f26');
  // pigeons and people (inside first, so the wall covers them nicely)
  const sorted = entities.slice().sort((a, b) => a.y - b.y);
  for (const e of sorted) if (e.y < DOOR_Y) drawEntity(e);

  drawGlass(L, R);

  for (const e of sorted) if (e.y >= DOOR_Y) drawEntity(e);

  // warm air leaving
  for (const w of wisps) disc(ctx, w.x, w.y, 6 + (1 - w.life) * 10, 6 + (1 - w.life) * 10, 'rgba(255,240,210,' + Math.max(0, 0.18 * w.life) + ')');

  // floaters
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.5);
    ctx.font = 'bold 28px sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    const half = ctx.measureText(f.text).width / 2 + 8;
    // ドアの上には書かない。右のわきに出す
    const fx = Math.max(half, Math.min(W - half, Math.abs(f.x - DOOR_X) < 120 && f.y > 330 && f.y < 520 ? DOOR_X + GAP + 24 + half : f.x));
    ctx.strokeText(f.text, fx, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, f.y);
  }
  ctx.globalAlpha = 1;

  if (isHere()) drawTalk(ctx);
  // manager's speech
  if (bubble && state === 'playing') {
    ctx.font = 'bold 22px sans-serif';
    const tw = ctx.measureText(bubble.text).width;
    const bx = Math.min(W - tw / 2 - 18, 455);
    const by = 140;
    box(ctx, bx - tw / 2 - 14, by - 24, tw + 28, 38, 19, '#fff');
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(462, by + 12);
    ctx.lineTo(468, by + 30);
    ctx.lineTo(478, by + 12);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1c1a17';
    ctx.fillText(bubble.text, bx, by + 3);
  }
}

/** ポスターとおなじ、黒いわくに水色のガラス。黒いけたのまん中に、赤いセンサー。 */
function drawGlass(L, R) {
  const C = place.colors;
  const pane = (x, w) => {
    if (w < 1) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 397, w, 19);
    ctx.clip();
    ctx.fillStyle = '#bfe3ec';
    ctx.fillRect(x, 397, w, 19);
    ctx.fillStyle = '#e2f4f8';
    for (let k = Math.floor(x / 74) * 74; k < x + w; k += 74) {
      ctx.beginPath();
      ctx.moveTo(k + 18, 416);
      ctx.lineTo(k + 34, 397);
      ctx.lineTo(k + 52, 397);
      ctx.lineTo(k + 36, 416);
      ctx.fill();
    }
    ctx.restore();
  };
  ctx.fillStyle = '#14181d';
  ctx.fillRect(L, 391, VW, 31);
  pane(L, DOOR_X - 2 * GAP - 6 - L);
  pane(DOOR_X + 2 * GAP + 6, R - DOOR_X - 2 * GAP - 6);
  // 戸が開いてかくれる所
  ctx.fillStyle = '#5f7f8c';
  ctx.fillRect(DOOR_X - 2 * GAP - 2, 397, GAP, 19);
  ctx.fillRect(DOOR_X + GAP + 2, 397, GAP, 19);
  // ガラスのはり紙
  ctx.fillStyle = C.stripe;
  ctx.fillRect(DOOR_X - 146, 397, 34, 19);
  ctx.fillRect(DOOR_X + 112, 397, 34, 19);
  // 開いたところは、床が見える
  const slide = door * GAP;
  if (slide > 0) {
    ctx.fillStyle = C.night ? '#fff0c0' : C.floor;
    ctx.fillRect(DOOR_X - slide, 391, slide * 2, 31);
  }
  pane(DOOR_X - GAP - slide, GAP - 2);
  pane(DOOR_X + slide + 2, GAP - 2);
}
/** センサーの光。この中に通る人がいるときだけ、開けていても、ほとんど冷えない（update の needed とおなじ広さ） */
function drawBeam() {
  const on = state === 'playing' && holding;
  ctx.save();
  ctx.globalAlpha = on ? 0.95 : place.colors.night ? 0.3 : 0.38;
  ctx.fillStyle = '#ffd84a';
  ctx.beginPath();
  ctx.moveTo(DOOR_X - 16, 420);
  ctx.lineTo(DOOR_X + 16, 420);
  ctx.lineTo(DOOR_X + 66, 488);
  ctx.quadraticCurveTo(DOOR_X, 516, DOOR_X - 66, 488);
  ctx.fill();
  ctx.restore();
}

function drawCar(c) {
  const dir = Math.sign(c.v);
  ctx.fillStyle = c.color;
  ctx.fillRect(c.x - 60, c.y - 22, 120, 44);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(c.x - 20 + dir * 10, c.y - 18, 40, 36);
  const hx = c.x + dir * 60;
  const lg = ctx.createLinearGradient(hx, 0, hx + dir * 140, 0);
  lg.addColorStop(0, 'rgba(255,250,220,0.35)');
  lg.addColorStop(1, 'rgba(255,250,220,0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(hx, c.y - 18);
  ctx.lineTo(hx + dir * 140, c.y - 40);
  ctx.lineTo(hx + dir * 140, c.y + 40);
  ctx.lineTo(hx, c.y + 18);
  ctx.fill();
}

function drawEntity(e) {
  if (e.leash && !e.leash.dead) stroke(ctx, '#c23b36', 3, `M${e.x} ${e.y}L${e.leash.x} ${e.leash.y}`);
  ctx.save();
  // 横に広い画面では、店の間口の外から少しずつ現れる
  if (VX < -1 && e.kind !== 'staff') ctx.globalAlpha = Math.max(0, Math.min(1, Math.min(e.x + 30, W + 30 - e.x) / 60));
  const big = TALL ? 1.62 : 1.75;
  ctx.translate(e.x, e.y);
  ctx.scale(big, big);
  ctx.translate(-e.x, -e.y);
  if (e.kind === 'pigeon') drawPigeon(e);
  else if (ABOVE[e.kind]) {
    ctx.translate(e.x, e.y);
    ctx.rotate(e.heading);
    ABOVE[e.kind](ctx, e);
    if (e.angry > 0) write(ctx, '！', 0, -26, 24, '#ff8a6a');
  } else {
    drawHuman(e);
    if (e.angry > 0) {
      ctx.fillStyle = '#ff8a6a';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('！', e.x + 18, e.y - 22);
    }
  }
  ctx.restore();
}

function drawHuman(e) {
  const s = e.size || 1;
  const shake = e.angry > 1.6 ? Math.sin(e.angry * 60) * 2 : e.kind === 'scaredy' && !e.crossed ? Math.sin(e.age * 40) * 1.2 : 0;
  ctx.save();
  ctx.translate(e.x + shake, e.y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(4, 6, 22 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(e.heading + Math.PI / 2 + (e.woke ? Math.PI : 0));
  // feet
  const sw = Math.sin(e.walk) * 6;
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-9 * s, -sw - 4, 6 * s, 9);
  ctx.fillRect(3 * s, sw - 4, 6 * s, 9);
  // body
  disc(ctx, 0, 0, 19.6 * s, 12.6 * s, '#fff6dc'); // うすいふち。重なっても、1人ずつに見える
  disc(ctx, 0, 0, 18 * s, 11 * s, e.coat);
  if (e.kind === 'boxes') {
    ctx.fillStyle = '#b98a52';
    ctx.fillRect(-16, -34, 32, 26);
    ctx.strokeStyle = '#8a6438';
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -34, 32, 26);
    ctx.beginPath();
    ctx.moveTo(-16, -21);
    ctx.lineTo(16, -21);
    ctx.stroke();
  }
  if (e.bag) {
    ctx.fillStyle = place.id === 'vet' ? '#e8894a' : '#f4f4f0';
    ctx.fillRect(16 * s, -4, 9, 12);
  }
  if (e.kind === 'finder') {
    disc(ctx, 0, -17, 13, 8, '#5b5f6b');
    disc(ctx, 10, -22, 6.5, 6.5, '#5b5f6b');
    disc(ctx, 12, -26, 1.6, 1.6, '#f6d743');
  }
  if (e.kind === 'keeper') {
    disc(ctx, 20, -6, 8, 8, '#8fa3b0');
    disc(ctx, 20, -6, 5.5, 5.5, '#dfeaf0');
  }
  if (e.phone) {
    ctx.fillStyle = '#9fd3ff';
    ctx.fillRect(-4, -18, 8, 6);
  }
  ctx.restore();
  // head (does not rotate with body: it looks)
  if (e.scarf) disc(ctx, e.x + shake, e.y, 13.5 * s, 13 * s, '#f2c230');
  let ha = e.heading;
  if (e.woke) ha += Math.PI;
  if (e.lookAt) ha = Math.atan2(e.lookAt.y - e.y, e.lookAt.x - e.x);
  ctx.save();
  ctx.translate(e.x + shake, e.y);
  // 鼻。かみの毛のない側といっしょに、どっちを見ているかを言う
  disc(ctx, Math.cos(ha) * 10 * s, Math.sin(ha) * 10 * s, 2.7, 2.7, e.kind === 'drunk' ? '#d9705c' : '#f3cfa8');
  disc(ctx, 0, 0, 10 * s, 10 * s, e.kind === 'drunk' ? '#e9957e' : '#f3cfa8');
  // hair on the back half, so the bare face shows which way they look
  ctx.fillStyle = e.hair;
  ctx.beginPath();
  ctx.arc(-Math.cos(ha) * 1.5, -Math.sin(ha) * 1.5, 10 * s, ha + Math.PI * 0.6, ha + Math.PI * 1.4);
  ctx.closePath();
  ctx.fill();
  for (const k of [-0.52, 0.52]) disc(ctx, Math.cos(ha + k) * 7.2 * s, Math.sin(ha + k) * 7.2 * s, 1.5, 1.5, '#2a1f1a');
  if (e.hat) {
    disc(ctx, 0, 0, 15, 15, '#d9b873');
    disc(ctx, 0, 0, 6, 6, '#b98f45');
  }
  ctx.restore();
}

function drawPigeon(e) {
  const hop = Math.abs(Math.sin(e.age * 9)) * (e.wait > 0 ? 0 : 3);
  ctx.save();
  ctx.translate(e.x, e.y - hop);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(2, hop + 4, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(e.heading);
  ctx.fillStyle = '#8b8f98';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5f6670';
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-10, 6);
  ctx.fill();
  const peck = e.wait > 0 ? Math.max(0, Math.sin(e.age * 7)) * 4 : 0;
  ctx.fillStyle = '#4f6b6a';
  ctx.beginPath();
  ctx.arc(11 + peck, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a33a';
  ctx.fillRect(16 + peck, -1.5, 5, 3);
  ctx.restore();
}

function drawHud() {
  ctx.fillStyle = 'rgba(16,19,34,0.94)';
  ctx.fillRect(VX, 0, VW, 84);
  write(ctx, clockText(), 20, 50, 36, '#f3efe6', 'left');
  write(ctx, place.until, 20, 76, 21, '#c2bdb3', 'left', 500);
  // temperature
  const tx = 160;
  const cold = temp < 17.5;
  write(ctx, place.gauge(temp), tx, 44, cold && place.id === 'mart' ? 21 : 25, cold ? '#ff8a6a' : '#f3efe6', 'left');
  box(ctx, tx, 56, 160, 12, 6, '#3a3e4e');
  const tw = (160 * (temp - TEMP_MIN)) / (TEMP_START - TEMP_MIN);
  if (tw > 2) box(ctx, tx, 56, tw, 12, 6, cold ? '#ff6b3d' : '#f0b24a');
  write(ctx, Math.max(0, Math.round(score)) + '点', W - 20, 44, 28, '#f3efe6', 'right');
  write(ctx, bumpWord() + ' ' + bumps + ' / 3', W - 20, 74, 21, bumps > 0 ? '#ff8a6a' : '#c2bdb3', 'right', 500);

  // the button
  box(ctx, 90, VH - 62, W - 180, 50, 25, holding ? '#ffd84a' : 'rgba(20,24,29,0.86)');
  write(ctx, holding ? 'ひらいています' : '押しているあいだ ひらく', W / 2, VH - 29, 22, holding ? '#1c1a17' : '#f3efe6');
}

// ---- 正面から見た人とハト（はじめの画面と、防犯カメラの絵で使う） ----
// o: { coat, hair, kind, face: 'wait' | 'happy' | 'squish' }
function frontPerson(g, x, feet, h, o) {
  const u = h / 100;
  const face = o.face || 'wait';
  const sq = face === 'squish';
  g.save();
  g.translate(x, feet);
  g.scale(u, u);
  disc(g, 0, 0, 26, 4, 'rgba(0,0,0,0.3)');
  box(g, -13, -30, 11, 30, 3, '#20222b');
  box(g, 2, -30, 11, 30, 3, '#20222b');
  box(g, -20, -68, 40, 44, 13, o.coat);
  const skin = o.kind === 'drunk' ? '#e9a38e' : '#eccbaa';
  const hair = o.kind === 'slow' ? '#d8d4cc' : o.hair;
  // 腕
  g.strokeStyle = o.coat;
  g.lineCap = 'round';
  g.lineWidth = 10;
  g.beginPath();
  if (sq) {
    g.moveTo(-16, -60);
    g.lineTo(-34, -70);
    g.moveTo(16, -60);
    g.lineTo(34, -70);
  } else {
    g.moveTo(-17, -60);
    g.lineTo(-24, -34);
    g.moveTo(17, -60);
    g.lineTo(24, -34);
  }
  g.stroke();
  if (sq) {
    // ガラスに開いた手のひら
    for (const d of [-1, 1]) {
      disc(g, d * 36, -74, 8, 9, skin);
      for (let i = -2; i <= 2; i++) disc(g, d * 36 + i * 3.8, -84 + Math.abs(i), 2.2, 4.5, skin);
    }
  }
  disc(g, 0, -83, sq ? 19 : 16, sq ? 16 : 17, skin);
  g.fillStyle = hair;
  g.beginPath();
  g.ellipse(0, -87, sq ? 20 : 17, 15, 0, Math.PI * 1.02, Math.PI * 1.98);
  g.fill();
  g.strokeStyle = '#2a211c';
  g.lineWidth = 2;
  if (sq) {
    // つぶれた顔
    g.beginPath();
    g.moveTo(-11, -87);
    g.lineTo(-5, -83);
    g.lineTo(-11, -80);
    g.moveTo(11, -87);
    g.lineTo(5, -83);
    g.lineTo(11, -80);
    g.stroke();
    disc(g, 1, -77, 7, 5, '#e3a48c');
    disc(g, -1, -77, 1.3, 1.8, '#7a4a3a');
    disc(g, 3.5, -77, 1.3, 1.8, '#7a4a3a');
    disc(g, -2, -70, 6, 2.6, '#8a3b32');
    disc(g, -13, -76, 4, 2.5, 'rgba(220,90,70,0.6)');
    disc(g, 13, -76, 4, 2.5, 'rgba(220,90,70,0.6)');
  } else if (face === 'sleep') {
    g.beginPath();
    g.arc(-6, -83, 3.4, 0.2, Math.PI - 0.2);
    g.moveTo(9.3, -82);
    g.arc(6, -83, 3.4, 0.2, Math.PI - 0.2);
    g.stroke();
    disc(g, 0, -73, 2.6, 3, '#8a3b32');
  } else if (face === 'happy') {
    g.beginPath();
    g.arc(-6, -81, 3, Math.PI, 0);
    g.moveTo(9, -81);
    g.arc(6, -81, 3, 0, Math.PI, true);
    g.moveTo(-5, -74);
    g.quadraticCurveTo(0, -69, 5, -74);
    g.stroke();
  } else {
    disc(g, -6, -82, 2.2, 2.2, '#2a211c');
    disc(g, 6, -82, 2.2, 2.2, '#2a211c');
    g.beginPath();
    g.moveTo(-3, -73);
    g.lineTo(3, -73);
    g.stroke();
  }
  if (o.kind === 'boxes') {
    box(g, -24, -60, 48, 34, 2, '#b98a52');
    g.fillStyle = '#d8b27a';
    g.fillRect(-4, -60, 8, 34);
    disc(g, -24, -42, 5, 6, skin);
    disc(g, 24, -42, 5, 6, skin);
  } else if (o.bag) {
    box(g, 17, -36, 18, 22, 4, '#f4f4f0');
  }
  g.restore();
}
function frontPigeon(g, x, feet, h, flip) {
  const u = h / 60;
  g.save();
  g.translate(x, feet);
  g.scale(flip ? -u : u, u);
  disc(g, 0, 0, 22, 4, 'rgba(0,0,0,0.25)');
  g.strokeStyle = '#d9804a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-6, -12);
  g.lineTo(-7, 0);
  g.moveTo(8, -12);
  g.lineTo(9, 0);
  g.stroke();
  disc(g, 0, -24, 22, 16, '#9499a6');
  disc(g, -9, -23, 15, 9, '#6c7280');
  disc(g, 8, -37, 11, 14, '#5f8280');
  disc(g, 10, -48, 11, 10, '#8e94a2');
  disc(g, 6, -50, 3.6, 3.6, '#f29b32');
  disc(g, 15, -50, 3.6, 3.6, '#f29b32');
  disc(g, 6, -50, 1.6, 1.6, '#17171a');
  disc(g, 15, -50, 1.6, 1.6, '#17171a');
  g.fillStyle = '#e8b13a';
  g.beginPath();
  g.moveTo(8, -47);
  g.lineTo(14, -47);
  g.lineTo(11, -40);
  g.fill();
  g.restore();
}

const FRONT = {
  person: (g, x, f, h, flip) => frontPerson(g, x, f, h, { coat: '#3b5b7a', hair: '#1d1a18' }),
  person2: (g, x, f, h) => frontPerson(g, x, f, h, { coat: '#7a3b3b', hair: '#4a3a2c' }),
  runner: (g, x, f, h) => frontPerson(g, x, f, h, { coat: '#c9542b', hair: '#4a3a2c' }),
  slow: (g, x, f, h) => frontPerson(g, x, f, h, { coat: '#6b5a3e', hair: '#d8d4cc', kind: 'slow' }),
  pigeon: (g, x, f, h, flip) => frontPigeon(g, x, f, h, flip),
  dog: (g, x, f, h, flip) => frontDog(g, x, f, h, { flip }),
  dogsad: (g, x, f, h, flip) => frontDog(g, x, f, h, { flip, sad: true }),
  cat: (g, x, f, h, flip) => frontCat(g, x, f, h, { flip }),
  ghost: (g, x, f, h, flip) => frontGhost(g, x, f, h, { flip }),
  ghostsad: (g, x, f, h, flip) => frontGhost(g, x, f, h, { flip, sad: true }),
  sheet: (g, x, f, h, flip) => frontSheet(g, x, f, h, { flip }),
  penguin: (g, x, f, h, flip) => frontPenguin(g, x, f, h, { flip }),
  penguinaway: (g, x, f, h) => frontPenguin(g, x, f, h, { away: true }),
  gull: (g, x, f, h, flip) => frontGull(g, x, f, h, { flip }),
  done: (g, x, f, h) => frontPerson(g, x, f, h, { coat: '#a2643a', hair: '#d8d4cc', bag: true, face: 'happy' }),
  early: (g, x, f, h) => frontEarly(g, x, f, h),
  obon: (g, x, f, h, flip) => frontObon(g, x, f, h, { flip }),
};
const TALLNESS = { done: 0.62, early: 0.64, obon: 0.6, person: 0.64, person2: 0.64, runner: 0.64, slow: 0.6, pigeon: 0.26, dog: 0.4, dogsad: 0.4, cat: 0.36, ghost: 0.62, sheet: 0.66, penguin: 0.44, penguinaway: 0.44, gull: 0.34 };

/* 建物の中のかざり（正面から）。棚・ペットのかご・ちょうちん・水槽 */
function goods(g, x, y, w, h) {
  const id = place.id;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  if (id === 'suizoku') {
    g.fillStyle = '#1470a8';
    g.fillRect(x, y, w, h);
    for (let i = 0; i < (w * h) / 5200; i++) {
      const dir = i % 2 ? 1 : -1;
      const fx = x + 24 + ((i * 83) % Math.max(1, w - 30));
      const fy = y + 24 + ((i * 57) % Math.max(1, h - 60));
      const c = ['#ffd84a', '#ff8f6b', '#d9f0ff'][i % 3];
      disc(g, fx, fy, 15, 9, c);
      shape(g, c, `M${fx - dir * 11} ${fy}l${-dir * 13} -9v18Z`);
      disc(g, fx + dir * 8, fy - 2, 2, 2, '#17171a');
    }
    for (let i = 0; i < w / 34; i++) stroke(g, '#2f9a78', 8, `M${x + 14 + i * 34} ${y + h}q-12 -16 0 -30t0 -${20 + ((i * 13) % 24)}`);
  } else if (id === 'anoyo') {
    g.fillStyle = '#ffd6de';
    g.fillRect(x, y, w, h);
    for (let i = 0; i * 96 < w + 60; i++) {
      cloud(g, x + 34 + i * 96, y + 40 + (i % 2) * 54, 0.9);
      cloud(g, x + 4 + i * 96, y + h - 4, 1.4);
      flower(g, x + 26 + i * 48, y + h - 46 - (i % 2) * 20, 1.7);
    }
  } else if (id === 'obake') {
    g.fillStyle = '#1b1329';
    g.fillRect(x, y, w, h);
    for (let i = 0; i * 74 < w; i++) {
      const lx = x + 34 + i * 74;
      const ly = y + 46 + (i % 2) * 28;
      stroke(g, '#0d0a14', 3, `M${lx} ${y}V${ly - 20}`);
      disc(g, lx, ly, 34, 36, 'rgba(255,150,70,0.16)');
      disc(g, lx, ly, 17, 21, '#e8743c');
      box(g, lx - 10, ly - 24, 20, 6, 2, '#7c2f1c');
      box(g, lx - 10, ly + 18, 20, 6, 2, '#7c2f1c');
      const gy = y + h - 30 - ((i * 31) % 40);
      disc(g, lx - 8, gy, 4, 5, '#f6e27a');
      disc(g, lx + 8, gy, 4, 5, '#f6e27a');
    }
  } else {
    const vet = id === 'vet';
    const rows = vet ? 3 : 4;
    g.fillStyle = vet ? '#e2f1ea' : '#efe8d6';
    g.fillRect(x, y, w, h);
    const rh = h / rows;
    for (let row = 0; row < rows; row++) {
      const base = y + rh * (row + 1) - 8;
      g.fillStyle = vet ? '#8fc4ad' : '#b9b2a2';
      g.fillRect(x, base, w, 5);
      const step = vet ? 62 : 17;
      for (let k = 0; k * step < w; k++) {
        const bx = x + 6 + k * step;
        if (!vet) {
          const hh = Math.min(rh - 14, rh * 0.5 + ((k * 7 + row * 5) % 16));
          box(g, bx, base - hh, 12, hh, 3, COLORS_GOODS[(k + row * 2) % COLORS_GOODS.length]);
          continue;
        }
        const hh = rh - 22;
        box(g, bx, base - hh, 52, hh, 8, ['#e8894a', '#5a8fd0', '#d0698f'][(k + row) % 3]);
        box(g, bx + 8, base - hh + 10, 36, hh - 18, 6, '#2b3a36');
        if ((k + row) % 2) {
          disc(g, bx + 20, base - hh / 2, 3, 3, '#f6d743');
          disc(g, bx + 32, base - hh / 2, 3, 3, '#f6d743');
        }
        for (let b = 1; b < 4; b++) (g.fillStyle = 'rgba(255,255,255,0.7)'), g.fillRect(bx + 8 + b * 9, base - hh + 10, 2.4, hh - 18);
      }
    }
  }
  g.restore();
}

// ---- はじめの画面: いまの勤務先の正面。長押しで、ほんとうに開く ----
const front = document.getElementById('front');
const fctx = front.getContext('2d');
const art = document.querySelector('.poster-art');
const tv = { n: 0, door: 0, phase: 'wait', p: 0, tried: false };
function updateTitle(dt) {
  tv.door = tryHold ? Math.min(1, tv.door + dt * 3.4) : Math.max(0, tv.door - dt * 2.3);
  if (tryHold) tv.tried = true;
  const who = place.guests[tv.n % place.guests.length];
  if (tv.phase === 'wait' && tv.door >= 0.75) {
    tv.phase = 'in';
    tv.p = 0;
    if (who !== place.intruder) sfx.hello();
    else ({ ghost: sfx.sad, cat: sfx.cat, early: sfx.sad })[who] ? { ghost: sfx.sad, cat: sfx.cat, early: sfx.sad }[who]() : sfx.coo();
  } else if (tv.phase === 'in') {
    tv.p += dt / 1.4;
    if (tv.p >= 1) {
      tv.phase = 'come';
      tv.p = 0;
      tv.n++;
    }
  } else if (tv.phase === 'come') {
    tv.p += dt / 0.9;
    if (tv.p >= 1) tv.phase = 'wait';
  }
}
const OOPS = { pigeon: 'ハトは入れないで！', cat: 'うちのねこー！', ghost: '本物だよ……', gull: '魚がねらわれる！', early: 'まだ早いですよ！' };

function drawFront() {
  const g = fctx;
  const dpr = window.devicePixelRatio || 1;
  const r = art.getBoundingClientRect();
  const cw = window.innerWidth;
  const ch = window.innerHeight;
  if (front.width !== Math.round(cw * dpr) || front.height !== Math.round(ch * dpr)) {
    front.width = Math.round(cw * dpr);
    front.height = Math.round(ch * dpr);
  }
  const C = place.colors;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSky(g, 0, 0, cw, ch);
  const wide = r.width < cw - 60; // 横長: 絵は右がわ
  const k = Math.max(0.34, Math.min(1.5, r.width / 460, r.height / 470));
  const floor = r.bottom - 40 * k;
  // 前の歩道
  g.fillStyle = C.out;
  g.fillRect(0, floor, cw, ch - floor);
  g.save();
  g.translate(r.left + r.width / 2, floor);
  g.scale(k, k);
  const L = wide ? -Math.min(300, r.width / k / 2 - 6) : -(r.left + r.width / 2) / k - 2;
  const R = (cw - r.left - r.width / 2) / k + 2;
  const room = r.height / k - 40; // 使える高さ
  const dh = Math.min(400, room - 92);
  const top = -dh;
  const dw = 122;
  // 建物と看板
  g.fillStyle = C.wall;
  g.fillRect(L, top - 14, R - L, dh + 14);
  drawSign(g, L, top - 82, R - L, 70);
  // 左右の窓
  goods(g, L, top + 12, -dw - 14 - L, dh - 70);
  goods(g, dw + 14, top + 12, R - dw - 14, dh - 70);
  // 出入口の中
  g.fillStyle = place.id === 'obake' ? '#241a36' : C.floor;
  g.fillRect(-dw, top, dw * 2, dh);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.fillRect(-dw, -dh * 0.24, dw * 2, dh * 0.24);
  goods(g, -dw + 14, top + dh * 0.2, 100, dh * 0.56);
  frontPerson(g, 72, -dh * 0.2, dh * 0.46, { ...place.staff, face: tv.phase === 'in' ? 'happy' : 'wait' });
  box(g, 26, -dh * 0.36, 92, dh * 0.18, 4, '#7b6a52');

  const who = place.guests[tv.n % place.guests.length];
  const oops = who === place.intruder;
  const guest = (x, feet, z) => FRONT[oops && who === 'ghost' && tv.phase === 'in' ? 'ghostsad' : who](g, x, feet, dh * TALLNESS[who] * z);
  const inK = tv.phase === 'in' ? Math.min(1, tv.p) : 0;
  const past = inK > 0.45; // ドアより奥へ入った
  if (past) {
    g.globalAlpha = Math.max(0, 1 - (inK - 0.45) * 1.9);
    guest(-8, 26 - inK * 90, 1 - inK * 0.45);
    g.globalAlpha = 1;
  }
  // 扉
  const slide = tv.door * (dw - 14);
  g.save();
  g.beginPath();
  g.rect(-dw, top, dw * 2, dh);
  g.clip();
  for (const d of [-1, 1]) {
    const x = d < 0 ? -dw - slide : slide;
    g.fillStyle = 'rgba(150,200,228,0.36)';
    g.fillRect(x, top, dw, dh);
    g.strokeStyle = '#aab3bd';
    g.lineWidth = 9;
    g.strokeRect(x + 4.5, top + 4.5, dw - 9, dh - 9);
    shape(g, 'rgba(255,255,255,0.45)', `M${x + 20} ${top + dh * 0.6}L${x + 62} ${top + 18}H${x + 80}L${x + 38} ${top + dh * 0.6}Z`);
    box(g, x + 18, top + dh * 0.5, dw - 36, 9, 4, C.stripe);
  }
  g.restore();
  g.strokeStyle = '#1b1e28';
  g.lineWidth = 11;
  g.strokeRect(-dw - 5, top - 5, dw * 2 + 10, dh + 5);
  box(g, -26, top - 12, 52, 15, 7, '#0f1114');
  disc(g, 0, top - 5, 4.5, 4.5, tryHold ? '#ff6b3d' : '#7a3626');
  // ドアの前の明かり
  if (C.night) shape(g, 'rgba(255,236,190,' + (0.1 + 0.16 * tv.door) + ')', `M${-dw} 0H${dw}L${dw + 90} 200H${-dw - 90}Z`);
  if (!past) {
    const come = tv.phase === 'come' ? 1 - Math.min(1, tv.p) : 0;
    guest(-8 - come * come * (wide ? 260 : 340), 26 - inK * 90, 1 - inK * 0.45);
  }
  const say2 = tv.phase === 'in' ? (oops ? OOPS[who] : place.hello) : tv.tried ? '' : '長押しで開きます';
  if (say2) {
    g.font = '800 21px ' + SANS;
    const w = g.measureText(say2).width + 34;
    const right = Math.min(R - 10, r.width / k / 2 - 4);
    const x = Math.min(right - w, 20);
    box(g, x, top + 20, w, 42, 21, tv.phase === 'in' ? '#fff' : '#0f1014');
    write(g, say2, x + w / 2, top + 49, 21, tv.phase === 'in' ? '#1c1a17' : '#fff');
  }
  g.restore();
}
front.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  pointerDown = true;
  audio();
  tryHold = true;
});

// ---- 防犯カメラの1枚（店の中から、出入口を写す） ----
function makePhoto() {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const g = c.getContext('2d');
  const met = hasMet() && ended === 'morning';
  const worst = met ? null : bumped.reduce((a, b) => (!a || b.blocked > a.blocked ? b : a), null);
  const cold = ended === 'cold';
  const open = !worst && (met || cold || (!pigeonsIn && lastGuest));
  const floor = 560;
  const C = place.colors;
  const sneak = FRONT[place.intruder];
  drawSky(g, 0, 0, 1280, floor);
  g.fillStyle = C.out;
  g.fillRect(0, 450, 1280, floor - 450);
  // にげたねこは、ドアの外にいる
  if (place.id === 'vet') for (let i = 0; i < Math.min(3, pigeonsIn); i++) frontCat(g, [790, 690, 850][i], floor - 6, [170, 120, 130][i], { flip: i === 1 });
  const dl = 380;
  const dr = 900;
  const dt = 110;
  const dw = (dr - dl) / 2;
  // ドアの向こうの人
  if (worst && worst.kind === 'sheet') frontSheet(g, 510, floor - 4, 430, { face: 'squish' });
  else if (worst) frontPerson(g, 510, floor - 4, 400, { coat: worst.coat, hair: worst.hair, kind: worst.kind, bag: worst.bag, face: 'squish' });
  // 扉
  for (const d of [-1, 1]) {
    const x = open ? (d < 0 ? dl - dw + 40 : dr - 40) : d < 0 ? dl : dl + dw;
    g.fillStyle = 'rgba(160,205,230,0.2)';
    g.fillRect(x, dt, dw, floor - dt);
    g.strokeStyle = '#aab3bd';
    g.lineWidth = 16;
    g.strokeRect(x + 8, dt + 8, dw - 16, floor - dt - 16);
  }
  if (worst) {
    // ガラスの跡
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 7;
    g.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      if (i === 2 || i === 3) continue;
      const a = (i / 10) * Math.PI * 2;
      g.beginPath();
      g.moveTo(510 + Math.cos(a) * 100, 226 + Math.sin(a) * 80);
      g.lineTo(510 + Math.cos(a) * 140, 226 + Math.sin(a) * 112);
      g.stroke();
    }
    disc(g, 520, 270, 34, 14, 'rgba(255,255,255,0.25)');
    write(g, 'ゴン', 750, 230, 92, '#ff8a6a');
  }
  // 壁と柱
  g.fillStyle = C.floor;
  g.fillRect(0, 0, 1280, 96);
  g.fillStyle = C.wall;
  g.fillRect(0, 96, 1280, 14);
  g.fillRect(dl - 24, 96, 20, floor - 96);
  g.fillRect(dr + 4, 96, 20, floor - 96);
  box(g, 604, 86, 72, 30, 14, '#0f1114');
  disc(g, 640, 101, 8, 8, open ? '#ff6b3d' : '#7a3626');
  // 棚
  goods(g, 0, 290, 250, 340);
  // 床
  g.fillStyle = C.night ? '#d8d2c1' : C.floor;
  g.fillRect(0, floor, 1280, 800 - floor);
  g.strokeStyle = 'rgba(0,0,0,0.12)';
  g.lineWidth = 3;
  for (let i = -6; i <= 6; i++) {
    g.beginPath();
    g.moveTo(640 + i * 150, floor);
    g.lineTo(640 + i * 320, 800);
    g.stroke();
  }
  for (const y of [610, 690]) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(1280, y);
    g.stroke();
  }
  g.fillStyle = C.mat;
  g.fillRect(dl + 40, floor + 8, dr - dl - 80, 46);
  if (met) photoMeeting(g, floor);
  else if (open && !cold) frontPerson(g, 640, floor + 60, 430, { coat: lastGuest.coat, hair: lastGuest.hair, kind: lastGuest.kind, bag: true, face: 'happy' });
  // 店長
  const sx = 1070;
  frontPerson(g, sx, 738, 340, { ...place.staff, face: met || (!worst && !pigeonsIn && !cold) ? 'happy' : 'wait' });
  if (cold && place.id !== 'mart') {
    // みんな、こまっている
    const who = { vet: 'dogsad', obake: 'ghostsad', suizoku: 'penguin', anoyo: 'person2' }[place.id];
    for (let i = 0; i < 4; i++) FRONT[who](g, 330 + i * 150, 690 + (i % 2) * 60, place.id === 'obake' ? 260 : 200, i % 2 === 1);
  } else if (cold) {
    box(g, sx - 82, 505, 164, 170, 40, '#b0493c');
    g.strokeStyle = '#e8b9a4';
    g.lineWidth = 8;
    for (let y = 545; y < 660; y += 40) {
      g.beginPath();
      g.moveTo(sx - 74, y);
      g.lineTo(sx + 74, y);
      g.stroke();
    }
    g.strokeStyle = '#3e6fa3';
    g.lineWidth = 7;
    for (const d of [-1, 1])
      for (let i = 0; i < 2; i++) {
        g.beginPath();
        g.arc(sx + d * (80 + i * 26), 440, 34, d < 0 ? Math.PI * 0.8 : -Math.PI * 0.2, d < 0 ? Math.PI * 1.2 : Math.PI * 0.2);
        g.stroke();
      }
    for (let i = 0; i < 46; i++) disc(g, 250 + ((i * 311) % 790), 130 + ((i * 197) % 610), 3 + (i % 4) * 2, 3 + (i % 4) * 2, '#f4f7ff');
  }
  box(g, 930, 640, 350, 160, 10, '#7b6a52');
  box(g, 960, 600, 80, 44, 8, '#2d2a26');
  // ハト（入れてしまった数だけ）
  const spots = [[330, 700, 150], [610, 650, 100], [840, 690, 120], [180, 650, 90], [760, 775, 140], [480, 640, 80]];
  const n = place.id === 'vet' || met || (cold && place.id !== 'mart') ? 0 : Math.min(spots.length, pigeonsIn);
  const big = place.id === 'obake' ? 1.5 : 1;
  if (n === 1 && !worst) sneak(g, 620, 770, 300 * big);
  else for (let i = 0; i < n; i++) sneak(g, spots[i][0], spots[i][1], spots[i][2] * big, i % 2 === 1);
  // カメラの走査線と文字
  g.fillStyle = 'rgba(10,20,30,0.12)';
  for (let y = 0; y < 800; y += 6) g.fillRect(0, y, 1280, 2);
  const stamp = met ? clockText() : worst ? worst.bumpClock : !open && pigeonsIn ? clockText() : cold ? clockText() : lastGuest ? lastGuest.clock : clockText();
  box(g, 20, 18, 380, 62, 10, 'rgba(0,0,0,0.7)');
  disc(g, 52, 49, 13, 13, '#ff5a45');
  write(g, 'カメラ1　' + stamp, 78, 62, 38, '#fff', 'left');
  const caption = met
    ? '「おそかったね」　帰した人 ' + anoyo.sent + '人'
    : worst
    ? worst.blocked < 0.5
      ? 'もう少し早く、開けるべきでした'
      : worst.blocked.toFixed(1) + '秒 お待たせしました'
    : cold
      ? 'ドアは開いています'
      : pigeonsIn
        ? place.count(pigeonsIn)
        : 'だれも、ぶつけなかった';
  g.font = '800 44px ' + SANS;
  box(g, 20, 712, g.measureText(caption).width + 48, 70, 12, 'rgba(0,0,0,0.75)');
  write(g, caption, 44, 763, 44, '#fff', 'left');
  const pts = Math.round(score) + '点';
  g.font = '800 92px ' + SANS;
  const pw = g.measureText(pts).width + 50;
  box(g, 1260 - pw, 18, pw, 116, 18, '#f2d34b');
  write(g, pts, 1260 - pw / 2, 108, 92, '#1c1a17');
  return c;
}

function drawOver() {
  ctx.fillStyle = 'rgba(16,19,34,0.93)';
  ctx.fillRect(VX, 0, VW, VH);
  const o = Math.max(0, (VH - 860) * 0.4);
  const head = ended === 'morning' ? place.done : ended === 'cold' ? clockText() + '　' + place.cold : clockText() + '　' + (place.bumpsHead || '3人がぶつかった');
  write(ctx, head, W / 2, o + 54, 28, '#e4e1ee');
  write(ctx, Math.round(score) + '点', W / 2, o + 156, 100, '#f7f3ea');
  if (newBest) {
    box(ctx, W / 2 - 110, o + 170, 220, 38, 19, '#f2d34b');
    write(ctx, 'さいこう記録！', W / 2, o + 198, 23, '#1c1a17');
  }
  // 写真
  const py = o + 222;
  if (sendPhoto) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(34, py, 472, 295, 18) : ctx.rect(34, py, 472, 295);
    ctx.clip();
    ctx.drawImage(sendPhoto, 34, py, 472, 295);
    ctx.restore();
  }
  fit(ctx, speaker() + '「' + managerWord() + '」', W / 2, py + 340, 28, W - 36, '#ffe08a');
  write(ctx, 'お客さん ' + passes + '人・ぴったり ' + perfect + '回・' + bumpWord() + ' ' + bumps + '回', W / 2, py + 382, 22, '#e4e1ee', 'center', 500);
  const sent = isHere() ? '帰した人 ' + anoyo.sent + '人・' : '';
  write(ctx, sent + place.count(pigeonsIn) + '・むだに開けた ' + waste.toFixed(1) + '秒', W / 2, py + 414, sent ? 20 : 22, '#e4e1ee', 'center', 500);
  const b = retryRect();
  ctx.globalAlpha = stateTime > 1.0 ? 1 : 0.4;
  box(ctx, b.x, b.y, b.w, b.h, b.h / 2, '#f2d34b');
  write(ctx, 'もう一度', W / 2, b.y + 58, 34, '#1c1a17');
  ctx.globalAlpha = 1;
  const c = careerRect();
  box(ctx, c.x, c.y + 8, c.w - 8, c.h - 16, 26, 'rgba(243,239,230,0.16)');
  write(ctx, '履歴書・勤務先', c.x + (c.w - 8) / 2, c.y + c.h / 2 + 8, 22, '#f3efe6');
  drawSoundToggle();
}

function drawSoundToggle() {
  const r = soundRect();
  box(ctx, r.x + 4, r.y + 8, r.w - 8, r.h - 16, (r.h - 16) / 2, 'rgba(243,239,230,0.16)');
  write(ctx, soundOn ? '音 あり' : '音 なし', r.x + r.w / 2, r.y + r.h / 2 + 8, 22, '#f3efe6');
}

// ---- はじめの画面・決まり・辞令・履歴書（HTML） ----
function show(screen) {
  app.dataset.screen = screen;
}
function toTitle() {
  state = 'title';
  tv.phase = 'wait';
  tv.door = 0;
  closeSheet();
  show('title');
  paintTitle();
}
function paintSound() {
  document.getElementById('sound').textContent = soundOn ? '音 あり' : '音 なし';
  document.getElementById('sound').setAttribute('aria-pressed', String(soundOn));
}
function paintTitle() {
  const c = place.colors;
  const root = document.getElementById('title');
  root.style.setProperty('--world', c.sky);
  root.style.setProperty('--world-ink', c.night ? '#ffffff' : '#0f1014');
  root.style.setProperty('--world-soft', '#ffffff');
  document.getElementById('goNote').textContent = place.name + (bestHere() ? '　' + bestHere() + '点' : '');
  document.querySelector('.poster-head p').innerHTML = place.lead;
  const open = PLACES.filter(isOpen).length;
  const news = PLACES.find((p) => p !== place && isOpen(p) && !career[p.id]);
  document.getElementById('careerNote').textContent = news ? '辞令あり' : open > 1 ? open + 'か所' : '';
  paintSound();
}
function closeSheet() {
  if (sheet.hidden) return;
  sheet.hidden = true;
  if (state === 'title') document.getElementById('go').focus({ preventScroll: true });
}
/* 札を1枚出す。中の data-act のボタンは、acts の同じ名前を呼ぶ */
function openSheet(html, acts) {
  release();
  card.innerHTML = html;
  sheet.hidden = false;
  card.scrollTop = 0;
  for (const b of card.querySelectorAll('[data-act]')) b.addEventListener('click', () => acts[b.dataset.act](b));
  const main = card.querySelector('.main') || card.querySelector('button');
  main.focus({ preventScroll: true });
}
sheet.addEventListener('click', (e) => {
  if (e.target === sheet) closeSheet();
});
function pictures() {
  for (const c of card.querySelectorAll('canvas[data-who]')) {
    c.width = c.height = 168;
    const g = c.getContext('2d');
    FRONT[c.dataset.who](g, 84, 154, 168 * Math.min(0.88, TALLNESS[c.dataset.who] + 0.24), false);
  }
}
function openRules() {
  const rows = place.rules.map((r) => `<li><canvas data-who="${r.who}" aria-hidden="true"></canvas><div><b class="${r.open ? 'yes' : 'no'}">${r.open ? '開ける' : '開けない'}</b><p>${r.text}</p></div></li>`).join('');
  openSheet(`<p class="small">${place.job}　${place.hours}</p><h2 id="cardTitle">ここの決まり</h2><ul class="rules">${rows}</ul>
    <p class="how">画面${noHover ? '' : '（か Space）'}を押しているあいだ、ドアが開く。${place.how || '3人ぶつけるか、むだに開けすぎると、そこで終わり。'}</p>
    <button class="btn main" data-act="go">わかった</button>`, { go: closeSheet });
  pictures();
}
function begin() {
  audio();
  document.activeElement?.blur();
  learn();
  startGame();
}
function moveTo(p) {
  place = p;
  save('place', p.id);
  tv.n = 0;
  tv.tried = false;
  toTitle();
}
function openOrder(p) {
  save('order', p.id);
  const why = career[place.id].word;
  openSheet(`<p class="small">自動ドアどの</p><h2 id="cardTitle" class="order">辞令</h2>
    <p class="to"><b>${p.name}</b>での勤務を命じる。</p>
    <ul class="rules who">${[p.rules.find((r) => r.open).who, p.intruder].map((who, i) => `<li><canvas data-who="${who}" aria-hidden="true"></canvas><p>${p.lead.split('<br />')[i]}</p></li>`).join('')}</ul>
    <p class="why">${place.name}からの申し送り<br />「${why}」</p>
    <button class="btn main" data-act="go">${p.name}へ行く</button>
    <button class="btn" data-act="stay">まだここで働く</button>`, {
    go: () => moveTo(p),
    stay: closeSheet,
  });
  pictures();
}
function openCareer() {
  const rows = PLACES.map((p, i) => {
    const c = career[p.id];
    if (!isOpen(p)) return `<li class="shut"><div><b>？？？</b><p>${PLACES[i - 1].name}で1回、終わりまで働くと、辞令がくる</p></div></li>`;
    return `<li><button data-act="go" data-i="${i}"${p === place ? ' aria-current="true"' : ''}><b>${p.name}</b><p>${c ? c.word ? `「${c.word}」` : p.job : 'まだ行っていない'}</p><strong>${c ? c.best + '点' : ''}</strong></button></li>`;
  }).join('');
  openSheet(`<h2 id="cardTitle">履歴書</h2><p class="small">行きたい勤務先を押す。一言は最高点のときのもの</p><ol class="career">${rows}</ol><button class="btn" data-act="off">休みの日（お客さんになる）</button><button class="btn main" data-act="close">とじる</button>`, {
    off: () => (location.href = 'yasumi.html'),
    go: (b) => moveTo(PLACES[Number(b.dataset.i)]),
    close: closeSheet,
  });
}
document.getElementById('go').addEventListener('click', (e) => {
  byKey = !e.detail && !noHover;
  begin();
});
document.getElementById('career').addEventListener('click', openCareer);
document.getElementById('rules').addEventListener('click', openRules);
document.getElementById('sound').addEventListener('click', toggleSound);
// 休みの日は、別のページ（yasumi.html）
document.getElementById('yasumi').addEventListener('click', () => (location.href = 'yasumi.html'));
{
  const y = load('yasumi', {});
  if (y.run && y.run.n > 0 && !y.run.list?.some((q) => q.id === 'uchi')) document.getElementById('yasumiNote').textContent = `つづき・${y.run.n + 1}軒め`;
  else if (y.times) document.getElementById('yasumiNote').textContent = `いちばん少なくて ${y.best}回ぶつかった`;
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  update(dt);
  pigeonWantsOut();
  draw();
  requestAnimationFrame(loop);
}
toTitle();
requestAnimationFrame(loop);
