import { BLUE, NAVY, RED, SANS, WHITE, arrow, blob, burst, canvasOf, finger, word } from './draw.js';
import { BALL, CELL, DT, G, GAMES, N, RISE, SAFE, SPAN, TALL, VMAX, VMIN, YAW, advice, canThrow, cover, depth, foresee, gameOf, grab, heightOf, leading, open, passes, plan, putBack, step, toss, trace, wallZ } from './logic.js';
import { hush, sfx, sound } from './sound.js';
import { arcs, backdrop, field, lens, papers } from './view.js';
import { TOUGH, done, leave, meet, openYard, yardFrom, yardTo } from './yard.js';
import { lunchMap } from './map.js';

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
let missed = null; // さっきの1投が落ちた所
let bits = []; // 飛びちる雪
let bangs = [];
let glass = []; // 自分に当たって、画面についた雪
let flash = [];
let tell = { text: '', t: 0 };
let pull = null; // { id, x0, y0, x, y } 引いている指
let stick = null; // キーで: { yaw, power, dir }
let ended = null;
let settle = 0;
let grown = []; // いま高くなったかべ: { who, before, x0, x1, t }
let seen = { rise: 0, safe: 0, duck: 0, low: 0, run: 0, lost: 0 }; // はじめの試合でもう見せた手引き
let foe = null; // いま、立ってねらっている相手
let run = null; // 「雪がなくなるまで」の校庭（yard.js）。ふつうの試合では null

const newSeed = () => Math.floor(Math.random() * 1e6) + 1;
function start(i, seed = newSeed(), lunch = null) {
  run = lunch;
  no = run ? run.no : i;
  w = run ? meet(run) : open(gameOf(i), seed);
  scene = null;
  words = [];
  missed = null;
  bits = [];
  glass = [];
  bangs = [];
  flash = [];
  pull = stick = ended = hint = null;
  quake = slow = acc = settle = 0;
  grown = [];
  seen = { rise: 0, safe: 0, duck: 0, low: 0, run: 0, lost: 0 };
  foe = null;
  tell = { text: '', t: 0 };
  $('sheet').hidden = true;
  app.dataset.screen = 'play';
  $('where').textContent = nameOf(no);
  left();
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
let walls = new Map(); // 人ごとの壁の絵
function layout() {
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * px);
  cv.height = Math.round(innerHeight * px);
  V = Object.assign(lens(cv.width, cv.height, px), { vw: innerWidth, vh: innerHeight });
  backdrop(V);
  walls = papers(V, w);
}
addEventListener('resize', () => {
  if (app.dataset.screen !== 'play') return;
  layout();
  if (phase === 'card' && $('card').className === 'result') still();
});

/* ---- 投げる ---- */
const LONG = 130; // これだけ引くと、いちばん強い
/** いまの引きかた → 横の向きと速さ。角度は、いつも同じ。 */
function shot() {
  if (stick) return { yaw: stick.yaw, v: VMIN + (VMAX - VMIN) * stick.power, x: 0, y: 0.3 + stick.power * 0.7 };
  if (!pull) return null;
  let dx = pull.x - pull.x0;
  let dy = pull.y - pull.y0;
  const len = Math.hypot(dx, dy);
  if (len < 14) return null;
  // 前へ（あいてのほうへ）なぞっても、その向きに投げる
  if (dy < 0) [dx, dy] = [-dx, -dy];
  const long = Math.min(LONG, V.vh * 0.2);
  const u = clamp((len - 14) / (long - 14));
  // 画面の上で、引いた反対のほうへ、まっすぐ
  return { yaw: clamp(-Math.atan2(dx, Math.max(dy, 1)) * 0.46, -YAW, YAW), v: VMIN + (VMAX - VMIN) * u, x: clamp(dx / long, -1, 1), y: clamp(dy / long) };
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
  if (!fire || !q || !toss(w, w.me, q.yaw, RISE, q.v)) return putBack(w, w.me);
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
  missed = null; // 前の1投の印は、次をねらいはじめたら消す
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
    if (e.key === ' ' && !e.repeat && rise()) stick = { yaw: last, power: 0, dir: 1 };
  }
});
let last = 0; // キーで決めた、前の向き
addEventListener('keyup', (e) => {
  keys.delete(e.key);
  if (e.key === ' ' && stick) letGo(true);
});

