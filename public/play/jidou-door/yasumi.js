'use strict';
/* 休みの日の自動ドア: 画面と、指と、音。動きの決まりは yasumi-logic.js、絵は yasumi-draw.js */
const SLUG = 'jidou-door';
const $ = (id) => document.getElementById(id);
const canvas = $('street');
const g = canvas.getContext('2d');
const FONT = "'Title', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
const keep = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(`${SLUG}:${key}`)) ?? fallback;
  } catch (e) {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(`${SLUG}:${key}`, JSON.stringify(value));
  } catch (e) {
    /* 残せなくても遊べる */
  }
};
let sound = keep('sound', true);

// ---- 音 ----
let ear = null;
function beep(freq, at, len, type = 'sine', vol = 0.07) {
  if (!sound) return;
  try {
    ear ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ear.state === 'suspended') ear.resume();
    const o = ear.createOscillator();
    const v = ear.createGain();
    const t = ear.currentTime + at;
    o.type = type;
    o.frequency.value = freq;
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v).connect(ear.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  } catch (e) {
    /* 音がなくても遊べる */
  }
}
const SOUND = {
  bump: () => (beep(110, 0, 0.24, 'square', 0.09), beep(70, 0.02, 0.3, 'sine', 0.18)),
  bonk: () => beep(150, 0, 0.16, 'square', 0.04),
  paka: () => (beep(660, 0, 0.09, 'triangle'), beep(990, 0.07, 0.14, 'triangle')),
  nod: () => beep(520, 0.12, 0.18),
  coo: () => (beep(420, 0, 0.12), beep(380, 0.14, 0.2)),
  fly: () => [0, 1, 2, 3].forEach((i) => beep(300 + i * 40, i * 0.05, 0.05, 'triangle', 0.04)),
  gata: () => beep(90, 0, 0.12, 'square', 0.06),
  peek: () => beep(880, 0, 0.3, 'sine', 0.035),
  shut: () => beep(180, 0, 0.1, 'square', 0.07),
  freed: () => (beep(523, 0, 0.3, 'triangle'), beep(659, 0.1, 0.3, 'triangle'), beep(784, 0.2, 0.5, 'triangle')),
  stand: () => beep(440, 0, 0.3, 'triangle'),
  woke: () => (beep(392, 0, 0.3, 'triangle'), beep(523, 0.2, 0.5, 'triangle')),
  done: () => (beep(784, 0, 0.5), beep(659, 0.18, 0.7)),
};

// ---- いまの店 ----
let run = { n: 0, bumps: 0, list: [] };
let S = newStage(0);
let asked = 0; // ベンチの人に聞いた回数
let talk = null; // ベンチの人の言葉 { text, left }
let screen = 'play'; // play / diary / end
const TELL = { x: 304, y: 0 };

function open(n) {
  S = newStage(n);
  S.deep = view.deep;
  S.me.y = Math.min(S.me.y, view.deep - 20);
  asked = 0;
  talk = null;
  goal = trip = null;
  held = false;
  screen = 'play';
  $('diary').hidden = $('end').hidden = true;
  $('foot').hidden = false;
  tellHow();
}
function tellHow() {
  const s = S.shift ? '押しているあいだ、わたしが開く' : S.n === 0 && S.t < 9 ? (mouse ? '押した所へ歩く（矢印キーでも）' : '押した所へ歩く') : S.n === 3 && !S.me.hato && S.t < 9 ? '自分をちょんと押すと、パカッと開く' : '';
  // 一度ぴしゃっと閉められた人には、そっと歩くやり方を教える
  const t = !s && S.door.startled ? (mouse ? '押したまま少しずつ動かすとそっと歩く（矢印はちょんちょん）' : '指を少しずつ動かすとそっと歩く') : s;
  if ($('how').textContent !== t) $('how').textContent = t;
  $('how').hidden = !t;
  // 消えたボタンの所に「やめる」が来ないように、場所は残す
  $('ask').style.visibility = $('paka').style.visibility = S.shift ? 'hidden' : '';
  $('paka').hidden = S.n < 3;
}

