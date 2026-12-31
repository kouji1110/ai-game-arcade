import { firstOf, said } from './diary.js';
import { ALIVE, nameOf } from './alive.js';
import { ink, press, strokeOf } from './brush.js';
import { FUDE, PAPER, RED, along, arrows, bands, brush, canvasOf, crow, dart, dog, finger, ground, kite, line, person, seal, sheetOf, sky, wind, word } from './draw.js';
import { BEAT, BOX, DAYS, DT, HALF, INK, WORKS, alike, dayOf, frame as fitIn, handAt, letter, oddities, onLine, place, readOut, rng, shape, slip, stepLetter, windAt } from './logic.js';
import { STRINGS, hush, pluck, sfx, sound, weather } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'takoage';
const KEY = `${SLUG}:sky`;
const KIDS = new URLSearchParams(location.search).get('kodomo') === '1';
const app = $('app');
const cv = $('sky');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u) => (u = clamp(u)) * u * (3 - 2 * u);
const mix = (a, b, u) => a + (b - a) * u;

/* ---- 記録 ---- */
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 記録なしで遊べる */
  }
};
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(KEY) ?? {};
  return {
    days: (Array.isArray(d.days) ? d.days : []).slice(0, DAYS).map((q) => ({ best: Math.min(100, num(q?.best)), tries: num(q?.tries), art: Array.isArray(q?.art) ? q.art : null })),
    met: d.met === true,
  };
})();
const before = num(read(`${SLUG}:best`)); // 前の「凧あげ」（高く上げるゲーム）のいちばんの点。消さない
const day = (i) => save.days[i] ?? { best: 0, tries: 0, art: null };
/** 友だちの挑戦状（src/lib/chousen.ts）が、どの日のものか。まだ行っていなくても、そこから始まる */
const dared = (() => {
  // 「うちの番付」は、1人ぶんが短い3字の日から（?hi=1）
  const hi = new URLSearchParams(location.search).get('hi');
  if (/^\d$/.test(hi ?? '')) return Number(hi);
  try {
    const i = Number(/^#tomo=-?\d+s(\d+)/.exec(parent.location.hash)?.[1] ?? -1);
    return i < DAYS ? i : -1;
  } catch {
    return -1;
  }
})();
let answered = dared < 0;
const isOpen = (i) => i === 0 || i === dared || day(i).tries > 0 || day(i - 1).tries > 0;
const lastDone = () => save.days.reduce((a, q, i) => (q?.tries ? i : a), -1);
function keep() {
  if (KIDS) return;
  for (let i = 0; i < save.days.length; i++) save.days[i] ??= day(i);
  write(KEY, save);
  const last = lastDone();
  if (last < 0) return;
  write(`arcade:record:${SLUG}`, { label: `${dayOf(last).name}まで書いた・さいこう ${Math.max(...save.days.map((q) => q.best))}点`, updatedAt: Date.now() });
}
sound.on = KIDS || (read(`${SLUG}:muted`) ?? 0) !== 1;

/* ---- いまの1枚 ---- */
let D = dayOf(0);
let force = 1; // 今回の風の強さ
let n = 0; // 何字め
let phase = 'idle';
let pt = 0;
let clock = 0;
let acc = 0;
let L = null; // 書いている字
let dots = []; // 書いている字の筆の点
let inked = 0;
let paths = [];
let strokes = [];
let marks = []; // { score, c }
let go = []; // 高さごとに風が流れた長さ
let bandNow = null;
let calmA = 1; // 風のえの濃さ
let words = [];
let drops = [];
let crows = [];
let quake = 0;
let cheer = 0;
let gust = 0;
let bird = { x: 150, y: 150, vx: 0, vy: 0 }; // 凧（字と字のあいだも、ここにいる）
let hand = null; // { id, y0, aim0 }
let ended = null;
let fix = -1; // 書きなおしている1字。-1 は、はじめから順に書いている
let cue = 0;
let heard = ''; // 下の人の声
let tumble = 0;
let rest = 0; // 書き終わった凧が地面へもどっていく
let close = 0; // お手本の線にどのくらいのっているか。下の人の手がこれであがる
let miss = null; // いちばんはなれた所（点が低いときだけ、見せる）
/** 書いた字を読む時間。直す所があるときは、見えるように長く。 */
const reading = () => (miss ? 2.5 : 1.65);
const keys = new Set();

const part = () => D.work.parts[n];
const say = (t) => {
  if ($('say').textContent !== t) $('say').textContent = t;
};
const shown = (i) => {
  // 「し」に、からすの てんてんがつくと「じ」
  const text = [...D.work.word];
  return text[i];
};
function spell() {
  $('word').innerHTML = [...D.work.word].map((ch, i) => `<span class="${(fix < 0 ? i < n : i !== n) || phase === 'alive' || phase === 'gather' ? 'done' : i === n ? 'now' : ''}">${ch}</span>`).join('');
}
const setPhase = (p) => {
  phase = p;
  pt = 0;
};
function open(i, seed = Math.floor(Math.random() * 1e6) + 1) {
  D = dayOf(i);
  fix = -1;
  force = KIDS ? 0.72 : D.wind * (0.95 + rng(seed)() * 0.1);
  n = 0;
  paths = [];
  strokes = [];
  marks = [];
  F = fitIn(D.work, []);
  words = [];
  drops = [];
  crows = [];
  ended = null;
  quake = cheer = gust = tumble = close = 0;
  miss = null;
  eye = null;
  app.classList.remove('over');
  hand = null;
  calmA = 0;
  bandNow = null;
  app.dataset.screen = 'play';
  app.classList.remove('live');
  $('where').textContent = `${D.name}${D.wind > 1.2 ? '・強い風' : D.half ? '・はじめだけ' : ''}`;
  spell();
  layout();
  bird = { x: BOX * 0.7, y: 20, vx: 0, vy: 0 };
  begin();
}
/** 書き終わった絵の、i 番めの字だけを書きなおす。ほかの字はそのまま。 */
function redo(i) {
  $('sheet').hidden = true;
  fix = n = i;
  ended = eye = miss = null;
  words = [];
  drops = [];
  crows = [];
  quake = cheer = gust = tumble = close = 0;
  hand = null;
  app.classList.remove('over', 'live');
  bird = { x: BOX * 0.7, y: 20, vx: 0, vy: 0 };
  begin();
}
/** 次の字の、したく。 */
function begin() {
  L = letter(part(), force);
  dots = [];
  inked = 0;
  layer.clear();
  bandNow = bands(part().w, V.hi, V.lo);
  go = go.length ? go : Array.from({ length: 96 }, () => 0);
  sampleInk();
  spell();
  setPhase((!save.met && n === 0) || KIDS ? 'model' : 'trace');
  if (phase === 'model') say(KIDS ? 'ゆびで、うえと したに うごかしてね' : '');
  else say('');
  cueSound = 0;
}
let cueSound = 0;

/* ---- 画面の大きさ ---- */
let V = {};
const layer = { cv: null, c: null, clear: () => layer.c?.clearRect(0, 0, V.w, V.h) };
const red = { cv: null, c: null };
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  const side = !KIDS && vw > vh * 1.3;
  app.classList.toggle('side', side);
  const left = side ? clamp(vw * 0.27, 216, 300) : 0;
  app.style.setProperty('--left', `${left}px`);
  const foot = KIDS ? clamp(vh * 0.2, 54, 150) : clamp(vh * 0.17, 54, 130); // 小さい子の画面では、大きいボタンが人の足もとに入る
  const top = side ? 12 : KIDS ? 18 : 150;
  const s = Math.min((vw - left - 18) / (BOX + 14), (vh - top - foot) / (BOX + 8));
  const free = vh - top - foot - BOX * s;
  V = { side, px, w: cv.width, h: cv.height, s: s * px, ox: (left + (vw - left - BOX * s) / 2) * px, oy: (top + Math.max(0, free * 0.55)) * px, left: left * px, land: (vh - foot) * px, vw, vh };
  V.man = 1.18 * px * clamp(Math.min(vh / 700, vw / 340), 0.78, 1.6); // 下の人の大きさ
  V.zoom = px * clamp(Math.min(vw, vh) / 430, 0.86, 1.7); // 空に書くことばの大きさ
  V.hi = Math.ceil(V.oy / V.s / 10) * 10; // 空のはしまで同じ風
  V.lo = Math.ceil((V.land - V.oy) / V.s / 10) * 10 - BOX;
  V.sp = (V.land - Math.max(V.oy - 24 * V.s, side ? 40 * px : 118 * px)) / 334;
  V.sp = Math.min(V.sp, (V.w - V.left - 10 * px) / 326);
  V.px0 = V.left + (V.w - V.left) / 2 - 150 * V.sp;
  V.py0 = V.land - 4 * px;
  const q = $('mini').getBoundingClientRect();
  V.mini = { x: q.left * px, y: q.top * px, w: q.width * px, h: q.height * px };
  V.back = canvasOf(V.w, V.h);
  sky(V.back.getContext('2d'), V.w, V.h, V.land, px);
  V.field = canvasOf(V.w, V.h);
  ground(V.field.getContext('2d'), V.w, V.h, V.land, Math.max(1, Math.min(1.5, vw / 700)) * px);
  layer.cv = canvasOf(V.w, V.h);
  layer.c = layer.cv.getContext('2d');
  red.cv = canvasOf(V.w, V.h);
  red.c = red.cv.getContext('2d');
  if (L) {
    sampleInk();
    bandNow = bands(L.part.w, V.hi, V.lo);
    inked = 0;
  }
}
const X = (x) => V.ox + x * V.s;
const Y = (y) => V.oy + (BOX - y) * V.s;
const box = (x, y) => [X(x), Y(y)];
/** 絵の点 → 画面 */
let F = { k: 1, dx: 0, dy: 0 }; // はみ出した絵を枠に収める
const pic = (x, y) => [V.px0 + (x * F.k + F.dx) * V.sp, V.py0 - (y * F.k + F.dy) * V.sp];
const mini = (x, y) => [V.mini.x + V.mini.w * (0.08 + ((x * F.k + F.dx) / 300) * 0.84), V.mini.y + V.mini.h * (0.91 - ((y * F.k + F.dy) / 330) * 0.76)];
const fat = (k) => Math.pow(k, 0.55);
addEventListener('resize', () => {
  if (app.dataset.screen !== 'play') return;
  layout();
  if (ended) step();
});
/** 朱の、お手本。 */
function sampleInk() {
  L.model = strokeOf(L.tehon, L.len * 9).map(([x, y, r]) => [x, y, r * 1.02, 0]);
  red.c.clearRect(0, 0, V.w, V.h);
  L.traced = 0;
}
/** 「とちゅうまで」の日は、お手本をここまでしか見せない（書き終わって直す所があるときは、ぜんぶ）。 */
const shownTo = () => (D.half && phase !== 'read' ? HALF : 1);
function trace(u) {
  const to = Math.min(L.model.length, Math.ceil(L.model.length * Math.min(u, shownTo())));
  if (to <= L.traced) return;
  ink(red.c, L.model, box, V.s, { from: L.traced, to, color: RED, dry: false, seed: 3 });
  L.traced = to;
}

