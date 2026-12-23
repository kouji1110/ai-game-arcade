import { BLUE, LOOKS, arrow, NAVY, RED, SANS, WHITE, blob, burst, canvasOf, changed, clock as drawClock, fence, finger, flat, kid, paintSnow, rays, school, snowLayer, topOf, word } from './draw.js';
import { BALL, CELL, DT, G, GAMES, N, VMAX, VMIN, W, advice, canThrow, depth, foresee, gameOf, grab, handOf, leading, open, putBack, reachOf, step, toss, trace } from './logic.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'kotei-yukigassen';
const KEY = `${SLUG}:yard`;
const app = $('app');
const cv = $('yard');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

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
const ROUNDS = GAMES.length * 3;
const save = (() => {
  const d = read(KEY) ?? {};
  return { games: (Array.isArray(d.games) ? d.games : []).slice(0, ROUNDS).map((q) => ({ won: num(q?.won), tries: num(q?.tries), best: num(q?.best) })), threw: d.threw === true };
})();
const before = num(read(`${SLUG}:cleared`)); // 前の「校庭の雪合戦」（3人を順に動かす形）で勝った数。消さない
const at = (i) => save.games[i] ?? { won: 0, tries: 0, best: 0 };
const isOpen = (i) => i === 0 || at(i).won > 0 || at(i - 1).won > 0 || at(i - 1).tries >= 3;
const wins = () => save.games.filter((q) => q?.won).length;
const nameOf = (i) => `${GAMES[i % GAMES.length].name}${i >= GAMES.length ? `・${Math.floor(i / GAMES.length) + 1}周め` : ''}`;
function keep() {
  for (let i = 0; i < save.games.length; i++) save.games[i] ??= at(i);
  write(KEY, save);
  if (wins()) write(`arcade:record:${SLUG}`, { label: `${wins()}試合 勝ち・${nameOf(save.games.reduce((a, q, i) => (q?.won ? i : a), 0))}まで`, updatedAt: Date.now() });
}
sound.on = read(`${SLUG}:muted`) !== true;

/* ---- いまの試合 ---- */
let no = 0;
let w = open(gameOf(0), 1);
let phase = 'idle'; // call はじめの声 / play / end / card
let pt = 0;
let clock = 0;
let acc = 0;
let slow = 0;
let quake = 0;
let words = [];
let bits = []; // 飛びちる雪
let bangs = [];
let flash = [];
let tell = { text: '', t: 0 };
let pull = null; // { id, x0, y0, x, y } 引いている指
let stick = null; // キーで: { up, power, down }
let ended = null;
let old = new Float64Array(w.snow.length); // 絵にした雪
let settle = 0;
let grown = []; // いま高くなったかべ: { before, x0, x1, t }
let seen = { rise: 0, safe: 0, duck: 0 }; // はじめの試合で、もう見せた手引き
let foe = null; // いま、立ってねらっている相手

function start(i, seed = Math.floor(Math.random() * 1e6) + 1) {
  no = i;
  w = open(gameOf(i), seed);
  words = [];
  bits = [];
  bangs = [];
  flash = [];
  pull = stick = ended = hint = null;
  quake = slow = acc = settle = 0;
  grown = [];
  seen = { rise: 0, safe: 0, duck: 0 };
  foe = null;
  tell = { text: '', t: 0 };
  $('sheet').hidden = true;
  app.dataset.screen = 'play';
  $('where').textContent = nameOf(i);
  phase = 'call';
  pt = 0;
  layout();
  hush(!sound.on);
}
/** 大事なひとことが出ているか。ことばは、1度に1つ。 */
const busy = () => words.some((q) => q.alone);
const say = (text, sec = 3) => (tell = { text, t: sec });

/* ---- 画面の大きさ ---- */
let V = {};
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  // たての画面では、下の土の所に、ふたりの大きな姿（雪のつきぐあい）を出す
  const tall = vw < vh;
  const foot = tall ? clamp(vh * 0.36, 190, 470) : clamp(vh * 0.13, 44, 96);
  const s = Math.min(vw / (W + 4), (vh - foot - 24) / 172);
  V = { tall, px, w: cv.width, h: cv.height, vw, vh, s: s * px, ox: ((vw - W * s) / 2) * px, land: (vh - foot) * px };
  V.high = Math.min(150, (V.land - 20) / V.s);
  // 動かない絵: 空と集中線、校舎
  V.back = canvasOf(V.w, V.h);
  const c = V.back.getContext('2d');
  const hand = handOf(w.me);
  rays(c, X(hand.x), Y(hand.y), V.w, V.h, px, 11, Math.round(110 + vw / 20));
  const z = Math.min((vw / 236) * 1.0, (vh - foot) / 196) * px;
  V.clock = school(c, V.ox + W * 0.43 * V.s, V.land + 2 * px, z);
  V.snow = snowLayer(Math.min(V.s, vw > 700 ? 4 : 2.6), V.high);
  V.flat = flat(Math.min(V.s, vw > 700 ? 4 : 2.6), 16);
  paintSnow(V.snow, w.snow);
  old.set(w.snow);
  V.soil = canvasOf(V.w, V.h - V.land + 4 * px);
  soil(V.soil.getContext('2d'), V.soil.width, V.soil.height, px);
  app.style.setProperty('--foot', `${foot}px`);
}
const X = (x) => V.ox + x * V.s;
const Y = (y) => V.land - y * V.s;
function soil(c, ww, hh, px) {
  c.fillStyle = NAVY;
  c.fillRect(0, 0, ww, hh);
  c.fillStyle = '#1d2f78';
  for (let i = 0; i < 130; i++) {
    const v = Math.sin(i * 127.1) * 43758.5453;
    const u = Math.sin(i * 311.7) * 24634.6345;
    c.beginPath();
    c.ellipse((v - Math.floor(v)) * ww, 6 * px + (u - Math.floor(u)) * hh, (2 + (i % 5)) * px, (1 + (i % 3) * 0.5) * px, 0, 0, 7);
    c.fill();
  }
}
addEventListener('resize', () => {
  if (app.dataset.screen !== 'play') return;
  layout();
  if (phase === 'card') still();
});

