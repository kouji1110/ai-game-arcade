import { CREAM, NAVY, PAPER, RED, SANS, WOOD, at, baby, canvasOf, cut, dashes, dog, edge, grandpa, home as drawHome, modes, print, tanuki, thief, town, walkers, wave, word } from './draw.js';
import { DT, FAR, H, LAMPS, NEAR, W, clap, dateOf, habit, hears, hourOf, nightOf, open, ringOf, step } from './logic.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'yomawari';
const KEY = `${SLUG}:nights`;
const KIDS = new URLSearchParams(location.search).get('kodomo') === '1';
const app = $('app');
const cv = $('town');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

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
    nights: (Array.isArray(d.nights) ? d.nights : []).slice(0, 80).map((n) => ({ won: n?.won === true, clean: n?.clean === true, best: num(n?.best), tries: num(n?.tries) })),
    put: d.put === true,
    soft: d.soft === true,
  };
})();
const before = read(`${SLUG}:save`) ?? {}; // 前の「夜回り」（まねして打つ、リズムのゲーム）の記録。消さない
const night = (i) => save.nights[i] ?? { won: false, clean: false, best: 0, tries: 0 };
const isOpen = (i) => i === 0 || night(i).won || night(i - 1).won || night(i - 1).tries >= 3;
const wins = () => save.nights.filter((n) => n?.won).length;
const lastWon = () => save.nights.reduce((a, n, i) => (n?.won ? i : a), -1);
function keep() {
  if (KIDS) return;
  for (let i = 0; i < save.nights.length; i++) save.nights[i] ??= night(i);
  write(KEY, save);
  if (!wins()) return;
  const clean = save.nights.filter((n) => n.clean).length;
  write(`arcade:record:${SLUG}`, { label: `${dateOf(lastWon())}の夜まで回った・花丸 ${clean}`, updatedAt: Date.now() });
}
sound.on = KIDS || (read(`${SLUG}:muted`) ?? before.muted) !== true;

/* ---- いまの夜 ---- */
let no = 0;
let w = open(nightOf(0), 1, { kids: KIDS });
let on = false; // 回っている
let clock = 0;
let acc = 0;
let lift = 0;
let hit = 0;
let quake = 0;
let feet = 0;
let words = [];
let steps = []; // 足あと
let tell = { text: '', t: 0 };
let closing = 0;
let lampShake = 0;
let ended = null;
let inRing = false;

const seedNow = () => Math.floor(Math.random() * 1e6) + 1;
function set(i, seed = seedNow()) {
  no = i;
  w = open(nightOf(i), seed, { kids: KIDS });
  on = false;
  ended = null;
  words = [];
  steps = [];
  closing = 0;
  lift = hit = quake = acc = 0;
  tell = { text: '', t: 0 };
  app.dataset.screen = 'play';
  $('where').textContent = `${dateOf(i)}${i === 6 ? ' 大みそか' : 'の夜'}`;
  layout();
  hud();
}
const LAMP = '<svg viewBox="0 0 20 26" aria-hidden="true"><path class="cap" d="M6 1h8v3H6zM6 22h8v3H6z"/><path class="body" d="M10 3.5c5 0 7.4 4 7.4 9.5s-2.4 9.5-7.4 9.5S2.6 18.5 2.6 13 5 3.5 10 3.5z"/><path class="rib" d="M3.5 9h13M2.8 13h14.4M3.5 17h13"/></svg>';
function hud() {
  if (KIDS) return;
  if ($('lamps').childElementCount !== LAMPS) $('lamps').innerHTML = LAMP.repeat(LAMPS);
  [...$('lamps').children].forEach((q, i) => q.classList.toggle('out', i >= w.lamps));
  $('lamps').setAttribute('aria-label', `提灯、あと${Math.max(0, w.lamps)}つ`);
  $('clock').textContent = hourOf(w);
  $('score').textContent = `${w.score}点`;
}