// ---- 画面の大きさ ----
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const view = { w: 0, h: 0, k: 1, floor: 0, deep: 230 };
function fit() {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  view.w = innerWidth;
  view.h = innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  view.k = Math.min(view.w / 360, view.h / 560, 1.7);
  view.floor = Math.round(Math.min(view.h - 250 * view.k, Math.max(view.h * 0.5, 262 * view.k)));
  view.deep = Math.min(230, (view.h - view.floor) / view.k - 74);
  view.dpr = dpr;
  S.deep = view.deep;
}
addEventListener('resize', fit);
const toWorld = (e) => ({ x: (e.clientX - view.w / 2) / view.k + MID, y: (e.clientY - view.floor) / view.k });

// ---- 指とキー ----
let held = false;
let goal = null;
let trip = null; // ちょんと押した所へ、歩いている途中
let from = null;
const keys = new Set();
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {
    /* なくても困らない */
  }
  held = true;
  trip = null;
  from = { x: e.clientX, y: e.clientY, at: performance.now(), moved: false };
  goal = toWorld(e);
  if (Math.hypot(goal.x - TELL.x, goal.y + 40 - TELL.y) < 44 && !S.shift) {
    ask();
    held = false;
    goal = null;
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!held) return;
  if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9) from.moved = true;
  goal = toWorld(e);
});
const letGo = (e) => {
  if (held && e.type === 'pointerup' && !from.moved && performance.now() - from.at < 260 && !S.shift) {
    // ちょんと押したのが自分なら開く。ほかの所なら、そこまで歩く
    if (Math.abs(goal.x - S.me.x) < 34 && goal.y < S.me.y + 16 && goal.y > S.me.y - 112) paka(S);
    else trip = goal;
  }
  held = false;
  goal = null;
};
canvas.addEventListener('pointerup', letGo);
canvas.addEventListener('pointercancel', letGo);
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') return leave();
  if (screen !== 'play') return;
  if (ARROWS[e.code] || (e.code === 'Space' && !(e.target instanceof HTMLButtonElement))) {
    e.preventDefault();
    if (e.code === 'Space' && !e.repeat && !S.shift) paka(S);
    keys.add(e.code);
  } else if (e.code === 'KeyH') ask();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => {
  keys.clear();
  held = false;
  goal = null;
});
function wish() {
  let x = 0;
  let y = 0;
  for (const k of keys) if (ARROWS[k]) ((x += ARROWS[k][0]), (y += ARROWS[k][1]));
  if (x || y) return { x: S.me.x + x * 100, y: S.me.y + y * 100, dir: true };
  if (trip && (S.me.hit > 0 || S.shift || Math.hypot(trip.x - S.me.x, trip.y - S.me.y) < 4)) trip = null;
  const at = held && goal && (from.moved || performance.now() - from.at > 150) ? goal : trip;
  // 店の中を押したら、ドアへまっすぐ
  if (at) return at.y < 0 && Math.abs(at.x - MID) < 60 ? { x: MID, y: S.me.y < 60 || Math.abs(S.me.x - MID) < 40 ? -70 : 40 } : { x: at.x, y: at.y };
  return null;
}
function ask() {
  const list = SHOPS[S.id].ask;
  talk = { text: list[Math.min(asked, list.length - 1)], left: 5 };
  asked++;
  $('live').textContent = talk.text;
}
function leave() {
  location.href = 'index.html';
}