/* ---- 投げる ---- */
const LONG = 128; // これだけ引くと、いちばん強い
/** いまの引きかた → 向きと速さ。 */
function shot() {
  if (stick) {
    const a = stick.up;
    return { dx: Math.cos(a), dy: Math.sin(a), v: VMIN + (VMAX - VMIN) * stick.power, len: 1 };
  }
  if (!pull) return null;
  let dx = pull.x0 - pull.x;
  let dy = pull.y - pull.y0;
  const len = Math.hypot(dx, dy);
  if (len < 14) return null;
  // 前へ（あいてのほうへ）なぞっても、その向きに投げる
  if (dx < 0 && dy < -dx * 0.6) [dx, dy] = [-dx, -dy];
  const max = Math.min(LONG, V.vw * 0.36);
  // ほぼ真うしろや、下へは投げられない
  const a = clamp(Math.atan2(dy, dx), -0.35, 1.5);
  return { dx: Math.cos(a), dy: Math.sin(a), v: VMIN + (VMAX - VMIN) * clamp((len - 14) / (max - 14)), len };
}
const can = () => phase === 'play' && !w.over && !w.me.out;
function rise(quiet = false) {
  if (!can()) return false;
  if (!canThrow(w, w.me)) {
    if (!quiet && w.me.scoop <= 0) {
      sfx.empty();
      hint = { k: w.me, text: '雪が ない！ かくれていよう', t: 2.2 };
    }
    return false;
  }
  grab(w, w.me);
  w.me.stand = true;
  return true;
}
function letGo(fire) {
  const q = shot();
  pull = stick = null;
  w.me.stand = false;
  if (!can()) return;
  if (!fire || !q || !toss(w, w.me, q.dx, q.dy, q.v)) return putBack(w, w.me);
  if (!save.threw && w.thrown > 1) {
    save.threw = true;
    keep();
  }
}
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden || pull) return;
  // はじめの声のあいだや、雪玉を作っているあいだに引きはじめても、そのまま続きになる
  const wait = !rise();
  if (wait && !can() && phase !== 'call') return;
  pull = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, wait };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
});
cv.addEventListener('pointermove', (e) => {
  if (pull?.id !== e.pointerId) return;
  pull.x = e.clientX;
  pull.y = e.clientY;
});
cv.addEventListener('pointerup', (e) => pull?.id === e.pointerId && letGo(true));
cv.addEventListener('pointercancel', (e) => pull?.id === e.pointerId && letGo(false));
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) closeSheet();
    else if (app.dataset.screen === 'play') goHome();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return toggleSound();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
    if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur();
    e.preventDefault();
    keys.add(e.key);
    if (e.key === ' ' && !e.repeat && rise()) stick = { up: last, power: 0, dir: 1 };
  }
});
let last = 0.75; // キーで決めた、前の角度
addEventListener('keyup', (e) => {
  keys.delete(e.key);
  if (e.key === ' ' && stick) letGo(true);
});

/* ---- 起きたこと ---- */
function pop(x, y, text, size, color = NAVY, back = WHITE, life = 1.1, alone = false) {
  words.push({ x, y, text, size, color, back, life, alone, t: 0, tilt: text.length > 6 ? 0 : (Math.random() - 0.5) * 0.24 });
}
function spray(x, y, n, v, up = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    const q = v * (0.3 + Math.random());
    bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.abs(Math.sin(a)) * q * up + v * 0.3, r: 0.6 + Math.random() * 2.2, t: 0, life: 0.5 + Math.random() * 0.5 });
  }
}
const THANKS = ['ゆきを ありがとう', 'もっと ちょうだい', 'りっぱな かべ！', 'わーい'];
function hear(e) {
  const me = w.me;
  if (e.k === 'grab') {
    if (e.by === me) sfx.grab();
    const [a, b] = reachOf(w, e.by);
    const x = (a + b) / 2;
    const h = handOf(e.by);
    // 壁から手へ、雪が動く
    for (let i = 0; i < 14; i++) bits.push({ x: x + (Math.random() - 0.5) * 16, y: depth(w.snow, x) + 2, vx: ((h.x - x) / 0.3) * (0.8 + Math.random() * 0.4), vy: 70 + Math.random() * 70, r: 1 + Math.random() * 2, t: 0, life: 0.34 });
  } else if (e.k === 'rise') {
    sfx.rise();
    seen.rise++;
  }
  else if (e.k === 'toss') {
    sfx.toss(Math.hypot(e.b.vx, e.b.vy) / VMAX);
    if (e.by === me) flash.push({ x: e.b.x, y: e.b.y, a: Math.atan2(e.b.vy, e.b.vx), t: 0 });
  } else if (e.k === 'hit') {
    bangs.push({ x: e.x, y: e.y, t: 0, seed: Math.floor(e.x * 7) + 1, r: 20 });
    spray(e.x, e.y, 26, 90);
    if (e.to === me) {
      sfx.ouch();
      quake = 1;
      navigator.vibrate?.(30);
      pop(me.x + 14, me.y + 62, 'べちゃ', 26, WHITE, RED);
    } else {
      sfx.hit(e.to.hits);
      quake = 0.5;
      const near = e.to.tough - e.to.hits;
      pop(e.to.x, topOf(e.to) + 30, near > 1 ? 'あたり！' : near === 1 ? 'あと1こ！' : '雪だるま！', near > 1 ? 24 : 28, near > 1 ? NAVY : RED);
    }
  } else if (e.k === 'puff') {
    sfx.puff(e.gift);
    spray(e.x, e.y, e.push ? 22 : 12, e.push ? 80 : 52);
    const mine = e.by !== me && Math.abs(e.x - me.x - 24) < 27;
    if (e.gift || mine) grown.push({ before: lately.slice(), x0: e.x - 24, x1: e.x + 24, t: 0, mine });
    if (e.gift) {
      // はずれは、相手へのおくりもの。もらった子が、うれしがる
      sfx.gift();
      e.near.glad = 1.1;
      const n = w.gift;
      if (n <= 2) slow = Math.max(slow, 0.5);
      // はじめの何回かは、いま起きたことを、その場で。あとは、もらった子のひとこと
      if (n <= (learning() ? 3 : 1)) {
        grown.at(-1).here = true;
        pop(e.x, 104, 'かべに なった！', 24, NAVY, '#ffe500', 1.8, true);
      } else pop(e.near.x, topOf(e.near) + 48, THANKS[(n - 2) % THANKS.length], 17, NAVY, '#ffe500', 1.7);
    } else if (e.by !== me && learning() && !seen.safe && me.up < 0.3 && !me.out && !busy()) {
      seen.safe++;
      pop(me.x + 12, topOf(me) + 34, 'セーフ！', 24, NAVY, '#ffe500', 1.5);
    } else if (mine && !busy()) {
      pop(e.x + 4, e.y + 26, 'かべが ふえた', 17, NAVY, WHITE, 1.4);
    }
  } else if (e.k === 'out') {
    slow = e.to === me || w.foes.every((k) => k.out) ? 0.9 : 0.35;
    if (e.to !== me) sfx.out();
  } else if (e.k === 'over') {
    phase = 'end';
    pt = 0;
    pull = stick = null;
    if (w.bell) {
      sfx.bell();
      pop(W / 2, 120, 'キーンコーン', 30, NAVY, '#ffe500', 2);
    } else if (e.won) sfx.win();
    else sfx.lose();
  }
}