/* ---- 画面の大きさ ---- */
let V = {};
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  const sw = vw > vh * 1.05;
  const side = !KIDS && sw && vw > vh * 1.7; // 横長のスマホ: 左に札、右に町
  const top = KIDS ? 10 : side ? 4 : 92;
  const foot = KIDS ? 10 : side ? 4 : 50;
  const [lw, lh] = sw ? [H, W] : [W, H];
  const left = side ? Math.max(190, vw - ((vh - 8) / lh) * lw - 24) : 0;
  const s = Math.min((vw - left - (sw ? 12 : 0)) / lw, (vh - top - foot) / lh);
  V = { sw, side, px, w: cv.width, h: cv.height, s: s * px, ox: (left + (vw - left - lw * s) / 2) * px, oy: (top + Math.max(0, (vh - top - foot - lh * s) / 2)) * px, vw, vh };
  app.classList.toggle('side', side);
  app.style.setProperty('--left', `${left}px`);
  V.layers = modes.map((m) => {
    const l = canvasOf(V.w, V.h);
    town(l.getContext('2d'), V, m);
    return l;
  });
}
addEventListener('resize', () => {
  if (app.dataset.screen === 'play') layout();
});

/* ---- 起きたこと ---- */
function pop(x, y, text, size, color = NAVY, back = PAPER, life = 1.1) {
  for (const q of words) if (q.t < 0.6 && Math.abs(q.x - x) < 40 && Math.abs(q.y - y) < 14) y = q.y - 16;
  words.push({ x, y, text, size, color, back, life, t: 0, tilt: (Math.random() - 0.5) * 0.2 });
  if (words.length > 9) words.shift();
}
const say = (text, sec = 2.6) => (tell = { text, t: sec });
const WHO = { hyou: '輪の中に、赤ちゃんがいた', inu: '犬の声で、赤ちゃんが起きた', aka: '泣き声で、となりの赤ちゃんも起きた', tanu: '送り拍子木で、赤ちゃんが起きた' };
function hurt(text) {
  say(text);
  lampShake = 1;
  quake = Math.max(quake, 0.7);
  $('live').textContent = `${text}。提灯、あと${w.lamps}つ`;
  hud();
}
function hear(e) {
  switch (e.k) {
    case 'clap':
      sfx.clap((e.root.r - NEAR) / (FAR - NEAR));
      hit = 1;
      quake = Math.max(quake, (e.root.r / FAR) * 0.5);
      break;
    case 'keshita':
      sfx.hai(e.n);
      pop(e.x, e.y - 34, e.n > 1 ? `${e.n}つめ +${e.pts}` : `+${e.pts}`, 15 + Math.min(12, e.n * 3), e.n > 1 ? RED : NAVY);
      if (e.n === 1 && !save.put) {
        save.put = true;
        keep();
      }
      if (e.n >= 3) quake = 1;
      hud();
      break;
    case 'nige':
      sfx.nige();
      pop(e.x, e.y - 26, e.n > 1 ? `${e.n}つめ +${e.pts}` : `ひゃっ +${e.pts}`, 15 + Math.min(12, e.n * 3), e.n > 1 ? RED : NAVY);
      hud();
      break;
    case 'hee':
      sfx.hee();
      pop(e.h.x, e.h.y - 38, 'へえ？', 18);
      say('耳が遠い。もう1回、聞かせる');
      break;
    case 'wan':
      sfx.wan();
      pop(e.h.x, e.h.y - 26, 'ワン！', 20, WOOD, NAVY);
      break;
    case 'naku':
      sfx.naku();
      pop(e.h.x, e.h.y - 32, 'おぎゃあ', 20, RED);
      hurt(WHO[e.by] ?? WHO.hyou);
      break;
    case 'munya':
      sfx.munya();
      pop(e.h.x, e.h.y - 32, 'ぎりぎり +50', 15);
      hud();
      break;
    case 'boya':
      sfx.boya();
      pop(e.h.x, e.h.y - 32, 'ぼや', 22, RED);
      hurt('火に、間に合わなかった');
      break;
    case 'nusumu':
      sfx.nusumu();
      pop(e.h.x, e.h.y - 32, 'ぬすまれた', 18, RED);
      hurt('どろぼうに、入られた');
      break;
    case 'doro':
      sfx.doro();
      break;
    case 'okuri':
      sfx.okuri((e.r - NEAR) / (FAR - NEAR));
      pop(e.x + 12, e.y - 46, 'カチ', 20, WOOD, NAVY);
      break;
    case 'kane':
      sfx.kane();
      say('鐘が鳴った。いま、赤ちゃんは起きない', 4.6);
      break;
    case 'lit':
      sfx.hai(1 + (w.put % 6));
      break;
    case 'over':
      closing = e.won ? 1.1 : 1.5;
      if (e.won) sfx.win();
      else sfx.lose();
      break;
  }
}
const drain = () => {
  for (const e of w.events.splice(0)) hear(e);
};