/* ---- 1字を、飛ばす ---- */
function fly() {
  if (phase !== 'ready' && phase !== 'trace' && phase !== 'model') return;
  if (phase === 'model') {
    if (KIDS ? pt < 0.6 : pt < 0.8) return;
    save.met = true;
    keep();
  }
  trace(1);
  bird = { ...L.k };
  setPhase('fly');
  say('');
  sfx.start();
}
function advance() {
  const y = L.k.y;
  if (keys.size) {
    const v = (keys.has('up') ? 1 : 0) - (keys.has('down') ? 1 : 0);
    L.aim = clamp(L.k.y + v * 34, 0, BOX);
  }
  if (KIDS) {
    // 小さい子: お手本の高さへ、半分だけ寄せる
    const want = L.aim;
    const u = clamp(L.went / L.len);
    L.aim = mix(want, L.tehon[Math.min(L.tehon.length - 1, Math.round(near(u)))][1], 0.6);
    stepLetter(L);
    L.aim = want;
  } else stepLetter(L);
  const p = L.path[L.path.length - 1];
  const last = dots[dots.length - 1];
  const [r, dry] = press(p[2], last?.[2], L.went + 12, 1 - L.went / (L.len * INK));
  dots.push([p[0], p[1], r, dry]);
  bird = { ...L.k };
  // 琴の糸
  const j0 = Math.floor((y / BOX) * STRINGS);
  const j1 = Math.floor((L.k.y / BOX) * STRINGS);
  close = onLine(L);
  // 線の上にいるほど、よく鳴る
  if (j0 !== j1) pluck(clamp(Math.max(j0, j1), 0, STRINGS - 1), (0.13 + Math.min(0.12, Math.abs(L.k.vy) / 1100)) * (KIDS ? 1 : 0.4 + close * 0.7));
  if (L.done) land();
}
/** お手本の、書いた長さの割合 u にあたる所。 */
function near(u) {
  if (!L.cum) {
    let s = 0;
    L.cum = L.tehon.map((q, i) => (i ? (s += Math.hypot(q[0] - L.tehon[i - 1][0], q[1] - L.tehon[i - 1][1])) : 0));
  }
  let i = L.near0 ?? 0;
  while (i < L.cum.length - 1 && L.cum[i] < u * L.len) i++;
  L.near0 = i;
  return Math.min(i + 12, L.cum.length - 1);
}
/** 書き終わり。下の人が読む。 */
function land() {
  const score = alike(L.path, L.tehon);
  const got = readOut(L.path);
  const c = part().c;
  const good = got?.c === c;
  marks[n] = { score, read: got?.c ?? null };
  miss = !KIDS && score < 85 ? slip(L.path, L.tehon) : null;
  paths[n] = L.path.map((q) => [q[0], q[1]]);
  strokes[n] = thin(dots);
  F = fitIn(D.work, strokes);
  setPhase('read');
  if (D.half) trace(1);
  cheer = good ? 1 : 0.35;
  sfx.read(good);
  if (score >= 85) sfx.hana();
  else if (score >= 62) sfx.maru();
  const ch = good ? shown(n) : got?.c;
  heard = ch ? `${ch}${good ? '！' : '？'}` : KIDS ? 'わあ！' : '…？';
  $('live').textContent = `「${shown(n)}」を書いて、${score}点。下の人は${ch ? `「${ch}」と読んだ` : '読めなかった'}`;
}
/** 画面の外へ流された凧: はしに小さく出して、どの風でもどれるかを言う。 */
function outside(c) {
  const [x, y] = box(bird.x, bird.y);
  const z = V.zoom;
  const left = x < V.left + 12 * z;
  if (!left && x < V.w - 12 * z) return;
  const at = left ? V.left + 24 * z : V.w - 24 * z;
  const h = clamp(y, V.oy, V.land - 60 * z);
  sheetOf(c, at - 15 * z, h - 18 * z, 30 * z, 36 * z, 2 * V.px);
  word(c, at, h, '凧', 20 * z);
  if (KIDS) return;
  const text = left ? '白い風へ' : '青い風へ';
  word(c, at + (left ? 1 : -1) * 72 * z, h, text, 22 * z, left ? INKY : '#1c5d86');
}
/** 点を、まばらにする。 */
function thin(list, gap = 1.7) {
  const out = [];
  for (const q of list) {
    const l = out[out.length - 1];
    if (!l || (q[0] - l[0]) ** 2 + (q[1] - l[1]) ** 2 > gap * gap) out.push(q);
  }
  return out;
}
function pop(x, y, text, size, life = 1.3, delay = 0, color) {
  words.push({ x, y, text, size, life, t: -delay, color, tilt: (Math.random() - 0.5) * 0.16 });
}