/* ---- 1コマ ---- */
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (app.dataset.screen === 'play') tick(dt);
}
const lately = new Float64Array(N); // 1つ前の、雪の高さ
function tick(dt, quiet = false) {
  clock += dt;
  const stop = !$('sheet').hidden && phase !== 'card';
  if (!stop) {
    pt += dt;
    const rate = slow > 0 ? 0.28 : 1;
    slow = Math.max(0, slow - dt);
    if (phase === 'call' && pt > 1.5) {
      phase = 'play';
      pt = 0;
      sfx.go();
      if (!save.threw) say('うしろへ引っぱって、はなす', 60);
    }
    if (phase === 'play' || phase === 'end') {
      if (stick) aimByKey(dt);
      if (pull?.wait && rise(true)) pull.wait = false;
      acc += dt * rate;
      while (acc >= DT) {
        acc -= DT;
        lately.set(w.snow);
        if (phase === 'play') step(w);
        else after();
        for (const k of w.foes) k.glad = Math.max(0, (k.glad ?? 0) - DT);
      }
      for (const e of w.events.splice(0)) hear(e);
      foe = w.foes.find((k) => !k.out && k.mode === 'aim' && k.up > 0.4) ?? null;
      guide(dt);
    }
    if (phase === 'end' && pt > (w.bell ? 2.4 : 2)) finish();
    for (const q of words) q.t += dt;
    words = words.filter((q) => q.t < q.life);
    for (const q of bits) {
      q.t += dt * rate;
      q.vy -= G * 0.9 * dt * rate;
      q.x += q.vx * dt * rate;
      q.y += q.vy * dt * rate;
    }
    bits = bits.filter((q) => q.t < q.life && q.y > depth(w.snow, q.x) - 2);
    for (const q of grown) q.t += dt;
    grown = grown.filter((q) => q.t < 1.8);
    for (const q of bangs) q.t += dt * (slow > 0 ? 0.6 : 1);
    bangs = bangs.filter((q) => q.t < 0.34);
    for (const q of flash) q.t += dt;
    flash = flash.filter((q) => q.t < 0.2);
    quake = Math.max(0, quake - dt * 3);
    tell.t -= dt;
  }
  if (quiet) return;
  if (phase === 'card' && scene) {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.drawImage(scene, 0, 0);
    return;
  }
  const d = changed(w.snow, old);
  if (d) paintSnow(V.snow, w.snow, ...d);
  paint();
  // はじめの2回だけ。そばに、べつのひとことが出ているあいだは、言わない
  const text = phase === 'play' && tell.t > 0 && !save.threw && w.thrown < 2 && !hint && !busy() ? tell.text : '';
  if ($('say').textContent !== text) $('say').textContent = text;
}
/** まだ勝ったことのない人の、はじめの試合。 */
const learning = () => !no && !at(0).won;
/** その子のそばの、ひとこと。はじめの試合では、要るときに出す。 */
let hint = null; // { k, text, t }
function guide(dt) {
  if (hint && ((hint.t -= dt) <= 0 || hint.k.out || phase !== 'play')) hint = null;
  if (busy()) hint = null;
  if (!learning() || phase !== 'play' || busy()) return;
  const set = (k, text, t) => (hint = { k, text, t });
  // 立ったまま、ねらわれている
  if (foe && w.me.stand && !w.me.dizzy) {
    if (hint?.k !== w.me) seen.duck++;
    if (seen.duck <= 4) set(w.me, 'はなすと、かくれる', 0.15);
  } else if (foe && !w.me.stand && seen.rise <= 2) set(w.me, 'さわらないで、かくれよう', 0.4);
  else if (foe && !w.me.stand && seen.rise <= 6) set(foe, 'いまなら 当たる', 0.15);
}
/** 勝負がついたあとも、飛んでいる雪は落ちる。 */
function after() {
  w.over = false;
  const { won, draw, left } = w;
  w.left = 99;
  const quiet = w.foes.map((k) => k.t);
  for (const k of w.foes) k.t = 9;
  w.calm = 9;
  const n = w.events.length;
  step(w);
  w.events = w.events.slice(0, n).concat(w.events.slice(n).filter((e) => e.k === 'puff'));
  w.foes.forEach((k, i) => (k.t = quiet[i]));
  Object.assign(w, { over: true, won, draw, left });
}
function aimByKey(dt) {
  const v = (keys.has('ArrowUp') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('ArrowRight') ? 1 : 0);
  last = stick.up = clamp(stick.up + v * dt * 1.1, -0.1, 1.45);
  stick.power += stick.dir * dt * 0.85;
  if (stick.power >= 1) stick.dir = -1;
  if (stick.power <= 0) stick.dir = 1;
  stick.power = clamp(stick.power);
}