/* ---- 打つ ---- */
const can = () => app.dataset.screen === 'play' && on && !w.over && $('sheet').hidden;
let finger = null;
function press(id) {
  sfx.wake();
  if (!can() || finger !== null) return;
  finger = id;
  w.hold = true;
}
function release(id, go = true) {
  if (finger !== id) return;
  finger = null;
  const soft = w.held > 0.4;
  w.hold = false;
  if (!go || !can()) return;
  if (soft && !save.soft) {
    save.soft = true;
    keep();
  }
  clap(w);
  drain();
}
cv.addEventListener('pointerdown', (e) => {
  press(e.pointerId);
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
});
cv.addEventListener('pointerup', (e) => release(e.pointerId));
cv.addEventListener('pointercancel', (e) => release(e.pointerId, false));
const onButton = () => document.activeElement?.tagName === 'BUTTON';
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !KIDS) {
    if (!$('sheet').hidden) closeSheet();
    else if (app.dataset.screen === 'play') goHome();
    return;
  }
  if ((e.key === 'm' || e.key === 'M') && !KIDS) return toggleSound();
  if (e.key === ' ' || e.key === 'Enter' || (KIDS && e.key.length === 1)) {
    if (KIDS && ended) return again();
    if (onButton() || app.dataset.screen !== 'play') return;
    e.preventDefault();
    if (!e.repeat) press('key');
  }
});
addEventListener('keyup', () => release('key'));

/* ---- 1コマ ---- */
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (app.dataset.screen !== 'play') return;
  clock += dt;
  if (on && $('sheet').hidden) {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (!w.over) step(w);
    }
    drain();
    walkOn(dt);
    if (closing > 0 && (closing -= dt) <= 0) finish();
  }
  lift += ((w.hold ? 1 : 0) - lift) * Math.min(1, dt * 18);
  hit = Math.max(0, hit - dt * 3.4);
  quake = Math.max(0, quake - dt * 2.6);
  lampShake = Math.max(0, lampShake - dt * 2);
  tell.t -= dt;
  for (const q of words) q.t += dt;
  words = words.filter((q) => q.t < q.life);
  paint();
  teach();
}
function walkOn(dt) {
  if (w.hold || w.over) return;
  feet += dt;
  if (feet < 0.5) return;
  feet = 0;
  const k = steps.length ? !steps[steps.length - 1].k : true;
  steps.push({ x: w.pos.x, y: w.pos.y, ux: w.pos.ux, uy: w.pos.uy, k });
  if (steps.length > 90) steps.shift();
  sfx.step(k);
  hud();
}
/** 画面の下の1行。はじめての人には、いま何をすればいいか。ほかのときは、なぜそうなったか。 */
function teach() {
  if (KIDS) return;
  let text = tell.t > 0 ? tell.text : '';
  if (!text && on && !w.over) {
    const c = ringOf(w);
    const inside = w.houses.filter((h) => hears(c, h));
    const fire = inside.some((h) => h.fire);
    const cry = inside.some((h) => h.kind === 'aka' && h.awake <= 0) && !w.lull;
    if (cry && fire && !save.soft && no < 2) text = '赤ちゃんまで入った。押したままにすると、輪がちぢむ';
    else if (!save.put) text = fire ? 'いま、火に届く。タップで打つ' : w.houses.some((h) => h.fire) ? 'だまって歩くと、輪が広がる' : '';
  }
  if ($('say').textContent !== text) $('say').textContent = text;
}