// ---- 通ったあと ----
function passed() {
  run.bumps += S.bumps;
  run.list.push({ id: S.id, bumps: S.bumps, asked });
  run.n = S.n + 1;
  save('yasumi', { ...keep('yasumi', {}), run });
  const last = S.n === DOORS.length - 1;
  screen = 'diary';
  $('foot').hidden = true;
  $('diaryName').textContent = DOORS[S.n].name;
  $('diaryText').textContent = SHOPS[S.id].diary;
  $('diaryBump').textContent = S.relieved
    ? `代わりに通した人 ${S.relieved.through}人${S.relieved.hit ? `・しめ出した ${S.relieved.hit}回` : ''}${S.relieved.hato ? `・ハト ${S.relieved.hato}羽` : ''}`
    : S.bumps ? `ぶつかった ${S.bumps}回` : '1回もぶつからずに通った';
  $('next').textContent = last ? '家に帰る' : 'つぎの店へ';
  $('diary').hidden = false;
  $('next').focus({ preventScroll: true });
}
function finale() {
  screen = 'end';
  const old = keep('yasumi', {});
  const best = Math.min(old.best ?? 999, run.bumps);
  save('yasumi', { best, times: (old.times || 0) + 1, run: null });
  $('diary').hidden = true;
  $('endBumps').textContent = run.bumps;
  $('endList').innerHTML = run.list.map((q) => `<li><b>${DOORS.find((d) => d.id === q.id).name}</b><span>${q.id === 'eki' ? '代わりに立った' : q.bumps ? q.bumps + '回' : 'そのまま'}</span></li>`).join('');
  $('endWord').textContent = run.bumps === 0 ? '1回もぶつからなかった。人にも、なかなかできません。' : run.bumps < 9 ? 'ガラスについたおでこの跡は、あした、だれかがふきます。' : 'おでこの跡で、どの店に行ったか、ぜんぶ分かります。';
  $('end').hidden = false;
  $('again').focus({ preventScroll: true });
  const text = `「わたしは自動ドア」休みの日\n自動ドアなのに、よその自動ドアに ${run.bumps}回ぶつかった`;
  const message = { type: 'arcade:result', slug: SLUG, text };
  try {
    message.image = photo().toDataURL('image/jpeg', 0.86);
  } catch (e) {
    /* 絵がなくても文は送る */
  }
  try {
    parent.postMessage(message, location.origin);
  } catch (e) {
    /* ひとりで開いたとき */
  }
}
/* 送る絵: いちばんぶつかった店のガラスに、おでこの跡 */
function photo() {
  const worst = run.list.reduce((a, b) => (b.bumps > a.bumps ? b : a), run.list[0]);
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const q = c.getContext('2d');
  const at = newStage(DOORS.findIndex((d) => d.id === worst.id));
  at.door.asleep = false;
  q.save();
  q.translate(640, 640);
  q.scale(2.5, 2.5);
  drawShop(q, at, -256, 256, 256, FONT);
  drawDoor(q, at, FONT);
  for (let i = 0; i < Math.min(14, worst.bumps); i++) oval(q, -30 + ((i * 23) % 62), -92 + ((i * 13) % 26), 7, 5, 'rgba(255,255,255,.62)');
  rect(q, -256, 0, 512, 70, 0, SHOPS[at.id].road);
  q.translate(0, 34);
  drawMe(q, { ...at.me, hit: worst.bumps ? 0.22 : 0, vx: 0, vy: 0, open: worst.bumps ? 0 : 1, walk: 0 }, { k: 1.05 });
  q.restore();
  rect(q, 40, 560, 330, 190, 12, '#ffd21f');
  q.fillStyle = INK;
  q.textAlign = 'left';
  q.font = `400 34px ${FONT}`;
  q.fillText('ぶつかった', 66, 612);
  q.font = `400 104px ${FONT}`;
  q.fillText(`${run.bumps}回`, 62, 722);
  return c;
}