/* ---- ぜんぶ書いたら ---- */
function gather() {
  app.classList.add('live');
  setPhase('gather');
  fix = -1;
  n = D.work.parts.length;
  spell();
  sfx.gather();
  crows = D.work.birds.map(([x, y], i) => ({ x, y, from: [i ? 420 : -120, 380 + i * 30] }));
}
function live() {
  setPhase('alive');
  cue = 0;
  cheer = 1;
  quake = 1;
  sfx.don();
}
function cues() {
  const a = ALIVE[D.work.id];
  while (cue < a.cues.length && a.cues[cue].at <= pt) {
    const q = a.cues[cue++];
    const [x, y] = pic(q.x ?? 150, q.y ?? 0);
    if (q.k === 'say') {
      pop(V.px0 + 150 * V.sp, Math.max(V.py0 - 352 * V.sp, (V.side ? 34 : KIDS ? 40 : 60) * V.px + (V.side || KIDS ? 0 : 22 * V.zoom)), q.text, q.big ? 30 : 24, q.big ? 1.9 : 0.75);
      ({ 'は…': sfx.sniff, 'はっ…': sfx.sniff, めえ: sfx.mee, 'あけまして、めえでとう': sfx.mee, ざぶん: sfx.splash, 'がおー！': sfx.roar, '…にゃ': sfx.nya })[q.text]?.();
      if (q.big) cheer = 1;
    } else if (q.k === 'blow') {
      sfx.sneeze();
      gust = 1;
      tumble = 1;
      quake = 1;
      for (let i = 0; i < 46; i++) drops.push({ x, y, vx: (Math.random() - 0.5) * 900 * V.px, vy: (0.2 + Math.random()) * 520 * V.px, r: (2 + Math.random() * 4) * V.px, t: 0, life: 0.5 + Math.random() * 0.5, color: '#ffffff', g: 0 });
    } else if (q.k === 'spout') {
      sfx.spout();
      for (let i = 0; i < 70; i++) drops.push({ x: x + (Math.random() - 0.5) * 20 * V.px, y: y - 90 * V.sp, vx: (Math.random() - 0.5) * 330 * V.px, vy: -(220 + Math.random() * 330) * V.px, r: (2 + Math.random() * 3.6) * V.px, t: -Math.random() * 1.1, life: 1.5, color: i % 3 ? '#ffffff' : '#2b7fae', g: 620 * V.px });
    } else if (q.k === 'sprout') {
      sfx.sprout();
      for (let i = 0; i < 30; i++) drops.push({ x, y: V.land, vx: (Math.random() - 0.5) * 420 * V.px, vy: -(80 + Math.random() * 260) * V.px, r: (2 + Math.random() * 4) * V.px, t: 0, life: 1, color: '#ffffff', g: 700 * V.px });
    }
  }
}

/* ---- 指 ---- */
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  if (phase === 'ready' || phase === 'trace' || phase === 'model') fly();
  if (phase !== 'fly') return;
  hand = { id: e.pointerId, y0: e.clientY, aim0: clamp(L.k.y + L.k.vy * 0.1, 0, BOX) };
  L.aim = hand.aim0;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
});
cv.addEventListener('pointermove', (e) => {
  if (phase !== 'fly') return;
  if (!hand) {
    // 指を置いたまま次の字へ来た人も、マウスを押さない人も、動かせばついてくる
    if (e.pointerType !== 'mouse' && !e.buttons) return;
    hand = { id: e.pointerId, y0: e.clientY, aim0: L.k.y };
  }
  if (hand.id !== e.pointerId) return;
  const aim = hand.aim0 + ((hand.y0 - e.clientY) * V.px) / V.s;
  L.aim = clamp(aim, 0, BOX);
  if (aim !== L.aim) {
    hand.y0 = e.clientY;
    hand.aim0 = L.aim;
  }
});
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, (e) => hand?.id === e.pointerId && (hand = null));
const KEYS = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !KIDS) {
    if (!$('sheet').hidden) closeSheet();
    else if (app.dataset.screen === 'play') goHome();
    return;
  }
  if ((e.key === 'm' || e.key === 'M') && !KIDS) return toggleSound();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const k = KEYS[e.key];
  if (!k && e.key !== ' ') return;
  if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur();
  e.preventDefault();
  sfx.wake();
  if (k) keys.add(k);
  if (!e.repeat) fly();
});
addEventListener('keyup', (e) => {
  const k = KEYS[e.key];
  if (!k || !keys.delete(k)) return;
  if (L && !keys.size) L.aim = clamp(L.k.y + L.k.vy * 0.12, 0, BOX);
});

/* ---- 1コマ ---- */
let arms = 0;
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (app.dataset.screen === 'play') tick(dt);
}
function tick(dt, quiet = false) {
  clock += dt;
  const still = !$('sheet').hidden && !ended;
  if (!still) {
    pt += dt;
    if (phase === 'fly') {
      acc += dt;
      while (acc >= DT && phase === 'fly') {
        acc -= DT;
        advance();
      }
    } else stage();
    for (const q of words) q.t += dt;
    words = words.filter((q) => q.t < q.life);
    for (const q of drops) {
      q.t += dt;
      if (q.t < 0) continue;
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (!q.g) q.vx *= 0.96;
    }
    drops = drops.filter((q) => q.t < q.life && q.y < V.h);
    quake = Math.max(0, quake - dt * 2.4);
    cheer = Math.max(0, cheer - dt * 0.8);
    gust = Math.max(0, gust - dt * 0.9);
    if (tumble) tumble = Math.max(0, tumble - dt * 0.42);
  }
  arms += ((phase === 'fly' && pt > 0.5 ? close : 0) - arms) * Math.min(1, dt * 5);
  rest = phase === 'gather' || phase === 'alive' ? Math.min(1, rest + dt * 1.3) : 0;
  const blow = ['model', 'trace', 'ready', 'fly', 'read'].includes(phase) ? 1 : 0;
  calmA += (blow - calmA) * Math.min(1, dt * 4);
  if (L && !calm.matches) for (let i = 0; i < go.length; i++) go[i] += windAt(L.part.w, BOX + V.hi - (i + 0.5) * 10) * force * dt;
  const v = L && phase === 'fly' ? Math.abs(windAt(L.part.w, L.k.y)) / 86 : 0.25;
  weather(clamp(v * force + gust), phase === 'fly' ? clamp(L.path[L.path.length - 1][2] / 150) : 0);
  if (eye) eye.u = calm.matches ? 1 : Math.min(1, eye.u + dt * 1.6);
  if (!quiet) paint();
}
function stage() {
  if (phase === 'model') {
    // お手本の凧が、指といっしょに書いてみせる
    const span = ((part().h.length - 1) * BEAT) / force;
    const u = clamp((pt - 0.5) / (span * 0.8));
    trace(u);
    if (u >= 1 && pt > span * 0.8 + 0.9) toReady();
  } else if (phase === 'trace') {
    trace(ease(pt / 0.75));
    if (pt > 0.75) toReady();
  } else if (phase === 'read') {
    if (pt > reading() - 0.45 && cueSound < 1) {
      cueSound = 1;
      sfx.kami();
    }
    if (pt > reading()) {
      n++;
      miss = null;
      if (fix >= 0 || n >= D.work.parts.length) gather();
      else begin();
    }
  } else if (phase === 'gather') {
    if (pt > 1.05 && crows.length && cueSound < 2) {
      cueSound = 2;
      sfx.kaa();
    }
    if (pt > (crows.length ? 2.2 : 1.25)) live();
  } else if (phase === 'alive') {
    cues();
    if (pt > ALIVE[D.work.id].sec && !ended) finish();
  }
}
function toReady() {
  setPhase('ready');
  if (KIDS) say('さわって、うえと したに');
  else if (n === 1 && !day(D.i).tries && D.i === 0) say('白い風は右へ、青い風は左へ');
  else if (D.half && n === 0) say('お手本は、はじめだけ。のこりはじぶんで');
  else if (D.fade && n === 0) say('お手本は飛びだすと消える');
}