function paint() {
  const c = cx;
  const jolt = calm.matches ? 0 : quake * 5 * V.px;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const jx = Math.sin(clock * 83) * jolt;
  const jy = Math.cos(clock * 71) * jolt * 0.7;
  c.drawImage(V.layers[0], 0, 0);
  c.translate(jx, jy);
  prints(c, '#b4c0dc');
  const rows = w.houses.slice().sort((a, b) => (V.sw ? a.x - b.x : a.y - b.y));
  for (const h of rows) drawHome(c, V, modes[0], w, h, clock);
  // 打った音が通りすぎるまで、前の輪は残る
  for (const s of w.sounds) {
    if (s.by !== 'hyou' || s.delay > 0) continue;
    const [x, y] = at(V, s.x, s.y);
    flip(c, rows, () => {
      c.arc(x, y, s.max * V.s, 0, 7);
      c.moveTo(x + s.r * V.s, y);
      c.arc(x, y, s.r * V.s, 0, 7, true);
    });
  }
  // いま打てば届くところ
  if (on && !w.over) {
    const q = ringOf(w);
    const [x, y] = at(V, q.x, q.y);
    const r = q.r * V.s;
    const bad = !KIDS && !w.lull && w.houses.some((h) => h.kind === 'aka' && h.awake <= 0 && hears(q, h));
    if (bad && !inRing) navigator.vibrate?.(12);
    inRing = bad;
    edge(c, x, y, r, V.s, clock, NAVY);
    flip(c, rows, () => c.arc(x, y, r, 0, 7), [x, y, r]);
    // ふち
    c.strokeStyle = bad ? RED : WOOD;
    c.lineWidth = (bad ? 2.6 : 1.8) * V.s;
    c.setLineDash([9 * V.s, 5 * V.s]);
    c.lineDashOffset = -clock * 12 * V.s;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.stroke();
    c.setLineDash([]);
  }
  for (const s of w.sounds) {
    if (s.delay > 0) continue;
    const [x, y] = at(V, s.x, s.y);
    wave(c, x, y, s.r * V.s, s.max * V.s, V.s, s.by);
  }
  for (const q of w.thief) {
    const [x, y] = at(V, q.x, q.y);
    const flipX = V.sw ? q.run > 0 : q.run ? q.left : !q.left;
    thief(c, x, y - 6 * V.s, V.s * 1.15, flipX, q.run, clock);
  }
  walkers(c, V, w.pos.x, w.pos.y, 1, lift, hit, clock, on && !w.hold && !w.over);
  if (KIDS && w.claps.length < 2 && on) poke(c);
  for (const q of words) {
    const [x, y] = at(V, q.x, q.y);
    const u = q.t / q.life;
    const grow = u < 0.12 ? 0.6 + (u / 0.12) * 0.55 : u < 0.22 ? 1.15 - ((u - 0.12) / 0.1) * 0.15 : 1;
    const size = q.size * V.px * Math.max(1, Math.min(1.5, V.s / V.px / 1.3)) * grow;
    const half = (q.text.length * size) / 2;
    word(c, Math.max(half, Math.min(V.w - half, x)), y - u * 14 * V.s, q.text, size, q.color, q.back, u > 0.75 ? (1 - u) * 4 : 1, q.tilt);
  }
  snow(c);
  if (w.over && !w.won) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = `rgba(20,32,74,${Math.min(0.7, (1.5 - closing) * 0.55)})`;
    c.fillRect(0, 0, V.w, V.h);
  }
}
/** 切りぬいた形の中だけ、裏返しの町をかく。 */
function flip(c, rows, shape, ring) {
  c.save();
  c.beginPath();
  shape();
  c.clip('evenodd');
  c.drawImage(V.layers[1], 0, 0);
  if (ring) dashes(c, ...ring, V.s, clock);
  prints(c, '#4a5fa8');
  for (const h of rows) drawHome(c, V, modes[1], w, h, clock);
  c.restore();
}
function prints(c, color) {
  c.fillStyle = color;
  for (const q of steps) {
    const side = q.k ? 3 : -3;
    const [x, y] = at(V, q.x - q.uy * side, q.y + q.ux * side);
    c.beginPath();
    c.ellipse(x, y + 12 * V.s, 1.8 * V.s, 1.8 * V.s, 0, 0, 7);
    c.fill();
  }
}
const flakes = Array.from({ length: 46 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, v: 0.03 + ((i * 7) % 10) * 0.004, l: 3 + (i % 4) }));
function snow(c) {
  const [bx, by] = V.sw ? [w.kaze.y, w.kaze.x] : [w.kaze.x, w.kaze.y];
  const blow = bx || by;
  c.fillStyle = '#8fa2cf';
  const k = calm.matches ? 0 : clock;
  for (const f of flakes) {
    const vx = bx * 0.34;
    const vy = blow ? by * 0.34 + (by ? 0 : 0.05) : f.v;
    const x = (((f.x + k * vx) % 1) + 1) % 1;
    const y = (((f.y + k * vy) % 1) + 1) % 1;
    cut(c, x * V.w, y * V.h, Math.atan2(vy, vx || 0.012), (blow ? f.l * 2.6 : f.l) * V.s, 0.7 * V.s);
  }
}
/** こども向け: トン、と押す指。 */
function poke(c) {
  const u = (clock * 0.9) % 1;
  const down = u > 0.45 && u < 0.7;
  const [x, y] = at(V, w.pos.x + 26, w.pos.y + 30);
  c.save();
  c.translate(x, y + (down ? 0 : 7 * V.s));
  c.scale(V.s * 1.5, V.s * 1.5);
  if (down) {
    c.strokeStyle = RED;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 9, 0, 7);
    c.stroke();
  }
  c.fillStyle = CREAM;
  c.strokeStyle = NAVY;
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(-3.4, 0, 6.8, 17, 3.4);
  c.roundRect(-8, 11, 16, 14, 5);
  c.stroke();
  c.fill();
  c.restore();
}