/* ---- 起きたこと ---- */
function pop(x, y, z, text, size, color = NAVY, back = WHITE, life = 1.1, alone = false) {
  // 同じ所に、いま出たばかりのひとことがあれば、その上に
  while (words.some((q) => q.t < 0.8 && q.x === x && q.z === z && Math.abs(q.y - y) < 14)) y += 15;
  // 大事なひとことが出たら、小さいひとことは消える
  if (alone) words = words.filter((q) => q.alone);
  words.push({ x, y, z, text, size, color, back, life, alone, t: 0, tilt: text.length > 6 ? 0 : (Math.random() - 0.5) * 0.24 });
}
function spray(x, y, z, n, v, up = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    const q = v * (0.3 + Math.random());
    bits.push({ x, y, z, vx: Math.cos(a) * q, vy: Math.abs(Math.sin(a)) * q * up + v * 0.3, vz: (Math.random() - 0.5) * q, r: 0.7 + Math.random() * 2.2, t: 0, life: 0.5 + Math.random() * 0.5 });
  }
}
const topOf = (k) => heightOf(k) + 4;
const THANKS = ['ゆきを ありがとう', 'もっと ちょうだい', 'りっぱな かべ！', 'わーい'];
function hear(e) {
  const me = w.me;
  if (e.k === 'grab') {
    if (e.by === me) sfx.grab();
    // 壁から手へ、雪が動く
    const { x, face } = e.by;
    for (let i = 0; i < 14; i++) bits.push({ x: x + (Math.random() - 0.5) * 34, y: cover(e.by) + 2, z: wallZ(e.by), vx: 20 * face, vy: 90 + Math.random() * 60, vz: -face * 50, r: 1 + Math.random() * 2, t: 0, life: 0.34 });
  } else if (e.k === 'rise') {
    sfx.rise();
    seen.rise++;
  }
  else if (e.k === 'run') {
    sfx.run();
    pop(e.by.x, topOf(e.by) + 24, e.by.z, seen.run++ < 1 ? 'ゆきを とりにきた！' : 'ダッシュ！', 21, WHITE, RED, 1.6, seen.run < 2);
  } else if (e.k === 'steal') {
    sfx.steal();
    spray(0, 46, 17, 26, 60);
    grown = [];
    pop(0, 40, 17, 'ごっそり！', 26, WHITE, RED, 1.4);
  } else if (e.k === 'home') {
    sfx.gift();
    e.by.glad = 1.1;
    pop(e.by.x, topOf(e.by) + 26, e.by.z, 'いただき！', 20, NAVY, '#ffe500', 1.4);
  } else if (e.k === 'toss') {
    sfx.toss(Math.hypot(e.b.vx, e.b.vy) / VMAX);
    if (e.by === me) flash.push({ x: e.b.x, y: e.b.y, z: e.b.z, yaw: Math.atan2(e.b.vx, e.b.vz), t: 0 });
  } else if (e.k === 'hit') {
    missed = null;
    bangs.push({ x: e.x, y: e.y, z: e.z, t: 0, seed: Math.floor(Math.abs(e.x) * 7) + 1, r: e.to === me ? 26 : 22 });
    spray(e.x, e.y, e.z, 30, 90);
    if (e.to === me) {
      sfx.ouch();
      quake = 1;
      navigator.vibrate?.(30);
      splat();
      pop(0, 62, 0, 'べちゃ', 32, WHITE, RED);
    } else {
      sfx.hit(e.to.hits);
      quake = 0.5;
      const near = e.to.tough - e.to.hits;
      pop(e.to.x, topOf(e.to) + 22, e.to.z, near > 1 ? (e.twice ? '2こぶん！' : 'あたり！') : near === 1 ? 'あと1こ！' : '雪だるま！', near > 1 ? 24 : 28, near > 1 ? NAVY : RED);
    }
  } else if (e.k === 'puff') {
    sfx.puff(e.gift);
    spray(e.x, e.y, e.z, e.push ? 24 : 14, e.push ? 80 : 52);
    const mine = e.near === me;
    if (e.by === me) {
      const o = e.gift && e.y > 2 ? null : passes(w, e.b.path.concat([[e.x, e.y, e.z]]), false);
      missed = o ? { ...o, text: o.y < TALL + 6 && o.k.up < 0.6 ? 'かくれてた' : 'とびすぎ', air: true, t: 0 } : { x: e.x, y: e.y, z: e.z, text: short(e), t: 0 };
    }
    if (e.near) grown.push({ who: e.near, before: lately.get(e.near).slice(), x0: e.x - e.near.home - 20, x1: e.x - e.near.home + 20, t: 0, mine });
    if (e.gift) {
      // はずれは、相手へのおくりもの。もらった子が、うれしがる
      sfx.gift();
      e.near.glad = 1.1;
      const n = w.gift;
      if (n <= 2) slow = Math.max(slow, 0.5);
      // はじめの何回かは、いま起きたことを、その場で。あとは、もらった子のひとこと
      if (n <= (learning() ? 3 : 1)) {
        grown.at(-1).here = true;
        pop(e.near.x, 74, e.near.z, 'かべに なった！', 25, NAVY, '#ffe500', 1.8, true);
      } else pop(e.near.x, topOf(e.near) + 26, e.near.z, THANKS[(n - 2) % THANKS.length], 17, NAVY, '#ffe500', 1.7);
    } else if (e.by !== me && learning() && !seen.safe && me.up < 0.3 && !me.out && !busy()) {
      seen.safe++;
      pop(0, 58, 10, 'セーフ！', 28, NAVY, '#ffe500', 1.5);
    } else if (mine && !busy()) {
      pop(e.x, 22, 17, 'かべが ふえた', 17, NAVY, WHITE, 1.4);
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
      pop(0, 96, 300, 'キーンコーン', 32, NAVY, '#ffe500', 2);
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
const lately = new Map(); // 1つ前の壁の高さ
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
      if (!save.threw) say('下へ引っぱってはなす', 60);
    }
    if (phase === 'play' || phase === 'end') {
      if (stick) aimByKey(dt);
      if (pull?.wait && rise(true)) pull.wait = false;
      acc += dt * rate;
      while (acc >= DT) {
        acc -= DT;
        for (const k of [w.me, ...w.foes]) lately.set(k, k.snow.slice());
        if (phase === 'play') step(w);
        else after();
        for (const k of w.foes) k.glad = Math.max(0, (k.glad ?? 0) - DT);
      }
      for (const e of w.events.splice(0)) hear(e);
      left();
      foe = w.foes.find((k) => !k.out && k.mode === 'aim' && k.up > 0.4) ?? null;
      guide(dt);
    }
    if (phase === 'end' && pt > (w.bell ? 2.4 : 2)) finish();
    if (missed && (missed.t += dt) > 2.6) missed = null;
    for (const q of words) q.t += dt;
    words = words.filter((q) => q.t < q.life);
    for (const q of bits) {
      q.t += dt * rate;
      q.vy -= G * 0.9 * dt * rate;
      q.x += q.vx * dt * rate;
      q.z += (q.vz ?? 0) * dt * rate;
      q.y += q.vy * dt * rate;
    }
    bits = bits.filter((q) => q.t < q.life && q.y > -1);
    for (const q of grown) q.t += dt;
    grown = grown.filter((q) => q.t < 1.8);
    for (const q of bangs) q.t += dt * (slow > 0 ? 0.6 : 1);
    bangs = bangs.filter((q) => q.t < 0.34);
    for (const q of flash) q.t += dt;
    flash = flash.filter((q) => q.t < 0.2);
    quake = Math.max(0, quake - dt * 3);
    for (const q of glass) q.t += dt;
    glass = glass.filter((q) => q.t < q.life);
    tell.t -= dt;
  }
  if (quiet) return;
  if (phase === 'card' && scene) {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.drawImage(scene, 0, 0);
    return;
  }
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
  const thief = w.foes.find((k) => k.run && !k.out && !k.dizzy);
  if ((!learning() && !thief) || phase !== 'play' || busy()) return;
  const set = (k, text, t) => (hint = { k, text, t });
  // 引いているあいだは、次にどうするかを1つだけ
  const aim = shot();
  if (aim && w.me.hold > 0) {
    const to = w.foes.find((k) => !k.out && k.run) ?? foe ?? w.foes.find((k) => !k.out);
    const way = trace(w, w.me, aim.yaw, RISE, aim.v);
    if (way.end.hit) return set(way.end.hit, 'いまだ、はなせ！', 0.1);
    const over = passes(w, way.path);
    if (over?.wait) return set(over.k, 'このまま 立つのを まとう', 0.1);
    const p = plan(w, w.me, { ...to, up: 1 }, false, [RISE]);
    if (!p || (to.run && p.v < VMIN)) return to?.run && set(to, 'ちかすぎる！ すこし まとう', 0.1);
    const side = p.yaw - aim.yaw;
    return set(to, Math.abs(side) > 0.07 ? (side > 0 ? 'もっと 右へ' : 'もっと 左へ') : p.v > aim.v ? 'もっと つよく' : 'すこし よわく', 0.1);
  }
  if (thief) return thief.carry && seen.run <= 2 && set(thief, 'いま 当てると 2こぶん', 0.1);
  // 立ったまま、ねらわれている
  if (foe && w.me.stand && !w.me.dizzy) {
    if (hint?.k !== w.me) seen.duck++;
    if (seen.duck <= 4) set(w.me, 'はなすと、かくれる', 0.15);
  } else if (foe && !w.me.stand && seen.rise <= 2) set(w.me, 'ねらわれてる！ かくれて', 0.4);
  else if (foe && foe.t > 0.85 && !w.me.stand && seen.rise <= 6) set(foe, '立った！ ひっぱろう', 0.15);
  else if (!foe && w.thrown > 2 && cover(w.me) < SAFE && seen.low < 1) {
    seen.low++;
    set(w.me, 'かべが ひくくなった', 2);
  }
}
/** 勝負がついたあとも、飛んでいる雪は落ちる。 */
function after() {
  w.over = false;
  const { won, draw, left, bell } = w;
  w.left = 99;
  w.stall = -99;
  const quiet = w.foes.map((k) => k.t);
  for (const k of w.foes) k.t = 9;
  w.calm = 9;
  const n = w.events.length;
  step(w);
  w.events = w.events.slice(0, n).concat(w.events.slice(n).filter((e) => e.k === 'puff'));
  w.foes.forEach((k, i) => (k.t = quiet[i]));
  Object.assign(w, { over: true, won, draw, left, bell });
}
function aimByKey(dt) {
  const v = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
  last = stick.yaw = clamp(stick.yaw + v * dt * 0.6, -YAW, YAW);
  stick.power += stick.dir * dt * 0.7;
  if (stick.power >= 1) stick.dir = -1;
  if (stick.power <= 0) stick.dir = 1;
  stick.power = clamp(stick.power);
}