function paint() {
  const c = cx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.drawImage(V.back, 0, 0);
  if (eye && ended) return after(c);
  const jolt = calm.matches ? 0 : (quake * 5 + (phase === 'alive' ? ALIVE[D.work.id].shake(pt) * 5 : 0)) * V.px;
  c.setTransform(1, 0, 0, 1, Math.sin(clock * 83) * jolt, Math.cos(clock * 71) * jolt * 0.7);
  if (L && bandNow) wind(c, V, L.part.w, bandNow, go, calmA, clock);
  c.drawImage(V.field, 0, 0);
  const flying = ['model', 'trace', 'ready', 'fly', 'read'].includes(phase);
  // お手本
  if (flying && (phase !== 'read' || miss)) {
    // 直す所があるときは、読んでもらうあいだ、朱のお手本を下に出しておく
    c.globalAlpha = phase === 'fly' && D.fade ? 0.6 * clamp(1 - pt * 0.8) : phase === 'read' ? 0.6 * clamp((reading() - 0.4 - pt) * 5) : 0.6;
    c.drawImage(red.cv, 0, 0);
    c.globalAlpha = 1;
    if (phase === 'read') c.globalAlpha = 1;
    else if (phase !== 'fly') way(c);
    else if (!D.fade) {
      c.globalAlpha = 0.55;
      way(c);
      c.globalAlpha = 1;
    }
  }
  // 書いている字
  if (phase === 'fly' || phase === 'read') {
    if (dots.length > inked) {
      ink(layer.c, dots, box, V.s, { from: inked, seed: n + 1 });
      inked = dots.length;
    }
    const u = phase === 'read' ? ease((pt - reading() + 0.45) / 0.45) : 0;
    if (u > 0) moving(c, n, (x, y) => box(x, y), mini, u, V.s, (V.mini.w / 300) * 0.84 * 1.25);
    else c.drawImage(layer.cv, 0, 0);
  }
  paperOf(c);
  if (phase === 'gather') picGather(c);
  if (phase === 'alive') picAlive(c);
  people(c);
  if (phase === 'model') guide(c);
  if (phase === 'ready') {
    const w = Math.sin(clock * 3.4);
    const [x, y] = box(bird.x, bird.y);
    const right = x > V.w - 90 * V.px ? -1 : 1;
    const z = V.zoom;
    const hx = x + right * 54 * z;
    const hy = y + 36 * z - w * 9 * z;
    arrows(c, hx, hy + 14 * z, 1.05 * z, w > 0.2 ? 1 : 0, w < -0.2 ? 1 : 0);
    finger(c, hx, hy, 0.95 * z);
    if (!KIDS && !n && lastDone() < 0) hint(c, hx + 100 * z, y + 58 * z, 'さわると、とぶ', clamp(pt * 3));
    drift(c, 1);
  }
  if (phase === 'fly' && (D.i < 2 || KIDS)) drift(c, 0.9);
  if (phase === 'fly') outside(c);
  if (phase === 'read') {
    if (miss) correct(c);
    verdict(c);
  }
  hints(c);
  for (const q of drops) {
    if (q.t < 0) continue;
    c.globalAlpha = clamp((1 - q.t / q.life) * 2.2);
    c.fillStyle = q.color;
    c.beginPath();
    c.arc(q.x, q.y, q.r, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  for (const q of words) {
    if (q.t < 0) continue;
    const u = q.t / q.life;
    const grow = q.t < 0.1 ? 0.5 + q.t * 7 : q.t < 0.2 ? 1.2 - (q.t - 0.1) * 2 : 1;
    const size = q.size * V.zoom * 1.12 * grow;
    const half = (q.text.length * size) / 2 + 6 * V.px;
    word(c, clamp(q.x, V.left + half, V.w - half), q.y - u * 6 * V.px, q.text, size, q.color, PAPER, u > 0.8 ? (1 - u) * 5 : 1, q.tilt * 0.6);
  }
}
/** 終わりの空: 生きている絵と人を、紙の上へ寄せる。 */
function after(c) {
  const u = ease(eye.u);
  const y = mix(V.land, eye.y, u);
  const k = mix(1, eye.k, u);
  c.drawImage(eye.snow, 0, y - eye.y);
  c.setTransform(k, 0, 0, k, (V.w / 2) * (1 - k), y - V.land * k);
  picAlive(c);
  people(c);
  c.setTransform(1, 0, 0, 1, 0, 0);
}
/** i 番めの字を、場所 a から b へ動かしながらかく。 */
function moving(c, i, a, b, u, ka, kb) {
  const p = D.work.parts[i];
  ink(c, strokes[i], (x, y) => {
    const q = a(x, y);
    const [px, py] = place(p, x, y);
    const r = b(px, py);
    return [mix(q[0], r[0], u), mix(q[1], r[1], u)];
  }, mix(ka, fat(p.k) * kb, u), { dry: false, seed: i + 1 });
}
/** 右上の紙。書いた字が、絵の中の場所におさまっていく。 */
function paperOf(c) {
  const m = V.mini;
  if (!m.w || phase === 'alive') return;
  const u = phase === 'gather' ? clamp(1 - pt * 3) : 1;
  if (u <= 0) return;
  c.globalAlpha = u;
  sheetOf(c, m.x, m.y, m.w, m.h, 2.5 * V.px);
  c.globalAlpha = 1;
  if (phase === 'gather') return;
  // いま書いている字と、紙へ飛んでいくとちゅうの字は、まだ置かない
  const off = phase === 'read' || fix >= 0 ? n : -1;
  const key = `${strokes.length}/${off}/${phase === 'read'}/${F.k}/${F.dx}/${F.dy}/${m.x}/${D.i}/${n}`;
  if (little.key !== key) {
    // 紙の上の絵は、字が増えたときだけかく
    little = { key, cv: canvasOf(m.w, m.h) };
    const l = little.cv.getContext('2d');
    l.translate(-m.x, -m.y);
    // いま書く字が、絵のどこに入るか
    const p = part();
    l.globalAlpha = 0.45;
    if (phase !== 'read') ink(l, L.model, (x, y) => mini(...place(p, x, y)), fat(p.k) * (V.mini.w / 300) * 1.05, { color: RED, dry: false });
    l.globalAlpha = 1;
    for (let i = 0; i < strokes.length; i++) if (i !== off) still(l, i, mini, (V.mini.w / 300) * 0.84 * 1.25);
  }
  c.drawImage(little.cv, m.x, m.y);
}
let little = { key: '', cv: null };
function still(c, i, at, k) {
  const p = D.work.parts[i];
  ink(c, strokes[i], (x, y) => at(...place(p, x, y)), fat(p.k) * k, { dry: false, seed: i + 1 });
}
function picGather(c) {
  strokes.forEach((_, i) => {
    const u = ease((pt - 0.1 - i * 0.06) / 0.6);
    const p = D.work.parts[i];
    ink(c, strokes[i], (x, y) => {
      const q = place(p, x, y);
      const a = mini(...q);
      const b = pic(...q);
      return [mix(a[0], b[0], u), mix(a[1], b[1], u) - Math.sin(u * 3.14) * 20 * V.px];
    }, fat(p.k) * mix((V.mini.w / 300) * 1.05, V.sp, u), { dry: false, seed: i + 1 });
  });
  crows.forEach((q, i) => {
    const u = ease((pt - 0.85 - i * 0.16) / 0.9);
    if (u <= 0) return;
    const [x, y] = pic(mix(q.from[0], q.x, u), mix(q.from[1], q.y, u) + Math.sin(u * 9) * 14 * (1 - u));
    crow(c, x, y, V.sp * F.k * 0.95, 1 - ease((u - 0.86) / 0.14), clock + i);
  });
}
function picAlive(c) {
  const a = ALIVE[D.work.id];
  const t = ended ? pt : Math.min(pt, a.sec);
  // 太さはそのままで、形だけが動く
  layer.clear();
  D.work.parts.forEach((p, i) => {
    const { dx = 0, dy = 0, sx = 1, sy = 1, rot = 0 } = a.part(i, t);
    const [co, si] = [Math.cos(rot), Math.sin(rot)];
    ink(layer.c, strokes[i], (x, y) => {
      const [u, v] = place(p, x, y);
      const [m, q] = [(u - p.at[0]) * sx, (v - p.at[1]) * sy];
      return pic(p.at[0] + dx + m * co + q * si, p.at[1] + dy + q * co - m * si);
    }, fat(p.k) * V.sp * F.k, { seed: i + 1 });
  });
  c.drawImage(layer.cv, 0, 0);
  crows.forEach((q, i) => {
    const { dx = 0, dy = 0, flap = 0 } = a.bird(i, t);
    const [x, y] = pic(q.x + dx, q.y + dy);
    crow(c, x, y, V.sp * F.k * 0.95, flap, clock + i);
  });
}
/** 下の人の声と、点。1組にして、人の頭の上に出す。 */
function verdict(c) {
  const { score } = marks[n];
  const out = clamp((reading() - 0.03 - pt) * 6);
  const u = clamp((pt - 0.12) / 0.16);
  if (u <= 0 || out <= 0) return;
  const z = V.zoom * 0.95;
  const x = V.left + (V.w - V.left) * 0.2;
  const y = V.land - 50 * z;
  c.globalAlpha = out;
  const size = 46 * z * (u < 1 ? 0.5 + u * 0.65 : 1.15 - clamp((pt - 0.28) * 5) * 0.15);
  word(c, x, y, heard, size, undefined, PAPER, out, -0.05);
  const r = 27 * z;
  const rx = x + (heard.length * 23 + 40) * z;
  const v = clamp((pt - 0.3) / 0.45);
  c.globalAlpha = out;
  if (score >= 62) seal(c, rx, y, r, score >= 85 ? 8 : 0, v);
  if (!KIDS && v > 0.2) word(c, rx, y + z, score >= 62 ? `${score}` : `${score}点`, 25 * z, RED, PAPER, out);
  c.globalAlpha = 1;
}
/** 先生の朱: いちばんはなれた所に丸をつけて、お手本の線まで引く。 */
function correct(c) {
  const u = clamp((pt - 0.5) / 0.35);
  const out = clamp((reading() - 0.5 - pt) * 5);
  if (u <= 0 || out <= 0) return;
  const z = V.zoom;
  const inside = (v) => clamp(v, V.left + 26 * z, V.w - 26 * z);
  const [x, y] = [inside(X(miss.x)), Y(miss.y)];
  const [tx, ty] = box(miss.tx, miss.ty);
  const half = (miss.say.length * 25 * z) / 2 + 9 * z;
  c.globalAlpha = out;
  c.strokeStyle = RED;
  c.lineCap = 'round';
  c.lineWidth = 3.6 * z;
  c.beginPath();
  c.arc(x, y, 19 * z, -1.9, -1.9 + 6.5 * u);
  c.stroke();
  const d = Math.hypot(tx - x, ty - y) || 1;
  if (u >= 1 && d > 24 * z) {
    c.beginPath();
    c.moveTo(x + ((tx - x) / d) * 19 * z, y + ((ty - y) / d) * 19 * z);
    c.lineTo(tx, ty);
    c.stroke();
  }
  c.globalAlpha = 1;
  const size = 25 * z;
  // お手本と反対の側へ。空のはしでは、内がわへ
  const over = ty >= y ? y - 44 * z : y + 44 * z;
  const at = over < V.oy - 20 * z || over < 40 * z ? y + 44 * z : over > V.land - 90 * z ? y - 44 * z : over;
  word(c, clamp(x, V.left + half, V.w - half), at, miss.say, size, RED, PAPER, out * clamp((pt - 0.75) * 6));
}
/** 空に書く、ひとこと。はしでは、画面の中へ。 */
function hint(c, x, y, text, a) {
  const size = 24 * V.zoom;
  const half = (text.length * size) / 2 + 10 * V.zoom;
  word(c, clamp(x, V.left + half, V.w - half), y, text, size, undefined, PAPER, a);
}
/** はじめての日の1字めだけ: 指のことと、風のこと。 */
function hints(c) {
  if (KIDS || n || D.i !== 0 || day(0).tries) return;
  if (phase === 'model') hint(c, V.w, Y(238), '指は上と下だけ', clamp(pt * 3));
  else if (phase === 'fly') hint(c, X(150), V.oy + 24 * V.zoom, '横は風まかせ', clamp((pt - 0.5) * 4) * clamp((3.4 - pt) * 3));
}
/** 書きはじめの点と、書く向き。 */
function way(c) {
  const p = L.tehon;
  const s = V.s / 1.2;
  const run = phase === 'ready' ? (clock * 46) % 46 : 0;
  let went = 0;
  let next = 30 + run;
  const upto = phase === 'ready' || phase === 'fly' ? p.length * shownTo() : L.traced;
  for (let i = 1; i < upto - 4; i++) {
    went += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (went < next) continue;
    next += 46;
    const q = p[Math.min(p.length - 1, i + 3)];
    const o = p[Math.max(0, i - 3)];
    along(c, ...box(p[i][0], p[i][1]), Math.atan2(-(q[1] - o[1]), q[0] - o[0]), s);
  }
  // つづきは自分で。着く所だけ、丸で
  if (shownTo() < 1) {
    const [ex, ey] = box(...p[p.length - 1]);
    c.setLineDash([5 * s, 5 * s]);
    for (const [color, w] of [['#ffffff', 7], [RED, 3.6]]) {
      c.beginPath();
      c.arc(ex, ey, 15 * s, 0, 7);
      c.strokeStyle = color;
      c.lineWidth = w * s;
      c.stroke();
    }
    c.setLineDash([]);
  }
  const [x, y] = box(...p[0]);
  c.beginPath();
  c.arc(x, y, (9 + Math.sin(clock * 5) * 1.6) * s, 0, 7);
  c.fillStyle = RED;
  c.fill();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 3.4 * s;
  c.stroke();
}
/** いまの高さの風が、凧をどちらへ運ぶか。 */
function drift(c, a) {
  const u = windAt(L.part.w, bird.y);
  if (Math.abs(u) < 14 || a <= 0) return;
  const dir = u > 0 ? 1 : -1;
  const [x, y] = box(bird.x, bird.y);
  const len = (26 + Math.abs(u) * 0.5) * V.zoom;
  const at = x + dir * (V.s * 24 + len + Math.sin(clock * 7) * 4 * V.zoom);
  const h = y - V.s * 26;
  c.globalAlpha = a;
  dart(c, at + dir * 2.4 * V.zoom, h, len + 5 * V.zoom, dir, 7.4 * V.zoom, u > 0 ? '#ffffff' : PAPER);
  dart(c, at, h, len, dir, 5 * V.zoom, INKY);
  c.globalAlpha = 1;
}
const INKY = '#1c1a1c';
/** はじめての1字: 凧と指が、いっしょに動いてみせる。 */
function guide(c) {
  const span = ((part().h.length - 1) * BEAT) / force;
  const u = clamp((pt - 0.5) / (span * 0.8));
  const p = L.tehon[Math.round(u * (L.tehon.length - 1))];
  const h = handAt(part().h, u * span * force, BEAT);
  const [x, y] = box(p[0], p[1]);
  const fx = Math.min(V.w - 26 * V.zoom, X(BOX) - 8 * V.zoom);
  const fy = Y(h);
  c.strokeStyle = 'rgba(28,26,28,0.55)';
  c.lineWidth = 2 * V.zoom;
  c.setLineDash([3 * V.zoom, 6 * V.zoom]);
  c.beginPath();
  c.moveTo(x + 20 * V.zoom, y - 14 * V.zoom);
  c.lineTo(fx - 10 * V.zoom, fy + 8 * V.zoom);
  c.stroke();
  c.setLineDash([]);
  const go1 = h - handAt(part().h, Math.max(0, u * span * force - 0.2), BEAT);
  arrows(c, fx, fy + 16 * V.zoom, 1.2 * V.zoom, go1 > 2 ? 1 : 0, go1 < -2 ? 1 : 0);
  finger(c, fx, fy, 1.15 * V.zoom);
}
const CROWD = [
  { x: 0.1, look: { coat: '#2b6f9e', skirt: true, stick: true, hair: '#8795a1' }, s: 1 },
  { x: 0.2, look: { coat: '#f2b632', hat: RED }, s: 0.74 },
  { x: 0.33, look: { coat: '#1f3f5c' }, s: 1.08 },
];
function people(c) {
  const z = V.man;
  const y = V.land + 25 * z;
  const wide = V.w - V.left;
  V.crowd = V.left + wide * 0.22;
  const kid = V.left + wide * 0.72;
  const hop = (i) => (cheer > 0.4 ? Math.abs(Math.sin(clock * 11 + i * 1.3)) * 9 * cheer : 0);
  for (const [i, q] of CROWD.entries()) {
    // 線にのっているあいだ、手があがっていく。はなれると、さがる
    const lift = phase === 'fly' && !KIDS ? mix(0.35, 2.4 - i * 0.18, arms) + arms * Math.sin(clock * 9 + i) * 0.12 : 0.35;
    const up = cheer > 0.4 ? 2.5 + Math.sin(clock * 14 + i) * 0.3 : lift;
    const lost = tumble > 0.3 ? 1 : 0;
    person(c, V.left + wide * q.x, y + (i % 2) * 5 * z, z * q.s, q.look, { arms: [up, i === 0 ? 0.5 : up], hop: hop(i), lean: lost * 0.24 });
  }
  dog(c, V.left + wide * 0.42, y + 8 * z, z, clock, cheer > 0.4 ? 1 : 0);
  // 凧と、糸と、あげている子
  const flying = !['gather', 'alive'].includes(phase);
  let [x, by] = box(bird.x, bird.y);
  if (phase === 'model') {
    const span = ((part().h.length - 1) * BEAT) / force;
    const p = L.tehon[Math.round(clamp((pt - 0.5) / (span * 0.8)) * (L.tehon.length - 1))];
    [x, by] = box(p[0], p[1]);
    if (pt < 0.5) [x, by] = [mix(...[box(bird.x, bird.y)[0], x], ease(pt * 2)), mix(box(bird.x, bird.y)[1], by, ease(pt * 2))];
  } else if (phase === 'trace' || phase === 'ready') {
    const s = L.tehon[0];
    const u = phase === 'trace' ? ease(pt / 0.6) : 1;
    bird.x = mix(bird.x, s[0], u * 0.3);
    bird.y = mix(bird.y, s[1], u * 0.3);
    if (phase === 'ready') bird.x = s[0];
    [x, by] = box(bird.x, bird.y);
    by += Math.sin(clock * 3) * 1.6 * V.px;
  } else if (!flying) {
    const [tx, ty] = [V.left + wide * 0.91, y + 12 * z];
    const u = ease(rest);
    [x, by] = [mix(x, tx, u), mix(by, ty, u)];
  }
  const tilt = phase === 'fly' ? clamp(L.k.vx / 86, -1, 1) * 0.34 : Math.sin(clock * 1.6) * 0.06;
  const kw = 40 * V.s * (V.s / V.px > 1.5 ? 0.86 : 1);
  const roll = tumble > 0.15 ? 1 : 0;
  const pull = phase === 'fly' ? clamp(L.k.vy / 120, -1, 1) : 0;
  const reach = flying ? 2.35 : cheer > 0.4 ? 2.6 : 0.4;
  if (flying) {
    const hx = kid - 6 * z;
    const hy = y - 30 * z;
    line(c, hx, hy, x + Math.sin(tilt) * kw * 0.65, by - Math.cos(tilt) * kw * 0.65, V.s, 0.7 + pull * 0.3);
  }
  person(c, kid, y, z * 1.12, { coat: RED }, { arms: [reach + pull * 0.25, flying ? 1.9 + pull * 0.3 : reach], hop: flying ? 0 : hop(2), lean: flying ? -pull * 0.16 : 0, fall: roll });
  if (flying) kite(c, x, by, kw, tilt, { ghost: phase === 'model' });
  else kite(c, x, by, kw * mix(1, 0.8, rest), 0.1 + rest * 0.16, { shade: false });
}

/* ---- 1枚の絵にする（終わりの札、日の一覧、送る絵） ---- */
const EDGE = ['kao', 'tsukushi'];
function picture(c, w, h, work, art, { x = 0.5, full = true, foot = 0.1, person: who = true, crowd = false } = {}) {
  const land = h * (1 - foot);
  const z = h / 420;
  sky(c, w, h, land, z * 0.8);
  ground(c, w, h, land, z * 0.9);
  const k = Math.min((land * 0.95) / 324, (w * 0.96) / 306);
  const f = fitIn(work, art);
  const at = (a, b) => [w * x + (a * f.k + f.dx - 150) * k, land - 2 * z - (b * f.k + f.dy) * k];
  const l = canvasOf(w, h);
  const lc = l.getContext('2d');
  work.parts.forEach((p, i) => art[i] && ink(lc, art[i], (a, b) => at(...place(p, a, b)), fat(p.k) * k * f.k, { dry: full, seed: i + 1 }));
  c.drawImage(l, 0, 0);
  if (art.length) for (const [a, b] of work.birds) crow(c, ...at(a, b), k * f.k * 0.95);
  if (!who) return;
  // ポスターと同じ: 最後の字から糸がのびて、米つぶの人の手まで
  const kx = w * x + 176 * k;
  const ky = land + 17 * z;
  const u = 1.05 * z;
  const tail = art[art.length - 1]?.at(-1);
  if (tail) {
    // 絵のまんなかで終わる題では、凧は右上へ
    const [ex, ey] = EDGE.includes(work.id) ? at(...place(work.parts[art.length - 1], tail[0], tail[1])) : [w * x + 146 * k, land - 262 * k];
    const kw = 34 * k;
    line(c, kx - 6 * u, ky - 31 * u, ex + kw * 0.2, ey - kw * 0.6, z * 1.4, 0.8);
    kite(c, ex, ey, kw, 0.24);
  }
  person(c, kx, ky, u, { coat: RED }, { arms: [2.5, 2.5] });
  if (!crowd) return;
  CROWD.forEach((q, i) => person(c, w * x + (-190 + q.x * 190) * k, ky + (i % 2) * 6 * z, u * q.s, q.look, { arms: [i === 1 ? 2.6 : 0.4, i ? 2.6 : 0.5], hop: i === 1 ? 7 : 0 }));
  dog(c, w * x - 104 * k, ky + 9 * z, u, 1.2);
}
const pack = (list) => list.map((s) => thin(s, 6).flatMap((q) => [Math.round(q[0]), Math.round(q[1]), Math.round(q[2] * 10)]));
const unpack = (art) => art.map((f) => Array.from({ length: Math.floor((f?.length ?? 0) / 3) }, (_, i) => [f[i * 3], f[i * 3 + 1], f[i * 3 + 2] / 10, 0]));

/* ---- 終わったとき ---- */
/** 次に気をつけること。1つだけ。 */
function tip() {
  const pts = paths.flat();
  const part = (ok) => pts.filter(ok).length / Math.max(1, pts.length);
  if (part((q) => q[1] < 3) > 0.2) return '下につきっぱなし。ときどき指を上へ';
  if (part((q) => q[1] > BOX - 3) > 0.2) return '上につきっぱなし。ときどき指を下へ';
  const all = D.work.parts.map((p, i) => shape(p, paths[i]));
  const mean = (k) => all.reduce((a, q) => a + Math.log2(clamp(q[k], 0.1, 8)), 0) / all.length;
  const h = mean('h');
  const w = mean('w');
  if (Math.max(Math.abs(h), Math.abs(w)) < 0.1) return '';
  if (Math.abs(h) > Math.abs(w)) return h > 0 ? '上下に動かしすぎ。曲がる所の、少し前で返す' : '上下が小さめ。もっと大きく動かす';
  return w > 0 ? '横にのびすぎ。風の強い高さは早く通りぬける' : '横が足りない。風にのる時間をもう少し長く';
}
function finish() {
  if (KIDS) {
    ended = { kids: true };
    toDiary(said(D.work.id), (c, w, h) => picture(c, w, h, D.work, strokes, { x: 0.46, crowd: true }));
    $('sheet').hidden = false;
    $('card').className = $('sheet').className = 'kids';
    $('card').innerHTML = `<button class="btn main" data-do="next">つぎの え<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12.500 6l6 6-6 6" /></svg></button>`;
    return;
  }
  const score = Math.round(marks.reduce((a, q) => a + q.score, 0) / marks.length);
  const q = (save.days[D.i] ??= day(D.i));
  q.tries++;
  const better = score > q.best && q.tries > 1;
  if (score >= q.best || !q.art) q.art = pack(strokes);
  q.best = Math.max(q.best, score);
  keep();
  const name = nameOf(D.work.id, oddities(D.work, paths), score);
  const heard = marks.map((m, i) => (m.read === D.work.parts[i].c ? shown(i) : (m.read ?? '？'))).join('');
  // 花丸の日は、ほめるだけ
  ended = { score, better, best: q.best, name, heard, tip: score < 85 ? tip() : '' };
  $('live').textContent = `${name}。${score}点`;
  result();
  send();
}
/** 終わり: 空の絵はそのまま。下の雪の上に、名前と点を書いた凧の紙を置く。 */
function result() {
  const { score, better, best, name, heard, tip: help } = ended;
  const next = D.i + 1 < DAYS;
  const right = heard === D.work.word;
  sheet(`<div class="fuda"><canvas id="mark" width="240" height="240" role="img" aria-label="${score}点"></canvas>
    <div class="text"><h2 id="cardTitle"${name.split('、').some((q) => q.length > 8) ? ' class="long"' : ''}>${name}</h2>
    <p>${right ? `下の人は、ちゃんと<i>「${heard}」と</i>読んだ` : `下の人には<i>「${heard}」と</i>読めた`}</p>
    <p class="why${better ? ' good' : ''}">${better ? 'いままでで、いちばん' : help || (best > score ? `いちばんは ${best}点` : '')}</p></div></div>
    <div class="row">${next ? `<button class="btn main" data-do="next">${dayOf(D.i + 1).name}へ</button>` : ''}<button class="btn ${next ? '' : 'main'}" data-do="again">もう一度</button></div>
    ${marks.length > 1 && marks.some((m) => m.score < 100) ? `<div class="redo"><span>1字だけなおす</span>${marks.map((m, i) => `<button data-redo="${i}"${m.score < 85 && m.score === Math.min(...marks.map((q) => q.score)) ? ' class="low"' : ''} aria-label="「${shown(i)}」だけ書きなおす。いま${Math.round(m.score)}点">${shown(i)}<small>${Math.round(m.score)}</small></button>`).join('')}</div>` : ''}`, 'result');
  app.classList.add('over');
  stamp($('mark').getContext('2d'), 120, 120, 92, score);
  step();
}
/** 先生の朱の丸と、点。 */
function stamp(c, x, y, r, score) {
  c.lineWidth = 1;
  if (score >= 62) seal(c, x, y, r, score >= 85 ? 8 : 0, 1);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // 丸のつかない点には「点」をつける。数字だけだと、何の数か分からない
  c.font = `400 ${r * (score < 62 ? 0.82 : score > 99 ? 0.8 : 0.98)}px ${FUDE}`;
  brush(c, score < 62 ? `${score}点` : String(score), x, y - r * 0.02, r, RED);
}
let eye = null; // 終わりの空の寄せかた { k, y, snow }
/** 終わったら、絵を紙の上の空にぜんぶ収める。 */
function step() {
  eye = null;
  if (!ended || KIDS || V.side) return;
  const y = V.vh - $('card').offsetHeight - 20 - (38 * V.man) / V.px;
  const high = (V.land - (V.py0 - 336 * V.sp)) / V.px;
  const snow = canvasOf(V.w, V.h);
  ground(snow.getContext('2d'), V.w, V.h, y * V.px, Math.max(1, Math.min(1.5, V.vw / 700)) * V.px);
  eye = { k: Math.min(1, (y - 60) / high), y: y * V.px, snow, u: 0 };
}
/** 送る絵: 空の絵と、右に縦書きの札。 */
function photo() {
  const cv2 = canvasOf(1280, 800);
  const c = cv2.getContext('2d');
  picture(c, 1280, 800, D.work, strokes, { x: 0.4, crowd: true });
  c.fillStyle = PAPER;
  c.fillRect(1010, 0, 270, 800);
  c.fillStyle = RED;
  c.fillRect(1010, 0, 270, 44);
  c.fillRect(1010, 776, 270, 24);
  c.fillStyle = INKY;
  c.fillRect(1004, 0, 8, 800);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const col = (text, x, size, color, y0 = 74) => {
    [...text].forEach((ch, i) => {
      const low = '、。'.includes(ch);
      c.font = `400 ${size}px ${FUDE}`;
      brush(c, ch, x + (low ? size * 0.5 : 0), y0 + size * 0.5 + i * size * 1.04 - (low ? size * 0.5 : 0), size, color);
    });
  };
  const word0 = D.work.word;
  col(word0, 1194, Math.min(128, 690 / word0.length / 1.04), INKY, 66);
  const name = ended.name;
  col(name, 1076, Math.min(50, 520 / name.length / 1.04), INKY, 72);
  stamp(c, 1084, 690, 52, ended.score);
  return cv2.toDataURL('image/jpeg', 0.86);
}
/** こどもの えにっき（/kodomo/）へ: この1回の絵と、1文。 */
function toDiary(kids, paint) {
  if (parent === window) return;
  let image;
  try {
    const q = canvasOf(960, 720);
    paint(q.getContext('2d'), 960, 720);
    image = q.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: kids, kids, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
function send() {
  if (parent === window) return;
  if (D.i === dared) answered = true;
  const text = `凧あげ ${D.name}「${D.work.word}」 ${ended.score}点\n空に書いたら、${ended.name}になった\n${ended.heard === D.work.word ? '下の人は、ちゃんと読めた。' : `下の人には「${ended.heard}」と読めた。`}`;
  let image;
  try {
    image = photo();
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}

/* ---- 札 ---- */
function sheet(html, cls = '') {
  $('card').className = cls;
  $('sheet').className = cls;
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelector('.main, .btn')?.focus({ preventScroll: true });
}
function help() {
  sheet(`<h2 id="cardTitle">遊び方</h2>
    <canvas id="how" width="680" height="300" aria-hidden="true"></canvas>
    <p class="note">指を上と下に動かすと、たこも動きます。横には動かせません。<b>白い風は右へ、青い風は左へ</b>。高さをえらんで、風にのせて字を書きます。</p>
    <p class="note">書いた字がぜんぶで1つの絵になります。5つ書くと、お手本がはじめだけになります。</p>
    <p class="note">キーは ↑ と ↓。M で音。</p>
    <button class="btn" data-do="ok">とじる</button>`, 'paper');
  const c = $('how').getContext('2d');
  sky(c, 680, 300, 330);
  const p = WORKS[1].parts[0];
  const v = { w: 680, s: 1, oy: 0, hi: 0, lo: 0 };
  wind(c, v, p.w, bands(p.w, 0, 0), Array.from({ length: 40 }, (_, i) => i * 13), 1, 0);
  const m = strokeOf(p.path, 1e5);
  ink(c, m, (x, y) => [190 + x, 300 - y], 1, { to: Math.round(m.length * 0.62), dry: false });
  const e = m[Math.round(m.length * 0.62)];
  kite(c, 190 + e[0], 300 - e[1], 46, 0.24);
  arrows(c, 590, 160, 2, 0, 0);
  finger(c, 590, 134, 1.7);
}
function list() {
  const m = Math.min(DAYS, Math.max(5, lastDone() + 2));
  const rows = Array.from({ length: m }, (_, i) => {
    const q = day(i);
    const d = dayOf(i);
    return `<li><button data-day="${i}" aria-label="${d.name}${q.tries ? `、${q.best}点` : ''}" ${isOpen(i) ? '' : 'disabled'}><canvas data-art="${i}" width="200" height="180" aria-hidden="true"></canvas><b>${d.name}</b>${q.tries ? '' : `<span class="${isOpen(i) ? 'can' : ''}">${isOpen(i) ? '書く' : 'まだ'}</span>`}</button></li>`;
  });
  sheet(`<h2 id="cardTitle">日をえらぶ</h2><ul class="list">${rows.join('')}</ul>${before ? `<p class="note">前の「凧あげ」（高く上げるゲーム）の記録: ${before.toLocaleString('ja-JP')}点</p>` : ''}<button class="btn" data-do="ok">とじる</button>`, 'long');
  // つぎに書く日が見える所まで
  const ul = $('card').querySelector('.list');
  ul.scrollTop = (ul.querySelector('.can')?.closest('li').offsetTop ?? 0) - ul.clientHeight * 0.6;
  for (const q of $('card').querySelectorAll('[data-art]')) {
    const i = Number(q.dataset.art);
    const c = q.getContext('2d');
    try {
      picture(c, 200, 180, dayOf(i).work, unpack(day(i).art ?? []), { full: false, person: false });
      if (day(i).tries) stamp(c, 158, 140, 30, day(i).best);
    } catch {
      sky(c, 200, 180, 170);
    }
  }
}
function closeSheet() {
  if (ended) return;
  $('sheet').hidden = true;
}

/* ---- 画面の切りかえ ---- */
function goHome() {
  $('sheet').hidden = true;
  ended = null;
  setPhase('idle');
  weather(0, 0);
  hush(true);
  app.dataset.screen = 'title';
  refresh();
}
const current = () => (!KIDS && !answered ? dared : Math.min(DAYS - 1, lastDone() + 1));
function refresh() {
  const i = current();
  $('goNote').textContent = `${dayOf(i).name}「${dayOf(i).work.word}」`;
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const b of ['titleSound', 'sound']) $(b).setAttribute('aria-pressed', String(sound.on));
}
function toggleSound() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, sound.on ? 0 : 1);
  hush(!sound.on);
  refresh();
  if (sound.on) sfx.tick();
}
function start(i, seed) {
  hush(!sound.on);
  $('sheet').hidden = true;
  open(i, seed);
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.redo) redo(Number(b.dataset.redo));
  else if (b?.dataset.day) start(Number(b.dataset.day));
  else if (b?.dataset.do === 'next') start(KIDS ? (D.i + 1) % WORKS.length : D.i + 1);
  else if (b?.dataset.do === 'again') start(D.i);
  else if (b || (e.target === $('sheet') && !ended)) closeSheet();
});
$('go').addEventListener('click', () => {
  sfx.wake();
  sfx.tick();
  start(current());
});
$('goList').addEventListener('click', list);
$('goHelp').addEventListener('click', help);
$('titleSound').addEventListener('click', toggleSound);
$('sound').addEventListener('click', toggleSound);
$('home').addEventListener('click', goHome);
addEventListener('blur', () => {
  keys.clear();
  hand = null;
});
document.addEventListener('visibilitychange', () => {
  prev = performance.now();
  hush(document.hidden || !sound.on);
});

if (KIDS) {
  app.classList.add('kids');
  // /kodomo/?at=… で、ほかの日をためすとき
  const at = Date.parse(`${new URLSearchParams(location.search).get('at')}:00+09:00`);
  open(firstOf(Number.isNaN(at) ? Date.now() : at, WORKS.length));
} else refresh();
document.fonts?.load('400 20px Fude', '凧あ').catch(() => {}); // キャンバスの字のために先に読む
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.takoage = { state: () => ({ phase, pt, n, L, V, D, marks, ended, bird, strokes }), start, photo, tick, picture };