/* ---- 札（今夜のこと、終わりのこと） ---- */
const NOTE = {
  hi: ['火の消し忘れ', '輪の中に入れて打つと、起きて消してくれる'],
  aka: ['赤ちゃん', '輪の中に入れて打つと、起きて泣く'],
  inu: ['犬', '聞こえると、ほえる。その声も、まわりの家に届く'],
  mimi: ['耳の遠いじいちゃん', '2回聞かせると、火に気づく'],
  doro: ['どろぼう', '家に着く前に聞かせると、逃げていく'],
  kaze: ['北風', '音の輪が、風下へ流される'],
  tanu: ['送り拍子木', 'たぬきに届くと、同じ大きさで、もう1回鳴る'],
  kane: ['除夜の鐘', '鳴ってから5秒、赤ちゃんは起きない'],
};
function icon(canvas, k) {
  const c = canvas.getContext('2d');
  c.translate(66, 66);
  c.scale(3.2, 3.2);
  const v = { s: 1, ox: 0, oy: 0, sw: false };
  const w0 = { lull: 0, tanu: null };
  const h0 = { x: 0, y: 6, i: 3, kind: 'ie', fire: null, awake: 0, tired: 0, burnt: 0 };
  if (k === 'hi') {
    c.scale(0.62, 0.62);
    drawHome(c, v, modes[0], w0, { ...h0, y: 14, fire: { left: 6, life: 17 } }, 1);
  }
  else if (k === 'aka') baby(c, 0, 0, 1.35, 'sleep', 0);
  else if (k === 'inu') dog(c, 0, 1, 1.7, 'bark', 0.1);
  else if (k === 'mimi') grandpa(c, 0, 0, 1.35, false, 0);
  else if (k === 'doro') thief(c, 1, 0, 1.15, false, 0, 0.1);
  else if (k === 'tanu') tanuki(c, 0, 0, 1.15, 'sit', 0);
  else if (k === 'kaze') {
    c.strokeStyle = NAVY;
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    for (const [y, l] of [[-8, 9], [0, 13], [8, 7]]) {
      c.beginPath();
      c.moveTo(-15, y);
      c.lineTo(l - 5, y);
      c.arc(l - 5, y - 3.4, 3.4, 1.57, -2.4, true);
      c.stroke();
    }
  } else if (k === 'kane') {
    c.fillStyle = WOOD;
    c.strokeStyle = NAVY;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-9, 12);
    c.bezierCurveTo(-8, 4, -10, -10, 0, -11);
    c.bezierCurveTo(10, -10, 8, 4, 9, 12);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, -13, 2.4, 0, 7);
    c.moveTo(-9, 7);
    c.lineTo(9, 7);
    c.stroke();
  }
}
function notes(list) {
  return `<ul class="things">${list.map((k) => `<li><canvas data-k="${k}" width="132" height="132" aria-hidden="true"></canvas><div><b>${NOTE[k][0]}</b><span>${NOTE[k][1]}</span></div></li>`).join('')}</ul>`;
}
let after = null;
function sheet(html, cls = '') {
  $('card').className = cls;
  $('card').innerHTML = html;
  for (const q of $('card').querySelectorAll('canvas[data-k]')) icon(q, q.dataset.k);
  $('sheet').hidden = false;
  $('card').querySelector('.main, .btn')?.focus({ preventScroll: true });
}
/** 回る前の札。新しく出るものを、絵で1つ。 */
function board(i) {
  const n = nightOf(i);
  const things = n.fresh.length ? n.fresh : ['inu', 'mimi', 'doro', 'kaze', 'tanu'].filter((k) => (k === 'inu' ? n.inu > 1 : n[k]));
  const head = i === 0 ? 'だまっているほど、<br />次の1回が、遠くまで届く' : n.fresh.length ? '今夜から' : '今夜は';
  after = () => (on = true);
  sheet(`<p class="day">${dateOf(i)}${i === 6 ? '、大みそか' : 'の夜'}</p>
    <h2 id="cardTitle">${head}</h2>${notes(things)}
    <button class="btn main" data-do="ok">${i === 0 ? '回りはじめる' : '回る'}</button>`);
}
function help() {
  after = null;
  const seen = ['hi', 'aka', 'inu', 'mimi', 'doro', 'kaze', 'tanu', 'kane'].filter((k, i) => i < 2 || isOpen(i - 1));
  sheet(`<h2 id="cardTitle">遊び方</h2>
    <p class="note">タップで、拍子木を打つ。だまっているほど輪が広がり、輪の中の家ぜんぶに届きます。押したままにすると、輪がちぢみます。はなすと打ちます。</p>${notes(seen)}
    <p class="note">提灯は5つ。失敗のたびに1つ消えます。朝5時まで回れば、次の夜へ。</p>
    <button class="btn" data-do="ok">とじる</button>`, 'long');
}
function list() {
  after = null;
  const n = Math.max(7, Math.min(60, lastWon() + 2));
  const rows = Array.from({ length: n }, (_, i) => {
    const r = night(i);
    const state = r.won ? (r.clean ? '花丸' : `${r.best}点`) : r.tries ? 'もう少し' : isOpen(i) ? 'まだ' : '';
    return `<li><button data-night="${i}" class="${r.clean ? 'full' : ''}" ${isOpen(i) ? '' : 'disabled'}><b>${dateOf(i)}</b><span>${state}</span></button></li>`;
  });
  const old = num(before.best) ? `<p class="note">前の「夜回り」（おじさんのまねをして打つゲーム）の記録: ${num(before.best).toLocaleString('ja-JP')}点</p>` : '';
  sheet(`<h2 id="cardTitle">夜をえらぶ</h2><ul class="list">${rows.join('')}</ul>${old}<button class="btn" data-do="ok">とじる</button>`, 'long');
}
function closeSheet() {
  if (ended) return;
  $('sheet').hidden = true;
  const f = after;
  after = null;
  if (f) f();
}