/* ---- 絵 ---- */
function paint() {
  const c = cx;
  const jolt = calm.matches ? 0 : quake * 7 * V.px;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.fillStyle = BLUE;
  c.fillRect(0, 0, V.w, V.h);
  c.setTransform(1, 0, 0, 1, Math.sin(clock * 90) * jolt, Math.cos(clock * 77) * jolt * 0.7);
  c.drawImage(V.back, 0, 0);
  drawClock(c, V.clock, w.left / w.game.time, w.left);
  drawField(c, w, clock);
  for (const q of grown) more(c, q);
  const demo = lesson();
  if (V.tall) board(c, demo);
  // はじめの1こが当たるまでは、何も言わない
  const size = V.tall ? clamp(V.vw * 0.058, 20, 46) : clamp(V.vh / 34, 14, 26);
  if (w.me.hits || w.foes.some((k) => k.hits)) state(c, V.w / 2, ((V.vw > 699 && V.vh > 699 ? 84 : 62) + size) * V.px, size * V.px);
  // ねらい
  const q = shot();
  if (q && w.me.hold > 0) preview(c, q);
  if (q && pull) pulled(c);
  for (const b of w.balls) {
    const z = Math.min(1, b.n / 9);
    trail(c, b, z);
    blob(c, X(b.x), Y(b.y), b.r * V.s * 1.12);
    if (Y(b.y) < 52 * V.px) up(c, b);
  }
  c.fillStyle = WHITE;
  for (const p of bits) {
    c.globalAlpha = clamp((1 - p.t / p.life) * 2);
    c.beginPath();
    c.arc(X(p.x), Y(p.y), p.r * V.s * 0.62, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  for (const b of bangs) burst(c, X(b.x), Y(b.y), b.r * V.s, b.t / 0.34, b.seed);
  for (const f of flash) dash(c, f);
  if (hint) beside(c, hint);
  if (demo) show(c, demo);
  flakes(c);
  for (const p of words) {
    const u = p.t / p.life;
    const grow = p.t < 0.09 ? 0.5 + p.t * 8 : p.t < 0.18 ? 1.22 - (p.t - 0.09) * 2.4 : 1;
    const size = p.size * V.px * grow * clamp(V.s / V.px / 1.5, 1, 1.7);
    const half = (p.text.length * size) / 2 + 14 * V.px;
    word(c, clamp(X(p.x), half, V.w - half), Math.max(80 * V.px, Y(p.y)) - u * 14 * V.px, p.text, size, p.color, p.back, u > 0.88 ? (1 - u) * 8 : 1, p.tilt);
  }
  if (phase === 'call') call(c);
}
/** いま高くなった分のかべを、黄色く。前の高さは点線で残す。 */
function more(c, q) {
  const a = clamp((1.8 - q.t) / 0.7);
  const from = clamp(Math.floor(q.x0 / CELL), 0, N - 1);
  const to = clamp(Math.ceil(q.x1 / CELL), 0, N - 1);
  c.globalAlpha = a * 0.92;
  c.fillStyle = q.mine ? '#ffffff' : '#ffe500';
  c.beginPath();
  for (let i = from; i <= to; i++) c.lineTo(X((i + 0.5) * CELL), Y(Math.max(q.before[i], w.snow[i])) - 1.5 * V.px);
  for (let i = to; i >= from; i--) c.lineTo(X((i + 0.5) * CELL), Y(q.before[i]));
  c.fill();
  c.strokeStyle = NAVY;
  c.lineWidth = 2 * V.px;
  c.setLineDash([5 * V.px, 4 * V.px]);
  c.beginPath();
  for (let i = from; i <= to; i++) c.lineTo(X((i + 0.5) * CELL), Y(q.before[i]));
  c.stroke();
  c.setLineDash([]);
  const top = Math.max(...Array.from({ length: to - from + 1 }, (_, i) => w.snow[from + i]));
  if (q.here) {
    // 「かべに なった！」から、いま積もった所へ
    const x = X((q.x0 + q.x1) / 2);
    const y = Y(depth(w.snow, (q.x0 + q.x1) / 2) + 3 + Math.abs(Math.sin(q.t * 7)) * 4);
    arrow(c, x, Math.min(Y(88), y - 16 * V.s), x, y, 6 * V.s, '#ffe500');
  } else {
    // 高くなった、の矢印
    const [x, y] = [X((q.x0 + q.x1) / 2 + (q.mine ? 0 : 3)), Y(top) - (8 + ease(q.t / 0.4) * 10) * V.s];
    arrow(c, x, y + 11 * V.s, x, y, 4 * V.s, q.mine ? '#ffffff' : '#ffe500');
  }
  c.globalAlpha = 1;
}
const STATE = { 1: ['かってる', '#ffe500', '#0f1014'], 0: ['おなじ', '#8fa9ee', '#0f1014'], '-1': ['まけてる', RED, WHITE] };
/** 下の土の所: ふたりの大きな姿。当たった雪が体につき、たくさんついたほうが負けている。 */
const seat = () => {
  const top = V.land + 8 * V.px;
  const high = V.h - top;
  const n = w.foes.length;
  return { high, base: top + high * 0.76, x: V.w * [0.36, 0.21, 0.17][n - 1], s: Math.min((high * 0.56) / 50, (V.w * [0.18, 0.18, 0.15][n - 1]) / 27) };
};
function board(c, demo) {
  const { high, base, x: mine, s: big } = seat();
  const one = (k, x, s, name, look, arm = null) => {
    // 青い窓の中に、雪をふんで立つ
    const [wide, up] = [27 * s, 56 * s];
    c.save();
    c.beginPath();
    c.roundRect(x - wide, base + 5 * s - up, wide * 2, up, 9 * s);
    if (demo && name === 'きみ') {
      c.strokeStyle = '#ffe500';
      c.lineWidth = 9 * V.px;
      c.stroke();
    }
    c.clip();
    c.fillStyle = '#2d53c9';
    c.fillRect(x - wide, base - up, wide * 2, up * 2);
    c.fillStyle = WHITE;
    c.beginPath();
    c.ellipse(x, base + 6 * s, 40 * s, 8 * s, 0, 0, 7);
    c.fill();
    c.restore();
    kid(c, x, base, s, k, look, clock, arm);
    c.fillStyle = WHITE;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 ${Math.max(14 * V.px, Math.min(7 * s, high * 0.085))}px ${SANS}`;
    c.fillText(name, x, base + 5 * s + high * 0.075);
  };
  const live = shot();
  if (demo) one({ ...w.me, up: demo.e > 0 && demo.u < 0.74 ? 1 : 0, hold: demo.e > 0 && !demo.gone ? BALL : 0, swing: demo.gone && demo.u < 0.74 ? 0.2 : 0 }, mine, big, 'きみ', LOOKS.me, { x: -demo.e * 0.9, y: demo.e * 0.6 });
  else one(w.me, mine, big, 'きみ', LOOKS.me, live ? { x: -live.dx * clamp(live.v / VMAX), y: live.dy * clamp(live.v / VMAX) } : null);
  const n = w.foes.length;
  const s = Math.min(big * (n === 1 ? 0.8 : 1), (V.w * [0.18, 0.125, 0.1][n - 1]) / 27);
  w.foes.forEach((k, i) => one(k, V.w * ([[0.8], [0.6, 0.86], [0.45, 0.665, 0.88]][n - 1][i]), s, k.name, LOOKS[k.name] ?? LOOKS['けんた']));
}
/** いま、どちらが勝っているか。 */
function state(c, x, y, size) {
  const [text, back, ink] = STATE[leading(w)];
  c.font = `900 ${size}px ${SANS}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const wide = c.measureText(text).width + size * 1.4;
  c.fillStyle = back;
  c.beginPath();
  c.roundRect(x - wide / 2, y - size * 0.85, wide, size * 1.7, size);
  c.fill();
  c.fillStyle = ink;
  c.fillText(text, x, y + size * 0.05);
}
/** その子のそばの、ひとこと。 */
function beside(c, { k, text }) {
  const size = clamp(V.s / V.px / 1.5, 1, 1.7) * 15 * V.px;
  c.font = `900 ${size}px ${SANS}`;
  const wide = c.measureText(text).width + size * 1.3;
  const x = clamp(X(k.x), wide / 2 + 8 * V.px, V.w - wide / 2 - 8 * V.px);
  const y = Y(topOf(k) + 26) - size * 0.4;
  c.fillStyle = '#ffe500';
  c.beginPath();
  c.roundRect(x - wide / 2, y - size * 0.95, wide, size * 1.9, size * 0.5);
  c.moveTo(X(k.x) - size * 0.4, y + size * 0.9);
  c.lineTo(X(k.x) + size * 0.4, y + size * 0.9);
  c.lineTo(X(k.x), y + size * 1.5);
  c.fill();
  c.fillStyle = NAVY;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
}
/** 雪と、子どもたち。 */
function drawField(c, g, t, layer = V.snow, out = V.flat, z = { x: X, y: Y, s: V.s, land: V.land, w: V.w }) {
  outside(c, out, z);
  const all = [...g.foes].sort((a, b) => b.x - a.x);
  for (const k of all) kid(c, z.x(k.x), z.y(k.y - 1.5), z.s, k, LOOKS[k.name] ?? LOOKS['けんた'], t);
  const p = g === w ? shot() : null;
  kid(c, z.x(g.me.x), z.y(g.me.y - 1.5), z.s, g.me, LOOKS.me, t, p ? { x: -p.dx * clamp(p.v / VMAX), y: p.dy * clamp(p.v / VMAX) } : null);
  // 雪の手前の面。校庭の外は、はしの深さのまま
  if (g === w) c.drawImage(V.soil, 0, z.land - 2 * V.px);
  c.drawImage(layer.cv, z.x(0), z.land - layer.high * z.s, W * z.s, layer.high * z.s);
}
/** 校庭の外（広い画面のとき）。 */
function outside(c, layer, z) {
  if (z.x(0) < 2) return;
  const wide = W * z.s;
  for (let x = z.x(0) - wide; x > -wide; x -= wide) c.drawImage(layer.cv, x, z.land - layer.high * z.s, wide + 1, layer.high * z.s);
  for (let x = z.x(W); x < z.w; x += wide) c.drawImage(layer.cv, x - 1, z.land - layer.high * z.s, wide + 1, layer.high * z.s);
  fence(c, z.x(0) - 1 * z.s, z.land - 3 * z.s, z.s, -1);
  fence(c, z.x(W) + 1 * z.s, z.land - 3 * z.s, z.s, 1);
}
/** 飛ぶ先の点線。はじめの相手には、おしまいまで。強い相手ほど、手前まで。 */
function preview(c, q) {
  const h = handOf(w.me);
  const path = trace(w, h.x, h.y, q.dx * q.v, q.dy * q.v);
  const to = Math.max(8, Math.floor(path.length * w.game.see));
  // 1つめと2つめの相手には、このままだとどうなるかも見せる
  const end = no < 2 ? foresee(w, path) : null;
  const all = no < 2 ? path.length : to;
  for (let i = 5, n = 0; i < all; i += 5, n++) {
    const u = i / path.length;
    c.fillStyle = end?.hit ? (n % 2 ? WHITE : RED) : n % 2 ? WHITE : '#ffe500';
    c.beginPath();
    c.arc(X(path[i][0]), Y(path[i][1]), (3.6 - u * 1.6) * V.px * clamp(V.s / V.px / 1.35, 1, 1.8), 0, 7);
    c.fill();
  }
  if (end?.hit) {
    const k = end.hit;
    c.strokeStyle = RED;
    c.lineWidth = 4 * V.px;
    c.beginPath();
    c.arc(X(k.x), Y(k.y + (topOf(k) - k.y) * 0.55), (17 + Math.sin(clock * 9)) * V.s, 0, 7);
    c.stroke();
  } else if (end?.wall) {
    const [x, y] = path.at(-1);
    word(c, X(x), Y(y + 7), 'かべ', 15 * V.px * clamp(V.s / V.px / 1.5, 1, 1.7), NAVY, WHITE);
  }
}
/** 引いた指のあと。 */
function pulled(c) {
  const [ax, ay, bx, by] = [pull.x0, pull.y0, pull.x, pull.y].map((v) => v * V.px);
  c.strokeStyle = WHITE;
  c.lineWidth = 3 * V.px;
  c.beginPath();
  c.arc(ax, ay, 10 * V.px, 0, 7);
  c.stroke();
  arrow(c, ax, ay, bx, by, 11 * V.px, '#ffe500');
}
function trail(c, b, z) {
  const v = Math.hypot(b.vx, b.vy) || 1;
  const [ux, uy] = [b.vx / v, -b.vy / v];
  const len = (10 + v * 0.13) * V.s * z;
  const [x, y] = [X(b.x), Y(b.y)];
  c.lineCap = 'round';
  for (const [o, l, a] of [[-0.75, 0.7, 0.75], [0, 1, 0.9], [0.75, 0.62, 0.75]]) {
    const [sx, sy] = [x - uy * o * b.r * V.s - ux * b.r * V.s * 1.3, y + ux * o * b.r * V.s - uy * b.r * V.s * 1.3];
    c.strokeStyle = `rgba(250,252,255,${a})`;
    c.lineWidth = 2.6 * V.px;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx - ux * len * l, sy - uy * len * l);
    c.stroke();
  }
}
/** 画面の上へ出た雪玉。 */
function up(c, b) {
  const x = clamp(X(b.x), 60 * V.px, V.w - 60 * V.px);
  c.fillStyle = WHITE;
  c.beginPath();
  c.moveTo(x, 56 * V.px);
  c.lineTo(x - 9 * V.px, 70 * V.px);
  c.lineTo(x + 9 * V.px, 70 * V.px);
  c.fill();
}
/** 投げた手から出る線。 */
function dash(c, f) {
  const u = f.t / 0.2;
  c.save();
  c.translate(X(f.x), Y(f.y));
  c.rotate(-f.a);
  c.globalAlpha = 1 - u;
  c.fillStyle = WHITE;
  for (let i = -3; i <= 3; i++) {
    c.save();
    c.rotate(i * 0.13);
    c.beginPath();
    c.moveTo((26 + u * 60) * V.s, 0);
    c.lineTo((16 + u * 60) * V.s, -1.6 * V.s);
    c.lineTo((52 + u * 90 - Math.abs(i) * 5) * V.s, 0);
    c.lineTo((16 + u * 60) * V.s, 1.6 * V.s);
    c.fill();
    c.restore();
  }
  c.restore();
}
/** はじめの2回: 引っぱる指の手本。自分の姿の上から始める（縦の画面では、下の大きな姿）。 */
function lesson() {
  if (phase !== 'play' || save.threw || w.thrown > 1 || pull || stick || w.me.scoop > 0 || w.me.dizzy || hint || busy()) return null;
  const u = (clock * 0.5) % 1;
  return { u, e: ease((u - 0.14) / 0.42), gone: u > 0.6 }; // gone: はなした
}
function show(c, { u, e, gone }) {
  const h = handOf(w.me);
  const { x: mine, base, s } = seat();
  const [x0, y0] = V.tall ? [mine, base - 26 * s] : [X(w.me.x), Y(w.me.y + 16)];
  const long = Math.min(150 * V.px, x0 - 26 * V.px);
  const [x, y] = [x0 - e * long, y0 + e * long * 0.42];
  c.globalAlpha = u > 0.9 ? (1 - u) * 10 : 1;
  c.strokeStyle = WHITE;
  c.lineWidth = 3 * V.px;
  c.beginPath();
  c.arc(x0, y0, 10 * V.px, 0, 7);
  c.stroke();
  if (!gone) arrow(c, x0, y0, x, y, 11 * V.px, '#ffe500');
  if (e > 0.1) {
    const path = trace(w, h.x, h.y, 150 * e, 130 * e + 40);
    const from = gone ? Math.floor(((u - 0.6) / 0.3) * path.length) : 5;
    for (let i = 5, k = 0; i < path.length; i += 5, k++) {
      if (i < from) continue;
      c.fillStyle = k % 2 ? WHITE : '#ffe500';
      c.beginPath();
      c.arc(X(path[i][0]), Y(path[i][1]), 3 * V.px, 0, 7);
      c.fill();
    }
    if (gone && from < path.length) blob(c, X(path[from][0]), Y(path[from][1]), 6 * V.s);
  }
  finger(c, x + (gone ? 10 * V.px : 0), y + (gone ? 8 * V.px : 0), (u > 0.1 && !gone ? 1.25 : 1.45) * V.px);
  c.globalAlpha = 1;
}
const ease = (u) => (u = clamp(u)) * u * (3 - 2 * u);
const FLAKES = Array.from({ length: 34 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, v: 0.05 + ((i * 7) % 10) * 0.006, r: 1.2 + (i % 4) * 0.8 }));
function flakes(c) {
  const t = calm.matches ? 0 : clock;
  c.fillStyle = WHITE;
  for (const f of FLAKES) {
    const x = (((f.x + Math.sin(t * 0.7 + f.y * 9) * 0.012 - t * 0.012) % 1) + 1) % 1;
    const y = (f.y + t * f.v) % 1;
    c.beginPath();
    c.ellipse(x * V.w, y * V.land, f.r * V.px * 0.8, f.r * V.px * 1.3, 0.4, 0, 7);
    c.fill();
  }
}
/** はじめの声。 */
function call(c) {
  const u = clamp(pt / 0.14) * (pt > 1.3 ? clamp((1.5 - pt) / 0.2) : 1);
  const y = V.h * (V.vh < 460 ? 0.3 : 0.27);
  c.save();
  c.translate(V.w / 2, y);
  c.rotate(-0.05);
  c.scale(1, u);
  c.fillStyle = WHITE;
  c.fillRect(-V.w, -52 * V.px, V.w * 2, 104 * V.px);
  c.fillStyle = RED;
  c.fillRect(-V.w, -52 * V.px, V.w * 2, 5 * V.px);
  c.fillRect(-V.w, 47 * V.px, V.w * 2, 5 * V.px);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = NAVY;
  c.font = `900 ${34 * V.px}px ${SANS}`;
  c.fillText(w.game.name, 0, -14 * V.px);
  c.font = `800 ${15 * V.px}px ${SANS}`;
  c.fillText(w.game.line, 0, 22 * V.px);
  c.restore();
}

/* ---- 試合のあと: 校庭の絵 ---- */
function yard(c, wide, high, { foot = 0.05, x = 0.5 } = {}) {
  const land = high * (1 - foot);
  const s = Math.min(wide / (W + 8), land / 170);
  const ox = wide * x - (W / 2) * s;
  const zx = (v) => ox + v * s;
  const zy = (v) => land - v * s;
  const h0 = handOf(w.me);
  rays(c, zx(h0.x), zy(h0.y), wide, high, high / 700, 11, 170);
  const q = school(c, zx(W * 0.43), land + 2, Math.min(high / 330, s * 0.86));
  drawClock(c, q, w.left / w.game.time, w.left);
  // 自分の投げた雪玉の道すじ。当たったのは赤、はずれたのは点線。はしに、雪玉
  c.lineCap = 'round';
  const mine = w.arcs.filter((b) => b.by === w.me).sort((p, r) => (p.done === 'snow' ? 0 : 1) - (r.done === 'snow' ? 0 : 1));
  for (const b of mine) {
    const missed = !b.done || b.done === 'snow';
    c.strokeStyle = missed ? '#c4d2fa' : RED;
    c.lineWidth = Math.max(2, s * (missed ? 0.9 : 1.5));
    c.setLineDash(missed ? [s * 0.2, s * 3.6] : []);
    c.beginPath();
    b.path.forEach(([a, e], i) => (i ? c.lineTo(zx(a), zy(e)) : c.moveTo(zx(a), zy(e))));
    c.stroke();
  }
  c.setLineDash([]);
  for (const b of mine) if (b.done && b.done !== 'snow') burst(c, zx(b.path.at(-1)[0]), zy(b.path.at(-1)[1]), 6 * s, 0.1, Math.floor(b.path.at(-1)[0]) + 3);
  c.fillStyle = NAVY;
  c.fillRect(0, land - 1, wide, high);
  const l = snowLayer(Math.min(s, 4), 150);
  paintSnow(l, w.snow);
  drawField(c, { ...w, me: { ...w.me, stand: false, hold: 0 } }, 1, l, flat(Math.min(s, 4), 16), { x: zx, y: zy, s, land, w: wide });
  for (const b of mine) if (b.done) blob(c, zx(b.path.at(-1)[0]), zy(b.path.at(-1)[1]) - (b.done === 'snow' ? 2 * s : 0), 4.4 * s);
}

/* ---- 札 ---- */
function sheet(html, cls = '') {
  $('card').className = cls;
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelector('.main, .btn')?.focus({ preventScroll: true });
}
function finish() {
  phase = 'card';
  const q = (save.games[no] ??= at(no));
  q.tries++;
  const better = w.won && (!q.best || w.thrown < q.best);
  if (w.won) {
    q.won++;
    if (better) q.best = w.thrown;
  }
  keep();
  const them = w.foes.length > 1 ? 'あいて' : w.foes[0].name;
  ended = {
    head: w.me.out ? 'きみが雪だるま' : w.won && !w.bell ? `${w.foes.length > 1 ? 'みんな' : `${them}が`}雪だるま` : w.draw ? 'チャイム！ ひきわけ' : w.won ? 'チャイム！ きみの かち' : 'チャイム！ きみの まけ',
    // ひとことだけ、大きく。勝ったら数えたこと、負けたら次にやってみること
    line: !w.won ? advice(w) : better && q.won > 1 ? `<b>${w.thrown}</b>こで 勝った。いちばん少ない！` : `<b>${w.thrown}</b>こ なげて <b>${w.hit}</b>こ 当てた`,
  };
  $('live').textContent = `${ended.head}。雪玉${w.thrown}こ、${w.hit}こ当てた。${w.won ? '' : advice(w)}`;
  result();
  send();
}
/** 終わりは、いま遊んだ校庭のまま。空に雪玉の道すじ、下の土に、数えたこと。 */
let scene = null;
function result() {
  const { head, line } = ended;
  const next = no + 1 < ROUNDS && isOpen(no + 1);
  const go = w.won && next;
  sheet(`<h2 id="cardTitle"><span>${head}</span></h2>
    <div class="told">
      <p class="pts">${line}</p>
      <div class="row">${next ? `<button class="btn ${go ? 'main' : ''}" data-do="next">次のあいて</button>` : ''}<button class="btn ${go ? '' : 'main'}" data-do="again">もう一度</button></div>
    </div>`, 'result');
  still();
}
/** 終わりの絵を、いまの画面の大きさでかく。文の札の上まで。 */
function still() {
  scene = canvasOf(V.w, V.h);
  const foot = $('card').querySelector('.told').getBoundingClientRect().height * V.px;
  yard(scene.getContext('2d'), V.w, V.h, { foot: foot / V.h });
}
function photo() {
  const cv2 = canvasOf(1280, 800);
  const c = cv2.getContext('2d');
  yard(c, 1280, 800, { foot: 0.12 });
  c.fillStyle = WHITE;
  c.fillRect(0, 728, 1280, 72);
  c.fillStyle = NAVY;
  c.textBaseline = 'middle';
  c.font = `900 34px ${SANS}`;
  c.textAlign = 'left';
  c.fillText(`${nameOf(no)}  ${ended.head}`, 34, 765);
  c.textAlign = 'right';
  c.fillStyle = RED;
  c.fillText(`${w.thrown}こ投げて ${w.hit}こ当てた`, 1246, 765);
  return cv2.toDataURL('image/jpeg', 0.86);
}
function send() {
  if (parent === window) return;
  const text = `校庭の雪合戦 ${nameOf(no)} ${ended.head}\n${w.thrown}こ投げて、${w.hit}こ当てた。${w.gift ? `はずれた${w.gift}こは、あいてのかべになった` : 'あいてのかべには、1こもあげなかった'}`;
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
function help() {
  sheet(`<h2 id="cardTitle">遊び方</h2>
    <ul class="how">${[
      ['うしろへ引っぱって、', 'はなすと、なげる。'],
      ['さわらなければ、', 'かくれている。'],
      ['雪玉は、', '前のかべの雪で作る。'],
      ['はずれた雪は、', 'あいてのかべになる。'],
      ['たくさん雪がつくと、', '雪だるまになって、まけ。'],
    ].map((q) => `<li>${q.map((t) => `<span>${t}</span>`).join('')}</li>`).join('')}</ul>
    <p class="note keys">キー: Space をおして力をため、はなす。↑ ↓ で向き。</p>
    <button class="btn" data-do="ok">とじる</button>`);
}
function list() {
  const top = save.games.reduce((a, q, i) => (q?.won ? i : a), -1);
  const n = Math.min(ROUNDS, Math.max(GAMES.length, top + 2));
  const rows = Array.from({ length: n }, (_, i) => {
    const q = at(i);
    return `<li><button data-game="${i}" class="${q.won ? 'full' : ''}" ${isOpen(i) ? '' : 'disabled'}><b>${GAMES[i % GAMES.length].name}</b><span>${i >= GAMES.length ? `${Math.floor(i / GAMES.length) + 1}周め・` : ''}${q.won ? `${q.best}こで勝ち` : q.tries ? 'もう少し' : isOpen(i) ? 'まだ' : 'このつぎ'}</span></button></li>`;
  });
  sheet(`<h2 id="cardTitle">だれと やる？</h2><ul class="list two">${rows.join('')}</ul>${before ? `<p class="note">前の「校庭の雪合戦」（3人を順に動かす形）の記録: ${before}試合 勝ちぬき</p>` : ''}<button class="btn" data-do="ok">とじる</button>`, 'long');
}
function closeSheet() {
  if (phase === 'card') return;
  $('sheet').hidden = true;
}

/* ---- 画面の切りかえ ---- */
function goHome() {
  $('sheet').hidden = true;
  phase = 'idle';
  pull = stick = null;
  app.dataset.screen = 'title';
  refresh();
}
const current = () => {
  let i = 0;
  while (i < ROUNDS - 1 && at(i).won) i++;
  return i;
};
function refresh() {
  $('goNote').textContent = nameOf(current());
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const b of ['titleSound', 'sound']) $(b).setAttribute('aria-pressed', String(sound.on));
}
function toggleSound() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  hush(!sound.on);
  refresh();
  if (sound.on) sfx.tick();
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.game) start(Number(b.dataset.game));
  else if (b?.dataset.do === 'next') start(no + 1);
  else if (b?.dataset.do === 'again') start(no);
  else if (b || e.target === $('sheet')) closeSheet();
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
  if (stick) letGo(false);
});
document.addEventListener('visibilitychange', () => {
  prev = performance.now();
  if (document.hidden && (pull || stick)) letGo(false);
  hush(document.hidden || !sound.on);
});
refresh();
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.yuki = { state: () => ({ w, V, phase, pt, ended }), start, photo, tick, yard };