// ---- 描く ----
const words = $('words');
const said = new Map();
let placed = [];
function bubble(key, text, x, y) {
  let el = said.get(key);
  if (!el) {
    el = document.createElement('p');
    words.append(el);
    said.set(key, el);
  }
  if (el.textContent !== text) el.textContent = text;
  el.className = key === 'bench' ? 'bench' : '';
  const half = el.offsetWidth / 2 + 6;
  const sx = view.w / 2 + (x - MID) * view.k;
  const left = Math.max(half, Math.min(view.w - half, sx));
  el.style.setProperty('--tail', `${Math.max(14 - half, Math.min(half - 14, sx - left))}px`);
  // ほかの吹き出しに重なるなら、その上へ
  const h = el.offsetHeight;
  let foot = view.floor + y * view.k;
  for (const o of placed.concat(placed)) if (Math.abs(o.left - left) < o.half + half && foot > o.top - 10 && foot - h < o.foot + 10) foot = o.top - 11;
  placed.push({ left, half, foot, top: foot - h });
  el.style.transform = `translate(${Math.round(left)}px, ${Math.round(foot)}px) translate(-50%, -100%)`;
  el.seen = true;
}
function paint() {
  const { k, floor, dpr } = view;
  const c = SHOPS[S.id];
  g.setTransform(dpr * k, 0, 0, dpr * k, (dpr * view.w) / 2, dpr * floor);
  const L = -view.w / 2 / k;
  const R = -L;
  drawShop(g, S, L, R, floor / k, FONT);
  // 店の中にいる人
  const all = [...S.folk.map((f) => ({ y: f.y, x: f.x, f, front: f.kind === 'hato' ? 14 : 0 })), { y: S.me.y, x: S.me.x, me: S.me }].sort((a, b) => a.y + (a.front || 0) - b.y - (b.front || 0));
  const put = (q) => {
    g.save();
    const near = q.y < 0 ? 1 + q.y * 0.0042 : 1 + q.y * 0.0006;
    g.translate(q.x - MID, q.y < 0 ? q.y * 0.5 : q.y);
    g.scale(near, near);
    if (q.me) drawMe(g, q.me);
    else if (q.f.kind === 'hato') drawHato(g, q.f);
    else drawFolk(g, q.f);
    g.restore();
  };
  g.save();
  g.beginPath();
  g.rect(-HALF, -TALL_DOOR, HALF * 2, TALL_DOOR + 8);
  g.clip();
  for (const q of all) if (q.y < 0) put(q);
  g.restore();
  if (S.shift) drawDoor(g, { ...S, door: { ...S.door, asleep: true, open: 1 } }, FONT);
  else drawDoor(g, S, FONT);
  // 道
  rect(g, L, 0, R - L, view.h, 0, c.road);
  rect(g, L, 0, R - L, 8, 0, c.step);
  for (let x = Math.floor(L / 60) * 60; x < R; x += 60) path(g, `M${x} 8L${x * 1.7} ${view.h / k}`, '', c.step, 2);
  path(g, `M${L} 62H${R}M${L} 146H${R}`, '', c.step, 2);
  path(g, `M-46 10H46L60 40H-60Z`, c.wall);
  if (S.door.open > 0.3) {
    g.globalAlpha = 0.5 * S.door.open;
    path(g, 'M-46 0H46L92 96H-92Z', '#ffe36a');
    g.globalAlpha = 1;
  }
  g.save();
  g.translate(TELL.x - MID, TELL.y + 40);
  if (!S.shift) drawBench(g, S.t);
  g.restore();
  for (const q of all) if (q.y >= 0) put(q);
  for (const el of said.values()) el.seen = false;
  placed = [];
  if (talk && !S.shift) bubble('bench', talk.text, TELL.x, TELL.y + 40 - 126);
  if (S.n === 0 && S.t < 4 && screen === 'play') bubble('me', 'わたし', S.me.x, S.me.y - 106);
  for (const f of S.folk) if (f.say) bubble(f.id, f.say, f.x, f.y - (f.kind === 'kid' ? 78 : 116));
  for (const [key, el] of said) if (!el.seen) (el.remove(), said.delete(key));
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (screen === 'play') {
    stepStage(S, dt, wish(), held || keys.size > 0);
    for (const e of S.events.splice(0)) SOUND[e]?.();
    if (talk && (talk.left -= dt) <= 0) talk = null;
    if (S.n < 3 && !asked && (S.bumps >= 3 || S.t > 40)) ask();
    tellHow();
    if (S.done) passed();
  }
  paint();
  requestAnimationFrame(loop);
}
$('ask').addEventListener('click', ask);
$('paka').addEventListener('click', () => paka(S));
$('quit').addEventListener('click', leave);
$('home').addEventListener('click', leave);
$('next').addEventListener('click', () => (S.n === DOORS.length - 1 ? finale() : open(S.n + 1)));
$('again').addEventListener('click', () => {
  run = { n: 0, bumps: 0, list: [] };
  open(0);
});
const past = keep('yasumi', {}).run;
// 自分の店まで通った記録は、もう終わり（店が増える前の「つづき」が残っていることがある）
if (past && past.n > 0 && past.n < DOORS.length && !past.list.some((q) => q.id === 'uchi')) run = past;
fit();
open(run.n);
fit();
document.fonts?.load(`400 20px 'Title'`, DOORS.map((d) => d.name).join('')).catch(() => {});
requestAnimationFrame(loop);