/* ---- 終わったとき ---- */
function finish() {
  if (KIDS) {
    ended = {};
    $('sheet').hidden = false;
    $('card').className = 'kids';
    $('card').innerHTML = `<button class="btn main" data-do="again" aria-label="もういちど"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.1" /><path d="M17.4 2.8v4.6h-4.6" /></svg>もういちど</button>`;
    return;
  }
  const n = (save.nights[no] ??= night(no));
  n.tries++;
  const clean = w.won && w.lamps === LAMPS;
  const better = w.score > n.best && n.tries > 1;
  n.best = Math.max(n.best, w.score);
  if (w.won) n.won = true;
  if (clean) n.clean = true;
  keep();
  const h = habit(w);
  const lost = [w.woke && `起こした赤ちゃん${w.woke}人`, w.burnt && `ぼや${w.burnt}けん`, w.stolen && `どろぼう${w.stolen}回`].filter(Boolean).join('、');
  ended = {
    clean,
    head: clean ? 'だれも起こさず、<em>火も出さず</em>' : w.won ? '朝まで、回りました' : `${hourOf(w)}、提灯が消えた`,
    score: w.score,
    better,
    best: n.best,
    lost,
    h,
  };
  sfx.tick();
  $('live').textContent = `${w.score}点`;
  result();
  send();
}
function result() {
  const { head, score, better, best, lost, h } = ended;
  const why = h
    ? `間は平均${h.mean.toFixed(1)}秒。いちばん長くだまったのは${h.long.toFixed(1)}秒。${h.top.n > 1 ? `1回で${h.top.n}つ。` : ''}`
    : '拍子木は、ほとんど鳴らなかった。';
  const nextOk = isOpen(no + 1);
  sheet(`<canvas id="shot" width="720" height="560" aria-hidden="true"></canvas>
    <div class="text"><h2 id="cardTitle">${head}</h2>
    <p class="pts"><b>${score}</b>点<span>${better ? 'いままでで、いちばん' : `いちばんは ${best}点`}</span></p>
    ${lost ? `<p class="why">${lost}</p>` : ''}
    <p class="mine">${h ? `あなたは、<em>${h.name}</em>` : '静かな夜でした'}</p>
    <p class="why">${why}</p>
    <div class="row">${nextOk ? `<button class="btn ${w.won ? 'main' : ''}" data-do="next">${dateOf(no + 1)}へ</button>` : ''}<button class="btn ${w.won && nextOk ? '' : 'main'}" data-do="again">もう一度</button></div></div>`, 'result');
  // 今夜の音の地図
  const c = $('shot').getContext('2d');
  const s = 1.62;
  print(c, { s, sw: true, ox: (720 - H * s) / 2, oy: (560 - W * s) / 2 + 14, w: 720, h: 560 }, w, 0.3);
}
function photo() {
  const cv2 = canvasOf(1280, 800);
  const c = cv2.getContext('2d');
  const s = 2.44;
  print(c, { s, sw: true, ox: (1280 - H * s) / 2 + 130, oy: (800 - W * s) / 2 + 26, w: 1280, h: 800 }, w, 0.3);
  c.fillStyle = NAVY;
  c.fillRect(0, 0, 236, 800);
  c.fillStyle = PAPER;
  c.textAlign = 'center';
  const long = ended.h?.long ?? 0;
  const col = (text, x, size, color) => {
    c.fillStyle = color;
    c.font = `900 ${size}px ${SANS}`;
    [...text].forEach((ch, i) => c.fillText(ch, x, 74 + size * 0.5 + i * size * 1.12));
  };
  col(ended.h?.name ?? '静かな夜回り', 156, 66, PAPER);
  col(`${dateOf(no)}の夜`, 70, 38, WOOD);
  c.font = `900 34px ${SANS}`;
  c.fillStyle = CREAM;
  c.fillText(`${ended.score}点`, 118, 752);
  if (long) word(c, 1090, 752, `いちばん長い間 ${long.toFixed(1)}秒`, 30, NAVY, PAPER);
  return cv2.toDataURL('image/jpeg', 0.86);
}
function send() {
  if (parent === window) return;
  const { h, score, clean } = ended;
  const text = `夜回り ${dateOf(no)}の夜 ${score}点${clean ? '（花丸）' : w.won ? '（朝まで回った）' : `（${hourOf(w)}に提灯が消えた）`}\n${h ? `わたしは「${h.name}」。間は平均${h.mean.toFixed(1)}秒` : '静かな夜でした'}`;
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

/* ---- 画面の切りかえ ---- */
function goHome() {
  $('sheet').hidden = true;
  after = null;
  ended = null;
  on = false;
  app.dataset.screen = 'title';
  refresh();
}
function current() {
  let i = 0;
  while (night(i).won) i++;
  return i;
}
function refresh() {
  const i = current();
  $('goNote').textContent = i ? `${dateOf(i)}${i === 6 ? ' 大みそか' : 'の夜'}` : '12月25日の夜';
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const b of ['titleSound', 'sound']) $(b).setAttribute('aria-pressed', String(sound.on));
}
function begin(i, seed) {
  set(i, seed);
  board(i);
}
function again() {
  $('sheet').hidden = true;
  set(no);
  on = true;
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
  if (b?.dataset.night) {
    $('sheet').hidden = true;
    begin(Number(b.dataset.night));
  } else if (b?.dataset.do === 'next') {
    ended = null;
    begin(no + 1);
  } else if (b?.dataset.do === 'again') again();
  else if (b || (e.target === $('sheet') && !ended)) closeSheet();
});
$('go').addEventListener('click', () => {
  sfx.wake();
  sfx.tick();
  begin(current());
});
$('goList').addEventListener('click', list);
$('goHelp').addEventListener('click', help);
$('titleSound').addEventListener('click', toggleSound);
$('sound').addEventListener('click', toggleSound);
$('home').addEventListener('click', goHome);
addEventListener('blur', () => release('key', false));
document.addEventListener('visibilitychange', () => {
  prev = performance.now();
  if (document.hidden && finger !== null) release(finger, false);
  hush(document.hidden || !sound.on);
});

if (KIDS) {
  app.classList.add('kids');
  set(0);
  on = true;
} else refresh();
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.yomawari = { state: () => ({ w, V, ended, on }), begin, start: () => closeSheet(), photo, clap: () => (clap(w), drain()), set: (f) => f(w), finish: () => finish() };