/* ---- 絵 ---- */
/** 自分に当たると、見ている画面にも、雪がつく。 */
function splat() {
  if (calm.matches) return;
  const r = Math.random;
  for (let i = 0; i < 5; i++) glass.push({ x: 0.5 + (r() - 0.5) * (i ? 0.95 : 0.3), y: 0.35 + r() * 0.5, r: i ? 0.03 + r() * 0.06 : 0.13, t: 0, life: 1 + r() * 0.8 });
}
/** 文字の大きさのもと。小さい画面で 1、大きい画面で 1.7 まで。 */
const zoom = () => clamp(Math.min(V.vw / 390, V.vh / 640), 0.8, 1.7) * V.px;
function paint() {
  const c = cx;
  const jolt = calm.matches ? 0 : quake * 7 * V.px;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.fillStyle = BLUE;
  c.fillRect(0, 0, V.w, V.h);
  c.setTransform(1, 0, 0, 1, Math.sin(clock * 90) * jolt, Math.cos(clock * 77) * jolt * 0.7);
  const q = shot();
  const demo = lesson();
  const me = w.me;
  const real = { ...me };
  // 手本のあいだは、自分の姿も、いっしょに動く
  if (demo) Object.assign(me, { up: demo.e > 0 && demo.u < 0.74 ? 1 : 0, hold: demo.e > 0 && !demo.gone ? BALL : 0, swing: demo.gone && demo.u < 0.74 ? 0.2 : 0 });
  field(c, V, w, walls, clock, { pull: demo ? { x: 0, y: demo.e } : q });
  if (demo) Object.assign(me, { up: real.up, hold: real.hold, swing: real.swing });
  for (const g of grown) more(c, g);
  if (q && me.hold > 0) preview(c, q);
  if (q && pull) pulled(c);
  c.fillStyle = WHITE;
  for (const b of bits) {
    const p = V.at(b.x, b.y, b.z);
    c.globalAlpha = clamp((1 - b.t / b.life) * 2);
    c.beginPath();
    c.arc(p.x, p.y, b.r * p.s * 0.7, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  for (const b of bangs) {
    const p = V.at(b.x, b.y, b.z);
    burst(c, p.x, p.y, b.r * p.s, b.t / 0.34, b.seed);
  }
  for (const f of flash) dash(c, f);
  if (demo) show(c, demo);
  flakes(c);
  for (const g of glass) {
    c.globalAlpha = clamp((g.life - g.t) * 2.4) * 0.94;
    blob(c, g.x * V.w, g.y * V.h + g.t * g.t * 40 * V.px, g.r * Math.min(V.w, V.h) * (0.8 + Math.min(1, g.t * 14) * 0.2));
  }
  c.globalAlpha = 1;
  if (missed && !q && phase === 'play' && !words.some((q) => q.alone || q.text === 'セーフ！')) landed(c);
  if (hint) beside(c, hint);
  // はじめの1こが当たるまでは、何も言わない
  if (phase === 'play' && !$('say').textContent && (me.hits || w.foes.some((k) => k.hits))) state(c, V.w / 2, V.h - 30 * V.px, 17 * zoom());
  for (const p of words) {
    const u = p.t / p.life;
    const grow = p.t < 0.09 ? 0.5 + p.t * 8 : p.t < 0.18 ? 1.22 - (p.t - 0.09) * 2.4 : 1;
    const size = p.size * zoom() * grow;
    const half = (p.text.length * size) / 2 + 14 * V.px;
    const o = V.at(p.x, p.y, p.z);
    word(c, clamp(o.x, half, V.w - half), Math.max(84 * V.px, o.y) - u * 14 * V.px, p.text, size, p.color, p.back, u > 0.88 ? (1 - u) * 8 : 1, p.tilt);
  }
  if (phase === 'call') call(c);
}
/** いま高くなった分のかべを、黄色く。前の高さは点線で残す。 */
function more(c, q) {
  const { who } = q;
  const a = clamp((1.8 - q.t) / 0.7);
  const from = clamp(Math.floor((q.x0 + SPAN) / CELL), 0, N - 1);
  const to = clamp(Math.ceil((q.x1 + SPAN) / CELL), 0, N - 1);
  const o = V.at(who.home, 0, wallZ(who) - 4);
  const X = (i) => o.x + ((i + 0.5) * CELL - SPAN) * o.s;
  const Y = (y) => o.y - y * o.s;
  c.globalAlpha = a * 0.92;
  c.fillStyle = q.mine ? '#ffffff' : '#ffe500';
  c.beginPath();
  for (let i = from; i <= to; i++) c.lineTo(X(i), Y(Math.max(q.before[i], who.snow[i]) + 1.2));
  for (let i = to; i >= from; i--) c.lineTo(X(i), Y(q.before[i]));
  c.fill();
  const top = Math.max(...who.snow.slice(from, to + 1));
  const x = X((from + to) / 2);
  // 高くなった、の矢印
  const lift = (6 + ease(q.t / 0.4) * 9) * o.s;
  if (!(q.mine && who.up > 0.3)) arrow(c, x, Y(top) + 8 * o.s - lift, x, Y(top) - 4 * o.s - lift, 3.6 * o.s, q.mine ? '#ffffff' : '#ffe500');
  c.globalAlpha = 1;
}
const STATE = { 1: ['かってる', '#ffe500', '#0f1014'], 0: ['おなじ', '#dfe8ff', '#0f1014'], '-1': ['まけてる', RED, WHITE] };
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
  // 両がわに、ついた雪の数。いっぱいになると、雪だるま
  const small = Math.max(13 * V.px, size * 0.74);
  c.font = `900 ${small}px ${SANS}`;
  c.fillStyle = NAVY;
  const pips = (n, of, side) => {
    const [r, gap] = [size * 0.2, size * (of > 8 ? 0.44 : 0.54)];
    for (let i = 0; i < of; i++) {
      c.beginPath();
      c.arc(x + side * (wide / 2 + size * 0.55 + i * gap), y + size * 0.5, r, 0, 7);
      c.fillStyle = i < n ? WHITE : 'rgba(20,37,107,.22)';
      c.fill();
      if (i < n) {
        c.strokeStyle = NAVY;
        c.lineWidth = 1.6 * V.px;
        c.stroke();
      }
    }
  };
  c.fillText('きみ', x - wide / 2 - size * 1.2, y - size * 0.38);
  c.fillText('あいて', x + wide / 2 + size * 1.4, y - size * 0.38);
  pips(w.me.hits, w.me.tough, -1);
  pips(w.foes.reduce((a, k) => a + Math.min(k.hits, k.tough), 0), w.foes.reduce((a, k) => a + k.tough, 0), 1);
}
/** その子のそばの、ひとこと。自分のことは、足もとに。 */
function beside(c, { k, text }) {
  const mine = k === w.me;
  const size = 16 * zoom();
  const o = mine ? V.at(0, -5, 0) : V.at(k.x, topOf(k) + 24, k.z);
  c.font = `900 ${size}px ${SANS}`;
  const wide = c.measureText(text).width + size * 1.3;
  const x = clamp(o.x, wide / 2 + 8 * V.px, V.w - wide / 2 - 8 * V.px);
  const y = mine ? Math.min(o.y + size * 1.6, V.h - size * 1.2) : Math.max(o.y, 78 * V.px);
  const way = mine ? -1 : 1;
  c.fillStyle = '#ffe500';
  c.beginPath();
  c.roundRect(x - wide / 2, y - size * 0.95, wide, size * 1.9, size * 0.5);
  c.fill();
  c.beginPath();
  c.moveTo(o.x - size * 0.4, y + way * size * 0.85);
  c.lineTo(o.x + size * 0.4, y + way * size * 0.85);
  c.lineTo(o.x, y + way * size * 1.5);
  c.fill();
  c.fillStyle = NAVY;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
}
/** はずれた1投が、いちばん近い相手から見て、どうずれたか。 */
function short(e) {
  const k = w.foes.filter((q) => !q.out).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
  if (!k) return '';
  if (Math.abs(e.x - k.x) > 20) return e.x < k.x ? '左すぎ' : '右すぎ';
  if (e.near) return 'かべ';
  return e.z < k.z ? '手前' : 'とびすぎ';
}
/** 落ちた所の、まると、ひとこと。次の1投で、ここからどれだけ直すかが分かる。 */
function landed(c) {
  const o = V.at(missed.x, missed.y, missed.z);
  const a = clamp((2.6 - missed.t) * 3);
  const r = Math.max(9 * V.px, 7 * o.s) * (missed.t < 0.15 ? 2 - missed.t * 6.6 : 1);
  c.globalAlpha = a;
  for (const [col, lw] of [[NAVY, 6], ['#ffe500', 3]]) {
    c.strokeStyle = col;
    c.lineWidth = lw * V.px;
    c.beginPath();
    c.ellipse(o.x, o.y, r, r * (missed.y > 1 ? 1 : 0.45), 0, 0, 7);
    c.stroke();
  }
  c.globalAlpha = 1;
  if (missed.text) word(c, clamp(o.x, 40 * V.px, V.w - 40 * V.px), missed.air ? o.y - r - 11 * V.px * zoom() : o.y + r + 13 * V.px * zoom(), missed.text, 16 * zoom(), NAVY, '#ffe500', a);
}
/** 飛ぶ先の点線。はじめの相手には、おしまいまで。強い相手ほど、手前まで。 */
function preview(c, q) {
  const way = trace(w, w.me, q.yaw, RISE, q.v);
  const over = no < 2 && !way.end.hit ? passes(w, way.path) : null;
  const path = over ? way.path.slice(0, over.i + 1) : way.path;
  // 1つめと2つめの相手には、このままだとどうなるかも見せる
  const end = no < 2 && !over ? foresee(w, way) : null;
  const all = no < 2 ? path.length : Math.max(8, Math.floor(path.length * w.game.see));
  // 地面の影の線で、奥行きが分かる
  c.fillStyle = 'rgba(20,42,130,.42)';
  for (let i = 4; i < all; i += 4) {
    const p = V.at(path[i][0], 0, path[i][2]);
    c.beginPath();
    c.ellipse(p.x, p.y, 1.5 * p.s, 0.6 * p.s, 0, 0, 7);
    c.fill();
  }
  for (let i = 4, n = 0; i < all; i += 4, n++) {
    const p = V.at(...path[i]);
    c.fillStyle = end?.hit ? (n % 2 ? WHITE : RED) : n % 2 ? WHITE : '#ffe500';
    c.beginPath();
    c.arc(p.x, p.y, clamp(p.s * 1.5, 2.6 * V.px, 7 * V.px), 0, 7);
    c.fill();
  }
  const p = V.at(...path.at(-1));
  if (end?.hit) {
    const k = end.hit;
    const m = way.path.at(-1); // 走っている子には、着くころにいる所
    const o = V.at(k.run ? m[0] : k.x, heightOf(k) * 0.6, k.run ? m[2] : k.z);
    c.strokeStyle = RED;
    c.lineWidth = 4 * V.px;
    c.beginPath();
    c.arc(o.x, o.y, (20 + Math.sin(clock * 9)) * o.s, 0, 7);
    c.stroke();
  } else if (over) {
    // 頭の上を、玉がここを通る。落ちる所をかくと、体に重なって、当たるように見えた
    const o = V.at(over.x, over.y, over.z);
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath();
    c.arc(o.x, o.y, 7 * o.s, 0, 7);
    c.fill();
    c.strokeStyle = NAVY;
    c.lineWidth = 2.5 * V.px;
    c.stroke();
    if (!hint) word(c, clamp(o.x, 60 * V.px, V.w - 60 * V.px), o.y - 15 * o.s, over.wait ? '立てば 当たる' : 'とびすぎ', 16 * zoom(), NAVY, over.wait ? '#ffe500' : WHITE);
  } else if (no < 2 && all === path.length) {
    // 落ちる所
    const [x, y, z] = path.at(-1);
    const o = V.at(x, y < 3 ? 0 : y, z);
    for (const [col, lw] of [[NAVY, 6], ['#ffe500', 3]]) {
      c.strokeStyle = col;
      c.lineWidth = lw * V.px;
      c.beginPath();
      c.ellipse(o.x, o.y, Math.max(9 * V.px, 9 * o.s), Math.max(9 * V.px, 9 * o.s) * (y < 3 ? 0.45 : 1), 0, 0, 7);
      c.stroke();
    }
  }
  if (!hint && !end?.hit && end?.wall) word(c, p.x, p.y - 4 * p.s, 'かべ', 17 * zoom(), NAVY, WHITE);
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
/** 投げた手から出る線。 */
function dash(c, f) {
  const u = f.t / 0.2;
  const [a, b] = [V.at(f.x, f.y, f.z), V.at(f.x + Math.sin(f.yaw) * 60, f.y + 42, f.z + Math.cos(f.yaw) * 60)];
  c.save();
  c.translate(a.x, a.y);
  c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  c.globalAlpha = 1 - u;
  c.fillStyle = WHITE;
  const s = a.s * 0.55;
  for (let i = -3; i <= 3; i++) {
    c.save();
    c.rotate(i * 0.16);
    c.beginPath();
    c.moveTo((26 + u * 60) * s, 0);
    c.lineTo((16 + u * 60) * s, -1.6 * s);
    c.lineTo((52 + u * 90 - Math.abs(i) * 5) * s, 0);
    c.lineTo((16 + u * 60) * s, 1.6 * s);
    c.fill();
    c.restore();
  }
  c.restore();
}
/** はじめの2回: 引っぱる指の手本。自分の姿の上から始める。 */
function lesson() {
  if (phase !== 'play' || save.threw || w.thrown > 1 || pull || stick || w.me.scoop > 0 || w.me.dizzy || hint || busy()) return null;
  const u = (clock * 0.5) % 1;
  return { u, e: ease((u - 0.14) / 0.42), gone: u > 0.6 }; // gone: はなした
}
function show(c, { u, e, gone }) {
  const o = V.at(9, 34, 0);
  // ちょうど届く長さだけ、引いて見せる
  const v = 240;
  const long = Math.min(LONG, V.vh * 0.2) * V.px * 0.55;
  const [x, y] = [o.x, o.y + e * long];
  c.globalAlpha = u > 0.9 ? (1 - u) * 10 : 1;
  c.strokeStyle = WHITE;
  c.lineWidth = 3 * V.px;
  c.beginPath();
  c.arc(o.x, o.y, 10 * V.px, 0, 7);
  c.stroke();
  if (!gone) arrow(c, o.x, o.y, x, y, 11 * V.px, '#ffe500');
  if (e > 0.1) {
    const { path } = trace(w, w.me, 0, RISE, VMIN + (v - VMIN) * e);
    const from = gone ? Math.floor(((u - 0.6) / 0.3) * path.length) : 4;
    for (let i = 4, k = 0; i < path.length; i += 4, k++) {
      if (i < from) continue;
      const p = V.at(...path[i]);
      c.fillStyle = k % 2 ? WHITE : '#ffe500';
      c.beginPath();
      c.arc(p.x, p.y, clamp(p.s * 1.4, 2.4 * V.px, 6 * V.px), 0, 7);
      c.fill();
    }
    if (gone && from < path.length) {
      const p = V.at(...path[from]);
      blob(c, p.x, p.y, 6 * p.s);
    }
  }
  finger(c, x, y + (gone ? 12 * V.px : 0), (u > 0.1 && !gone ? 1.35 : 1.55) * V.px);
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
    c.ellipse(x * V.w, y * V.h, f.r * V.px * 0.8, f.r * V.px * 1.3, 0.4, 0, 7);
    c.fill();
  }
}
/** はじめの声。 */
function call(c) {
  const u = clamp(pt / 0.14) * (pt > 1.3 ? clamp((1.5 - pt) / 0.2) : 1);
  const y = V.h * (V.vh < 460 ? 0.4 : 0.44);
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
  c.fillText(run && !run.no ? '雪は、この校庭にあるだけ' : w.game.line, 0, 22 * V.px);
  c.restore();
}

/* ---- 試合のあと: 校庭の絵 ---- */
function yard(c, wide, high, px, foot = 0) {
  const v = lens(wide, high, px, foot);
  backdrop(v);
  const g = { ...w, me: { ...w.me, stand: false, hold: 0, swing: 0, up: 0 }, balls: [], field: w.field.filter((q) => q.z > 12) };
  const l = papers(v, g);
  field(c, v, g, l, 1, { air: false, after: () => arcs(c, v, w) });
}

/* ---- カード ---- */
function sheet(html, cls = '') {
  $('card').className = cls;
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelector('.main, .btn')?.focus({ preventScroll: true });
}
function finish() {
  phase = 'card';
  $('say').textContent = '';
  if (run) return lunchEnd();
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
    head: w.me.out ? 'きみが雪だるま' : w.won && !w.bell ? `かち！ ${w.foes.length > 1 ? 'みんな' : them} 雪だるま` : w.draw ? 'チャイム！ ひきわけ' : w.won ? 'チャイム！ きみの かち' : 'チャイム！ きみの まけ',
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
/** 終わりの絵を、いまの画面の大きさでかく。 */
function still() {
  scene = canvasOf(V.w, V.h);
  yard(scene.getContext('2d'), V.w, V.h, V.px, $('card').querySelector('.told').getBoundingClientRect().height * V.px * 0.8);
}
function photo() {
  const cv2 = canvasOf(1280, 800);
  const c = cv2.getContext('2d');
  yard(c, 1280, 800, 1.4);
  c.fillStyle = WHITE;
  c.fillRect(0, 728, 1280, 72);
  c.fillStyle = NAVY;
  c.textBaseline = 'middle';
  c.font = `900 34px ${SANS}`;
  c.textAlign = 'left';
  c.fillText(run ? ended.head : `${nameOf(no)}  ${ended.head}`, 34, 765);
  c.textAlign = 'right';
  c.fillStyle = RED;
  c.fillText(ended.side ?? `${w.thrown}こ投げて ${w.hit}こ当てた`, 1246, 765);
  return cv2.toDataURL('image/jpeg', 0.86);
}
function send(
  text = `校庭の雪合戦 ${nameOf(no)} ${ended.head}\n${w.thrown}こ投げて${w.hit}こ当てた。${w.gift ? `はずれた${w.gift}こは、あいてのかべになった` : 'あいてのかべには、1こもあげなかった'}\n${w.hit * 2 >= w.thrown ? 'チャイムは、聞こえなかったことにした。' : '手ぶくろが1つ、まだ校庭にある。'}`,
) {
  if (parent === window) return;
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
/* ---- 雪がなくなるまで（yard.js） ---- */
const LUNCH = `${SLUG}:lunch`;
const best = (() => {
  const d = read(LUNCH) ?? {};
  return { fewest: num(d.fewest), most: Math.min(99, num(d.most)) };
})();
const HALF = `${SLUG}:lunch-now`; // とちゅうの校庭。クラスが帰るたびに覚える
const kept = () => yardFrom(read(HALF));
const bestNote = () => (best.fewest ? `さいこう ${best.fewest}クラス` : best.most ? `さいこう ${best.most}%` : '校庭は1つ');
/** 遊んでいるあいだの、校庭の雪の細いぼう。当てるたびに、短くなる。 */
function left() {
  $('left').hidden = !run;
  if (!run) return;
  const worn = w.foes.reduce((a, k) => a + k.on, 0);
  const u = done({ ...run, over: false, pool: run.pool - worn });
  const width = `${Math.round((1 - u) * 100)}%`;
  const bar = $('left').firstElementChild;
  if (bar.style.width !== width) bar.style.width = width;
}
/** 校庭を上から見た絵を、カードの中の紙にかく。 */
function map(now, was, kids) {
  const el = $('card').querySelector('canvas');
  const px = Math.min(2, devicePixelRatio || 1);
  el.width = Math.round(el.clientWidth * px);
  el.height = Math.round(el.clientHeight * px);
  lunchMap(el.getContext('2d'), el.width, el.height, { now, was, kids });
}
function lunchAsk() {
  const y = kept();
  const u = y ? done(y) : 0;
  sheet(`<h2 id="cardTitle">雪がなくなるまで</h2>
    <canvas class="map" aria-hidden="true"></canvas>
    <ul class="how">${[
      ['校庭の雪は、', 'ここにあるだけ。'],
      ['帰る子についた雪は、', '校庭からへる。'],
      ['かべは、', '次の試合もそのまま。'],
      [`雪玉${TOUGH}こぶんで`, '雪だるま。おしまい。'],
    ].map((q) => `<li>${q.map((t) => `<span>${t}</span>`).join('')}</li>`).join('')}</ul>
    <div class="row">${
      y
        ? `<button class="btn" data-do="lunch">はじめから</button><button class="btn main" data-do="back">つづきから</button>`
        : '<button class="btn" data-do="ok">とじる</button><button class="btn main" data-do="lunch">はじめる</button>'
    }</div>`, 'lunch');
  map(u, 0, []);
}
let shown = 0; // 前に見せた、へった割合
function lunchStart() {
  shown = 0;
  write(HALF, null);
  start(0, newSeed(), openYard(newSeed()));
}
/** 試合のあと。帰った子は雪を着たまま、校庭の雪はそのぶん小さく。 */
function lunchEnd() {
  const n = run.no + 1;
  const name = nameOf(run.no);
  const res = leave(run, w);
  write(HALF, run.over ? null : yardTo(run));
  const u = done(run);
  const pct = Math.round(u * 100);
  const balls = Math.round(res.worn / BALL);
  const sent = res.lost ? n - 1 : n;
  if (res.cleared && (!best.fewest || n < best.fewest)) best.fewest = n;
  if (run.over) {
    best.most = Math.max(best.most, pct);
    write(LUNCH, best);
    if (!wins() && (best.fewest || best.most)) write(`arcade:record:${SLUG}`, { label: best.fewest ? `雪がなくなるまで ${best.fewest}クラス` : `校庭の雪を ${best.most}% へらした`, updatedAt: Date.now() });
  }
  const head = res.cleared ? '校庭の雪が、なくなりました' : res.lost ? 'きみが雪だるま' : `${name}が 帰った`;
  const line = res.cleared
    ? `<b>${n}</b>クラスで、ぜんぶ着せて帰した`
    : res.lost
      ? `校庭の雪は <b>${pct}</b>% へった。帰したのは ${sent}クラス`
      : balls
        ? `雪玉 <b>${balls}</b>こぶんを 着て帰った`
        : 'だれも 雪を着ないで 帰った';
  ended = { head, side: res.cleared ? `${n}クラスで、ぜんぶ` : `雪が ${pct}% へった` };
  sheet(`<h2 id="cardTitle">${head}</h2>
    <canvas class="map" role="img" aria-label="校庭の雪は、あと${100 - pct}%"></canvas>
    <p class="pts">${line}</p>
    <p class="note">${run.over ? (res.lost ? advice(w) : bestNote()) : `のこりの雪 ${100 - pct}%。次は${nameOf(run.no)}`}</p>
    <div class="row">${
      run.over
        ? '<button class="btn" data-do="home">はじめへ</button><button class="btn main" data-do="lunch">もう一度</button>'
        : '<button class="btn" data-do="home">やめる</button><button class="btn main" data-do="more">次のクラス</button>'
    }</div>`, 'lunch');
  map(u, shown, res.lost ? [{ ...w.me, name: 'me' }] : w.foes);
  shown = u;
  $('live').textContent = `${head}。校庭の雪は、あと${100 - pct}%。帰したクラス${sent}。`;
  if (run.over)
    send(`校庭の雪合戦「雪がなくなるまで」\n${res.cleared ? `${n}クラスに雪を着せて帰したら、校庭の雪がなくなった。何クラスでできる？` : pct ? `校庭の雪を${pct}%へらした所で、雪だるまにされた。もっとへらせる？` : '校庭の雪を少しもへらせないまま、雪だるまにされた。きみならへらせる？'}`);
}
function help() {
  sheet(`<h2 id="cardTitle">遊び方</h2>
    <ul class="how">${[
      ['下へ引っぱって、', 'はなすと、なげる。'],
      ['左右にずらすと、', '向きが かわる。'],
      ['さわらなければ、', 'かくれている。'],
      ['雪玉は、', '前のかべの雪で作る。'],
      ['かべが ひくいと、', 'しゃがんでも 当たる。'],
      ['はずれた雪は、', 'あいてのかべになる。'],
      ['なげずにいると、', '雪を とりに走ってくる。'],
      ['雪をかかえた子に', '当てると、2こぶん。'],
      ['たくさん雪がつくと、', '雪だるまになってまけ。'],
    ].map((q) => `<li>${q.map((t) => `<span>${t}</span>`).join('')}</li>`).join('')}</ul>
    <p class="note keys">キー: Space をおして力をため、はなす。← → で向き。</p>
    <button class="btn" data-do="ok">とじる</button>`);
}
function list() {
  const top = save.games.reduce((a, q, i) => (q?.won ? i : a), -1);
  const n = Math.min(ROUNDS, Math.max(GAMES.length, top + 2));
  const rows = Array.from({ length: n }, (_, i) => {
    const q = at(i);
    return `<li><button data-game="${i}" class="${q.won ? 'full' : ''}" ${isOpen(i) ? '' : 'disabled'}><b>${GAMES[i % GAMES.length].name}</b><span>${i >= GAMES.length ? `${Math.floor(i / GAMES.length) + 1}周め・` : ''}${q.won ? `${q.best}こなげて勝ち` : q.tries ? 'もう少し' : isOpen(i) ? 'まだ' : 'このつぎ'}</span></button></li>`;
  });
  sheet(`<h2 id="cardTitle">だれと やる？</h2><ul class="list two">${rows.join('')}</ul>${before ? `<p class="note">前の「校庭の雪合戦」（3人を順に動かす形）の記録: ${before}試合 勝ちぬき</p>` : ''}<button class="btn" data-do="ok">とじる</button>`, 'long');
}
function closeSheet() {
  if (phase === 'card') return;
  $('sheet').hidden = true;
}

/* ---- 画面の切りかえ ---- */
function goHome() {
  // 「雪がなくなるまで」は、帰ったクラスの分まで覚えている。いまのクラスとは、やりなおし
  run = null;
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
  $('lunchNote').textContent = kept() ? `つづき ${kept().no + 1}クラスめ` : bestNote();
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
  else if (b?.dataset.do === 'lunch') lunchStart();
  else if (b?.dataset.do === 'back') {
    const y = kept();
    shown = done(y);
    start(0, newSeed(), y);
  } else if (b?.dataset.do === 'more') start(0, newSeed(), run);
  else if (b?.dataset.do === 'home') goHome();
  else if (b || e.target === $('sheet')) closeSheet();
});
$('go').addEventListener('click', () => {
  sfx.wake();
  sfx.tick();
  start(current());
});
$('goList').addEventListener('click', list);
$('goLunch').addEventListener('click', () => {
  sfx.wake();
  sfx.tick();
  lunchAsk();
});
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
globalThis.yuki = { state: () => ({ w, V, phase, pt, ended, run }), start, photo, tick, yard };
